import React from "react";

export default function PublicLegalLoading() {
  return (
    <div className="bg-white dark:bg-[#0c0d0e] min-h-[70vh]">
      <div className="bg-gray-50/70 dark:bg-[#101113] border-b border-gray-200 dark:border-gray-800/80 py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-4">
          <div className="h-3.5 w-44 rounded bg-gray-200 dark:bg-gray-800 animate-pulse" />
          <div className="h-9 w-80 max-w-full rounded-xl bg-gray-200 dark:bg-gray-800 animate-pulse" />
          <div className="h-4 w-36 rounded bg-gray-200 dark:bg-gray-800 animate-pulse" />
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-8 space-y-4">
          <div className="h-5 w-48 rounded bg-gray-200 dark:bg-gray-800 animate-pulse" />
          <div className="h-4 w-full rounded bg-gray-100 dark:bg-gray-800/70 animate-pulse" />
          <div className="h-4 w-11/12 rounded bg-gray-100 dark:bg-gray-800/70 animate-pulse" />
          <div className="h-4 w-10/12 rounded bg-gray-100 dark:bg-gray-800/70 animate-pulse" />
          <div className="h-5 w-52 rounded bg-gray-200 dark:bg-gray-800 animate-pulse mt-6" />
          <div className="h-4 w-full rounded bg-gray-100 dark:bg-gray-800/70 animate-pulse" />
          <div className="h-4 w-4/5 rounded bg-gray-100 dark:bg-gray-800/70 animate-pulse" />
        </div>
        <div className="hidden lg:block lg:col-span-4">
          <div className="h-48 rounded-2xl border border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-900/40 animate-pulse" />
        </div>
      </div>
    </div>
  );
}
