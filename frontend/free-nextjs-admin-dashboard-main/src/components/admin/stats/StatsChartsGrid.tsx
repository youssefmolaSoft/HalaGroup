"use client";

import React, { useMemo, useState } from "react";
import dynamic from "next/dynamic";
import type { ApexOptions } from "apexcharts";
import { useTranslations } from "next-intl";
import { useTheme } from "@/context/ThemeContext";
import {
  BreakdownItem,
  LocationBreakdownItem,
  MonthlyEventsPoint,
  StatsCharts,
  StatsTypeFilter,
  StatusDistribution,
} from "@/types/adminStats";
import {
  formatLocaleNumber,
  WidgetErrorBoundary,
  WidgetErrorCard,
  WidgetSkeleton,
} from "./WidgetCard";

const ReactApexChart = dynamic(() => import("react-apexcharts"), {
  ssr: false,
});

interface StatsChartsGridProps {
  charts: StatsCharts | null;
  selectedYear: number;
  selectedType: StatsTypeFilter;
  generatedAtUtc?: string;
  locale: string;
  isRtl: boolean;
  loading: boolean;
  error: string | null;
  onRetry: () => void;
}

interface ChartCardShellProps {
  title: string;
  subtitle: string;
  isEmpty: boolean;
  emptyText: string;
  showTable: boolean;
  onToggleTable: () => void;
  tableLabel: string;
  chartLabel: string;
  chartContent: React.ReactNode;
  tableContent: React.ReactNode;
  testId: string;
}

const ChartCardShell: React.FC<ChartCardShellProps> = ({
  title,
  subtitle,
  isEmpty,
  emptyText,
  showTable,
  onToggleTable,
  tableLabel,
  chartLabel,
  chartContent,
  tableContent,
  testId,
}) => {
  return (
    <article
      data-testid={testId}
      className="flex flex-col justify-between rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-white/[0.03]"
    >
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-gray-900 dark:text-white">{title}</h3>
          <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">{subtitle}</p>
        </div>

        {!isEmpty && (
          <button
            type="button"
            onClick={onToggleTable}
            aria-pressed={showTable}
            className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-gray-50 px-3 py-1.5 text-xs font-semibold text-gray-700 transition-colors hover:bg-gray-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700"
          >
            {showTable ? chartLabel : tableLabel}
          </button>
        )}
      </div>

      {isEmpty ? (
        <div className="flex min-h-[260px] items-center justify-center rounded-xl border border-dashed border-gray-200 bg-gray-50/70 p-6 text-center text-xs text-gray-500 dark:border-gray-800 dark:bg-gray-900/40 dark:text-gray-400">
          {emptyText}
        </div>
      ) : showTable ? (
        <div className="min-h-[260px] overflow-x-auto">{tableContent}</div>
      ) : (
        <div className="min-h-[260px]" aria-label={title}>
          {chartContent}
        </div>
      )}
    </article>
  );
};

function getMonthNames(locale: string): string[] {
  const intlLoc = locale === "ar" ? "ar-EG" : locale === "tr" ? "tr-TR" : "en-US";
  const fmt = new Intl.DateTimeFormat(intlLoc, { month: "short" });
  return Array.from({ length: 12 }, (_, idx) => fmt.format(new Date(2026, idx, 15)));
}

