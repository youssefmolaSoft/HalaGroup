"use client";

import React, { useState, useRef } from "react";
import {
  AboutLocale,
  AdminAboutImageDto,
  deleteAboutUploadedImage,
  uploadAboutImageWithProgress,
} from "@/lib/api/aboutPage";
import { resolveMediaUrl } from "@/lib/api/config";

interface UploadQueueItem {
  id: string;
  fileName: string;
  progress: number;
  status: "uploading" | "done" | "error";
  error?: string;
}

interface AboutGalleryManagerProps {
  images: AdminAboutImageDto[];
  onChange: (images: AdminAboutImageDto[]) => void;
  activeLocale: AboutLocale;
  isAr: boolean;
  maxImages?: number;
}

const ALLOWED_MIME_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_SIZE_BYTES = 5 * 1024 * 1024;

export const AboutGalleryManager: React.FC<AboutGalleryManagerProps> = ({
  images,
  onChange,
  activeLocale,
  isAr,
  maxImages = 24,
}) => {
  const [isDragging, setIsDragging] = useState(false);
  const [queue, setQueue] = useState<UploadQueueItem[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFiles = async (fileList: FileList | null) => {
    if (!filesValid(fileList)) return;
    const incoming = Array.from(fileList!);
    const remainingSlots = maxImages - images.length;

    const filesToProcess = incoming.slice(0, Math.max(0, remainingSlots));
    const overflowCount = incoming.length - filesToProcess.length;

    const initialQueue: UploadQueueItem[] = filesToProcess.map((f, idx) => ({
      id: `${Date.now()}-${idx}-${f.name}`,
      fileName: f.name,
      progress: 0,
      status: "uploading",
    }));

    if (overflowCount > 0) {
      initialQueue.push({
        id: `${Date.now()}-overflow`,
        fileName: isAr ? `${overflowCount} ملفات إضافية` : `${overflowCount} extra files`,
        progress: 0,
        status: "error",
        error: isAr
          ? `تم الوصول للحد الأقصى (${maxImages} صورة).`
          : `Maximum of ${maxImages} gallery images reached.`,
      });
    }

    setQueue(initialQueue);

    const addedImages: AdminAboutImageDto[] = [];

    for (let i = 0; i < filesToProcess.length; i++) {
      const file = filesToProcess[i];
      const qId = initialQueue[i].id;

      if (!ALLOWED_MIME_TYPES.includes(file.type)) {
        setQueue((prev) =>
          prev.map((q) =>
            q.id === qId
              ? {
                  ...q,
                  status: "error",
                  error: isAr
                    ? "صيغة غير مدعومة (المسموح: JPG, PNG, WebP)."
                    : "Unsupported type (allowed: JPG, PNG, WebP).",
                }
              : q
          )
        );
        continue;
      }

      if (file.size > MAX_SIZE_BYTES) {
        setQueue((prev) =>
          prev.map((q) =>
            q.id === qId
              ? {
                  ...q,
                  status: "error",
                  error: isAr
                    ? "حجم الصورة يتجاوز 5 ميجابايت."
                    : "File size exceeds 5 MB limit.",
                }
              : q
          )
        );
        continue;
      }

      try {
        const res = await uploadAboutImageWithProgress(file, "gallery", (pct) => {
          setQueue((prev) =>
            prev.map((q) => (q.id === qId ? { ...q, progress: pct } : q))
          );
        });

        addedImages.push({
          imageUrl: res.url,
          thumbUrl: res.thumbUrl,
          width: res.width,
          height: res.height,
          displayOrder: images.length + addedImages.length,
          translations: [
            { locale: "ar", caption: "", altText: "" },
            { locale: "en", caption: "", altText: "" },
            { locale: "tr", caption: "", altText: "" },
          ],
        });

        setQueue((prev) =>
          prev.map((q) => (q.id === qId ? { ...q, progress: 100, status: "done" } : q))
        );
      } catch (err) {
        setQueue((prev) =>
          prev.map((q) =>
            q.id === qId
              ? {
                  ...q,
                  status: "error",
                  error:
                    err instanceof Error
                      ? err.message
                      : isAr
                      ? "فشل رفع الصورة."
                      : "Upload failed.",
                }
              : q
          )
        );
      }
    }

    if (addedImages.length > 0) {
      onChange([...images, ...addedImages].map((img, i) => ({ ...img, displayOrder: i })));
    }

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const filesValid = (f: FileList | null) => Boolean(f && f.length > 0);

  const handleRemove = async (indexToRemove: number) => {
    const target = images[indexToRemove];
    const next = images
      .filter((_, idx) => idx !== indexToRemove)
      .map((img, i) => ({ ...img, displayOrder: i }));
    onChange(next);

    // If image wasn't persisted yet in DB (no id), delete immediately to prevent orphans
    if (!target.id && target.imageUrl.startsWith("/uploads/about/")) {
      try {
        await deleteAboutUploadedImage(target.imageUrl, target.thumbUrl);
      } catch {
        // Non-blocking cleanup
      }
    }
  };

  const handleMove = (index: number, direction: -1 | 1) => {
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= images.length) return;
    const copy = [...images];
    const [moved] = copy.splice(index, 1);
    copy.splice(targetIdx, 0, moved);
    onChange(copy.map((img, i) => ({ ...img, displayOrder: i })));
  };

  const updateTranslationField = (
    index: number,
    field: "altText" | "caption",
    val: string
  ) => {
    const copy = images.map((img, idx) => {
      if (idx !== index) return img;
      const hasLocale = img.translations.some((t) => t.locale === activeLocale);
      const nextTrans = hasLocale
        ? img.translations.map((t) =>
            t.locale === activeLocale ? { ...t, [field]: val } : t
          )
        : [
            ...img.translations,
            { locale: activeLocale, altText: "", caption: "", [field]: val },
          ];
      return { ...img, translations: nextTrans };
    });
    onChange(copy);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-bold text-gray-900 dark:text-white">
            {isAr ? "معرض الصور" : "Photo Gallery"} ({images.length} / {maxImages})
          </h3>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
            {isAr
              ? "النص البديل (Alt text) يساعد في إمكانية الوصول (Accessibility) وتحسين نتائج البحث (SEO)."
              : "Alt text improves accessibility for screen readers and boosts SEO."}
          </p>
        </div>

        <button
          type="button"
          disabled={images.length >= maxImages}
          onClick={() => fileInputRef.current?.click()}
          className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 hover:bg-brand-700 disabled:opacity-50 px-3.5 py-2 text-xs font-bold text-white shadow-xs transition-colors"
        >
          <span>+</span>
          <span>{isAr ? "رفع صور متعددة" : "Upload Photos"}</span>
        </button>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
        onChange={(e) => handleFiles(e.target.files)}
        className="hidden"
      />

      {/* Drag & Drop Zone */}
      <div
        role="button"
        tabIndex={0}
        onClick={() => images.length < maxImages && fileInputRef.current?.click()}
        onKeyDown={(e) => {
          if ((e.key === "Enter" || e.key === " ") && images.length < maxImages) {
            e.preventDefault();
            fileInputRef.current?.click();
          }
        }}
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          if (images.length < maxImages) {
            handleFiles(e.dataTransfer.files);
          }
        }}
        className={`rounded-xl border-2 border-dashed p-5 text-center transition-colors cursor-pointer ${
          isDragging
            ? "border-brand-500 bg-brand-50/40 dark:bg-brand-950/20"
            : "border-gray-200 dark:border-gray-700 hover:border-brand-400 hover:bg-gray-50/60 dark:hover:bg-gray-800/40"
        }`}
      >
        <p className="text-xs font-semibold text-gray-700 dark:text-gray-200">
          {isAr
            ? "اسحب وأفلت الصور هنا أو اضغط لاختيار عدة صور"
            : "Drag & drop photos here, or click to select multiple files"}
        </p>
        <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-1">
          {isAr
            ? "JPG, PNG, WebP — بحد أقصى 5 ميجابايت للصورة"
            : "JPG, PNG, WebP — max 5 MB per image"}
        </p>
      </div>

      {/* Per-file Upload Progress & Errors */}
      {queue.length > 0 && (
        <div className="space-y-2 rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-900/40 p-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-gray-700 dark:text-gray-300">
              {isAr ? "حالة الرفع" : "Upload Queue"}
            </span>
            <button
              type="button"
              onClick={() => setQueue([])}
              className="text-[11px] text-gray-500 hover:text-gray-800 dark:hover:text-white"
            >
              {isAr ? "إخفاء" : "Clear"}
            </button>
          </div>
          {queue.map((q) => (
            <div key={q.id} className="text-xs space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="truncate font-medium text-gray-800 dark:text-gray-200">
                  {q.fileName}
                </span>
                <span
                  className={
                    q.status === "error"
                      ? "text-red-600 dark:text-red-400 font-semibold"
                      : q.status === "done"
                      ? "text-emerald-600 dark:text-emerald-400 font-semibold"
                      : "text-brand-600 font-semibold"
                  }
                >
                  {q.status === "error"
                    ? q.error
                    : q.status === "done"
                    ? isAr
                      ? "تم الرفع ✓"
                      : "Done ✓"
                    : `${q.progress}%`}
                </span>
              </div>
              {q.status === "uploading" && (
                <div className="h-1.5 w-full rounded-full bg-gray-200 dark:bg-gray-700 overflow-hidden">
                  <div
                    className="h-full bg-brand-600 transition-all"
                    style={{ width: `${q.progress}%` }}
                  />
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Gallery Grid with Alt Text, Caption & Reorder */}
      {images.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {images.map((img, idx) => {
            const activeTrans = img.translations.find((t) => t.locale === activeLocale) || {
              locale: activeLocale,
              altText: "",
              caption: "",
            };

            return (
              <div
                key={`${img.imageUrl}-${idx}`}
                className="flex gap-3 rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900/60 p-3"
              >
                <div className="relative w-24 h-24 rounded-lg overflow-hidden bg-gray-100 dark:bg-gray-800 shrink-0 border border-gray-200 dark:border-gray-700">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={resolveMediaUrl(img.thumbUrl || img.imageUrl)}
                    alt={activeTrans.altText || `Gallery ${idx + 1}`}
                    className="w-full h-full object-cover"
                  />
                  <span className="absolute bottom-1 start-1 rounded bg-black/70 px-1.5 py-0.5 text-[10px] text-white">
                    {img.width}×{img.height}
                  </span>
                </div>

                <div className="flex-1 min-w-0 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-gray-700 dark:text-gray-300">
                      #{idx + 1} ({activeLocale.toUpperCase()})
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => handleMove(idx, -1)}
                        aria-label={isAr ? `نقل الصورة ${idx + 1} لأعلى` : `Move image ${idx + 1} up`}
                        className="rounded-lg border border-gray-200 dark:border-gray-700 px-2 py-1 text-xs font-bold text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 disabled:opacity-40"
                      >
                        ↑
                      </button>
                      <button
                        type="button"
                        disabled={idx === images.length - 1}
                        onClick={() => handleMove(idx, 1)}
                        aria-label={isAr ? `نقل الصورة ${idx + 1} لأسفل` : `Move image ${idx + 1} down`}
                        className="rounded-lg border border-gray-200 dark:border-gray-700 px-2 py-1 text-xs font-bold text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 disabled:opacity-40"
                      >
                        ↓
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRemove(idx)}
                        aria-label={isAr ? `حذف الصورة ${idx + 1}` : `Remove image ${idx + 1}`}
                        className="rounded-lg border border-red-200 dark:border-red-900/50 bg-red-50 dark:bg-red-950/30 px-2 py-1 text-xs font-bold text-red-600 dark:text-red-400 hover:bg-red-100"
                      >
                        ✕
                      </button>
                    </div>
                  </div>

                  <input
                    type="text"
                    value={activeTrans.altText || ""}
                    onChange={(e) => updateTranslationField(idx, "altText", e.target.value)}
                    placeholder={isAr ? "النص البديل (Alt text للوصول وSEO)" : "Alt text (accessibility & SEO)"}
                    maxLength={300}
                    className="w-full rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 px-2.5 py-1.5 text-xs text-gray-900 dark:text-white focus:border-brand-500 focus:outline-none"
                  />

                  <input
                    type="text"
                    value={activeTrans.caption || ""}
                    onChange={(e) => updateTranslationField(idx, "caption", e.target.value)}
                    placeholder={isAr ? "تعليق توضيحي اختياري (Caption)" : "Optional caption"}
                    maxLength={300}
                    className="w-full rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 px-2.5 py-1.5 text-xs text-gray-900 dark:text-white focus:border-brand-500 focus:outline-none"
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
