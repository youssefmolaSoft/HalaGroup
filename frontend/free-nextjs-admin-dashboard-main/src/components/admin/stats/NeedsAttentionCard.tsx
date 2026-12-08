"use client";

import React, { useState } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/routing";
import { AttentionItem, NeedsAttention } from "@/types/adminStats";
import {
  formatLocaleDate,
  formatLocaleNumber,
  WidgetErrorCard,
  WidgetSkeleton,
} from "./WidgetCard";

interface NeedsAttentionCardProps {
  data: NeedsAttention | null;
  locale: string;
  loading: boolean;
  error: string | null;
  onRetry: () => void;
}

const PREVIEW_ITEMS_COUNT = 3;

export const NeedsAttentionCard: React.FC<NeedsAttentionCardProps> = ({
  data,
  locale,
  loading,
  error,
  onRetry,
}) => {
  const t = useTranslations("adminStats");
  const [expandedRules, setExpandedRules] = useState<Record<string, boolean>>({});
  const [showAllRules, setShowAllRules] = useState(false);

  if (loading && !data) {
    return <WidgetSkeleton heightClass="h-[360px]" />;
  }

  if (error || !data) {
    return (
      <WidgetErrorCard
        title={t("states.widgetErrorTitle")}
        description={t("states.widgetErrorDesc")}
        detail={error || undefined}
        retryLabel={t("states.retry")}
        onRetry={onRetry}
        minHeightClass="min-h-[360px]"
      />
    );
  }

  const toggleRule = (ruleKey: string) => {
    setExpandedRules((prev) => ({ ...prev, [ruleKey]: !prev[ruleKey] }));
  };

  const safeTranslate = (rawKey: string, fallback: string): string => {
    const typedKey = rawKey as Parameters<typeof t>[0];
    if (typeof t.has === "function" && !t.has(typedKey)) {
      return fallback;
    }
    try {
      return t(typedKey);
    } catch {
      return fallback;
    }
  };

  const renderDetailText = (item: AttentionItem): string | null => {
    if (item.detailCode) {
      return safeTranslate(`attention.details.${item.detailCode}`, item.detailCode);
    }
    return null;
  };

  const renderFieldLabel = (field: string): string =>
    safeTranslate(`attention.fields.${field}`, field);

  const renderLocaleLabel = (loc: string): string =>
    safeTranslate(`attention.locales.${loc}`, loc.toUpperCase());

  const renderEntityType = (entityType: string): string =>
    safeTranslate(`attention.entityTypes.${entityType}`, entityType);

  const renderRuleTitle = (ruleKey: string): string =>
    safeTranslate(`attention.rules.${ruleKey}`, ruleKey);

  const nonEmptyRules = data.rules.filter((r) => r.count > 0);
  const totalFlatCount = data.totalCount;

  return (
    <section
      aria-labelledby="needs-attention-heading"
      className="flex flex-col rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-white/[0.03]"
    >
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h2
              id="needs-attention-heading"
              className="text-base font-bold text-gray-900 dark:text-white"
            >
              {t("attention.sectionHeading")}
            </h2>
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                totalFlatCount > 0
                  ? "bg-brand-50 text-brand-700 dark:bg-brand-500/15 dark:text-brand-400"
                  : "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300"
              }`}
            >
              {formatLocaleNumber(totalFlatCount, locale)}
            </span>
          </div>
          <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">
            {t("attention.sectionSubtitle")}
          </p>
        </div>

        {totalFlatCount > PREVIEW_ITEMS_COUNT && (
          <button
            type="button"
            onClick={() => setShowAllRules((prev) => !prev)}
            aria-expanded={showAllRules}
            className="rounded-lg border border-gray-200 bg-gray-50 px-3 py-1.5 text-xs font-semibold text-gray-700 transition-colors hover:bg-gray-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700"
          >
            {showAllRules
              ? t("attention.collapse")
              : t("attention.showAll", { count: formatLocaleNumber(totalFlatCount, locale) })}
          </button>
        )}
      </div>

      {/* Summary counts per rule */}
      <div className="mb-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {data.rules.map((rule) => (
          <button
            key={rule.ruleKey}
            type="button"
            disabled={rule.count === 0}
            onClick={() => toggleRule(rule.ruleKey)}
            aria-expanded={showAllRules || Boolean(expandedRules[rule.ruleKey])}
            className={`rounded-xl border p-2.5 text-start transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 ${
              rule.count > 0
                ? "border-brand-200/80 bg-brand-50/40 hover:bg-brand-50 dark:border-brand-900/40 dark:bg-brand-950/20 dark:hover:bg-brand-950/35"
                : "border-gray-100 bg-gray-50/60 opacity-70 cursor-default dark:border-gray-800 dark:bg-gray-900/40"
            }`}
          >
            <div className="text-lg font-bold text-gray-900 dark:text-white">
              {formatLocaleNumber(rule.count, locale)}
            </div>
            <div className="mt-0.5 line-clamp-2 text-[11px] font-medium text-gray-600 dark:text-gray-300">
              {renderRuleTitle(rule.ruleKey)}
            </div>
          </button>
        ))}
      </div>

      {nonEmptyRules.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-gray-200 bg-gray-50/70 p-6 text-center dark:border-gray-800 dark:bg-gray-900/40">
          <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-full bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300">
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <p className="text-sm font-semibold text-gray-900 dark:text-white">
            {t("attention.allClearTitle")}
          </p>
          <p className="mt-1 max-w-sm text-xs text-gray-500 dark:text-gray-400">
            {t("attention.allClearDesc")}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {nonEmptyRules.map((rule) => {
            const isExpanded = showAllRules || Boolean(expandedRules[rule.ruleKey]);
            const visibleItems = isExpanded
              ? rule.items
              : rule.items.slice(0, PREVIEW_ITEMS_COUNT);
            const hasMore = rule.items.length > PREVIEW_ITEMS_COUNT;

            return (
              <div
                key={rule.ruleKey}
                className="rounded-xl border border-gray-100 bg-gray-50/60 p-3 dark:border-gray-800 dark:bg-gray-900/40"
              >
                <div className="mb-2 flex items-center justify-between gap-2">
                  <h3 className="text-xs font-bold text-gray-800 dark:text-gray-100">
                    {renderRuleTitle(rule.ruleKey)}
                  </h3>
                  <div className="flex items-center gap-2">
                    <span className="rounded-full bg-gray-200/80 px-2 py-0.5 text-[11px] font-bold text-gray-800 dark:bg-gray-800 dark:text-gray-200">
                      {formatLocaleNumber(rule.count, locale)}
                    </span>
                    {hasMore && !showAllRules && (
                      <button
                        type="button"
                        onClick={() => toggleRule(rule.ruleKey)}
                        aria-expanded={isExpanded}
                        className="text-[11px] font-semibold text-brand-600 hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 rounded dark:text-brand-400"
                      >
                        {isExpanded
                          ? t("attention.collapse")
                          : t("attention.showAll", { count: formatLocaleNumber(rule.items.length, locale) })}
                      </button>
                    )}
                  </div>
                </div>

                <ul className="divide-y divide-gray-200/70 dark:divide-gray-800">
                  {visibleItems.map((item) => {
                    const detailText = renderDetailText(item);
                    return (
                      <li
                        key={`${rule.ruleKey}-${item.id}`}
                        className="flex flex-col justify-between gap-2 py-2.5 first:pt-1 last:pb-1 sm:flex-row sm:items-center"
                      >
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="rounded bg-gray-200/80 px-1.5 py-0.5 text-[10px] font-semibold text-gray-700 dark:bg-gray-800 dark:text-gray-300">
                              {renderEntityType(item.entityType)}
                            </span>
                            <span className="truncate text-xs font-semibold text-gray-900 dark:text-white">
                              {item.title}
                            </span>
                            {item.daysUntilStart !== null && item.daysUntilStart !== undefined && (
                              <span className="rounded-full bg-brand-50 px-2 py-0.5 text-[10px] font-semibold text-brand-700 dark:bg-brand-500/15 dark:text-brand-400">
                                {item.daysUntilStart === 0
                                  ? t("attention.startsToday")
                                  : t("attention.daysUntil", {
                                      days: formatLocaleNumber(item.daysUntilStart, locale),
                                    })}
                              </span>
                            )}
                            {item.startDate && (
                              <span className="text-[11px] text-gray-500 dark:text-gray-400">
                                ({formatLocaleDate(item.startDate, locale)})
                              </span>
                            )}
                          </div>

                          {(item.missingFields.length > 0 || item.missingLocales.length > 0 || detailText) && (
                            <div className="flex flex-wrap items-center gap-1.5">
                              {item.missingFields.map((f) => (
                                <span
                                  key={f}
                                  className="rounded border border-gray-300 bg-white px-1.5 py-0.5 text-[10px] font-medium text-gray-700 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300"
                                >
                                  {renderFieldLabel(f)}
                                </span>
                              ))}
                              {item.missingLocales.map((loc) => {
                                const isReq = loc.toLowerCase() === "ar";
                                return (
                                  <span
                                    key={loc}
                                    className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                                      isReq
                                        ? "bg-brand-600 text-white"
                                        : "border border-gray-300 bg-white text-gray-700 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300"
                                    }`}
                                  >
                                    {renderLocaleLabel(loc)}
                                  </span>
                                );
                              })}
                              {detailText && (
                                <span className="text-[11px] text-gray-600 dark:text-gray-300">
                                  {detailText}
                                </span>
                              )}
                            </div>
                          )}
                        </div>

                        <div className="flex shrink-0 items-center gap-2">
                          <Link
                            href={item.editUrl}
                            className="inline-flex items-center gap-1 rounded-lg border border-gray-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-gray-800 transition-colors hover:border-brand-400 hover:text-brand-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 dark:hover:border-brand-700 dark:hover:text-brand-400"
                          >
                            {t("attention.editAction")}
                          </Link>
                          {item.secondaryEditUrl && (
                            <Link
                              href={item.secondaryEditUrl}
                              className="inline-flex items-center gap-1 rounded-lg border border-gray-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-gray-600 transition-colors hover:border-gray-400 hover:text-gray-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300 dark:hover:text-white"
                            >
                              {t("attention.settingsAction")}
                            </Link>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};
