"use client";

import React from "react";
import { Link } from "@/i18n/routing";
import Image from "next/image";
import { Swiper, SwiperSlide } from "swiper/react";
import { FreeMode } from "swiper/modules";
import { PublicExhibitionListItem } from "@/types/entities";
import { isLocalMediaUrl, resolveMediaUrl } from "@/lib/api/config";

export function formatEventDates(startDateStr?: string, endDateStr?: string, locale: string = "ar") {
  if (!startDateStr) return "";
  try {
    const intlLocale = locale === "ar" ? "ar-EG" : locale === "tr" ? "tr-TR" : "en-US";
    const start = new Date(startDateStr);
    if (!endDateStr) {
      return new Intl.DateTimeFormat(intlLocale, { day: "numeric", month: "long", year: "numeric" }).format(start);
    }
    const end = new Date(endDateStr);
    const startYear = start.getFullYear();
    const endYear = end.getFullYear();
    const startMonth = start.getMonth();
    const endMonth = end.getMonth();
    const startDay = start.getDate();
    const endDay = end.getDate();

    if (startYear === endYear && startMonth === endMonth && startDay === endDay) {
      return new Intl.DateTimeFormat(intlLocale, { day: "numeric", month: "long", year: "numeric" }).format(start);
    }

    const monthFmt = new Intl.DateTimeFormat(intlLocale, { month: "long" });
    const sMonth = monthFmt.format(start);
    const eMonth = monthFmt.format(end);

    if (startYear === endYear && startMonth === endMonth) {
      return `${startDay} – ${endDay} ${sMonth} ${startYear}`;
    }

    if (startYear === endYear) {
      return `${startDay} ${sMonth} – ${endDay} ${eMonth} ${startYear}`;
    }

    return `${startDay} ${sMonth} ${startYear} – ${endDay} ${eMonth} ${endYear}`;
  } catch {
    return startDateStr || "";
  }
}

export function getEventDateBadge(dateStr?: string, locale: string = "ar") {
  if (!dateStr) return { day: "01", month: "---" };
  try {
    const d = new Date(dateStr);
    const day = String(d.getDate()).padStart(2, "0");
    const month = d.toLocaleDateString(locale === "ar" ? "ar-EG" : locale === "tr" ? "tr-TR" : "en-US", {
      month: "short",
    });
    return { day, month };
  } catch {
    return { day: "01", month: "---" };
  }
}

interface UpcomingEventsCarouselSectionProps {
  items: PublicExhibitionListItem[];
  basePath: "/exhibitions" | "/conferences";
  title: string;
  subtitle: string;
  allLabel: string;
  detailsLabel: string;
  currentLocale: string;
  dir: string;
  bgVariant?: "tinted" | "plain";
  testId?: string;
}

