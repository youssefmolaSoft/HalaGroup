"use client";

import React, { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Link } from "@/i18n/routing";
import { CustomDropdown, DropdownOption } from "@/components/common/CustomDropdown";
import { usePublicLegalPages } from "@/context/PublicLegalPagesContext";
import {
  buildWhatsAppRegistrationUrl,
  getRegistrationMessages,
  MAX_NOTES_LENGTH,
  RegistrationType,
  validateRegistrationForm,
  WhatsAppRegistrationFormValues,
  WhatsAppUrlResult,
} from "@/lib/utils/whatsappRegistration";

interface ExhibitionRegisterModalProps {
  isOpen: boolean;
  onClose: () => void;
  exhibitionName: string;
  dateRange?: string;
  whatsAppDigits: string;
  locale: string;
  eventType?: number;
  privacyHref?: string | null;
}

const INITIAL_VALUES: WhatsAppRegistrationFormValues = {
  type: "visitor",
  fullName: "",
  phone: "",
  email: "",
  company: "",
  country: "",
  notes: "",
  consent: false,
};

export const ExhibitionRegisterModal: React.FC<ExhibitionRegisterModalProps> = ({
  isOpen,
  onClose,
  exhibitionName,
  dateRange,
  whatsAppDigits,
  locale,
  eventType,
  privacyHref,
}) => {
  const { privacyHref: contextPrivacyHref } = usePublicLegalPages();
  const resolvedPrivacyHref = privacyHref !== undefined ? privacyHref : contextPrivacyHref;
  const t = getRegistrationMessages(locale, eventType);
  const isAr = locale === "ar";
  const dir: "rtl" | "ltr" = isAr ? "rtl" : "ltr";

  const titleId = useId();
  const descId = useId();

  const [mounted, setMounted] = useState(false);
  const [values, setValues] = useState<WhatsAppRegistrationFormValues>(INITIAL_VALUES);
  const [errors, setErrors] = useState<Partial<Record<keyof WhatsAppRegistrationFormValues, string>>>({});
  const [submittedResult, setSubmittedResult] = useState<WhatsAppUrlResult | null>(null);
  const [copiedMessage, setCopiedMessage] = useState(false);

  const dialogRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const previouslyFocusedRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Capture focus origin, lock scroll, trap focus & handle Escape
  useEffect(() => {
    if (!isOpen) return;

    previouslyFocusedRef.current = document.activeElement as HTMLElement | null;

    // Lock scroll on both <html> and <body> (fixed-pin prevents iOS/Android background touch scrolling)
    const scrollY = window.scrollY;
    const htmlStyle = document.documentElement.style;
    const bodyStyle = document.body.style;
    const prevHtmlOverflow = htmlStyle.overflow;
    const prevHtmlOverscroll = htmlStyle.overscrollBehavior;
    const prevBodyOverflow = bodyStyle.overflow;
    const prevBodyPosition = bodyStyle.position;
    const prevBodyTop = bodyStyle.top;
    const prevBodyLeft = bodyStyle.left;
    const prevBodyRight = bodyStyle.right;
    const prevBodyWidth = bodyStyle.width;

    htmlStyle.overflow = "hidden";
    htmlStyle.overscrollBehavior = "none";
    bodyStyle.overflow = "hidden";
    bodyStyle.position = "fixed";
    bodyStyle.top = `-${scrollY}px`;
    bodyStyle.left = "0";
    bodyStyle.right = "0";
    bodyStyle.width = "100%";

    // Move initial focus inside dialog once rendered
    const focusTimer = window.setTimeout(() => {
      const container = dialogRef.current;
      if (!container) return;
      const firstFocusable = container.querySelector<HTMLElement>(
        'button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])'
      );
      (firstFocusable || closeButtonRef.current)?.focus();
    }, 10);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
        return;
      }

      if (e.key === "Tab" && dialogRef.current) {
        const focusables = Array.from(
          dialogRef.current.querySelectorAll<HTMLElement>(
            'a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'
          )
        ).filter((el) => el.offsetParent !== null || el === document.activeElement);

        if (focusables.length === 0) return;

        const first = focusables[0];
        const last = focusables[focusables.length - 1];

        if (e.shiftKey) {
          if (document.activeElement === first || !dialogRef.current.contains(document.activeElement)) {
            e.preventDefault();
            last.focus();
          }
        } else if (document.activeElement === last || !dialogRef.current.contains(document.activeElement)) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      window.clearTimeout(focusTimer);
      document.removeEventListener("keydown", handleKeyDown);
      htmlStyle.overflow = prevHtmlOverflow;
      htmlStyle.overscrollBehavior = prevHtmlOverscroll;
      bodyStyle.overflow = prevBodyOverflow;
      bodyStyle.position = prevBodyPosition;
      bodyStyle.top = prevBodyTop;
      bodyStyle.left = prevBodyLeft;
      bodyStyle.right = prevBodyRight;
      bodyStyle.width = prevBodyWidth;
      window.scrollTo(0, scrollY);
      previouslyFocusedRef.current?.focus?.();
    };
  }, [isOpen, onClose]);

  const handleClose = () => {
    setSubmittedResult(null);
    setCopiedMessage(false);
    setErrors({});
    onClose();
  };

  const updateField = <K extends keyof WhatsAppRegistrationFormValues>(
    key: K,
    val: WhatsAppRegistrationFormValues[K]
  ) => {
    setValues((prev) => ({ ...prev, [key]: val }));
    setErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const typeOptions: DropdownOption[] = [
    { value: "visitor", label: t.types.visitor },
    { value: "exhibitor", label: t.types.exhibitor },
  ];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const validationErrors = validateRegistrationForm(values, locale);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      const firstKey = Object.keys(validationErrors)[0];
      window.requestAnimationFrame(() => {
        const el = dialogRef.current?.querySelector<HTMLElement>(`[data-field="${firstKey}"]`);
        el?.focus();
      });
      return;
    }

    const built = buildWhatsAppRegistrationUrl(
      whatsAppDigits,
      { exhibitionName, dateRange },
      values,
      locale,
      eventType
    );

    // Open synchronously inside click/submit call stack to avoid popup blockers
    window.open(built.url, "_blank", "noopener,noreferrer");
    setSubmittedResult(built);
    setCopiedMessage(false);
  };

  const handleCopyMessage = async () => {
    if (!submittedResult) return;
    try {
      await navigator.clipboard.writeText(submittedResult.message);
      setCopiedMessage(true);
      window.setTimeout(() => setCopiedMessage(false), 3000);
    } catch {
      // Ignore clipboard failures
    }
  };

  if (!isOpen || !mounted || typeof document === "undefined") return null;

  const isCompanyRequired = values.type === "exhibitor";
  const notesLength = (values.notes || "").length;

  return createPortal(
    <div
      className="fixed top-0 left-0 right-0 h-dvh max-h-dvh z-[99999] flex items-end sm:items-center justify-center sm:p-4 bg-black/60 backdrop-blur-xs overflow-hidden overscroll-none"
      onClick={handleClose}
      dir={dir}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descId}
        onClick={(e) => e.stopPropagation()}
        className="w-full h-dvh max-h-dvh sm:h-auto sm:max-h-[90dvh] sm:max-w-lg rounded-none sm:rounded-2xl bg-white dark:bg-[#141518] text-gray-900 dark:text-gray-100 shadow-2xl border-0 sm:border border-gray-200 dark:border-gray-800 flex flex-col overflow-hidden overscroll-contain"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 px-5 py-4 border-b border-gray-100 dark:border-gray-800 shrink-0">
          <div className="min-w-0">
            <h2 id={titleId} className="text-lg font-extrabold text-gray-900 dark:text-white leading-snug">
              {t.modalTitle}
            </h2>
            <p className="text-xs font-semibold text-brand-600 dark:text-brand-400 mt-0.5 truncate">
              {exhibitionName}
            </p>
            <p id={descId} className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              {t.modalSubtitle}
            </p>
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={handleClose}
            aria-label={t.close}
            className="shrink-0 w-9 h-9 rounded-full bg-gray-100 hover:bg-gray-200 dark:bg-gray-800 dark:hover:bg-gray-700 text-gray-500 hover:text-gray-800 dark:text-gray-400 dark:hover:text-white flex items-center justify-center transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Body */}
        {submittedResult ? (
          <div className="flex-1 overflow-y-auto px-5 py-6 space-y-5">
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-5 text-center dark:border-emerald-900/50 dark:bg-emerald-950/20">
              <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-900/60 dark:text-emerald-300">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                </svg>
              </div>
              <h3 className="text-base font-bold text-gray-900 dark:text-white">
                {t.success.title}
              </h3>
              <p className="mt-1.5 text-xs text-gray-600 dark:text-gray-300 leading-relaxed">
                {t.success.subtitle}
              </p>
            </div>

            <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-[#1a1b1f] p-3.5">
              <pre className="whitespace-pre-wrap break-words text-xs font-sans text-gray-700 dark:text-gray-200 leading-relaxed">
                {submittedResult.message}
              </pre>
            </div>

            <div className="space-y-2.5">
              <a
                href={submittedResult.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 px-4 py-3 text-sm font-bold text-white shadow-sm transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
              >
                <span>{t.success.openFallback}</span>
              </a>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={handleCopyMessage}
                  className="flex items-center justify-center gap-1.5 rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 hover:bg-gray-50 dark:hover:bg-gray-800 px-4 py-2.5 text-xs font-semibold text-gray-700 dark:text-gray-200 transition-colors"
                >
                  {copiedMessage ? t.success.copied : t.success.copyMessage}
                </button>
                <button
                  type="button"
                  onClick={() => setSubmittedResult(null)}
                  className="flex items-center justify-center gap-1.5 rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 hover:bg-gray-50 dark:hover:bg-gray-800 px-4 py-2.5 text-xs font-semibold text-gray-700 dark:text-gray-200 transition-colors"
                >
                  {t.success.editDetails}
                </button>
              </div>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate className="flex-1 flex flex-col min-h-0 overflow-hidden">
            <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-5 py-4 space-y-4">
              {/* Registration Type (CustomDropdown) */}
              <CustomDropdown
                id="reg-type-dropdown"
                label={t.types.label}
                value={values.type}
                onChange={(val) => updateField("type", val as RegistrationType)}
                options={typeOptions}
                dir={dir}
              />

              {/* Full Name */}
              <div>
                <label
                  htmlFor="reg-full-name"
                  className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1"
                >
                  {t.fields.fullName} <span className="text-brand-600">*</span>
                </label>
                <input
                  id="reg-full-name"
                  data-field="fullName"
                  type="text"
                  required
                  maxLength={120}
                  value={values.fullName}
                  onChange={(e) => updateField("fullName", e.target.value)}
                  placeholder={t.fields.fullNamePlaceholder}
                  aria-invalid={Boolean(errors.fullName)}
                  className={`w-full rounded-xl border px-3.5 py-2.5 text-sm bg-white dark:bg-gray-900 focus:outline-none focus:ring-2 ${
                    errors.fullName
                      ? "border-red-500 focus:ring-red-500/20"
                      : "border-gray-300 dark:border-gray-700 focus:border-brand-500 focus:ring-brand-500/20"
                  }`}
                />
                {errors.fullName && (
                  <p role="alert" className="mt-1 text-xs text-red-600 dark:text-red-400">
                    {errors.fullName}
                  </p>
                )}
              </div>

              {/* Phone & Email */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label
                    htmlFor="reg-phone"
                    className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1"
                  >
                    {t.fields.phone} <span className="text-brand-600">*</span>
                  </label>
                  <input
                    id="reg-phone"
                    data-field="phone"
                    type="tel"
                    dir="ltr"
                    required
                    maxLength={25}
                    value={values.phone}
                    onChange={(e) => updateField("phone", e.target.value)}
                    placeholder={t.fields.phonePlaceholder}
                    aria-invalid={Boolean(errors.phone)}
                    className={`w-full rounded-xl border px-3.5 py-2.5 text-sm bg-white dark:bg-gray-900 focus:outline-none focus:ring-2 ${
                      errors.phone
                        ? "border-red-500 focus:ring-red-500/20"
                        : "border-gray-300 dark:border-gray-700 focus:border-brand-500 focus:ring-brand-500/20"
                    }`}
                  />
                  {errors.phone ? (
                    <p role="alert" className="mt-1 text-xs text-red-600 dark:text-red-400">
                      {errors.phone}
                    </p>
                  ) : (
                    <p className="mt-1 text-[11px] text-gray-500 dark:text-gray-400">
                      {t.fields.phoneHelper}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="reg-email"
                    className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1"
                  >
                    {t.fields.email}
                  </label>
                  <input
                    id="reg-email"
                    data-field="email"
                    type="email"
                    dir="ltr"
                    maxLength={150}
                    value={values.email || ""}
                    onChange={(e) => updateField("email", e.target.value)}
                    placeholder={t.fields.emailPlaceholder}
                    aria-invalid={Boolean(errors.email)}
                    className={`w-full rounded-xl border px-3.5 py-2.5 text-sm bg-white dark:bg-gray-900 focus:outline-none focus:ring-2 ${
                      errors.email
                        ? "border-red-500 focus:ring-red-500/20"
                        : "border-gray-300 dark:border-gray-700 focus:border-brand-500 focus:ring-brand-500/20"
                    }`}
                  />
                  {errors.email && (
                    <p role="alert" className="mt-1 text-xs text-red-600 dark:text-red-400">
                      {errors.email}
                    </p>
                  )}
                </div>
              </div>

              {/* Company & Country */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label
                    htmlFor="reg-company"
                    className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1"
                  >
                    {isCompanyRequired ? t.fields.companyRequired : t.fields.companyOptional}
                    {isCompanyRequired && <span className="text-brand-600"> *</span>}
                  </label>
                  <input
                    id="reg-company"
                    data-field="company"
                    type="text"
                    required={isCompanyRequired}
                    maxLength={120}
                    value={values.company || ""}
                    onChange={(e) => updateField("company", e.target.value)}
                    placeholder={t.fields.companyPlaceholder}
                    aria-invalid={Boolean(errors.company)}
                    className={`w-full rounded-xl border px-3.5 py-2.5 text-sm bg-white dark:bg-gray-900 focus:outline-none focus:ring-2 ${
                      errors.company
                        ? "border-red-500 focus:ring-red-500/20"
                        : "border-gray-300 dark:border-gray-700 focus:border-brand-500 focus:ring-brand-500/20"
                    }`}
                  />
                  {errors.company && (
                    <p role="alert" className="mt-1 text-xs text-red-600 dark:text-red-400">
                      {errors.company}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="reg-country"
                    className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1"
                  >
                    {t.fields.country}
                  </label>
                  <input
                    id="reg-country"
                    data-field="country"
                    type="text"
                    maxLength={80}
                    value={values.country || ""}
                    onChange={(e) => updateField("country", e.target.value)}
                    placeholder={t.fields.countryPlaceholder}
                    className="w-full rounded-xl border border-gray-300 dark:border-gray-700 px-3.5 py-2.5 text-sm bg-white dark:bg-gray-900 focus:outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20"
                  />
                </div>
              </div>

              {/* Notes (max 300 chars + counter) */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label
                    htmlFor="reg-notes"
                    className="block text-xs font-semibold text-gray-700 dark:text-gray-300"
                  >
                    {t.fields.notes}
                  </label>
                  <span
                    className={`text-[11px] font-mono ${
                      notesLength > MAX_NOTES_LENGTH
                        ? "text-red-600 dark:text-red-400 font-bold"
                        : "text-gray-400 dark:text-gray-500"
                    }`}
                  >
                    {notesLength}/{MAX_NOTES_LENGTH}
                  </span>
                </div>
                <textarea
                  id="reg-notes"
                  data-field="notes"
                  rows={2}
                  maxLength={MAX_NOTES_LENGTH}
                  value={values.notes || ""}
                  onChange={(e) => updateField("notes", e.target.value)}
                  placeholder={t.fields.notesPlaceholder}
                  aria-invalid={Boolean(errors.notes)}
                  className={`w-full rounded-xl border px-3.5 py-2 text-sm bg-white dark:bg-gray-900 resize-none focus:outline-none focus:ring-2 ${
                    errors.notes
                      ? "border-red-500 focus:ring-red-500/20"
                      : "border-gray-300 dark:border-gray-700 focus:border-brand-500 focus:ring-brand-500/20"
                  }`}
                />
                {errors.notes && (
                  <p role="alert" className="mt-1 text-xs text-red-600 dark:text-red-400">
                    {errors.notes}
                  </p>
                )}
              </div>

              {/* Privacy / KVKK Consent Checkbox */}
              <div className="pt-1">
                <label
                  htmlFor="reg-consent"
                  className="flex items-start gap-2.5 text-xs text-gray-600 dark:text-gray-300 leading-relaxed cursor-pointer"
                >
                  <input
                    id="reg-consent"
                    data-field="consent"
                    type="checkbox"
                    checked={Boolean(values.consent)}
                    onChange={(e) => updateField("consent", e.target.checked)}
                    aria-invalid={Boolean(errors.consent)}
                    className={`mt-0.5 w-4 h-4 rounded border text-brand-600 focus:ring-brand-500 shrink-0 ${
                      errors.consent
                        ? "border-red-500 ring-2 ring-red-500/20"
                        : "border-gray-300 dark:border-gray-700"
                    }`}
                  />
                  <span>
                    {t.consentPrefix}
                    {resolvedPrivacyHref ? (
                      <Link
                        href={resolvedPrivacyHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        data-testid="reg-consent-privacy-link"
                        className="font-semibold text-brand-600 dark:text-brand-400 underline underline-offset-2 hover:text-brand-700 dark:hover:text-brand-300"
                      >
                        {t.privacyLink}
                      </Link>
                    ) : (
                      <span
                        data-testid="reg-consent-plain-label"
                        className="font-medium text-gray-800 dark:text-gray-200"
                      >
                        {t.privacyLink}
                      </span>
                    )}
                  </span>
                </label>
                {errors.consent && (
                  <p role="alert" className="mt-1 text-xs text-red-600 dark:text-red-400">
                    {errors.consent}
                  </p>
                )}
              </div>
            </div>

            {/* Footer Actions */}
            <div
              className="px-5 py-3.5 border-t border-gray-100 dark:border-gray-800 bg-gray-50/70 dark:bg-[#111215] flex items-center justify-end gap-2.5 shrink-0"
              style={{ paddingBottom: "max(0.875rem, env(safe-area-inset-bottom))" }}
            >
              <button
                type="button"
                onClick={handleClose}
                className="px-4 py-2.5 rounded-xl border border-gray-300 dark:border-gray-700 text-xs font-semibold text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
              >
                {t.cancel}
              </button>
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-xs sm:text-sm font-bold text-white shadow-sm transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
              >
                <span>{t.submit}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>,
    document.body
  );
};
