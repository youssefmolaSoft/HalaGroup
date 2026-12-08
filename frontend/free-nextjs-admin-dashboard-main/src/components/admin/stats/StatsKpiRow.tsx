"use client";

import React from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/routing";
import { EntityTotalCount, EventKpiCounts, StatsKpis } from "@/types/adminStats";
import {
  formatLocaleDate,
  formatLocaleNumber,
  WidgetErrorCard,
  WidgetSkeleton,
} from "./WidgetCard";

interface StatsKpiRowProps {
  kpis: StatsKpis | null;
  selectedYear: number;
  locale: string;
  loading: boolean;
  error: string | null;
  onRetry: () => void;
}

interface EventSummaryCardProps {
  title: string;
  counts: EventKpiCounts;
  selectedYear: number;
  locale: string;
  href: string;
  t: ReturnType<typeof useTranslations<"adminStats">>;
}

const EventSummaryCard: React.FC<EventSummaryCardProps> = ({
  title,
  counts,
  selectedYear,
  locale,
  href,
  t,
}) => {
  const fmt = (n: number) => formatLocaleNumber(n, locale);

  return (
    <div className="flex flex-col justify-between rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-white/[0.03]">
      <div>
        <div className="flex items-center justify-between gap-2">
          <Link
            href={href}
            className="text-base font-bold text-gray-900 transition-colors hover:text-brand-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 rounded dark:text-white dark:hover:text-brand-400"
          >
            {title}
          </Link>
          <span className="rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-bold text-brand-700 dark:bg-brand-500/15 dark:text-brand-400">
            {t("kpis.total")}: {fmt(counts.total)}
          </span>
        </div>

        {/* Status counts */}
        <div className="mt-4 grid grid-cols-3 gap-2">
          <div className="rounded-xl border border-gray-100 bg-gray-50/80 p-2.5 dark:border-gray-800 dark:bg-gray-900/60">
            <div className="text-[11px] font-medium text-gray-500 dark:text-gray-400">
              {t("kpis.published")}
            </div>
            <div className="mt-1 text-lg font-bold text-gray-900 dark:text-white">
              {fmt(counts.published)}
            </div>
          </div>
          <div className="rounded-xl border border-gray-100 bg-gray-50/80 p-2.5 dark:border-gray-800 dark:bg-gray-900/60">
            <div className="text-[11px] font-medium text-gray-500 dark:text-gray-400">
              {t("kpis.draft")}
            </div>
            <div className="mt-1 text-lg font-bold text-gray-700 dark:text-gray-200">
              {fmt(counts.draft)}
            </div>
          </div>
          <div className="rounded-xl border border-gray-100 bg-gray-50/80 p-2.5 dark:border-gray-800 dark:bg-gray-900/60">
            <div className="text-[11px] font-medium text-gray-500 dark:text-gray-400">
              {t("kpis.archived")}
            </div>
            <div className="mt-1 text-lg font-bold text-gray-500 dark:text-gray-400">
              {fmt(counts.archived)}
            </div>
          </div>
        </div>
      </div>

      {/* Temporal status row */}
      <div className="mt-4 grid grid-cols-3 gap-2 border-t border-gray-100 pt-3.5 dark:border-gray-800">
        <div>
          <span className="block text-[11px] text-gray-500 dark:text-gray-400">
            {t("kpis.upcomingNow")}
          </span>
          <span className="mt-0.5 inline-flex items-center gap-1.5 text-sm font-bold text-brand-600 dark:text-brand-400">
            <span className="h-2 w-2 rounded-full bg-brand-500" aria-hidden="true" />
            {fmt(counts.upcoming)}
          </span>
        </div>
        <div>
          <span className="block text-[11px] text-gray-500 dark:text-gray-400">
            {t("kpis.ongoingNow")}
          </span>
          <span className="mt-0.5 inline-flex items-center gap-1.5 text-sm font-bold text-gray-900 dark:text-white">
            <span className="h-2 w-2 rounded-sm bg-gray-700 dark:bg-gray-300" aria-hidden="true" />
            {fmt(counts.ongoing)}
          </span>
        </div>
        <div>
          <span className="block text-[11px] text-gray-500 dark:text-gray-400">
            {t("kpis.completedInYear", { year: String(selectedYear) })}
          </span>
          <span className="mt-0.5 inline-flex items-center gap-1.5 text-sm font-bold text-gray-600 dark:text-gray-300">
            <span
              className="h-2 w-2 rounded-full border border-gray-400 dark:border-gray-500"
              aria-hidden="true"
            />
            {fmt(counts.completedSelectedYear)}
          </span>
        </div>
      </div>
    </div>
  );
};