const MonthlyEventsCard: React.FC<{
  data: MonthlyEventsPoint[] | null | undefined;
  selectedYear: number;
  selectedType: StatsTypeFilter;
  locale: string;
  isRtl: boolean;
  isDark: boolean;
  onRetry: () => void;
}> = ({ data, selectedYear, selectedType, locale, isRtl, isDark, onRetry }) => {
  const t = useTranslations("adminStats");
  const [showTable, setShowTable] = useState(false);

  const safeData = Array.isArray(data) ? data : [];
  const monthNames = useMemo(() => getMonthNames(locale), [locale]);

  if (!Array.isArray(data)) {
    return (
      <div data-testid="chart-monthly">
        <WidgetErrorCard
          title={t("states.widgetErrorTitle")}
          description={t("states.widgetErrorDesc")}
          retryLabel={t("states.retry")}
          onRetry={onRetry}
          minHeightClass="min-h-[340px]"
        />
      </div>
    );
  }

  const isEmpty = safeData.every((m) => m.totalCount === 0);
  const showExhibitions = selectedType !== "conference";
  const showConferences = selectedType !== "exhibition";

  const axisColor = isDark ? "#A0A0A3" : "#525255";
  const gridColor = isDark ? "#27272A" : "#E4E4E5";
  const secondaryGray = isDark ? "#A0A0A3" : "#525255";
  const fontFamily = locale === "ar" ? "Cairo, sans-serif" : "Outfit, sans-serif";

  const series: { name: string; data: number[] }[] = [];
  const colors: string[] = [];
  const fillTypes: string[] = [];

  if (showExhibitions) {
    series.push({
      name: t("charts.exhibitionsSeries"),
      data: data.map((d) => d.exhibitionsCount),
    });
    colors.push("#ED1B24");
    fillTypes.push("solid");
  }
  if (showConferences) {
    series.push({
      name: t("charts.conferencesSeries"),
      data: data.map((d) => d.conferencesCount),
    });
    colors.push(secondaryGray);
    fillTypes.push("pattern");
  }

  const options: ApexOptions = {
    colors,
    chart: {
      type: "bar",
      height: 260,
      fontFamily,
      toolbar: { show: false },
      foreColor: axisColor,
    },
    plotOptions: {
      bar: {
        horizontal: false,
        columnWidth: "52%",
        borderRadius: 4,
        borderRadiusApplication: "end",
      },
    },
    fill: {
      type: fillTypes,
      opacity: 1,
      pattern: {
        style: "slantedLines",
        width: 6,
        height: 6,
        strokeWidth: 2,
      },
    },
    stroke: {
      show: true,
      width: 1,
      colors: [isDark ? "#18181B" : "#FFFFFF"],
    },
    dataLabels: { enabled: false },
    xaxis: {
      categories: monthNames,
      axisBorder: { show: false },
      axisTicks: { show: false },
      labels: {
        style: { colors: axisColor, fontSize: "11px" },
      },
    },
    yaxis: {
      opposite: isRtl,
      min: 0,
      forceNiceScale: true,
      labels: {
        style: { colors: [axisColor], fontSize: "11px" },
        formatter: (val) => formatLocaleNumber(Math.round(val), locale),
      },
    },
    grid: {
      borderColor: gridColor,
      strokeDashArray: 4,
    },
    legend: {
      show: true,
      position: "top",
      horizontalAlign: isRtl ? "right" : "left",
      labels: { colors: axisColor },
    },
    tooltip: {
      theme: isDark ? "dark" : "light",
      y: {
        formatter: (val) => formatLocaleNumber(val, locale),
      },
    },
  };

  return (
    <ChartCardShell
      testId="chart-monthly-events"
      title={t("charts.monthlyTitle", { year: String(selectedYear) })}
      subtitle={t("charts.monthlySubtitle")}
      isEmpty={isEmpty}
      emptyText={t("charts.noData")}
      showTable={showTable}
      onToggleTable={() => setShowTable((s) => !s)}
      tableLabel={t("charts.viewAsTable")}
      chartLabel={t("charts.viewAsChart")}
      chartContent={
        <ReactApexChart
          key={`monthly-${locale}-${isDark}-${selectedType}`}
          options={options}
          series={series}
          type="bar"
          height={260}
        />
      }
      tableContent={
        <table className="min-w-full text-xs">
          <caption className="sr-only">
            {t("charts.monthlyTitle", { year: String(selectedYear) })}
          </caption>
          <thead>
            <tr className="border-b border-gray-200 text-gray-500 dark:border-gray-800 dark:text-gray-400">
              <th scope="col" className="py-2 text-start font-semibold">
                {t("charts.monthCol")}
              </th>
              {showExhibitions && (
                <th scope="col" className="py-2 text-start font-semibold">
                  {t("charts.exhibitionsSeries")}
                </th>
              )}
              {showConferences && (
                <th scope="col" className="py-2 text-start font-semibold">
                  {t("charts.conferencesSeries")}
                </th>
              )}
              <th scope="col" className="py-2 text-start font-semibold">
                {t("charts.totalCol")}
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
            {data.map((row) => (
              <tr key={row.month} className="text-gray-700 dark:text-gray-200">
                <th scope="row" className="py-2 text-start font-medium">
                  {monthNames[row.month - 1]}
                </th>
                {showExhibitions && (
                  <td className="py-2">{formatLocaleNumber(row.exhibitionsCount, locale)}</td>
                )}
                {showConferences && (
                  <td className="py-2">{formatLocaleNumber(row.conferencesCount, locale)}</td>
                )}
                <td className="py-2 font-semibold">{formatLocaleNumber(row.totalCount, locale)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      }
    />
  );
};

const HorizontalBreakdownCard: React.FC<{
  testId: string;
  title: string;
  subtitle: string;
  columnLabel: string;
  items: { key: string; label: string; count: number; isOther: boolean }[] | null | undefined;
  locale: string;
  isRtl: boolean;
  isDark: boolean;
  onRetry: () => void;
}> = ({ testId, title, subtitle, columnLabel, items, locale, isRtl, isDark, onRetry }) => {
  const t = useTranslations("adminStats");
  const [showTable, setShowTable] = useState(false);

  if (!Array.isArray(items)) {
    return (
      <div data-testid={testId}>
        <WidgetErrorCard
          title={t("states.widgetErrorTitle")}
          description={t("states.widgetErrorDesc")}
          retryLabel={t("states.retry")}
          onRetry={onRetry}
          minHeightClass="min-h-[340px]"
        />
      </div>
    );
  }

  const isEmpty = items.length === 0;
  const axisColor = isDark ? "#A0A0A3" : "#525255";
  const gridColor = isDark ? "#27272A" : "#E4E4E5";
  const otherColor = isDark ? "#707073" : "#525255";
  const fontFamily = locale === "ar" ? "Cairo, sans-serif" : "Outfit, sans-serif";

  const barColors = items.map((item) => (item.isOther ? otherColor : "#ED1B24"));

  const options: ApexOptions = {
    colors: barColors,
    chart: {
      type: "bar",
      height: 260,
      fontFamily,
      toolbar: { show: false },
      foreColor: axisColor,
    },
    plotOptions: {
      bar: {
        horizontal: true,
        distributed: true,
        barHeight: "62%",
        borderRadius: 4,
        borderRadiusApplication: "end",
      },
    },
    dataLabels: {
      enabled: true,
      formatter: (val: number) => formatLocaleNumber(val, locale),
      style: {
        colors: [isDark ? "#FFFFFF" : "#18181B"],
        fontSize: "11px",
        fontWeight: 600,
      },
    },
    legend: { show: false },
    xaxis: {
      categories: items.map((i) => (i.isOther ? `${i.label} (${t("charts.other")})` : i.label)).map((l, idx) =>
        items[idx]?.isOther ? items[idx].label : l
      ),
      labels: {
        style: { colors: axisColor, fontSize: "11px" },
        formatter: (val) => formatLocaleNumber(Number(val), locale),
      },
      axisBorder: { show: false },
      axisTicks: { show: false },
    },
    yaxis: {
      opposite: isRtl,
      labels: {
        maxWidth: 160,
        style: { colors: [axisColor], fontSize: "11px" },
      },
    },
    grid: {
      borderColor: gridColor,
      strokeDashArray: 4,
      xaxis: { lines: { show: true } },
      yaxis: { lines: { show: false } },
      padding: {
        left: isRtl ? 14 : 6,
        right: isRtl ? 6 : 14,
      },
    },
    tooltip: {
      theme: isDark ? "dark" : "light",
      y: {
        formatter: (val) => formatLocaleNumber(val, locale),
      },
    },
  };

  const series = [
    {
      name: t("charts.countCol"),
      data: items.map((i) => i.count),
    },
  ];

  return (
    <ChartCardShell
      testId={testId}
      title={title}
      subtitle={subtitle}
      isEmpty={isEmpty}
      emptyText={t("charts.noData")}
      showTable={showTable}
      onToggleTable={() => setShowTable((s) => !s)}
      tableLabel={t("charts.viewAsTable")}
      chartLabel={t("charts.viewAsChart")}
      chartContent={
        <ReactApexChart
          key={`${testId}-${locale}-${isDark}-${isRtl}`}
          options={options}
          series={series}
          type="bar"
          height={260}
        />
      }
      tableContent={
        <table className="min-w-full text-xs">
          <caption className="sr-only">{title}</caption>
          <thead>
            <tr className="border-b border-gray-200 text-gray-500 dark:border-gray-800 dark:text-gray-400">
              <th scope="col" className="py-2 text-start font-semibold">
                {columnLabel}
              </th>
              <th scope="col" className="py-2 text-start font-semibold">
                {t("charts.countCol")}
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
            {items.map((item) => (
              <tr key={item.key} className="text-gray-700 dark:text-gray-200">
                <th scope="row" className="py-2 text-start font-medium">
                  {item.label}
                </th>
                <td className="py-2 font-semibold">{formatLocaleNumber(item.count, locale)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      }
    />
  );
};

const StatusDistributionCard: React.FC<{
  data: StatusDistribution | null | undefined;
  selectedYear: number;
  locale: string;
  isDark: boolean;
  onRetry: () => void;
}> = ({ data, selectedYear, locale, isDark, onRetry }) => {
  const t = useTranslations("adminStats");
  const [showTable, setShowTable] = useState(false);

  if (!data || typeof data.total !== "number") {
    return (
      <div data-testid="chart-status">
        <WidgetErrorCard
          title={t("states.widgetErrorTitle")}
          description={t("states.widgetErrorDesc")}
          retryLabel={t("states.retry")}
          onRetry={onRetry}
          minHeightClass="min-h-[340px]"
        />
      </div>
    );
  }

  const isEmpty = data.total === 0;
  const fontFamily = locale === "ar" ? "Cairo, sans-serif" : "Outfit, sans-serif";
  const textColor = isDark ? "#E4E4E5" : "#27272A";
  const ongoingColor = isDark ? "#D1D1D3" : "#27272A";
  const completedColor = isDark ? "#525255" : "#A0A0A3";

  const rows = [
    {
      key: "upcoming",
      label: t("charts.statusUpcoming"),
      count: data.upcoming,
      color: "#ED1B24",
      swatchClass: "bg-brand-500",
    },
    {
      key: "ongoing",
      label: t("charts.statusOngoing"),
      count: data.ongoing,
      color: ongoingColor,
      swatchClass: "bg-gray-800 dark:bg-gray-300",
    },
    {
      key: "completed",
      label: t("charts.statusCompleted", { year: String(selectedYear) }),
      count: data.completedSelectedYear,
      color: completedColor,
      swatchClass: "bg-gray-400 dark:bg-gray-600",
    },
  ];

  const options: ApexOptions = {
    colors: rows.map((r) => r.color),
    labels: rows.map((r) => r.label),
    chart: {
      type: "donut",
      height: 220,
      fontFamily,
      foreColor: textColor,
    },
    fill: {
      type: ["solid", "pattern", "pattern"],
      pattern: {
        style: ["slantedLines", "verticalLines", "squares"],
        width: 6,
        strokeWidth: 2,
      },
    },
    stroke: {
      colors: [isDark ? "#18181B" : "#FFFFFF"],
      width: 2,
    },
    plotOptions: {
      pie: {
        donut: {
          size: "68%",
          labels: {
            show: true,
            total: {
              show: true,
              label: t("kpis.total"),
              color: isDark ? "#A0A0A3" : "#525255",
              formatter: () => formatLocaleNumber(data.total, locale),
            },
            value: {
              color: textColor,
              fontWeight: 700,
              formatter: (val) => formatLocaleNumber(Number(val), locale),
            },
          },
        },
      },
    },
    dataLabels: {
      enabled: false,
    },
    legend: { show: false },
    tooltip: {
      theme: isDark ? "dark" : "light",
      y: {
        formatter: (val) => formatLocaleNumber(val, locale),
      },
    },
  };

  return (
    <ChartCardShell
      testId="chart-status-distribution"
      title={t("charts.statusTitle")}
      subtitle={t("charts.statusSubtitle", { year: String(selectedYear) })}
      isEmpty={isEmpty}
      emptyText={t("charts.noData")}
      showTable={showTable}
      onToggleTable={() => setShowTable((s) => !s)}
      tableLabel={t("charts.viewAsTable")}
      chartLabel={t("charts.viewAsChart")}
      chartContent={
        <div className="flex flex-col items-center justify-between gap-4 sm:flex-row">
          <div className="w-full max-w-[230px]">
            <ReactApexChart
              key={`status-${locale}-${isDark}-${selectedYear}`}
              options={options}
              series={rows.map((r) => r.count)}
              type="donut"
              height={220}
            />
          </div>
          <ul className="w-full flex-1 space-y-2.5 text-xs">
            {rows.map((row) => {
              const pct = data.total > 0 ? Math.round((row.count / data.total) * 100) : 0;
              return (
                <li
                  key={row.key}
                  className="flex items-center justify-between rounded-xl border border-gray-100 bg-gray-50/70 px-3 py-2 dark:border-gray-800 dark:bg-gray-900/50"
                >
                  <span className="flex items-center gap-2 font-medium text-gray-800 dark:text-gray-200">
                    <span className={`h-2.5 w-2.5 rounded-sm ${row.swatchClass}`} aria-hidden="true" />
                    {row.label}
                  </span>
                  <span className="font-bold text-gray-900 dark:text-white">
                    {formatLocaleNumber(row.count, locale)}{" "}
                    <span className="font-normal text-gray-500 dark:text-gray-400">({pct}%)</span>
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      }
      tableContent={
        <table className="min-w-full text-xs">
          <caption className="sr-only">{t("charts.statusTitle")}</caption>
          <thead>
            <tr className="border-b border-gray-200 text-gray-500 dark:border-gray-800 dark:text-gray-400">
              <th scope="col" className="py-2 text-start font-semibold">
                {t("charts.statusCol")}
              </th>
              <th scope="col" className="py-2 text-start font-semibold">
                {t("charts.countCol")}
              </th>
              <th scope="col" className="py-2 text-start font-semibold">
                {t("charts.percentageCol")}
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
            {rows.map((row) => {
              const pct = data.total > 0 ? Math.round((row.count / data.total) * 100) : 0;
              return (
                <tr key={row.key} className="text-gray-700 dark:text-gray-200">
                  <th scope="row" className="py-2 text-start font-medium">
                    {row.label}
                  </th>
                  <td className="py-2 font-semibold">{formatLocaleNumber(row.count, locale)}</td>
                  <td className="py-2">{pct}%</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      }
    />
  );
};

export const StatsChartsGrid: React.FC<StatsChartsGridProps> = ({
  charts,
  selectedYear,
  selectedType,
  generatedAtUtc,
  locale,
  isRtl,
  loading,
  error,
  onRetry,
}) => {
  const t = useTranslations("adminStats");
  const { theme } = useTheme();
  const isDark = theme === "dark";

  if (loading && !charts) {
    return (
      <section aria-label={t("charts.sectionHeading")} className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <WidgetSkeleton heightClass="h-[340px]" />
        <WidgetSkeleton heightClass="h-[340px]" />
        <WidgetSkeleton heightClass="h-[340px]" />
        <WidgetSkeleton heightClass="h-[340px]" />
      </section>
    );
  }

  if (error || !charts) {
    return (
      <section aria-label={t("charts.sectionHeading")} className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        {[0, 1, 2, 3].map((idx) => (
          <WidgetErrorCard
            key={idx}
            title={t("states.widgetErrorTitle")}
            description={t("states.widgetErrorDesc")}
            detail={error || undefined}
            retryLabel={t("states.retry")}
            onRetry={onRetry}
            minHeightClass="min-h-[340px]"
          />
        ))}
      </section>
    );
  }

  const sectorItems = (charts.bySector as BreakdownItem[] | null | undefined)?.map((s) => ({
    key: s.key,
    label: s.label,
    count: s.count,
    isOther: s.isOther,
  }));

  const locationItems = (charts.byLocation as LocationBreakdownItem[] | null | undefined)?.map((l, idx) => ({
    key: `${l.city}-${l.country}-${idx}`,
    label: l.label,
    count: l.count,
    isOther: l.isOther,
  }));

  const boundaryProps = {
    errorTitle: t("states.widgetErrorTitle"),
    errorDescription: t("states.widgetErrorDesc"),
    retryLabel: t("states.retry"),
    onRetry,
    minHeightClass: "min-h-[340px]",
    resetKey: `${selectedYear}-${selectedType}-${generatedAtUtc ?? charts.monthlyEvents?.length ?? 0}`,
  };

  return (
    <section aria-labelledby="stats-charts-heading" className="space-y-3">
      <h2
        id="stats-charts-heading"
        className="text-sm font-bold text-gray-800 dark:text-white/90"
      >
        {t("charts.sectionHeading")}
      </h2>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <WidgetErrorBoundary {...boundaryProps}>
          <MonthlyEventsCard
            data={charts.monthlyEvents}
            selectedYear={selectedYear}
            selectedType={selectedType}
            locale={locale}
            isRtl={isRtl}
            isDark={isDark}
            onRetry={onRetry}
          />
        </WidgetErrorBoundary>

        <WidgetErrorBoundary {...boundaryProps}>
          <HorizontalBreakdownCard
            testId="chart-by-sector"
            title={t("charts.sectorTitle", { year: String(selectedYear) })}
            subtitle={t("charts.sectorSubtitle")}
            columnLabel={t("charts.sectorCol")}
            items={sectorItems}
            locale={locale}
            isRtl={isRtl}
            isDark={isDark}
            onRetry={onRetry}
          />
        </WidgetErrorBoundary>

        <WidgetErrorBoundary {...boundaryProps}>
          <HorizontalBreakdownCard
            testId="chart-by-location"
            title={t("charts.locationTitle", { year: String(selectedYear) })}
            subtitle={t("charts.locationSubtitle")}
            columnLabel={t("charts.locationCol")}
            items={locationItems}
            locale={locale}
            isRtl={isRtl}
            isDark={isDark}
            onRetry={onRetry}
          />
        </WidgetErrorBoundary>

        <WidgetErrorBoundary {...boundaryProps}>
          <StatusDistributionCard
            data={charts.statusDistribution}
            selectedYear={selectedYear}
            locale={locale}
            isDark={isDark}
            onRetry={onRetry}
          />
        </WidgetErrorBoundary>
      </div>
    </section>
  );
};
