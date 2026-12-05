import React from "react";

export default function ServicePageLoading() {
  return (
    <div aria-busy="true" className="animate-pulse bg-white dark:bg-[#0c0d0e]">
      <section className="bg-gray-50/70 dark:bg-[#101113] border-b border-gray-200 dark:border-gray-800 py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          <div className="h-4 w-48 rounded bg-gray-200 dark:bg-gray-800" />
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-6 space-y-4">
              <div className="h-6 w-24 rounded-full bg-gray-200 dark:bg-gray-800" />
              <div className="h-10 w-64 rounded-lg bg-gray-200 dark:bg-gray-800" />
              <div className="h-16 w-full max-w-lg rounded-lg bg-gray-100 dark:bg-gray-800/70" />
            </div>
            <div className="lg:col-span-6">
              <div className="aspect-[4/3] w-full rounded-3xl bg-gray-200 dark:bg-gray-800" />
            </div>
          </div>
        </div>
      </section>
      <section className="py-12 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-40 rounded-2xl bg-gray-100 dark:bg-gray-800" />
          ))}
        </div>
      </section>
    </div>
  );
}
