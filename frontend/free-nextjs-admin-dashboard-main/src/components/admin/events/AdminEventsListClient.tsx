"use client";

import React, { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { Link } from "@/i18n/routing";
import { useTranslations } from "next-intl";
import { useLanguage } from "@/context/LanguageContext";
import { getAdminExhibitions } from "@/lib/api/admin/exhibitions";
import { getAdminVenues } from "@/lib/api/admin/venues";
import { getAdminSectors } from "@/lib/api/admin/sectors";
import { getAccessToken } from "@/lib/api/auth";
import { ApiError } from "@/lib/api/config";
import {
  AdminExhibitionListItem,
  ExhibitionStatus,
  ExhibitionType,
  PagedResult,
} from "@/types/adminExhibitions";
import { Sector, Venue } from "@/types/entities";
import {
  publishExhibitionAction,
  archiveExhibitionAction,
  deleteExhibitionAction,
  seedExhibitionsAction,
} from "@/actions/exhibitions";
import {
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import Badge from "@/components/ui/badge/Badge";
import { ConfirmModal } from "@/components/ui/modal/ConfirmModal";
import CustomSelect from "@/components/form/CustomSelect";
import { matchesSearch, searchTokens, serverSearchQuery } from "@/lib/utils/search";

interface AdminEventsListClientProps {
  eventType: ExhibitionType;
}

export function AdminEventsListClient({ eventType }: AdminEventsListClientProps) {
  const isConference = eventType === ExhibitionType.Conference;
  const basePath = isConference ? "/admin/conferences" : "/admin/exhibitions";
  const t = useTranslations("adminEvents");
  const typeKey = isConference ? "conference" : "exhibition";

  const { language } = useLanguage();
  const isAr = language === "ar";

  const [data, setData] = useState<PagedResult<AdminExhibitionListItem> | null>(null);
  const [venues, setVenues] = useState<Venue[]>([]);
  const [sectors, setSectors] = useState<Sector[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);

  // Filter States
  const [pageNumber, setPageNumber] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(10);
  const [search, setSearch] = useState<string>("");
  const [appliedSearch, setAppliedSearch] = useState("");
  const latestRequest = useRef(0);
  const [sectorId, setSectorId] = useState<string>("");
  const [country, setCountry] = useState<string>("");
  const [city, setCity] = useState<string>("");
  const [statusFilter, setStatusFilter] = useState<number>(-1);
  const [startDate, setStartDate] = useState<string>("");
  const [endDate, setEndDate] = useState<string>("");

  useEffect(() => {
    let isMounted = true;
    Promise.all([
      getAdminVenues(language).catch(() => []),
      getAdminSectors(language).catch(() => []),
    ]).then(([vRes, sRes]) => {
      if (!isMounted) return;
      if (Array.isArray(vRes)) setVenues(vRes);
      if (Array.isArray(sRes)) setSectors(sRes);
    });
    return () => {
      isMounted = false;
    };
  }, [language]);

  const sectorOptions = useMemo(() => {
    const list: { value: string; label: string }[] = [
      { value: "", label: t("common.allSectors") },
    ];
    sectors.forEach((s) => {
      list.push({ value: s.id, label: s.name });
    });
    return list;
  }, [sectors, t]);

  const countryOptions = useMemo(() => {
    const list: { value: string; label: string }[] = [
      { value: "", label: t("common.allCountries") },
    ];
    const uniqueCountries = new Set<string>();

    venues.forEach((v) => {
      const trans = v.translations?.find((tr) => tr.locale === language);
      const countryName = (trans?.country || v.country || "").trim();
      const norm = countryName.toLowerCase();

      if (countryName && !uniqueCountries.has(norm)) {
        uniqueCountries.add(norm);
        list.push({ value: countryName, label: countryName });
      }
    });

    return list;
  }, [venues, language, t]);

  const cityOptions = useMemo(() => {
    const list: { value: string; label: string }[] = [
      { value: "", label: t("common.allCities") },
    ];
    const uniqueCities = new Set<string>();
    const countryTokens = searchTokens(country);

    venues.forEach((v) => {
      if (country) {
        const transForCountry = v.translations?.find((tr) => tr.locale === language);
        const venueCountry = (transForCountry?.country || v.country || "").trim();
        const matchesCountry = [venueCountry, ...(v.translations?.map((tr) => tr.country) ?? [])]
          .some((name) => matchesSearch(countryTokens, name));

        if (!matchesCountry) return;
      }

      const trans = v.translations?.find((tr) => tr.locale === language);
      const cityName = (trans?.city || v.city || "").trim();
      const norm = cityName.toLowerCase();

      if (cityName && !uniqueCities.has(norm)) {
        uniqueCities.add(norm);
        list.push({ value: cityName, label: cityName });
      }
    });

    return list;
  }, [venues, country, language, t]);

  const statusOptions = useMemo(
    () => [
      { value: "-1", label: t("common.allStatuses") },
      { value: String(ExhibitionStatus.Published), label: t("common.published") },
      { value: String(ExhibitionStatus.Draft), label: t("common.draft") },
      { value: String(ExhibitionStatus.Archived), label: t("common.archived") },
    ],
    [t]
  );

  const fetchEvents = useCallback(async () => {
    const request = ++latestRequest.current;
    setLoading(true);
    setError(null);
    try {
      const result = await getAdminExhibitions(
        {
          type: eventType,
          sectorId: sectorId || undefined,
          pageNumber,
          pageSize,
          status: statusFilter === -1 ? undefined : statusFilter,
          search: appliedSearch || undefined,
          country: country.trim() || undefined,
          city: city.trim() || undefined,
          startDate: startDate || undefined,
          endDate: endDate || undefined,
          lang: language,
        },
        language
      );
      if (request === latestRequest.current) setData(result);
    } catch (err: unknown) {
      if (request !== latestRequest.current) return;
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError(t("common.serverError"));
      }
    } finally {
      if (request === latestRequest.current) setLoading(false);
    }
  }, [
    eventType,
    sectorId,
    pageNumber,
    pageSize,
    statusFilter,
    appliedSearch,
    country,
    city,
    startDate,
    endDate,
    language,
    t,
  ]);

  useEffect(() => {
    fetchEvents();
  }, [fetchEvents]);

  useEffect(() => {
    if (search.trim() && search.trim().length < 2) return;
    const next = serverSearchQuery(search);
    if (next === appliedSearch) return;
    const timer = window.setTimeout(() => {
      setPageNumber(1);
      setAppliedSearch(next);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [search, appliedSearch]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (search.trim() && search.trim().length < 2) return;
    const next = serverSearchQuery(search);
    if (next === appliedSearch && pageNumber === 1) return;
    setPageNumber(1);
    setAppliedSearch(next);
  };

  const [confirmState, setConfirmState] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    confirmText: string;
    variant: "danger" | "warning" | "success" | "primary";
    onConfirm: () => Promise<void>;
  }>({
    isOpen: false,
    title: "",
    message: "",
    confirmText: "",
    variant: "primary",
    onConfirm: async () => {},
  });

  const closeConfirm = () => {
    setConfirmState((prev) => ({ ...prev, isOpen: false }));
  };

  const handleResetFilters = () => {
    setSearch("");
    setAppliedSearch("");
    setSectorId("");
    setCountry("");
    setCity("");
    setStatusFilter(-1);
    setStartDate("");
    setEndDate("");
    setPageNumber(1);
  };

  const executePublish = async (id: string) => {
    setActionLoadingId(id);
    setError(null);
    setSuccessMsg(null);
    try {
      const res = await publishExhibitionAction(id, language, getAccessToken() || undefined, eventType);
      if (!res.success) {
        setError(res.error || t("common.unexpectedError"));
      } else {
        setSuccessMsg(t(`${typeKey}.publishSuccess`));
        fetchEvents();
      }
    } catch {
      setError(t("common.unexpectedError"));
    } finally {
      setActionLoadingId(null);
    }
  };

  const promptPublish = (id: string, name: string) => {
    setConfirmState({
      isOpen: true,
      title: t(`${typeKey}.confirmPublishTitle`),
      message: t(`${typeKey}.confirmPublishMsg`, { name }),
      confirmText: t(`${typeKey}.confirmPublishAction`),
      variant: "success",
      onConfirm: () => executePublish(id),
    });
  };

  const executeArchive = async (id: string) => {
    setActionLoadingId(id);
    setError(null);
    setSuccessMsg(null);
    try {
      const res = await archiveExhibitionAction(id, language, getAccessToken() || undefined, eventType);
      if (!res.success) {
        setError(res.error || t("common.unexpectedError"));
      } else {
        setSuccessMsg(t(`${typeKey}.archiveSuccess`));
        fetchEvents();
      }
    } catch {
      setError(t("common.unexpectedError"));
    } finally {
      setActionLoadingId(null);
    }
  };

  const promptArchive = (id: string, name: string) => {
    setConfirmState({
      isOpen: true,
      title: t(`${typeKey}.confirmArchiveTitle`),
      message: t(`${typeKey}.confirmArchiveMsg`, { name }),
      confirmText: t(`${typeKey}.confirmArchiveAction`),
      variant: "warning",
      onConfirm: () => executeArchive(id),
    });
  };

  const executeDelete = async (id: string) => {
    setActionLoadingId(id);
    setError(null);
    setSuccessMsg(null);
    try {
      const res = await deleteExhibitionAction(id, language, getAccessToken() || undefined, eventType);
      if (!res.success) {
        setError(res.error || t("common.unexpectedError"));
      } else {
        setSuccessMsg(t(`${typeKey}.deleteSuccess`));
        fetchEvents();
      }
    } catch {
      setError(t("common.unexpectedError"));
    } finally {
      setActionLoadingId(null);
    }
  };

  const promptDelete = (id: string, name: string) => {
    setConfirmState({
      isOpen: true,
      title: t(`${typeKey}.confirmDeleteTitle`),
      message: t(`${typeKey}.confirmDeleteMsg`, { name }),
      confirmText: t("common.deletePermanent"),
      variant: "danger",
      onConfirm: () => executeDelete(id),
    });
  };

  const handleSeed = async () => {
    setLoading(true);
    setError(null);
    setSuccessMsg(null);
    try {
      const res = await seedExhibitionsAction(language, getAccessToken() || undefined);
      if (!res.success) {
        setError(res.error || t("common.seedFailed"));
      } else {
        setSuccessMsg(t("common.seedSuccess"));
        fetchEvents();
      }
    } catch {
      setError(t("common.seedFailed"));
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status: ExhibitionStatus) => {
    switch (status) {
      case ExhibitionStatus.Published:
        return (
          <Badge variant="light" color="success">
            {t("common.published")}
          </Badge>
        );
      case ExhibitionStatus.Draft:
        return (
          <Badge variant="light" color="warning">
            {t("common.draft")}
          </Badge>
        );
      case ExhibitionStatus.Archived:
        return (
          <Badge variant="light" color="error">
            {t("common.archived")}
          </Badge>
        );
      default:
        return <Badge variant="light" color="info">Unknown</Badge>;
    }
  };

  const hasActiveFilters = Boolean(
    search || sectorId || country || city || statusFilter !== -1 || startDate || endDate
  );

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
              {t(`${typeKey}.title`)}
            </h1>
            <span className="inline-flex items-center rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-semibold text-brand-700 border border-brand-200 dark:bg-brand-950/40 dark:text-brand-300 dark:border-brand-800/60">
              {t(`typeBadge.${typeKey}`)}
            </span>
          </div>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            {t(`${typeKey}.subtitle`)}
          </p>
        </div>

        <div className="flex items-center gap-3">
          {!isConference && (
            <button
              onClick={handleSeed}
              type="button"
              className="inline-flex items-center justify-center rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 shadow-sm hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700 transition-colors"
            >
              {t("common.seedBtn")}
            </button>
          )}

          <Link
            href={`${basePath}/new`}
            className="inline-flex items-center justify-center rounded-lg bg-brand-500 px-4 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-brand-600 transition-colors"
          >
            <span className="me-2 text-lg leading-none">+</span>
            {t(`${typeKey}.addNew`)}
          </Link>
        </div>
      </div>

      {/* Alerts */}
      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800 dark:border-red-900/50 dark:bg-red-900/20 dark:text-red-300">
          <p className="font-semibold">{t("common.errorHeading")}</p>
          <p>{error}</p>
        </div>
      )}

      {successMsg && (
        <div className="rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-800 dark:border-green-900/50 dark:bg-green-900/20 dark:text-green-300">
          <p>{successMsg}</p>
        </div>
      )}

      {/* Advanced Filters Card */}
      <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900">
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-gray-100 pb-3 dark:border-gray-800">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-brand-50 text-brand-600 dark:bg-brand-950/40 dark:text-brand-400">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" />
              </svg>
            </span>
            <h2 className="text-sm font-semibold text-gray-900 dark:text-white">
              {t("common.filtersHeading")}
            </h2>
          </div>

          {hasActiveFilters && (
            <button
              onClick={handleResetFilters}
              type="button"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-600 hover:text-rose-700 dark:text-rose-400 dark:hover:text-rose-300 transition-colors"
            >
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
              </svg>
              {t("common.resetFilters")}
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {/* 1. Name / Search */}
          <div>
            <label className="mb-1.5 block text-sm font-semibold text-gray-700 dark:text-gray-200">
              {t(`${typeKey}.nameSearchLabel`)}
            </label>
            <form onSubmit={handleSearchSubmit} className="relative flex items-center">
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t("common.searchPlaceholder")}
                className="w-full rounded-lg border border-gray-300 bg-white py-2.5 px-3 text-sm sm:text-[15px] text-gray-900 placeholder-gray-400 focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
              />
              <button
                type="submit"
                className="absolute rtl:left-1.5 rtl:right-auto ltr:right-1.5 ltr:left-auto rounded-md bg-brand-500 px-3 py-1.5 text-xs sm:text-sm font-medium text-white hover:bg-brand-600 transition-colors"
              >
                {t("common.searchBtn")}
              </button>
            </form>
          </div>

          {/* 2. Status Selector (Published / Draft / Archived) */}
          <div>
            <label className="mb-1.5 block text-sm font-semibold text-gray-700 dark:text-gray-200">
              {t("common.status")}
            </label>
            <CustomSelect
              options={statusOptions}
              value={String(statusFilter)}
              onChange={(val) => {
                setStatusFilter(Number(val));
                setPageNumber(1);
              }}
              placeholder={t("common.selectStatus")}
            />
          </div>

          {/* 3. Sector Selector */}
          <div>
            <label className="mb-1.5 block text-sm font-semibold text-gray-700 dark:text-gray-200">
              {t("common.sector")}
            </label>
            <CustomSelect
              options={sectorOptions}
              value={sectorId}
              onChange={(val) => {
                setSectorId(val);
                setPageNumber(1);
              }}
              placeholder={t("common.selectSector")}
              searchable={true}
              searchPlaceholder={t("common.searchSector")}
            />
          </div>

          {/* 4. City Selector */}
          <div>
            <label className="mb-1.5 block text-sm font-semibold text-gray-700 dark:text-gray-200">
              {t("common.city")}
            </label>
            <CustomSelect
              options={cityOptions}
              value={city}
              onChange={(val) => {
                setCity(val);
                setPageNumber(1);
              }}
              placeholder={t("common.selectCity")}
              searchable={true}
              searchPlaceholder={t("common.searchCity")}
            />
          </div>

          {/* 5. Country Selector */}
          <div>
            <label className="mb-1.5 block text-sm font-semibold text-gray-700 dark:text-gray-200">
              {t("common.country")}
            </label>
            <CustomSelect
              options={countryOptions}
              value={country}
              onChange={(val) => {
                setCountry(val);
                setCity("");
                setPageNumber(1);
              }}
              placeholder={t("common.selectCountry")}
              searchable={true}
              searchPlaceholder={t("common.searchCountry")}
            />
          </div>

          {/* 6. Date From */}
          <div>
            <label className="mb-1.5 block text-sm font-semibold text-gray-700 dark:text-gray-200">
              {t("common.dateFrom")}
            </label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => {
                setStartDate(e.target.value);
                setPageNumber(1);
              }}
              className="w-full rounded-lg border border-gray-300 bg-white py-2 px-3 text-sm sm:text-[15px] text-gray-900 focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
            />
          </div>

          {/* 7. Date To */}
          <div>
            <label className="mb-1.5 block text-sm font-semibold text-gray-700 dark:text-gray-200">
              {t("common.dateTo")}
            </label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => {
                setEndDate(e.target.value);
                setPageNumber(1);
              }}
              className="w-full rounded-lg border border-gray-300 bg-white py-2 px-3 text-sm sm:text-[15px] text-gray-900 focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
            />
          </div>
        </div>
      </div>

      {/* Table Card */}
      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-900">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader className="bg-gray-50 dark:bg-gray-800/50">
              <TableRow>
                <TableCell isHeader className="py-3.5 px-4 text-start font-semibold text-gray-900 dark:text-white">
                  {t(`${typeKey}.colTitle`)}
                </TableCell>
                <TableCell isHeader className="py-3.5 px-4 text-start font-semibold text-gray-900 dark:text-white">
                  {t("common.colVenue")}
                </TableCell>
                <TableCell isHeader className="py-3.5 px-4 text-start font-semibold text-gray-900 dark:text-white">
                  {t("common.colDates")}
                </TableCell>
                <TableCell isHeader className="py-3.5 px-4 text-start font-semibold text-gray-900 dark:text-white">
                  {t("common.colLocales")}
                </TableCell>
                <TableCell isHeader className="py-3.5 px-4 text-start font-semibold text-gray-900 dark:text-white">
                  {t("common.colStatus")}
                </TableCell>
                <TableCell isHeader className="py-3.5 px-4 text-end font-semibold text-gray-900 dark:text-white">
                  {t("common.colActions")}
                </TableCell>
              </TableRow>
            </TableHeader>

            <TableBody className="divide-y divide-gray-200 dark:divide-gray-800">
              {loading ? (
                <TableRow>
                  <TableCell colSpan={6} className="py-12 text-center text-sm text-gray-500">
                    <div className="inline-block h-6 w-6 animate-spin rounded-full border-2 border-solid border-brand-500 border-r-transparent"></div>
                    <p className="mt-2">{t("common.loadingList")}</p>
                  </TableCell>
                </TableRow>
              ) : !data || data.items.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="py-12 text-center text-sm text-gray-500">
                    <p className="text-base font-semibold">{t(`${typeKey}.emptyTitle`)}</p>
                    <p className="mt-1">{t(`${typeKey}.emptySubtitle`)}</p>
                  </TableCell>
                </TableRow>
              ) : (
                data.items.map((item) => (
                  <TableRow key={item.id} className="hover:bg-gray-50/50 dark:hover:bg-gray-800/40">
                    <TableCell className="py-4 px-4">
                      <Link
                        href={`${basePath}/${item.id}`}
                        className="font-bold text-gray-900 hover:text-brand-600 dark:text-white dark:hover:text-brand-400 transition-colors block"
                      >
                        {item.defaultName}
                      </Link>
                      <div className="mt-0.5 flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
                        <span>{t("common.yearPrefix")} {item.editionYear}</span>
                        {item.isFeatured && (
                          <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800 dark:bg-amber-900/30 dark:text-amber-400">
                            ★ {t("common.featuredPill")}
                          </span>
                        )}
                      </div>
                    </TableCell>

                    <TableCell className="py-4 px-4 text-sm text-gray-600 dark:text-gray-300">
                      <div className="font-medium text-gray-900 dark:text-white">{item.venueName}</div>
                      {(item.venueCity || item.venueCountry) && (
                        <div className="mt-0.5 flex items-center gap-1 text-xs text-gray-500 dark:text-gray-400">
                          <span className="text-gray-400">📍</span>
                          <span>{[item.venueCity, item.venueCountry].filter(Boolean).join("، ")}</span>
                        </div>
                      )}
                    </TableCell>

                    <TableCell className="py-4 px-4 text-sm text-gray-600 dark:text-gray-300">
                      <div>{item.startDate}</div>
                      <div className="text-xs text-gray-400">{t("common.to")} {item.endDate}</div>
                    </TableCell>

                    <TableCell className="py-4 px-4">
                      <div className="flex items-center gap-1">
                        {["ar", "en", "tr"].map((loc) => {
                          const hasLocale = item.locales.includes(loc);
                          return (
                            <span
                              key={loc}
                              className={`rounded px-1.5 py-0.5 text-[11px] font-bold uppercase ${
                                hasLocale
                                  ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                                  : "bg-gray-100 text-gray-400 dark:bg-gray-800 dark:text-gray-600"
                              }`}
                            >
                              {loc}
                            </span>
                          );
                        })}
                      </div>
                    </TableCell>

                    <TableCell className="py-4 px-4">
                      {getStatusBadge(item.status)}
                    </TableCell>

                    <TableCell className="py-4 px-4 text-end">
                      <div className="inline-flex items-center gap-2">
                        {item.status !== ExhibitionStatus.Published && (
                          <button
                            onClick={() => promptPublish(item.id, item.defaultName)}
                            disabled={actionLoadingId === item.id}
                            className="rounded-md bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 disabled:opacity-50 dark:bg-emerald-950/40 dark:text-emerald-400"
                          >
                            {actionLoadingId === item.id ? "..." : t("common.publish")}
                          </button>
                        )}

                        {item.status === ExhibitionStatus.Published && (
                          <button
                            onClick={() => promptArchive(item.id, item.defaultName)}
                            disabled={actionLoadingId === item.id}
                            className="rounded-md bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-700 hover:bg-amber-100 disabled:opacity-50 dark:bg-amber-950/40 dark:text-amber-400"
                          >
                            {actionLoadingId === item.id ? "..." : t("common.archive")}
                          </button>
                        )}

                        <Link
                          href={`${basePath}/${item.id}`}
                          className="rounded-md bg-brand-50 px-2.5 py-1 text-xs font-semibold text-brand-700 hover:bg-brand-100 dark:bg-brand-950/40 dark:text-brand-400"
                        >
                          {t("common.view")}
                        </Link>

                        <Link
                          href={`${basePath}/${item.id}/edit`}
                          className="rounded-md bg-gray-100 px-2.5 py-1 text-xs font-semibold text-gray-700 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700"
                        >
                          {t("common.edit")}
                        </Link>

                        <button
                          onClick={() => promptDelete(item.id, item.defaultName)}
                          disabled={actionLoadingId === item.id}
                          className="rounded-md bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-50 dark:bg-rose-950/40 dark:text-rose-400"
                        >
                          {t("common.delete")}
                        </button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>

        {/* Full Server-Side Pagination Controls */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-t border-gray-200 px-4 py-3.5 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-800/30">
          <div className="flex flex-wrap items-center gap-4 text-xs text-gray-600 dark:text-gray-400">
            <div>
              {data && data.totalCount > 0 ? (
                isAr ? (
                  <span>
                    عرض <strong className="text-gray-900 dark:text-white">{(data.pageNumber - 1) * data.pageSize + 1}</strong> إلى{" "}
                    <strong className="text-gray-900 dark:text-white">{Math.min(data.pageNumber * data.pageSize, data.totalCount)}</strong> من أصل{" "}
                    <strong className="text-gray-900 dark:text-white">{data.totalCount}</strong> {t(`${typeKey}.plural`)}
                  </span>
                ) : (
                  <span>
                    Showing <strong className="text-gray-900 dark:text-white">{(data.pageNumber - 1) * data.pageSize + 1}</strong> to{" "}
                    <strong className="text-gray-900 dark:text-white">{Math.min(data.pageNumber * data.pageSize, data.totalCount)}</strong> of{" "}
                    <strong className="text-gray-900 dark:text-white">{data.totalCount}</strong> {t(`${typeKey}.plural`)}
                  </span>
                )
              ) : (
                <span>0 {t(`${typeKey}.plural`)}</span>
              )}
            </div>

            <div className="flex items-center gap-1.5">
              <span>{isAr ? "عدد العناصر في الصفحة:" : "Page size:"}</span>
              <select
                value={pageSize}
                onChange={(e) => {
                  setPageSize(Number(e.target.value));
                  setPageNumber(1);
                }}
                className="rounded-md border border-gray-300 bg-white py-1 px-2 text-xs font-medium text-gray-700 shadow-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
              >
                <option value={5}>5</option>
                <option value={10}>10</option>
                <option value={20}>20</option>
                <option value={50}>50</option>
              </select>
            </div>
          </div>

          <div className="flex items-center gap-1 self-end sm:self-auto">
            <button
              onClick={() => setPageNumber((p) => Math.max(p - 1, 1))}
              disabled={!data || !data.hasPreviousPage || loading}
              className="inline-flex items-center gap-1 rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 shadow-sm hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700 transition-colors"
            >
              <svg className="w-3.5 h-3.5 rtl:rotate-180" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7" />
              </svg>
              <span>{isAr ? "السابق" : "Previous"}</span>
            </button>

            {data && data.totalPages > 0 && (
              <div className="flex items-center gap-1">
                {Array.from({ length: data.totalPages }, (_, i) => i + 1).map((num) => {
                  const isCurrent = num === data.pageNumber;
                  return (
                    <button
                      key={num}
                      onClick={() => setPageNumber(num)}
                      disabled={loading}
                      className={`min-w-[32px] h-8 rounded-lg px-2 text-xs font-semibold transition-colors ${
                        isCurrent
                          ? "bg-brand-500 text-white shadow-sm"
                          : "border border-gray-300 bg-white text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700"
                      }`}
                    >
                      {num}
                    </button>
                  );
                })}
              </div>
            )}

            <button
              onClick={() => setPageNumber((p) => Math.min(p + 1, data?.totalPages || 1))}
              disabled={!data || !data.hasNextPage || loading}
              className="inline-flex items-center gap-1 rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 shadow-sm hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700 transition-colors"
            >
              <span>{isAr ? "التالي" : "Next"}</span>
              <svg className="w-3.5 h-3.5 rtl:rotate-180" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" />
              </svg>
            </button>
          </div>
        </div>
      </div>

      {/* Confirmation Popup Modal */}
      <ConfirmModal
        isOpen={confirmState.isOpen}
        onClose={closeConfirm}
        onConfirm={async () => {
          await confirmState.onConfirm();
          closeConfirm();
        }}
        title={confirmState.title}
        message={confirmState.message}
        confirmText={confirmState.confirmText}
        cancelText={t("common.cancel")}
        variant={confirmState.variant}
        loading={Boolean(actionLoadingId)}
      />
    </div>
  );
}
