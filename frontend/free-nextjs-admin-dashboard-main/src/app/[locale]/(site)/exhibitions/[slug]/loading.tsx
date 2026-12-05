import React from "react";

export default function ExhibitionDetailLoading() {
  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-12 px-4 sm:px-6 lg:px-8 animate-pulse">
      <div className="max-w-5xl mx-auto">
        <div className="h-4 w-40 bg-gray-200 dark:bg-gray-800 rounded mb-6" />

        <div className="bg-white dark:bg-gray-800 rounded-3xl shadow-sm border border-gray-100 dark:border-gray-700 overflow-hidden mb-8">
          <div className="h-72 md:h-96 w-full bg-gray-200 dark:bg-gray-700" />
          <div className="p-8 space-y-4">
            <div className="flex gap-3">
              <div className="h-6 w-16 bg-gray-200 dark:bg-gray-700 rounded-full" />
              <div className="h-6 w-48 bg-gray-200 dark:bg-gray-700 rounded-full" />
            </div>
            <div className="h-9 w-2/3 bg-gray-200 dark:bg-gray-700 rounded-xl" />
            <div className="h-5 w-full bg-gray-200 dark:bg-gray-700 rounded-lg" />
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 p-4 rounded-2xl bg-gray-50 dark:bg-gray-700/40">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="h-12 bg-gray-200 dark:bg-gray-700 rounded-xl" />
              ))}
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-3xl p-8 shadow-sm border border-gray-100 dark:border-gray-700">
          <div className="h-7 w-56 bg-gray-200 dark:bg-gray-700 rounded-lg mb-6" />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="h-24 bg-gray-100 dark:bg-gray-700/50 rounded-2xl" />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
