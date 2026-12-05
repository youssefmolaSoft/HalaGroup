"use client";

import React, { useEffect, useRef, useState, useMemo, useCallback } from "react";
import { CustomDropdown, DropdownOption } from "@/components/common/CustomDropdown";
import { getPublicExhibitions } from "@/lib/api/exhibitions";
import { ExhibitionType } from "@/types/adminExhibitions";

export interface DraftFilterValues {
  sectorSlug: string;
  country: string;
  city: string;
  year: string;
}

interface FilterBottomSheetProps {
  isOpen: boolean;
  onClose: () => void;
  onApply: (draft: DraftFilterValues) => void;
  triggerRef: React.RefObject<HTMLButtonElement | null>;
  committedValues: DraftFilterValues;
  committedSearch: string;
  committedTemporalStatus: number | undefined;
  committedIsFeatured: boolean;
  committedSortDirection: "asc" | "desc";
  committedTotalCount: number;
  eventType: ExhibitionType;
  locale: string;
  dir: "rtl" | "ltr";
  sectorOptions: DropdownOption[];
  countryOptions: DropdownOption[];
  availableCitiesByCountry: Record<string, string[]>;
  cityCountMap: Map<string, number>;
  yearOptions: DropdownOption[];
  showYear: boolean;
  labels: {
    title: string;
    close: string;
    sectorLabel: string;
    allSectors: string;
    countryLabel: string;
    allCountries: string;
    cityLabel: string;
    allCities: string;
    yearLabel: string;
    allYears: string;
    clearAll: string;
    showResults: (n: number) => string;
    loadingCount: string;
  };
}

