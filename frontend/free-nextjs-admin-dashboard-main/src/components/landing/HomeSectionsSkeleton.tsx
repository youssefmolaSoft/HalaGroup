import React from "react";

export function HomeSectionsSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading sections" className="animate-pulse">
      {/* Services Skeleton */}
      <section className="py-12 sm:py-16 border-t border-gray-200 dark:border-gray-800/80 bg-white dark:bg-[#0c0d0e]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mb-8 sm:mb-10 space-y-2">
            <div className="h-7 w-44 rounded-lg bg-gray-200 dark:bg-gray-800" />
            <div className="h-4 w-72 rounded-md bg-gray-100 dark:bg-gray-800/70" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {[0, 1, 2, 3].map((idx) => (
              <div
                key={idx}
                className="h-60 rounded-2xl bg-[#f8f9fb] dark:bg-[#141518] border border-gray-100 dark:border-gray-800/80 p-6 flex flex-col items-center justify-center gap-3"
              >
                <div className="w-12 h-12 rounded-xl bg-gray-200 dark:bg-gray-800" />
                <div className="h-4 w-28 rounded bg-gray-200 dark:bg-gray-800" />
                <div className="h-3 w-40 rounded bg-gray-100 dark:bg-gray-800/70" />
                <div className="h-3 w-20 rounded bg-gray-200 dark:bg-gray-800 mt-auto" />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials Skeleton */}
      <section className="py-12 sm:py-16 border-t border-gray-200 dark:border-gray-800/80 bg-gray-50/70 dark:bg-[#101113]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mb-8 sm:mb-10 space-y-2">
            <div className="h-7 w-40 rounded-lg bg-gray-200 dark:bg-gray-800" />
            <div className="h-4 w-64 rounded-md bg-gray-200/70 dark:bg-gray-800/70" />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[0, 1, 2].map((idx) => (
              <div
                key={idx}
                className="h-56 rounded-2xl bg-white dark:bg-[#141518] border border-gray-100 dark:border-gray-800/80 p-6 flex flex-col justify-between"
              >
                <div className="space-y-2.5">
                  <div className="w-6 h-6 rounded bg-gray-200 dark:bg-gray-800" />
                  <div className="h-3 w-full rounded bg-gray-100 dark:bg-gray-800/70" />
                  <div className="h-3 w-4/5 rounded bg-gray-100 dark:bg-gray-800/70" />
                </div>
                <div className="flex items-center gap-3 pt-4 border-t border-gray-100 dark:border-gray-800">
                  <div className="w-10 h-10 rounded-full bg-gray-200 dark:bg-gray-800" />
                  <div className="space-y-1.5">
                    <div className="h-3 w-24 rounded bg-gray-200 dark:bg-gray-800" />
                    <div className="h-2.5 w-32 rounded bg-gray-100 dark:bg-gray-800/70" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Gallery Skeleton */}
      <section className="py-12 sm:py-16 border-t border-gray-200 dark:border-gray-800/80 bg-white dark:bg-[#0c0d0e]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mb-8 sm:mb-10 space-y-2">
            <div className="h-7 w-36 rounded-lg bg-gray-200 dark:bg-gray-800" />
            <div className="h-4 w-56 rounded-md bg-gray-100 dark:bg-gray-800/70" />
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[0, 1, 2, 3].map((idx) => (
              <div key={idx} className="h-44 rounded-2xl bg-gray-100 dark:bg-gray-800" />
            ))}
          </div>
        </div>
      </section>

      {/* Contact CTA Skeleton */}
      <section className="py-12 sm:py-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="h-[380px] rounded-3xl bg-gray-900/90 dark:bg-[#0d0e11] border border-gray-800/80" />
      </section>
    </div>
  );
}
