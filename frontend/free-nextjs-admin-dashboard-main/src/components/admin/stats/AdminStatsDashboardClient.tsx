"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { Link, usePathname, useRouter } from "@/i18n/routing";
import { useLanguage } from "@/context/LanguageContext";
import { useAuth } from "@/context/AuthContext";
import { getAdminStatsOverview } from "@/lib/api/admin/stats";
import { AdminStatsOverview, StatsTypeFilter } from "@/types/adminStats";
import { StatsKpiRow } from "./StatsKpiRow";
import { StatsChartsGrid } from "./StatsChartsGrid";
import { NeedsAttentionCard } from "./NeedsAttentionCard";
import { RecentActivityCard } from "./RecentActivityCard";
import { formatLocaleDateTime, WidgetErrorBoundary } from "./WidgetCard";

const CURRENT_YEAR = new Date().getFullYear();

function parseYearParam(raw: string | null): number {
  if (!raw) return CURRENT_YEAR;
  const parsed = Number(raw);
  if (Number.isInteger(parsed) && parsed >= 2000 && parsed <= 2100) {
    return parsed;
  }
  return CURRENT_YEAR;
}

function parseTypeParam(raw: string | null): StatsTypeFilter {
  const normalized = (raw || "").trim().toLowerCase();
  if (normalized === "exhibition" || normalized === "1") return "exhibition";
  if (normalized === "conference" || normalized === "2") return "conference";
  return "all";
}

