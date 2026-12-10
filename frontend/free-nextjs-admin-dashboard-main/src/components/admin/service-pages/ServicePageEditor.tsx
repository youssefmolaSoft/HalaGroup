"use client";

import { matchesSearch, searchTokens } from "@/lib/utils/search";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { useRouter } from "@/i18n/routing";
import { useLanguage } from "@/context/LanguageContext";
import { resolveMediaUrl } from "@/lib/api/config";
import { getAdminExhibitions } from "@/lib/api/admin/exhibitions";
import { AdminExhibitionListItem } from "@/types/adminExhibitions";
import { renderSectionIcon } from "@/components/landing/HomeSectionIcons";
import {
  AdminServiceBenefitDto,
  AdminServicePageDetailDto,
  AdminServicePageTranslationDto,
  createAdminServicePage,
  removeServicePageCover,
  SaveServicePageRequest,
  SERVICE_ICON_KEYS,
  ServiceLocale,
  ServicePageCtaMode,
  updateAdminServicePage,
  uploadServicePageCover,
} from "@/lib/api/servicePages";
import { revalidateServicePagesAction } from "@/actions/servicePages";

type EditorTabKey = "content" | "cover" | "benefits" | "exhibitions" | "cta" | "publishing";

const LOCALES: { key: ServiceLocale; label: string; dir: "rtl" | "ltr" }[] = [
  { key: "ar", label: "العربية", dir: "rtl" },
  { key: "en", label: "English", dir: "ltr" },
  { key: "tr", label: "Türkçe", dir: "ltr" },
];

const TABS: { key: EditorTabKey; ar: string; en: string }[] = [
  { key: "content", ar: "المحتوى", en: "Content" },
  { key: "cover", ar: "صورة الغلاف", en: "Cover Image" },
  { key: "benefits", ar: "المميزات", en: "Benefits" },
  { key: "exhibitions", ar: "المعارض", en: "Exhibitions" },
  { key: "cta", ar: "دعوة لاتخاذ إجراء (CTA)", en: "Call to Action" },
  { key: "publishing", ar: "الرئيسية والنشر", en: "Home & Publishing" },
];

function createEmptyTranslation(locale: ServiceLocale): AdminServicePageTranslationDto {
  return {
    locale,
    title: "",
    shortDescription: "",
    description: "",
    intro: "",
    coverImageAlt: "",
    seoTitle: "",
    seoDescription: "",
    exhibitionsSectionTitle: "",
    emptyTitle: "",
    emptyText: "",
    ctaTitle: "",
    ctaText: "",
    ctaButtonLabel: "",
  };
}

interface ServicePageEditorProps {
  initialData?: AdminServicePageDetailDto | null;
}