export const StatsKpiRow: React.FC<StatsKpiRowProps> = ({
  kpis,
  selectedYear,
  locale,
  loading,
  error,
  onRetry,
}) => {
  const t = useTranslations("adminStats");

  if (loading && !kpis) {
    return (
      <section aria-label={t("kpis.sectionHeading")} className="space-y-4">
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <WidgetSkeleton heightClass="h-[220px]" />
          <WidgetSkeleton heightClass="h-[220px]" />
          <WidgetSkeleton heightClass="h-[220px]" />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 2xl:grid-cols-6">
          {Array.from({ length: 6 }).map((_, i) => (
            <WidgetSkeleton key={i} heightClass="h-[116px]" compact />
          ))}
        </div>
      </section>
    );
  }

  if (error || !kpis) {
    return (
      <WidgetErrorCard
        title={t("states.widgetErrorTitle")}
        description={t("states.widgetErrorDesc")}
        detail={error || undefined}
        retryLabel={t("states.retry")}
        onRetry={onRetry}
        minHeightClass="min-h-[200px]"
      />
    );
  }

  const next = kpis.nextEvent;
  const entityCards: {
    key: string;
    label: string;
    href: string;
    counts: EntityTotalCount;
    sublabel: string;
  }[] = [
    {
      key: "venues",
      label: t("kpis.venues"),
      href: "/admin/venues",
      counts: kpis.entities.venues,
      sublabel: t("kpis.usedInPublishedLabel", {
        active: formatLocaleNumber(kpis.entities.venues.active, locale),
        total: formatLocaleNumber(kpis.entities.venues.total, locale),
      }),
    },
    {
      key: "sectors",
      label: t("kpis.sectors"),
      href: "/admin/sectors",
      counts: kpis.entities.sectors,
      sublabel: t("kpis.usedInPublishedLabel", {
        active: formatLocaleNumber(kpis.entities.sectors.active, locale),
        total: formatLocaleNumber(kpis.entities.sectors.total, locale),
      }),
    },
    {
      key: "visitorServices",
      label: t("kpis.visitorServices"),
      href: "/admin/visitor-services",
      counts: kpis.entities.visitorServices,
      sublabel: t("kpis.activeLabel", {
        active: formatLocaleNumber(kpis.entities.visitorServices.active, locale),
        total: formatLocaleNumber(kpis.entities.visitorServices.total, locale),
      }),
    },
    {
      key: "servicePages",
      label: t("kpis.servicePages"),
      href: "/admin/pages/services",
      counts: kpis.entities.servicePages,
      sublabel: t("kpis.publishedLabel", {
        active: formatLocaleNumber(kpis.entities.servicePages.active, locale),
        total: formatLocaleNumber(kpis.entities.servicePages.total, locale),
      }),
    },
    {
      key: "testimonials",
      label: t("kpis.testimonials"),
      href: "/admin/site-content?tab=testimonials",
      counts: kpis.entities.testimonials,
      sublabel: t("kpis.activeLabel", {
        active: formatLocaleNumber(kpis.entities.testimonials.active, locale),
        total: formatLocaleNumber(kpis.entities.testimonials.total, locale),
      }),
    },
    {
      key: "galleryImages",
      label: t("kpis.galleryImages"),
      href: "/admin/site-content?tab=gallery",
      counts: kpis.entities.galleryImages,
      sublabel: t("kpis.activeLabel", {
        active: formatLocaleNumber(kpis.entities.galleryImages.active, locale),
        total: formatLocaleNumber(kpis.entities.galleryImages.total, locale),
      }),
    },
  ];

  const daysBadge =
    next == null
      ? ""
      : next.daysRemaining === 0
      ? t("kpis.nextEventToday")
      : next.daysRemaining === 1
      ? t("kpis.nextEventTomorrow")
      : t("kpis.nextEventDays", { days: formatLocaleNumber(next.daysRemaining, locale) });

  return (
    <section aria-labelledby="stats-kpi-heading" className="space-y-4">
      <h2 id="stats-kpi-heading" className="sr-only">
        {t("kpis.sectionHeading")}
      </h2>

      {/* Top row: Exhibitions, Conferences, Next Event */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <EventSummaryCard
          title={t("kpis.exhibitions")}
          counts={kpis.exhibitions}
          selectedYear={selectedYear}
          locale={locale}
          href="/admin/exhibitions"
          t={t}
        />

        <EventSummaryCard
          title={t("kpis.conferences")}
          counts={kpis.conferences}
          selectedYear={selectedYear}
          locale={locale}
          href="/admin/conferences"
          t={t}
        />

        {/* Next Upcoming Event Card */}
        <div className="flex flex-col justify-between rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-white/[0.03]">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-base font-bold text-gray-900 dark:text-white">
                {t("kpis.nextEventTitle")}
              </span>
              {next && (
                <span className="rounded-full bg-brand-600 px-2.5 py-0.5 text-xs font-semibold text-white">
                  {daysBadge}
                </span>
              )}
            </div>

            {next ? (
              <div className="mt-4 space-y-2">
                <p className="line-clamp-2 text-base font-bold text-gray-900 dark:text-white">
                  {next.name}
                </p>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-gray-600 dark:text-gray-300">
                  <span>{formatLocaleDate(next.startDate, locale)}</span>
                  {(next.city || next.country) && (
                    <span>
                      • {[next.city, next.country].filter(Boolean).join(" / ")}
                    </span>
                  )}
                </div>
                {next.venueName && (
                  <p className="truncate text-xs text-gray-500 dark:text-gray-400">
                    {next.venueName}
                  </p>
                )}
              </div>
            ) : (
              <div className="mt-6 rounded-xl border border-dashed border-gray-200 bg-gray-50/70 p-4 text-center text-xs text-gray-500 dark:border-gray-800 dark:bg-gray-900/40 dark:text-gray-400">
                {t("kpis.nextEventEmpty")}
              </div>
            )}
          </div>

          {next && (
            <div className="mt-4 border-t border-gray-100 pt-3 dark:border-gray-800">
              <Link
                href={next.editUrl}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-600 transition-colors hover:text-brand-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 rounded dark:text-brand-400 dark:hover:text-brand-300"
              >
                <span>{t("kpis.editEvent")}</span>
                <svg
                  className="h-3.5 w-3.5 rtl:rotate-180"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9 5l7 7-7 7"
                  />
                </svg>
              </Link>
            </div>
          )}
        </div>
      </div>

      {/* Second row: 6 Entity Totals */}
      <div>
        <h3 className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
          {t("kpis.entitiesHeading")}
        </h3>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 2xl:grid-cols-6">
          {entityCards.map((card) => {
            const pct =
              card.counts.total > 0
                ? Math.min(100, Math.round((card.counts.active / card.counts.total) * 100))
                : 0;
            return (
              <Link
                key={card.key}
                href={card.href}
                className="group rounded-2xl border border-gray-200 bg-white p-4 transition-colors hover:border-brand-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 dark:border-gray-800 dark:bg-white/[0.03] dark:hover:border-brand-800"
              >
                <div className="text-xs font-medium text-gray-500 group-hover:text-brand-600 dark:text-gray-400 dark:group-hover:text-brand-400">
                  {card.label}
                </div>
                <div className="mt-1.5 flex items-baseline gap-1.5">
                  <span className="text-xl font-bold text-gray-900 dark:text-white">
                    {formatLocaleNumber(card.counts.active, locale)}
                  </span>
                  <span className="text-xs text-gray-500 dark:text-gray-400">
                    / {formatLocaleNumber(card.counts.total, locale)}
                  </span>
                </div>
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
                  <div
                    className="h-full rounded-full bg-brand-500 transition-all"
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <div className="mt-1.5 text-[11px] leading-snug text-gray-500 dark:text-gray-400">
                  {card.sublabel}
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
};