export function FilterBottomSheet({
  isOpen,
  onClose,
  onApply,
  triggerRef,
  committedValues,
  committedSearch,
  committedTemporalStatus,
  committedIsFeatured,
  committedSortDirection,
  committedTotalCount,
  eventType,
  locale,
  dir,
  sectorOptions,
  countryOptions,
  availableCitiesByCountry,
  cityCountMap,
  yearOptions,
  showYear,
  labels,
}: FilterBottomSheetProps) {
  const [draft, setDraft] = useState<DraftFilterValues>(committedValues);
  const [draftCount, setDraftCount] = useState<number>(committedTotalCount);
  const [countLoading, setCountLoading] = useState<boolean>(false);

  const sheetRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const requestIdRef = useRef<number>(0);
  const wasOpenRef = useRef<boolean>(false);

  // Sync draft state when opening
  useEffect(() => {
    if (isOpen && !wasOpenRef.current) {
      setDraft(committedValues);
      setDraftCount(committedTotalCount);
      setCountLoading(false);
    }
    wasOpenRef.current = isOpen;
  }, [isOpen, committedValues, committedTotalCount]);

  // Signal FloatingWhatsAppButton & lock body scroll while open
  useEffect(() => {
    if (!isOpen) return;
    document.documentElement.dataset.filterSheetOpen = "true";
    window.dispatchEvent(new Event("filter-sheet-change"));
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const triggerEl = triggerRef.current;
    // Move initial focus inside dialog
    const timer = window.setTimeout(() => {
      closeButtonRef.current?.focus();
    }, 10);

    return () => {
      window.clearTimeout(timer);
      delete document.documentElement.dataset.filterSheetOpen;
      window.dispatchEvent(new Event("filter-sheet-change"));
      document.body.style.overflow = prevOverflow;
      triggerEl?.focus();
    };
  }, [isOpen, triggerRef]);

  // Esc key & focus trap inside modal dialog
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
        return;
      }

      if (e.key === "Tab" && sheetRef.current) {
        const focusable = sheetRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
        );
        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];

        if (e.shiftKey) {
          if (document.activeElement === first || !sheetRef.current.contains(document.activeElement)) {
            e.preventDefault();
            last.focus();
          }
        } else {
          if (document.activeElement === last || !sheetRef.current.contains(document.activeElement)) {
            e.preventDefault();
            first.focus();
          }
        }
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  // Draft city options filtered by draft.country & count > 0
  const draftCityDropdownOptions: DropdownOption[] = useMemo(() => {
    let rawCities: string[];
    if (draft.country && availableCitiesByCountry[draft.country]) {
      rawCities = availableCitiesByCountry[draft.country];
    } else {
      const all = new Set<string>();
      Object.values(availableCitiesByCountry).forEach((list) => list.forEach((c) => all.add(c)));
      rawCities = Array.from(all).sort((a, b) => a.localeCompare(b));
    }

    const filtered = rawCities
      .map((c) => {
        const cnt = cityCountMap.get(c.toLowerCase());
        return { c, cnt };
      })
      .filter(({ cnt }) => cnt === undefined || cnt > 0);

    return [
      { value: "", label: labels.allCities },
      ...filtered.map(({ c, cnt }) => ({
        value: c,
        label: cnt ? `${c} (${cnt})` : c,
      })),
    ];
  }, [draft.country, availableCitiesByCountry, cityCountMap, labels.allCities]);

  // Live count lookup whenever draft changes inside open sheet
  const fetchDraftCount = useCallback(
    (nextDraft: DraftFilterValues) => {
      const matchesCommitted =
        nextDraft.sectorSlug === committedValues.sectorSlug &&
        nextDraft.country === committedValues.country &&
        nextDraft.city === committedValues.city &&
        nextDraft.year === committedValues.year;

      if (matchesCommitted) {
        requestIdRef.current += 1;
        setDraftCount(committedTotalCount);
        setCountLoading(false);
        return;
      }

      const reqId = ++requestIdRef.current;
      setCountLoading(true);

      getPublicExhibitions(
        {
          type: eventType,
          pageNumber: 1,
          pageSize: 1,
          search: committedSearch.trim() || undefined,
          sectorSlug: nextDraft.sectorSlug || undefined,
          country: nextDraft.country || undefined,
          city: nextDraft.city || undefined,
          year: nextDraft.year ? Number(nextDraft.year) : undefined,
          temporalStatus: committedTemporalStatus,
          isFeatured: committedIsFeatured ? true : undefined,
          sortDirection: committedSortDirection,
        },
        locale
      )
        .then((res) => {
          if (reqId === requestIdRef.current) {
            setDraftCount(res.totalCount);
          }
        })
        .catch(() => {
          // Keep previous count on transient failure
        })
        .finally(() => {
          if (reqId === requestIdRef.current) {
            setCountLoading(false);
          }
        });
    },
    [
      committedIsFeatured,
      committedSearch,
      committedSortDirection,
      committedTemporalStatus,
      committedTotalCount,
      committedValues,
      eventType,
      locale,
    ]
  );

  const updateDraft = (updater: (prev: DraftFilterValues) => DraftFilterValues) => {
    setDraft((prev) => {
      const next = updater(prev);
      fetchDraftCount(next);
      return next;
    });
  };

  const handleClearDraft = () => {
    const empty: DraftFilterValues = { sectorSlug: "", country: "", city: "", year: "" };
    setDraft(empty);
    fetchDraftCount(empty);
  };

  const hasDraftFilters = Boolean(draft.sectorSlug || draft.country || draft.city || draft.year);

  if (!isOpen) return null;

  return (
    <div
      className="md:hidden fixed inset-0 z-50 flex items-end justify-center"
      dir={dir}
      data-testid="mobile-filter-sheet-backdrop"
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-[1px] motion-safe:transition-opacity motion-reduce:transition-none"
        aria-hidden="true"
        onClick={onClose}
      />

      {/* Bottom Sheet Dialog */}
      <div
        ref={sheetRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="filter-sheet-title"
        data-testid="mobile-filter-sheet"
        className="relative z-10 w-full max-h-[88dvh] flex flex-col rounded-t-3xl bg-white dark:bg-[#141518] border-t border-gray-200 dark:border-gray-800 shadow-2xl motion-safe:animate-in motion-safe:slide-in-from-bottom motion-safe:duration-200 motion-reduce:animate-none"
      >
        {/* Drag Handle */}
        <div className="flex justify-center pt-2.5 pb-1 shrink-0" aria-hidden="true">
          <div className="w-10 h-1 rounded-full bg-gray-300 dark:bg-gray-700" />
        </div>

        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3 border-b border-gray-100 dark:border-gray-800 shrink-0">
          <h2 id="filter-sheet-title" className="text-base font-extrabold text-gray-900 dark:text-white">
            {labels.title}
          </h2>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label={labels.close}
            data-testid="mobile-filter-sheet-close"
            className="inline-flex items-center justify-center w-11 h-11 min-w-[44px] min-h-[44px] -me-2 rounded-full text-gray-500 hover:text-gray-900 hover:bg-gray-100 dark:text-gray-400 dark:hover:text-white dark:hover:bg-gray-800 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Scrollable Filter Controls */}
        <div className="flex-1 overflow-y-auto px-5 py-4 pb-28 space-y-3.5">
          <CustomDropdown
            id="sheet-filter-sector"
            label={labels.sectorLabel}
            value={draft.sectorSlug}
            onChange={(val) => updateDraft((p) => ({ ...p, sectorSlug: val }))}
            options={sectorOptions}
            placeholder={labels.allSectors}
            dir={dir}
          />

          <CustomDropdown
            id="sheet-filter-country"
            label={labels.countryLabel}
            value={draft.country}
            onChange={(val) => updateDraft((p) => ({ ...p, country: val, city: "" }))}
            options={countryOptions}
            placeholder={labels.allCountries}
            dir={dir}
          />

          <CustomDropdown
            id="sheet-filter-city"
            label={labels.cityLabel}
            value={draft.city}
            onChange={(val) => updateDraft((p) => ({ ...p, city: val }))}
            options={draftCityDropdownOptions}
            placeholder={labels.allCities}
            dir={dir}
          />

          {showYear && (
            <CustomDropdown
              id="sheet-filter-year"
              label={labels.yearLabel}
              value={draft.year}
              onChange={(val) => updateDraft((p) => ({ ...p, year: val }))}
              options={yearOptions}
              placeholder={labels.allYears}
              dir={dir}
            />
          )}
        </div>

        {/* Sticky Footer Actions */}
        <div className="shrink-0 px-5 py-3.5 pb-[calc(0.875rem+env(safe-area-inset-bottom))] border-t border-gray-100 dark:border-gray-800 bg-white dark:bg-[#141518] flex items-center gap-3">
          <button
            type="button"
            onClick={handleClearDraft}
            disabled={!hasDraftFilters}
            data-testid="mobile-filter-sheet-clear"
            className="min-h-[44px] px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 text-xs font-bold text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
          >
            {labels.clearAll}
          </button>

          <button
            type="button"
            onClick={() => onApply(draft)}
            data-testid="mobile-filter-sheet-apply"
            className="flex-1 min-h-[44px] px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-bold shadow-sm transition-colors flex items-center justify-center gap-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2"
          >
            {countLoading ? (
              <>
                <span className="w-4 h-4 rounded-full border-2 border-white/40 border-t-white animate-spin" aria-hidden="true" />
                <span>{labels.loadingCount}</span>
              </>
            ) : (
              <span>{labels.showResults(draftCount)}</span>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
