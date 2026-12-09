"use client";

import React from "react";
import { Link } from "@/i18n/routing";
import { useLanguage } from "@/context/LanguageContext";

export default function PublicLegalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const { language, dir } = useLanguage();
  const isAr = language === "ar";
  const isTr = language === "tr";

  return (
    <div dir={dir} className="max-w-xl mx-auto px-4 py-20 text-center space-y-5">
      <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
        {isAr
          ? "تعذر تحميل المستند القانوني"
          : isTr
            ? "Yasal belge yüklenemedi"
            : "Unable to load legal document"}
      </h1>
      <p className="text-sm text-gray-500 dark:text-gray-400">
        {isAr
          ? "حدث خطأ غير متوقع أثناء جلب هذه الصفحة. يرجى المحاولة مرة أخرى."
          : isTr
            ? "Bu sayfa yüklenirken beklenmeyen bir hata oluştu. Lütfen tekrar deneyin."
            : "An unexpected error occurred while loading this page. Please try again."}
      </p>
      <div className="flex items-center justify-center gap-3">
        <button
          type="button"
          onClick={() => reset()}
          className="rounded-xl bg-brand-600 hover:bg-brand-700 px-5 py-2.5 text-sm font-semibold text-white"
        >
          {isAr ? "إعادة المحاولة" : isTr ? "Tekrar Dene" : "Try again"}
        </button>
        <Link
          href="/"
          className="rounded-xl border border-gray-300 dark:border-gray-700 px-5 py-2.5 text-sm font-semibold text-gray-700 dark:text-gray-200"
        >
          {isAr ? "العودة للرئيسية" : isTr ? "Ana Sayfa" : "Back Home"}
        </Link>
      </div>
    </div>
  );
}
