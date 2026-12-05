"use client";

import React from "react";
import { Link } from "@/i18n/routing";

export default function ServicePageError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="min-h-[50vh] flex flex-col items-center justify-center px-4 text-center space-y-4">
      <h2 className="text-xl font-bold text-gray-900 dark:text-white">
        حدث خطأ أثناء تحميل صفحة الخدمة
      </h2>
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => reset()}
          className="rounded-xl bg-brand-600 hover:bg-brand-700 px-4 py-2 text-sm font-semibold text-white"
        >
          إعادة المحاولة
        </button>
        <Link
          href="/"
          className="rounded-xl border border-gray-300 dark:border-gray-700 px-4 py-2 text-sm font-semibold text-gray-700 dark:text-gray-200"
        >
          العودة للرئيسية
        </Link>
      </div>
    </div>
  );
}
