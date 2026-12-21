"use client";

import React, { useEffect, useState, useCallback, useMemo } from "react";
import {
  getAdminHero,
  updateAdminHero,
  HeroExhibitionOptionDto,
  HeroTranslationDto,
} from "@/lib/api/siteContent";
import { revalidateSiteHeroAction } from "@/actions/siteContent";
import { ApiError } from "@/lib/api/config";
import { CustomSelect, CustomSelectOption } from "@/components/form/CustomSelect";
import { LOCALE_TABS } from "./SectionHeaderCard";
import { SectionLocale } from "@/lib/api/homeSections";

const emptyTranslation = (locale: SectionLocale): HeroTranslationDto => ({
  locale,
  badge: "",
  titlePart1: "",
  titleHighlight: "",
  titlePart2: "",
  description: "",
});

export const HeroTab: React.FC<{
  isAr: boolean;
  onDirtyChange: (dirty: boolean) => void;
}> = ({ isAr, onDirtyChange }) => {
  const [activeTab, setActiveTab] = useState<SectionLocale>("ar");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [savedSnapshot, setSavedSnapshot] = useState("");
  const [lastModified, setLastModified] = useState<{ at?: string | null; by?: string | null }>({});
  const [heroExhibitionId, setHeroExhibitionId] = useState<string>("");
  const [availableExhibitions, setAvailableExhibitions] = useState<HeroExhibitionOptionDto[]>([]);
  const [translations, setTranslations] = useState<Record<SectionLocale, HeroTranslationDto>>({
    ar: emptyTranslation("ar"),
    en: emptyTranslation("en"),
    tr: emptyTranslation("tr"),
  });

  const loadHero = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getAdminHero();
      const map: Record<SectionLocale, HeroTranslationDto> = {
        ar: emptyTranslation("ar"),
        en: emptyTranslation("en"),
        tr: emptyTranslation("tr"),
      };
      data.translations.forEach((item) => {
        const loc = item.locale.toLowerCase() as SectionLocale;
        if (loc === "ar" || loc === "en" || loc === "tr") {
          map[loc] = { ...item, locale: loc };
        }
      });
      const nextHeroExpoId = data.heroExhibitionId || "";
      setTranslations(map);
      setHeroExhibitionId(nextHeroExpoId);
      setAvailableExhibitions(data.availableExhibitions || []);
      setSavedSnapshot(JSON.stringify({ heroExhibitionId: nextHeroExpoId, translations: map }));
      onDirtyChange(false);
      setLastModified({ at: data.lastModifiedAtUtc, by: data.lastModifiedBy });
    } catch (err: unknown) {
      setError(
        err instanceof ApiError
          ? err.message
          : isAr
          ? "فشل تحميل بيانات الهيرو من الخادم."
          : "Failed to load hero content."
      );
    } finally {
      setLoading(false);
    }
  }, [isAr, onDirtyChange]);

  useEffect(() => {
    loadHero();
  }, [loadHero]);

  useEffect(() => {
    if (!savedSnapshot) return;
    onDirtyChange(
      JSON.stringify({ heroExhibitionId, translations }) !== savedSnapshot
    );
  }, [heroExhibitionId, translations, savedSnapshot, onDirtyChange]);

  const updateField = (field: keyof Omit<HeroTranslationDto, "locale">, value: string) => {
    setTranslations((prev) => ({
      ...prev,
      [activeTab]: { ...prev[activeTab], [field]: value },
    }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);

    const ar = translations.ar;
    if (!ar.badge.trim() || !ar.titlePart1.trim() || !ar.titleHighlight.trim() || !ar.description.trim()) {
      setActiveTab("ar");
      setError(
        isAr
          ? "يرجى استكمال كافة الحقول المطلوبة في اللغة العربية (ar) أولاً."
          : "Please complete all required Arabic (ar) fields first."
      );
      return;
    }

    const payload: HeroTranslationDto[] = [translations.ar];
    (["en", "tr"] as SectionLocale[]).forEach((loc) => {
      const item = translations[loc];
      if (item.badge.trim() && item.titlePart1.trim() && item.titleHighlight.trim() && item.description.trim()) {
        payload.push(item);
      }
    });

    setSaving(true);
    try {
      const updated = await updateAdminHero(payload, heroExhibitionId || null);
      await revalidateSiteHeroAction().catch(() => {});
      const nextHeroExpoId = updated.heroExhibitionId || "";
      setHeroExhibitionId(nextHeroExpoId);
      if (updated.availableExhibitions) {
        setAvailableExhibitions(updated.availableExhibitions);
      }
      setSavedSnapshot(JSON.stringify({ heroExhibitionId: nextHeroExpoId, translations }));
      onDirtyChange(false);
      setLastModified({ at: updated.lastModifiedAtUtc, by: updated.lastModifiedBy });
      setSuccessMsg(
        isAr
          ? "تم حفظ وتحديث نصوص الهيرو بنجاح! التغييرات متاحة الآن في الصفحة الرئيسية."
          : "Hero content updated successfully!"
      );
    } catch (err: unknown) {
      if (err instanceof ApiError && err.errors) {
        const firstErr = Object.values(err.errors).flat()[0];
        setError(firstErr || err.message);
      } else {
        setError(err instanceof Error ? err.message : isAr ? "حدث خطأ أثناء حفظ البيانات." : "Failed to save hero content.");
      }
    } finally {
      setSaving(false);
    }
  };

  const current = translations[activeTab];
  const currentTabDir = LOCALE_TABS.find((t) => t.key === activeTab)?.dir || "rtl";

  const autoFallbackExhibition = availableExhibitions[0] ?? null;
  const activeHeroExhibition = useMemo(
    () =>
      heroExhibitionId
        ? availableExhibitions.find((opt) => opt.id === heroExhibitionId) ?? autoFallbackExhibition
        : autoFallbackExhibition,
    [heroExhibitionId, availableExhibitions, autoFallbackExhibition]
  );

  const heroSelectOptions = useMemo<CustomSelectOption[]>(() => {
    const autoOption: CustomSelectOption = {
      value: "",
      label: isAr
        ? "تلقائي — أقرب معرض قادم أو جاري"
        : "Auto — Nearest ongoing or upcoming exhibition",
      description: autoFallbackExhibition
        ? isAr
          ? `يعرض حالياً: ${autoFallbackExhibition.nameAr} (${autoFallbackExhibition.startDate} ← ${autoFallbackExhibition.endDate})`
          : `Currently shows: ${autoFallbackExhibition.nameEn || autoFallbackExhibition.nameAr} (${autoFallbackExhibition.startDate} → ${autoFallbackExhibition.endDate})`
        : undefined,
      badge: isAr ? "تلقائي" : "Auto",
    };

    const expoOptions: CustomSelectOption[] = availableExhibitions.map((opt) => {
      const primaryName = isAr ? opt.nameAr : opt.nameEn || opt.nameAr;
      const secondaryName = isAr
        ? opt.nameEn && opt.nameEn !== opt.nameAr
          ? opt.nameEn
          : null
        : opt.nameAr && opt.nameAr !== primaryName
        ? opt.nameAr
        : null;

      return {
        value: opt.id,
        label: primaryName,
        description: secondaryName
          ? `${opt.startDate} → ${opt.endDate} • ${secondaryName}`
          : `${opt.startDate} → ${opt.endDate}`,
        badge:
          opt.temporalStatus === 1
            ? isAr
              ? "جاري الآن"
              : "Ongoing"
            : isAr
            ? "قادم"
            : "Upcoming",
      };
    });

    return [autoOption, ...expoOptions];
  }, [availableExhibitions, autoFallbackExhibition, isAr]);

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
        <div className="h-8 w-8 animate-spin rounded-full border-3 border-brand-500 border-t-transparent" />
      </div>
    );
  }

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-gray-500 dark:text-gray-400">
          {isAr
            ? "يظهر في أعلى الصفحة الرئيسية وله نقطة نهاية وكاش مستقل لسرعة التحميل."
            : "Displayed at the top of the home page with its own dedicated endpoint and cache."}
        </p>
        {lastModified.at && (
          <div className="rounded-xl border border-gray-200 bg-white px-3.5 py-2 text-xs text-gray-500 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-400">
            <div>
              {isAr ? "آخر تحديث:" : "Last updated:"}{" "}
              <span className="font-semibold text-gray-800 dark:text-gray-200">
                {new Date(lastModified.at).toLocaleString(isAr ? "ar-EG" : "en-US")}
              </span>
            </div>
            {lastModified.by && <div className="mt-0.5 truncate">{isAr ? "بواسطة:" : "By:"} {lastModified.by}</div>}
          </div>
        )}
      </div>

      {successMsg && (
        <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-medium text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-300">
          <span>{successMsg}</span>
          <button type="button" onClick={() => setSuccessMsg(null)} className="px-2">✕</button>
        </div>
      )}
      {error && (
        <div className="flex items-center justify-between rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-800 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300">
          <span>{error}</span>
          <button type="button" onClick={() => setError(null)} className="px-2">✕</button>
        </div>
      )}

      {/* Live Preview Card */}
      <div className="rounded-2xl border border-gray-200 bg-[#0c0d0e] p-6 sm:p-8 text-white shadow-sm dark:border-gray-800 bg-dot-pattern">
        <div className="mb-3 flex items-center justify-between border-b border-white/10 pb-2 text-[11px] uppercase tracking-wider text-gray-400">
          <span>{isAr ? "معاينة حية لشكل الهيرو في الموقع" : "Live Hero Preview"}</span>
          <span className="rounded bg-white/10 px-2 py-0.5 font-mono text-gray-200">{activeTab.toUpperCase()}</span>
        </div>

        <div dir={currentTabDir} className="space-y-4 py-2">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-gray-300">
            <span className="h-2 w-2 rounded-full bg-brand-500" />
            <span>{current.badge || "..."}</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-black leading-snug text-white">
            {current.titlePart1} <span className="text-brand-500">{current.titleHighlight}</span> {current.titlePart2}
          </h2>
          <p className="max-w-2xl text-sm leading-relaxed text-gray-300">{current.description || "..."}</p>
        </div>
      </div>

      {/* Hero Card Exhibition Selector (Independent of Featured) */}
      <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-gray-900">
        <div className="space-y-3">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="block text-sm font-bold text-gray-900 dark:text-white">
                  {isAr ? "المعرض المعروض في كارت الهيرو" : "Hero Card Exhibition"}
                </span>
                <span
                  className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                    heroExhibitionId
                      ? "bg-brand-50 text-brand-700 dark:bg-brand-500/15 dark:text-brand-300"
                      : "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300"
                  }`}
                >
                  {heroExhibitionId
                    ? isAr
                      ? "اختيار يدوي"
                      : "Manual Pin"
                    : isAr
                    ? "تلقائي"
                    : "Auto"}
                </span>
                <span className="inline-flex items-center rounded-full bg-gray-50 px-2.5 py-0.5 text-[11px] font-medium text-gray-500 dark:bg-gray-800/70 dark:text-gray-400">
                  {isAr
                    ? `${availableExhibitions.length} معرض منشور متاح`
                    : `${availableExhibitions.length} eligible exhibitions`}
                </span>
              </div>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                {isAr
                  ? "اختيار منفصل تماماً عن المعارض المميزة (Featured). ابحث باسم المعرض (عربي/إنجليزي) أو التاريخ، أو اتركه تلقائياً لعرض أقرب معرض قادم."
                  : "Completely separate from Featured exhibitions. Search by exhibition name or date, or leave on Auto to display the nearest upcoming exhibition."}
              </p>
            </div>

            {heroExhibitionId && (
              <button
                type="button"
                onClick={() => setHeroExhibitionId("")}
                className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 bg-gray-50 px-3 py-1.5 text-xs font-semibold text-gray-700 hover:border-brand-400 hover:text-brand-600 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300 dark:hover:border-brand-500 transition-colors cursor-pointer"
              >
                <span>↺</span>
                <span>{isAr ? "إعادة للتلقائي" : "Reset to Auto"}</span>
              </button>
            )}
          </div>

          <CustomSelect
            searchable
            options={heroSelectOptions}
            value={heroExhibitionId}
            onChange={(nextVal) => setHeroExhibitionId(nextVal)}
            ariaLabel={isAr ? "المعرض المعروض في كارت الهيرو" : "Hero Card Exhibition"}
            placeholder={
              isAr
                ? "تلقائي — أقرب معرض قادم أو جاري"
                : "Auto — Nearest ongoing or upcoming exhibition"
            }
            searchPlaceholder={
              isAr
                ? "ابحث باسم المعرض أو السنة أو التاريخ..."
                : "Search by exhibition name, year, or date..."
            }
            emptyText={
              isAr
                ? "لا توجد معارض منشورة مطابقة للبحث"
                : "No matching published exhibitions found"
            }
          />

          {activeHeroExhibition && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-gray-100 bg-gray-50/80 px-3.5 py-2.5 text-xs dark:border-gray-800 dark:bg-gray-950/60">
              <div className="flex flex-wrap items-center gap-2 min-w-0">
                <span className="h-2 w-2 shrink-0 rounded-full bg-emerald-500" />
                <span className="text-gray-500 dark:text-gray-400">
                  {isAr ? "المعروض في الهيرو:" : "Displayed in Hero:"}
                </span>
                <span className="font-bold text-gray-900 dark:text-white truncate">
                  {isAr
                    ? activeHeroExhibition.nameAr
                    : activeHeroExhibition.nameEn || activeHeroExhibition.nameAr}
                </span>
              </div>
              <div className="flex items-center gap-2 text-[11px] text-gray-500 dark:text-gray-400">
                <span dir="ltr">
                  {activeHeroExhibition.startDate} → {activeHeroExhibition.endDate}
                </span>
                <span
                  className={`rounded-md px-2 py-0.5 font-semibold ${
                    activeHeroExhibition.temporalStatus === 1
                      ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
                      : "bg-brand-50 text-brand-700 dark:bg-brand-500/15 dark:text-brand-300"
                  }`}
                >
                  {activeHeroExhibition.temporalStatus === 1
                    ? isAr
                      ? "جاري الآن"
                      : "Ongoing"
                    : isAr
                    ? "قادم"
                    : "Upcoming"}
                </span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Editor Card */}
      <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-gray-900">
        <div className="mb-6 flex flex-wrap gap-2 border-b border-gray-200 pb-4 dark:border-gray-800">
          {LOCALE_TABS.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={`rounded-xl px-4 py-2 text-sm font-semibold transition-colors ${
                activeTab === tab.key
                  ? "bg-brand-600 text-white shadow-sm"
                  : "bg-gray-100 text-gray-600 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div dir={currentTabDir} className="space-y-5">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-gray-700 dark:text-gray-300">
              {isAr ? "نص الشارة العلوية (Badge)" : "Top Badge Text"} {activeTab === "ar" && <span className="text-brand-500">*</span>}
            </label>
            <input
              type="text"
              maxLength={200}
              value={current.badge}
              onChange={(e) => updateField("badge", e.target.value)}
              className="w-full rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm text-gray-900 focus:border-brand-500 focus:outline-none dark:border-gray-800 dark:bg-gray-950 dark:text-white"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-gray-700 dark:text-gray-300">
                {isAr ? "بداية العنوان (أبيض)" : "Title Start"} {activeTab === "ar" && <span className="text-brand-500">*</span>}
              </label>
              <input
                type="text"
                maxLength={150}
                value={current.titlePart1}
                onChange={(e) => updateField("titlePart1", e.target.value)}
                className="w-full rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm text-gray-900 focus:border-brand-500 focus:outline-none dark:border-gray-800 dark:bg-gray-950 dark:text-white"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-brand-600 dark:text-brand-400">
                {isAr ? "الجزء المميز (أحمر)" : "Highlighted Text (Red)"} {activeTab === "ar" && <span className="text-brand-500">*</span>}
              </label>
              <input
                type="text"
                maxLength={150}
                value={current.titleHighlight}
                onChange={(e) => updateField("titleHighlight", e.target.value)}
                className="w-full rounded-xl border border-brand-300 bg-brand-50/30 px-4 py-2.5 text-sm font-semibold text-gray-900 focus:border-brand-500 focus:outline-none dark:border-brand-900/60 dark:bg-brand-950/20 dark:text-white"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-gray-700 dark:text-gray-300">
                {isAr ? "نهاية العنوان (اختياري)" : "Title End (Optional)"}
              </label>
              <input
                type="text"
                maxLength={150}
                value={current.titlePart2}
                onChange={(e) => updateField("titlePart2", e.target.value)}
                className="w-full rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm text-gray-900 focus:border-brand-500 focus:outline-none dark:border-gray-800 dark:bg-gray-950 dark:text-white"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-gray-700 dark:text-gray-300">
              {isAr ? "الوصف التعريفي أسفل العنوان" : "Hero Description"} {activeTab === "ar" && <span className="text-brand-500">*</span>}
            </label>
            <textarea
              rows={3}
              maxLength={1000}
              value={current.description}
              onChange={(e) => updateField("description", e.target.value)}
              className="w-full rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm text-gray-900 focus:border-brand-500 focus:outline-none dark:border-gray-800 dark:bg-gray-950 dark:text-white"
            />
          </div>
        </div>

        <div className="mt-6 flex items-center justify-end gap-3 border-t border-gray-100 pt-5 dark:border-gray-800">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-6 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-brand-700 disabled:opacity-50 transition-colors"
          >
            {saving && <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />}
            <span>{isAr ? "حفظ التغييرات ونشرها" : "Save & Publish"}</span>
          </button>
        </div>
      </div>
    </form>
  );
};
