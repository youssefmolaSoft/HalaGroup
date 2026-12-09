"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AdminSiteSettingsDto,
  getAdminSiteSettings,
  SettingsLocale,
  updateAdminSiteSettings,
} from "@/lib/api/siteSettings";
import { revalidateSiteSettingsAction } from "@/actions/siteSettings";
import { ApiError, API_BASE_URL, resolveMediaUrl } from "@/lib/api/config";
import { getAccessToken } from "@/lib/api/auth";
import {
  BRAND_NAME_AR,
  BRAND_NAME_EN,
  DEFAULT_BRAND_IMAGE_PATH,
} from "@/lib/seo/homeSeo";

interface HomeSeoLocaleFields {
  title: string;
  description: string;
  ogImageUrl: string;
  ogImageWidth: number | null;
  ogImageHeight: number | null;
}

const LOCALES: { key: SettingsLocale; label: string; dir: "rtl" | "ltr"; required?: boolean }[] = [
  { key: "ar", label: "العربية", dir: "rtl", required: true },
  { key: "en", label: "English", dir: "ltr" },
  { key: "tr", label: "Türkçe", dir: "ltr" },
];

const HTML_TAG_REGEX = /<[^>]+>/;

function normalizeSingleLine(value: string): string {
  return value.replace(/[\r\n]+/g, " ").replace(/\s+/g, " ").trim();
}

function getCounterColor(len: number, recMin: number, recMax: number, hardMax: number): string {
  if (len === 0) return "text-gray-400";
  if (len > hardMax) return "text-red-600 dark:text-red-400 font-bold";
  if (len >= recMin && len <= recMax) return "text-emerald-600 dark:text-emerald-400 font-semibold";
  return "text-amber-600 dark:text-amber-400 font-medium";
}