export const ServicePageEditor: React.FC<ServicePageEditorProps> = ({ initialData }) => {
  const { language, dir } = useLanguage();
  const isAr = language === "ar";
  const router = useRouter();
  const isEdit = Boolean(initialData?.id);

  const [activeTab, setActiveTab] = useState<EditorTabKey>("content");
  const [activeLocale, setActiveLocale] = useState<ServiceLocale>("ar");
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  // Core fields
  const [slug, setSlug] = useState(initialData?.slug ?? "");
  const [iconKey, setIconKey] = useState(initialData?.iconKey ?? "briefcase");
  const [sortOrder, setSortOrder] = useState(initialData?.sortOrder ?? 0);
  const [showOnHome, setShowOnHome] = useState(initialData?.showOnHome ?? false);
  const [homeSortOrder, setHomeSortOrder] = useState(initialData?.homeSortOrder ?? 0);
  const [showInNavigation, setShowInNavigation] = useState(initialData?.showInNavigation ?? true);
  const [isPublished, setIsPublished] = useState(initialData?.isPublished ?? false);
  const [ctaMode, setCtaMode] = useState<ServicePageCtaMode>(initialData?.ctaMode ?? 0);
  const [ctaCustomUrl, setCtaCustomUrl] = useState(initialData?.ctaCustomUrl ?? "");
  const [rowVersion, setRowVersion] = useState(initialData?.rowVersion ?? "");

  // Cover fields
  const [coverUrl, setCoverUrl] = useState(initialData?.coverImageUrl ?? null);
  const [coverWidth, setCoverWidth] = useState(initialData?.coverImageWidth ?? null);
  const [coverHeight, setCoverHeight] = useState(initialData?.coverImageHeight ?? null);
  const [coverUploading, setCoverUploading] = useState(false);
  const [coverError, setCoverError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Translations map
  const [translations, setTranslations] = useState<Record<ServiceLocale, AdminServicePageTranslationDto>>(() => {
    const map: Record<ServiceLocale, AdminServicePageTranslationDto> = {
      ar: createEmptyTranslation("ar"),
      en: createEmptyTranslation("en"),
      tr: createEmptyTranslation("tr"),
    };
    initialData?.translations.forEach((tr) => {
      const loc = tr.locale.toLowerCase() as ServiceLocale;
      if (loc === "ar" || loc === "en" || loc === "tr") {
        map[loc] = { ...createEmptyTranslation(loc), ...tr, locale: loc };
      }
    });
    return map;
  });

  // Benefits
  const [benefits, setBenefits] = useState<AdminServiceBenefitDto[]>(() => initialData?.benefits ?? []);

  // Exhibitions
  const [selectedExhibitionIds, setSelectedExhibitionIds] = useState<string[]>(
    () => initialData?.exhibitions.map((e) => e.exhibitionId) ?? []
  );
  const [allExhibitions, setAllExhibitions] = useState<AdminExhibitionListItem[]>([]);
  const [exSearch, setExSearch] = useState("");

  // Save/feedback state
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [success, setSuccess] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    getAdminExhibitions({ pageSize: 100 }, "ar")
      .then((res) => setAllExhibitions(res.items || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    const handler = (e: BeforeUnloadEvent) => {
      if (dirty) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [dirty]);

  const updateTranslation = (
    loc: ServiceLocale,
    field: keyof AdminServicePageTranslationDto,
    value: string
  ) => {
    setDirty(true);
    setTranslations((prev) => ({
      ...prev,
      [loc]: { ...prev[loc], [field]: value },
    }));
  };

  const getLocaleCompleteness = (loc: ServiceLocale) => {
    const tr = translations[loc];
    const hasTitle = Boolean(tr.title?.trim() && !tr.title.trim().startsWith("[TODO"));
    const hasIntro = Boolean(tr.intro?.trim() && !tr.intro.trim().startsWith("[TODO"));
    const hasCta = Boolean(tr.ctaTitle?.trim() && !tr.ctaTitle.trim().startsWith("[TODO"));
    const count = [hasTitle, hasIntro, hasCta].filter(Boolean).length;
    return { count, total: 3 };
  };

  const handleTabKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, idx: number) => {
    let nextIdx: number | null = null;
    if (e.key === "ArrowRight") nextIdx = dir === "rtl" ? (idx - 1 + TABS.length) % TABS.length : (idx + 1) % TABS.length;
    else if (e.key === "ArrowLeft") nextIdx = dir === "rtl" ? (idx + 1) % TABS.length : (idx - 1 + TABS.length) % TABS.length;
    else if (e.key === "Home") nextIdx = 0;
    else if (e.key === "End") nextIdx = TABS.length - 1;

    if (nextIdx !== null) {
      e.preventDefault();
      setActiveTab(TABS[nextIdx].key);
      tabRefs.current[nextIdx]?.focus();
    }
  };

  const handleCoverFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !initialData?.id) return;

    setCoverError(null);
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setCoverError(isAr ? "يرجى اختيار صورة بصيغة JPG أو PNG أو WebP فقط." : "Only JPG, PNG, or WebP images are allowed.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setCoverError(isAr ? "حجم الصورة يتجاوز الحد الأقصى (5 ميجابايت)." : "Image exceeds 5 MB limit.");
      return;
    }

    // Client-side dimension pre-check
    try {
      const dims = await new Promise<{ w: number; h: number }>((resolve, reject) => {
        const url = URL.createObjectURL(file);
        const img = new window.Image();
        img.onload = () => {
          URL.revokeObjectURL(url);
          resolve({ w: img.naturalWidth, h: img.naturalHeight });
        };
        img.onerror = () => {
          URL.revokeObjectURL(url);
          reject(new Error("Invalid image"));
        };
        img.src = url;
      });
      if (dims.w < 1200 || dims.h < 900) {
        setCoverError(
          isAr
            ? `أبعاد الصورة (${dims.w}×${dims.h}) أصغر من الحد الأدنى المطلوب (1200×900 بكسل).`
            : `Image dimensions (${dims.w}x${dims.h}) are smaller than minimum 1200x900.`
        );
        return;
      }
    } catch {
      setCoverError(isAr ? "تعذر قراءة ملف الصورة." : "Could not read image file.");
      return;
    }

    setCoverUploading(true);
    try {
      const res = await uploadServicePageCover(initialData.id, file);
      setCoverUrl(res.coverImageUrl);
      setCoverWidth(res.coverImageWidth);
      setCoverHeight(res.coverImageHeight);
      setRowVersion(res.rowVersion);
      await revalidateServicePagesAction(slug);
      setSuccess(isAr ? "تم رفع صورة الغلاف بنجاح." : "Cover image uploaded.");
      setTimeout(() => setSuccess(null), 3000);
    } catch (err) {
      setCoverError(err instanceof Error ? err.message : isAr ? "فشل رفع الصورة." : "Upload failed.");
    } finally {
      setCoverUploading(false);
    }
  };

  const handleRemoveCover = async () => {
    if (!initialData?.id) return;
    setCoverUploading(true);
    setCoverError(null);
    try {
      const res = await removeServicePageCover(initialData.id);
      setCoverUrl(null);
      setCoverWidth(null);
      setCoverHeight(null);
      setRowVersion(res.rowVersion);
      await revalidateServicePagesAction(slug);
      setSuccess(isAr ? "تم حذف صورة الغلاف." : "Cover image removed.");
      setTimeout(() => setSuccess(null), 3000);
    } catch (err) {
      setCoverError(err instanceof Error ? err.message : isAr ? "فشل حذف الصورة." : "Failed to remove cover.");
    } finally {
      setCoverUploading(false);
    }
  };

  const handleAddBenefit = () => {
    if (benefits.length >= 6) return;
    setDirty(true);
    setBenefits((prev) => [
      ...prev,
      {
        iconKey: "handshake",
        sortOrder: prev.length,
        translations: LOCALES.map((l) => ({ locale: l.key, title: "", description: "" })),
      },
    ]);
  };

  const handleMoveBenefit = (idx: number, dirStep: -1 | 1) => {
    const target = idx + dirStep;
    if (target < 0 || target >= benefits.length) return;
    setDirty(true);
    setBenefits((prev) => {
      const copy = [...prev];
      const [moved] = copy.splice(idx, 1);
      copy.splice(target, 0, moved);
      return copy.map((b, i) => ({ ...b, sortOrder: i }));
    });
  };

  const handleToggleExhibition = (exId: string) => {
    setDirty(true);
    setSelectedExhibitionIds((prev) =>
      prev.includes(exId) ? prev.filter((id) => id !== exId) : [...prev, exId]
    );
  };

  const handleMoveExhibition = (idx: number, dirStep: -1 | 1) => {
    const target = idx + dirStep;
    if (target < 0 || target >= selectedExhibitionIds.length) return;
    setDirty(true);
    setSelectedExhibitionIds((prev) => {
      const copy = [...prev];
      const [moved] = copy.splice(idx, 1);
      copy.splice(target, 0, moved);
      return copy;
    });
  };

  const filteredExhibitions = useMemo(() => {
    if (!exSearch.trim()) return allExhibitions;
    const tokens = searchTokens(exSearch);
    return allExhibitions.filter((e) => matchesSearch(tokens, e.defaultName));
  }, [allExhibitions, exSearch]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setFieldErrors({});
    setSuccess(null);

    const payload: SaveServicePageRequest = {
      slug: slug.trim().toLowerCase(),
      iconKey,
      sortOrder,
      showOnHome,
      homeSortOrder,
      showInNavigation,
      isPublished,
      ctaMode,
      ctaCustomUrl: ctaMode === 2 ? ctaCustomUrl.trim() || null : null,
      translations: LOCALES.map((l) => translations[l.key]),
      benefits: benefits.map((b, idx) => ({ ...b, sortOrder: idx })),
      exhibitionIds: selectedExhibitionIds,
    };

    try {
      if (isEdit && initialData?.id) {
        const updated = await updateAdminServicePage(initialData.id, payload, rowVersion);
        setRowVersion(updated.rowVersion);
        setDirty(false);
        await revalidateServicePagesAction(updated.slug);
        setSuccess(isAr ? "تم حفظ التعديلات بنجاح." : "Changes saved successfully.");
      } else {
        const created = await createAdminServicePage(payload);
        setDirty(false);
        await revalidateServicePagesAction(created.slug);
        router.push(`/admin/pages/services/${created.id}/edit`);
      }
    } catch (err: unknown) {
      const apiErr = err as { message?: string; errors?: Record<string, string[]> };
      if (apiErr?.errors) setFieldErrors(apiErr.errors);
      setError(apiErr?.message || (isAr ? "حدث خطأ أثناء الحفظ." : "Failed to save."));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form dir={dir} onSubmit={handleSubmit} className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            {isEdit
              ? translations.ar.title || initialData?.slug
              : isAr
              ? "إضافة صفحة خدمة جديدة"
              : "New Service Page"}
          </h1>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1" dir="ltr">
            /services/{slug || "..."}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => router.push("/admin/pages/services")}
            className="rounded-xl border border-gray-200 dark:border-gray-700 px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-800"
          >
            {isAr ? "رجوع" : "Back"}
          </button>
          <button
            type="submit"
            disabled={saving}
            data-testid="save-service-page-btn"
            className="rounded-xl bg-brand-600 hover:bg-brand-700 px-5 py-2 text-sm font-semibold text-white disabled:opacity-60 transition-colors"
          >
            {saving ? (isAr ? "جاري الحفظ..." : "Saving...") : isAr ? "حفظ" : "Save"}
          </button>
        </div>
      </div>

      {success && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700 dark:border-emerald-800/40 dark:bg-emerald-950/30 dark:text-emerald-300">
          {success}
        </div>
      )}
      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-800/40 dark:bg-red-950/30 dark:text-red-300">
          <p className="font-semibold">{error}</p>
          {Object.keys(fieldErrors).length > 0 && (
            <ul className="mt-2 list-disc list-inside text-xs space-y-0.5">
              {Object.entries(fieldErrors).flatMap(([k, msgs]) =>
                msgs.map((m, i) => <li key={`${k}-${i}`}>{m}</li>)
              )}
            </ul>
          )}
        </div>
      )}

      {/* 6 Editor Tabs */}
      <div
        role="tablist"
        aria-label={isAr ? "أقسام صفحة الخدمة" : "Service page sections"}
        className="flex flex-wrap gap-2 border-b border-gray-200 dark:border-gray-800 pb-3"
      >
        {TABS.map((t, idx) => {
          const isActive = activeTab === t.key;
          return (
            <button
              key={t.key}
              ref={(el) => {
                tabRefs.current[idx] = el;
              }}
              type="button"
              role="tab"
              aria-selected={isActive}
              tabIndex={isActive ? 0 : -1}
              data-testid={`service-tab-${t.key}`}
              onClick={() => setActiveTab(t.key)}
              onKeyDown={(e) => handleTabKeyDown(e, idx)}
              className={`rounded-xl px-4 py-2 text-xs sm:text-sm font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 ${
                isActive
                  ? "bg-brand-600 text-white"
                  : "bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700"
              }`}
            >
              {isAr ? t.ar : t.en}
            </button>
          );
        })}
      </div>

      {/* TAB 1: CONTENT */}
      {activeTab === "content" && (
        <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-6 space-y-5">
          {/* Locale Sub-tabs with completeness */}
          <div className="flex flex-wrap gap-2 border-b border-gray-100 dark:border-gray-800 pb-3">
            {LOCALES.map((loc) => {
              const comp = getLocaleCompleteness(loc.key);
              const isActive = activeLocale === loc.key;
              return (
                <button
                  key={loc.key}
                  type="button"
                  onClick={() => setActiveLocale(loc.key)}
                  className={`inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-semibold border ${
                    isActive
                      ? "border-brand-500 bg-brand-50 text-brand-700 dark:bg-brand-950/40 dark:text-brand-300"
                      : "border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300"
                  }`}
                >
                  <span>{loc.label}</span>
                  <span className="text-[10px] opacity-75">
                    {comp.count}/{comp.total}
                  </span>
                </button>
              );
            })}
          </div>

          <div dir={LOCALES.find((l) => l.key === activeLocale)?.dir} className="grid grid-cols-1 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                {isAr ? "عنوان الخدمة *" : "Service Title *"}
              </label>
              <input
                type="text"
                value={translations[activeLocale].title}
                onChange={(e) => updateTranslation(activeLocale, "title", e.target.value)}
                className="w-full rounded-xl border border-gray-300 dark:border-gray-700 bg-transparent px-3.5 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                {isAr ? "وصف مختصر (لبطاقة الرئيسية)" : "Short Description (Home card)"}
              </label>
              <input
                type="text"
                value={translations[activeLocale].shortDescription ?? ""}
                onChange={(e) => updateTranslation(activeLocale, "shortDescription", e.target.value)}
                className="w-full rounded-xl border border-gray-300 dark:border-gray-700 bg-transparent px-3.5 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                {isAr ? "المقدمة (Hero Intro)" : "Hero Intro"}
              </label>
              <textarea
                rows={3}
                value={translations[activeLocale].intro ?? ""}
                onChange={(e) => updateTranslation(activeLocale, "intro", e.target.value)}
                className="w-full rounded-xl border border-gray-300 dark:border-gray-700 bg-transparent px-3.5 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                {isAr ? "عنوان قسم المعارض" : "Exhibitions Section Title"}
              </label>
              <input
                type="text"
                value={translations[activeLocale].exhibitionsSectionTitle ?? ""}
                onChange={(e) => updateTranslation(activeLocale, "exhibitionsSectionTitle", e.target.value)}
                className="w-full rounded-xl border border-gray-300 dark:border-gray-700 bg-transparent px-3.5 py-2 text-sm"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  {isAr ? "عنوان الحالة الفارغة (Empty Title)" : "Empty State Title"}
                </label>
                <input
                  type="text"
                  value={translations[activeLocale].emptyTitle ?? ""}
                  onChange={(e) => updateTranslation(activeLocale, "emptyTitle", e.target.value)}
                  className="w-full rounded-xl border border-gray-300 dark:border-gray-700 bg-transparent px-3.5 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  {isAr ? "نص الحالة الفارغة (Empty Text)" : "Empty State Text"}
                </label>
                <input
                  type="text"
                  value={translations[activeLocale].emptyText ?? ""}
                  onChange={(e) => updateTranslation(activeLocale, "emptyText", e.target.value)}
                  className="w-full rounded-xl border border-gray-300 dark:border-gray-700 bg-transparent px-3.5 py-2 text-sm"
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: COVER IMAGE */}
      {activeTab === "cover" && (
        <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-6 space-y-5">
          {!isEdit ? (
            <p className="text-sm text-amber-700 dark:text-amber-300">
              {isAr
                ? "احفظ الصفحة أولاً لكي تتمكن من رفع صورة الغلاف."
                : "Save the page first before uploading a cover image."}
            </p>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-6 space-y-3">
                <div className="relative aspect-[4/3] w-full rounded-2xl overflow-hidden bg-gray-100 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 flex items-center justify-center">
                  {coverUrl ? (
                    <Image
                      src={resolveMediaUrl(coverUrl)}
                      alt={translations.ar.coverImageAlt || "Cover preview"}
                      fill
                      unoptimized
                      className="object-cover"
                    />
                  ) : (
                    <span className="text-xs text-gray-400">
                      {isAr ? "لا توجد صورة غلاف (4:3)" : "No cover image (4:3)"}
                    </span>
                  )}
                </div>

                {coverWidth && coverHeight && (
                  <p className="text-xs text-gray-500">
                    {isAr ? `الأبعاد المحفوظة: ${coverWidth}×${coverHeight} بكسل` : `Saved dimensions: ${coverWidth}x${coverHeight}px`}
                  </p>
                )}

                {coverError && (
                  <div
                    role="alert"
                    data-testid="cover-upload-error"
                    className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-800/40 dark:bg-red-950/30 dark:text-red-300"
                  >
                    {coverError}
                  </div>
                )}

                <div className="flex flex-wrap gap-2">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleCoverFileChange}
                    className="hidden"
                  />
                  <button
                    type="button"
                    disabled={coverUploading}
                    data-testid="upload-cover-btn"
                    onClick={() => fileInputRef.current?.click()}
                    className="rounded-xl bg-brand-600 hover:bg-brand-700 px-4 py-2 text-xs font-semibold text-white disabled:opacity-60"
                  >
                    {coverUploading
                      ? isAr ? "جاري الرفع..." : "Uploading..."
                      : coverUrl
                      ? isAr ? "استبدال الصورة" : "Replace Image"
                      : isAr ? "رفع صورة غلاف" : "Upload Cover Image"}
                  </button>
                  {coverUrl && (
                    <button
                      type="button"
                      disabled={coverUploading}
                      onClick={handleRemoveCover}
                      className="rounded-xl border border-red-200 dark:border-red-900/50 px-4 py-2 text-xs font-semibold text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30"
                    >
                      {isAr ? "إزالة الصورة" : "Remove Image"}
                    </button>
                  )}
                </div>
              </div>

              <div className="lg:col-span-6 space-y-4">
                <div className="rounded-xl bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-700 p-4 text-xs space-y-1.5 text-gray-600 dark:text-gray-300">
                  <p className="font-bold text-gray-900 dark:text-white">
                    {isAr ? "قواعد صورة الغلاف:" : "Cover Image Requirements:"}
                  </p>
                  <p>• {isAr ? "النسبة الموصى بها: 4:3" : "Recommended aspect ratio: 4:3"}</p>
                  <p>• {isAr ? "أقل أبعاد مسموحة: 1200×900 بكسل" : "Minimum dimensions: 1200×900 px"}</p>
                  <p>• {isAr ? "الصيغ المسموحة: JPG, PNG, WebP (بحد أقصى 5 MB)" : "Allowed formats: JPG, PNG, WebP (max 5 MB)"}</p>
                  <p>• {isAr ? "يتم تحويلها تلقائياً إلى WebP وإزالة بيانات EXIF" : "Auto-converted to WebP with EXIF stripped"}</p>
                </div>

                {LOCALES.map((loc) => (
                  <div key={loc.key}>
                    <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                      {isAr ? `النص البديل (${loc.label})` : `Alt Text (${loc.label})`}
                      {loc.key === "ar" && coverUrl ? " *" : ""}
                    </label>
                    <input
                      type="text"
                      dir={loc.dir}
                      value={translations[loc.key].coverImageAlt ?? ""}
                      onChange={(e) => updateTranslation(loc.key, "coverImageAlt", e.target.value)}
                      placeholder={isAr ? "وصف مختصر لمحتوى الصورة" : "Concise image description"}
                      className="w-full rounded-xl border border-gray-300 dark:border-gray-700 bg-transparent px-3.5 py-2 text-sm"
                    />
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: BENEFITS */}
      {activeTab === "benefits" && (
        <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-6 space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold text-gray-900 dark:text-white">
              {isAr ? `بطاقات المميزات (${benefits.length} / 6)` : `Benefits (${benefits.length} / 6)`}
            </p>
            <button
              type="button"
              disabled={benefits.length >= 6}
              onClick={handleAddBenefit}
              className="rounded-xl bg-brand-600 hover:bg-brand-700 px-3.5 py-1.5 text-xs font-semibold text-white disabled:opacity-40"
            >
              + {isAr ? "إضافة ميزة" : "Add Benefit"}
            </button>
          </div>

          {benefits.map((b, idx) => (
            <div
              key={b.id || idx}
              className="rounded-xl border border-gray-200 dark:border-gray-800 p-4 space-y-3 bg-gray-50/50 dark:bg-gray-800/30"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold text-gray-600 dark:text-gray-300">
                  #{idx + 1}
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => handleMoveBenefit(idx, -1)}
                    className="rounded-lg border border-gray-200 dark:border-gray-700 px-2 py-1 text-xs disabled:opacity-40"
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    disabled={idx === benefits.length - 1}
                    onClick={() => handleMoveBenefit(idx, 1)}
                    className="rounded-lg border border-gray-200 dark:border-gray-700 px-2 py-1 text-xs disabled:opacity-40"
                  >
                    ↓
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setDirty(true);
                      setBenefits((prev) => prev.filter((_, i) => i !== idx));
                    }}
                    className="rounded-lg border border-red-200 dark:border-red-900/50 px-2.5 py-1 text-xs text-red-600"
                  >
                    {isAr ? "حذف" : "Remove"}
                  </button>
                </div>
              </div>

              {/* Icon Picker */}
              <div>
                <span className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
                  {isAr ? "الأيقونة" : "Icon"}
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {SERVICE_ICON_KEYS.map((key) => {
                    const selected = b.iconKey === key;
                    return (
                      <button
                        key={key}
                        type="button"
                        title={key}
                        aria-label={key}
                        aria-pressed={selected}
                        onClick={() => {
                          setDirty(true);
                          setBenefits((prev) =>
                            prev.map((item, i) => (i === idx ? { ...item, iconKey: key } : item))
                          );
                        }}
                        className={`w-9 h-9 rounded-lg flex items-center justify-center border transition-colors ${
                          selected
                            ? "border-brand-600 bg-brand-50 text-brand-600 dark:bg-brand-950/50 dark:text-brand-400"
                            : "border-gray-200 dark:border-gray-700 text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800"
                        }`}
                      >
                        {renderSectionIcon(key, "w-4 h-4")}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {LOCALES.map((loc) => {
                  const tr = b.translations.find((t) => t.locale === loc.key) || {
                    locale: loc.key,
                    title: "",
                    description: "",
                  };
                  return (
                    <div key={loc.key} dir={loc.dir} className="space-y-2">
                      <span className="block text-[11px] font-bold text-gray-500">{loc.label}</span>
                      <input
                        type="text"
                        placeholder={isAr ? "العنوان" : "Title"}
                        value={tr.title}
                        onChange={(e) => {
                          setDirty(true);
                          setBenefits((prev) =>
                            prev.map((item, i) => {
                              if (i !== idx) return item;
                              const nextTrs = LOCALES.map((l) => {
                                const existing = item.translations.find((x) => x.locale === l.key) || {
                                  locale: l.key,
                                  title: "",
                                  description: "",
                                };
                                return l.key === loc.key ? { ...existing, title: e.target.value } : existing;
                              });
                              return { ...item, translations: nextTrs };
                            })
                          );
                        }}
                        className="w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-transparent px-3 py-1.5 text-xs"
                      />
                      <textarea
                        rows={2}
                        placeholder={isAr ? "الوصف" : "Description"}
                        value={tr.description ?? ""}
                        onChange={(e) => {
                          setDirty(true);
                          setBenefits((prev) =>
                            prev.map((item, i) => {
                              if (i !== idx) return item;
                              const nextTrs = LOCALES.map((l) => {
                                const existing = item.translations.find((x) => x.locale === l.key) || {
                                  locale: l.key,
                                  title: "",
                                  description: "",
                                };
                                return l.key === loc.key ? { ...existing, description: e.target.value } : existing;
                              });
                              return { ...item, translations: nextTrs };
                            })
                          );
                        }}
                        className="w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-transparent px-3 py-1.5 text-xs"
                      />
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* TAB 4: EXHIBITIONS */}
      {activeTab === "exhibitions" && (
        <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-6 grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="space-y-3">
            <h3 className="text-sm font-bold text-gray-900 dark:text-white">
              {isAr ? "اختيار المعارض" : "Select Exhibitions"}
            </h3>
            <input
              type="search"
              value={exSearch}
              onChange={(e) => setExSearch(e.target.value)}
              placeholder={isAr ? "ابحث باسم المعرض..." : "Search exhibitions..."}
              className="w-full rounded-xl border border-gray-300 dark:border-gray-700 bg-transparent px-3.5 py-2 text-sm"
            />
            <div className="max-h-80 overflow-y-auto divide-y divide-gray-100 dark:divide-gray-800 border border-gray-200 dark:border-gray-800 rounded-xl">
              {filteredExhibitions.map((ex) => {
                const checked = selectedExhibitionIds.includes(ex.id);
                return (
                  <label
                    key={ex.id}
                    className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-xs cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800/50"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => handleToggleExhibition(ex.id)}
                        className="rounded border-gray-300 text-brand-600 focus:ring-brand-500"
                      />
                      <span className="font-medium text-gray-900 dark:text-white truncate">{ex.defaultName}</span>
                    </div>
                    <span className="text-[11px] text-gray-400 shrink-0" dir="ltr">{ex.startDate}</span>
                  </label>
                );
              })}
            </div>
          </div>

          <div className="space-y-3">
            <h3 className="text-sm font-bold text-gray-900 dark:text-white">
              {isAr ? `المعارض المختارة (${selectedExhibitionIds.length})` : `Selected Exhibitions (${selectedExhibitionIds.length})`}
            </h3>
            {selectedExhibitionIds.length === 0 ? (
              <p className="text-xs text-gray-500">
                {isAr ? "لم يتم اختيار معارض بعد. ستظهر الحالة الفارغة في الصفحة العامة." : "No exhibitions selected yet."}
              </p>
            ) : (
              <div className="divide-y divide-gray-100 dark:divide-gray-800 border border-gray-200 dark:border-gray-800 rounded-xl">
                {selectedExhibitionIds.map((exId, idx) => {
                  const found = allExhibitions.find((e) => e.id === exId);
                  return (
                    <div key={exId} className="flex items-center justify-between gap-2 px-3.5 py-2.5 text-xs">
                      <span className="font-medium text-gray-900 dark:text-white truncate">
                        {found?.defaultName || initialData?.exhibitions.find((x) => x.exhibitionId === exId)?.title || exId}
                      </span>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => handleMoveExhibition(idx, -1)}
                          className="rounded border border-gray-200 dark:border-gray-700 px-2 py-0.5 disabled:opacity-40"
                        >
                          ↑
                        </button>
                        <button
                          type="button"
                          disabled={idx === selectedExhibitionIds.length - 1}
                          onClick={() => handleMoveExhibition(idx, 1)}
                          className="rounded border border-gray-200 dark:border-gray-700 px-2 py-0.5 disabled:opacity-40"
                        >
                          ↓
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleExhibition(exId)}
                          className="rounded border border-red-200 px-2 py-0.5 text-red-600"
                        >
                          ✕
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 5: CALL TO ACTION */}
      {activeTab === "cta" && (
        <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-6 space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                {isAr ? "وضع الزرار (CTA Mode)" : "CTA Mode"}
              </label>
              <select
                value={ctaMode}
                onChange={(e) => {
                  setDirty(true);
                  setCtaMode(Number(e.target.value) as ServicePageCtaMode);
                }}
                className="w-full rounded-xl border border-gray-300 dark:border-gray-700 bg-transparent px-3.5 py-2 text-sm"
              >
                <option value={0}>{isAr ? "واتساب (من إعدادات الموقع)" : "WhatsApp (from Site Settings)"}</option>
                <option value={1}>{isAr ? "قسم التواصل في الموقع" : "Contact Section"}</option>
                <option value={2}>{isAr ? "رابط مخصص (HTTPS)" : "Custom URL (HTTPS)"}</option>
              </select>
            </div>

            {ctaMode === 2 && (
              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  {isAr ? "الرابط المخصص (https:// فقط)" : "Custom URL (https:// only)"}
                </label>
                <input
                  type="url"
                  dir="ltr"
                  value={ctaCustomUrl}
                  onChange={(e) => {
                    setDirty(true);
                    setCtaCustomUrl(e.target.value);
                  }}
                  placeholder="https://..."
                  className="w-full rounded-xl border border-gray-300 dark:border-gray-700 bg-transparent px-3.5 py-2 text-sm"
                />
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {LOCALES.map((loc) => (
              <div key={loc.key} dir={loc.dir} className="space-y-3 rounded-xl border border-gray-200 dark:border-gray-800 p-4">
                <span className="block text-xs font-bold text-gray-700 dark:text-gray-300">{loc.label}</span>
                <input
                  type="text"
                  placeholder={isAr ? "عنوان الـ CTA" : "CTA Title"}
                  value={translations[loc.key].ctaTitle ?? ""}
                  onChange={(e) => updateTranslation(loc.key, "ctaTitle", e.target.value)}
                  className="w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-transparent px-3 py-1.5 text-xs"
                />
                <textarea
                  rows={2}
                  placeholder={isAr ? "نص الـ CTA" : "CTA Text"}
                  value={translations[loc.key].ctaText ?? ""}
                  onChange={(e) => updateTranslation(loc.key, "ctaText", e.target.value)}
                  className="w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-transparent px-3 py-1.5 text-xs"
                />
                <input
                  type="text"
                  placeholder={isAr ? "نص الزرار" : "Button Label"}
                  value={translations[loc.key].ctaButtonLabel ?? ""}
                  onChange={(e) => updateTranslation(loc.key, "ctaButtonLabel", e.target.value)}
                  className="w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-transparent px-3 py-1.5 text-xs"
                />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 6: HOME & PUBLISHING */}
      {activeTab === "publishing" && (
        <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-6 space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                {isAr ? "الرابط (Slug) *" : "Slug *"}
              </label>
              <input
                type="text"
                dir="ltr"
                disabled={Boolean(initialData?.isSlugLocked)}
                value={slug}
                onChange={(e) => {
                  setDirty(true);
                  setSlug(e.target.value.toLowerCase());
                }}
                placeholder="b2b-exhibitions"
                className="w-full rounded-xl border border-gray-300 dark:border-gray-700 bg-transparent px-3.5 py-2 text-sm disabled:opacity-60 font-mono"
              />
              {initialData?.isSlugLocked && (
                <p className="text-[11px] text-amber-600 mt-1">
                  {isAr ? "الرابط مقفول بعد النشر حفاظاً على روابط الـ SEO." : "Slug is locked after publishing."}
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                {isAr ? "الترتيب العام" : "Sort Order"}
              </label>
              <input
                type="number"
                value={sortOrder}
                onChange={(e) => {
                  setDirty(true);
                  setSortOrder(Number(e.target.value) || 0);
                }}
                className="w-full rounded-xl border border-gray-300 dark:border-gray-700 bg-transparent px-3.5 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <span className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
              {isAr ? "أيقونة البطاقة" : "Card Icon"}
            </span>
            <div className="flex flex-wrap gap-2">
              {SERVICE_ICON_KEYS.map((key) => {
                const selected = iconKey === key;
                return (
                  <button
                    key={key}
                    type="button"
                    aria-label={key}
                    aria-pressed={selected}
                    onClick={() => {
                      setDirty(true);
                      setIconKey(key);
                    }}
                    className={`w-10 h-10 rounded-xl flex items-center justify-center border ${
                      selected
                        ? "border-brand-600 bg-brand-50 text-brand-600 dark:bg-brand-950/50 dark:text-brand-400"
                        : "border-gray-200 dark:border-gray-700 text-gray-500"
                    }`}
                  >
                    {renderSectionIcon(key, "w-5 h-5")}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap gap-6 pt-2">
            <label className="inline-flex items-center gap-2 text-sm font-medium cursor-pointer">
              <input
                type="checkbox"
                checked={isPublished}
                onChange={(e) => {
                  setDirty(true);
                  setIsPublished(e.target.checked);
                }}
                className="rounded border-gray-300 text-brand-600 focus:ring-brand-500"
              />
              <span>{isAr ? "منشورة للجمهور (Published)" : "Published"}</span>
            </label>

            <label className="inline-flex items-center gap-2 text-sm font-medium cursor-pointer">
              <input
                type="checkbox"
                checked={showInNavigation}
                onChange={(e) => {
                  setDirty(true);
                  setShowInNavigation(e.target.checked);
                }}
                data-testid="show-in-navigation-checkbox"
                className="rounded border-gray-300 text-brand-600 focus:ring-brand-500"
              />
              <span>{isAr ? "إظهار في القائمة الرئيسية (Header & Footer)" : "Show in Main Navigation"}</span>
            </label>

            <label className="inline-flex items-center gap-2 text-sm font-medium cursor-pointer">
              <input
                type="checkbox"
                checked={showOnHome}
                onChange={(e) => {
                  setDirty(true);
                  setShowOnHome(e.target.checked);
                }}
                className="rounded border-gray-300 text-brand-600 focus:ring-brand-500"
              />
              <span>{isAr ? "عرض في الصفحة الرئيسية" : "Show on Home"}</span>
            </label>

            {showOnHome && (
              <label className="inline-flex items-center gap-2 text-xs font-medium">
                <span>{isAr ? "ترتيب الرئيسية:" : "Home Order:"}</span>
                <input
                  type="number"
                  value={homeSortOrder}
                  onChange={(e) => {
                    setDirty(true);
                    setHomeSortOrder(Number(e.target.value) || 0);
                  }}
                  className="w-20 rounded-lg border border-gray-300 dark:border-gray-700 bg-transparent px-2.5 py-1 text-xs"
                />
              </label>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2 border-t border-gray-100 dark:border-gray-800">
            {LOCALES.map((loc) => (
              <div key={loc.key} dir={loc.dir} className="space-y-2">
                <span className="block text-xs font-bold text-gray-700 dark:text-gray-300">
                  SEO ({loc.label})
                </span>
                <input
                  type="text"
                  placeholder="SEO Title"
                  value={translations[loc.key].seoTitle ?? ""}
                  onChange={(e) => updateTranslation(loc.key, "seoTitle", e.target.value)}
                  className="w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-transparent px-3 py-1.5 text-xs"
                />
                <textarea
                  rows={2}
                  placeholder="SEO Description"
                  value={translations[loc.key].seoDescription ?? ""}
                  onChange={(e) => updateTranslation(loc.key, "seoDescription", e.target.value)}
                  className="w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-transparent px-3 py-1.5 text-xs"
                />
              </div>
            ))}
          </div>
        </div>
      )}
    </form>
  );
};
