"use client";

import { serverSearchQuery } from "@/lib/utils/search";

import React, { useState, useEffect, useMemo, useCallback, useRef } from "react";
import { useSearchParams } from "next/navigation";
import { Link } from "@/i18n/routing";
import Image from "next/image";
import { useLanguage } from "@/context/LanguageContext";
import { getPaginationRange } from "@/lib/utils/pagination";
import { PublicExhibitionListItem, Sector } from "@/types/entities";
import { ExhibitionType, PagedResult } from "@/types/adminExhibitions";
import {
  FilterCityOption,
  FilterSectorOption,
  getPublicExhibitions,
  PublicExhibitionFilterParams,
} from "@/lib/api/exhibitions";
import { resolveMediaUrl } from "@/lib/api/config";
import { CustomDropdown, DropdownOption } from "@/components/common/CustomDropdown";
import { FilterBottomSheet, DraftFilterValues } from "@/components/exhibitions/FilterBottomSheet";

interface PublicExhibitionsClientProps {
  eventType?: ExhibitionType;
  initialData: PagedResult<PublicExhibitionListItem>;
  sectors: Sector[];
  availableCountries: string[];
  availableCitiesByCountry: Record<string, string[]>;
  availableYears: number[];
  sectorOptionsWithCounts?: FilterSectorOption[];
  cityOptionsWithCounts?: FilterCityOption[];
  countryCounts?: Record<string, number>;
  yearCounts?: Record<number, number>;
  initialFilters: {
    search?: string;
    sectorSlug?: string;
    country?: string;
    city?: string;
    year?: number;
    temporalStatus?: number;
    isFeatured?: boolean;
    sortDirection?: "asc" | "desc";
    pageNumber?: number;
  };
  locale: string;
}

const LABELS = {
  ar: {
    home: "الرئيسية",
    exhibitions: "المعارض",
    conferences: "المؤتمرات",
    titlePrefix: "كل",
    titleHighlight: "المعارض",
    conferencesHighlight: "المؤتمرات",
    subtitle: "اكتشف المعارض العالمية وصفّي حسب القطاع أو الدولة أو الحالة.",
    conferencesSubtitle: "اكتشف المؤتمرات والمنتديات الدولية وصفّي حسب القطاع أو الدولة أو الحالة.",
    searchLabel: "بحث",
    searchPlaceholder: "اسم المعرض أو الجهة المنظمة...",
    conferencesSearchPlaceholder: "اسم المؤتمر أو الجهة المنظمة...",
    sectorLabel: "القطاع",
    allSectors: "كل القطاعات",
    countryLabel: "الدولة",
    allCountries: "كل الدول",
    cityLabel: "المدينة",
    allCities: "كل المدن",
    yearLabel: "السنة",
    allYears: "الكل",
    sortLabel: "الترتيب",
    sortAsc: "الأقرب أولاً",
    sortDesc: "الأحدث أولاً",
    allStatus: "الكل",
    upcoming: "قادم قريباً",
    ongoing: "جاري الآن",
    past: "منتهي",
    featuredOnly: "المميزة فقط",
    featuredBadge: "مميز",
    applyFilter: "تطبيق الفلتر",
    filtersBtn: "الفلاتر",
    filtersTitle: "تصفية النتائج",
    closeSheet: "إغلاق الفلاتر",
    showResults: (n: number) => (n === 1 ? "عرض نتيجة واحدة" : n === 2 ? "عرض نتيجتين" : `عرض ${n} نتيجة`),
    loadingCount: "جاري الحساب...",
    clearAll: "مسح الكل",
    clearAllFilters: "مسح كل الفلاتر",
    clearSearch: "مسح البحث",
    countLabel: (n: number) => (n === 1 ? "معرض واحد" : n === 2 ? "معرضان" : `${n} معارض`),
    conferencesCountLabel: (n: number) => (n === 1 ? "مؤتمر واحد" : n === 2 ? "مؤتمران" : `${n} مؤتمرات`),
    pageOf: (p: number, t: number) => `صفحة ${p} من ${t}`,
    edition: (n?: number, y?: number) => (n && y ? `النسخة ${n} · ${y}` : y ? `${y}` : ""),
    noCover: "لا توجد صورة غلاف",
    noDescription: "لا يوجد وصف مختصر.",
    details: "التفاصيل",
    emptyTitle: "لا توجد معارض مطابقة للبحث",
    conferencesEmptyTitle: "لا توجد مؤتمرات مطابقة للبحث",
    emptyDesc: "جرّب تغيير الفلاتر أو مسحها لعرض جميع المعارض المتاحة.",
    conferencesEmptyDesc: "جرّب تغيير الفلاتر أو مسحها لعرض جميع المؤتمرات المتاحة.",
    chipCountry: "الدولة",
    chipCity: "المدينة",
    chipSector: "القطاع",
    chipYear: "السنة",
    chipSearch: "بحث",
    chipFeatured: "المميزة فقط",
    errorLoad: "تعذر تحميل المعارض حالياً. يرجى المحاولة لاحقاً.",
    conferencesErrorLoad: "تعذر تحميل المؤتمرات حالياً. يرجى المحاولة لاحقاً.",
  },
  en: {
    home: "Home",
    exhibitions: "Exhibitions",
    conferences: "Conferences",
    titlePrefix: "All",
    titleHighlight: "Exhibitions",
    conferencesHighlight: "Conferences",
    subtitle: "Discover global exhibitions and filter by sector, country, or status.",
    conferencesSubtitle: "Discover international conferences and filter by sector, country, or status.",
    searchLabel: "Search",
    searchPlaceholder: "Exhibition name or organizer...",
    conferencesSearchPlaceholder: "Conference name or organizer...",
    sectorLabel: "Sector",
    allSectors: "All Sectors",
    countryLabel: "Country",
    allCountries: "All Countries",
    cityLabel: "City",
    allCities: "All Cities",
    yearLabel: "Year",
    allYears: "All",
    sortLabel: "Sort",
    sortAsc: "Earliest First",
    sortDesc: "Latest First",
    allStatus: "All",
    upcoming: "Upcoming",
    ongoing: "Ongoing",
    past: "Past",
    featuredOnly: "Featured Only",
    featuredBadge: "Featured",
    applyFilter: "Apply Filters",
    filtersBtn: "Filters",
    filtersTitle: "Filter Results",
    closeSheet: "Close filters",
    showResults: (n: number) => (n === 1 ? "Show 1 result" : `Show ${n} results`),
    loadingCount: "Updating...",
    clearAll: "Clear All",
    clearAllFilters: "Clear all filters",
    clearSearch: "Clear search",
    countLabel: (n: number) => (n === 1 ? "1 Exhibition" : `${n} Exhibitions`),
    conferencesCountLabel: (n: number) => (n === 1 ? "1 Conference" : `${n} Conferences`),
    pageOf: (p: number, t: number) => `Page ${p} of ${t}`,
    edition: (n?: number, y?: number) => (n && y ? `Edition ${n} · ${y}` : y ? `${y}` : ""),
    noCover: "No cover image",
    noDescription: "No short description available.",
    details: "Details",
    emptyTitle: "No matching exhibitions found",
    conferencesEmptyTitle: "No matching conferences found",
    emptyDesc: "Try adjusting or clearing your filters to view all available exhibitions.",
    conferencesEmptyDesc: "Try adjusting or clearing your filters to view all available conferences.",
    chipCountry: "Country",
    chipCity: "City",
    chipSector: "Sector",
    chipYear: "Year",
    chipSearch: "Search",
    chipFeatured: "Featured Only",
    errorLoad: "Unable to load exhibitions right now. Please try again later.",
    conferencesErrorLoad: "Unable to load conferences right now. Please try again later.",
  },
  tr: {
    home: "Anasayfa",
    exhibitions: "Fuarlar",
    conferences: "Konferanslar",
    titlePrefix: "Tüm",
    titleHighlight: "Fuarlar",
    conferencesHighlight: "Konferanslar",
    subtitle: "Uluslararası fuarları keşfedin; sektör, ülke veya duruma göre filtreleyin.",
    conferencesSubtitle: "Uluslararası konferansları keşfedin; sektör, ülke veya duruma göre filtreleyin.",
    searchLabel: "Arama",
    searchPlaceholder: "Fuar adı veya organizatör...",
    conferencesSearchPlaceholder: "Konferans adı veya organizatör...",
    sectorLabel: "Sektör",
    allSectors: "Tüm Sektörler",
    countryLabel: "Ülke",
    allCountries: "Tüm Ülkeler",
    cityLabel: "Şehir",
    allCities: "Tüm Şehirler",
    yearLabel: "Yıl",
    allYears: "Tümü",
    sortLabel: "Sıralama",
    sortAsc: "En Yakın Tarih",
    sortDesc: "En Son Tarih",
    allStatus: "Tümü",
    upcoming: "Yakında",
    ongoing: "Devam Ediyor",
    past: "Tamamlandı",
    featuredOnly: "Sadece Öne Çıkanlar",
    featuredBadge: "Öne Çıkan",
    applyFilter: "Filtrele",
    filtersBtn: "Filtreler",
    filtersTitle: "Sonuçları Filtrele",
    closeSheet: "Filtreleri kapat",
    showResults: (n: number) => `${n} sonuç göster`,
    loadingCount: "Güncelleniyor...",
    clearAll: "Tümünü Temizle",
    clearAllFilters: "Tüm filtreleri temizle",
    clearSearch: "Aramayı temizle",
    countLabel: (n: number) => `${n} Fuar`,
    conferencesCountLabel: (n: number) => `${n} Konferans`,
    pageOf: (p: number, t: number) => `Sayfa ${p} / ${t}`,
    edition: (n?: number, y?: number) => (n && y ? `${n}. Edisyon · ${y}` : y ? `${y}` : ""),
    noCover: "Kapak görseli yok",
    noDescription: "Kısa açıklama bulunmuyor.",
    details: "Detaylar",
    emptyTitle: "Eşleşen fuar bulunamadı",
    conferencesEmptyTitle: "Eşleşen konferans bulunamadı",
    emptyDesc: "Tüm fuarları görmek için filtreleri değiştirmeyi veya temizlemeyi deneyin.",
    conferencesEmptyDesc: "Tüm konferansları görmek için filtreleri değiştirmeyi veya temizlemeyi deneyin.",
    chipCountry: "Ülke",
    chipCity: "Şehir",
    chipSector: "Sektör",
    chipYear: "Yıl",
    chipSearch: "Arama",
    chipFeatured: "Öne Çıkanlar",
    errorLoad: "Fuarlar şu anda yüklenemiyor. Lütfen daha sonra tekrar deneyin.",
    conferencesErrorLoad: "Konferanslar şu anda yüklenemiyor. Lütfen daha sonra tekrar deneyin.",
  },
};

