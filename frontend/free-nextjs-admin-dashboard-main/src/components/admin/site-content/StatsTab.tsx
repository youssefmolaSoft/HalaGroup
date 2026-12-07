"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  AdminStatItemDto,
  getAdminHomeStats,
  SectionLocale,
  updateAdminHomeStats,
} from "@/lib/api/homeSections";
import { revalidateHomeSectionTagAction } from "@/actions/homeSections";
import { ApiError } from "@/lib/api/config";
import { LOCALE_TABS } from "./SectionHeaderCard";

type StatItemForm = Omit<AdminStatItemDto, "value"> & { value: number | "" };

export const StatsTab: React.FC<{
  isAr: boolean;
  onDirtyChange: (dirty: boolean) => void;
}> = ({ isAr, onDirtyChange }) => {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [isVisible, setIsVisible] = useState(true);
  const [rowVersion, setRowVersion] = useState("");
  const [lastModified, setLastModified] = useState<{ at?: string | null; by?: string | null }>({});
  const [items, setItems] = useState<StatItemForm[]>([]);
  const [submitted, setSubmitted] = useState(false);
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
      const dto = await getAdminHomeStats();
      setIsVisible(dto.isVisible);
      setRowVersion(dto.rowVersion);
      setLastModified({ at: dto.lastModifiedAtUtc, by: dto.lastModifiedBy });
      setItems(dto.items);
      setSavedSnapshot(JSON.stringify({ isVisible: dto.isVisible, items: dto.items }));
      onDirtyChange(false);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : isAr
          ? "فشل تحميل قسم الأرقام والإحصائيات."
          : "Failed to load stats section."
      );
    } finally {
      setLoading(false);
    }
  }, [isAr, onDirtyChange]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!savedSnapshot) return;
    onDirtyChange(JSON.stringify({ isVisible, items }) !== savedSnapshot);
  }, [isVisible, items, savedSnapshot, onDirtyChange]);

  const addItem = () => {
    if (items.length >= 6) return;
    setItems((prev) => [
      ...prev,
      {
        value: 100,
        suffix: "+",
        sortOrder: prev.length + 1,
        isVisible: true,
        translations: [
          { locale: "ar", label: "" },
          { locale: "en", label: "" },
          { locale: "tr", label: "" },
        ],
      },
    ]);
  };

  const removeItem = (idx: number) => {
    setItems((prev) => prev.filter((_, i) => i !== idx));
  };

  const updateItemField = <K extends keyof StatItemForm>(
    idx: number,
    key: K,
    value: StatItemForm[K]
  ) => {
    setItems((prev) => prev.map((it, i) => (i === idx ? { ...it, [key]: value } : it)));
  };

  const updateItemLabel = (idx: number, label: string) => {
    setItems((prev) =>
      prev.map((it, i) => {
        if (i !== idx) return it;
        const exists = it.translations.some((t) => t.locale === activeLocale);
        const translations = exists
          ? it.translations.map((t) => (t.locale === activeLocale ? { ...t, label } : t))
          : [...it.translations, { locale: activeLocale, label }];
        return { ...it, translations };
      })
    );
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);

    const hasInvalidValue = items.some(
      (it) => it.value === "" || !Number.isFinite(Number(it.value)) || Number(it.value) <= 0
    );
    if (hasInvalidValue) {
      setError(
        isAr
          ? "الرقم المستهدف مطلوب ويجب أن يكون أكبر من صفر لجميع العناصر."
          : "Target Number is required and must be greater than 0 for all items."
      );
      return;
    }

    setSaving(true);
    setError(null);
    setConflict(false);
    try {
      const updated = await updateAdminHomeStats({
        isVisible,
        rowVersion,
        items: items.map((it, idx) => ({
          ...it,
          value: Number(it.value),
          sortOrder: idx,
        })),
      });
      await revalidateHomeSectionTagAction("home-stats");
      setIsVisible(updated.isVisible);
      setRowVersion(updated.rowVersion);
      setLastModified({ at: updated.lastModifiedAtUtc, by: updated.lastModifiedBy });
      setItems(updated.items);
      setSubmitted(false);
      setSavedSnapshot(JSON.stringify({ isVisible: updated.isVisible, items: updated.items }));
      onDirtyChange(false);
      setToast(isAr ? "تم حفظ قسم الأرقام وتحديث الموقع العام." : "Stats saved & published.");
      setTimeout(() => setToast(null), 4000);
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        setConflict(true);
        setError(
          isAr
            ? "تم تعديل القسم من مستخدم آخر. يرجى إعادة التحميل."
            : "Modified by another admin. Please reload."
        );
      } else {
        setError(err instanceof ApiError ? err.message : isAr ? "فشل الحفظ." : "Save failed.");
      }
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="p-8 text-center text-sm text-gray-500">
        {isAr ? "جاري تحميل قسم الأرقام..." : "Loading stats..."}
      </div>
    );
  }

  return (
    <form onSubmit={handleSave} className="space-y-6">
      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300 flex items-center justify-between gap-3">
          <span>{error}</span>
          {conflict && (
            <button
              type="button"
              onClick={load}
              className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-bold text-white"
            >
              {isAr ? "إعادة التحميل" : "Reload"}
            </button>
          )}
        </div>
      )}

      {toast && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm font-medium text-emerald-700 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-300">
          {toast}
        </div>
      )}

      {/* Visibility & Language Switcher Card */}
      <div className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-gray-100 dark:border-gray-800 pb-4">
          <div>
            <h3 className="text-base font-bold text-gray-900 dark:text-white">
              {isAr ? "شريط الأرقام والإحصائيات" : "Statistics Counter Strip"}
            </h3>
            {lastModified.at && (
              <p className="text-xs text-gray-400 mt-0.5">
                {isAr ? "آخر تعديل:" : "Last updated:"}{" "}
                {new Date(lastModified.at).toLocaleString()} {lastModified.by ? `• ${lastModified.by}` : ""}
              </p>
            )}
          </div>

          <label className="inline-flex items-center gap-2 cursor-pointer text-sm font-semibold text-gray-700 dark:text-gray-200">
            <input
              type="checkbox"
              checked={isVisible}
              onChange={(e) => setIsVisible(e.target.checked)}
              className="h-4 w-4 rounded text-brand-600 focus:ring-brand-500"
            />
            <span>{isAr ? "إظهار القسم في الرئيسية" : "Visible on Home"}</span>
          </label>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex gap-2">
            {LOCALE_TABS.map((loc) => (
              <button
                key={loc.key}
                type="button"
                onClick={() => setActiveLocale(loc.key)}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
                  activeLocale === loc.key
                    ? "bg-brand-600 text-white"
                    : "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300"
                }`}
              >
                {loc.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={addItem}
            disabled={items.length >= 6}
            className="rounded-xl bg-brand-50 dark:bg-brand-950/40 px-3.5 py-2 text-xs font-bold text-brand-700 dark:text-brand-300 hover:bg-brand-100 disabled:opacity-40 transition-colors"
          >
            + {isAr ? "إضافة إحصائية" : "Add Stat"}
          </button>
        </div>
      </div>

      {/* Stat Items Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {items.map((item, idx) => {
          const curLabel =
            item.translations.find((t) => t.locale === activeLocale)?.label || "";
          return (
            <div
              key={item.id || `stat-${idx}`}
              className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900 space-y-4"
            >
              <div className="flex items-center justify-between border-b border-gray-100 dark:border-gray-800 pb-3">
                <span className="text-xs font-bold text-gray-500 uppercase">
                  #{idx + 1}
                </span>
                <div className="flex items-center gap-3">
                  <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-600 dark:text-gray-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={item.isVisible}
                      onChange={(e) => updateItemField(idx, "isVisible", e.target.checked)}
                      className="rounded text-brand-600"
                    />
                    <span>{isAr ? "ظاهر" : "Visible"}</span>
                  </label>
                  {items.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeItem(idx)}
                      className="text-xs font-bold text-rose-600 hover:text-rose-700"
                    >
                      {isAr ? "حذف" : "Remove"}
                    </button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-2">
                  <label className="block text-xs font-semibold text-gray-600 dark:text-gray-300 mb-1">
                    {isAr ? "الرقم المستهدف *" : "Target Number *"}
                  </label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={item.value}
                    onChange={(e) => {
                      const raw = e.target.value;
                      if (raw === "") {
                        updateItemField(idx, "value", "");
                        return;
                      }
                      const parsed = Number(raw);
                      updateItemField(idx, "value", Number.isFinite(parsed) ? parsed : "");
                    }}
                    className={`w-full rounded-lg border bg-white dark:bg-gray-800 text-gray-900 dark:text-white px-3 py-2 text-sm font-bold ${
                      submitted && (item.value === "" || Number(item.value) <= 0)
                        ? "border-rose-500 focus:border-rose-500 focus:ring-rose-500/20"
                        : "border-gray-300 dark:border-gray-700"
                    }`}
                  />
                  {submitted && (item.value === "" || Number(item.value) <= 0) && (
                    <p className="mt-1 text-[11px] font-medium text-rose-600 dark:text-rose-400">
                      {isAr
                        ? "الرقم المستهدف مطلوب ويجب أن يكون أكبر من صفر."
                        : "Target Number is required and must be greater than 0."}
                    </p>
                  )}
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 dark:text-gray-300 mb-1">
                    {isAr ? "اللاحقة" : "Suffix"}
                  </label>
                  <input
                    type="text"
                    maxLength={20}
                    placeholder="+"
                    value={item.suffix ?? ""}
                    onChange={(e) => updateItemField(idx, "suffix", e.target.value)}
                    className="w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white px-3 py-2 text-sm text-center font-bold"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-600 dark:text-gray-300 mb-1">
                  {isAr
                    ? `الوصف (${activeLocale.toUpperCase()})`
                    : `Label (${activeLocale.toUpperCase()})`}
                </label>
                <input
                  type="text"
                  maxLength={150}
                  value={curLabel}
                  onChange={(e) => updateItemLabel(idx, e.target.value)}
                  placeholder={isAr ? "مثال: معرض دولي سنوياً" : "e.g. International Exhibitions"}
                  className="w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white px-3 py-2 text-sm"
                />
              </div>
            </div>
          );
        })}
      </div>

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={saving}
          className="rounded-xl bg-brand-600 hover:bg-brand-700 disabled:opacity-50 px-6 py-2.5 text-sm font-bold text-white shadow-sm transition-colors"
        >
          {saving ? (isAr ? "جاري الحفظ..." : "Saving...") : isAr ? "حفظ التغييرات" : "Save Changes"}
        </button>
      </div>
    </form>
  );
};
