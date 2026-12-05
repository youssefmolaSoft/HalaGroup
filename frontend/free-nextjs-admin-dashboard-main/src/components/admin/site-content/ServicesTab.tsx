"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  AdminServicePageItemDto,
  AdminSectionTranslationDto,
  getAdminHomeServices,
  updateAdminHomeServices,
} from "@/lib/api/homeSections";
import { revalidateHomeSectionTagAction } from "@/actions/homeSections";
import { ApiError } from "@/lib/api/config";
import { SectionHeaderCard } from "./SectionHeaderCard";

export const ServicesTab: React.FC<{
  isAr: boolean;
  onDirtyChange: (dirty: boolean) => void;
}> = ({ isAr, onDirtyChange }) => {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [isVisible, setIsVisible] = useState(true);
  const [rowVersion, setRowVersion] = useState("");
  const [lastModified, setLastModified] = useState<{ at?: string | null; by?: string | null }>({});
  const [translations, setTranslations] = useState<AdminSectionTranslationDto[]>([]);
  const [services, setServices] = useState<AdminServicePageItemDto[]>([]);
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const [savedSnapshot, setSavedSnapshot] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [error, setError] = useState<string | null>(null);
  const [conflict, setConflict] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    setConflict(false);
    try {
      const dto = await getAdminHomeServices();
      setIsVisible(dto.section.isVisible);
      setRowVersion(dto.section.rowVersion);
      setLastModified({ at: dto.section.lastModifiedAtUtc, by: dto.section.lastModifiedBy });
      setTranslations(dto.section.translations);
      setServices(dto.services);
      setSavedSnapshot(
        JSON.stringify({
          isVisible: dto.section.isVisible,
          translations: dto.section.translations,
          services: dto.services.map((s) => ({ id: s.id, showOnHome: s.showOnHome })),
        })
      );
      onDirtyChange(false);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : isAr ? "فشل تحميل قسم الخدمات." : "Failed to load services.");
    } finally {
      setLoading(false);
    }
  }, [isAr, onDirtyChange]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!savedSnapshot) return;
    const current = JSON.stringify({
      isVisible,
      translations,
      services: services.map((s) => ({ id: s.id, showOnHome: s.showOnHome })),
    });
    onDirtyChange(current !== savedSnapshot);
  }, [isVisible, translations, services, savedSnapshot, onDirtyChange]);

  const activeCount = services.filter((s) => s.showOnHome).length;

  const toggleService = (id: string) => {
    setServices((prev) => {
      const target = prev.find((s) => s.id === id);
      if (!target) return prev;
      if (!target.showOnHome && prev.filter((s) => s.showOnHome).length >= 4) {
        setError(
          isAr
            ? "الحد الأقصى للخدمات المعروضة في الصفحة الرئيسية هو 4 خدمات."
            : "Maximum 4 services can be shown on the home page."
        );
        return prev;
      }
      setError(null);
      return prev.map((s) => (s.id === id ? { ...s, showOnHome: !s.showOnHome } : s));
    });
  };

  const moveService = (index: number, delta: -1 | 1) => {
    const nextIdx = index + delta;
    if (nextIdx < 0 || nextIdx >= services.length) return;
    setServices((prev) => {
      const copy = [...prev];
      const [moved] = copy.splice(index, 1);
      copy.splice(nextIdx, 0, moved);
      return copy;
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setConflict(false);
    setFieldErrors({});
    try {
      const updated = await updateAdminHomeServices({
        isVisible,
        rowVersion,
        translations,
        services: services.map((s, idx) => ({
          id: s.id,
          showOnHome: s.showOnHome,
          homeSortOrder: idx,
        })),
      });
      await revalidateHomeSectionTagAction("home-services").catch(() => {});
      setRowVersion(updated.section.rowVersion);
      setLastModified({ at: updated.section.lastModifiedAtUtc, by: updated.section.lastModifiedBy });
      setServices(updated.services);
      setTranslations(updated.section.translations);
      setSavedSnapshot(
        JSON.stringify({
          isVisible: updated.section.isVisible,
          translations: updated.section.translations,
          services: updated.services.map((s) => ({ id: s.id, showOnHome: s.showOnHome })),
        })
      );
      onDirtyChange(false);
      setToast(isAr ? "تم حفظ قسم خدماتنا بنجاح." : "Services section saved successfully.");
      setTimeout(() => setToast(null), 3500);
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.status === 409 || err.status === 412) setConflict(true);
        if (err.errors) setFieldErrors(err.errors);
        setError(err.message);
      } else {
        setError(isAr ? "حدث خطأ أثناء الحفظ." : "Failed to save services section.");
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
        <div className="flex items-center justify-between rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-300">
          <span>{isAr ? "تم تعديل البيانات بواسطة مستخدم آخر. يرجى التحديث." : "Modified by another admin. Reload to continue."}</span>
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

      <SectionHeaderCard
        isAr={isAr}
        isVisible={isVisible}
        onVisibilityChange={setIsVisible}
        placementNote={
          isAr
            ? "يظهر أسفل المعارض القادمة في الصفحة الرئيسية (بحد أقصى 4 خدمات منشورة)."
            : "Appears below Upcoming Exhibitions on the home page (max 4 published services)."
        }
        translations={translations}
        onTranslationsChange={setTranslations}
        lastModifiedAt={lastModified.at}
        lastModifiedBy={lastModified.by}
        fieldErrors={fieldErrors}
      />

      {/* Published ServicePages Selector + Reorder */}
      <div className="rounded-2xl border border-gray-200 bg-white p-5 sm:p-6 shadow-xs dark:border-gray-800 dark:bg-white/[0.03] space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-gray-900 dark:text-white">
            {isAr ? "صفحات الخدمات المنشورة" : "Published Service Pages"} ({activeCount} / 4)
          </h3>
          <span className="text-xs text-gray-500 dark:text-gray-400">
            {isAr ? "اسحب أو استخدم أسهم الترتيب" : "Drag or use Up/Down buttons"}
          </span>
        </div>

        <div className="space-y-2.5">
          {services.map((svc, idx) => (
            <div
              key={svc.id}
              draggable
              onDragStart={() => setDragIdx(idx)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => {
                if (dragIdx !== null && dragIdx !== idx) {
                  setServices((prev) => {
                    const copy = [...prev];
                    const [moved] = copy.splice(dragIdx, 1);
                    copy.splice(idx, 0, moved);
                    return copy;
                  });
                }
                setDragIdx(null);
              }}
              className="flex items-center justify-between gap-3 rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-900/60 px-4 py-3"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="text-gray-400 cursor-grab select-none" aria-hidden="true">⋮⋮</span>
                <div className="min-w-0">
                  <div className="text-sm font-bold text-gray-900 dark:text-white truncate">
                    {isAr ? svc.titleAr : svc.titleEn}
                  </div>
                  <div className="text-xs text-gray-500 dark:text-gray-400 font-mono">
                    /services/{svc.slug} · {svc.iconKey}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => moveService(idx, -1)}
                  disabled={idx === 0}
                  aria-label={isAr ? "تحريك لأعلى" : "Move up"}
                  className="rounded-lg border border-gray-200 dark:border-gray-700 px-2 py-1 text-xs disabled:opacity-30 hover:bg-gray-100 dark:hover:bg-gray-800"
                >
                  ↑
                </button>
                <button
                  type="button"
                  onClick={() => moveService(idx, 1)}
                  disabled={idx === services.length - 1}
                  aria-label={isAr ? "تحريك لأسفل" : "Move down"}
                  className="rounded-lg border border-gray-200 dark:border-gray-700 px-2 py-1 text-xs disabled:opacity-30 hover:bg-gray-100 dark:hover:bg-gray-800"
                >
                  ↓
                </button>
                <label className="inline-flex items-center gap-2 cursor-pointer ms-2">
                  <input
                    type="checkbox"
                    checked={svc.showOnHome}
                    onChange={() => toggleService(svc.id)}
                    className="h-4 w-4 rounded text-brand-600 focus:ring-brand-500"
                  />
                  <span className="text-xs font-semibold text-gray-700 dark:text-gray-300">
                    {isAr ? "عرض" : "Show"}
                  </span>
                </label>
              </div>
            </div>
          ))}
        </div>

        <div className="flex justify-end pt-3 border-t border-gray-100 dark:border-gray-800">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-6 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-brand-700 disabled:opacity-50 transition-colors"
          >
            {saving && <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />}
            <span>{isAr ? "حفظ قسم الخدمات" : "Save Services Section"}</span>
          </button>
        </div>
      </div>
    </form>
  );
};
