"use client";

import React, { useState, useRef } from "react";
import { uploadMultipleMedia, resolveMediaUrl } from "@/lib/api/admin/media";

interface GalleryUploadFieldProps {
  label: string;
  images: string[];
  onChange: (images: string[]) => void;
  folder?: string;
  isAr?: boolean;
}

export const GalleryUploadField: React.FC<GalleryUploadFieldProps> = ({
  label,
  images,
  onChange,
  folder = "exhibitions/gallery",
  isAr = true,
}) => {
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setError(null);
    setIsUploading(true);

    try {
      const fileArray = Array.from(files);
      const newUrls = await uploadMultipleMedia(fileArray, folder);
      onChange([...images, ...newUrls]);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : isAr ? "فشل رفع الصور." : "Failed to upload images."
      );
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  const handleRemove = (indexToRemove: number) => {
    onChange(images.filter((_, idx) => idx !== indexToRemove));
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
          {label} ({images.length} {isAr ? "صور" : "photos"})
        </label>
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={isUploading}
          className="text-xs bg-brand-500 hover:bg-brand-600 text-white px-3 py-1.5 rounded-lg font-semibold transition-colors flex items-center gap-1.5 shadow-xs disabled:opacity-50"
        >
          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          <span>{isAr ? "إضافة صور من الجهاز" : "Add Photos from Device"}</span>
        </button>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept="image/*"
        onChange={(e) => handleFiles(e.target.files)}
        className="hidden"
      />

      {/* Upload Progress */}
      {isUploading && (
        <div className="p-4 rounded-xl border border-brand-200 bg-brand-50/50 dark:bg-brand-950/20 flex items-center gap-3">
          <div className="w-5 h-5 border-2 border-brand-500 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-xs font-semibold text-brand-700 dark:text-brand-300">
            {isAr ? "جاري رفع الصور إلى السيرفر وتخزينها في wwwroot..." : "Uploading images to wwwroot..."}
          </p>
        </div>
      )}

      {error && <p className="text-xs text-red-600 dark:text-red-400 font-medium">{error}</p>}

      {/* Gallery Grid */}
      {images.length > 0 ? (
        <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-3">
          {images.map((url, idx) => (
            <div
              key={`${url}-${idx}`}
              className="group relative aspect-square rounded-xl overflow-hidden border border-gray-200 dark:border-gray-700 bg-gray-100 dark:bg-gray-800"
            >
              <img
                src={resolveMediaUrl(url)}
                alt={`Gallery ${idx + 1}`}
                className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
              />
              <button
                type="button"
                onClick={() => handleRemove(idx)}
                className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-red-600/90 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity shadow-sm hover:bg-red-700"
                title={isAr ? "حذف الصورة" : "Remove"}
              >
                ✕
              </button>
            </div>
          ))}
        </div>
      ) : (
        <div
          onClick={() => fileInputRef.current?.click()}
          className="border-2 border-dashed border-gray-200 dark:border-gray-700 rounded-xl p-6 text-center cursor-pointer hover:border-brand-500 hover:bg-gray-50/50 dark:hover:bg-gray-800/40 transition-colors"
        >
          <p className="text-xs font-bold text-gray-700 dark:text-gray-300">
            {isAr ? "لا توجد صور في المعرض بعد" : "No gallery photos yet"}
          </p>
          <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-1">
            {isAr
              ? "اضغط هنا لاختيار عدة صور دفعة واحدة من جهازك لحفظها في wwwroot"
              : "Click here to select multiple photos from your device to save in wwwroot"}
          </p>
        </div>
      )}
    </div>
  );
};