function formatDateRange(startStr?: string, endStr?: string, locale: string = "ar") {
  if (!startStr) return "";
  try {
    const intlLocale = locale === "ar" ? "ar-EG" : locale === "tr" ? "tr-TR" : "en-US";
    const start = new Date(startStr);
    if (!endStr) {
      return new Intl.DateTimeFormat(intlLocale, { day: "numeric", month: "long", year: "numeric" }).format(start);
    }
    const end = new Date(endStr);
    if (start.getFullYear() === end.getFullYear() && start.getMonth() === end.getMonth()) {
      const monthYear = new Intl.DateTimeFormat(intlLocale, { month: "long", year: "numeric" }).format(start);
      return `${start.getDate()} – ${end.getDate()} ${monthYear}`;
    }
    const fmtNoYear = new Intl.DateTimeFormat(intlLocale, { day: "numeric", month: "short" });
    const fmtFull = new Intl.DateTimeFormat(intlLocale, { day: "numeric", month: "short", year: "numeric" });
    if (start.getFullYear() === end.getFullYear()) {
      return `${fmtNoYear.format(start)} – ${fmtFull.format(end)}`;
    }
    return `${fmtFull.format(start)} – ${fmtFull.format(end)}`;
  } catch {
    return `${startStr} - ${endStr || ""}`;
  }
}

