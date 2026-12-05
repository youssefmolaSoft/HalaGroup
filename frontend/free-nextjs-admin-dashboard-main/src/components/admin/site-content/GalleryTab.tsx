"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  AdminGalleryImageDto,
  AdminSectionTranslationDto,
  deleteAdminGalleryImage,
  getAdminHomeGallery,
  SectionLocale,
  updateAdminHomeGallery,
  uploadAdminGalleryImages,
} from "@/lib/api/homeSections";
import { revalidateHomeSectionTagAction } from "@/actions/homeSections";
import { ApiError, resolveMediaUrl } from "@/lib/api/config";
import { LOCALE_TABS, SectionHeaderCard } from "./SectionHeaderCard";
import { ConfirmModal } from "@/components/ui/modal/ConfirmModal";

export const GalleryTab: React.FC<{
  isAr: boolean;
  onDirtyChange: (dirty: boolean) => void;
}> = ({ isAr, onDirtyChange }) => {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [isVisible, setIsVisible] = useState(true);
  const [rowVersion, setRowVersion] = useState("");
  const [lastModified, setLastModified] = useState<{ at?: string | null; by?: string | null }>({});
  const [translations, setTranslations] = useState<AdminSectionTranslationDto[]>([]);
  const [images, setImages] = useState<AdminGalleryImageDto[]>([]);
  const [activeImgLocale, setActiveImgLocale] = useState<SectionLocale>("ar");
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const [savedSnapshot, setSavedSnapshot] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [conflict, setConflict] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AdminGalleryImageDto | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    setConflict(false);
    try {
      const dto = await getAdminHomeGallery();
      setIsVisible(dto.section.isVisible);
      setRowVersion(dto.section.rowVersion);
      setLastModified({ at: dto.section.lastModifiedAtUtc, by: dto.section.lastModifiedBy });
      setTranslations(dto.section.translations);
      setImages(dto.images);
      setSavedSnapshot(
        JSON.stringify({
          isVisible: dto.section.isVisible,
          translations: dto.section.translations,
          images: dto.images,
        })
      );
      onDirtyChange(false);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : isAr ? "فشل تحميل معرض الصور." : "Failed to load gallery.");
    } finally {
      setLoading(false);
    }
  }, [isAr, onDirtyChange]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!savedSnapshot) return;
    onDirtyChange(JSON.stringify({ isVisible, translations, images }) !== savedSnapshot);
  }, [isVisible, translations, images, savedSnapshot, onDirtyChange]);

  const activeCount = images.filter((i) => i.isActive).length;

  const handleUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setUploading(true);
    setError(null);
    try {
      const uploaded = await uploadAdminGalleryImages(Array.from(files));
      setImages((prev) => [...prev, ...uploaded]);
      await revalidateHomeSectionTagAction("home-gallery").catch(() => {});
      setToast(
        isAr
          ? `تم رفع ${uploaded.length} صورة. أضف النص البديل (Alt Text) بالعربية وفعّلها ثم احفظ.`
          : `Uploaded ${uploaded.length} image(s). Add Arabic Alt Text, enable, and save.`
      );
      setTimeout(() => setToast(null), 5000);
    } catch (err) {
      setError(err instanceof Error ? err.message : isAr ? "فشل رفع الصور." : "Upload failed.");
    } finally {
      setUploading(false);
    }
  };

  const updateImageField = (
    id: string,
    updater: (img: AdminGalleryImageDto) => AdminGalleryImageDto
  ) => {
    setImages((prev) => prev.map((img) => (img.id === id ? updater(img) : img)));
  };

  const updateImageTrans = (id: string, locale: SectionLocale, field: "altText" | "caption", val: string) => {
    updateImageField(id, (img) => ({
      ...img,
      translations: LOCALE_TABS.map((tab) => {
        const existing = img.translations.find((t) => t.locale === tab.key) || {
          locale: tab.key,
          altText: "",
          caption: "",
        };
        return tab.key === locale ? { ...existing, [field]: val } : existing;
      }),
    }));
  };

  const moveImage = (idx: number, delta: -1 | 1) => {
    const nextIdx = idx + delta;
    if (nextIdx < 0 || nextIdx >= images.length) return;
    setImages((prev) => {
      const copy = [...prev];
      const [moved] = copy.splice(idx, 1);
      copy.splice(nextIdx, 0, moved);
      return copy;
    });
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteAdminGalleryImage(deleteTarget.id);
      setImages((prev) => prev.filter((i) => i.id !== deleteTarget.id));
      await revalidateHomeSectionTagAction("home-gallery").catch(() => {});
      setDeleteTarget(null);
    } catch (err) {
      setDeleteTarget(null);
      setError(err instanceof ApiError ? err.message : isAr ? "تعذر حذف الصورة." : "Delete failed.");
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setConflict(false);

    if (activeCount > 24) {
      setError(isAr ? "الحد الأقصى للصور النشطة هو 24 صورة." : "Maximum 24 active images allowed.");
      return;
    }

    const missingAlt = images.find(
      (i) => i.isActive && !(i.translations.find((t) => t.locale === "ar")?.altText || "").trim()
    );
    if (missingAlt) {
      setActiveImgLocale("ar");
      setError(
        isAr
          ? "النص البديل (Alt Text) باللغة العربية مطلوب لكل صورة مفعّلة."
          : "Arabic Alt Text is required for every active image."
      );
      return;
    }

    setSaving(true);
    try {
      const updated = await updateAdminHomeGallery({
        isVisible,
        rowVersion,
        translations,
        images: images.map((img, idx) => ({
          id: img.id,
          sortOrder: idx,
          isActive: img.isActive,
          translations: img.translations,
        })),
      });
      await revalidateHomeSectionTagAction("home-gallery").catch(() => {});
      setRowVersion(updated.section.rowVersion);
      setLastModified({ at: updated.section.lastModifiedAtUtc, by: updated.section.lastModifiedBy });
      setImages(updated.images);
      setTranslations(updated.section.translations);
      setSavedSnapshot(
        JSON.stringify({
          isVisible: updated.section.isVisible,
          translations: updated.section.translations,
          images: updated.images,
        })
      );
      onDirtyChange(false);
      setToast(isAr ? "تم حفظ معرض الصور بنجاح." : "Gallery section saved successfully.");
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
        <div className="flex items-center justify-between rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-300">
          <span>{isAr ? "تم تعديل المعرض بواسطة مستخدم آخر." : "Modified by another admin."}</span>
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
            ? "يظهر أسفل آراء العملاء. يعرض شريطاً متحركاً إذا كانت الصور ≥ 5، وشبكة ثابتة إذا كانت أقل من 5."
            : "Appears below Testimonials. Renders marquee when ≥ 5 active images, or a static grid if fewer than 5."
        }
        translations={translations}
        onTranslationsChange={setTranslations}
        lastModifiedAt={lastModified.at}
        lastModifiedBy={lastModified.by}
      />

      <div className="rounded-2xl border border-gray-200 bg-white p-5 sm:p-6 shadow-xs dark:border-gray-800 dark:bg-white/[0.03] space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-gray-900 dark:text-white">
              {isAr ? "صور المعرض" : "Gallery Images"} ({activeCount} / 24 {isAr ? "نشطة" : "active"})
            </h3>
            <p className="text-xs text-gray-500 mt-0.5">
              {isAr ? "رفع متعدد لصور JPG/PNG/WebP (يُعاد ترميزها تلقائياً مع حذف EXIF)." : "Multi-file JPG/PNG/WebP upload (auto WebP + EXIF stripped)."}
            </p>
          </div>

          <label className="inline-flex items-center gap-2 rounded-xl bg-gray-900 hover:bg-gray-800 dark:bg-white dark:text-gray-900 px-4 py-2 text-xs font-bold text-white cursor-pointer">
            <span>{uploading ? "..." : isAr ? "+ رفع صور" : "+ Upload Images"}</span>
            <input
              type="file"
              multiple
              accept="image/png,image/jpeg,image/webp"
              disabled={uploading}
              onChange={(e) => handleUpload(e.target.files)}
              className="sr-only"
            />
          </label>
        </div>

        {/* Alt/Caption Locale Switcher */}
        {images.length > 0 && (
          <div className="flex items-center gap-2 border-b pb-3 dark:border-gray-800">
            <span className="text-xs font-semibold text-gray-500">{isAr ? "لغة النصوص البديلة:" : "Alt/Caption Locale:"}</span>
            {LOCALE_TABS.map((t) => (
              <button
                key={t.key}
                type="button"
                onClick={() => setActiveImgLocale(t.key)}
                className={`rounded-lg px-3 py-1 text-xs font-bold ${
                  activeImgLocale === t.key ? "bg-brand-600 text-white" : "bg-gray-100 dark:bg-gray-800"
                }`}
              >
                {t.key.toUpperCase()}
              </button>
            ))}
          </div>
        )}

        {images.length === 0 ? (
          <p className="py-8 text-center text-xs text-gray-500">
            {isAr ? "لا توجد صور مرفوعة بعد." : "No images uploaded yet."}
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {images.map((img, idx) => {
              const trans = img.translations.find((t) => t.locale === activeImgLocale) || {
                locale: activeImgLocale,
                altText: "",
                caption: "",
              };
              return (
                <div
                  key={img.id}
                  draggable
                  onDragStart={() => setDragIdx(idx)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => {
                    if (dragIdx !== null && dragIdx !== idx) {
                      setImages((prev) => {
                        const copy = [...prev];
                        const [moved] = copy.splice(dragIdx, 1);
                        copy.splice(idx, 0, moved);
                        return copy;
                      });
                    }
                    setDragIdx(null);
                  }}
                  className="rounded-xl border border-gray-200 dark:border-gray-800 p-3 bg-gray-50/50 dark:bg-gray-900/50 space-y-2.5"
                >
                  <div className="relative h-36 w-full rounded-lg overflow-hidden bg-gray-200 dark:bg-gray-800">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={resolveMediaUrl(img.thumbUrl || img.imageUrl)}
                      alt={trans.altText || "Preview"}
                      className="w-full h-full object-cover"
                    />
                    <span className="absolute top-2 start-2 rounded bg-black/70 px-1.5 py-0.5 text-[10px] font-mono text-white">
                      {img.width}×{img.height}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <label className="inline-flex items-center gap-1.5 text-xs font-semibold">
                      <input
                        type="checkbox"
                        checked={img.isActive}
                        onChange={(e) =>
                          updateImageField(img.id, (cur) => ({ ...cur, isActive: e.target.checked }))
                        }
                        className="h-4 w-4 rounded text-brand-600"
                      />
                      <span>{isAr ? "نشطة" : "Active"}</span>
                    </label>
                    <div className="flex items-center gap-1">
                      <button type="button" onClick={() => moveImage(idx, -1)} disabled={idx === 0} className="rounded border px-2 py-0.5 text-xs disabled:opacity-30">↑</button>
                      <button type="button" onClick={() => moveImage(idx, 1)} disabled={idx === images.length - 1} className="rounded border px-2 py-0.5 text-xs disabled:opacity-30">↓</button>
                      <button type="button" onClick={() => setDeleteTarget(img)} className="rounded border border-red-200 text-red-600 px-2 py-0.5 text-xs hover:bg-red-50">
                        {isAr ? "حذف" : "Del"}
                      </button>
                    </div>
                  </div>

                  <div>
                    <input
                      type="text"
                      maxLength={200}
                      value={trans.altText}
                      onChange={(e) => updateImageTrans(img.id, activeImgLocale, "altText", e.target.value)}
                      placeholder={
                        activeImgLocale === "ar"
                          ? "النص البديل (مطلوب للتفعيل) *"
                          : `Alt text (${activeImgLocale.toUpperCase()})`
                      }
                      className="w-full rounded-lg border border-gray-300 dark:border-gray-700 px-2.5 py-1.5 text-xs bg-white dark:bg-gray-900"
                    />
                  </div>
                  <div>
                    <input
                      type="text"
                      maxLength={300}
                      value={trans.caption || ""}
                      onChange={(e) => updateImageTrans(img.id, activeImgLocale, "caption", e.target.value)}
                      placeholder={isAr ? "تعليق اختياري" : "Optional caption"}
                      className="w-full rounded-lg border border-gray-300 dark:border-gray-700 px-2.5 py-1.5 text-xs bg-white dark:bg-gray-900"
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <div className="flex justify-end pt-3 border-t border-gray-100 dark:border-gray-800">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-6 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-brand-700 disabled:opacity-50"
          >
            {saving && <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />}
            <span>{isAr ? "حفظ معرض الصور" : "Save Gallery"}</span>
          </button>
        </div>
      </div>

      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title={isAr ? "حذف الصورة" : "Delete Gallery Image"}
        message={isAr ? "هل أنت متأكد من حذف هذه الصورة نهائياً من المعرض؟" : "Delete this gallery image permanently?"}
        confirmText={isAr ? "حذف" : "Delete"}
        cancelText={isAr ? "إلغاء" : "Cancel"}
        variant="danger"
      />
    </form>
  );
};
