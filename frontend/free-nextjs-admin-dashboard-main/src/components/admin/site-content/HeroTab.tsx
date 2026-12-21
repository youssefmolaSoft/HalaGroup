"use client";

import React, { useEffect, useState, useCallback } from "react";
import {
  getAdminHero,
  updateAdminHero,
  HeroExhibitionOptionDto,
  HeroTranslationDto,
} from "@/lib/api/siteContent";
import { revalidateSiteHeroAction } from "@/actions/siteContent";
import { ApiError } from "@/lib/api/config";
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
        <div className="space-y-2">
          <label
            htmlFor="hero-exhibition-select"
            className="block text-sm font-bold text-gray-900 dark:text-white"
          >
            {isAr ? "المعرض المعروض في كارت الهيرو" : "Hero Card Exhibition"}
          </label>
          <p className="text-xs text-gray-500 dark:text-gray-400">
            {isAr
              ? "اختيار منفصل تماماً عن المعارض المميزة (Featured). اختر معرضاً منشوراً ليظهر مع العد التنازلي في الهيرو، أو اتركه تلقائياً لعرض أقرب معرض قادم."
              : "Completely separate from Featured exhibitions. Pick a specific published exhibition for the Hero countdown card, or leave on Auto to display the nearest upcoming exhibition."}
          </p>
          <select
            id="hero-exhibition-select"
            value={heroExhibitionId}
            onChange={(e) => setHeroExhibitionId(e.target.value)}
            className="mt-2 w-full rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm text-gray-900 focus:border-brand-500 focus:outline-none dark:border-gray-800 dark:bg-gray-950 dark:text-white"
          >
            <option value="">
              {isAr
                ? "تلقائي — أقرب معرض قادم أو جاري"
                : "Auto — Nearest ongoing or upcoming exhibition"}
            </option>
            {availableExhibitions.map((opt) => {
              const displayName = isAr ? opt.nameAr : opt.nameEn || opt.nameAr;
              const ongoingTag =
                opt.temporalStatus === 1
                  ? isAr
                    ? " • جاري الآن"
                    : " • Ongoing"
                  : "";
              return (
                <option key={opt.id} value={opt.id}>
                  {displayName} ({opt.startDate} → {opt.endDate}){ongoingTag}
                </option>
              );
            })}
          </select>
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
