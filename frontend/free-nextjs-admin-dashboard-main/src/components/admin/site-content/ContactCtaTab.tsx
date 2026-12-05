"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  AdminContactCtaBenefitDto,
  AdminContactCtaTranslationDto,
  getAdminHomeContactCta,
  PublicTestimonialItemDto,
  SectionLocale,
  updateAdminHomeContactCta,
} from "@/lib/api/homeSections";
import { revalidateHomeSectionTagAction } from "@/actions/homeSections";
import { ApiError } from "@/lib/api/config";
import { LOCALE_TABS } from "./SectionHeaderCard";
import { CustomDropdown } from "@/components/common/CustomDropdown";

const BENEFIT_ICONS = [
  { value: "trending-up", label: "Trending Up (Sales)" },
  { value: "share", label: "Network / Share" },
  { value: "shield-check", label: "Shield Check (Service)" },
  { value: "users", label: "Users / Delegations" },
  { value: "globe", label: "Globe / International" },
  { value: "briefcase", label: "Briefcase / B2B" },
  { value: "sparkles", label: "Sparkles / Quality" },
  { value: "check-circle", label: "Check Circle" },
];

export const ContactCtaTab: React.FC<{
  isAr: boolean;
  onDirtyChange: (dirty: boolean) => void;
}> = ({ isAr, onDirtyChange }) => {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [isVisible, setIsVisible] = useState(true);
  const [rowVersion, setRowVersion] = useState("");
  const [lastModified, setLastModified] = useState<{ at?: string | null; by?: string | null }>({});
  const [translations, setTranslations] = useState<AdminContactCtaTranslationDto[]>([]);
  const [benefits, setBenefits] = useState<AdminContactCtaBenefitDto[]>([]);
  const [featuredTestimonial, setFeaturedTestimonial] = useState<PublicTestimonialItemDto | null>(null);
  const [activeLocale, setActiveLocale] = useState<SectionLocale>("ar");
  const [savedSnapshot, setSavedSnapshot] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [conflict, setConflict] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    setConflict(false);
    try {
      const dto = await getAdminHomeContactCta();
      setIsVisible(dto.isVisible);
      setRowVersion(dto.rowVersion);
      setLastModified({ at: dto.lastModifiedAtUtc, by: dto.lastModifiedBy });
      setTranslations(dto.translations);
      setBenefits(dto.benefits);
      setFeaturedTestimonial(dto.featuredTestimonial || null);
      setSavedSnapshot(
        JSON.stringify({ isVisible: dto.isVisible, translations: dto.translations, benefits: dto.benefits })
      );
      onDirtyChange(false);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : isAr ? "فشل تحميل قسم التواصل." : "Failed to load Contact CTA.");
    } finally {
      setLoading(false);
    }
  }, [isAr, onDirtyChange]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!savedSnapshot) return;
    onDirtyChange(JSON.stringify({ isVisible, translations, benefits }) !== savedSnapshot);
  }, [isVisible, translations, benefits, savedSnapshot, onDirtyChange]);

  const currentCta = translations.find((t) => t.locale === activeLocale) || {
    locale: activeLocale,
    title: "",
    intro: "",
  };
  const currentDir = LOCALE_TABS.find((t) => t.key === activeLocale)?.dir || "rtl";

  const updateCtaTrans = (field: "title" | "intro", val: string) => {
    setTranslations((prev) =>
      LOCALE_TABS.map((tab) => {
        const cur = prev.find((t) => t.locale === tab.key) || { locale: tab.key, title: "", intro: "" };
        return tab.key === activeLocale ? { ...cur, [field]: val } : cur;
      })
    );
  };

  const addBenefit = () => {
    if (benefits.length >= 4) return;
    setBenefits((prev) => [
      ...prev,
      {
        iconKey: "trending-up",
        sortOrder: prev.length,
        translations: LOCALE_TABS.map((t) => ({ locale: t.key, title: "", description: "" })),
      },
    ]);
  };

  const updateBenefitTrans = (idx: number, field: "title" | "description", val: string) => {
    setBenefits((prev) =>
      prev.map((b, i) =>
        i !== idx
          ? b
          : {
              ...b,
              translations: LOCALE_TABS.map((tab) => {
                const cur = b.translations.find((t) => t.locale === tab.key) || {
                  locale: tab.key,
                  title: "",
                  description: "",
                };
                return tab.key === activeLocale ? { ...cur, [field]: val } : cur;
              }),
            }
      )
    );
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setConflict(false);
    try {
      const updated = await updateAdminHomeContactCta({
        isVisible,
        rowVersion,
        translations,
        benefits: benefits.map((b, idx) => ({ ...b, sortOrder: idx })),
      });
      await revalidateHomeSectionTagAction("home-cta").catch(() => {});
      setRowVersion(updated.rowVersion);
      setLastModified({ at: updated.lastModifiedAtUtc, by: updated.lastModifiedBy });
      setTranslations(updated.translations);
      setBenefits(updated.benefits);
      setFeaturedTestimonial(updated.featuredTestimonial || null);
      setSavedSnapshot(
        JSON.stringify({ isVisible: updated.isVisible, translations: updated.translations, benefits: updated.benefits })
      );
      onDirtyChange(false);
      setToast(isAr ? "تم حفظ قسم التواصل بنجاح." : "Contact CTA saved successfully.");
      setTimeout(() => setToast(null), 3500);
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.status === 409 || err.status === 412) setConflict(true);
        setError(err.message);
      } else {
        setError(isAr ? "فشل الحفظ." : "Failed to save.");
      }
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
        <div className="h-8 w-8 animate-spin rounded-full border-3 border-brand-500 border-t-transparent" />
      </div>
    );
  }

  return (
    <form onSubmit={handleSave} className="space-y-6">
      {toast && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-medium text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-300">
          {toast}
        </div>
      )}
      {conflict && (
        <div className="flex items-center justify-between rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
          <span>{isAr ? "تم تعديل القسم بواسطة مستخدم آخر." : "Modified by another admin."}</span>
          <button type="button" onClick={load} className="rounded-lg bg-amber-600 px-3 py-1 text-xs font-bold text-white">
            {isAr ? "إعادة تحميل" : "Reload"}
          </button>
        </div>
      )}
      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-800 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300">
          {error}
        </div>
      )}

      {/* Visibility + Header */}
      <div className="rounded-2xl border border-gray-200 bg-white p-5 sm:p-6 shadow-xs dark:border-gray-800 dark:bg-white/[0.03] space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-gray-100 dark:border-gray-800">
          <div className="space-y-1">
            <label className="inline-flex items-center gap-3 cursor-pointer">
              <input type="checkbox" checked={isVisible} onChange={(e) => setIsVisible(e.target.checked)} className="h-4 w-4 rounded text-brand-600" />
              <span className="text-sm font-bold text-gray-900 dark:text-white">
                {isAr ? "إظهار قسم التواصل أسفل الصفحة الرئيسية" : "Show Contact CTA section on home page"}
              </span>
            </label>
            <p className="text-xs text-gray-500">
              {isAr
                ? "الهاتف والبريد والواتساب تُجلب تلقائياً من «إعدادات الموقع»، والرأي المميز يُجلب من تبويب «آراء العملاء»."
                : "Phone, Email, and WhatsApp come automatically from Site Settings; featured quote comes from Testimonials."}
            </p>
          </div>
          {lastModified.at && (
            <div className="rounded-xl border px-3 py-1.5 text-xs text-gray-500 dark:border-gray-800">
              {isAr ? "آخر تحديث:" : "Last updated:"} {new Date(lastModified.at).toLocaleString(isAr ? "ar-EG" : "en-US")}
            </div>
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          {LOCALE_TABS.map((tab) => {
            const tr = translations.find((t) => t.locale === tab.key);
            const complete = Boolean(tr?.title?.trim());
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveLocale(tab.key)}
                className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold ${
                  activeLocale === tab.key ? "bg-brand-600 text-white" : "bg-gray-100 dark:bg-gray-800"
                }`}
              >
                <span className={`h-2 w-2 rounded-full ${complete ? "bg-emerald-400" : "bg-amber-400"}`} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        <div dir={currentDir} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold mb-1">{isAr ? "العنوان الرئيسي" : "Main Heading"} ({activeLocale.toUpperCase()})</label>
            <input
              type="text"
              maxLength={200}
              value={currentCta.title}
              onChange={(e) => updateCtaTrans("title", e.target.value)}
              className="w-full rounded-xl border border-gray-300 dark:border-gray-700 px-3.5 py-2.5 text-sm bg-white dark:bg-gray-900"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">{isAr ? "النص التعريفي (Intro)" : "Intro Text"} ({activeLocale.toUpperCase()})</label>
            <textarea
              rows={2}
              maxLength={400}
              value={currentCta.intro || ""}
              onChange={(e) => updateCtaTrans("intro", e.target.value)}
              className="w-full rounded-xl border border-gray-300 dark:border-gray-700 px-3.5 py-2 text-sm bg-white dark:bg-gray-900"
            />
          </div>
        </div>
      </div>

      {/* Benefits Repeater */}
      <div className="rounded-2xl border border-gray-200 bg-white p-5 sm:p-6 shadow-xs dark:border-gray-800 dark:bg-white/[0.03] space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold">{isAr ? "عناصر المزايا" : "Benefit Items"} ({benefits.length} / 4)</h3>
          {benefits.length < 4 && (
            <button type="button" onClick={addBenefit} className="rounded-xl border px-3 py-1.5 text-xs font-bold hover:bg-gray-50 dark:hover:bg-gray-800">
              + {isAr ? "إضافة ميزة" : "Add Benefit"}
            </button>
          )}
        </div>

        <div className="space-y-3">
          {benefits.map((b, idx) => {
            const bt = b.translations.find((t) => t.locale === activeLocale) || {
              locale: activeLocale,
              title: "",
              description: "",
            };
            return (
              <div key={idx} className="rounded-xl border border-gray-200 dark:border-gray-800 p-4 space-y-3 bg-gray-50/50 dark:bg-gray-900/50">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="w-56">
                    <CustomDropdown
                      label={isAr ? "الأيقونة" : "Icon"}
                      value={b.iconKey}
                      onChange={(val) =>
                        setBenefits((prev) => prev.map((x, i) => (i === idx ? { ...x, iconKey: val } : x)))
                      }
                      options={BENEFIT_ICONS}
                      dir={isAr ? "rtl" : "ltr"}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => setBenefits((prev) => prev.filter((_, i) => i !== idx))}
                    className="text-xs font-semibold text-red-600 hover:underline"
                  >
                    {isAr ? "إزالة" : "Remove"}
                  </button>
                </div>

                <div dir={currentDir} className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <input
                    type="text"
                    maxLength={150}
                    value={bt.title}
                    onChange={(e) => updateBenefitTrans(idx, "title", e.target.value)}
                    placeholder={isAr ? `عنوان الميزة (${activeLocale.toUpperCase()})` : `Benefit Title (${activeLocale.toUpperCase()})`}
                    className="rounded-xl border border-gray-300 dark:border-gray-700 px-3 py-2 text-xs bg-white dark:bg-gray-900"
                  />
                  <input
                    type="text"
                    maxLength={300}
                    value={bt.description || ""}
                    onChange={(e) => updateBenefitTrans(idx, "description", e.target.value)}
                    placeholder={isAr ? `الوصف (${activeLocale.toUpperCase()})` : `Description (${activeLocale.toUpperCase()})`}
                    className="rounded-xl border border-gray-300 dark:border-gray-700 px-3 py-2 text-xs bg-white dark:bg-gray-900"
                  />
                </div>
              </div>
            );
          })}
        </div>

        {/* Read-only Featured Testimonial Status */}
        <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-900 p-3.5 text-xs">
          <span className="font-bold">{isAr ? "الرأي المميز المرتبط حالياً:" : "Active Featured Testimonial:"} </span>
          {featuredTestimonial ? (
            <span className="text-emerald-700 dark:text-emerald-400">
              {featuredTestimonial.authorName} — &ldquo;{featuredTestimonial.quote}&rdquo;
            </span>
          ) : (
            <span className="text-amber-700 dark:text-amber-400">
              {isAr ? "لا يوجد رأي مميز حالياً (لن يظهر مربع الرأي داخل هذا القسم)." : "None set (quote card will stay hidden)."}
            </span>
          )}
        </div>

        <div className="flex justify-end pt-3 border-t border-gray-100 dark:border-gray-800">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-6 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-brand-700 disabled:opacity-50"
          >
            {saving && <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />}
            <span>{isAr ? "حفظ قسم التواصل" : "Save Contact CTA"}</span>
          </button>
        </div>
      </div>
    </form>
  );
};
