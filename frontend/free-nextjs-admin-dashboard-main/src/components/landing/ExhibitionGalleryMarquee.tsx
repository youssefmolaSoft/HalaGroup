"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import arMessages from "../../../messages/ar.json";
import enMessages from "../../../messages/en.json";
import trMessages from "../../../messages/tr.json";
import { PublicGalleryImageItemDto, PublicHomeGallerySectionDto } from "@/lib/api/homeSections";
import { resolveMediaUrl } from "@/lib/api/config";
import { resolveRegistrationLocale } from "@/lib/utils/whatsappRegistration";

const MARQUEE_MESSAGES = {
  ar: arMessages.galleryMarqueeSection,
  en: enMessages.galleryMarqueeSection,
  tr: trMessages.galleryMarqueeSection,
};

interface ExhibitionGalleryMarqueeProps {
  locale: string;
  data?: PublicHomeGallerySectionDto | null;
}

export const ExhibitionGalleryMarquee: React.FC<ExhibitionGalleryMarqueeProps> = ({
  locale,
  data,
}) => {
  const gMsg = MARQUEE_MESSAGES[resolveRegistrationLocale(locale)];
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    if (
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
    ) {
      setIsPaused(true);
    }
  }, []);

  if (!data || !data.isVisible || !data.items || data.items.length === 0) {
    return null;
  }

  const items = data.items;
  const isStaticGrid = items.length < 5;

  const renderGalleryCard = (
    item: PublicGalleryImageItemDto,
    key: string,
    isDuplicate: boolean,
    isMarquee: boolean
  ) => {
    const src = resolveMediaUrl(item.thumbUrl || item.imageUrl);
    const isLocal = src.startsWith("http://localhost") || src.startsWith("http://127.0.0.1");
    const safeWidth = item.width > 0 ? item.width : 800;
    const safeHeight = item.height > 0 ? item.height : 600;

    return (
      <figure
        key={key}
        aria-hidden={isDuplicate || undefined}
        style={isMarquee ? { aspectRatio: `${safeWidth} / ${safeHeight}` } : undefined}
        className={
          isMarquee
            ? "relative shrink-0 h-36 sm:h-44 min-w-[176px] sm:min-w-[208px] max-w-[320px] rounded-2xl overflow-hidden bg-gray-100 dark:bg-gray-800 border border-gray-200/70 dark:border-gray-800 group"
            : "relative rounded-2xl overflow-hidden bg-gray-100 dark:bg-gray-800 border border-gray-200/70 dark:border-gray-800 group"
        }
      >
        <Image
          src={src}
          alt={isDuplicate ? "" : item.altText}
          width={safeWidth}
          height={safeHeight}
          loading="lazy"
          sizes={
            isMarquee
              ? "(max-width: 640px) 220px, 320px"
              : "(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
          }
          unoptimized={isLocal}
          className={
            isMarquee
              ? "w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
              : "w-full h-48 sm:h-52 object-cover transition-transform duration-500 group-hover:scale-105"
          }
        />
        {!isDuplicate && item.caption && (
          <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/35 to-transparent px-3 py-2 text-[11px] font-medium text-white truncate">
            {item.caption}
          </figcaption>
        )}
      </figure>
    );
  };

  const renderTrackRow = (
    rowItems: PublicGalleryImageItemDto[],
    rowClass: string,
    rowKey: string
  ) => {
    // Ensure a single copy has enough cards to fill wide viewports seamlessly before duplicating
    let baseRow = rowItems;
    while (baseRow.length > 0 && baseRow.length < 5) {
      baseRow = [...baseRow, ...rowItems];
    }

    const repeated = [
      ...baseRow.map((it, idx) => ({ item: it, isDuplicate: idx >= rowItems.length })),
      ...baseRow.map((it) => ({ item: it, isDuplicate: true })),
    ];

    return (
      <div className="overflow-hidden">
        <div className={`flex w-max gap-4 ${rowClass}`}>
          {repeated.map((entry, idx) =>
            renderGalleryCard(entry.item, `${rowKey}-${entry.item.id}-${idx}`, entry.isDuplicate, true)
          )}
        </div>
      </div>
    );
  };

  const splitIndex = Math.ceil(items.length / 2);
  const topRow = items.slice(0, splitIndex);
  const bottomRow = items.slice(splitIndex);

  return (
    <section
      id="gallery"
      data-testid="gallery-marquee-section"
      className={`py-12 sm:py-16 border-t border-gray-200 dark:border-gray-800/80 bg-white dark:bg-[#0c0d0e] overflow-hidden ${
        !isStaticGrid && isPaused ? "marquee-paused" : ""
      }`}
    >
      {/* Header Container */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-8 sm:mb-10 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-black text-gray-900 dark:text-white">
            {data.title}
          </h2>
          {data.subtitle && (
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              {data.subtitle}
            </p>
          )}
        </div>

        {/* Pause / Play Pill Button (only in marquee mode) */}
        {!isStaticGrid && (
          <button
            type="button"
            data-testid="gallery-marquee-toggle"
            aria-pressed={isPaused}
            onClick={() => setIsPaused((prev) => !prev)}
            className="inline-flex items-center gap-2 rounded-full border border-gray-200 dark:border-gray-700 bg-white dark:bg-[#141518] hover:bg-gray-50 dark:hover:bg-gray-800 px-4 py-2 text-xs font-semibold text-gray-700 dark:text-gray-200 shadow-xs transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 cursor-pointer"
          >
            {isPaused ? (
              <svg className="w-3.5 h-3.5 text-brand-600" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M8 5v14l11-7z" />
              </svg>
            ) : (
              <svg className="w-3.5 h-3.5 text-gray-500 dark:text-gray-400" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M6 5h4v14H6zm8 0h4v14h-4z" />
              </svg>
            )}
            <span>{isPaused ? gMsg.playMotion : gMsg.pauseMotion}</span>
          </button>
        )}
      </div>

      {isStaticGrid ? (
        /* Static Grid when active images < 5 */
        <div
          data-testid="gallery-static-grid"
          className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
        >
          {items.map((item) => renderGalleryCard(item, `static-${item.id}`, false, false))}
        </div>
      ) : (
        /* Full-Width 2-Row Infinite Marquee with Subtle Edge Fades */
        <div dir="ltr" data-testid="gallery-marquee-tracks" className="relative marquee-track-group space-y-4">
          {renderTrackRow(topRow, "animate-marquee-left", "top")}
          {bottomRow.length > 0 && renderTrackRow(bottomRow, "animate-marquee-right", "bottom")}

          {/* Left & Right Subtle Edge Fades */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-0 w-10 sm:w-24 bg-gradient-to-r from-white dark:from-[#0c0d0e] to-transparent z-10"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-0 w-10 sm:w-24 bg-gradient-to-l from-white dark:from-[#0c0d0e] to-transparent z-10"
          />
        </div>
      )}
    </section>
  );
};
