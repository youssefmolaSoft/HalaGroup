"use client";

import React, { useEffect, useState, useCallback, useMemo, useRef } from "react";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { useLanguage } from "@/context/LanguageContext";
import { CustomDropdown, DropdownOption } from "@/components/common/CustomDropdown";
import {
  getPlatformLabel,
  SOCIAL_PLATFORM_META,
  SocialPlatform,
  SocialPlatformIcon,
} from "@/components/common/SocialPlatformIcon";
import {
  AdminSiteSettingsDto,
  AdminSocialLinkDto,
  getAdminSiteSettings,
  SettingsLocale,
  updateAdminSiteSettings,
} from "@/lib/api/siteSettings";
import { revalidateSiteSettingsAction } from "@/actions/siteSettings";
import { ApiError } from "@/lib/api/config";

const ADDRESS_TABS: { key: SettingsLocale; label: string; dir: "rtl" | "ltr" }[] = [
  { key: "ar", label: "العربية", dir: "rtl" },
  { key: "en", label: "English", dir: "ltr" },
  { key: "tr", label: "Türkçe", dir: "ltr" },
];

const MAX_SOCIAL_LINKS = 10;

export default function AdminSiteSettingsPage() {
  const { language, dir } = useLanguage();
  const isAr = language === "ar" || dir === "rtl";
  const uiLocale = (language === "en" || language === "tr" ? language : "ar") as SettingsLocale;

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [rowVersion, setRowVersion] = useState("");
  const [lastModified, setLastModified] = useState<{ at?: string | null; by?: string | null }>({});

  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [whatsAppNumber, setWhatsAppNumber] = useState("");
  const [addresses, setAddresses] = useState<Record<SettingsLocale, string>>({
    ar: "",
    en: "",
    tr: "",
  });
  const [whatsAppNotes, setWhatsAppNotes] = useState<Record<SettingsLocale, string>>({
    ar: "",
    en: "",
    tr: "",
  });
  const [activeAddrTab, setActiveAddrTab] = useState<SettingsLocale>("ar");
  const addrTabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const [socialLinks, setSocialLinks] = useState<AdminSocialLinkDto[]>([]);

  const [savedSnapshot, setSavedSnapshot] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [conflictBanner, setConflictBanner] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const buildSnapshot = useCallback(
    (
      p: string,
      em: string,
      wa: string,
      addr: Record<SettingsLocale, string>,
      notes: Record<SettingsLocale, string>,
      links: AdminSocialLinkDto[]
    ) => JSON.stringify({ p, em, wa, addr, notes, links }),
    []
  );

  const applyServerDto = useCallback(
    (dto: AdminSiteSettingsDto) => {
      const p = dto.phone || "";
      const em = dto.email || "";
      const wa = dto.whatsAppNumber ? `+${dto.whatsAppNumber}` : "";
      const addrMap: Record<SettingsLocale, string> = { ar: "", en: "", tr: "" };
      const noteMap: Record<SettingsLocale, string> = { ar: "", en: "", tr: "" };

      dto.translations.forEach((t) => {
        const loc = t.locale.toLowerCase() as SettingsLocale;
        if (loc === "ar" || loc === "en" || loc === "tr") {
          addrMap[loc] = t.address || "";
          noteMap[loc] = t.whatsAppNote || "";
        }
      });

      const links = (dto.socialLinks || []).map((l, idx) => ({
        id: l.id,
        platform: l.platform,
        url: l.url,
        displayOrder: idx,
        isActive: l.isActive,
      }));

      setRowVersion(dto.rowVersion);
      setLastModified({ at: dto.lastModifiedAtUtc, by: dto.lastModifiedBy });
      setPhone(p);
      setEmail(em);
      setWhatsAppNumber(wa);
      setAddresses(addrMap);
      setWhatsAppNotes(noteMap);
      setSocialLinks(links);
      setSavedSnapshot(buildSnapshot(p, em, wa, addrMap, noteMap, links));
    },
    [buildSnapshot]
  );

  const loadData = useCallback(async () => {
    setLoading(true);
    setErrorBanner(null);
    setConflictBanner(false);
    setFieldErrors({});
    try {
      const dto = await getAdminSiteSettings();
      applyServerDto(dto);
    } catch (err) {
      setErrorBanner(
        err instanceof ApiError
          ? err.message
          : isAr
          ? "فشل تحميل إعدادات الموقع."
          : "Failed to load site settings."
      );
    } finally {
      setLoading(false);
    }
  }, [applyServerDto, isAr]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const isDirty = useMemo(() => {
    if (!savedSnapshot) return false;
    return buildSnapshot(phone, email, whatsAppNumber, addresses, whatsAppNotes, socialLinks) !== savedSnapshot;
  }, [buildSnapshot, phone, email, whatsAppNumber, addresses, whatsAppNotes, socialLinks, savedSnapshot]);

  useEffect(() => {
    const handler = (e: BeforeUnloadEvent) => {
      if (isDirty) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [isDirty]);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 4000);
  };

  const clearFieldError = (key: string) => {
    if (!fieldErrors[key]) return;
    setFieldErrors((prev) => {
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const handleSave = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setSaving(true);
    setErrorBanner(null);
    setConflictBanner(false);
    setFieldErrors({});

    try {
      const updated = await updateAdminSiteSettings({
        rowVersion,
        phone: phone.trim() || null,
        email: email.trim() || null,
        whatsAppNumber: whatsAppNumber.trim() || null,
        translations: ADDRESS_TABS.map((t) => ({
          locale: t.key,
          address: addresses[t.key].trim() || null,
          whatsAppNote: whatsAppNotes[t.key].trim() || null,
        })),
        socialLinks: socialLinks.map((l, idx) => ({
          platform: l.platform,
          url: l.url.trim(),
          displayOrder: idx,
          isActive: l.isActive,
        })),
      });
      applyServerDto(updated);
      await revalidateSiteSettingsAction();
      showToast(isAr ? "تم حفظ إعدادات الموقع بنجاح." : "Site settings saved successfully.");
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.status === 409 || err.status === 412) {
          setConflictBanner(true);
          setErrorBanner(
            isAr
              ? "قام شخص آخر بتعديل إعدادات الموقع — أعد التحميل للحصول على أحدث نسخة."
              : "Someone else updated site settings — reload to fetch the latest version."
          );
        } else if ((err.status === 422 || err.status === 400) && err.errors) {
          setFieldErrors(err.errors);
          setErrorBanner(err.message);
        } else {
          setErrorBanner(err.message);
        }
      } else {
        setErrorBanner(isAr ? "حدث خطأ غير متوقع." : "An unexpected error occurred.");
      }
    } finally {
      setSaving(false);
    }
  };

  const handleAddrTabKeyDown = (e: React.KeyboardEvent, idx: number) => {
    const keys = ADDRESS_TABS.map((t) => t.key);
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      e.preventDefault();
      const step =
        (e.key === "ArrowRight" ? (isAr ? -1 : 1) : isAr ? 1 : -1) + keys.length;
      const nextIdx = (idx + step) % keys.length;
      setActiveAddrTab(keys[nextIdx]);
      addrTabRefs.current[nextIdx]?.focus();
    }
  };

  // Repeater helpers
  const usedPlatforms = useMemo(
    () => new Set(socialLinks.map((l) => l.platform)),
    [socialLinks]
  );

  const firstUnusedPlatform = useMemo(
    () => SOCIAL_PLATFORM_META.find((m) => !usedPlatforms.has(m.platform))?.platform,
    [usedPlatforms]
  );

  const handleAddLink = () => {
    if (socialLinks.length >= MAX_SOCIAL_LINKS || !firstUnusedPlatform) return;
    setSocialLinks((prev) => [
      ...prev,
      {
        platform: firstUnusedPlatform,
        url: "",
        displayOrder: prev.length,
        isActive: true,
      },
    ]);
  };

  const handleRemoveLink = (idx: number) => {
    setSocialLinks((prev) =>
      prev.filter((_, i) => i !== idx).map((l, i) => ({ ...l, displayOrder: i }))
    );
    setFieldErrors({});
  };

  const handleMoveLink = (idx: number, delta: -1 | 1) => {
    const target = idx + delta;
    if (target < 0 || target >= socialLinks.length) return;
    const copy = [...socialLinks];
    const [moved] = copy.splice(idx, 1);
    copy.splice(target, 0, moved);
    setSocialLinks(copy.map((l, i) => ({ ...l, displayOrder: i })));
  };

  const handleUpdateLink = (
    idx: number,
    patch: Partial<AdminSocialLinkDto>
  ) => {
    setSocialLinks((prev) =>
      prev.map((l, i) => (i === idx ? { ...l, ...patch } : l))
    );
    clearFieldError(`socialLinks[${idx}].url`);
    clearFieldError(`socialLinks[${idx}].platform`);
    clearFieldError("socialLinks");
  };

  const getFieldError = (...keys: string[]): string | undefined => {
    for (const k of keys) {
      if (fieldErrors[k]?.length) return fieldErrors[k][0];
      const lower = k.toLowerCase();
      const matched = Object.entries(fieldErrors).find(
        ([ek, ev]) => ek.toLowerCase() === lower && ev.length > 0
      );
      if (matched) return matched[1][0];
    }
    return undefined;
  };

  const activePreviewLinks = socialLinks.filter(
    (l) => l.isActive && l.url.trim().length > 0
  );

  const phoneError = getFieldError("phone", "Phone");
  const emailError = getFieldError("email", "Email");
  const waError = getFieldError("whatsAppNumber", "WhatsAppNumber");
  const socialLinksGeneralError = getFieldError("socialLinks", "SocialLinks");

  return (
    <AuthGuard requiredPermission="Permissions.SiteSettings.Manage">
      <div className="space-y-6 pb-12" dir={dir}>
        {/* Header Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-gray-200 bg-white p-5 shadow-xs dark:border-gray-800 dark:bg-white/[0.03]">
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-xl font-extrabold text-gray-900 dark:text-white">
                {isAr ? "إعدادات الموقع وبيانات التواصل" : "Site Settings & Contact Info"}
              </h1>
              {isDirty && (
                <span className="rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-bold text-brand-700 border border-brand-200 dark:bg-brand-950/40 dark:text-brand-300 dark:border-brand-900/50">
                  {isAr ? "تغييرات غير محفوظة" : "Unsaved changes"}
                </span>
              )}
            </div>
            {lastModified.at && (
              <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                {isAr ? "آخر تحديث:" : "Last updated:"}{" "}
                {new Date(lastModified.at).toLocaleString(isAr ? "ar-EG" : "en-US")}
                {lastModified.by ? ` — ${lastModified.by}` : ""}
              </p>
            )}
          </div>

          <button
            type="button"
            disabled={saving || loading}
            onClick={() => handleSave()}
            className="rounded-xl bg-brand-600 hover:bg-brand-700 disabled:opacity-50 px-5 py-2.5 text-xs font-bold text-white shadow-xs transition-colors"
          >
            {saving ? (isAr ? "جاري الحفظ..." : "Saving...") : isAr ? "حفظ الإعدادات" : "Save Settings"}
          </button>
        </div>

        {/* Concurrency Conflict Banner */}
        {conflictBanner && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-xs font-bold text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
            <span>
              {isAr
                ? "قام شخص آخر بتعديل الإعدادات أثناء عملك — أعد التحميل للحصول على أحدث نسخة."
                : "Someone else changed site settings — reload to fetch the latest version."}
            </span>
            <button
              type="button"
              onClick={loadData}
              className="rounded-lg bg-red-600 hover:bg-red-700 px-3 py-1.5 text-white font-bold"
            >
              {isAr ? "إعادة تحميل" : "Reload"}
            </button>
          </div>
        )}

        {errorBanner && !conflictBanner && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300">
            {errorBanner}
          </div>
        )}

        {toastMsg && (
          <div className="fixed bottom-6 end-6 z-50 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-bold text-white shadow-lg">
            {toastMsg}
          </div>
        )}

        {loading ? (
          <div className="rounded-2xl border border-gray-200 bg-white p-8 dark:border-gray-800 dark:bg-white/[0.03] animate-pulse space-y-4">
            <div className="h-6 w-48 rounded bg-gray-200 dark:bg-gray-800" />
            <div className="h-28 w-full rounded bg-gray-200 dark:bg-gray-800" />
          </div>
        ) : (
          <form onSubmit={handleSave} className="space-y-6">
            {/* Section 1: Contact Information */}
            <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-xs dark:border-gray-800 dark:bg-white/[0.03] space-y-6">
              <div>
                <h2 className="text-base font-bold text-gray-900 dark:text-white">
                  {isAr ? "1. بيانات التواصل" : "1. Contact Information"}
                </h2>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                  {isAr
                    ? "اترك أي حقل فارغاً لإخفائه من الشريط العلوي والفوتر."
                    : "Leave any field empty to hide it from the top bar and footer."}
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {/* Phone */}
                <div>
                  <label
                    htmlFor="settings-phone"
                    className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5"
                  >
                    {isAr ? "رقم الهاتف (دولي)" : "Phone Number (International)"}
                  </label>
                  <input
                    id="settings-phone"
                    type="tel"
                    dir="ltr"
                    value={phone}
                    onChange={(e) => {
                      setPhone(e.target.value);
                      clearFieldError("phone");
                    }}
                    placeholder="+90 555 123 45 67"
                    maxLength={20}
                    className={`w-full rounded-xl border px-3.5 py-2.5 text-sm bg-white dark:bg-gray-900 text-gray-900 dark:text-white focus:outline-none ${
                      phoneError
                        ? "border-red-500 focus:border-red-500"
                        : "border-gray-300 dark:border-gray-700 focus:border-brand-500"
                    }`}
                  />
                  {phoneError && (
                    <p className="mt-1 text-xs text-red-600 dark:text-red-400 font-medium">
                      {phoneError}
                    </p>
                  )}
                </div>

                {/* Email */}
                <div>
                  <label
                    htmlFor="settings-email"
                    className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5"
                  >
                    {isAr ? "البريد الإلكتروني العام" : "Public Email"}
                  </label>
                  <input
                    id="settings-email"
                    type="email"
                    dir="ltr"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      clearFieldError("email");
                    }}
                    placeholder="contact@example.com"
                    maxLength={254}
                    className={`w-full rounded-xl border px-3.5 py-2.5 text-sm bg-white dark:bg-gray-900 text-gray-900 dark:text-white focus:outline-none ${
                      emailError
                        ? "border-red-500 focus:border-red-500"
                        : "border-gray-300 dark:border-gray-700 focus:border-brand-500"
                    }`}
                  />
                  {emailError && (
                    <p className="mt-1 text-xs text-red-600 dark:text-red-400 font-medium">
                      {emailError}
                    </p>
                  )}
                </div>

                {/* WhatsApp */}
                <div>
                  <label
                    htmlFor="settings-whatsapp"
                    className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5"
                  >
                    {isAr ? "رقم الواتساب (دولي)" : "WhatsApp Number (International)"}
                  </label>
                  <input
                    id="settings-whatsapp"
                    type="tel"
                    dir="ltr"
                    value={whatsAppNumber}
                    onChange={(e) => {
                      setWhatsAppNumber(e.target.value);
                      clearFieldError("whatsAppNumber");
                    }}
                    placeholder="+90 555 987 65 43"
                    maxLength={20}
                    className={`w-full rounded-xl border px-3.5 py-2.5 text-sm bg-white dark:bg-gray-900 text-gray-900 dark:text-white focus:outline-none ${
                      waError
                        ? "border-red-500 focus:border-red-500"
                        : "border-gray-300 dark:border-gray-700 focus:border-brand-500"
                    }`}
                  />
                  {waError && (
                    <p className="mt-1 text-xs text-red-600 dark:text-red-400 font-medium">
                      {waError}
                    </p>
                  )}
                  <p className="mt-1.5 text-[11px] font-medium text-amber-700 dark:text-amber-400">
                    {isAr
                      ? "ملاحظة: رقم الواتساب هذا عام ويظهر للزوار في الشريط العلوي وزر الواتساب العائم ونموذج التسجيل."
                      : "Public notice: This WhatsApp number is PUBLIC and shown to visitors on the website and registration flow."}
                  </p>
                </div>
              </div>

              {/* Address with ar/en/tr tabs */}
              <div className="pt-2 border-t border-gray-100 dark:border-gray-800 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                    {isAr ? "العنوان (اختياري حسب اللغة)" : "Address (Optional per language)"}
                  </span>

                  <div role="tablist" aria-label="Address Language Tabs" className="flex gap-1.5">
                    {ADDRESS_TABS.map((tab, idx) => {
                      const active = activeAddrTab === tab.key;
                      return (
                        <button
                          key={tab.key}
                          ref={(el) => {
                            addrTabRefs.current[idx] = el;
                          }}
                          type="button"
                          role="tab"
                          aria-selected={active}
                          tabIndex={active ? 0 : -1}
                          onClick={() => setActiveAddrTab(tab.key)}
                          onKeyDown={(e) => handleAddrTabKeyDown(e, idx)}
                          className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 ${
                            active
                              ? "bg-brand-600 text-white"
                              : "bg-gray-100 text-gray-700 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-300"
                          }`}
                        >
                          {tab.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div role="tabpanel" className="space-y-3">
                  <div>
                    <input
                      type="text"
                      dir={ADDRESS_TABS.find((t) => t.key === activeAddrTab)?.dir || "rtl"}
                      value={addresses[activeAddrTab]}
                      onChange={(e) =>
                        setAddresses((prev) => ({ ...prev, [activeAddrTab]: e.target.value }))
                      }
                      maxLength={300}
                      placeholder={
                        activeAddrTab === "ar"
                          ? "العنوان: مثال إسطنبول، تركيا"
                          : activeAddrTab === "tr"
                          ? "Adres: Örn. İstanbul, Türkiye"
                          : "Address: e.g. Istanbul, Turkey"
                      }
                      className="w-full rounded-xl border border-gray-300 dark:border-gray-700 px-3.5 py-2.5 text-sm bg-white dark:bg-gray-900 text-gray-900 dark:text-white focus:border-brand-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">
                      {isAr
                        ? "ملاحظة الواتساب الاختيارية (تظهر في بطاقة التواصل)"
                        : "Optional WhatsApp Note (shown in contact card)"}
                    </label>
                    <input
                      type="text"
                      dir={ADDRESS_TABS.find((t) => t.key === activeAddrTab)?.dir || "rtl"}
                      value={whatsAppNotes[activeAddrTab]}
                      onChange={(e) =>
                        setWhatsAppNotes((prev) => ({ ...prev, [activeAddrTab]: e.target.value }))
                      }
                      maxLength={100}
                      placeholder={
                        activeAddrTab === "ar"
                          ? "مثال: متاح من 9 صباحاً إلى 6 مساءً"
                          : activeAddrTab === "tr"
                          ? "Örn: Hafta içi 09:00 - 18:00"
                          : "e.g. Mon–Fri 9am–6pm"
                      }
                      className="w-full rounded-xl border border-gray-300 dark:border-gray-700 px-3.5 py-2.5 text-sm bg-white dark:bg-gray-900 text-gray-900 dark:text-white focus:border-brand-500 focus:outline-none"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Section 2: Social Links Repeater */}
            <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-xs dark:border-gray-800 dark:bg-white/[0.03] space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-bold text-gray-900 dark:text-white">
                    {isAr ? "2. روابط التواصل الاجتماعي" : "2. Social Media Links"} ({socialLinks.length} / {SOCIAL_PLATFORM_META.length})
                  </h2>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                    {isAr
                      ? "روابط HTTPS آمنة ومطابقة لكل منصة، وبحد أقصى رابط واحد لكل منصة."
                      : "HTTPS URLs only matching the selected platform host; max one link per platform."}
                  </p>
                </div>

                <button
                  type="button"
                  disabled={!firstUnusedPlatform || socialLinks.length >= MAX_SOCIAL_LINKS}
                  onClick={handleAddLink}
                  className="rounded-xl bg-gray-900 hover:bg-gray-800 dark:bg-white dark:text-gray-900 dark:hover:bg-gray-100 disabled:opacity-40 px-4 py-2 text-xs font-bold text-white transition-colors"
                >
                  + {isAr ? "إضافة منصة" : "Add Platform"}
                </button>
              </div>

              {socialLinksGeneralError && (
                <p className="text-xs text-red-600 dark:text-red-400 font-semibold">
                  {socialLinksGeneralError}
                </p>
              )}

              {socialLinks.length === 0 ? (
                <div className="rounded-xl border border-dashed border-gray-200 dark:border-gray-800 p-6 text-center text-xs text-gray-500 dark:text-gray-400">
                  {isAr
                    ? "لا توجد روابط سوشيال مضافة حالياً — سيتم إخفاء قسم أيقونات السوشيال في الموقع."
                    : "No social links added yet — the social icons section will be hidden on the public site."}
                </div>
              ) : (
                <div className="space-y-3">
                  {socialLinks.map((link, idx) => {
                    const urlError = getFieldError(
                      `socialLinks[${idx}].url`,
                      `SocialLinks[${idx}].Url`
                    );
                    const platformError = getFieldError(
                      `socialLinks[${idx}].platform`,
                      `SocialLinks[${idx}].Platform`
                    );
                    const meta = SOCIAL_PLATFORM_META.find((m) => m.platform === link.platform);

                    const dropdownOptions: DropdownOption[] = SOCIAL_PLATFORM_META.map((m) => ({
                      value: m.platform,
                      label: getPlatformLabel(m.platform, uiLocale),
                      icon: <SocialPlatformIcon platform={m.platform} className="w-4 h-4" />,
                      disabled: usedPlatforms.has(m.platform) && m.platform !== link.platform,
                    }));

                    return (
                      <div
                        key={`social-row-${idx}`}
                        className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-start rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-900/40 p-3.5"
                      >
                        {/* Platform Picker (CustomDropdown) */}
                        <div className="lg:col-span-3">
                          <CustomDropdown
                            label={isAr ? "المنصة" : "Platform"}
                            value={link.platform}
                            onChange={(val) =>
                              handleUpdateLink(idx, { platform: val as SocialPlatform })
                            }
                            options={dropdownOptions}
                            dir={dir as "rtl" | "ltr"}
                          />
                          {platformError && (
                            <p className="mt-1 text-xs text-red-600 dark:text-red-400 font-medium">
                              {platformError}
                            </p>
                          )}
                        </div>

                        {/* URL Input */}
                        <div className="lg:col-span-5">
                          <label
                            htmlFor={`social-url-${idx}`}
                            className="sr-only"
                          >
                            {isAr ? "رابط المنصة" : "Platform URL"}
                          </label>
                          <input
                            id={`social-url-${idx}`}
                            type="url"
                            dir="ltr"
                            value={link.url}
                            onChange={(e) => handleUpdateLink(idx, { url: e.target.value })}
                            placeholder={meta?.placeholder || "https://..."}
                            maxLength={500}
                            className={`w-full h-[50px] rounded-xl border px-3.5 text-sm bg-white dark:bg-gray-900 text-gray-900 dark:text-white focus:outline-none ${
                              urlError
                                ? "border-red-500 focus:border-red-500"
                                : "border-gray-200 dark:border-gray-800 focus:border-brand-500"
                            }`}
                          />
                          {urlError && (
                            <p className="mt-1 text-xs text-red-600 dark:text-red-400 font-medium">
                              {urlError}
                            </p>
                          )}
                        </div>

                        {/* Active Switch + Reorder + Remove */}
                        <div className="lg:col-span-4 flex flex-wrap items-center justify-between lg:justify-end gap-2 pt-1.5">
                          <button
                            type="button"
                            role="switch"
                            aria-checked={link.isActive}
                            onClick={() => handleUpdateLink(idx, { isActive: !link.isActive })}
                            className={`inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-bold transition-colors ${
                              link.isActive
                                ? "border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-300"
                                : "border-gray-300 bg-gray-100 text-gray-600 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-400"
                            }`}
                          >
                            <span
                              className={`h-2 w-2 rounded-full ${
                                link.isActive ? "bg-emerald-500" : "bg-gray-400"
                              }`}
                            />
                            <span>{link.isActive ? (isAr ? "مفعّل" : "Active") : isAr ? "معطّل" : "Inactive"}</span>
                          </button>

                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() => handleMoveLink(idx, -1)}
                              aria-label={isAr ? `تحريك ${link.platform} لأعلى` : `Move ${link.platform} up`}
                              className="h-9 w-9 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-xs font-bold text-gray-700 dark:text-gray-300 disabled:opacity-40 hover:bg-gray-100 dark:hover:bg-gray-700"
                            >
                              ↑
                            </button>
                            <button
                              type="button"
                              disabled={idx === socialLinks.length - 1}
                              onClick={() => handleMoveLink(idx, 1)}
                              aria-label={isAr ? `تحريك ${link.platform} لأسفل` : `Move ${link.platform} down`}
                              className="h-9 w-9 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-xs font-bold text-gray-700 dark:text-gray-300 disabled:opacity-40 hover:bg-gray-100 dark:hover:bg-gray-700"
                            >
                              ↓
                            </button>
                            <button
                              type="button"
                              onClick={() => handleRemoveLink(idx)}
                              aria-label={isAr ? `حذف ${link.platform}` : `Remove ${link.platform}`}
                              className="h-9 px-3 rounded-lg border border-red-200 dark:border-red-900/50 bg-red-50 dark:bg-red-950/30 text-xs font-bold text-red-600 dark:text-red-400 hover:bg-red-100"
                            >
                              {isAr ? "حذف" : "Remove"}
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Live Preview */}
              <div className="pt-4 border-t border-gray-100 dark:border-gray-800 space-y-2.5">
                <h3 className="text-xs font-bold text-gray-700 dark:text-gray-300">
                  {isAr ? "معاينة حية للشريط العلوي والفوتر:" : "Live Top Bar & Footer Icons Preview:"}
                </h3>
                <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-100 dark:bg-[#131416] px-4 py-3 flex flex-wrap items-center justify-between gap-4 text-xs text-gray-700 dark:text-gray-300">
                  <div className="flex flex-wrap items-center gap-4">
                    {phone.trim() && <span dir="ltr">{phone.trim()}</span>}
                    {whatsAppNumber.trim() && (
                      <span className="inline-flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-emerald-500" />
                        <span>{isAr ? "واتساب" : "WhatsApp"}</span>
                      </span>
                    )}
                    {email.trim() && <span dir="ltr">{email.trim()}</span>}
                    {addresses[activeAddrTab]?.trim() && (
                      <span>{addresses[activeAddrTab].trim()}</span>
                    )}
                    {!phone.trim() && !whatsAppNumber.trim() && !email.trim() && !addresses[activeAddrTab]?.trim() && (
                      <span className="text-gray-400">
                        {isAr ? "لا توجد بيانات تواصل مدخلة" : "No contact details entered"}
                      </span>
                    )}
                  </div>

                  {activePreviewLinks.length > 0 ? (
                    <div className="flex items-center gap-2.5 text-gray-600 dark:text-gray-300">
                      {activePreviewLinks.map((l) => (
                        <span
                          key={`preview-${l.platform}`}
                          title={getPlatformLabel(l.platform, uiLocale)}
                          className="w-8 h-8 rounded-lg bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 flex items-center justify-center text-gray-700 dark:text-gray-200"
                        >
                          <SocialPlatformIcon platform={l.platform} className="w-4 h-4" />
                        </span>
                      ))}
                    </div>
                  ) : (
                    <span className="text-gray-400">
                      {isAr ? "لا توجد أيقونات مفعلة" : "No active social icons"}
                    </span>
                  )}
                </div>
              </div>
            </div>
          </form>
        )}
      </div>
    </AuthGuard>
  );
}