export function UpcomingEventsCarouselSection({
  items,
  basePath,
  title,
  subtitle,
  allLabel,
  detailsLabel,
  currentLocale,
  dir,
  bgVariant = "tinted",
  testId,
}: UpcomingEventsCarouselSectionProps) {
  const bgClass =
    bgVariant === "plain"
      ? "bg-white dark:bg-[#0c0d0e]"
      : "bg-gray-50/50 dark:bg-[#0f1012]";

  return (
    <section
      data-testid={testId}
      className={`py-12 sm:py-16 border-t border-gray-200 dark:border-gray-800/80 ${bgClass} overflow-hidden`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between mb-8 sm:mb-10">
          <div>
            <h2 className="text-xl sm:text-2xl font-black text-gray-900 dark:text-white">
              {title}
            </h2>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              {subtitle}
            </p>
          </div>

          <div>
            <Link
              href={basePath}
              className="text-xs font-bold text-gray-500 hover:text-brand-500 transition-colors flex items-center gap-1"
            >
              <span>{allLabel}</span>
              <span className={dir === "rtl" ? "" : "rotate-180"}>&larr;</span>
            </Link>
          </div>
        </div>

        <Swiper
          dir={dir}
          grabCursor={true}
          modules={[FreeMode]}
          freeMode={{ enabled: true, momentum: true }}
          spaceBetween={24}
          slidesPerView={1.15}
          breakpoints={{
            640: { slidesPerView: 2, spaceBetween: 20 },
            1024: { slidesPerView: 3, spaceBetween: 24 },
            1280: { slidesPerView: 3, spaceBetween: 28 },
          }}
          className="!pb-4 cursor-grab active:cursor-grabbing"
        >
          {items.map((item) => {
            const dateBadge = getEventDateBadge(item.startDate, currentLocale);
            const sectorObj = item.sectors && item.sectors.length > 0 ? item.sectors[0] : null;
            const sectorName = typeof sectorObj === "string" ? sectorObj : sectorObj?.name;

            return (
              <SwiperSlide key={item.id} className="!h-auto">
                <div className="rounded-3xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-[#141518] overflow-hidden shadow-xs hover:shadow-lg transition-all duration-300 flex flex-col justify-between h-full group">
                  <div className="relative h-44 sm:h-48 w-full overflow-hidden bg-gray-100 dark:bg-gray-800">
                    {item.coverImageUrl ? (() => {
                      const coverSrc = resolveMediaUrl(item.coverImageUrl);
                      return (
                        <Image
                          src={coverSrc}
                          alt={item.name}
                          fill
                          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                          unoptimized={isLocalMediaUrl(coverSrc)}
                          className="object-cover group-hover:scale-105 transition-transform duration-500"
                        />
                      );
                    })() : (
                      <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-brand-500/10 to-brand-500/5 text-brand-500">
                        <svg className="w-10 h-10 mb-1 opacity-50" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                        </svg>
                        <span className="text-[10px] font-bold text-gray-500 dark:text-gray-400 text-center px-2">
                          {item.name}
                        </span>
                      </div>
                    )}

                    <div className="absolute top-3 start-3 flex flex-col rounded-xl overflow-hidden shadow-md text-center min-w-[48px] z-10">
                      <span className="bg-brand-500 text-white text-[10px] font-bold py-0.5 px-2">
                        {dateBadge.month}
                      </span>
                      <span className="bg-white/95 dark:bg-gray-900/95 backdrop-blur-md text-gray-900 dark:text-white font-black text-base py-0.5 px-2 border-x border-b border-gray-200/50 dark:border-gray-700/50">
                        {dateBadge.day}
                      </span>
                    </div>
                  </div>

                  <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between">
                    <div>
                      <Link href={`${basePath}/${item.slug}`}>
                        <h3 className="text-sm sm:text-base font-black text-gray-900 dark:text-white group-hover:text-brand-500 transition-colors leading-snug line-clamp-2">
                          {item.name}
                        </h3>
                      </Link>

                      {item.shortDescription && (
                        <p className="text-xs text-gray-600 dark:text-gray-300 line-clamp-2 mt-2 leading-relaxed">
                          {item.shortDescription}
                        </p>
                      )}

                      <div className="mt-3 space-y-1 text-xs text-gray-500 dark:text-gray-400">
                        <div className="flex items-center gap-1.5">
                          <svg className="w-3.5 h-3.5 text-brand-500 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                          </svg>
                          <span className="truncate">{formatEventDates(item.startDate, item.endDate, currentLocale)}</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <svg className="w-3.5 h-3.5 text-brand-500 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                          </svg>
                          <span className="truncate">
                            {item.venueName || ""} - {item.city || item.venueCity || ""}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="mt-4 pt-3 border-t border-gray-100 dark:border-gray-800 flex items-center justify-between gap-2">
                      {sectorName ? (
                        <span className="text-[10px] font-semibold text-gray-600 dark:text-gray-300 bg-gray-100 dark:bg-gray-800 px-2.5 py-1 rounded-md truncate max-w-[130px]">
                          {sectorName}
                        </span>
                      ) : (
                        <span></span>
                      )}

                      <Link
                        href={`${basePath}/${item.slug}`}
                        className="text-xs font-bold text-gray-700 dark:text-gray-200 hover:text-brand-500 transition-colors flex items-center gap-1.5 group/btn shrink-0"
                      >
                        <span>{detailsLabel}</span>
                        <svg
                          className={`w-3.5 h-3.5 text-brand-500 transition-transform ${
                            dir === "rtl" ? "group-hover/btn:-translate-x-1" : "group-hover/btn:translate-x-1"
                          }`}
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2.5}
                            d={dir === "rtl" ? "M15 19l-7-7 7-7" : "M9 5l7 7-7 7"}
                          />
                        </svg>
                      </Link>
                    </div>
                  </div>
                </div>
              </SwiperSlide>
            );
          })}
        </Swiper>
      </div>
    </section>
  );
}
