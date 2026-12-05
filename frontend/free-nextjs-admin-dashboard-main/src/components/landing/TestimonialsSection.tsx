"use client";

import React from "react";
import Image from "next/image";
import { PublicHomeTestimonialsSectionDto } from "@/lib/api/homeSections";
import { resolveMediaUrl } from "@/lib/api/config";

interface TestimonialsSectionProps {
  locale: string;
  data?: PublicHomeTestimonialsSectionDto | null;
}

export const TestimonialsSection: React.FC<TestimonialsSectionProps> = ({ data }) => {
  if (!data || !data.isVisible || !data.items || data.items.length === 0) {
    return null;
  }

  return (
    <section
      id="testimonials"
      data-testid="testimonials-section"
      className="py-12 sm:py-16 border-t border-gray-200 dark:border-gray-800/80 bg-gray-50/70 dark:bg-[#101113]"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="mb-8 sm:mb-10">
          <h2 className="text-xl sm:text-2xl font-black text-gray-900 dark:text-white">
            {data.title}
          </h2>
          {data.subtitle && (
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              {data.subtitle}
            </p>
          )}
        </div>

        {/* Testimonial Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {data.items.map((item) => {
            const avatarSrc = item.avatarUrl ? resolveMediaUrl(item.avatarUrl) : "";
            const isLocalAvatar =
              avatarSrc.startsWith("http://localhost") || avatarSrc.startsWith("http://127.0.0.1");

            return (
              <article
                key={item.id}
                data-testid={`testimonial-card-${item.id}`}
                className="rounded-2xl bg-white dark:bg-[#141518] border border-gray-100 dark:border-gray-800/80 p-6 sm:p-7 shadow-xs flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-3 mb-4">
                    {/* Red Quote Mark */}
                    <div className="text-brand-600 dark:text-brand-500" aria-hidden="true">
                      <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
                        <path d="M9.983 3v7.391c0 5.704-3.731 9.57-8.983 10.609l-.995-2.151c2.432-.917 3.995-3.638 3.995-5.849h-4v-10h9.983zm14.017 0v7.391c0 5.704-3.748 9.571-9 10.609l-.996-2.151c2.433-.917 3.996-3.638 3.996-5.849h-3.983v-10h9.983z" />
                      </svg>
                    </div>

                    {typeof item.rating === "number" && item.rating > 0 && (
                      <div
                        className="flex items-center gap-0.5 text-amber-400"
                        aria-label={`${item.rating} / 5`}
                      >
                        {Array.from({ length: Math.min(5, Math.max(1, item.rating)) }).map((_, idx) => (
                          <svg key={idx} className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 20 20" aria-hidden="true">
                            <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                          </svg>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Quote Text */}
                  <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-300 leading-relaxed">
                    {item.quote}
                  </p>
                </div>

                {/* Author Divider & Meta */}
                <div className="mt-6 pt-4 border-t border-gray-100 dark:border-gray-800 flex items-center gap-3">
                  {avatarSrc ? (
                    <Image
                      src={avatarSrc}
                      alt={item.authorName}
                      width={40}
                      height={40}
                      loading="lazy"
                      unoptimized={isLocalAvatar}
                      className="w-10 h-10 rounded-full object-cover shrink-0 bg-gray-100 dark:bg-gray-800"
                    />
                  ) : (
                    <div
                      className="w-10 h-10 rounded-full bg-gray-100 dark:bg-gray-800 text-gray-400 dark:text-gray-500 flex items-center justify-center shrink-0"
                      aria-hidden="true"
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={1.75}
                          d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
                        />
                      </svg>
                    </div>
                  )}
                  <div className="min-w-0">
                    <div className="text-xs sm:text-sm font-bold text-gray-900 dark:text-white truncate">
                      {item.authorName}
                    </div>
                    {item.authorRole && (
                      <div className="text-[11px] text-gray-500 dark:text-gray-400 truncate mt-0.5">
                        {item.authorRole}
                      </div>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
};
