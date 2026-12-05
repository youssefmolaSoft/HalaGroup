"use client";

import React, { useEffect, useState, useCallback, useMemo, useRef } from "react";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { useLanguage } from "@/context/LanguageContext";
import {
  AboutLocale,
  AdminAboutImageDto,
  AdminAboutPageDto,
  AdminAboutPageTranslationDto,
  AdminAboutValueDto,
  deleteAboutUploadedImage,
  getAdminAboutPage,
  publishAboutPage,
  unpublishAboutPage,
  updateAdminAboutPage,
  uploadAboutImageWithProgress,
} from "@/lib/api/aboutPage";
import { revalidateAboutPageAction } from "@/actions/aboutPage";
import { ApiError } from "@/lib/api/config";
import { RichTextEditor } from "@/components/form/RichTextEditor";
import { FileUploadField } from "@/components/common/FileUploadField";
import { AboutGalleryManager } from "@/components/about/AboutGalleryManager";
import { ABOUT_ICON_OPTIONS, AboutValueIcon } from "@/components/about/AboutValueIcon";

const LOCALE_TABS: { key: AboutLocale; label: string; dir: "rtl" | "ltr" }[] = [
  { key: "ar", label: "العربية", dir: "rtl" },
  { key: "en", label: "English", dir: "ltr" },
  { key: "tr", label: "Türkçe", dir: "ltr" },
];

const MAX_VALUES = 8;

const emptyPageTranslation = (locale: AboutLocale): AdminAboutPageTranslationDto => ({
  locale,
  title: "",
  subtitle: "",
  story: "",
  vision: "",
  mission: "",
  seoTitle: "",
  seoDescription: "",
});

function hasVisibleHtmlText(html?: string | null) {
  if (!html) return false;
  const plain = html.replace(/<[^>]*>/g, "").replace(/&nbsp;/g, " ").trim();
  return plain.length > 0;
}

