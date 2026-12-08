"use client";

import React from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/routing";
import { RecentAuditActivity } from "@/types/adminStats";
import {
  formatLocaleDateTime,
  WidgetErrorCard,
  WidgetSkeleton,
} from "./WidgetCard";

interface RecentActivityCardProps {
  items: RecentAuditActivity[] | null;
  locale: string;
  loading: boolean;
  error: string | null;
  onRetry: () => void;
}

export const RecentActivityCard: React.FC<RecentActivityCardProps> = ({
  items,
  locale,
  loading,
  error,
  onRetry,
}) => {
  const t = useTranslations("adminStats");

  if (loading && !items) {
    return <WidgetSkeleton heightClass="h-[360px]" />;
  }

  if (error) {
    return (
      <WidgetErrorCard
        title={t("states.widgetErrorTitle")}
        description={t("states.widgetErrorDesc")}
        detail={error}
        retryLabel={t("states.retry")}
        onRetry={onRetry}
        minHeightClass="min-h-[360px]"
      />
    );
  }

  if (!items) {
    return null;
  }

  const translateEventType = (eventType: string): string => {
    const key = `activity.events.${eventType}` as Parameters<typeof t>[0];
    if (typeof t.has === "function" && !t.has(key)) return eventType;
    try {
      return t(key);
    } catch {
      return eventType;
    }
  };

  const translateCategory = (category: string): string => {
    const key = `activity.categories.${category}` as Parameters<typeof t>[0];
    if (typeof t.has === "function" && !t.has(key)) return category;
    try {
      return t(key);
    } catch {
      return category;
    }
  };

  return (
    <section
      aria-labelledby="recent-activity-heading"
      className="flex flex-col rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-white/[0.03]"
    >
      <div className="mb-4">
        <h2
          id="recent-activity-heading"
          className="text-base font-bold text-gray-900 dark:text-white"
        >
          {t("activity.sectionHeading")}
        </h2>
        <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">
          {t("activity.sectionSubtitle")}
        </p>
      </div>

      {items.length === 0 ? (
        <div className="flex flex-1 items-center justify-center rounded-xl border border-dashed border-gray-200 bg-gray-50/70 p-6 text-center text-xs text-gray-500 dark:border-gray-800 dark:bg-gray-900/40 dark:text-gray-400">
          {t("activity.empty")}
        </div>
      ) : (
        <ul className="divide-y divide-gray-100 dark:divide-gray-800">
          {items.map((entry) => (
            <li
              key={entry.id}
              className="flex flex-col justify-between gap-2 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center"
            >
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span
                    className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                      entry.category === "content"
                        ? "bg-brand-50 text-brand-700 dark:bg-brand-500/15 dark:text-brand-400"
                        : "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300"
                    }`}
                  >
                    {translateCategory(entry.category)}
                  </span>
                  <span className="text-xs font-semibold text-gray-900 dark:text-white">
                    {translateEventType(entry.eventType)}
                  </span>
                  {entry.targetLabel && (
                    <span className="truncate text-xs text-gray-600 dark:text-gray-300">
                      — {entry.targetLabel}
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-2 text-[11px] text-gray-500 dark:text-gray-400">
                  <span className="font-medium text-gray-700 dark:text-gray-300">
                    {entry.actorName || t("activity.systemActor")}
                  </span>
                  <span aria-hidden="true">•</span>
                  <time dateTime={entry.timestampUtc}>
                    {formatLocaleDateTime(entry.timestampUtc, locale)}
                  </time>
                </div>
              </div>

              <div className="shrink-0">
                {entry.recordExists && entry.targetUrl ? (
                  <Link
                    href={entry.targetUrl}
                    className="inline-flex items-center gap-1 rounded-lg border border-gray-200 bg-gray-50 px-2.5 py-1 text-[11px] font-semibold text-gray-800 transition-colors hover:border-brand-400 hover:text-brand-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 dark:hover:border-brand-700 dark:hover:text-brand-400"
                  >
                    {t("activity.openRecord")}
                  </Link>
                ) : (
                  (entry.targetType === "Exhibition" ||
                    entry.targetType === "Conference" ||
                    entry.targetType === "ServicePage") && (
                    <span className="inline-block rounded-lg bg-gray-100 px-2 py-0.5 text-[10px] font-medium text-gray-500 dark:bg-gray-800/80 dark:text-gray-400">
                      {t("activity.recordDeleted")}
                    </span>
                  )
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
};
