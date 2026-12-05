"use client";

import React, { useState, useRef } from "react";
import Image from "next/image";
import { uploadMedia, resolveMediaUrl } from "@/lib/api/admin/media";

interface FileUploadFieldProps {
  label: string;
  value: string;
  onChange: (url: string) => void;
  folder?: string;
  accept?: string;
  isAr?: boolean;
  required?: boolean;
  helperText?: string;
  previewFit?: "cover" | "contain";
  customUploadFn?: (file: File) => Promise<string>;
  onRemove?: () => Promise<void> | void;
  maxSizeMb?: number;
  allowedTypes?: string[];
  allowManualInput?: boolean;
}

export const FileUploadField: React.FC<FileUploadFieldProps> = ({
  label,
  value,
  onChange,
  folder = "exhibitions",
  accept = "image/*",
  isAr = true,
  required = false,
  helperText,
  previewFit = "cover",
  customUploadFn,
  onRemove,
  maxSizeMb,
  allowedTypes,
  allowManualInput = true,
}) => {
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [showManualInput, setShowManualInput] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFile = async (file: File) => {
    setUploadError(null);

    if (allowedTypes && allowedTypes.length > 0 && !allowedTypes.includes(file.type)) {
      setUploadError(
        isAr
          ? "صيغة الملف غير مدعومة. الصيغ المسموحة: JPG, PNG, WebP."
          : "Unsupported file format. Allowed: JPG, PNG, WebP."
      );
      return;
    }

    if (maxSizeMb && file.size > maxSizeMb * 1024 * 1024) {
      setUploadError(
        isAr
          ? `حجم الملف يتجاوز الحد الأقصى (${maxSizeMb} ميجابايت).`
          : `File size exceeds the maximum limit (${maxSizeMb} MB).`
      );
      return;
    }

    setIsUploading(true);

    try {
      const url = customUploadFn
        ? await customUploadFn(file)
        : (await uploadMedia(file, folder)).url;
      onChange(url);
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : isAr ? "فشل رفع الملف." : "Failed to upload file."
      );
    } finally {
      setIsUploading(false);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleFile(file);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      handleFile(file);
    }
  };

  const handleRemove = async (e: React.MouseEvent) => {
    e.stopPropagation();
    setUploadError(null);
    if (onRemove) {
      try {
        setIsUploading(true);
        await onRemove();
      } catch (err) {
        setUploadError(
          err instanceof Error ? err.message : isAr ? "فشل حذف الملف." : "Failed to remove file."
        );
        return;
      } finally {
        setIsUploading(false);
      }
    }
    onChange("");
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const displayUrl = resolveMediaUrl(value);
  const isPdf = value.toLowerCase().endsWith(".pdf");

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between">
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
          {label} {required && <span className="text-brand-500">*</span>}
        </label>
        {allowManualInput && (
          <button
            type="button"
            onClick={() => setShowManualInput(!showManualInput)}
            className="text-xs text-brand-600 hover:text-brand-700 dark:text-brand-400 font-medium"
          >
            {showManualInput
              ? isAr ? "إخفاء الرابط المباشر" : "Hide URL"
              : isAr ? "أو أدخل رابطاً يدوياً" : "Enter URL manually"}
          </button>
        )}
      </div>

      {/* Manual URL fallback */}
      {showManualInput && (
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="https://... أو /uploads/..."
          className="w-full mb-2 px-3.5 py-2 rounded-lg border border-gray-300 dark:border-gray-700 dark:bg-gray-900 text-xs font-mono"
        />
      )}

      {/* Upload Box */}
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => !isUploading && fileInputRef.current?.click()}
        className={`relative group rounded-xl border-2 border-dashed p-4 text-center cursor-pointer transition-all ${
          isDragging
            ? "border-brand-500 bg-brand-50/50 dark:bg-brand-950/20"
            : value
            ? "border-gray-300 dark:border-gray-700 bg-gray-50/60 dark:bg-gray-900/40 hover:border-brand-400"
            : "border-gray-300 dark:border-gray-700 hover:border-brand-500 hover:bg-gray-50/50 dark:hover:bg-gray-800/50"
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept={accept}
          onChange={handleInputChange}
          className="hidden"
        />

        {isUploading ? (
          <div className="py-6 flex flex-col items-center justify-center space-y-2">
            <div className="w-8 h-8 border-3 border-brand-500 border-t-transparent rounded-full animate-spin"></div>
            <p className="text-xs font-semibold text-gray-600 dark:text-gray-400">
              {isAr ? "جاري رفع الملف وحفظه في wwwroot..." : "Uploading & saving to wwwroot..."}
            </p>
          </div>
        ) : value ? (
          <div className="flex items-center gap-4 text-start">
            {/* Preview */}
            <div className="relative w-20 h-20 rounded-lg overflow-hidden bg-gray-200 dark:bg-gray-800 shrink-0 border border-gray-200 dark:border-gray-700">
              {isPdf ? (
                <div className="w-full h-full flex flex-col items-center justify-center text-xs text-red-600 font-bold">
                  <svg className="w-8 h-8" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M4 4a2 2 0 012-2h4.586A2 2 0 0112 2.586L15.414 6A2 2 0 0116 7.414V16a2 2 0 01-2 2H6a2 2 0 01-2-2V4z" />
                  </svg>
                  <span>PDF</span>
                </div>
              ) : (
                <img
                  src={displayUrl}
                  alt={label}
                  className={`w-full h-full ${previewFit === "contain" ? "object-contain p-2" : "object-cover"}`}
                />
              )}
            </div>

            {/* Meta & Actions */}
            <div className="flex-1 min-w-0">
              <p className="text-xs font-semibold text-gray-800 dark:text-gray-200 truncate" dir="ltr">
                {value}
              </p>
              <p className="text-[11px] text-emerald-600 dark:text-emerald-400 mt-0.5">
                ✓ {isAr ? "تم الرفع بنجاح ومحفوظ على السيرفر" : "Uploaded to server"}
              </p>
              <div className="flex items-center gap-2 mt-2">
                <span className="text-xs text-brand-600 hover:text-brand-700 font-semibold underline">
                  {isAr ? "تغيير الملف من الجهاز" : "Change File"}
                </span>
                <span className="text-gray-300 dark:text-gray-600">|</span>
                <button
                  type="button"
                  onClick={handleRemove}
                  className="text-xs text-red-600 hover:text-red-700 font-semibold"
                >
                  {isAr ? "حذف" : "Remove"}
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="py-4 flex flex-col items-center justify-center">
            {/* Cloud Icon */}
            <div className="w-10 h-10 rounded-full bg-brand-50 dark:bg-brand-950/40 text-brand-600 flex items-center justify-center mb-2">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
                />
              </svg>
            </div>
            <p className="text-xs font-bold text-gray-800 dark:text-gray-200">
              {isAr ? "اضغط لاختيار صورة من جهازك" : "Click to choose from your device"}
            </p>
            <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5">
              {helperText || (isAr ? "أو اسحب الصورة وأفلتها هنا (PNG, JPG, WEBP)" : "or drag & drop here (PNG, JPG, WEBP)")}
            </p>
          </div>
        )}
      </div>

      {uploadError && (
        <p className="text-xs text-red-600 dark:text-red-400 font-medium">{uploadError}</p>
      )}
    </div>
  );
};