export const AdminStatsDashboardClient: React.FC = () => {
  const t = useTranslations("adminStats");
  const { language, dir } = useLanguage();
  const { hasPermission } = useAuth();
  const isRtl = dir === "rtl" || language === "ar";

  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const selectedYear = useMemo(
    () => parseYearParam(searchParams.get("year")),
    [searchParams]
  );
  const selectedType = useMemo(
    () => parseTypeParam(searchParams.get("type")),
    [searchParams]
  );

  const [data, setData] = useState<AdminStatsOverview | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const canAudit = hasPermission("Permissions.Audit.Read");

  const fetchOverview = useCallback(
    async (isManualRefresh = false) => {
      if (isManualRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setError(null);

      try {
        const res = await getAdminStatsOverview({
          year: selectedYear,
          type: selectedType,
          lang: language,
        });
        setData(res);
      } catch (err: unknown) {
        const message =
          err instanceof Error && err.message ? err.message : t("states.widgetErrorDesc");
        setError(message);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [selectedYear, selectedType, language, t]
  );

  useEffect(() => {
    fetchOverview(false);
  }, [fetchOverview]);

  const updateUrlParams = useCallback(
    (nextYear: number, nextType: StatsTypeFilter) => {
      const next = new URLSearchParams(searchParams.toString());
      next.set("year", String(nextYear));
      if (nextType === "all") {
        next.delete("type");
      } else {
        next.set("type", nextType);
      }
      const qs = next.toString();
      router.replace(`${pathname}${qs ? `?${qs}` : ""}`, { scroll: false });
    },
    [pathname, router, searchParams]
  );

  const yearOptions = useMemo(() => {
    const years = new Set<number>([CURRENT_YEAR, selectedYear]);
    data?.meta.availableYears?.forEach((y) => years.add(y));
    return Array.from(years).sort((a, b) => b - a);
  }, [data?.meta.availableYears, selectedYear]);

  const isFreshInstallEmpty = useMemo(() => {
    if (!data || loading || error) return false;
    const k = data.kpis;
    return (
      k.exhibitions.total === 0 &&
      k.conferences.total === 0 &&
      k.entities.venues.total === 0 &&
      k.entities.sectors.total === 0 &&
      k.entities.visitorServices.total === 0 &&
      k.entities.testimonials.total === 0 &&
      k.entities.galleryImages.total === 0
    );
  }, [data, loading, error]);

  const showAuditBlock = Boolean(
    canAudit && (loading || error || (data?.meta.canViewAuditLog && data.recentActivity !== null))
  );

  const typeButtons: { value: StatsTypeFilter; label: string }[] = [
    { value: "all", label: t("controls.typeAll") },
    { value: "exhibition", label: t("controls.typeExhibitions") },
    { value: "conference", label: t("controls.typeConferences") },
  ];

  return (
    <div dir={isRtl ? "rtl" : "ltr"} className="space-y-6 pb-8">
      {/* Header & Controls */}
      <header className="flex flex-col gap-4 rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-white/[0.03]">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div>
            <h1 className="text-xl font-bold tracking-tight text-gray-900 dark:text-white sm:text-2xl">
              {t("pageTitle")}
            </h1>
            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400 sm:text-sm">
              {t("pageSubtitle")}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Year Selector */}
            <div className="flex items-center gap-2">
              <label
                htmlFor="stats-year-select"
                className="text-xs font-semibold text-gray-600 dark:text-gray-300"
              >
                {t("controls.yearLabel")}
              </label>
              <select
                id="stats-year-select"
                value={selectedYear}
                onChange={(e) => updateUrlParams(Number(e.target.value), selectedType)}
                className="h-9 rounded-lg border border-gray-200 bg-white px-3 text-xs font-semibold text-gray-800 transition-colors focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100"
              >
                {yearOptions.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            </div>

            {/* Type Filter */}
            <div
              role="group"
              aria-label={t("controls.typeLabel")}
              className="inline-flex rounded-lg border border-gray-200 bg-gray-50 p-0.5 dark:border-gray-700 dark:bg-gray-900"
            >
              {typeButtons.map((btn) => {
                const active = selectedType === btn.value;
                return (
                  <button
                    key={btn.value}
                    type="button"
                    aria-pressed={active}
                    onClick={() => updateUrlParams(selectedYear, btn.value)}
                    className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 ${
                      active
                        ? "bg-brand-600 text-white shadow-xs"
                        : "text-gray-600 hover:text-gray-900 dark:text-gray-300 dark:hover:text-white"
                    }`}
                  >
                    {btn.label}
                  </button>
                );
              })}
            </div>

            {/* Refresh Button */}
            <button
              type="button"
              onClick={() => fetchOverview(true)}
              disabled={loading || refreshing}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 text-xs font-semibold text-gray-700 transition-colors hover:bg-gray-50 disabled:opacity-60 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700"
            >
              <svg
                className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`}
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                />
              </svg>
              <span>{refreshing ? t("controls.refreshing") : t("controls.refresh")}</span>
            </button>
          </div>
        </div>

        {/* Year Semantics Hint & Last Updated */}
        <div className="flex flex-col justify-between gap-2 border-t border-gray-100 pt-3 text-xs text-gray-500 dark:border-gray-800 dark:text-gray-400 sm:flex-row sm:items-center">
          <p>{t("controls.yearHint")}</p>
          {data?.meta.generatedAtUtc && (
            <span className="shrink-0 font-medium text-gray-600 dark:text-gray-300">
              {t("controls.lastUpdated", {
                time: formatLocaleDateTime(data.meta.generatedAtUtc, language),
              })}
            </span>
          )}
        </div>
      </header>

      {/* Designed Fresh Install Empty State */}
      {isFreshInstallEmpty && (
        <section
          aria-label={t("states.freshEmptyTitle")}
          className="rounded-2xl border border-dashed border-brand-300 bg-brand-50/40 p-6 text-center dark:border-brand-900/50 dark:bg-brand-950/15"
        >
          <h2 className="text-base font-bold text-gray-900 dark:text-white">
            {t("states.freshEmptyTitle")}
          </h2>
          <p className="mx-auto mt-1 max-w-xl text-xs text-gray-600 dark:text-gray-300 sm:text-sm">
            {t("states.freshEmptyDesc")}
          </p>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/admin/exhibitions/new"
              className="inline-flex items-center rounded-lg bg-brand-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-brand-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
            >
              {t("states.createExhibition")}
            </Link>
            <Link
              href="/admin/conferences/new"
              className="inline-flex items-center rounded-lg border border-gray-300 bg-white px-4 py-2 text-xs font-semibold text-gray-800 transition-colors hover:bg-gray-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700"
            >
              {t("states.createConference")}
            </Link>
          </div>
        </section>
      )}

      {/* KPI Cards */}
      <WidgetErrorBoundary
        errorTitle={t("states.widgetErrorTitle")}
        errorDescription={t("states.widgetErrorDesc")}
        retryLabel={t("states.retry")}
        onRetry={() => fetchOverview(true)}
        resetKey={`${selectedYear}-${selectedType}-${data?.meta.generatedAtUtc ?? "init"}`}
      >
        <StatsKpiRow
          kpis={data?.kpis ?? null}
          selectedYear={selectedYear}
          locale={language}
          loading={loading}
          error={error}
          onRetry={() => fetchOverview(true)}
        />
      </WidgetErrorBoundary>

      {/* Charts Grid */}
      <StatsChartsGrid
        charts={data?.charts ?? null}
        selectedYear={selectedYear}
        selectedType={selectedType}
        generatedAtUtc={data?.meta.generatedAtUtc}
        locale={language}
        isRtl={isRtl}
        loading={loading}
        error={error}
        onRetry={() => fetchOverview(true)}
      />

      {/* Needs Attention + Recent Activity (Side-by-side on desktop, stacked on mobile) */}
      <div
        className={`grid grid-cols-1 gap-4 ${
          showAuditBlock ? "xl:grid-cols-2" : ""
        }`}
      >
        <WidgetErrorBoundary
          errorTitle={t("states.widgetErrorTitle")}
          errorDescription={t("states.widgetErrorDesc")}
          retryLabel={t("states.retry")}
          onRetry={() => fetchOverview(true)}
          resetKey={`${selectedYear}-${selectedType}-att-${data?.meta.generatedAtUtc ?? "init"}`}
        >
          <NeedsAttentionCard
            data={data?.needsAttention ?? null}
            locale={language}
            loading={loading}
            error={error}
            onRetry={() => fetchOverview(true)}
          />
        </WidgetErrorBoundary>

        {showAuditBlock && (
          <WidgetErrorBoundary
            errorTitle={t("states.widgetErrorTitle")}
            errorDescription={t("states.widgetErrorDesc")}
            retryLabel={t("states.retry")}
            onRetry={() => fetchOverview(true)}
            resetKey={`${selectedYear}-${selectedType}-act-${data?.meta.generatedAtUtc ?? "init"}`}
          >
            <RecentActivityCard
              items={data?.recentActivity ?? null}
              locale={language}
              loading={loading}
              error={error}
              onRetry={() => fetchOverview(true)}
            />
          </WidgetErrorBoundary>
        )}
      </div>
    </div>
  );
};
