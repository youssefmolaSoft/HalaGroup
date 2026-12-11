"use client";

import React, { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { useRouter } from "@/i18n/routing";
import { useLanguage } from "@/context/LanguageContext";
import { useAuth } from "@/context/AuthContext";
import { getAdminVenues } from "@/lib/api/admin/venues";
import { getAdminSectors } from "@/lib/api/admin/sectors";
import { getAdminExhibitionById } from "@/lib/api/admin/exhibitions";
import { getAdminVisitorServices } from "@/lib/api/admin/visitorServices";
import { getPublicVisitorServices } from "@/lib/api/visitorServices";
import { getPublicSiteSettings } from "@/lib/api/siteSettings";
import { getAccessToken } from "@/lib/api/auth";
import { createExhibitionAction, updateExhibitionAction } from "@/actions/exhibitions";
import { Venue, Sector, AdminVisitorService } from "@/types/entities";
import {
  AdminExhibitionTranslation,
  CreateExhibitionPayload,
  ExhibitionType,
} from "@/types/adminExhibitions";
import { FileUploadField } from "@/components/common/FileUploadField";
import { GalleryUploadField } from "@/components/common/GalleryUploadField";
import { ExhibitionWhatsAppField } from "@/components/admin/ExhibitionWhatsAppField";
import CustomSelect, { CustomSelectOption } from "@/components/form/CustomSelect";
import { RichTextEditor } from "@/components/form/RichTextEditor";
import {
  TabLang,
  validateExhibitionForm,
  mapBackendFieldErrors,
  generateSlug,
} from "@/lib/validations/exhibitionValidation";

interface AdminEventFormClientProps {
  mode: "create" | "edit";
  eventType: ExhibitionType;
  eventId?: string;
}

export function AdminEventFormClient({
  mode,
  eventType,
  eventId,
}: AdminEventFormClientProps) {
  const isEdit = mode === "edit";
  const isConference = eventType === ExhibitionType.Conference;
  const basePath = isConference ? "/admin/conferences" : "/admin/exhibitions";
  const t = useTranslations("adminEvents");

  const router = useRouter();
  const { language, dir } = useLanguage();
  const { hasPermission } = useAuth();
  const isAr = language === "ar" || dir === "rtl";
  const canReadAllServices = hasPermission("Permissions.VisitorServices.Manage");

  const [activeTab, setActiveTab] = useState<TabLang>("ar");
  const [loading, setLoading] = useState(false);
  const [fetchingData, setFetchingData] = useState(true);
  const [venues, setVenues] = useState<Venue[]>([]);
  const [sectors, setSectors] = useState<Sector[]>([]);
  const [allVisitorServices, setAllVisitorServices] = useState<AdminVisitorService[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [tabErrors, setTabErrors] = useState<Record<TabLang, boolean>>({
    ar: false,
    en: false,
    tr: false,
  });

  const clearFieldError = (key: string) => {
    setFieldErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  // Fixed event type from entry point (immutable after creation)
  const [resolvedType, setResolvedType] = useState<ExhibitionType>(eventType);

  // Event Fields
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const startDateRef = useRef<HTMLInputElement>(null);
  const endDateRef = useRef<HTMLInputElement>(null);
  const [timeZoneId, setTimeZoneId] = useState("Europe/Istanbul");
  const [editionNumber, setEditionNumber] = useState<number | undefined>(undefined);
  const [isFeatured, setIsFeatured] = useState(false);
  const [venueId, setVenueId] = useState("");
  const [selectedSectorIds, setSelectedSectorIds] = useState<string[]>([]);
  const [selectedVisitorServiceIds, setSelectedVisitorServiceIds] = useState<string[]>([]);
  const [initialVisitorServiceIds, setInitialVisitorServiceIds] = useState<string[]>([]);
  const [coverImageUrl, setCoverImageUrl] = useState("");
  const [galleryImages, setGalleryImages] = useState<string[]>([]);
  const [brochureUrl, setBrochureUrl] = useState("");
  const [officialWebsiteUrl, setOfficialWebsiteUrl] = useState("");
  const [organizerName, setOrganizerName] = useState("");
  const [contactPersonName, setContactPersonName] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [registrationWhatsAppNumber, setRegistrationWhatsAppNumber] = useState("");
  const [globalWhatsAppNumber, setGlobalWhatsAppNumber] = useState<string | null>(null);
  const [isDirty, setIsDirty] = useState(false);

  const [translations, setTranslations] = useState<Record<TabLang, AdminExhibitionTranslation>>({
    ar: { locale: "ar", name: "", slug: "", shortDescription: "", description: "", seoTitle: "", seoDescription: "" },
    en: { locale: "en", name: "", slug: "", shortDescription: "", description: "", seoTitle: "", seoDescription: "" },
    tr: { locale: "tr", name: "", slug: "", shortDescription: "", description: "", seoTitle: "", seoDescription: "" },
  });

  const [slugManuallyEdited, setSlugManuallyEdited] = useState<Record<TabLang, boolean>>({
    ar: isEdit,
    en: isEdit,
    tr: isEdit,
  });

  useEffect(() => {
    if (!isDirty) return;
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [isDirty]);

  useEffect(() => {
    async function init() {
      try {
        const visitorServicesPromise = canReadAllServices
          ? getAdminVisitorServices(language).catch(() => [])
          : getPublicVisitorServices(language)
              .then((list) =>
                list.map((vs) => ({
                  ...vs,
                  displayOrder: 0,
                  isActive: true,
                  translations: [],
                  createdAtUtc: "",
                }))
              )
              .catch(() => []);

        const [vList, sList, vsList, siteSettings, existing] = await Promise.all([
          getAdminVenues(language),
          getAdminSectors(language),
          visitorServicesPromise,
          getPublicSiteSettings(language).catch(() => null),
          isEdit && eventId ? getAdminExhibitionById(eventId, language) : Promise.resolve(null),
        ]);

        setVenues(vList);
        setSectors(sList);
        setAllVisitorServices(Array.isArray(vsList) ? vsList : []);
        setGlobalWhatsAppNumber(siteSettings?.whatsAppNumber || null);

        if (isEdit && existing) {
          setResolvedType(
            existing.type === ExhibitionType.Conference
              ? ExhibitionType.Conference
              : ExhibitionType.Exhibition
          );
          setStartDate(existing.startDate ? existing.startDate.split("T")[0] : "");
          setEndDate(existing.endDate ? existing.endDate.split("T")[0] : "");
          setTimeZoneId(existing.timeZoneId || "Europe/Istanbul");
          setEditionNumber(existing.editionNumber);
          setIsFeatured(existing.isFeatured);
          setVenueId(existing.venueId);
          setSelectedSectorIds(existing.sectorIds || []);
          const linkedServices = existing.visitorServiceIds || [];
          setSelectedVisitorServiceIds(linkedServices);
          setInitialVisitorServiceIds(linkedServices);
          setCoverImageUrl(existing.coverImageUrl || "");
          setGalleryImages(existing.gallery || []);
          setBrochureUrl(existing.brochureUrl || "");
          setOfficialWebsiteUrl(existing.officialWebsiteUrl || "");
          setOrganizerName(existing.organizerName || "");
          setContactPersonName(existing.contactPersonName || "");
          setContactPhone(existing.contactPhone || "");
          setRegistrationWhatsAppNumber(
            existing.registrationWhatsAppNumber ? `+${existing.registrationWhatsAppNumber}` : ""
          );

          const newTrans: Record<TabLang, AdminExhibitionTranslation> = {
            ar: { locale: "ar", name: "", slug: "", shortDescription: "", description: "", seoTitle: "", seoDescription: "" },
            en: { locale: "en", name: "", slug: "", shortDescription: "", description: "", seoTitle: "", seoDescription: "" },
            tr: { locale: "tr", name: "", slug: "", shortDescription: "", description: "", seoTitle: "", seoDescription: "" },
          };

          existing.translations.forEach((tr) => {
            const loc = tr.locale as TabLang;
            if (newTrans[loc]) {
              newTrans[loc] = { ...tr };
            }
          });

          setTranslations(newTrans);
          setIsDirty(false);
        } else if (!isEdit && vList.length > 0) {
          setVenueId(vList[0].id);
        }
      } catch {
        setError(t("common.serverError"));
      } finally {
        setFetchingData(false);
      }
    }

    init();
  }, [isEdit, eventId, language, canReadAllServices, t]);

  const handleTranslationChange = (
    lang: TabLang,
    field: keyof AdminExhibitionTranslation,
    value: string
  ) => {
    setIsDirty(true);
    clearFieldError(`translations.${lang}.${field}`);
    setTranslations((prev) => {
      const current = prev[lang];
      const updated = { ...current, [field]: value };

      if (field === "name") {
        if (!slugManuallyEdited[lang] || !current.slug.trim()) {
          updated.slug = generateSlug(value);
          clearFieldError(`translations.${lang}.slug`);
        }
      } else if (field === "slug") {
        if (value.trim()) {
          setSlugManuallyEdited((s) => ({ ...s, [lang]: true }));
        } else {
          setSlugManuallyEdited((s) => ({ ...s, [lang]: false }));
          updated.slug = generateSlug(current.name);
        }
      }

      return {
        ...prev,
        [lang]: updated,
      };
    });
  };

  const toggleSector = (sectorId: string) => {
    setIsDirty(true);
    setSelectedSectorIds((prev) =>
      prev.includes(sectorId) ? prev.filter((s) => s !== sectorId) : [...prev, sectorId]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setFieldErrors({});
    setTabErrors({ ar: false, en: false, tr: false });

    const validation = validateExhibitionForm(
      {
        startDate,
        endDate,
        timeZoneId,
        editionNumber,
        venueId,
        officialWebsiteUrl,
        brochureUrl,
        coverImageUrl,
        contactPersonName,
        contactPhone,
        registrationWhatsAppNumber,
        translations,
      },
      isAr
    );

    if (!validation.isValid || startDateRef.current?.validity?.badInput || endDateRef.current?.validity?.badInput) {
      const mergedErrors = { ...validation.errors };
      if (startDateRef.current?.validity?.badInput) {
        mergedErrors.startDate = isAr
          ? "تاريخ البداية غير صالح (تحقق من عدد أيام الشهر)."
          : "Invalid start date (check days in month).";
      }
      if (endDateRef.current?.validity?.badInput) {
        mergedErrors.endDate = isAr
          ? "تاريخ النهاية غير صالح (تحقق من عدد أيام الشهر)."
          : "Invalid end date (check days in month).";
      }
      setFieldErrors(mergedErrors);
      setTabErrors(validation.tabErrors);

      const firstErrorTab = (["ar", "en", "tr"] as TabLang[]).find(
        (l) => validation.tabErrors[l]
      );
      if (firstErrorTab) {
        setActiveTab(firstErrorTab);
      }

      setError(t("common.validationSummary"));
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    const validTranslations = Object.values(translations).filter((tr) => tr.name.trim() !== "");

    const payload: CreateExhibitionPayload = {
      type: resolvedType,
      startDate,
      endDate,
      timeZoneId,
      editionNumber: editionNumber ? Number(editionNumber) : undefined,
      isFeatured,
      venueId,
      sectorIds: selectedSectorIds,
      visitorServiceIds: selectedVisitorServiceIds,
      coverImageUrl: coverImageUrl.trim() || undefined,
      gallery: galleryImages,
      brochureUrl: brochureUrl.trim() || undefined,
      officialWebsiteUrl: officialWebsiteUrl.trim() || undefined,
      organizerName: organizerName.trim() || undefined,
      contactPersonName: contactPersonName.trim() || undefined,
      contactPhone: contactPhone.trim() || undefined,
      registrationWhatsAppNumber: registrationWhatsAppNumber.trim() || undefined,
      translations: validTranslations,
    };

    setLoading(true);
    try {
      const res = isEdit && eventId
        ? await updateExhibitionAction(eventId, payload, language, getAccessToken() || undefined)
        : await createExhibitionAction(payload, language, getAccessToken() || undefined);

      if (!res.success) {
        if (res.fieldErrors) {
          setFieldErrors(mapBackendFieldErrors(res.fieldErrors));
        }
        setError(res.error || t("common.unexpectedError"));
        window.scrollTo({ top: 0, behavior: "smooth" });
      } else {
        setIsDirty(false);
        router.push(basePath);
      }
    } catch {
      setError(t("common.unexpectedError"));
    } finally {
      setLoading(false);
    }
  };

  if (fetchingData) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-brand-500"></div>
      </div>
    );
  }

  const effectiveTypeKey =
    resolvedType === ExhibitionType.Conference ? "conference" : "exhibition";

  return (
    <div className="space-y-6">
      {/* Header + Read-only Type Badge */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
              {isEdit ? t(`${effectiveTypeKey}.editTitle`) : t(`${effectiveTypeKey}.createTitle`)}
            </h1>
            <span
              className="inline-flex items-center gap-1.5 rounded-full border border-brand-200 bg-brand-50 px-3 py-1 text-xs font-bold text-brand-700 dark:border-brand-800/60 dark:bg-brand-950/40 dark:text-brand-300"
              title={t("typeBadge.immutableNote")}
            >
              <span>{t(`typeBadge.${effectiveTypeKey}`)}</span>
            </span>
          </div>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
            {isEdit ? t(`${effectiveTypeKey}.editSubtitle`) : t(`${effectiveTypeKey}.createSubtitle`)}
          </p>
        </div>

        <button
          type="button"
          onClick={() => router.push(basePath)}
          className="px-4 py-2 border border-gray-300 dark:border-gray-700 rounded-lg text-sm font-semibold hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors self-start sm:self-auto"
        >
          {t("common.cancelAndReturn")}
        </button>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 dark:bg-red-900/20 dark:border-red-900/50 dark:text-red-300 text-sm">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="space-y-8">
        {/* Card 1: Core Details */}
        <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 p-6 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4 border-b border-gray-100 dark:border-gray-700 pb-3">
            <h2 className="text-lg font-bold text-gray-900 dark:text-white">
              {isAr ? "1. البيانات الأساسية والمواعيد" : "1. Core & Schedule Details"}
            </h2>
            <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
              <span>{t("typeBadge.label")}:</span>
              <span className="rounded-md bg-gray-100 dark:bg-gray-900 px-2.5 py-1 font-bold text-gray-800 dark:text-gray-200 border border-gray-200 dark:border-gray-700">
                {t(`typeBadge.${effectiveTypeKey}`)}
              </span>
              <span className="hidden sm:inline text-[11px] text-gray-400">
                ({t("typeBadge.immutableNote")})
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                {isAr ? "تاريخ البداية *" : "Start Date *"}
              </label>
              <input
                ref={startDateRef}
                type="date"
                value={startDate}
                onChange={(e) => {
                  setIsDirty(true);
                  setStartDate(e.target.value);
                  clearFieldError("startDate");
                  clearFieldError("endDate");
                }}
                className={`w-full px-3.5 py-2.5 rounded-lg border dark:bg-gray-900 text-sm ${
                  fieldErrors.startDate
                    ? "border-red-500 focus:border-red-500"
                    : "border-gray-300 dark:border-gray-700"
                }`}
              />
              {fieldErrors.startDate && (
                <p className="mt-1 text-xs text-red-600">{fieldErrors.startDate}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                {isAr ? "تاريخ النهاية *" : "End Date *"}
              </label>
              <input
                ref={endDateRef}
                type="date"
                min={startDate || undefined}
                value={endDate}
                onChange={(e) => {
                  setIsDirty(true);
                  setEndDate(e.target.value);
                  clearFieldError("endDate");
                }}
                className={`w-full px-3.5 py-2.5 rounded-lg border dark:bg-gray-900 text-sm ${
                  fieldErrors.endDate
                    ? "border-red-500 focus:border-red-500"
                    : "border-gray-300 dark:border-gray-700"
                }`}
              />
              {fieldErrors.endDate && (
                <p className="mt-1 text-xs text-red-600">{fieldErrors.endDate}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                {isAr ? "المنطقة الزمنية" : "Time Zone"}
              </label>
              <CustomSelect
                value={timeZoneId}
                onChange={(val) => {
                  setIsDirty(true);
                  setTimeZoneId(val);
                  clearFieldError("timeZoneId");
                }}
                options={[
                  { value: "Europe/Istanbul", label: "Europe/Istanbul (GMT+3)" },
                  { value: "Asia/Riyadh", label: "Asia/Riyadh (GMT+3)" },
                  { value: "Asia/Dubai", label: "Asia/Dubai (GMT+4)" },
                  { value: "UTC", label: "UTC" },
                ]}
              />
              {fieldErrors.timeZoneId && (
                <p className="mt-1 text-xs text-red-600">{fieldErrors.timeZoneId}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                {isAr ? "رقم النسخة" : "Edition Number"}
              </label>
              <input
                type="number"
                placeholder={isAr ? "مثال: 8" : "e.g. 8"}
                value={editionNumber || ""}
                onChange={(e) => {
                  setIsDirty(true);
                  setEditionNumber(e.target.value ? Number(e.target.value) : undefined);
                  clearFieldError("editionNumber");
                }}
                className={`w-full px-3.5 py-2.5 rounded-lg border dark:bg-gray-900 text-sm ${
                  fieldErrors.editionNumber
                    ? "border-red-500 focus:border-red-500"
                    : "border-gray-300 dark:border-gray-700"
                }`}
              />
              <p className="mt-1 text-xs text-gray-400">
                {isAr ? "اختياري — مثال: 8" : "Optional — e.g. 8"}
              </p>
              {fieldErrors.editionNumber && (
                <p className="mt-1 text-xs text-red-600">{fieldErrors.editionNumber}</p>
              )}
            </div>

            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                {isAr ? "المكان (Venue) *" : "Venue *"}
              </label>
              <CustomSelect
                value={venueId}
                onChange={(val) => {
                  setIsDirty(true);
                  setVenueId(val);
                  clearFieldError("venueId");
                }}
                searchable
                searchPlaceholder={isAr ? "ابحث عن المكان..." : "Search venue..."}
                placeholder={isAr ? "اختر المكان" : "Select a venue"}
                options={venues.map((v) => ({
                  value: v.id,
                  label: v.name,
                  description: `${v.city}، ${v.country}`,
                }))}
              />
              {fieldErrors.venueId && (
                <p className="mt-1 text-xs text-red-600">{fieldErrors.venueId}</p>
              )}
            </div>
          </div>

          {/* Sectors */}
          <div className="mt-6">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              {isAr ? "القطاعات والتصنيفات (Sectors)" : "Sectors"}
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
              {sectors.map((s) => {
                const isSelected = selectedSectorIds.includes(s.id);
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => toggleSector(s.id)}
                    className={`flex items-center gap-2 p-3 rounded-xl border text-xs font-semibold transition-all text-start ${
                      isSelected
                        ? "border-brand-500 bg-brand-50 text-brand-700 dark:bg-brand-900/30 dark:text-brand-300"
                        : "border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700/50"
                    }`}
                  >
                    <span>{isSelected ? "✓" : "+"}</span>
                    <span>{s.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Visitor Services */}
          <div className="mt-6">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              {isAr ? "خدمات برنامج الزوار الدوليين (Visitor Services)" : "Visitor Services"}
            </label>
            <CustomSelect
              multiple
              searchable
              ariaLabel={isAr ? "خدمات الزوار" : "Visitor services"}
              options={(() => {
                const opts: CustomSelectOption[] = [];
                const seen = new Set<string>();

                allVisitorServices.forEach((vs) => {
                  const isCurrentlySelected = selectedVisitorServiceIds.includes(vs.id);
                  const wasInitiallyLinked = initialVisitorServiceIds.includes(vs.id);
                  if (vs.isActive || (wasInitiallyLinked && isCurrentlySelected)) {
                    seen.add(vs.id);
                    opts.push({
                      value: vs.id,
                      label: vs.name,
                      description: vs.description || undefined,
                      badge: !vs.isActive ? (isAr ? "غير نشط" : "Inactive") : undefined,
                      disabled: !vs.isActive,
                    });
                  }
                });

                selectedVisitorServiceIds.forEach((linkedId) => {
                  if (!seen.has(linkedId) && initialVisitorServiceIds.includes(linkedId)) {
                    opts.push({
                      value: linkedId,
                      label: isAr ? `خدمة معطّلة (${linkedId.slice(0, 6)})` : `Inactive Service (${linkedId.slice(0, 6)})`,
                      badge: isAr ? "غير نشط" : "Inactive",
                      disabled: true,
                    });
                  }
                });

                return opts;
              })()}
              selectedValues={selectedVisitorServiceIds}
              onMultiChange={(vals) => {
                setIsDirty(true);
                setSelectedVisitorServiceIds(vals);
              }}
              placeholder={isAr ? "اختر خدمات برنامج الزوار..." : "Select visitor services..."}
              searchPlaceholder={isAr ? "ابحث عن خدمة..." : "Search services..."}
            />
          </div>

          {/* Featured Checkbox */}
          <div className="mt-6 flex flex-wrap gap-6 pt-4 border-t border-gray-100 dark:border-gray-700">
            <label className="flex items-center gap-2 cursor-pointer text-sm font-medium text-gray-700 dark:text-gray-300">
              <input
                type="checkbox"
                checked={isFeatured}
                onChange={(e) => {
                  setIsDirty(true);
                  setIsFeatured(e.target.checked);
                }}
                className="rounded text-brand-600 focus:ring-brand-500"
              />
              <span>{t(`${effectiveTypeKey}.featuredLabel`)}</span>
            </label>
          </div>
        </div>

        {/* Card 2: Multi-Language Content */}
        <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 p-4 sm:p-6 shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4 border-b border-gray-100 dark:border-gray-700 pb-3">
            <h2 className="text-lg font-bold text-gray-900 dark:text-white">
              {isAr ? "2. المحتوى والترجمات" : "2. Content & Translations"}
            </h2>

            <div className="flex flex-wrap gap-2">
              {(["ar", "en", "tr"] as TabLang[]).map((lang) => (
                <button
                  key={lang}
                  type="button"
                  onClick={() => setActiveTab(lang)}
                  className={`relative px-3.5 sm:px-4 py-1.5 rounded-lg text-sm font-bold transition-colors ${
                    activeTab === lang
                      ? "bg-brand-500 text-white shadow-xs"
                      : tabErrors[lang]
                      ? "bg-red-50 text-red-700 border border-red-300 dark:bg-red-900/30 dark:text-red-300"
                      : "bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-200"
                  }`}
                >
                  {lang === "ar"
                    ? isAr
                      ? "العربية *"
                      : "العربية (Required)"
                    : lang === "en"
                    ? "English"
                    : "Türkçe"}
                  {tabErrors[lang] && (
                    <span className="inline-block w-2 h-2 rounded-full bg-red-500 ms-1.5 align-middle" />
                  )}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  {t(`${effectiveTypeKey}.nameSearchLabel`)} ({activeTab.toUpperCase()}) {activeTab === "ar" && <span className="text-brand-500">*</span>}
                </label>
                <input
                  type="text"
                  value={translations[activeTab].name}
                  onChange={(e) => handleTranslationChange(activeTab, "name", e.target.value)}
                  className={`w-full px-3.5 py-2.5 rounded-lg border dark:bg-gray-900 text-sm ${
                    fieldErrors[`translations.${activeTab}.name`]
                      ? "border-red-500 focus:border-red-500"
                      : "border-gray-300 dark:border-gray-700"
                  }`}
                />
                {fieldErrors[`translations.${activeTab}.name`] && (
                  <p className="mt-1 text-xs text-red-600">
                    {fieldErrors[`translations.${activeTab}.name`]}
                  </p>
                )}
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                    {isAr ? `الرابط الدائم Slug (${activeTab.toUpperCase()})` : `Slug (${activeTab.toUpperCase()})`} {activeTab === "ar" && <span className="text-brand-500">*</span>}
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      const newSlug = generateSlug(translations[activeTab].name);
                      setSlugManuallyEdited((prev) => ({ ...prev, [activeTab]: false }));
                      handleTranslationChange(activeTab, "slug", newSlug);
                    }}
                    className="text-xs text-brand-600 hover:text-brand-700 dark:text-brand-400 font-semibold flex items-center gap-1 transition-colors"
                  >
                    <span>⚡</span>
                    <span>{isAr ? "توليد تلقائي من العنوان" : "Generate from title"}</span>
                  </button>
                </div>
                <input
                  type="text"
                  value={translations[activeTab].slug}
                  onChange={(e) => handleTranslationChange(activeTab, "slug", e.target.value)}
                  className={`w-full px-3.5 py-2.5 rounded-lg border dark:bg-gray-900 text-sm ${
                    fieldErrors[`translations.${activeTab}.slug`]
                      ? "border-red-500 focus:border-red-500"
                      : "border-gray-300 dark:border-gray-700"
                  }`}
                />
                {fieldErrors[`translations.${activeTab}.slug`] && (
                  <p className="mt-1 text-xs text-red-600">
                    {fieldErrors[`translations.${activeTab}.slug`]}
                  </p>
                )}
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                  {isAr ? "الوصف المختصر" : "Short Description"}
                </label>
                <span
                  className={`text-xs ${
                    (translations[activeTab].shortDescription?.length || 0) > 160
                      ? "text-red-600 font-bold"
                      : "text-gray-400"
                  }`}
                >
                  {translations[activeTab].shortDescription?.length || 0} / 160
                </span>
              </div>
              <textarea
                rows={2}
                value={translations[activeTab].shortDescription || ""}
                onChange={(e) => handleTranslationChange(activeTab, "shortDescription", e.target.value)}
                className={`w-full px-3.5 py-2.5 rounded-lg border dark:bg-gray-900 text-sm ${
                  fieldErrors[`translations.${activeTab}.shortDescription`]
                    ? "border-red-500 focus:border-red-500"
                    : "border-gray-300 dark:border-gray-700"
                }`}
              />
              {fieldErrors[`translations.${activeTab}.shortDescription`] && (
                <p className="mt-1 text-xs text-red-600">
                  {fieldErrors[`translations.${activeTab}.shortDescription`]}
                </p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                {isAr ? "الوصف الكامل والتفاصيل" : "Full Description"}
              </label>
              <RichTextEditor
                value={translations[activeTab].description || ""}
                onChange={(html) => handleTranslationChange(activeTab, "description", html)}
                dir={activeTab === "ar" ? "rtl" : "ltr"}
                isAr={isAr}
                placeholder={isAr ? "اكتب التفاصيل وأهم المميزات كقائمة نقطية..." : "Write details and highlights as bullet points..."}
              />
            </div>

            {/* Per-Locale SEO Settings & SERP Preview */}
            <div className="pt-4 mt-4 border-t border-gray-100 dark:border-gray-700 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-gray-800 dark:text-gray-200">
                  {isAr ? `تحسين محركات البحث (SEO — ${activeTab.toUpperCase()})` : `SEO Metadata (${activeTab.toUpperCase()})`}
                </h3>
                <span className="text-xs text-gray-400">
                  {isAr ? "اتركهما فارغين للتوليد التلقائي من اسم ووصف الفعالية" : "Leave empty to auto-generate from name & description"}
                </span>
              </div>

              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                    {isAr ? "عنوان SEO (Meta Title)" : "SEO Title"}
                  </label>
                  <span
                    className={`text-xs ${
                      (translations[activeTab].seoTitle?.length || 0) > 60
                        ? "text-amber-600 font-bold"
                        : "text-gray-400"
                    }`}
                  >
                    {translations[activeTab].seoTitle?.length || 0} / 60
                  </span>
                </div>
                <input
                  type="text"
                  maxLength={100}
                  value={translations[activeTab].seoTitle || ""}
                  onChange={(e) => handleTranslationChange(activeTab, "seoTitle", e.target.value)}
                  placeholder={
                    translations[activeTab].name
                      ? `${translations[activeTab].name} | ${activeTab === "ar" ? "هلا جروب" : "Hala Group"}`
                      : isAr
                      ? "توليد تلقائي: اسم المعرض | هلا جروب"
                      : "Auto-generated: Event Name | Hala Group"
                  }
                  className={`w-full px-3.5 py-2 rounded-lg border dark:bg-gray-900 text-sm ${
                    fieldErrors[`translations.${activeTab}.seoTitle`]
                      ? "border-red-500 focus:border-red-500"
                      : "border-gray-300 dark:border-gray-700"
                  }`}
                />
                {fieldErrors[`translations.${activeTab}.seoTitle`] && (
                  <p className="mt-1 text-xs text-red-600">
                    {fieldErrors[`translations.${activeTab}.seoTitle`]}
                  </p>
                )}
              </div>

              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                    {isAr ? "وصف SEO (Meta Description)" : "SEO Description"}
                  </label>
                  <span
                    className={`text-xs ${
                      (translations[activeTab].seoDescription?.length || 0) > 160
                        ? "text-amber-600 font-bold"
                        : "text-gray-400"
                    }`}
                  >
                    {translations[activeTab].seoDescription?.length || 0} / 160
                  </span>
                </div>
                <textarea
                  rows={2}
                  maxLength={200}
                  value={translations[activeTab].seoDescription || ""}
                  onChange={(e) => handleTranslationChange(activeTab, "seoDescription", e.target.value)}
                  placeholder={
                    translations[activeTab].shortDescription ||
                    (isAr
                      ? "توليد تلقائي من الوصف المختصر أو التفاصيل الكاملة..."
                      : "Auto-generated from short description or full details...")
                  }
                  className={`w-full px-3.5 py-2 rounded-lg border dark:bg-gray-900 text-sm ${
                    fieldErrors[`translations.${activeTab}.seoDescription`]
                      ? "border-red-500 focus:border-red-500"
                      : "border-gray-300 dark:border-gray-700"
                  }`}
                />
                {(translations[activeTab].seoDescription?.trim().length || 0) > 0 &&
                  (translations[activeTab].seoDescription?.trim().length || 0) < 70 && (
                    <p className="mt-1 text-xs text-amber-600 dark:text-amber-400">
                      {isAr
                        ? "تنبيه (غير مانع للحفظ): يفضّل أن يكون وصف SEO بين 70 و 160 حرفاً لتحسين الظهور في نتائج البحث."
                        : "Advisory: SEO descriptions between 70 and 160 characters perform better in search results."}
                    </p>
                  )}
                {fieldErrors[`translations.${activeTab}.seoDescription`] && (
                  <p className="mt-1 text-xs text-red-600">
                    {fieldErrors[`translations.${activeTab}.seoDescription`]}
                  </p>
                )}
              </div>

              {/* Live Google SERP Preview */}
              <div className="rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/60 p-4">
                <span className="block text-[11px] font-semibold uppercase tracking-wide text-gray-400 mb-2">
                  {isAr ? "معاينة نتيجة البحث (Google SERP Preview)" : "Google SERP Preview"}
                </span>
                <p className="text-xs text-emerald-700 dark:text-emerald-400 truncate" dir="ltr">
                  {`https://halagroup.com.tr${activeTab === "ar" ? "" : `/${activeTab}`}/${isConference ? "conferences" : "exhibitions"}/${translations[activeTab].slug || "event-slug"}`}
                </p>
                <p className="text-base font-medium text-blue-700 dark:text-blue-400 mt-0.5 line-clamp-1">
                  {translations[activeTab].seoTitle?.trim() ||
                    `${translations[activeTab].name || (isAr ? "اسم الفعالية" : "Event Name")} | ${activeTab === "ar" ? "هلا جروب" : "Hala Group"}`}
                </p>
                <p className="text-xs text-gray-600 dark:text-gray-300 mt-0.5 line-clamp-2">
                  {translations[activeTab].seoDescription?.trim() ||
                    translations[activeTab].shortDescription?.trim() ||
                    (isAr ? "سيتم توليد الوصف تلقائياً من تفاصيل الفعالية." : "Description will be auto-generated from event details.")}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Card 3: Media & Internal Contact */}
        <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 p-6 shadow-xs">
          <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-4 border-b border-gray-100 dark:border-gray-700 pb-3">
            {isAr ? "3. الوسائط والصور وبيانات التواصل" : "3. Media, Brochure & Contact Details"}
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <FileUploadField
              label={isAr ? "صورة الغلاف (Cover Image)" : "Cover Image"}
              value={coverImageUrl}
              onChange={(u) => {
                setIsDirty(true);
                setCoverImageUrl(u);
              }}
              folder={isConference ? "conferences/covers" : "exhibitions/covers"}
              isAr={isAr}
              helperText={isAr ? "اختر صورة الغلاف الرئيسية من جهازك" : "Upload cover image from your PC"}
            />

            <FileUploadField
              label={isAr ? "البروشور (PDF)" : "Brochure (PDF)"}
              value={brochureUrl}
              onChange={(u) => {
                setIsDirty(true);
                setBrochureUrl(u);
              }}
              folder={isConference ? "conferences/brochures" : "exhibitions/brochures"}
              accept="application/pdf"
              allowedTypes={["application/pdf"]}
              maxSizeMb={10}
              isAr={isAr}
              helperText={isAr ? "ملف PDF فقط بحد أقصى 10 ميجابايت" : "PDF file only, max 10 MB"}
            />
          </div>

          <div className="mt-6 pt-6 border-t border-gray-100 dark:border-gray-700">
            <GalleryUploadField
              label={isAr ? "ألبوم الصور (Photo Gallery)" : "Photo Gallery"}
              images={galleryImages}
              onChange={(imgs) => {
                setIsDirty(true);
                setGalleryImages(imgs);
              }}
              folder={isConference ? "conferences/gallery" : "exhibitions/gallery"}
              isAr={isAr}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6 pt-6 border-t border-gray-100 dark:border-gray-700">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                {isAr ? "الموقع الرسمي (Official Website)" : "Official Website URL"}
              </label>
              <input
                type="url"
                value={officialWebsiteUrl}
                onChange={(e) => {
                  setIsDirty(true);
                  setOfficialWebsiteUrl(e.target.value);
                  clearFieldError("officialWebsiteUrl");
                }}
                placeholder="https://..."
                className={`w-full px-3.5 py-2.5 rounded-lg border dark:bg-gray-900 text-sm ${
                  fieldErrors.officialWebsiteUrl
                    ? "border-red-500 focus:border-red-500"
                    : "border-gray-300 dark:border-gray-700"
                }`}
              />
              {fieldErrors.officialWebsiteUrl && (
                <p className="mt-1 text-xs text-red-600">{fieldErrors.officialWebsiteUrl}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                {isAr ? "الجهة المنظمة (Organizer Name)" : "Organizer Name"}
              </label>
              <input
                type="text"
                value={organizerName}
                onChange={(e) => {
                  setIsDirty(true);
                  setOrganizerName(e.target.value);
                }}
                className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 dark:border-gray-700 dark:bg-gray-900 text-sm"
              />
            </div>
          </div>

          <div className="mt-6">
            <ExhibitionWhatsAppField
              value={registrationWhatsAppNumber}
              onChange={(val) => {
                setIsDirty(true);
                setRegistrationWhatsAppNumber(val);
                clearFieldError("registrationWhatsAppNumber");
              }}
              globalWhatsAppNumber={globalWhatsAppNumber}
              error={fieldErrors.registrationWhatsAppNumber}
              isAr={isAr}
              customLabel={t(`${effectiveTypeKey}.whatsappFieldLabel`)}
            />
          </div>

          <div className="mt-6 rounded-xl border border-amber-200 bg-amber-50/40 p-4 dark:border-amber-900/40 dark:bg-amber-950/20">
            <h3 className="text-sm font-bold text-amber-900 dark:text-amber-300 mb-3">
              {isAr ? "بيانات التواصل الداخلية (لا تظهر في الموقع)" : "Internal contact (not shown on the website)"}
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                  {isAr ? "اسم مسؤول التواصل" : "Contact Person Name"}
                </label>
                <input
                  type="text"
                  maxLength={150}
                  value={contactPersonName}
                  onChange={(e) => {
                    setIsDirty(true);
                    setContactPersonName(e.target.value);
                    clearFieldError("contactPersonName");
                  }}
                  className={`w-full px-3.5 py-2 rounded-lg border dark:bg-gray-900 text-sm ${
                    fieldErrors.contactPersonName
                      ? "border-red-500 focus:border-red-500"
                      : "border-gray-300 dark:border-gray-700"
                  }`}
                />
                {fieldErrors.contactPersonName && (
                  <p className="mt-1 text-xs text-red-600">{fieldErrors.contactPersonName}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                  {isAr ? "رقم الهاتف (دولي)" : "Contact Phone (International)"}
                </label>
                <input
                  type="tel"
                  dir="ltr"
                  maxLength={20}
                  placeholder="+905551234567"
                  value={contactPhone}
                  onChange={(e) => {
                    setIsDirty(true);
                    setContactPhone(e.target.value);
                    clearFieldError("contactPhone");
                  }}
                  className={`w-full px-3.5 py-2 rounded-lg border dark:bg-gray-900 text-sm ${
                    fieldErrors.contactPhone
                      ? "border-red-500 focus:border-red-500"
                      : "border-gray-300 dark:border-gray-700"
                  }`}
                />
                {fieldErrors.contactPhone && (
                  <p className="mt-1 text-xs text-red-600">{fieldErrors.contactPhone}</p>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Submit */}
        <div className="flex items-center justify-end gap-4 pt-4">
          <button
            type="button"
            onClick={() => router.push(basePath)}
            className="px-6 py-2.5 rounded-xl border border-gray-300 dark:border-gray-700 font-semibold text-sm hover:bg-gray-50 dark:hover:bg-gray-800"
          >
            {t("common.cancel")}
          </button>

          <button
            type="submit"
            disabled={loading}
            className="px-8 py-2.5 rounded-xl bg-brand-500 hover:bg-brand-600 disabled:opacity-50 text-white font-bold text-sm shadow-md transition-colors"
          >
            {loading
              ? isEdit
                ? t("common.saving")
                : t("common.creating")
              : isEdit
              ? t("common.saveChanges")
              : t("common.createSubmit")}
          </button>
        </div>
      </form>
    </div>
  );
}
