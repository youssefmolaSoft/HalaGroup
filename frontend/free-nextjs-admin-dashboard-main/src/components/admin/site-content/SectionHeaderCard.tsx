"use client";

import React, { useState } from "react";
import { AdminSectionTranslationDto, SectionLocale } from "@/lib/api/homeSections";

export const LOCALE_TABS: { key: SectionLocale; label: string; dir: "rtl" | "ltr" }[] = [
  { key: "ar", label: "العربية (AR)", dir: "rtl" },
  { key: "en", label: "English (EN)", dir: "ltr" },
  { key: "tr", label: "Türkçe (TR)", dir: "ltr" },
];

interface SectionHeaderCardProps {
  isAr: boolean;
  isVisible: boolean;
  onVisibilityChange: (visible: boolean) => void;
  placementNote: string;
  translations: AdminSectionTranslationDto[];
  onTranslationsChange: (next: AdminSectionTranslationDto[]) => void;
  lastModifiedAt?: string | null;
  lastModifiedBy?: string | null;
  fieldErrors?: Record<string, string[]>;
}

/**
 * Shared header card for Services, Testimonials, and Gallery tabs:
 * visibility toggle, placement hint, last-modified badge, and 3-locale Title/Subtitle tabs.
 */
export const SectionHeaderCard: React.FC<SectionHeaderCardProps> = ({
  isAr,
  isVisible,
  onVisibilityChange,
  placementNote,
  translations,
  onTranslationsChange,
  lastModifiedAt,
  lastModifiedBy,
  fieldErrors = {},
}) => {
  const [activeLocale, setActiveLocale] = useState<SectionLocale>("ar");

  const getTrans = (loc: SectionLocale): AdminSectionTranslationDto =>
    translations.find((t) => t.locale === loc) || { locale: loc, title: "", subtitle: "" };

  const updateTrans = (field: "title" | "subtitle", value: string) => {
    const next = LOCALE_TABS.map((tab) => {
      const existing = getTrans(tab.key);
      if (tab.key !== activeLocale) return existing;
      return { ...existing, [field]: value };
    });
    onTranslationsChange(next);
  };

  const current = getTrans(activeLocale);
  const currentDir = LOCALE_TABS.find((t) => t.key === activeLocale)?.dir || "rtl";

  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-5 sm:p-6 shadow-xs dark:border-gray-800 dark:bg-white/[0.03] space-y-5">
      {/* Top Row: Visibility Switch + Last Modified */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-gray-100 dark:border-gray-800">
        <div className="space-y-1">
          <label className="inline-flex items-center gap-3 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={isVisible}
              onChange={(e) => onVisibilityChange(e.target.checked)}
              className="sr-only peer"
            />
            <span className="relative w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-brand-500 rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-brand-600" />
            <span className="text-sm font-bold text-gray-900 dark:text-white">
              {isAr ? "إظهار هذا القسم في الصفحة الرئيسية" : "Show this section on the home page"}
            </span>
          </label>
          <p className="text-xs text-gray-500 dark:text-gray-400">{placementNote}</p>
        </div>

        {lastModifiedAt && (
          <div className="rounded-xl border border-gray-200 bg-gray-50 px-3 py-1.5 text-xs text-gray-500 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-400">
            <div>
              {isAr ? "آخر تحديث:" : "Last updated:"}{" "}
              <span className="font-semibold text-gray-800 dark:text-gray-200">
                {new Date(lastModifiedAt).toLocaleString(isAr ? "ar-EG" : "en-US")}
              </span>
            </div>
            {lastModifiedBy && (
              <div className="truncate">
                {isAr ? "بواسطة:" : "By:"} {lastModifiedBy}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Locale Tabs with Completeness Dots */}
      <div className="flex flex-wrap items-center gap-2">
        {LOCALE_TABS.map((tab) => {
          const t = getTrans(tab.key);
          const complete = Boolean(t.title.trim());
          const active = activeLocale === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveLocale(tab.key)}
              className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 ${
                active
                  ? "bg-brand-600 text-white"
                  : "bg-gray-100 text-gray-700 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-300"
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  complete ? "bg-emerald-400" : "bg-amber-400"
                }`}
                aria-hidden="true"
              />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Title & Subtitle Inputs */}
      <div dir={currentDir} className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
            {isAr ? "عنوان القسم" : "Section Title"} ({activeLocale.toUpperCase()})
            {activeLocale === "ar" && <span className="text-brand-600"> *</span>}
          </label>
          <input
            type="text"
            maxLength={200}
            value={current.title}
            onChange={(e) => updateTrans("title", e.target.value)}
            className="w-full rounded-xl border border-gray-300 dark:border-gray-700 px-3.5 py-2.5 text-sm bg-white dark:bg-gray-900 text-gray-900 dark:text-white focus:border-brand-500 focus:outline-none"
          />
          {Object.entries(fieldErrors)
            .filter(([k]) => k.toLowerCase().includes("title"))
            .slice(0, 1)
            .map(([k, msgs]) => (
              <p key={k} className="mt-1 text-xs text-red-600">
                {msgs[0]}
              </p>
            ))}
        </div>

        <div>
          <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
            {isAr ? "العنوان الفرعي" : "Section Subtitle"} ({activeLocale.toUpperCase()})
          </label>
          <input
            type="text"
            maxLength={300}
            value={current.subtitle || ""}
            onChange={(e) => updateTrans("subtitle", e.target.value)}
            className="w-full rounded-xl border border-gray-300 dark:border-gray-700 px-3.5 py-2.5 text-sm bg-white dark:bg-gray-900 text-gray-900 dark:text-white focus:border-brand-500 focus:outline-none"
          />
        </div>
      </div>
    </div>
  );
};