export const HomeSeoTab: React.FC<{
  isAr: boolean;
  onDirtyChange: (dirty: boolean) => void;
}> = ({ isAr, onDirtyChange }) => {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [serverDto, setServerDto] = useState<AdminSiteSettingsDto | null>(null);
  const [activeLocale, setActiveLocale] = useState<SettingsLocale>("ar");
  const [serpMode, setSerpMode] = useState<"desktop" | "mobile">("desktop");

  const [fields, setFields] = useState<Record<SettingsLocale, HomeSeoLocaleFields>>({
    ar: { title: "", description: "", ogImageUrl: "", ogImageWidth: null, ogImageHeight: null },
    en: { title: "", description: "", ogImageUrl: "", ogImageWidth: null, ogImageHeight: null },
    tr: { title: "", description: "", ogImageUrl: "", ogImageWidth: null, ogImageHeight: null },
  });
  const [savedSnapshot, setSavedSnapshot] = useState("");
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const applyDto = useCallback((dto: AdminSiteSettingsDto) => {
    setServerDto(dto);
    const next: Record<SettingsLocale, HomeSeoLocaleFields> = {
      ar: { title: "", description: "", ogImageUrl: "", ogImageWidth: null, ogImageHeight: null },
      en: { title: "", description: "", ogImageUrl: "", ogImageWidth: null, ogImageHeight: null },
      tr: { title: "", description: "", ogImageUrl: "", ogImageWidth: null, ogImageHeight: null },
    };
    for (const tr of dto.translations ?? []) {
      const loc = tr.locale.toLowerCase() as SettingsLocale;
      if (loc === "ar" || loc === "en" || loc === "tr") {
        next[loc] = {
          title: tr.homeSeoTitle ?? "",
          description: tr.homeSeoDescription ?? "",
          ogImageUrl: tr.homeOgImageUrl ?? "",
          ogImageWidth: tr.homeOgImageWidth ?? null,
          ogImageHeight: tr.homeOgImageHeight ?? null,
        };
      }
    }
    setFields(next);
    setSavedSnapshot(JSON.stringify(next));
  }, []);

  useEffect(() => {
    setLoading(true);
    getAdminSiteSettings()
      .then((dto) => applyDto(dto))
      .catch((err) => {
        setErrorBanner(
          err instanceof Error
            ? err.message
            : isAr
              ? "فشل تحميل إعدادات SEO للرئيسية."
              : "Failed to load Home SEO settings."
        );
      })
      .finally(() => setLoading(false));
  }, [applyDto, isAr]);

  const isDirty = useMemo(
    () => Boolean(savedSnapshot) && JSON.stringify(fields) !== savedSnapshot,
    [fields, savedSnapshot]
  );

  useEffect(() => {
    onDirtyChange(isDirty);
  }, [isDirty, onDirtyChange]);

  const duplicateWarnings = useMemo(() => {
    const warnings: string[] = [];
    const pairs: [SettingsLocale, SettingsLocale][] = [
      ["ar", "en"],
      ["ar", "tr"],
      ["en", "tr"],
    ];
    for (const [a, b] of pairs) {
      const ta = normalizeSingleLine(fields[a].title);
      const tb = normalizeSingleLine(fields[b].title);
      if (ta && tb && ta.toLowerCase() === tb.toLowerCase()) {
        warnings.push(
          isAr
            ? `تنبيه: عنوان SEO متطابق بين (${a.toUpperCase()}) و (${b.toUpperCase()}).`
            : `Warning: SEO title is identical between ${a.toUpperCase()} and ${b.toUpperCase()}.`
        );
      }
      const da = normalizeSingleLine(fields[a].description);
      const db = normalizeSingleLine(fields[b].description);
      if (da && db && da.toLowerCase() === db.toLowerCase()) {
        warnings.push(
          isAr
            ? `تنبيه: وصف SEO متطابق بين (${a.toUpperCase()}) و (${b.toUpperCase()}).`
            : `Warning: SEO description is identical between ${a.toUpperCase()} and ${b.toUpperCase()}.`
        );
      }
    }
    return warnings;
  }, [fields, isAr]);

  const validateBeforeSave = (): string | null => {
    const arTitle = normalizeSingleLine(fields.ar.title);
    const arDesc = normalizeSingleLine(fields.ar.description);
    if (!arTitle) {
      return isAr ? "عنوان SEO للغة العربية مطلوب." : "Arabic SEO title is required.";
    }
    if (!arDesc) {
      return isAr ? "وصف SEO للغة العربية مطلوب." : "Arabic SEO description is required.";
    }

    for (const loc of LOCALES) {
      const f = fields[loc.key];
      const t = normalizeSingleLine(f.title);
      const d = normalizeSingleLine(f.description);
      if (t.length > 70) {
        return isAr
          ? `عنوان SEO (${loc.key.toUpperCase()}) يتجاوز الحد الأقصى (70 حرف).`
          : `${loc.key.toUpperCase()} SEO title exceeds 70 chars.`;
      }
      if (d.length > 170) {
        return isAr
          ? `وصف SEO (${loc.key.toUpperCase()}) يتجاوز الحد الأقصى (170 حرف).`
          : `${loc.key.toUpperCase()} SEO description exceeds 170 chars.`;
      }
      if (HTML_TAG_REGEX.test(f.title) || HTML_TAG_REGEX.test(f.description)) {
        return isAr
          ? `غير مسموح بوسوم HTML داخل حقول (${loc.key.toUpperCase()}).`
          : `HTML tags are not allowed in ${loc.key.toUpperCase()} fields.`;
      }
      if (
        f.title.toUpperCase().includes("[TODO") ||
        f.description.toUpperCase().includes("[TODO")
      ) {
        return isAr
          ? `غير مسموح بـ [TODO في حقول (${loc.key.toUpperCase()}).`
          : `[TODO markers are not allowed in ${loc.key.toUpperCase()} fields.`;
      }
    }
    return null;
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!serverDto) return;

    setErrorBanner(null);
    const clientError = validateBeforeSave();
    if (clientError) {
      setErrorBanner(clientError);
      return;
    }

    setSaving(true);
    try {
      const mergedTranslations = LOCALES.map((loc) => {
        const existing = serverDto.translations.find(
          (t) => t.locale.toLowerCase() === loc.key
        );
        const f = fields[loc.key];
        const cleanOgUrl = f.ogImageUrl.trim();
        return {
          locale: loc.key,
          address: existing?.address ?? null,
          whatsAppNote: existing?.whatsAppNote ?? null,
          homeSeoTitle: normalizeSingleLine(f.title),
          homeSeoDescription: normalizeSingleLine(f.description),
          homeOgImageUrl: cleanOgUrl,
          homeOgImageWidth: cleanOgUrl ? f.ogImageWidth ?? 1200 : null,
          homeOgImageHeight: cleanOgUrl ? f.ogImageHeight ?? 630 : null,
        };
      });

      const updated = await updateAdminSiteSettings({
        rowVersion: serverDto.rowVersion,
        phone: serverDto.phone,
        email: serverDto.email,
        whatsAppNumber: serverDto.whatsAppNumber,
        translations: mergedTranslations,
        socialLinks: serverDto.socialLinks,
      });

      applyDto(updated);
      await revalidateSiteSettingsAction();
      setToast(isAr ? "تم حفظ إعدادات SEO الرئيسية بنجاح." : "Home SEO settings saved.");
      setTimeout(() => setToast(null), 3500);
    } catch (err) {
      setErrorBanner(
        err instanceof ApiError
          ? err.message
          : isAr
            ? "فشل حفظ إعدادات SEO."
            : "Failed to save Home SEO settings."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleOgUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setUploadError(null);
    if (!["image/jpeg", "image/png"].includes(file.type)) {
      setUploadError(
        isAr
          ? "يُسمح فقط بصور JPEG أو PNG لصورة المشاركة (لا يُستخدم WebP لمعاينات التواصل)."
          : "Only JPEG or PNG share images are allowed (WebP is unreliable for social previews)."
      );
      return;
    }

    if (file.size > 1024 * 1024) {
      setUploadError(isAr ? "حجم الصورة يتجاوز الحد الأقصى (1 ميجابايت)." : "File size cannot exceed 1 MB.");
      return;
    }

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

      if (dims.w < 1200 || dims.h < 630) {
        setUploadError(
          isAr
            ? `أقل أبعاد مسموحة: 1200×630 بكسل (المرفوعة: ${dims.w}×${dims.h}).`
            : `Minimum dimensions are 1200x630px (uploaded: ${dims.w}x${dims.h}px).`
        );
        return;
      }

      if (dims.w > 2400 || dims.h > 1260) {
        setUploadError(
          isAr
            ? `أقصى أبعاد مسموحة: 2400×1260 بكسل (المرفوعة: ${dims.w}×${dims.h}).`
            : `Maximum dimensions are 2400x1260px (uploaded: ${dims.w}x${dims.h}px).`
        );
        return;
      }

      const ratio = dims.w / dims.h;
      if (Math.abs(ratio - 1.91) > 0.10) {
        setUploadError(
          isAr
            ? `نسبة العرض إلى الارتفاع يجب أن تكون قريبة من 1.91:1 (±0.10، الحالية: ${ratio.toFixed(2)}:1).`
            : `Aspect ratio must be near 1.91:1 (±0.10, actual: ${ratio.toFixed(2)}:1).`
        );
        return;
      }

      setUploading(true);
      const formData = new FormData();
      formData.append("file", file);
      const token = getAccessToken();
      const res = await fetch(
        `${API_BASE_URL}/api/v1/admin/media/upload?folder=site-settings/seo&shareImage=true`,
        {
          method: "POST",
          headers: token ? { Authorization: `Bearer ${token}` } : undefined,
          credentials: "include",
          body: formData,
        }
      );

      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body?.detail || "Upload failed");
      }

      const data = (await res.json()) as {
        url: string;
        width?: number;
        height?: number;
        sizeWarning?: boolean;
        warningMessage?: string | null;
      };
      if (data.sizeWarning && data.warningMessage) {
        setToast(data.warningMessage);
        setTimeout(() => setToast(null), 5000);
      }
      setFields((prev) => ({
        ...prev,
        [activeLocale]: {
          ...prev[activeLocale],
          ogImageUrl: data.url,
          ogImageWidth: data.width ?? dims.w,
          ogImageHeight: data.height ?? dims.h,
        },
      }));
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setUploading(false);
    }
  };

  if (loading) {
    return (
      <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-8 text-center text-sm text-gray-500">
        {isAr ? "جاري تحميل إعدادات SEO..." : "Loading Home SEO settings..."}
      </div>
    );
  }

  const cur = fields[activeLocale];
  const activeDir = LOCALES.find((l) => l.key === activeLocale)?.dir ?? "rtl";
  const resolvedTitle =
    normalizeSingleLine(cur.title) ||
    normalizeSingleLine(fields.ar.title) ||
    (activeLocale === "ar" ? BRAND_NAME_AR : BRAND_NAME_EN);
  const resolvedDesc =
    normalizeSingleLine(cur.description) || normalizeSingleLine(fields.ar.description) || "";
  const resolvedImage =
    cur.ogImageUrl.trim() || fields.ar.ogImageUrl.trim() || DEFAULT_BRAND_IMAGE_PATH;
  const resolvedImageSrc = resolvedImage.startsWith("/")
    ? resolvedImage
    : resolveMediaUrl(resolvedImage);
  const isFallbackSquare = !cur.ogImageUrl.trim() && !fields.ar.ogImageUrl.trim();
  const previewPath = activeLocale === "ar" ? "https://halaexpo.com.tr/" : `https://halaexpo.com.tr/${activeLocale}`;

  return (
    <form onSubmit={handleSave} className="space-y-6">
      {toast && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700 dark:border-emerald-800/40 dark:bg-emerald-950/30 dark:text-emerald-300">
          {toast}
        </div>
      )}

      {errorBanner && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-800/40 dark:bg-red-950/30 dark:text-red-300"
        >
          {errorBanner}
        </div>
      )}

      {duplicateWarnings.length > 0 && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900 dark:border-amber-800/40 dark:bg-amber-950/30 dark:text-amber-200 space-y-1">
          {duplicateWarnings.map((w, i) => (
            <p key={i}>⚠ {w}</p>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Form Fields */}
        <div className="lg:col-span-7 rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 dark:border-gray-800 pb-3">
            <div className="flex flex-wrap gap-2">
              {LOCALES.map((loc) => (
                <button
                  key={loc.key}
                  type="button"
                  onClick={() => {
                    setActiveLocale(loc.key);
                    setUploadError(null);
                  }}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold border transition-colors ${
                    activeLocale === loc.key
                      ? "border-brand-500 bg-brand-50 text-brand-700 dark:bg-brand-950/40 dark:text-brand-300"
                      : "border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300"
                  }`}
                >
                  {loc.label}
                  {loc.required ? " *" : ""}
                </button>
              ))}
            </div>

            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-brand-600 hover:bg-brand-700 px-4 py-2 text-xs sm:text-sm font-semibold text-white disabled:opacity-60"
            >
              {saving ? (isAr ? "جاري الحفظ..." : "Saving...") : isAr ? "حفظ SEO الرئيسية" : "Save Home SEO"}
            </button>
          </div>

          <div dir={activeDir} className="space-y-4">
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-semibold text-gray-700 dark:text-gray-300">
                  {isAr ? "عنوان الصفحة الرئيسية (Meta Title)" : "Home Meta Title"}
                  {activeLocale === "ar" ? " *" : ""}
                </label>
                <span className={`text-[11px] font-mono ${getCounterColor(cur.title.trim().length, 30, 60, 70)}`}>
                  {cur.title.trim().length} / 70 ({isAr ? "الموصى 30–60" : "rec 30–60"})
                </span>
              </div>
              <input
                type="text"
                maxLength={85}
                value={cur.title}
                onChange={(e) =>
                  setFields((prev) => ({
                    ...prev,
                    [activeLocale]: { ...prev[activeLocale], title: e.target.value.replace(/[\r\n]+/g, " ") },
                  }))
                }
                placeholder={activeLocale === "ar" ? BRAND_NAME_AR : BRAND_NAME_EN}
                className="w-full rounded-xl border border-gray-300 dark:border-gray-700 bg-transparent px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-semibold text-gray-700 dark:text-gray-300">
                  {isAr ? "وصف الصفحة الرئيسية (Meta Description)" : "Home Meta Description"}
                  {activeLocale === "ar" ? " *" : ""}
                </label>
                <span className={`text-[11px] font-mono ${getCounterColor(cur.description.trim().length, 70, 155, 170)}`}>
                  {cur.description.trim().length} / 170 ({isAr ? "الموصى 70–155" : "rec 70–155"})
                </span>
              </div>
              <textarea
                rows={3}
                maxLength={190}
                value={cur.description}
                onChange={(e) =>
                  setFields((prev) => ({
                    ...prev,
                    [activeLocale]: {
                      ...prev[activeLocale],
                      description: e.target.value.replace(/[\r\n]+/g, " "),
                    },
                  }))
                }
                className="w-full rounded-xl border border-gray-300 dark:border-gray-700 bg-transparent px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
              />
            </div>

            {/* Optional 1200x630 Share Image */}
            <div className="pt-2 border-t border-gray-100 dark:border-gray-800 space-y-2.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-gray-700 dark:text-gray-300">
                  {isAr ? "صورة المشاركة (1200×630 اختيارية)" : "Share Image (1200×630 optional)"}
                </label>
                <span className="text-[11px] text-gray-400 font-mono" dir="ltr">
                  {cur.ogImageUrl ? `${cur.ogImageWidth ?? 1200}×${cur.ogImageHeight ?? 630}` : "Fallback 1024×1024"}
                </span>
              </div>

              {uploadError && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-800/40 dark:bg-red-950/30 dark:text-red-300">
                  {uploadError}
                </div>
              )}

              <div className="flex flex-wrap items-center gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleOgUpload}
                  className="hidden"
                />
                <button
                  type="button"
                  disabled={uploading}
                  onClick={() => fileInputRef.current?.click()}
                  className="rounded-xl border border-gray-300 dark:border-gray-700 px-3.5 py-2 text-xs font-semibold hover:bg-gray-50 dark:hover:bg-gray-800"
                >
                  {uploading
                    ? isAr
                      ? "جاري الرفع..."
                      : "Uploading..."
                    : cur.ogImageUrl
                      ? isAr
                        ? "تغيير الصورة (1200×630)"
                        : "Replace Image (1200×630)"
                      : isAr
                        ? "رفع صورة 1200×630"
                        : "Upload 1200×630 Image"}
                </button>
                {cur.ogImageUrl && (
                  <button
                    type="button"
                    onClick={() =>
                      setFields((prev) => ({
                        ...prev,
                        [activeLocale]: {
                          ...prev[activeLocale],
                          ogImageUrl: "",
                          ogImageWidth: null,
                          ogImageHeight: null,
                        },
                      }))
                    }
                    className="rounded-xl border border-red-200 dark:border-red-900/50 px-3 py-2 text-xs font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30"
                  >
                    {isAr ? "حذف" : "Remove"}
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Right: SERP + OG Previews */}
        <div className="lg:col-span-5 space-y-5">
          {/* SERP Preview */}
          <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-gray-500">
                {isAr ? "معاينة نتائج البحث (Google SERP)" : "Google SERP Preview"}
              </h3>
              <div className="inline-flex rounded-lg border border-gray-200 dark:border-gray-700 p-0.5 text-[11px]">
                <button
                  type="button"
                  onClick={() => setSerpMode("desktop")}
                  className={`rounded-md px-2 py-1 font-semibold ${
                    serpMode === "desktop" ? "bg-gray-900 text-white dark:bg-white dark:text-gray-900" : "text-gray-500"
                  }`}
                >
                  Desktop
                </button>
                <button
                  type="button"
                  onClick={() => setSerpMode("mobile")}
                  className={`rounded-md px-2 py-1 font-semibold ${
                    serpMode === "mobile" ? "bg-gray-900 text-white dark:bg-white dark:text-gray-900" : "text-gray-500"
                  }`}
                >
                  Mobile
                </button>
              </div>
            </div>

            <div
              dir={activeDir}
              className={`rounded-xl border border-gray-100 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-950/60 p-4 space-y-1.5 ${
                serpMode === "mobile" ? "max-w-[340px]" : "w-full"
              }`}
            >
              <div className="text-[11px] text-gray-600 dark:text-gray-400 truncate" dir="ltr">
                {previewPath}
              </div>
              <div className="text-base font-medium text-[#1a0dab] dark:text-[#8ab4f8] leading-snug line-clamp-2">
                {resolvedTitle}
              </div>
              <p className="text-xs text-gray-600 dark:text-gray-400 leading-relaxed line-clamp-3">
                {resolvedDesc || (isAr ? "أضف وصف الصفحة الرئيسية..." : "Add Home meta description...")}
              </p>
            </div>
          </div>

          {/* OG Social Card Preview */}
          <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-gray-500">
              {isAr ? "معاينة بطاقة المشاركة (OG Preview)" : "Social Share Card (OG)"}
            </h3>
            <div dir={activeDir} className="rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden bg-gray-50 dark:bg-gray-950">
              <div className="aspect-[1200/630] bg-white dark:bg-gray-900 flex items-center justify-center overflow-hidden border-b border-gray-200 dark:border-gray-800">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={resolvedImageSrc}
                  alt={resolvedTitle}
                  className={isFallbackSquare ? "h-40 w-40 object-contain" : "w-full h-full object-cover"}
                />
              </div>
              <div className="p-3.5 space-y-1">
                <div className="text-[11px] text-gray-400 uppercase" dir="ltr">
                  halaexpo.com.tr
                </div>
                <div className="text-sm font-bold text-gray-900 dark:text-white line-clamp-1">
                  {resolvedTitle}
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400 line-clamp-2">
                  {resolvedDesc}
                </p>
              </div>
            </div>
            {isFallbackSquare && (
              <p className="text-[11px] text-amber-700 dark:text-amber-300">
                {isAr
                  ? "يتم حالياً استخدام الشعار المربع المؤقت (1024×1024). عند رفعه بصيغة 1200×630 سيُمنع أي قص في بطاقات التواصل."
                  : "Using temporary 1024×1024 square logo; upload a 1200×630 image to avoid social card cropping."}
              </p>
            )}
          </div>
        </div>
      </div>
    </form>
  );
};
