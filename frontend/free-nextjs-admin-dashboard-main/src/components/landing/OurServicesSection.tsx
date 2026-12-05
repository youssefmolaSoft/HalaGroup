"use client";

import React from "react";
import { Link } from "@/i18n/routing";
import { PublicHomeServicesSectionDto } from "@/lib/api/homeSections";
import { getServicesSectionMessages } from "@/lib/utils/whatsappRegistration";
import { renderSectionIcon } from "./HomeSectionIcons";

interface OurServicesSectionProps {
  locale: string;
  dir: "rtl" | "ltr";
  data?: PublicHomeServicesSectionDto | null;
}

export const OurServicesSection: React.FC<OurServicesSectionProps> = ({
  locale,
  dir,
  data,
}) => {
  if (!data || !data.isVisible || !data.items || data.items.length === 0) {
    return null;
  }

  const sMsg = getServicesSectionMessages(locale);

  return (
    <section
      id="services"
      data-testid="our-services-section"
      className="scroll-mt-24 py-12 sm:py-16 border-t border-gray-200 dark:border-gray-800/80 bg-white dark:bg-[#0c0d0e]"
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

        {/* Service Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {data.items.map((item) => (
            <div
              key={item.id}
              data-testid={`service-card-${item.slug}`}
              className="rounded-2xl bg-[#f8f9fb] dark:bg-[#141518] border border-gray-100 dark:border-gray-800/80 px-6 py-7 text-center flex flex-col items-center transition-all duration-300 hover:bg-white dark:hover:bg-[#191b20] hover:shadow-xl hover:shadow-gray-200/60 dark:hover:shadow-black/40 hover:-translate-y-0.5 hover:border-brand-200/70 dark:hover:border-brand-900/50 group"
            >
              {/* Rounded Light-Red Icon Badge */}
              <div className="w-12 h-12 rounded-xl bg-brand-50 dark:bg-brand-950/50 text-brand-600 dark:text-brand-400 flex items-center justify-center mb-4 transition-transform duration-300 group-hover:scale-105 shrink-0">
                {renderSectionIcon(item.iconKey, "w-5 h-5")}
              </div>

              {/* Title */}
              <h3 className="text-sm sm:text-base font-extrabold text-gray-900 dark:text-white mb-2">
                {item.title}
              </h3>

              {/* Short Description */}
              {item.shortDescription && (
                <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed mb-5 flex-1">
                  {item.shortDescription}
                </p>
              )}

              {/* Action Link to Service Page */}
              <Link
                href={item.href || `/services/${item.slug}`}
                data-testid={`service-link-${item.slug}`}
                className="inline-flex items-center justify-center gap-1.5 text-xs font-bold text-brand-600 dark:text-brand-400 hover:text-brand-700 dark:hover:text-brand-300 transition-colors mt-auto pt-1 min-h-[36px]"
              >
                <span>{sMsg.learnMore}</span>
                <span aria-hidden="true">{dir === "rtl" ? "←" : "→"}</span>
              </Link>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