export function PublicExhibitionsClient({
  eventType = ExhibitionType.Exhibition,
  initialData,
  sectors,
  availableCountries,
  availableCitiesByCountry,
  availableYears,
  sectorOptionsWithCounts,
  cityOptionsWithCounts,
  countryCounts,
  yearCounts,
  initialFilters,
  locale: propLocale,
}: PublicExhibitionsClientProps) {
  const { language, dir } = useLanguage();
  const searchParams = useSearchParams();
  const currentLocale = (language || propLocale || "ar") as "ar" | "en" | "tr";
  const t = LABELS[currentLocale] || LABELS.ar;
  const isAr = currentLocale === "ar" || dir === "rtl";

  // Mobile filter sheet & sticky desktop bar state
  const [sheetOpen, setSheetOpen] = useState(false);
  const [isSticky, setIsSticky] = useState(false);
  const filtersButtonRef = useRef<HTMLButtonElement>(null);
  const stickySentinelRef = useRef<HTMLDivElement>(null);
  const lastUrlQsRef = useRef<string | null>(null);
  const isFirstMountRef = useRef(true);
  const prevInitialDataRef = useRef(initialData);
  const latestRequest = useRef(0);

  // Filter state
  const [searchInput, setSearchInput] = useState(initialFilters.search || "");
  const [appliedSearch, setAppliedSearch] = useState(initialFilters.search || "");
  const [sectorSlug, setSectorSlug] = useState(initialFilters.sectorSlug || "");
  const [country, setCountry] = useState(initialFilters.country || "");
  const [city, setCity] = useState(initialFilters.city || "");
  const [year, setYear] = useState<string>(initialFilters.year ? String(initialFilters.year) : "");
  const [temporalStatus, setTemporalStatus] = useState<number | undefined>(initialFilters.temporalStatus);
  const [isFeatured, setIsFeatured] = useState<boolean>(Boolean(initialFilters.isFeatured));
  const [pageNumber, setPageNumber] = useState<number>(initialFilters.pageNumber || initialData.pageNumber || 1);

  // Data state
  const [data, setData] = useState<PagedResult<PublicExhibitionListItem>>(initialData);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Cities available for selected country (or all cities if no country selected)
  const cityOptions = useMemo(() => {
    if (country && availableCitiesByCountry[country]) {
      return availableCitiesByCountry[country];
    }
    const all = new Set<string>();
    Object.values(availableCitiesByCountry).forEach((list) => list.forEach((c) => all.add(c)));
    return Array.from(all).sort((a, b) => a.localeCompare(b));
  }, [country, availableCitiesByCountry]);

  const sectorDropdownOptions: DropdownOption[] = useMemo(
    () => [
      { value: "", label: t.allSectors },
      ...sectors.map((s) => ({ value: s.slug, label: s.name })),
    ],
    [sectors, t.allSectors]
  );

  const isConference = eventType === ExhibitionType.Conference;
  const basePath = isConference ? "/conferences" : "/exhibitions";
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">(
    initialFilters.sortDirection || "asc"
  );

  const effectiveSectorDropdownOptions: DropdownOption[] = useMemo(() => {
    if (sectorOptionsWithCounts && sectorOptionsWithCounts.length > 0) {
      return [
        { value: "", label: t.allSectors },
        ...sectorOptionsWithCounts
          .filter((s) => s.count > 0)
          .map((s) => ({
            value: s.slug,
            label: `${s.name} (${s.count})`,
          })),
      ];
    }
    return sectorDropdownOptions;
  }, [sectorOptionsWithCounts, sectorDropdownOptions, t.allSectors]);

  const sortDropdownOptions: DropdownOption[] = useMemo(
    () => [
      { value: "asc", label: t.sortAsc },
      { value: "desc", label: t.sortDesc },
    ],
    [t.sortAsc, t.sortDesc]
  );

  const cityCountMap = useMemo(() => {
    const map = new Map<string, number>();
    (cityOptionsWithCounts || []).forEach((c) => {
      map.set(c.city.toLowerCase(), c.count);
    });
    return map;
  }, [cityOptionsWithCounts]);

  const countryDropdownOptions: DropdownOption[] = useMemo(
    () => [
      { value: "", label: t.allCountries },
      ...availableCountries
        .filter((c) => {
          const cnt = countryCounts?.[c];
          return cnt === undefined || cnt > 0;
        })
        .map((c) => {
          const cnt = countryCounts?.[c];
          return { value: c, label: cnt ? `${c} (${cnt})` : c };
        }),
    ],
    [availableCountries, countryCounts, t.allCountries]
  );

  const cityDropdownOptions: DropdownOption[] = useMemo(
    () => [
      { value: "", label: t.allCities },
      ...cityOptions
        .filter((c) => {
          const cnt = cityCountMap.get(c.toLowerCase());
          return cnt === undefined || cnt > 0;
        })
        .map((c) => {
          const cnt = cityCountMap.get(c.toLowerCase());
          return { value: c, label: cnt ? `${c} (${cnt})` : c };
        }),
    ],
    [cityOptions, cityCountMap, t.allCities]
  );

  const yearDropdownOptions: DropdownOption[] = useMemo(
    () => [
      { value: "", label: t.allYears },
      ...availableYears
        .filter((y) => {
          const cnt = yearCounts?.[y];
          return cnt === undefined || cnt > 0;
        })
        .map((y) => {
          const cnt = yearCounts?.[y];
          return { value: String(y), label: cnt ? `${y} (${cnt})` : String(y) };
        }),
    ],
    [availableYears, yearCounts, t.allYears]
  );

  const showYearFilter = yearDropdownOptions.length > 1;

  const activeDropdownFiltersCount = useMemo(
    () => [sectorSlug, country, city, year].filter(Boolean).length,
    [sectorSlug, country, city, year]
  );

  const syncUrlAndFetch = useCallback(
    async (next: {
      search?: string;
      sectorSlug?: string;
      country?: string;
      city?: string;
      year?: string;
      temporalStatus?: number;
      isFeatured?: boolean;
      sortDirection?: "asc" | "desc";
      pageNumber?: number;
    }, replaceUrl = false) => {
      const request = ++latestRequest.current;
      setLoading(true);
      setErrorMsg(null);

      const activeSort = next.sortDirection ?? sortDirection;
      const search = serverSearchQuery(next.search ?? "");
      setAppliedSearch(search);
      const query = new URLSearchParams();
      if (search) query.set("search", search);
      if (next.sectorSlug) query.set("sector", next.sectorSlug);
      if (next.country) query.set("country", next.country);
      if (next.city) query.set("city", next.city);
      if (next.year) query.set("year", next.year);
      if (next.temporalStatus !== undefined) query.set("temporalStatus", String(next.temporalStatus));
      if (next.isFeatured) query.set("isFeatured", "true");
      if (activeSort === "desc") query.set("sort", "desc");
      if (next.pageNumber && next.pageNumber > 1) query.set("page", String(next.pageNumber));

      const qs = query.toString();
      lastUrlQsRef.current = qs;
      if (typeof window !== "undefined") {
        const localizedPath = window.location.pathname;
        const nextBrowserUrl = qs ? `${localizedPath}?${qs}` : localizedPath;
        if (replaceUrl) {
          window.history.replaceState(null, "", nextBrowserUrl);
        } else {
          window.history.pushState(null, "", nextBrowserUrl);
        }
      }

      const apiParams: PublicExhibitionFilterParams = {
        type: eventType,
        pageNumber: next.pageNumber || 1,
        pageSize: 9,
        search: search || undefined,
        sectorSlug: next.sectorSlug || undefined,
        country: next.country || undefined,
        city: next.city || undefined,
        year: next.year ? Number(next.year) : undefined,
        temporalStatus: next.temporalStatus,
        isFeatured: next.isFeatured ? true : undefined,
        sortDirection: activeSort,
      };

      try {
        const res = await getPublicExhibitions(apiParams, currentLocale);
        if (request === latestRequest.current) setData(res);
      } catch {
        if (request === latestRequest.current) setErrorMsg(isConference ? t.conferencesErrorLoad : t.errorLoad);
      } finally {
        if (request === latestRequest.current) setLoading(false);
      }
    },
    [currentLocale, eventType, isConference, sortDirection, t.conferencesErrorLoad, t.errorLoad]
  );

  // Sticky shadow detection for desktop filter bar
  useEffect(() => {
    const el = stickySentinelRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsSticky(!entry.isIntersecting);
      },
      { threshold: 0, rootMargin: "-80px 0px 0px 0px" }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const currentSearchParamsString = searchParams?.toString() || "";

  // Sync state when server props change (e.g. locale switch or external Link navigation) without firing a duplicate client fetch
  useEffect(() => {
    if (prevInitialDataRef.current === initialData) return;
    prevInitialDataRef.current = initialData;
    lastUrlQsRef.current = currentSearchParamsString;
    latestRequest.current += 1;
    setData(initialData);
    setSearchInput(initialFilters.search || "");
    setAppliedSearch(initialFilters.search || "");
    setSectorSlug(initialFilters.sectorSlug || "");
    setCountry(initialFilters.country || "");
    setCity(initialFilters.city || "");
    setYear(initialFilters.year ? String(initialFilters.year) : "");
    setTemporalStatus(initialFilters.temporalStatus);
    setIsFeatured(Boolean(initialFilters.isFeatured));
    setSortDirection(initialFilters.sortDirection || "asc");
    setPageNumber(initialFilters.pageNumber || initialData.pageNumber || 1);
    setLoading(false);
    setErrorMsg(null);
  }, [initialData, initialFilters, currentSearchParamsString]);

  // Sync state with URL on browser Back/Forward navigation across history entries
  useEffect(() => {
    if (isFirstMountRef.current) {
      isFirstMountRef.current = false;
      lastUrlQsRef.current = currentSearchParamsString;
      return;
    }
    if (lastUrlQsRef.current === currentSearchParamsString) return;
    lastUrlQsRef.current = currentSearchParamsString;

    const sp = new URLSearchParams(currentSearchParamsString);
    const nextSearch = serverSearchQuery(sp.get("search") ?? sp.get("q") ?? "");
    const nextSector = sp.get("sector") || sp.get("sectorSlug") || "";
    const nextCountry = sp.get("country") || "";
    const nextCity = sp.get("city") || "";
    const nextYear = sp.get("year") || "";
    const nextStatusRaw = sp.get("temporalStatus");
    const nextStatus = nextStatusRaw !== null && nextStatusRaw !== "" ? Number(nextStatusRaw) : undefined;
    const nextFeatured = sp.get("isFeatured") === "true";
    const nextSort: "asc" | "desc" = sp.get("sort") === "desc" ? "desc" : "asc";
    const nextPage = sp.get("page") ? Math.max(1, Number(sp.get("page")) || 1) : 1;

    setSearchInput(nextSearch);
    setAppliedSearch(nextSearch);
    setSectorSlug(nextSector);
    setCountry(nextCountry);
    setCity(nextCity);
    setYear(nextYear);
    setTemporalStatus(nextStatus);
    setIsFeatured(nextFeatured);
    setSortDirection(nextSort);
    setPageNumber(nextPage);

    const request = ++latestRequest.current;
    setLoading(true);
    setErrorMsg(null);
    getPublicExhibitions(
      {
        type: eventType,
        pageNumber: nextPage,
        pageSize: 9,
        search: nextSearch || undefined,
        sectorSlug: nextSector || undefined,
        country: nextCountry || undefined,
        city: nextCity || undefined,
        year: nextYear ? Number(nextYear) : undefined,
        temporalStatus: nextStatus,
        isFeatured: nextFeatured ? true : undefined,
        sortDirection: nextSort,
      },
      currentLocale
    )
      .then((res) => { if (request === latestRequest.current) setData(res); })
      .catch(() => { if (request === latestRequest.current) setErrorMsg(isConference ? t.conferencesErrorLoad : t.errorLoad); })
      .finally(() => { if (request === latestRequest.current) setLoading(false); });
  }, [currentSearchParamsString, currentLocale, eventType, isConference, t.conferencesErrorLoad, t.errorLoad]);

  const commitSearch = useCallback((search: string, replaceUrl: boolean) => {
    setPageNumber(1);
    void syncUrlAndFetch({ search, sectorSlug, country, city, year, temporalStatus, isFeatured, pageNumber: 1 }, replaceUrl);
  }, [syncUrlAndFetch, sectorSlug, country, city, year, temporalStatus, isFeatured]);

  useEffect(() => {
    if (searchInput.trim() && searchInput.trim().length < 2) return;
    const pending = serverSearchQuery(searchInput);
    if (pending === appliedSearch) return;
    const timer = window.setTimeout(() => commitSearch(pending, true), 300);
    return () => window.clearTimeout(timer);
  }, [searchInput, appliedSearch, commitSearch]);

  const handleApplyDraftFromSheet = (draft: DraftFilterValues) => {
    setSectorSlug(draft.sectorSlug);
    setCountry(draft.country);
    setCity(draft.city);
    setYear(draft.year);
    setPageNumber(1);
    setSheetOpen(false);
    syncUrlAndFetch({
      search: appliedSearch,
      sectorSlug: draft.sectorSlug,
      country: draft.country,
      city: draft.city,
      year: draft.year,
      temporalStatus,
      isFeatured,
      pageNumber: 1,
    });
  };

  const handleApplySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchInput.trim() && searchInput.trim().length < 2) return;
    const search = serverSearchQuery(searchInput);
    if (search !== appliedSearch || pageNumber !== 1) commitSearch(search, false);
  };

  const handleClearAll = () => {
    setSearchInput("");
    setAppliedSearch("");
    setSectorSlug("");
    setCountry("");
    setCity("");
    setYear("");
    setTemporalStatus(undefined);
    setIsFeatured(false);
    setSortDirection("asc");
    setPageNumber(1);
    syncUrlAndFetch({ sortDirection: "asc", pageNumber: 1 });
  };

  const handleStatusClick = (nextStatus: number | undefined) => {
    setTemporalStatus(nextStatus);
    setPageNumber(1);
    syncUrlAndFetch({
      search: appliedSearch,
      sectorSlug,
      country,
      city,
      year,
      temporalStatus: nextStatus,
      isFeatured,
      pageNumber: 1,
    });
  };

  const handleFeaturedToggle = () => {
    const next = !isFeatured;
    setIsFeatured(next);
    setPageNumber(1);
    syncUrlAndFetch({
      search: appliedSearch,
      sectorSlug,
      country,
      city,
      year,
      temporalStatus,
      isFeatured: next,
      pageNumber: 1,
    });
  };

  const buildPageHref = (targetPage: number): string => {
    const query = new URLSearchParams();
    if (appliedSearch) query.set("search", appliedSearch);
    if (sectorSlug) query.set("sector", sectorSlug);
    if (country) query.set("country", country);
    if (city) query.set("city", city);
    if (year) query.set("year", year);
    if (temporalStatus !== undefined) query.set("temporalStatus", String(temporalStatus));
    if (isFeatured) query.set("isFeatured", "true");
    if (sortDirection === "desc") query.set("sort", "desc");
    if (targetPage > 1) query.set("page", String(targetPage));
    const qs = query.toString();
    return qs ? `${basePath}?${qs}` : basePath;
  };

  const handlePaginationLinkClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    targetPage: number
  ) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
      return;
    }
    e.preventDefault();
    if (targetPage < 1 || targetPage > (data.totalPages || 1) || targetPage === data.pageNumber) {
      return;
    }
    setPageNumber(targetPage);
    void syncUrlAndFetch({
      search: appliedSearch,
      sectorSlug,
      country,
      city,
      year,
      temporalStatus,
      isFeatured,
      pageNumber: targetPage,
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const hasActiveFilters = Boolean(
    appliedSearch || sectorSlug || country || city || year || temporalStatus !== undefined || isFeatured
  );

  const selectedSectorName = useMemo(
    () => sectors.find((s) => s.slug === sectorSlug)?.name || sectorSlug,
    [sectors, sectorSlug]
  );

  const getStatusMeta = (status: number) => {
    if (status === 0) {
      return {
        label: t.upcoming,
        dot: "bg-brand-500",
        cls: "bg-white/95 text-brand-700 border-brand-200 dark:bg-gray-900/90 dark:text-brand-300 dark:border-brand-900/60",
      };
    }
    if (status === 1) {
      return {
        label: t.ongoing,
        dot: "bg-emerald-500",
        cls: "bg-white/95 text-emerald-700 border-emerald-200 dark:bg-gray-900/90 dark:text-emerald-300 dark:border-emerald-900/60",
      };
    }
    return {
      label: t.past,
      dot: "bg-gray-400",
      cls: "bg-white/95 text-gray-600 border-gray-200 dark:bg-gray-900/90 dark:text-gray-300 dark:border-gray-700",
    };
  };

  return (
    <div dir={dir} className="min-h-screen bg-[#f8f9fa] dark:bg-[#0c0d0e] text-gray-900 dark:text-gray-100">
      {/* Compact Header Section */}
      <section className="relative bg-gradient-to-b from-white via-[#fdf8f8] to-white dark:from-[#121316] dark:via-[#101114] dark:to-[#121316] border-b border-gray-200/70 dark:border-gray-800/70 pt-3 pb-3 md:pt-5 md:pb-4">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Breadcrumb */}
          <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400 mb-1.5 md:mb-2.5">
            <Link href="/" className="hover:text-brand-500 transition-colors">
              {t.home}
            </Link>
            <span aria-hidden="true">/</span>
            <span className="font-semibold text-gray-800 dark:text-gray-200">
              {isConference ? t.conferences : t.exhibitions}
            </span>
          </nav>

          {/* Compact Heading */}
          <div className="mb-3 md:mb-0">
            <h1 className="text-[24px] leading-tight sm:text-[26px] md:text-3xl font-extrabold tracking-tight text-gray-900 dark:text-white">
              {t.titlePrefix}{" "}
              <span className="text-brand-600 dark:text-brand-500">
                {isConference ? t.conferencesHighlight : t.titleHighlight}
              </span>
            </h1>
            <p className="mt-1 text-xs sm:text-sm text-gray-600 dark:text-gray-400 line-clamp-1 hidden min-[400px]:block">
              {isConference ? t.conferencesSubtitle : t.subtitle}
            </p>
          </div>

          {/* MOBILE (< 768px): Compact Search + Filters Button + Horizontal Status Chips */}
          <div className="md:hidden space-y-2.5">
            <form onSubmit={handleApplySubmit} className="flex items-center gap-2">
              <div className="relative flex-1 h-12 bg-gray-50 dark:bg-[#1a1b1e] rounded-xl border border-gray-200/80 dark:border-gray-800 focus-within:ring-2 focus-within:ring-brand-500/25 focus-within:border-brand-500/60 transition-all flex items-center px-3">
                <svg
                  className="w-4 h-4 text-gray-400 shrink-0 me-2 pointer-events-none"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M21 21l-4.35-4.35M17 11a6 6 0 11-12 0 6 6 0 0112 0z"
                  />
                </svg>
                <label htmlFor="mobile-exhibitions-search" className="sr-only">
                  {t.searchLabel}
                </label>
                <input
                  id="mobile-exhibitions-search"
                  type="search"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder={isConference ? t.conferencesSearchPlaceholder : t.searchPlaceholder}
                  className="w-full bg-transparent text-sm font-medium text-gray-900 dark:text-gray-100 placeholder:text-gray-400 focus:outline-none"
                />
                {searchInput && (
                  <button
                    type="button"
                    aria-label={t.clearSearch}
                    onClick={() => {
                      setSearchInput("");
                      if (appliedSearch) {
                        setAppliedSearch("");
                        setPageNumber(1);
                        syncUrlAndFetch({
                          search: "",
                          sectorSlug,
                          country,
                          city,
                          year,
                          temporalStatus,
                          isFeatured,
                          pageNumber: 1,
                        });
                      }
                    }}
                    className="ms-1 p-1.5 text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
                  >
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                )}
              </div>

              <button
                ref={filtersButtonRef}
                type="button"
                onClick={() => setSheetOpen(true)}
                aria-expanded={sheetOpen}
                aria-controls="mobile-filter-sheet"
                data-testid="mobile-filters-button"
                className="relative h-12 min-w-[44px] px-3.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-[#1a1b1e] text-gray-800 dark:text-gray-100 font-bold text-xs flex items-center justify-center gap-1.5 shadow-xs hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
              >
                <svg className="w-4 h-4 text-gray-600 dark:text-gray-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" />
                </svg>
                <span>{t.filtersBtn}</span>
                {activeDropdownFiltersCount > 0 && (
                  <span
                    data-testid="mobile-filters-badge"
                    className="inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-brand-600 text-white text-[10px] font-extrabold leading-none"
                  >
                    {activeDropdownFiltersCount}
                  </span>
                )}
              </button>
            </form>

            {/* Single horizontally scrollable status chips row with edge fade */}
            <div className="relative -mx-4 px-4">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 start-0 w-4 bg-gradient-to-r rtl:bg-gradient-to-l from-white dark:from-[#121316] to-transparent z-10"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 end-0 w-6 bg-gradient-to-l rtl:bg-gradient-to-r from-white dark:from-[#121316] to-transparent z-10"
              />
              <div
                role="group"
                aria-label={t.allStatus}
                data-testid="mobile-status-chips"
                className="flex items-center gap-2 overflow-x-auto flex-nowrap py-0.5 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
              >
                <button
                  type="button"
                  aria-pressed={temporalStatus === undefined}
                  onClick={() => handleStatusClick(undefined)}
                  className={`shrink-0 whitespace-nowrap rounded-full px-3.5 py-2 text-xs font-bold border transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 ${
                    temporalStatus === undefined
                      ? "bg-[#111315] text-white border-[#111315] dark:bg-white dark:text-gray-900 dark:border-white"
                      : "bg-white text-gray-700 border-gray-200 dark:bg-gray-900 dark:text-gray-300 dark:border-gray-700"
                  }`}
                >
                  {t.allStatus}
                </button>

                <button
                  type="button"
                  aria-pressed={temporalStatus === 0}
                  onClick={() => handleStatusClick(0)}
                  className={`shrink-0 whitespace-nowrap inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-bold border transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 ${
                    temporalStatus === 0
                      ? "bg-brand-50 text-brand-700 border-brand-300 dark:bg-brand-950/50 dark:text-brand-300 dark:border-brand-700"
                      : "bg-white text-gray-700 border-gray-200 dark:bg-gray-900 dark:text-gray-300 dark:border-gray-700"
                  }`}
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-brand-500" />
                  <span>{t.upcoming}</span>
                </button>

                <button
                  type="button"
                  aria-pressed={temporalStatus === 1}
                  onClick={() => handleStatusClick(1)}
                  className={`shrink-0 whitespace-nowrap inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-bold border transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 ${
                    temporalStatus === 1
                      ? "bg-emerald-50 text-emerald-700 border-emerald-300 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-700"
                      : "bg-white text-gray-700 border-gray-200 dark:bg-gray-900 dark:text-gray-300 dark:border-gray-700"
                  }`}
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  <span>{t.ongoing}</span>
                </button>

                <button
                  type="button"
                  aria-pressed={temporalStatus === 2}
                  onClick={() => handleStatusClick(2)}
                  className={`shrink-0 whitespace-nowrap inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-bold border transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 ${
                    temporalStatus === 2
                      ? "bg-gray-200 text-gray-900 border-gray-300 dark:bg-gray-700 dark:text-white dark:border-gray-600"
                      : "bg-white text-gray-700 border-gray-200 dark:bg-gray-900 dark:text-gray-300 dark:border-gray-700"
                  }`}
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-gray-400" />
                  <span>{t.past}</span>
                </button>

                <button
                  type="button"
                  aria-pressed={isFeatured}
                  onClick={handleFeaturedToggle}
                  className={`shrink-0 whitespace-nowrap inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-bold border transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 ${
                    isFeatured
                      ? "bg-[#111315] text-white border-[#111315] dark:bg-brand-600 dark:text-white dark:border-brand-600"
                      : "bg-white text-gray-700 border-gray-200 dark:bg-gray-900 dark:text-gray-300 dark:border-gray-700"
                  }`}
                >
                  <span>★</span>
                  <span>{t.featuredOnly}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Sentinel for desktop sticky shadow */}
      <div ref={stickySentinelRef} className="hidden md:block h-px w-full pointer-events-none" aria-hidden="true" />

      {/* DESKTOP & TABLET (>= 768px): Compact Sticky Horizontal Filter Bar */}
      <div
        data-testid="desktop-sticky-filter-bar"
        className={`hidden md:block sticky top-20 z-30 bg-white/95 dark:bg-[#121316]/95 backdrop-blur-md border-b border-gray-200/80 dark:border-gray-800/80 transition-shadow ${
          isSticky ? "shadow-md shadow-gray-200/50 dark:shadow-black/50" : ""
        }`}
      >
        <form onSubmit={handleApplySubmit} className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 space-y-2">
          {/* Compact Primary Row (<= 72px at desktop) */}
          <div className="flex flex-wrap lg:flex-nowrap items-center gap-2">
            {/* Search */}
            <div className="min-w-[200px] flex-1 h-11 px-3 bg-gray-50 hover:bg-gray-100/90 dark:bg-[#1a1b1e] dark:hover:bg-[#202226] rounded-xl border border-gray-200/70 dark:border-gray-800/80 focus-within:ring-2 focus-within:ring-brand-500/20 focus-within:border-brand-500/60 transition-all flex items-center">
              <svg
                className="w-3.5 h-3.5 text-gray-400 shrink-0 me-2 pointer-events-none"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M21 21l-4.35-4.35M17 11a6 6 0 11-12 0 6 6 0 0112 0z"
                />
              </svg>
              <label htmlFor="exhibitions-search-input" className="sr-only">
                {t.searchLabel}
              </label>
              <input
                id="exhibitions-search-input"
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder={isConference ? t.conferencesSearchPlaceholder : t.searchPlaceholder}
                className="w-full bg-transparent text-xs font-bold text-gray-800 dark:text-gray-100 placeholder:font-medium placeholder:text-gray-400 focus:outline-none"
              />
            </div>

            {/* Sector */}
            <div className="min-w-[140px] flex-1 lg:flex-initial lg:w-44">
              <CustomDropdown
                label={t.sectorLabel}
                value={sectorSlug}
                onChange={(val) => {
                  setSectorSlug(val);
                  setPageNumber(1);
                  syncUrlAndFetch({
                    search: appliedSearch,
                    sectorSlug: val,
                    country,
                    city,
                    year,
                    temporalStatus,
                    isFeatured,
                    pageNumber: 1,
                  });
                }}
                options={effectiveSectorDropdownOptions}
                placeholder={t.allSectors}
                dir={dir as "rtl" | "ltr"}
                className="[&>button]:py-1.5 [&>button]:h-11"
              />
            </div>

            {/* Country */}
            <div className="min-w-[130px] flex-1 lg:flex-initial lg:w-40">
              <CustomDropdown
                label={t.countryLabel}
                value={country}
                onChange={(val) => {
                  setCountry(val);
                  setCity("");
                  setPageNumber(1);
                  syncUrlAndFetch({
                    search: appliedSearch,
                    sectorSlug,
                    country: val,
                    city: "",
                    year,
                    temporalStatus,
                    isFeatured,
                    pageNumber: 1,
                  });
                }}
                options={countryDropdownOptions}
                placeholder={t.allCountries}
                dir={dir as "rtl" | "ltr"}
                className="[&>button]:py-1.5 [&>button]:h-11"
              />
            </div>

            {/* City */}
            <div className="min-w-[130px] flex-1 lg:flex-initial lg:w-40">
              <CustomDropdown
                label={t.cityLabel}
                value={city}
                onChange={(val) => {
                  setCity(val);
                  setPageNumber(1);
                  syncUrlAndFetch({
                    search: appliedSearch,
                    sectorSlug,
                    country,
                    city: val,
                    year,
                    temporalStatus,
                    isFeatured,
                    pageNumber: 1,
                  });
                }}
                options={cityDropdownOptions}
                placeholder={t.allCities}
                dir={dir as "rtl" | "ltr"}
                className="[&>button]:py-1.5 [&>button]:h-11"
              />
            </div>

            {/* Year (only if options exist) */}
            {showYearFilter && (
              <div className="min-w-[110px] flex-1 lg:flex-initial lg:w-32">
                <CustomDropdown
                  label={t.yearLabel}
                  value={year}
                  onChange={(val) => {
                    setYear(val);
                    setPageNumber(1);
                    syncUrlAndFetch({
                      search: appliedSearch,
                      sectorSlug,
                      country,
                      city,
                      year: val,
                      temporalStatus,
                      isFeatured,
                      pageNumber: 1,
                    });
                  }}
                  options={yearDropdownOptions}
                  placeholder={t.allYears}
                  dir={dir as "rtl" | "ltr"}
                  className="[&>button]:py-1.5 [&>button]:h-11"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="h-11 inline-flex items-center justify-center rounded-xl bg-brand-600 hover:bg-brand-700 disabled:opacity-60 px-4 text-xs font-bold text-white shadow-xs transition-colors cursor-pointer shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
            >
              {t.applyFilter}
            </button>
          </div>

          {/* Compact Status Pills Row */}
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              aria-pressed={temporalStatus === undefined}
              onClick={() => handleStatusClick(undefined)}
              className={`rounded-full px-3 py-1 text-[11px] font-bold border transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 ${
                temporalStatus === undefined
                  ? "bg-[#111315] text-white border-[#111315] dark:bg-white dark:text-gray-900 dark:border-white"
                  : "bg-white text-gray-700 border-gray-200 hover:border-gray-300 dark:bg-gray-900 dark:text-gray-300 dark:border-gray-700"
              }`}
            >
              {t.allStatus}
            </button>

            <button
              type="button"
              aria-pressed={temporalStatus === 0}
              onClick={() => handleStatusClick(0)}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold border transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 ${
                temporalStatus === 0
                  ? "bg-brand-50 text-brand-700 border-brand-300 dark:bg-brand-950/50 dark:text-brand-300 dark:border-brand-700"
                  : "bg-white text-gray-700 border-gray-200 hover:border-gray-300 dark:bg-gray-900 dark:text-gray-300 dark:border-gray-700"
              }`}
            >
              <span className="h-1.5 w-1.5 rounded-full bg-brand-500" />
              <span>{t.upcoming}</span>
            </button>

            <button
              type="button"
              aria-pressed={temporalStatus === 1}
              onClick={() => handleStatusClick(1)}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold border transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 ${
                temporalStatus === 1
                  ? "bg-emerald-50 text-emerald-700 border-emerald-300 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-700"
                  : "bg-white text-gray-700 border-gray-200 hover:border-gray-300 dark:bg-gray-900 dark:text-gray-300 dark:border-gray-700"
              }`}
            >
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              <span>{t.ongoing}</span>
            </button>

            <button
              type="button"
              aria-pressed={temporalStatus === 2}
              onClick={() => handleStatusClick(2)}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold border transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 ${
                temporalStatus === 2
                  ? "bg-gray-200 text-gray-900 border-gray-300 dark:bg-gray-700 dark:text-white dark:border-gray-600"
                  : "bg-white text-gray-700 border-gray-200 hover:border-gray-300 dark:bg-gray-900 dark:text-gray-300 dark:border-gray-700"
              }`}
            >
              <span className="h-1.5 w-1.5 rounded-full bg-gray-400" />
              <span>{t.past}</span>
            </button>

            <button
              type="button"
              aria-pressed={isFeatured}
              onClick={handleFeaturedToggle}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold border transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 ${
                isFeatured
                  ? "bg-[#111315] text-white border-[#111315] dark:bg-brand-600 dark:text-white dark:border-brand-600"
                  : "bg-white text-gray-700 border-gray-200 hover:border-gray-300 dark:bg-gray-900 dark:text-gray-300 dark:border-gray-700"
              }`}
            >
              <span>★</span>
              <span>{t.featuredOnly}</span>
            </button>
          </div>
        </form>
      </div>

      {/* Main Results */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 pb-20 md:py-6">
        {/* Active Filter Chips Row (only shown when filters are active) */}
        {hasActiveFilters && (
          <div
            data-testid="active-filter-chips"
            className="flex items-center gap-2 overflow-x-auto flex-nowrap md:flex-wrap pb-2 mb-3 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
          >
            {appliedSearch && (
              <button
                type="button"
                onClick={() => {
                  setSearchInput("");
                  setAppliedSearch("");
                  setPageNumber(1);
                  syncUrlAndFetch({ search: "", sectorSlug, country, city, year, temporalStatus, isFeatured, pageNumber: 1 });
                }}
                className="shrink-0 whitespace-nowrap inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-3 py-1.5 text-xs font-semibold text-brand-700 border border-brand-200 dark:bg-brand-950/40 dark:text-brand-300 dark:border-brand-900/50 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
              >
                <span>{t.chipSearch}: {appliedSearch}</span>
                <span aria-hidden="true">×</span>
              </button>
            )}

            {sectorSlug && (
              <button
                type="button"
                onClick={() => {
                  setSectorSlug("");
                  setPageNumber(1);
                  syncUrlAndFetch({ search: appliedSearch, sectorSlug: "", country, city, year, temporalStatus, isFeatured, pageNumber: 1 });
                }}
                className="shrink-0 whitespace-nowrap inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-3 py-1.5 text-xs font-semibold text-brand-700 border border-brand-200 dark:bg-brand-950/40 dark:text-brand-300 dark:border-brand-900/50 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
              >
                <span>{selectedSectorName}</span>
                <span aria-hidden="true">×</span>
              </button>
            )}

            {country && (
              <button
                type="button"
                onClick={() => {
                  setCountry("");
                  setCity("");
                  setPageNumber(1);
                  syncUrlAndFetch({ search: appliedSearch, sectorSlug, country: "", city: "", year, temporalStatus, isFeatured, pageNumber: 1 });
                }}
                className="shrink-0 whitespace-nowrap inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-3 py-1.5 text-xs font-semibold text-brand-700 border border-brand-200 dark:bg-brand-950/40 dark:text-brand-300 dark:border-brand-900/50 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
              >
                <span>{country}</span>
                <span aria-hidden="true">×</span>
              </button>
            )}

            {city && (
              <button
                type="button"
                onClick={() => {
                  setCity("");
                  setPageNumber(1);
                  syncUrlAndFetch({ search: appliedSearch, sectorSlug, country, city: "", year, temporalStatus, isFeatured, pageNumber: 1 });
                }}
                className="shrink-0 whitespace-nowrap inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-3 py-1.5 text-xs font-semibold text-brand-700 border border-brand-200 dark:bg-brand-950/40 dark:text-brand-300 dark:border-brand-900/50 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
              >
                <span>{city}</span>
                <span aria-hidden="true">×</span>
              </button>
            )}

            {year && (
              <button
                type="button"
                onClick={() => {
                  setYear("");
                  setPageNumber(1);
                  syncUrlAndFetch({ search: appliedSearch, sectorSlug, country, city, year: "", temporalStatus, isFeatured, pageNumber: 1 });
                }}
                className="shrink-0 whitespace-nowrap inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-3 py-1.5 text-xs font-semibold text-brand-700 border border-brand-200 dark:bg-brand-950/40 dark:text-brand-300 dark:border-brand-900/50 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
              >
                <span>{year}</span>
                <span aria-hidden="true">×</span>
              </button>
            )}

            {temporalStatus !== undefined && (
              <button
                type="button"
                onClick={() => handleStatusClick(undefined)}
                className="shrink-0 whitespace-nowrap inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-3 py-1.5 text-xs font-semibold text-brand-700 border border-brand-200 dark:bg-brand-950/40 dark:text-brand-300 dark:border-brand-900/50 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
              >
                <span>{getStatusMeta(temporalStatus).label}</span>
                <span aria-hidden="true">×</span>
              </button>
            )}

            {isFeatured && (
              <button
                type="button"
                onClick={() => handleFeaturedToggle()}
                className="shrink-0 whitespace-nowrap inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-3 py-1.5 text-xs font-semibold text-brand-700 border border-brand-200 dark:bg-brand-950/40 dark:text-brand-300 dark:border-brand-900/50 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
              >
                <span>★ {t.chipFeatured}</span>
                <span aria-hidden="true">×</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleClearAll}
              className="shrink-0 whitespace-nowrap text-xs font-bold text-brand-600 hover:text-brand-700 dark:text-brand-400 px-2 py-1.5 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
            >
              {t.clearAll}
            </button>
          </div>
        )}

        {/* Single-line Results Header (Count + Sort) */}
        <div className="flex items-center justify-between gap-2 mb-4 md:mb-5">
          <div className="flex items-center gap-2 min-w-0">
            <span
              aria-live="polite"
              data-testid="results-count-label"
              className="text-sm font-bold text-gray-900 dark:text-white truncate"
            >
              {isConference ? t.conferencesCountLabel(data.totalCount) : t.countLabel(data.totalCount)}
            </span>
            {data.totalPages > 1 && (
              <span className="hidden sm:inline text-xs font-medium text-gray-500 dark:text-gray-400">
                · {t.pageOf(data.pageNumber, data.totalPages)}
              </span>
            )}
          </div>

          <div className="w-36 sm:w-44 shrink-0">
            <CustomDropdown
              label={t.sortLabel}
              value={sortDirection}
              onChange={(val) => {
                const nextSort = val === "desc" ? "desc" : "asc";
                setSortDirection(nextSort);
                setPageNumber(1);
                syncUrlAndFetch({
                  search: appliedSearch,
                  sectorSlug,
                  country,
                  city,
                  year,
                  temporalStatus,
                  isFeatured,
                  sortDirection: nextSort,
                  pageNumber: 1,
                });
              }}
              options={sortDropdownOptions}
              dir={dir as "rtl" | "ltr"}
              className="[&>button]:py-1.5 [&>button]:h-10"
            />
          </div>
        </div>

        {errorMsg && (
          <div className="mb-6 rounded-2xl border border-red-200 bg-red-50 p-4 text-center text-sm font-medium text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300">
            {errorMsg}
          </div>
        )}

        {/* Exhibitions Grid */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-[#141518] overflow-hidden animate-pulse"
              >
                <div className="h-48 bg-gray-200 dark:bg-gray-800" />
                <div className="p-5 space-y-3">
                  <div className="h-3 w-24 rounded bg-gray-200 dark:bg-gray-800" />
                  <div className="h-5 w-3/4 rounded bg-gray-200 dark:bg-gray-800" />
                  <div className="h-4 w-full rounded bg-gray-200 dark:bg-gray-800" />
                  <div className="h-4 w-2/3 rounded bg-gray-200 dark:bg-gray-800" />
                </div>
              </div>
            ))}
          </div>
        ) : data.items.length === 0 ? (
          <div
            data-testid="empty-results-state"
            className="rounded-2xl border border-gray-200 bg-white p-10 sm:p-12 text-center shadow-sm dark:border-gray-800 dark:bg-[#141518]"
          >
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-50 text-brand-600 dark:bg-brand-950/50 dark:text-brand-400">
              <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M21 21l-4.35-4.35M17 11a6 6 0 11-12 0 6 6 0 0112 0z" />
              </svg>
            </div>
            <p className="text-base font-bold text-gray-900 dark:text-white">
              {isConference ? t.conferencesEmptyTitle : t.emptyTitle}
            </p>
            <p className="mt-1.5 text-sm text-gray-500 dark:text-gray-400 max-w-md mx-auto">
              {isConference ? t.conferencesEmptyDesc : t.emptyDesc}
            </p>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleClearAll}
                data-testid="empty-clear-filters-btn"
                className="mt-5 inline-flex items-center min-h-[44px] rounded-xl bg-brand-600 hover:bg-brand-700 px-5 py-2.5 text-xs font-bold text-white shadow-xs transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
              >
                {t.clearAllFilters}
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {data.items.map((expo) => {
              const statusMeta = getStatusMeta(expo.temporalStatus);
              const editionLabel = t.edition(expo.editionNumber, expo.editionYear);
              const expoCity = expo.city || expo.venueCity;
              const expoCountry = expo.country || expo.venueCountry;
              const locationParts = [expo.venueName, expoCity, expoCountry].filter(Boolean);
              const coverAlt =
                expo.venueName && expoCity && expo.venueName !== "N/A"
                  ? `${expo.name} — ${expo.venueName}, ${expoCity}`
                  : expoCity
                    ? `${expo.name} — ${expoCity}`
                    : expo.name;
              const firstSector =
                Array.isArray(expo.sectors) && expo.sectors.length > 0
                  ? typeof expo.sectors[0] === "string"
                    ? expo.sectors[0]
                    : expo.sectors[0].name
                  : null;

              return (
                <article
                  key={expo.id}
                  className="group rounded-2xl border border-gray-200/90 bg-white shadow-sm hover:shadow-md hover:border-brand-300/80 dark:border-gray-800 dark:bg-[#141518] dark:hover:border-brand-800/70 transition-all overflow-hidden flex flex-col"
                >
                  {/* Cover Image */}
                  <Link
                    href={`${basePath}/${expo.slug}`}
                    prefetch={false}
                    className="relative h-48 w-full bg-gray-100 dark:bg-gray-800 overflow-hidden block"
                  >
                    {expo.coverImageUrl ? (
                      <Image
                        src={resolveMediaUrl(expo.coverImageUrl)}
                        alt={coverAlt}
                        fill
                        className="object-cover group-hover:scale-105 transition-transform duration-300"
                        sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                      />
                    ) : (
                      <div className="flex items-center justify-center h-full text-xs font-medium text-gray-400">
                        {t.noCover}
                      </div>
                    )}

                    {/* Status Badge (Top Start) */}
                    <span
                      className={`absolute top-3 start-3 inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold shadow-xs backdrop-blur-xs ${statusMeta.cls}`}
                    >
                      <span className={`h-1.5 w-1.5 rounded-full ${statusMeta.dot}`} />
                      <span>{statusMeta.label}</span>
                    </span>

                    {/* Featured Badge (Top End) */}
                    {expo.isFeatured && (
                      <span className="absolute top-3 end-3 inline-flex items-center gap-1 rounded-full bg-[#111315]/90 px-2.5 py-1 text-[11px] font-bold text-white shadow-xs">
                        <span>★</span>
                        <span>{t.featuredBadge}</span>
                      </span>
                    )}
                  </Link>

                  {/* Card Body */}
                  <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                    <div className="space-y-2.5">
                      {editionLabel && (
                        <p className="text-[11px] font-semibold text-gray-500 dark:text-gray-400">
                          {editionLabel}
                        </p>
                      )}

                      <Link href={`${basePath}/${expo.slug}`} prefetch={false} className="block">
                        <h2 className="text-base sm:text-lg font-extrabold text-gray-900 group-hover:text-brand-600 dark:text-white dark:group-hover:text-brand-400 transition-colors line-clamp-2 leading-snug">
                          {expo.name}
                        </h2>
                      </Link>

                      <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400 line-clamp-2 leading-relaxed">
                        {expo.shortDescription || t.noDescription}
                      </p>

                      {/* Date & Location */}
                      <div className="pt-1 space-y-1.5 text-xs text-gray-600 dark:text-gray-400">
                        <div className="flex items-center gap-1.5">
                          <svg className="w-3.5 h-3.5 text-brand-500 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                          </svg>
                          <span className="truncate">{formatDateRange(expo.startDate, expo.endDate, currentLocale)}</span>
                        </div>
                        {locationParts.length > 0 && (
                          <div className="flex items-center gap-1.5">
                            <svg className="w-3.5 h-3.5 text-brand-500 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                            </svg>
                            <span className="truncate">{locationParts.join(" · ")}</span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Footer: Sector pill + Details link */}
                    <div className="pt-3 border-t border-gray-100 dark:border-gray-800 flex items-center justify-between gap-2">
                      {firstSector ? (
                        <span className="inline-flex items-center rounded-full bg-gray-100 px-2.5 py-1 text-[11px] font-medium text-gray-700 dark:bg-gray-800 dark:text-gray-300 truncate max-w-[65%]">
                          {firstSector}
                        </span>
                      ) : (
                        <span />
                      )}

                      <Link
                        href={`${basePath}/${expo.slug}`}
                        prefetch={false}
                        className="inline-flex items-center gap-1 text-xs font-bold text-brand-600 hover:text-brand-700 dark:text-brand-400 shrink-0"
                      >
                        <span>{t.details}</span>
                        <span>{isAr ? "←" : "→"}</span>
                      </Link>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {/* Pagination */}
        {data.totalPages > 1 && (
          <nav
            aria-label="Pagination"
            className="mt-10 flex flex-wrap items-center justify-center gap-1.5 px-2"
          >
            {data.hasPreviousPage ? (
              <Link
                href={buildPageHref(data.pageNumber - 1)}
                prefetch={false}
                rel="prev"
                aria-label={isAr ? "الصفحة السابقة" : "Previous page"}
                scroll={false}
                onClick={(e) => handlePaginationLinkClick(e, data.pageNumber - 1)}
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-gray-200 bg-white text-sm font-bold text-gray-700 hover:bg-gray-50 dark:border-gray-800 dark:bg-[#141518] dark:text-gray-300"
              >
                {isAr ? "→" : "←"}
              </Link>
            ) : (
              <span
                aria-disabled="true"
                aria-label={isAr ? "الصفحة السابقة" : "Previous page"}
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-gray-200 bg-white text-sm font-bold text-gray-700 opacity-40 cursor-not-allowed dark:border-gray-800 dark:bg-[#141518] dark:text-gray-300"
              >
                {isAr ? "→" : "←"}
              </span>
            )}

            {getPaginationRange(data.pageNumber, data.totalPages, 1).map((token, idx) =>
              token === "ellipsis" ? (
                <span
                  key={`ellipsis-${idx}`}
                  aria-hidden="true"
                  className="px-1.5 text-sm font-bold text-gray-400 select-none"
                >
                  …
                </span>
              ) : (
                <Link
                  key={token}
                  href={buildPageHref(token)}
                  prefetch={false}
                  aria-current={token === data.pageNumber ? "page" : undefined}
                  scroll={false}
                  onClick={(e) => handlePaginationLinkClick(e, token)}
                  className={`inline-flex h-9 min-w-[36px] items-center justify-center px-2.5 rounded-lg text-sm font-bold transition-colors ${
                    token === data.pageNumber
                      ? "bg-brand-600 text-white shadow-xs"
                      : "border border-gray-200 bg-white text-gray-700 hover:bg-gray-50 dark:border-gray-800 dark:bg-[#141518] dark:text-gray-300"
                  }`}
                >
                  {token}
                </Link>
              )
            )}

            {data.hasNextPage ? (
              <Link
                href={buildPageHref(data.pageNumber + 1)}
                prefetch={false}
                rel="next"
                aria-label={isAr ? "الصفحة التالية" : "Next page"}
                scroll={false}
                onClick={(e) => handlePaginationLinkClick(e, data.pageNumber + 1)}
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-gray-200 bg-white text-sm font-bold text-gray-700 hover:bg-gray-50 dark:border-gray-800 dark:bg-[#141518] dark:text-gray-300"
              >
                {isAr ? "←" : "→"}
              </Link>
            ) : (
              <span
                aria-disabled="true"
                aria-label={isAr ? "الصفحة التالية" : "Next page"}
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-gray-200 bg-white text-sm font-bold text-gray-700 opacity-40 cursor-not-allowed dark:border-gray-800 dark:bg-[#141518] dark:text-gray-300"
              >
                {isAr ? "←" : "→"}
              </span>
            )}
          </nav>
        )}
      </main>

      {/* Mobile Bottom Sheet Modal for Dropdown Filters */}
      <FilterBottomSheet
        isOpen={sheetOpen}
        onClose={() => setSheetOpen(false)}
        onApply={handleApplyDraftFromSheet}
        triggerRef={filtersButtonRef}
        committedValues={{ sectorSlug, country, city, year }}
        committedSearch={appliedSearch}
        committedTemporalStatus={temporalStatus}
        committedIsFeatured={isFeatured}
        committedSortDirection={sortDirection}
        committedTotalCount={data.totalCount}
        eventType={eventType}
        locale={currentLocale}
        dir={dir as "rtl" | "ltr"}
        sectorOptions={effectiveSectorDropdownOptions}
        countryOptions={countryDropdownOptions}
        availableCitiesByCountry={availableCitiesByCountry}
        cityCountMap={cityCountMap}
        yearOptions={yearDropdownOptions}
        showYear={showYearFilter}
        labels={{
          title: t.filtersTitle,
          close: t.closeSheet,
          sectorLabel: t.sectorLabel,
          allSectors: t.allSectors,
          countryLabel: t.countryLabel,
          allCountries: t.allCountries,
          cityLabel: t.cityLabel,
          allCities: t.allCities,
          yearLabel: t.yearLabel,
          allYears: t.allYears,
          clearAll: t.clearAll,
          showResults: t.showResults,
          loadingCount: t.loadingCount,
        }}
      />
    </div>
  );
}
