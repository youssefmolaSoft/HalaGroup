"use client";

import React, { useState } from "react";
import Image from "next/image";
import { Link } from "@/i18n/routing";
import arMessages from "../../../messages/ar.json";
import enMessages from "../../../messages/en.json";
import trMessages from "../../../messages/tr.json";
import { PublicServiceDetailDto } from "@/lib/api/servicePages";
import { resolveMediaUrl } from "@/lib/api/config";
import { renderSectionIcon } from "@/components/landing/HomeSectionIcons";
import { buildServiceCtaHref } from "@/lib/utils/servicePageCta";
import { resolveRegistrationLocale } from "@/lib/utils/whatsappRegistration";

const PAGE_MESSAGES = {
  ar: arMessages.servicePage,
  en: enMessages.servicePage,
  tr: trMessages.servicePage,
};

interface PublicServicePageClientProps {
  data: PublicServiceDetailDto;
  locale: string;
}

function formatDateRange(startStr: string, endStr: string, locale: string) {
  try {
    const intlLoc = locale === "ar" ? "ar-EG" : locale === "tr" ? "tr-TR" : "en-US";
    const start = new Date(startStr);
    const end = new Date(endStr);
    const fmt = new Intl.DateTimeFormat(intlLoc, { day: "numeric", month: "short", year: "numeric" });
    return `${fmt.format(start)} – ${fmt.format(end)}`;
  } catch {
    return `${startStr} – ${endStr}`;
  }
}

