import React from "react";

export default function AboutPageLoading() {
  return (
    <div className="bg-[#f8f9fa] dark:bg-[#0c0d0e] min-h-screen animate-pulse">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
        <div className="h-4 w-32 rounded bg-gray-200 dark:bg-gray-800" />
        <div className="h-6 w-20 rounded-full bg-gray-200 dark:bg-gray-800" />
        <div className="h-10 w-64 rounded bg-gray-200 dark:bg-gray-800" />
        <div className="h-4 w-96 max-w-full rounded bg-gray-200 dark:bg-gray-800" />
        <div className="aspect-[4/3] sm:aspect-[21/9] w-full rounded-2xl bg-gray-200 dark:bg-gray-800" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-6">
          <div className="h-40 rounded-2xl bg-gray-200 dark:bg-gray-800" />
          <div className="h-40 rounded-2xl bg-gray-200 dark:bg-gray-800" />
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 pt-4">
          <div className="h-36 rounded-2xl bg-gray-200 dark:bg-gray-800" />
          <div className="h-36 rounded-2xl bg-gray-200 dark:bg-gray-800" />
          <div className="h-36 rounded-2xl bg-gray-200 dark:bg-gray-800" />
          <div className="h-36 rounded-2xl bg-gray-200 dark:bg-gray-800" />
        </div>
      </div>
    </div>
  );
}