export default function AdminAboutPageEditor() {
  const { language, dir } = useLanguage();
  const isAr = language === "ar" || dir === "rtl";

  const [activeTab, setActiveTab] = useState<AboutLocale>("ar");
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [publishingAction, setPublishingAction] = useState(false);
  const [confirmModal, setConfirmModal] = useState<"publish" | "unpublish" | null>(null);

  const [isPublished, setIsPublished] = useState(false);
  const [rowVersion, setRowVersion] = useState("");
  const [lastModified, setLastModified] = useState<{ at?: string | null; by?: string | null }>({});

  const [heroImageUrl, setHeroImageUrl] = useState("");
  const [heroThumbUrl, setHeroThumbUrl] = useState("");
  const [storyImageUrl, setStoryImageUrl] = useState("");
  const [storyThumbUrl, setStoryThumbUrl] = useState("");

  const [translations, setTranslations] = useState<Record<AboutLocale, AdminAboutPageTranslationDto>>({
    ar: emptyPageTranslation("ar"),
    en: emptyPageTranslation("en"),
    tr: emptyPageTranslation("tr"),
  });
  const [values, setValues] = useState<AdminAboutValueDto[]>([]);
  const [gallery, setGallery] = useState<AdminAboutImageDto[]>([]);

  const [savedSnapshot, setSavedSnapshot] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [conflictBanner, setConflictBanner] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const buildSnapshot = useCallback(
    (
      hUrl: string,
      sUrl: string,
      trans: Record<AboutLocale, AdminAboutPageTranslationDto>,
      vals: AdminAboutValueDto[],
      gal: AdminAboutImageDto[]
    ) => JSON.stringify({ hUrl, sUrl, trans, vals, gal }),
    []
  );

  const applyServerDto = useCallback(
    (dto: AdminAboutPageDto) => {
      const map: Record<AboutLocale, AdminAboutPageTranslationDto> = {
        ar: emptyPageTranslation("ar"),
        en: emptyPageTranslation("en"),
        tr: emptyPageTranslation("tr"),
      };
      dto.translations.forEach((t) => {
        const loc = t.locale.toLowerCase() as AboutLocale;
        if (loc === "ar" || loc === "en" || loc === "tr") {
          map[loc] = {
            locale: loc,
            title: t.title || "",
            subtitle: t.subtitle || "",
            story: t.story || "",
            vision: t.vision || "",
            mission: t.mission || "",
            seoTitle: t.seoTitle || "",
            seoDescription: t.seoDescription || "",
          };
        }
      });

      const hUrl = dto.heroImageUrl || "";
      const hThumb = dto.heroThumbUrl || "";
      const sUrl = dto.storyImageUrl || "";
      const sThumb = dto.storyThumbUrl || "";

      setIsPublished(dto.isPublished);
      setRowVersion(dto.rowVersion);
      setLastModified({ at: dto.lastModifiedAtUtc, by: dto.lastModifiedBy });
      setHeroImageUrl(hUrl);
      setHeroThumbUrl(hThumb);
      setStoryImageUrl(sUrl);
      setStoryThumbUrl(sThumb);
      setTranslations(map);
      setValues(dto.values || []);
      setGallery(dto.gallery || []);
      setSavedSnapshot(buildSnapshot(hUrl, sUrl, map, dto.values || [], dto.gallery || []));
    },
    [buildSnapshot]
  );

  const loadData = useCallback(async () => {
    setLoading(true);
    setErrorBanner(null);
    setConflictBanner(false);
    setFieldErrors({});
    try {
      const dto = await getAdminAboutPage();
      applyServerDto(dto);
    } catch (err) {
      setErrorBanner(
        err instanceof ApiError
          ? err.message
          : isAr
          ? "فشل تحميل بيانات صفحة من نحن."
          : "Failed to load About page data."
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
    return buildSnapshot(heroImageUrl, storyImageUrl, translations, values, gallery) !== savedSnapshot;
  }, [buildSnapshot, heroImageUrl, storyImageUrl, translations, values, gallery, savedSnapshot]);

  // Warn on browser close/navigation if unsaved changes exist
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

  const showSuccessToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 4000);
  };

  const tabCompleteness = useMemo(() => {
    const check = (loc: AboutLocale) => {
      const t = translations[loc];
      const hasRequired = Boolean(t.title.trim()) && hasVisibleHtmlText(t.story);
      return hasRequired;
    };
    return {
      ar: check("ar"),
      en: check("en"),
      tr: Boolean(translations.tr.title.trim()) && hasVisibleHtmlText(translations.tr.story),
    };
  }, [translations]);

  const handleApiError = (err: unknown) => {
    if (err instanceof ApiError) {
      if (err.status === 409 || err.status === 412) {
        setConflictBanner(true);
        setErrorBanner(
          isAr
            ? "قام شخص آخر بتعديل هذه الصفحة — يرجى إعادة التحميل."
            : "Someone else changed this page — reload to get the latest version."
        );
        return;
      }

      if (err.status === 422 && err.errors) {
        setFieldErrors(err.errors);
        setErrorBanner(err.message);
        const errorKeys = Object.keys(err.errors);
        if (errorKeys.some((k) => k.includes(".ar."))) {
          setActiveTab("ar");
        } else if (errorKeys.some((k) => k.includes(".en."))) {
          setActiveTab("en");
        } else if (errorKeys.some((k) => k.includes(".tr."))) {
          setActiveTab("tr");
        }
        return;
      }

      setErrorBanner(err.message);
      return;
    }
    setErrorBanner(isAr ? "حدث خطأ غير متوقع." : "An unexpected error occurred.");
  };

  const handleSave = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setSaving(true);
    setErrorBanner(null);
    setConflictBanner(false);
    setFieldErrors({});

    try {
      const updated = await updateAdminAboutPage({
        rowVersion,
        heroImageUrl: heroImageUrl || null,
        heroThumbUrl: heroThumbUrl || null,
        storyImageUrl: storyImageUrl || null,
        storyThumbUrl: storyThumbUrl || null,
        translations: [translations.ar, translations.en, translations.tr],
        values: values.map((v, i) => ({ ...v, displayOrder: i })),
        gallery: gallery.map((g, i) => ({ ...g, displayOrder: i })),
      });
      applyServerDto(updated);
      await revalidateAboutPageAction();
      showSuccessToast(isAr ? "تم حفظ التعديلات بنجاح." : "Changes saved successfully.");
    } catch (err) {
      handleApiError(err);
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmPublishToggle = async () => {
    if (!confirmModal) return;
    const action = confirmModal;
    setConfirmModal(null);
    setPublishingAction(true);
    setErrorBanner(null);
    setConflictBanner(false);
    setFieldErrors({});

    try {
      // Save unsaved edits first if dirty so publish reflects current form state
      if (isDirty) {
        const saved = await updateAdminAboutPage({
          rowVersion,
          heroImageUrl: heroImageUrl || null,
          heroThumbUrl: heroThumbUrl || null,
          storyImageUrl: storyImageUrl || null,
          storyThumbUrl: storyThumbUrl || null,
          translations: [translations.ar, translations.en, translations.tr],
          values: values.map((v, i) => ({ ...v, displayOrder: i })),
          gallery: gallery.map((g, i) => ({ ...g, displayOrder: i })),
        });
        applyServerDto(saved);
      }

      const updated =
        action === "publish" ? await publishAboutPage() : await unpublishAboutPage();
      applyServerDto(updated);
      await revalidateAboutPageAction();
      showSuccessToast(
        action === "publish"
          ? isAr
            ? "تم نشر صفحة من نحن بنجاح!"
            : "About page published!"
          : isAr
          ? "تم إلغاء نشر الصفحة وإعادتها لمسودة."
          : "About page unpublished (saved as draft)."
      );
    } catch (err) {
      handleApiError(err);
    } finally {
      setPublishingAction(false);
    }
  };

  const updateTranslationField = (
    field: keyof Omit<AdminAboutPageTranslationDto, "locale">,
    val: string
  ) => {
    setTranslations((prev) => ({
      ...prev,
      [activeTab]: {
        ...prev[activeTab],
        [field]: val,
      },
    }));
    const errKey = `translations.${activeTab}.${field.toLowerCase()}`;
    if (fieldErrors[errKey]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[errKey];
        return next;
      });
    }
  };

  // Values Repeater Helpers
  const handleAddValue = () => {
    if (values.length >= MAX_VALUES) return;
    setValues((prev) => [
      ...prev,
      {
        iconKey: "award",
        displayOrder: prev.length,
        translations: [
          { locale: "ar", title: "", description: "" },
          { locale: "en", title: "", description: "" },
          { locale: "tr", title: "", description: "" },
        ],
      },
    ]);
  };

  const handleRemoveValue = (idx: number) => {
    setValues((prev) =>
      prev.filter((_, i) => i !== idx).map((v, i) => ({ ...v, displayOrder: i }))
    );
  };

  const handleMoveValue = (idx: number, dirStep: -1 | 1) => {
    const target = idx + dirStep;
    if (target < 0 || target >= values.length) return;
    const copy = [...values];
    const [moved] = copy.splice(idx, 1);
    copy.splice(target, 0, moved);
    setValues(copy.map((v, i) => ({ ...v, displayOrder: i })));
  };

  const handleUpdateValueIcon = (idx: number, iconKey: string) => {
    setValues((prev) => prev.map((v, i) => (i === idx ? { ...v, iconKey } : v)));
  };

  const handleUpdateValueTranslation = (
    idx: number,
    field: "title" | "description",
    val: string
  ) => {
    setValues((prev) =>
      prev.map((v, i) => {
        if (i !== idx) return v;
        const hasLoc = v.translations.some((t) => t.locale === activeTab);
        const nextTrans = hasLoc
          ? v.translations.map((t) =>
              t.locale === activeTab ? { ...t, [field]: val } : t
            )
          : [
              ...v.translations,
              { locale: activeTab, title: "", description: "", [field]: val },
            ];
        return { ...v, translations: nextTrans };
      })
    );
  };

  const handleTabKeyDown = (e: React.KeyboardEvent, idx: number) => {
    const keys = LOCALE_TABS.map((t) => t.key);
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      e.preventDefault();
      const step =
        (e.key === "ArrowRight" ? (isAr ? -1 : 1) : isAr ? 1 : -1) + keys.length;
      const nextIdx = (idx + step) % keys.length;
      setActiveTab(keys[nextIdx]);
      tabRefs.current[nextIdx]?.focus();
    }
  };

  const currentTrans = translations[activeTab];
  const currentTabDir = LOCALE_TABS.find((t) => t.key === activeTab)?.dir || "rtl";
  const titleError = fieldErrors[`translations.${activeTab}.title`]?.[0];
  const storyError = fieldErrors[`translations.${activeTab}.story`]?.[0];

  return (
    <AuthGuard requiredPermission="Permissions.AboutPage.Manage">
      <div className="space-y-6 pb-12" dir={dir}>
        {/* Header Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-gray-200 bg-white p-5 shadow-xs dark:border-gray-800 dark:bg-white/[0.03]">
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-xl font-extrabold text-gray-900 dark:text-white">
                {isAr ? "إدارة صفحة من نحن (About Us)" : "About Us Page Manager"}
              </h1>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-bold ${
                  isPublished
                    ? "bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-900/50"
                    : "bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-900/50"
                }`}
              >
                <span className={`h-1.5 w-1.5 rounded-full ${isPublished ? "bg-emerald-500" : "bg-amber-500"}`} />
                {isPublished ? (isAr ? "منشورة" : "Published") : isAr ? "مسودة غير منشورة" : "Draft (Unpublished)"}
              </span>
              {isDirty && (
                <span className="rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-bold text-brand-700 border border-brand-200 dark:bg-brand-950/40 dark:text-brand-300 dark:border-brand-900/50">
                  {isAr ? "تغييرات غير محفوظة" : "Unsaved changes"}
                </span>
              )}
            </div>
            {lastModified.at && (
              <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                {isAr ? "آخر تعديل:" : "Last updated:"}{" "}
                {new Date(lastModified.at).toLocaleString(isAr ? "ar-EG" : "en-US")}
                {lastModified.by ? ` — ${lastModified.by}` : ""}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <a
              href={`/${activeTab}/about?preview=1`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 hover:bg-gray-50 dark:hover:bg-gray-800 px-4 py-2 text-xs font-bold text-gray-800 dark:text-gray-200 transition-colors"
            >
              <span>{isAr ? "معاينة المسودة ↗" : "Preview Draft ↗"}</span>
            </a>

            <button
              type="button"
              disabled={saving || publishingAction || loading}
              onClick={() => setConfirmModal(isPublished ? "unpublish" : "publish")}
              className={`rounded-xl px-4 py-2 text-xs font-bold transition-colors disabled:opacity-50 ${
                isPublished
                  ? "border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-800 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-300"
                  : "bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs"
              }`}
            >
              {isPublished
                ? isAr
                  ? "إلغاء النشر"
                  : "Unpublish"
                : isAr
                ? "نشر الصفحة"
                : "Publish"}
            </button>

            <button
              type="button"
              disabled={saving || loading}
              onClick={() => handleSave()}
              className="rounded-xl bg-brand-600 hover:bg-brand-700 disabled:opacity-50 px-5 py-2 text-xs font-bold text-white shadow-xs transition-colors"
            >
              {saving ? (isAr ? "جاري الحفظ..." : "Saving...") : isAr ? "حفظ التعديلات" : "Save Draft"}
            </button>
          </div>
        </div>

        {/* Upfront Publish Rule Hint */}
        <div className="rounded-xl border border-blue-200 bg-blue-50/70 px-4 py-3 text-xs font-medium text-blue-800 dark:border-blue-900/50 dark:bg-blue-950/30 dark:text-blue-300">
          {isAr
            ? "قاعدة النشر: يجب إدخال «العنوان» و«محتوى القصة» باللغتين العربية والإنجليزية لتتمكن من نشر الصفحة للزوار."
            : "Publish rule: Arabic and English Title and Story are required before publishing this page."}
        </div>

        {/* Concurrency Conflict Banner */}
        {conflictBanner && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-xs font-bold text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
            <span>
              {isAr
                ? "قام شخص آخر بتعديل هذه الصفحة أثناء عملك — أعد تحميل الصفحة للحصول على أحدث نسخة."
                : "Someone else changed this page — reload to fetch the latest version."}
            </span>
            <button
              type="button"
              onClick={loadData}
              className="rounded-lg bg-red-600 hover:bg-red-700 px-3 py-1.5 text-white font-bold"
            >
              {isAr ? "إعادة تحميل الصفحة" : "Reload Page"}
            </button>
          </div>
        )}

        {/* Error Banner */}
        {errorBanner && !conflictBanner && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300">
            {errorBanner}
          </div>
        )}

        {/* Success Toast */}
        {toastMsg && (
          <div className="fixed bottom-6 end-6 z-50 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-bold text-white shadow-lg">
            {toastMsg}
          </div>
        )}

        {loading ? (
          <div className="rounded-2xl border border-gray-200 bg-white p-8 dark:border-gray-800 dark:bg-white/[0.03] animate-pulse space-y-4">
            <div className="h-6 w-48 rounded bg-gray-200 dark:bg-gray-800" />
            <div className="h-32 w-full rounded bg-gray-200 dark:bg-gray-800" />
          </div>
        ) : (
          <form onSubmit={handleSave} className="space-y-6">
            {/* Section 1: Localized Content Tabs */}
            <div className="rounded-2xl border border-gray-200 bg-white shadow-xs dark:border-gray-800 dark:bg-white/[0.03] overflow-hidden">
              <div
                role="tablist"
                aria-label="Language Tabs"
                className="flex border-b border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-900/40 px-4 pt-3 gap-2"
              >
                {LOCALE_TABS.map((tab, idx) => {
                  const isActive = activeTab === tab.key;
                  const isComplete = tabCompleteness[tab.key];
                  const isRequiredTab = tab.key === "ar" || tab.key === "en";
                  const hasTabError = Object.keys(fieldErrors).some((k) =>
                    k.includes(`.${tab.key}.`)
                  );

                  return (
                    <button
                      key={tab.key}
                      ref={(el) => {
                        tabRefs.current[idx] = el;
                      }}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      tabIndex={isActive ? 0 : -1}
                      onClick={() => setActiveTab(tab.key)}
                      onKeyDown={(e) => handleTabKeyDown(e, idx)}
                      className={`inline-flex items-center gap-2 rounded-t-xl px-4 py-2.5 text-xs font-bold border-b-2 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 ${
                        isActive
                          ? "border-brand-600 bg-white text-brand-600 dark:bg-gray-900 dark:text-brand-400"
                          : "border-transparent text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white"
                      }`}
                    >
                      <span>{tab.label}</span>
                      <span
                        title={
                          isComplete
                            ? isAr
                              ? "مكتمل"
                              : "Complete"
                            : isRequiredTab
                            ? isAr
                              ? "حقول مطلوبة للنشر ناقصة"
                              : "Required fields missing"
                            : isAr
                            ? "اختياري غير مكتمل"
                            : "Optional fields empty"
                        }
                        className={`h-2 w-2 rounded-full ${
                          hasTabError
                            ? "bg-red-500"
                            : isComplete
                            ? "bg-emerald-500"
                            : isRequiredTab
                            ? "bg-amber-500"
                            : "bg-gray-300 dark:bg-gray-600"
                        }`}
                      />
                    </button>
                  );
                })}
              </div>

              <div role="tabpanel" dir={currentTabDir} className="p-6 space-y-5">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                      {activeTab === "ar"
                        ? "العنوان الرئيسي (Title) *"
                        : activeTab === "tr"
                        ? "Ana Başlık (Title)"
                        : "Main Title *"}
                    </label>
                    <input
                      type="text"
                      value={currentTrans.title}
                      onChange={(e) => updateTranslationField("title", e.target.value)}
                      maxLength={200}
                      placeholder="[TODO: من نحن]"
                      className={`w-full rounded-xl border px-3.5 py-2.5 text-sm bg-white dark:bg-gray-900 text-gray-900 dark:text-white focus:outline-none ${
                        titleError
                          ? "border-red-500 focus:border-red-500"
                          : "border-gray-300 dark:border-gray-700 focus:border-brand-500"
                      }`}
                    />
                    {titleError && <p className="mt-1 text-xs text-red-600 font-medium">{titleError}</p>}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                      {activeTab === "ar"
                        ? "النص التمهيدي أسفل العنوان (Subtitle)"
                        : activeTab === "tr"
                        ? "Alt Başlık (Subtitle)"
                        : "Subtitle (Short Intro)"}
                    </label>
                    <input
                      type="text"
                      value={currentTrans.subtitle || ""}
                      onChange={(e) => updateTranslationField("subtitle", e.target.value)}
                      maxLength={500}
                      placeholder="[TODO: نبذة مختصرة]"
                      className="w-full rounded-xl border border-gray-300 dark:border-gray-700 px-3.5 py-2.5 text-sm bg-white dark:bg-gray-900 text-gray-900 dark:text-white focus:border-brand-500 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                    {activeTab === "ar"
                      ? "قصتنا (Story — نص منسّق) *"
                      : activeTab === "tr"
                      ? "Hikayemiz (Story)"
                      : "Our Story (Rich Text) *"}
                  </label>
                  <div className={storyError ? "rounded-xl ring-2 ring-red-500" : ""}>
                    <RichTextEditor
                      value={currentTrans.story || ""}
                      onChange={(html) => updateTranslationField("story", html)}
                      dir={currentTabDir}
                      isAr={activeTab === "ar"}
                    />
                  </div>
                  {storyError && <p className="mt-1 text-xs text-red-600 font-medium">{storyError}</p>}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                      {activeTab === "ar"
                        ? "رؤيتنا (Vision — اختياري)"
                        : activeTab === "tr"
                        ? "Vizyonumuz (Vision)"
                        : "Our Vision (Optional)"}
                    </label>
                    <textarea
                      rows={3}
                      value={currentTrans.vision || ""}
                      onChange={(e) => updateTranslationField("vision", e.target.value)}
                      maxLength={1000}
                      placeholder="[TODO: نص الرؤية]"
                      className="w-full rounded-xl border border-gray-300 dark:border-gray-700 px-3.5 py-2.5 text-sm bg-white dark:bg-gray-900 text-gray-900 dark:text-white focus:border-brand-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                      {activeTab === "ar"
                        ? "رسالتنا (Mission — اختياري)"
                        : activeTab === "tr"
                        ? "Misyonumuz (Mission)"
                        : "Our Mission (Optional)"}
                    </label>
                    <textarea
                      rows={3}
                      value={currentTrans.mission || ""}
                      onChange={(e) => updateTranslationField("mission", e.target.value)}
                      maxLength={1000}
                      placeholder="[TODO: نص الرسالة]"
                      className="w-full rounded-xl border border-gray-300 dark:border-gray-700 px-3.5 py-2.5 text-sm bg-white dark:bg-gray-900 text-gray-900 dark:text-white focus:border-brand-500 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-2 border-t border-gray-100 dark:border-gray-800">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                      SEO Title
                    </label>
                    <input
                      type="text"
                      value={currentTrans.seoTitle || ""}
                      onChange={(e) => updateTranslationField("seoTitle", e.target.value)}
                      maxLength={200}
                      className="w-full rounded-xl border border-gray-300 dark:border-gray-700 px-3.5 py-2.5 text-sm bg-white dark:bg-gray-900 text-gray-900 dark:text-white focus:border-brand-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                      SEO Description
                    </label>
                    <input
                      type="text"
                      value={currentTrans.seoDescription || ""}
                      onChange={(e) => updateTranslationField("seoDescription", e.target.value)}
                      maxLength={500}
                      className="w-full rounded-xl border border-gray-300 dark:border-gray-700 px-3.5 py-2.5 text-sm bg-white dark:bg-gray-900 text-gray-900 dark:text-white focus:border-brand-500 focus:outline-none"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Section 2: Shared Hero & Story Images */}
            <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-xs dark:border-gray-800 dark:bg-white/[0.03] space-y-5">
              <h2 className="text-base font-bold text-gray-900 dark:text-white">
                {isAr ? "الصور الرئيسية (مشتركة لكل اللغات)" : "Shared Header & Story Images"}
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <FileUploadField
                  label={isAr ? "صورة الهيرو العريضة (21:9 — اختياري)" : "Wide Hero Image (21:9 — Optional)"}
                  value={heroImageUrl}
                  onChange={(url) => setHeroImageUrl(url)}
                  allowManualInput={false}
                  maxSizeMb={5}
                  allowedTypes={["image/jpeg", "image/png", "image/webp"]}
                  accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                  isAr={isAr}
                  helperText={
                    isAr ? "JPG, PNG, WebP بحد أقصى 5 ميجابايت" : "JPG, PNG, WebP up to 5 MB"
                  }
                  customUploadFn={async (file) => {
                    const res = await uploadAboutImageWithProgress(file, "hero");
                    setHeroThumbUrl(res.thumbUrl);
                    return res.url;
                  }}
                  onRemove={async () => {
                    const oldUrl = heroImageUrl;
                    const oldThumb = heroThumbUrl;
                    setHeroImageUrl("");
                    setHeroThumbUrl("");
                    if (oldUrl.startsWith("/uploads/about/")) {
                      await deleteAboutUploadedImage(oldUrl, oldThumb).catch(() => {});
                    }
                  }}
                />

                <FileUploadField
                  label={isAr ? "صورة قسم القصة (4:5 — اختياري)" : "Story Side Image (4:5 — Optional)"}
                  value={storyImageUrl}
                  onChange={(url) => setStoryImageUrl(url)}
                  allowManualInput={false}
                  maxSizeMb={5}
                  allowedTypes={["image/jpeg", "image/png", "image/webp"]}
                  accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                  isAr={isAr}
                  helperText={
                    isAr ? "JPG, PNG, WebP بحد أقصى 5 ميجابايت" : "JPG, PNG, WebP up to 5 MB"
                  }
                  customUploadFn={async (file) => {
                    const res = await uploadAboutImageWithProgress(file, "story");
                    setStoryThumbUrl(res.thumbUrl);
                    return res.url;
                  }}
                  onRemove={async () => {
                    const oldUrl = storyImageUrl;
                    const oldThumb = storyThumbUrl;
                    setStoryImageUrl("");
                    setStoryThumbUrl("");
                    if (oldUrl.startsWith("/uploads/about/")) {
                      await deleteAboutUploadedImage(oldUrl, oldThumb).catch(() => {});
                    }
                  }}
                />
              </div>
            </div>

            {/* Section 3: Our Values Repeater (max 8) */}
            <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-xs dark:border-gray-800 dark:bg-white/[0.03] space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-bold text-gray-900 dark:text-white">
                    {isAr ? "قسم قيمنا (اختياري)" : "Our Values Section (Optional)"} ({values.length} / {MAX_VALUES})
                  </h2>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    {isAr
                      ? `يتم تحرير نصوص القيم حالياً للغة المختارة أعلاه (${activeTab.toUpperCase()}).`
                      : `Currently editing value text for active tab (${activeTab.toUpperCase()}).`}
                  </p>
                </div>

                <button
                  type="button"
                  disabled={values.length >= MAX_VALUES}
                  onClick={handleAddValue}
                  className="rounded-xl bg-gray-900 hover:bg-gray-800 dark:bg-white dark:text-gray-900 dark:hover:bg-gray-100 disabled:opacity-50 px-3.5 py-2 text-xs font-bold text-white transition-colors"
                >
                  + {isAr ? "إضافة قيمة" : "Add Value"}
                </button>
              </div>

              {values.length === 0 ? (
                <p className="text-xs text-gray-500 dark:text-gray-400 py-4 text-center border border-dashed border-gray-200 dark:border-gray-800 rounded-xl">
                  {isAr ? "لا توجد قيم مضافة (سيتم إخفاء قسم القيم في الموقع العام)." : "No values added (the Values section will be hidden publicly)."}
                </p>
              ) : (
                <div className="space-y-4">
                  {values.map((val, idx) => {
                    const activeValTrans = val.translations.find((t) => t.locale === activeTab) || {
                      locale: activeTab,
                      title: "",
                      description: "",
                    };

                    return (
                      <div
                        key={val.id || `val-${idx}`}
                        className="rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-900/40 p-4 space-y-3"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs font-bold text-gray-700 dark:text-gray-300">
                            {isAr ? `قيمة #${idx + 1}` : `Value #${idx + 1}`} ({activeTab.toUpperCase()})
                          </span>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() => handleMoveValue(idx, -1)}
                              aria-label={isAr ? `نقل القيمة ${idx + 1} لأعلى` : `Move value ${idx + 1} up`}
                              className="rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 px-2.5 py-1 text-xs font-bold text-gray-700 dark:text-gray-300 disabled:opacity-40"
                            >
                              ↑
                            </button>
                            <button
                              type="button"
                              disabled={idx === values.length - 1}
                              onClick={() => handleMoveValue(idx, 1)}
                              aria-label={isAr ? `نقل القيمة ${idx + 1} لأسفل` : `Move value ${idx + 1} down`}
                              className="rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 px-2.5 py-1 text-xs font-bold text-gray-700 dark:text-gray-300 disabled:opacity-40"
                            >
                              ↓
                            </button>
                            <button
                              type="button"
                              onClick={() => handleRemoveValue(idx)}
                              aria-label={isAr ? `حذف القيمة ${idx + 1}` : `Remove value ${idx + 1}`}
                              className="rounded-lg border border-red-200 dark:border-red-900/50 bg-red-50 dark:bg-red-950/30 px-2.5 py-1 text-xs font-bold text-red-600 dark:text-red-400"
                            >
                              {isAr ? "حذف" : "Remove"}
                            </button>
                          </div>
                        </div>

                        {/* Icon Picker */}
                        <div>
                          <span className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1.5">
                            {isAr ? "الأيقونة:" : "Icon:"}
                          </span>
                          <div className="flex flex-wrap gap-2">
                            {ABOUT_ICON_OPTIONS.map((opt) => {
                              const selected = val.iconKey === opt.key;
                              return (
                                <button
                                  key={opt.key}
                                  type="button"
                                  onClick={() => handleUpdateValueIcon(idx, opt.key)}
                                  title={opt.labels[language] || opt.labels.en}
                                  aria-label={opt.labels[language] || opt.labels.en}
                                  aria-pressed={selected}
                                  className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                                    selected
                                      ? "border-brand-600 bg-brand-50 text-brand-700 dark:bg-brand-950/40 dark:text-brand-300"
                                      : "border-gray-200 bg-white text-gray-600 hover:border-gray-300 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300"
                                  }`}
                                >
                                  <AboutValueIcon iconKey={opt.key} className="w-4 h-4" />
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          <input
                            type="text"
                            dir={currentTabDir}
                            value={activeValTrans.title}
                            onChange={(e) =>
                              handleUpdateValueTranslation(idx, "title", e.target.value)
                            }
                            maxLength={150}
                            placeholder={isAr ? "عنوان القيمة *" : "Value Title *"}
                            className="w-full rounded-xl border border-gray-300 dark:border-gray-700 px-3 py-2 text-sm bg-white dark:bg-gray-900 text-gray-900 dark:text-white focus:border-brand-500 focus:outline-none"
                          />
                          <input
                            type="text"
                            dir={currentTabDir}
                            value={activeValTrans.description || ""}
                            onChange={(e) =>
                              handleUpdateValueTranslation(idx, "description", e.target.value)
                            }
                            maxLength={500}
                            placeholder={isAr ? "وصف مختصر للقيمة" : "Short description"}
                            className="w-full rounded-xl border border-gray-300 dark:border-gray-700 px-3 py-2 text-sm bg-white dark:bg-gray-900 text-gray-900 dark:text-white focus:border-brand-500 focus:outline-none"
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Section 4: Photo Gallery */}
            <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-xs dark:border-gray-800 dark:bg-white/[0.03]">
              <AboutGalleryManager
                images={gallery}
                onChange={setGallery}
                activeLocale={activeTab}
                isAr={isAr}
              />
            </div>
          </form>
        )}

        {/* Confirmation Modal for Publish / Unpublish */}
        {confirmModal && (
          <div
            role="dialog"
            aria-modal="true"
            className="fixed inset-0 z-[99999] flex items-center justify-center bg-black/60 p-4"
          >
            <div className="w-full max-w-md rounded-2xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 p-6 shadow-xl space-y-4">
              <h3 className="text-base font-bold text-gray-900 dark:text-white">
                {confirmModal === "publish"
                  ? isAr
                    ? "تأكيد نشر صفحة من نحن"
                    : "Confirm Publish About Page"
                  : isAr
                  ? "تأكيد إلغاء النشر"
                  : "Confirm Unpublish"}
              </h3>
              <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400 leading-relaxed">
                {confirmModal === "publish"
                  ? isAr
                    ? "هل أنت متأكد من نشر صفحة «من نحن» لتصبح متاحة لجميع زوار الموقع؟"
                    : "Are you sure you want to publish the About page so visitors can view it?"
                  : isAr
                  ? "هل أنت متأكد من إلغاء نشر الصفحة؟ ستختفي مؤقتاً من الموقع العام حتى تعيد نشرها."
                  : "Are you sure you want to unpublish this page? Visitors will see 404 until published again."}
              </p>
              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setConfirmModal(null)}
                  className="rounded-xl border border-gray-300 dark:border-gray-700 px-4 py-2 text-xs font-bold text-gray-700 dark:text-gray-300"
                >
                  {isAr ? "إلغاء" : "Cancel"}
                </button>
                <button
                  type="button"
                  onClick={handleConfirmPublishToggle}
                  className={`rounded-xl px-4 py-2 text-xs font-bold text-white ${
                    confirmModal === "publish"
                      ? "bg-emerald-600 hover:bg-emerald-700"
                      : "bg-amber-600 hover:bg-amber-700"
                  }`}
                >
                  {confirmModal === "publish"
                    ? isAr
                      ? "تأكيد النشر"
                      : "Yes, Publish"
                    : isAr
                    ? "تأكيد الإلغاء"
                    : "Yes, Unpublish"}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </AuthGuard>
  );
}
