"use client";

import React from "react";

export function formatLocaleNumber(value: number, locale: string): string {
  const intlLoc = locale === "ar" ? "ar-EG" : locale === "tr" ? "tr-TR" : "en-US";
  try {
    return new Intl.NumberFormat(intlLoc).format(value);
  } catch {
    return String(value);
  }
}

export function formatLocaleDate(dateStr: string, locale: string): string {
  const intlLoc = locale === "ar" ? "ar-EG" : locale === "tr" ? "tr-TR" : "en-US";
  try {
    const parts = dateStr.split("-").map(Number);
    const dt =
      parts.length === 3 && parts.every((n) => !Number.isNaN(n))
        ? new Date(Date.UTC(parts[0], parts[1] - 1, parts[2]))
        : new Date(dateStr);
    return new Intl.DateTimeFormat(intlLoc, {
      year: "numeric",
      month: "short",
      day: "numeric",
      timeZone: "UTC",
    }).format(dt);
  } catch {
    return dateStr;
  }
}

export function formatLocaleDateTime(isoStr: string, locale: string): string {
  const intlLoc = locale === "ar" ? "ar-EG" : locale === "tr" ? "tr-TR" : "en-US";
  try {
    return new Intl.DateTimeFormat(intlLoc, {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(isoStr));
  } catch {
    return isoStr;
  }
}

interface WidgetErrorCardProps {
  title: string;
  description: string;
  retryLabel: string;
  onRetry: () => void;
  minHeightClass?: string;
  detail?: string;
}

export const WidgetErrorCard: React.FC<WidgetErrorCardProps> = ({
  title,
  description,
  retryLabel,
  onRetry,
  minHeightClass = "min-h-[240px]",
  detail,
}) => {
  return (
    <div
      role="alert"
      data-testid="widget-error"
      className={`flex flex-col items-center justify-center rounded-2xl border border-brand-200 bg-white p-6 text-center dark:border-brand-900/40 dark:bg-white/[0.03] ${minHeightClass}`}
    >
      <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-brand-50 text-brand-600 dark:bg-brand-500/15 dark:text-brand-400">
        <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M12 9v2m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
          />
        </svg>
      </div>
      <h3 className="text-sm font-semibold text-gray-900 dark:text-white">{title}</h3>
      <p className="mt-1 max-w-sm text-xs text-gray-500 dark:text-gray-400">{description}</p>
      {detail && (
        <p className="mt-1 max-w-sm text-xs text-brand-600 dark:text-brand-400">{detail}</p>
      )}
      <button
        type="button"
        onClick={onRetry}
        className="mt-4 inline-flex items-center gap-2 rounded-lg bg-brand-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-brand-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-gray-900"
      >
        <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
          />
        </svg>
        {retryLabel}
      </button>
    </div>
  );
};

interface WidgetErrorBoundaryProps {
  children: React.ReactNode;
  errorTitle: string;
  errorDescription: string;
  retryLabel: string;
  onRetry?: () => void;
  minHeightClass?: string;
  resetKey?: string | number;
}

interface WidgetErrorBoundaryState {
  hasError: boolean;
}

export class WidgetErrorBoundary extends React.Component<
  WidgetErrorBoundaryProps,
  WidgetErrorBoundaryState
> {
  constructor(props: WidgetErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): WidgetErrorBoundaryState {
    return { hasError: true };
  }

  componentDidUpdate(prevProps: WidgetErrorBoundaryProps) {
    if (this.state.hasError && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ hasError: false });
    }
  }

  handleRetry = () => {
    this.setState({ hasError: false });
    this.props.onRetry?.();
  };

  render() {
    if (this.state.hasError) {
      return (
        <WidgetErrorCard
          title={this.props.errorTitle}
          description={this.props.errorDescription}
          retryLabel={this.props.retryLabel}
          onRetry={this.handleRetry}
          minHeightClass={this.props.minHeightClass}
        />
      );
    }
    return this.props.children;
  }
}

export const WidgetSkeleton: React.FC<{
  heightClass?: string;
  className?: string;
  compact?: boolean;
}> = ({ heightClass = "h-[280px]", className = "", compact = false }) => (
  <div
    aria-hidden="true"
    className={`animate-pulse overflow-hidden rounded-2xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-white/[0.03] sm:p-5 ${heightClass} ${className}`}
  >
    <div className="flex items-center justify-between">
      <div className={`h-4 rounded bg-gray-200 dark:bg-gray-800 ${compact ? "w-24" : "w-40"}`} />
      {!compact && <div className="h-7 w-24 rounded-lg bg-gray-100 dark:bg-gray-800" />}
    </div>
    {compact ? (
      <div className="mt-3 space-y-2.5">
        <div className="h-5 w-16 rounded bg-gray-200 dark:bg-gray-800" />
        <div className="h-1.5 w-full rounded-full bg-gray-100 dark:bg-gray-800" />
      </div>
    ) : (
      <>
        <div className="mt-2 h-3 w-56 rounded bg-gray-100 dark:bg-gray-800/80" />
        <div className="mt-6 grid grid-cols-3 gap-3">
          <div className="h-12 rounded-xl bg-gray-100 dark:bg-gray-800/70" />
          <div className="h-12 rounded-xl bg-gray-100 dark:bg-gray-800/70" />
          <div className="h-12 rounded-xl bg-gray-100 dark:bg-gray-800/70" />
        </div>
        <div className="mt-4 h-24 rounded-xl bg-gray-100 dark:bg-gray-800/50" />
      </>
    )}
  </div>
);
