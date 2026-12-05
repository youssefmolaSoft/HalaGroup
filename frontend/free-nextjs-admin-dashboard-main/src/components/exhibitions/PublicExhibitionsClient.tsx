"use client";

import React, { useState, useEffect, useMemo, useCallback } from "react";
import { Link, useRouter, usePathname } from "@/i18n/routing";
import Image from "next/image";
import { useLanguage } from "@/context/LanguageContext";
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
    clearAll: "مسح الكل",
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
    clearAll: "Clear All",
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
    clearAll: "Tümünü Temizle",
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
  const router = useRouter();
  const pathname = usePathname();
  const currentLocale = (language || propLocale || "ar") as "ar" | "en" | "tr";
  const t = LABELS[currentLocale] || LABELS.ar;
  const isAr = currentLocale === "ar" || dir === "rtl";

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
        ...sectorOptionsWithCounts.map((s) => ({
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
      ...availableCountries.map((c) => {
        const cnt = countryCounts?.[c];
        return { value: c, label: cnt ? `${c} (${cnt})` : c };
      }),
    ],
    [availableCountries, countryCounts, t.allCountries]
  );

  const cityDropdownOptions: DropdownOption[] = useMemo(
    () => [
      { value: "", label: t.allCities },
      ...cityOptions.map((c) => {
        const cnt = cityCountMap.get(c.toLowerCase());
        return { value: c, label: cnt ? `${c} (${cnt})` : c };
      }),
    ],
    [cityOptions, cityCountMap, t.allCities]
  );

  const yearDropdownOptions: DropdownOption[] = useMemo(
    () => [
      { value: "", label: t.allYears },
      ...availableYears.map((y) => {
        const cnt = yearCounts?.[y];
        return { value: String(y), label: cnt ? `${y} (${cnt})` : String(y) };
      }),
    ],
    [availableYears, yearCounts, t.allYears]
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
    }) => {
      setLoading(true);
      setErrorMsg(null);

      const activeSort = next.sortDirection ?? sortDirection;
      const query = new URLSearchParams();
      if (next.search?.trim()) query.set("search", next.search.trim());
      if (next.sectorSlug) query.set("sector", next.sectorSlug);
      if (next.country) query.set("country", next.country);
      if (next.city) query.set("city", next.city);
      if (next.year) query.set("year", next.year);
      if (next.temporalStatus !== undefined) query.set("temporalStatus", String(next.temporalStatus));
      if (next.isFeatured) query.set("isFeatured", "true");
      if (activeSort === "desc") query.set("sort", "desc");
      if (next.pageNumber && next.pageNumber > 1) query.set("page", String(next.pageNumber));

      const qs = query.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });

      const apiParams: PublicExhibitionFilterParams = {
        type: eventType,
        pageNumber: next.pageNumber || 1,
        pageSize: 9,
        search: next.search?.trim() || undefined,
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
        setData(res);
      } catch {
        setErrorMsg(isConference ? t.conferencesErrorLoad : t.errorLoad);
      } finally {
        setLoading(false);
      }
    },
    [currentLocale, eventType, isConference, pathname, router, sortDirection, t.conferencesErrorLoad, t.errorLoad]
  );

  // Re-fetch when locale switches client-side
  useEffect(() => {
    setData(initialData);
  }, [initialData]);

  const handleApplySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setAppliedSearch(searchInput);
    setPageNumber(1);
    syncUrlAndFetch({
      search: searchInput,
      sectorSlug,
      country,
      city,
      year,
      temporalStatus,
      isFeatured,
      pageNumber: 1,
    });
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
      search: searchInput,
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
      search: searchInput,
      sectorSlug,
      country,
      city,
      year,
      temporalStatus,
      isFeatured: next,
      pageNumber: 1,
    });
  };

  const handlePageChange = (nextPage: number) => {
    if (nextPage < 1 || nextPage > (data.totalPages || 1) || nextPage === pageNumber) return;
    setPageNumber(nextPage);
    syncUrlAndFetch({
      search: appliedSearch,
      sectorSlug,
      country,
      city,
      year,
      temporalStatus,
      isFeatured,
      pageNumber: nextPage,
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
      {/* Top Header + Filter Section */}
      <section className="relative bg-gradient-to-b from-white via-[#fdf8f8] to-[#f8f9fa] dark:from-[#121316] dark:via-[#101114] dark:to-[#0c0d0e] border-b border-gray-200/70 dark:border-gray-800/70 pt-6 pb-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Breadcrumb */}
          <nav className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400 mb-4">
            <Link href="/" className="hover:text-brand-500 transition-colors">
              {t.home}
            </Link>
            <span>/</span>
            <span className="font-semibold text-gray-800 dark:text-gray-200">
              {isConference ? t.conferences : t.exhibitions}
            </span>
          </nav>

          {/* Heading */}
          <div className="mb-6">
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-gray-900 dark:text-white">
              {t.titlePrefix}{" "}
              <span className="text-brand-600 dark:text-brand-500">
                {isConference ? t.conferencesHighlight : t.titleHighlight}
              </span>
            </h1>
            <p className="mt-1.5 text-sm text-gray-600 dark:text-gray-400">
              {isConference ? t.conferencesSubtitle : t.subtitle}
            </p>
          </div>

          {/* Filter Card */}
          <form
            onSubmit={handleApplySubmit}
            className="rounded-2xl border border-gray-200/90 bg-white p-4 sm:p-5 shadow-sm dark:border-gray-800 dark:bg-[#141518] space-y-4"
          >
            {/* Row 1: Search + Custom Dropdowns */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-stretch">
              {/* Search */}
              <div className="lg:col-span-4">
                <div className="h-full px-3 py-2 bg-gray-50 hover:bg-gray-100/90 dark:bg-[#1a1b1e] dark:hover:bg-[#202226] rounded-xl border border-gray-100 dark:border-gray-800/80 focus-within:ring-2 focus-within:ring-brand-500/20 focus-within:border-brand-500/60 transition-all flex flex-col justify-center">
                  <label
                    htmlFor="exhibitions-search-input"
                    className="text-[10px] text-gray-400 font-medium leading-tight select-none"
                  >
                    {t.searchLabel}
                  </label>
                  <div className="relative flex items-center mt-0.5">
                    <svg
                      className="w-3.5 h-3.5 text-gray-400 shrink-0 me-2 pointer-events-none"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M21 21l-4.35-4.35M17 11a6 6 0 11-12 0 6 6 0 0112 0z"
                      />
                    </svg>
                    <input
                      id="exhibitions-search-input"
                      type="text"
                      value={searchInput}
                      onChange={(e) => setSearchInput(e.target.value)}
                      placeholder={isConference ? t.conferencesSearchPlaceholder : t.searchPlaceholder}
                      className="w-full bg-transparent text-xs font-bold text-gray-800 dark:text-gray-100 placeholder:font-medium placeholder:text-gray-400 focus:outline-none leading-snug"
                    />
                  </div>
                </div>
              </div>

              {/* Sector */}
              <div className="lg:col-span-2">
                <CustomDropdown
                  label={t.sectorLabel}
                  value={sectorSlug}
                  onChange={(val) => {
                    setSectorSlug(val);
                    setPageNumber(1);
                    syncUrlAndFetch({
                      search: searchInput,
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
                />
              </div>

              {/* Country */}
              <div className="lg:col-span-2">
                <CustomDropdown
                  label={t.countryLabel}
                  value={country}
                  onChange={(val) => {
                    setCountry(val);
                    setCity("");
                    setPageNumber(1);
                    syncUrlAndFetch({
                      search: searchInput,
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
                />
              </div>

              {/* City */}
              <div className="lg:col-span-2">
                <CustomDropdown
                  label={t.cityLabel}
                  value={city}
                  onChange={(val) => {
                    setCity(val);
                    setPageNumber(1);
                    syncUrlAndFetch({
                      search: searchInput,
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
                />
              </div>

              {/* Year */}
              <div className="lg:col-span-2">
                <CustomDropdown
                  label={t.yearLabel}
                  value={year}
                  onChange={(val) => {
                    setYear(val);
                    setPageNumber(1);
                    syncUrlAndFetch({
                      search: searchInput,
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
                />
              </div>
            </div>

            {/* Row 2: Status Pills + Featured Toggle + Apply Button */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleStatusClick(undefined)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-bold border transition-colors ${
                    temporalStatus === undefined
                      ? "bg-[#111315] text-white border-[#111315] dark:bg-white dark:text-gray-900 dark:border-white"
                      : "bg-white text-gray-700 border-gray-200 hover:border-gray-300 dark:bg-gray-900 dark:text-gray-300 dark:border-gray-700"
                  }`}
                >
                  {t.allStatus}
                </button>

                <button
                  type="button"
                  onClick={() => handleStatusClick(0)}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold border transition-colors ${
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
                  onClick={() => handleStatusClick(1)}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold border transition-colors ${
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
                  onClick={() => handleStatusClick(2)}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold border transition-colors ${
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
                  onClick={handleFeaturedToggle}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold border transition-colors ${
                    isFeatured
                      ? "bg-[#111315] text-white border-[#111315] dark:bg-brand-600 dark:text-white dark:border-brand-600"
                      : "bg-white text-gray-700 border-gray-200 hover:border-gray-300 dark:bg-gray-900 dark:text-gray-300 dark:border-gray-700"
                  }`}
                >
                  <span>★</span>
                  <span>{t.featuredOnly}</span>
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <div className="w-44">
                  <CustomDropdown
                    label={t.sortLabel}
                    value={sortDirection}
                    onChange={(val) => {
                      const nextSort = val === "desc" ? "desc" : "asc";
                      setSortDirection(nextSort);
                      setPageNumber(1);
                      syncUrlAndFetch({
                        search: searchInput,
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
                  />
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="inline-flex items-center justify-center rounded-xl bg-brand-600 hover:bg-brand-700 disabled:opacity-60 px-5 py-2.5 text-xs sm:text-sm font-bold text-white shadow-sm transition-colors cursor-pointer"
                >
                  {t.applyFilter}
                </button>
              </div>
            </div>
          </form>
        </div>
      </section>

      {/* Main Results */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Results Summary + Active Filter Chips */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-bold text-gray-900 dark:text-white">
              {isConference ? t.conferencesCountLabel(data.totalCount) : t.countLabel(data.totalCount)}
            </span>

            {appliedSearch && (
              <button
                type="button"
                onClick={() => {
                  setSearchInput("");
                  setAppliedSearch("");
                  setPageNumber(1);
                  syncUrlAndFetch({ search: "", sectorSlug, country, city, year, temporalStatus, isFeatured, pageNumber: 1 });
                }}
                className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700 border border-brand-200 dark:bg-brand-950/40 dark:text-brand-300 dark:border-brand-900/50"
              >
                <span>{t.chipSearch}: {appliedSearch}</span>
                <span>×</span>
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
                className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700 border border-brand-200 dark:bg-brand-950/40 dark:text-brand-300 dark:border-brand-900/50"
              >
                <span>{t.chipSector}: {selectedSectorName}</span>
                <span>×</span>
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
                className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700 border border-brand-200 dark:bg-brand-950/40 dark:text-brand-300 dark:border-brand-900/50"
              >
                <span>{t.chipCountry}: {country}</span>
                <span>×</span>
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
                className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700 border border-brand-200 dark:bg-brand-950/40 dark:text-brand-300 dark:border-brand-900/50"
              >
                <span>{t.chipCity}: {city}</span>
                <span>×</span>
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
                className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700 border border-brand-200 dark:bg-brand-950/40 dark:text-brand-300 dark:border-brand-900/50"
              >
                <span>{t.chipYear}: {year}</span>
                <span>×</span>
              </button>
            )}

            {temporalStatus !== undefined && (
              <button
                type="button"
                onClick={() => handleStatusClick(undefined)}
                className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700 border border-brand-200 dark:bg-brand-950/40 dark:text-brand-300 dark:border-brand-900/50"
              >
                <span>{getStatusMeta(temporalStatus).label}</span>
                <span>×</span>
              </button>
            )}

            {isFeatured && (
              <button
                type="button"
                onClick={() => handleFeaturedToggle()}
                className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700 border border-brand-200 dark:bg-brand-950/40 dark:text-brand-300 dark:border-brand-900/50"
              >
                <span>★ {t.chipFeatured}</span>
                <span>×</span>
              </button>
            )}

            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleClearAll}
                className="text-xs font-bold text-brand-600 hover:text-brand-700 dark:text-brand-400 px-2 py-1"
              >
                {t.clearAll}
              </button>
            )}
          </div>

          {data.totalPages > 0 && (
            <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
              {t.pageOf(data.pageNumber, data.totalPages)}
            </span>
          )}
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
          <div className="rounded-2xl border border-gray-200 bg-white p-12 text-center shadow-sm dark:border-gray-800 dark:bg-[#141518]">
            <p className="text-base font-bold text-gray-900 dark:text-white">
              {isConference ? t.conferencesEmptyTitle : t.emptyTitle}
            </p>
            <p className="mt-1.5 text-sm text-gray-500 dark:text-gray-400">
              {isConference ? t.conferencesEmptyDesc : t.emptyDesc}
            </p>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleClearAll}
                className="mt-4 inline-flex items-center rounded-xl bg-brand-600 hover:bg-brand-700 px-4 py-2 text-xs font-bold text-white transition-colors"
              >
                {t.clearAll}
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
                    className="relative h-48 w-full bg-gray-100 dark:bg-gray-800 overflow-hidden block"
                  >
                    {expo.coverImageUrl ? (
                      <Image
                        src={resolveMediaUrl(expo.coverImageUrl)}
                        alt={expo.name}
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

                      <Link href={`${basePath}/${expo.slug}`} className="block">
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
          <nav aria-label="Pagination" className="mt-10 flex items-center justify-center gap-1.5">
            <button
              type="button"
              disabled={!data.hasPreviousPage}
              onClick={() => handlePageChange(pageNumber - 1)}
              className="h-9 w-9 rounded-lg border border-gray-200 bg-white text-sm font-bold text-gray-700 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed dark:border-gray-800 dark:bg-[#141518] dark:text-gray-300"
            >
              {isAr ? "→" : "←"}
            </button>

            {Array.from({ length: data.totalPages }, (_, i) => i + 1).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => handlePageChange(p)}
                className={`h-9 min-w-[36px] px-2.5 rounded-lg text-sm font-bold transition-colors ${
                  p === data.pageNumber
                    ? "bg-brand-600 text-white shadow-xs"
                    : "border border-gray-200 bg-white text-gray-700 hover:bg-gray-50 dark:border-gray-800 dark:bg-[#141518] dark:text-gray-300"
                }`}
              >
                {p}
              </button>
            ))}

            <button
              type="button"
              disabled={!data.hasNextPage}
              onClick={() => handlePageChange(pageNumber + 1)}
              className="h-9 w-9 rounded-lg border border-gray-200 bg-white text-sm font-bold text-gray-700 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed dark:border-gray-800 dark:bg-[#141518] dark:text-gray-300"
            >
              {isAr ? "←" : "→"}
            </button>
          </nav>
        )}
      </main>
    </div>
  );
}