export const PublicServicePageClient: React.FC<PublicServicePageClientProps> = ({
  data,
  locale,
}) => {
  const activeLoc = resolveRegistrationLocale(locale);
  const msg = PAGE_MESSAGES[activeLoc];
  const dir: "rtl" | "ltr" = activeLoc === "ar" ? "rtl" : "ltr";

  const [showAllExhibitions, setShowAllExhibitions] = useState(false);

  const coverSrc = data.coverImageUrl ? resolveMediaUrl(data.coverImageUrl) : "";
  const isLocalCover =
    coverSrc.startsWith("http://localhost") || coverSrc.startsWith("http://127.0.0.1");

  const benefits = data.benefits || [];
  const exhibitions = data.exhibitions || [];
  const visibleExhibitions = showAllExhibitions ? exhibitions : exhibitions.slice(0, 6);

  const benefitsGridClass =
    benefits.length === 1
      ? "grid grid-cols-1 max-w-md mx-auto gap-5"
      : benefits.length === 2 || benefits.length === 4
      ? "grid grid-cols-1 md:grid-cols-2 gap-5"
      : "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5";

  const ctaLink = data.cta
    ? buildServiceCtaHref({
        mode: data.cta.mode,
        href: data.cta.href,
        serviceTitle: data.title,
        whatsappTemplate: msg.whatsappInquiryTemplate,
      })
    : null;

  return (
    <div dir={dir} className="bg-white dark:bg-[#0c0d0e]">
      {/* ========================================================
          1 & 2. BREADCRUMB + HERO
      ======================================================== */}
      <section className="bg-gray-50/70 dark:bg-[#101113] border-b border-gray-200 dark:border-gray-800/80 py-8 sm:py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Breadcrumb */}
          <nav aria-label="Breadcrumb" className="mb-6 text-xs text-gray-500 dark:text-gray-400 flex flex-wrap items-center gap-2">
            <Link href="/" className="hover:text-brand-600 dark:hover:text-brand-400 transition-colors">
              {msg.home}
            </Link>
            <span aria-hidden="true">/</span>
            <Link href="/#services" className="hover:text-brand-600 dark:hover:text-brand-400 transition-colors">
              {msg.services}
            </Link>
            <span aria-hidden="true">/</span>
            <span className="font-semibold text-gray-900 dark:text-white">{data.title}</span>
          </nav>

          {/* 2-Column Hero (Stacked on mobile with cover below intro) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            <div className="lg:col-span-6 space-y-5">
              {/* Static Chip */}
              <div className="inline-flex items-center gap-2 rounded-full bg-brand-50 dark:bg-brand-950/50 border border-brand-200/70 dark:border-brand-900/50 px-3.5 py-1 text-xs font-bold text-brand-700 dark:text-brand-300">
                <span className="w-1.5 h-1.5 rounded-full bg-brand-600" aria-hidden="true" />
                <span>{msg.ourServicesChip}</span>
              </div>

              <h1 className="text-3xl sm:text-4xl lg:text-[40px] font-black text-gray-900 dark:text-white leading-tight">
                {data.title}
              </h1>

              {(data.intro || data.shortDescription) && (
                <p className="text-sm sm:text-base text-gray-600 dark:text-gray-300 leading-relaxed max-w-xl">
                  {data.intro || data.shortDescription}
                </p>
              )}

              <div className="pt-1">
                <Link
                  href="/"
                  data-testid="service-back-home"
                  className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold text-brand-600 dark:text-brand-400 hover:text-brand-700 dark:hover:text-brand-300 transition-colors"
                >
                  <span aria-hidden="true">{dir === "rtl" ? "→" : "←"}</span>
                  <span>{msg.backToHome}</span>
                </Link>
              </div>
            </div>

            {/* Cover Image (4:3) or Gradient Fallback */}
            <div className="lg:col-span-6">
              <div className="relative aspect-[4/3] w-full rounded-3xl overflow-hidden border border-gray-200/80 dark:border-gray-800 bg-gradient-to-br from-gray-100 via-gray-100 to-gray-200/80 dark:from-[#16181d] dark:via-[#181a20] dark:to-[#111216] shadow-sm flex items-center justify-center">
                {coverSrc ? (
                  <Image
                    src={coverSrc}
                    alt={data.coverImageAlt || data.title}
                    width={data.coverImageWidth || 1200}
                    height={data.coverImageHeight || 900}
                    priority
                    fetchPriority="high"
                    sizes="(max-width: 1024px) 100vw, 560px"
                    unoptimized={isLocalCover}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div
                    aria-hidden="true"
                    className="flex flex-col items-center justify-center gap-3 text-gray-300 dark:text-gray-700"
                  >
                    <div className="w-16 h-16 rounded-2xl bg-white/70 dark:bg-white/5 flex items-center justify-center text-brand-500/60">
                      {renderSectionIcon(data.iconKey, "w-8 h-8")}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================
          3. BENEFITS GRID (0–6 CARDS)
      ======================================================== */}
      {benefits.length > 0 && (
        <section data-testid="service-benefits-section" className="py-12 sm:py-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className={benefitsGridClass}>
              {benefits.map((b) => (
                <div
                  key={b.id}
                  data-testid="service-benefit-card"
                  className="rounded-2xl bg-[#f8f9fb] dark:bg-[#141518] border border-gray-100 dark:border-gray-800/80 p-6 sm:p-7 flex flex-col items-start text-start"
                >
                  <div className="w-11 h-11 rounded-xl bg-brand-50 dark:bg-brand-950/50 text-brand-600 dark:text-brand-400 flex items-center justify-center mb-4 shrink-0">
                    {renderSectionIcon(b.iconKey, "w-5 h-5")}
                  </div>
                  <h2 className="text-sm sm:text-base font-extrabold text-gray-900 dark:text-white mb-2">
                    {b.title}
                  </h2>
                  {b.description && (
                    <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 leading-relaxed">
                      {b.description}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ========================================================
          4 & 5. EXHIBITIONS SECTION + EMPTY STATE
      ======================================================== */}
      <section
        data-testid="service-exhibitions-section"
        className="py-12 sm:py-16 bg-gray-50/70 dark:bg-[#101113] border-t border-gray-200 dark:border-gray-800/80"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {data.exhibitionsSectionTitle && (
            <h2 className="text-xl sm:text-2xl font-black text-gray-900 dark:text-white mb-8">
              {data.exhibitionsSectionTitle}
            </h2>
          )}

          {exhibitions.length === 0 ? (
            /* Empty State */
            <div
              data-testid="service-exhibitions-empty"
              className="rounded-2xl bg-white dark:bg-[#141518] border border-gray-200/80 dark:border-gray-800 p-10 sm:p-14 text-center flex flex-col items-center justify-center"
            >
              <div className="w-12 h-12 rounded-xl bg-brand-50 dark:bg-brand-950/50 text-brand-600 dark:text-brand-400 flex items-center justify-center mb-4">
                {renderSectionIcon("calendar", "w-6 h-6")}
              </div>
              <h3 className="text-base sm:text-lg font-extrabold text-gray-900 dark:text-white mb-2">
                {data.emptyTitle || data.title}
              </h3>
              {data.emptyText && (
                <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 max-w-md leading-relaxed">
                  {data.emptyText}
                </p>
              )}
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {visibleExhibitions.map((ex) => {
                  const exImg = ex.coverImageUrl ? resolveMediaUrl(ex.coverImageUrl) : "";
                  const isLocalEx =
                    exImg.startsWith("http://localhost") || exImg.startsWith("http://127.0.0.1");
                  const isOngoing = ex.temporalStatus === 1;

                  return (
                    <Link
                      key={ex.id}
                      href={`/exhibitions/${ex.slug}`}
                      data-testid={`service-exhibition-card-${ex.slug}`}
                      className="group rounded-2xl bg-white dark:bg-[#141518] border border-gray-200/80 dark:border-gray-800 overflow-hidden shadow-xs hover:shadow-xl hover:-translate-y-0.5 transition-all duration-300 flex flex-col"
                    >
                      <div className="relative aspect-[16/10] w-full bg-gray-100 dark:bg-gray-800 overflow-hidden">
                        {exImg ? (
                          <Image
                            src={exImg}
                            alt={ex.name}
                            fill
                            sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 33vw"
                            unoptimized={isLocalEx}
                            className="object-cover transition-transform duration-500 group-hover:scale-105"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-gray-400">
                            {renderSectionIcon("calendar", "w-8 h-8")}
                          </div>
                        )}
                        <span
                          className={`absolute top-3 start-3 rounded-full px-2.5 py-1 text-[11px] font-bold ${
                            isOngoing
                              ? "bg-emerald-600 text-white"
                              : "bg-white/95 dark:bg-gray-900/95 text-gray-800 dark:text-gray-200"
                          }`}
                        >
                          {isOngoing ? msg.ongoing : msg.upcoming}
                        </span>
                      </div>

                      <div className="p-5 flex-1 flex flex-col justify-between space-y-3">
                        <div>
                          <div className="text-[11px] font-semibold text-brand-600 dark:text-brand-400 mb-1" dir="ltr">
                            {formatDateRange(ex.startDate, ex.endDate, activeLoc)}
                          </div>
                          <h3 className="text-base font-extrabold text-gray-900 dark:text-white group-hover:text-brand-600 dark:group-hover:text-brand-400 transition-colors line-clamp-2">
                            {ex.name}
                          </h3>
                          {(ex.venueName || ex.city) && (
                            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1.5">
                              {[ex.venueName, ex.city].filter(Boolean).join(" · ")}
                            </p>
                          )}
                        </div>

                        <div className="pt-3 border-t border-gray-100 dark:border-gray-800 flex items-center justify-between text-xs font-bold text-brand-600 dark:text-brand-400">
                          <span>{msg.exhibitionDetails}</span>
                          <span aria-hidden="true">{dir === "rtl" ? "←" : "→"}</span>
                        </div>
                      </div>
                    </Link>
                  );
                })}
              </div>

              {exhibitions.length > 6 && !showAllExhibitions && (
                <div className="mt-8 text-center">
                  <button
                    type="button"
                    data-testid="service-exhibitions-show-more"
                    onClick={() => setShowAllExhibitions(true)}
                    className="inline-flex items-center justify-center rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-[#141518] hover:bg-gray-50 dark:hover:bg-gray-800 px-6 py-2.5 text-sm font-bold text-gray-800 dark:text-gray-200 transition-colors"
                  >
                    {msg.showMore} ({exhibitions.length - 6})
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </section>

      {/* ========================================================
          6. CALL-TO-ACTION BLOCK (DARK PANEL)
      ======================================================== */}
      {data.cta && (
        <section className="py-12 sm:py-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div
            data-testid="service-cta-block"
            className="relative overflow-hidden rounded-3xl bg-[#0d0e11] text-white border border-gray-800/80 p-6 sm:p-10 lg:p-12 shadow-2xl"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-24 -end-24 w-96 h-96 rounded-full bg-brand-600/20 blur-3xl"
            />
            <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
              <div className="space-y-2 max-w-2xl">
                {data.cta.title && (
                  <h2 className="text-xl sm:text-2xl font-black text-white leading-snug">
                    {data.cta.title}
                  </h2>
                )}
                {data.cta.text && (
                  <p className="text-xs sm:text-sm text-gray-300 leading-relaxed">
                    {data.cta.text}
                  </p>
                )}
              </div>

              {ctaLink && data.cta.buttonLabel && (
                <a
                  href={ctaLink.href}
                  target={ctaLink.isExternal ? "_blank" : undefined}
                  rel={ctaLink.isExternal ? "noopener noreferrer" : undefined}
                  data-testid="service-cta-button"
                  className="inline-flex items-center justify-center gap-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 px-6 py-3.5 text-sm font-bold text-white shadow-lg shadow-brand-600/25 transition-colors shrink-0 w-full lg:w-auto"
                >
                  {ctaLink.isWhatsApp && (
                    <svg className="w-4 h-4 shrink-0" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M12.031 2c-5.516 0-9.969 4.453-9.969 9.969 0 1.766.469 3.484 1.344 5l-1.406 5.156 5.281-1.375a9.927 9.927 0 004.75 1.219c5.516 0 9.969-4.453 9.969-9.969S17.547 2 12.031 2zm5.813 14.125c-.25.703-1.438 1.344-2 1.422-.516.078-1.172.109-1.891-.125-.438-.141-1-.328-1.719-.641-3.016-1.313-4.984-4.359-5.141-4.563-.156-.203-1.234-1.641-1.234-3.125s.781-2.219 1.063-2.516c.281-.297.609-.375.813-.375.203 0 .406 0 .578.016.188.016.438-.078.688.516.25.609.859 2.094.938 2.25.078.156.125.344.031.547-.094.203-.141.328-.297.5-.156.172-.313.391-.453.516-.156.141-.313.297-.141.594.172.297.766 1.266 1.656 2.047 1.141 1.016 2.094 1.328 2.391 1.484.297.156.469.125.641-.078.172-.203.75-.875.953-1.172.203-.297.406-.25.672-.156.266.094 1.703.813 1.984.953.281.141.484.219.547.344.063.125.063.719-.188 1.422z" />
                    </svg>
                  )}
                  <span>{data.cta.buttonLabel}</span>
                </a>
              )}
            </div>
          </div>
        </section>
      )}
    </div>
  );
};
