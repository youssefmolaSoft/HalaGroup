"use client";

import React, { useEffect, useState, useCallback, useMemo } from "react";
import { Link } from "@/i18n/routing";
import { useLanguage } from "@/context/LanguageContext";
import { getAdminExhibitions } from "@/lib/api/admin/exhibitions";
import { getAdminVenues } from "@/lib/api/admin/venues";
import { getAccessToken } from "@/lib/api/auth";
import {
  publishExhibitionAction,
  archiveExhibitionAction,
  deleteExhibitionAction,
  seedExhibitionsAction,
} from "@/actions/exhibitions";
import { ApiError } from "@/lib/api/config";
import {
  AdminExhibitionListItem,
  ExhibitionStatus,
  PagedResult
} from "@/types/adminExhibitions";
import { Venue } from "@/types/entities";
import {
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableRow
} from "@/components/ui/table";
import Badge from "@/components/ui/badge/Badge";
import { CustomSelect } from "@/components/form/CustomSelect";
import { ConfirmModal } from "@/components/ui/modal/ConfirmModal";

export default function AdminExhibitionsPage() {
  const { language } = useLanguage();
  const isAr = language === "ar";

  // Data & State
  const [data, setData] = useState<PagedResult<AdminExhibitionListItem> | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [venues, setVenues] = useState<Venue[]>([]);

  // Server-Side Filter States
  const [search, setSearch] = useState<string>("");
  const [country, setCountry] = useState<string>("");
  const [city, setCity] = useState<string>("");
  const [statusFilter, setStatusFilter] = useState<number>(-1); // -1 = All
  const [startDate, setStartDate] = useState<string>("");
  const [endDate, setEndDate] = useState<string>("");

  // Server-Side Pagination States
  const [pageNumber, setPageNumber] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(10);

  // Action Loading
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);

  // Fetch Venues for Filter Options
  useEffect(() => {
    let isMounted = true;
    getAdminVenues(language)
      .then((res) => {
        if (isMounted && Array.isArray(res)) {
          setVenues(res);
        }
      })
      .catch(() => {});
    return () => {
      isMounted = false;
    };
  }, [language]);

  // Derived Country & City Options localized strictly to the current active language
  const countryOptions = useMemo(() => {
    const list: { value: string; label: string }[] = [
      { value: "", label: isAr ? "جميع الدول (الكل)" : "All Countries" },
    ];
    const uniqueCountries = new Set<string>();

    venues.forEach((v) => {
      // Pick translation for the current active language, fallback to v.country
      const trans = v.translations?.find((t) => t.locale === language);
      const countryName = (trans?.country || v.country || "").trim();
      const norm = countryName.toLowerCase();

      if (countryName && !uniqueCountries.has(norm)) {
        uniqueCountries.add(norm);
        list.push({ value: countryName, label: countryName });
      }
    });

    return list;
  }, [venues, language, isAr]);

  const cityOptions = useMemo(() => {
    const list: { value: string; label: string }[] = [
      { value: "", label: isAr ? "جميع المدن (الكل)" : "All Cities" },
    ];
    const uniqueCities = new Set<string>();

    venues.forEach((v) => {
      // If country is filtered, only consider venues that match this country
      if (country) {
        const transForCountry = v.translations?.find((t) => t.locale === language);
        const venueCountry = (transForCountry?.country || v.country || "").trim();
        const matchesCountry =
          venueCountry.toLowerCase().includes(country.toLowerCase()) ||
          v.translations?.some((t) => t.country?.toLowerCase().includes(country.toLowerCase()));

        if (!matchesCountry) return;
      }

      // Pick city translation for the current active language, fallback to v.city
      const trans = v.translations?.find((t) => t.locale === language);
      const cityName = (trans?.city || v.city || "").trim();
      const norm = cityName.toLowerCase();

      if (cityName && !uniqueCities.has(norm)) {
        uniqueCities.add(norm);
        list.push({ value: cityName, label: cityName });
      }
    });

    return list;
  }, [venues, country, language, isAr]);

  const statusOptions = useMemo(() => [
    { value: "-1", label: isAr ? "جميع الحالات (الكل)" : "All Statuses" },
    { value: String(ExhibitionStatus.Published), label: isAr ? "منشور (Published)" : "Published" },
    { value: String(ExhibitionStatus.Draft), label: isAr ? "مسودة (Draft)" : "Draft" },
    { value: String(ExhibitionStatus.Archived), label: isAr ? "مؤرشف (Archived)" : "Archived" },
  ], [isAr]);

  // Server-Side Data Fetch
  const fetchExhibitions = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await getAdminExhibitions(
        {
          pageNumber,
          pageSize,
          status: statusFilter === -1 ? undefined : statusFilter,
          search: search.trim() || undefined,
          country: country.trim() || undefined,
          city: city.trim() || undefined,
          startDate: startDate || undefined,
          endDate: endDate || undefined,
          lang: language,
        },
        language
      );
      setData(result);
    } catch (err: unknown) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError(
          isAr
            ? "فشل الاتصال بالخادم. يرجى التأكد من تشغيل الباك إند."
            : "Failed to connect to server."
        );
      }
    } finally {
      setLoading(false);
    }
  }, [
    pageNumber,
    pageSize,
    statusFilter,
    search,
    country,
    city,
    startDate,
    endDate,
    isAr,
    language,
  ]);

  useEffect(() => {
    fetchExhibitions();
  }, [fetchExhibitions]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPageNumber(1);
    fetchExhibitions();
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
      const res = await publishExhibitionAction(id, language, getAccessToken() || undefined);
      if (!res.success) {
        setError(
          res.error ||
            (isAr ? "حدث خطأ أثناء محاولة النشر." : "Failed to publish exhibition.")
        );
      } else {
        setSuccessMsg(
          isAr
            ? "تم نشر المعرض بنجاح وهو متاح للعامة الآن!"
            : "Exhibition published successfully!"
        );
        fetchExhibitions();
      }
    } catch {
      setError(
        isAr ? "حدث خطأ أثناء محاولة النشر." : "Failed to publish exhibition."
      );
    } finally {
      setActionLoadingId(null);
    }
  };

  const promptPublish = (id: string, name: string) => {
    setConfirmState({
      isOpen: true,
      title: isAr ? "تأكيد نشر المعرض" : "Confirm Publish",
      message: isAr
        ? `هل أنت متأكد من نشر المعرض: "${name}"؟ سيصبح متاحاً للجمهور في الموقع العام فوراً.`
        : `Are you sure you want to publish "${name}"? It will become publicly visible immediately.`,
      confirmText: isAr ? "نشر المعرض الآن" : "Publish Now",
      variant: "success",
      onConfirm: () => executePublish(id),
    });
  };

  const executeArchive = async (id: string) => {
    setActionLoadingId(id);
    setError(null);
    setSuccessMsg(null);
    try {
      const res = await archiveExhibitionAction(id, language, getAccessToken() || undefined);
      if (!res.success) {
        setError(
          res.error ||
            (isAr ? "حدث خطأ أثناء الأرشفة." : "Failed to archive exhibition.")
        );
      } else {
        setSuccessMsg(
          isAr ? "تم أرشفة المعرض بنجاح." : "Exhibition archived successfully."
        );
        fetchExhibitions();
      }
    } catch {
      setError(isAr ? "حدث خطأ أثناء الأرشفة." : "Failed to archive exhibition.");
    } finally {
      setActionLoadingId(null);
    }
  };

  const promptArchive = (id: string, name: string) => {
    setConfirmState({
      isOpen: true,
      title: isAr ? "تأكيد أرشفة المعرض" : "Confirm Archive",
      message: isAr
        ? `هل أنت متأكد من أرشفة المعرض: "${name}"؟ سيتم نقله للمؤرشفة وإخفاؤه من الموقع العام.`
        : `Are you sure you want to archive "${name}"? It will be hidden from the public site.`,
      confirmText: isAr ? "أرشفة المعرض" : "Archive",
      variant: "warning",
      onConfirm: () => executeArchive(id),
    });
  };

  const executeDelete = async (id: string) => {
    setActionLoadingId(id);
    setError(null);
    setSuccessMsg(null);
    try {
      const res = await deleteExhibitionAction(id, language, getAccessToken() || undefined);
      if (!res.success) {
        setError(
          res.error ||
            (isAr ? "حدث خطأ أثناء الحذف." : "Failed to delete exhibition.")
        );
      } else {
        setSuccessMsg(
          isAr ? "تم حذف المعرض بنجاح." : "Exhibition deleted successfully."
        );
        fetchExhibitions();
      }
    } catch {
      setError(isAr ? "حدث خطأ أثناء الحذف." : "Failed to delete exhibition.");
    } finally {
      setActionLoadingId(null);
    }
  };

  const promptDelete = (id: string, name: string) => {
    setConfirmState({
      isOpen: true,
      title: isAr ? "تحذير حذف المعرض نهائياً" : "Delete Exhibition Warning",
      message: isAr
        ? `تحذير: هل أنت متأكد من حذف المعرض: "${name}" نهائياً من قاعدة البيانات؟ لن يمكنك استعادته مجدداً.`
        : `Warning: Permanently delete "${name}"? This action cannot be undone.`,
      confirmText: isAr ? "حذف نهائي" : "Delete Permanently",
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
        setError(
          res.error ||
            (isAr ? "فشل تشغيل السيدر." : "Failed to seed database.")
        );
      } else {
        setSuccessMsg(
          isAr
            ? "تمت تهيئة البيانات التجريبية بنجاح!"
            : "Database seeded successfully!"
        );
        fetchExhibitions();
      }
    } catch {
      setError(isAr ? "فشل تشغيل السيدر." : "Failed to seed database.");
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status: ExhibitionStatus) => {
    switch (status) {
      case ExhibitionStatus.Published:
        return (
          <Badge variant="light" color="success">
            {isAr ? "منشور" : "Published"}
          </Badge>
        );
      case ExhibitionStatus.Draft:
        return (
          <Badge variant="light" color="warning">
            {isAr ? "مسودة" : "Draft"}
          </Badge>
        );
      case ExhibitionStatus.Archived:
        return (
          <Badge variant="light" color="error">
            {isAr ? "مؤرشف" : "Archived"}
          </Badge>
        );
      default:
        return <Badge variant="light" color="info">Unknown</Badge>;
    }
  };

  const hasActiveFilters = Boolean(
    search || country || city || statusFilter !== -1 || startDate || endDate
  );

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            {isAr ? "إدارة المعارض" : "Exhibitions Management"}
          </h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            {isAr
              ? "استعراض والتحكم في جميع معارض البوثات وترجماتها وحالات النشر وفلترتها بالكامل من الخادم."
              : "Manage, filter and publish global exhibitions server-side."}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={handleSeed}
            type="button"
            className="inline-flex items-center justify-center rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 shadow-sm hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700 transition-colors"
          >
            {isAr ? "إعادة ملء البيانات (Seed)" : "Seed Sample Data"}
          </button>

          <Link
            href="/admin/exhibitions/new"
            className="inline-flex items-center justify-center rounded-lg bg-brand-500 px-4 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-brand-600 transition-colors"
          >
            <span className="mr-2 text-lg leading-none">+</span>
            {isAr ? "إضافة معرض جديد" : "Add Exhibition"}
          </Link>
        </div>
      </div>

      {/* Alerts */}
      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800 dark:border-red-900/50 dark:bg-red-900/20 dark:text-red-300">
          <p className="font-semibold">{isAr ? "تنبيه خطأ:" : "Error:"}</p>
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
              {isAr ? "فلاتر البحث المتقدمة (Server-Side)" : "Advanced Filters (Server-Side)"}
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
              {isAr ? "إعادة ضبط الفلاتر" : "Reset Filters"}
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {/* 1. Name / Search */}
          <div>
            <label className="mb-1.5 block text-sm font-semibold text-gray-700 dark:text-gray-200">
              {isAr ? "الاسم (البحث بالاسم)" : "Exhibition Name"}
            </label>
            <form onSubmit={handleSearchSubmit} className="relative flex items-center">
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={isAr ? "ابحث بالاسم..." : "Search name..."}
                className="w-full rounded-lg border border-gray-300 bg-white py-2.5 px-3 text-sm sm:text-[15px] text-gray-900 placeholder-gray-400 focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
              />
              <button
                type="submit"
                className="absolute left-1.5 rtl:left-1.5 rtl:right-auto ltr:right-1.5 ltr:left-auto rounded-md bg-brand-500 px-3 py-1.5 text-xs sm:text-sm font-medium text-white hover:bg-brand-600 transition-colors"
              >
                {isAr ? "بحث" : "Go"}
              </button>
            </form>
          </div>

          {/* 2. Country Selector */}
          <div>
            <label className="mb-1.5 block text-sm font-semibold text-gray-700 dark:text-gray-200">
              {isAr ? "الدولة" : "Country"}
            </label>
            <CustomSelect
              options={countryOptions}
              value={country}
              onChange={(val) => {
                setCountry(val);
                setCity(""); // Reset city when country changes
                setPageNumber(1);
              }}
              placeholder={isAr ? "اختر الدولة..." : "Select Country..."}
              searchable={true}
              searchPlaceholder={isAr ? "ابحث عن الدولة..." : "Search country..."}
            />
          </div>

          {/* 3. City Selector */}
          <div>
            <label className="mb-1.5 block text-sm font-semibold text-gray-700 dark:text-gray-200">
              {isAr ? "المدينة" : "City"}
            </label>
            <CustomSelect
              options={cityOptions}
              value={city}
              onChange={(val) => {
                setCity(val);
                setPageNumber(1);
              }}
              placeholder={isAr ? "اختر المدينة..." : "Select City..."}
              searchable={true}
              searchPlaceholder={isAr ? "ابحث عن المدينة..." : "Search city..."}
            />
          </div>

          {/* 4. Status Selector */}
          <div>
            <label className="mb-1.5 block text-sm font-semibold text-gray-700 dark:text-gray-200">
              {isAr ? "الحالة" : "Status"}
            </label>
            <CustomSelect
              options={statusOptions}
              value={String(statusFilter)}
              onChange={(val) => {
                setStatusFilter(Number(val));
                setPageNumber(1);
              }}
              placeholder={isAr ? "اختر الحالة..." : "Select Status..."}
            />
          </div>

          {/* 5. Date From */}
          <div>
            <label className="mb-1.5 block text-sm font-semibold text-gray-700 dark:text-gray-200">
              {isAr ? "من تاريخ" : "From Date"}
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

          {/* 6. Date To */}
          <div>
            <label className="mb-1.5 block text-sm font-semibold text-gray-700 dark:text-gray-200">
              {isAr ? "إلى تاريخ" : "To Date"}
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

      {/* Exhibitions Table Card */}
      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-900">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader className="bg-gray-50 dark:bg-gray-800/50">
              <TableRow>
                <TableCell isHeader className="py-3.5 px-4 text-start font-semibold text-gray-900 dark:text-white">
                  {isAr ? "المعرض والنسخة" : "Exhibition"}
                </TableCell>
                <TableCell isHeader className="py-3.5 px-4 text-start font-semibold text-gray-900 dark:text-white">
                  {isAr ? "المكان والدولة" : "Venue & Location"}
                </TableCell>
                <TableCell isHeader className="py-3.5 px-4 text-start font-semibold text-gray-900 dark:text-white">
                  {isAr ? "الفترة الزمنية" : "Dates"}
                </TableCell>
                <TableCell isHeader className="py-3.5 px-4 text-start font-semibold text-gray-900 dark:text-white">
                  {isAr ? "اللغات" : "Locales"}
                </TableCell>
                <TableCell isHeader className="py-3.5 px-4 text-start font-semibold text-gray-900 dark:text-white">
                  {isAr ? "الحالة" : "Status"}
                </TableCell>
                <TableCell isHeader className="py-3.5 px-4 text-end font-semibold text-gray-900 dark:text-white">
                  {isAr ? "الإجراءات" : "Actions"}
                </TableCell>
              </TableRow>
            </TableHeader>

            <TableBody className="divide-y divide-gray-200 dark:divide-gray-800">
              {loading ? (
                <TableRow>
                  <TableCell colSpan={6} className="py-12 text-center text-sm text-gray-500">
                    <div className="inline-block h-6 w-6 animate-spin rounded-full border-2 border-solid border-brand-500 border-r-transparent"></div>
                    <p className="mt-2">{isAr ? "جاري جلب البيانات من الخادم..." : "Loading exhibitions from server..."}</p>
                  </TableCell>
                </TableRow>
              ) : !data || data.items.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="py-12 text-center text-sm text-gray-500">
                    <p className="text-base font-semibold">{isAr ? "لا توجد معارض مطابقة" : "No exhibitions found"}</p>
                    <p className="mt-1">{isAr ? "جرب تغيير خيارات الفلترة أو أضف معرضاً جديداً." : "Try adjusting your filters or add a new exhibition."}</p>
                  </TableCell>
                </TableRow>
              ) : (
                data.items.map((item) => (
                  <TableRow key={item.id} className="hover:bg-gray-50/50 dark:hover:bg-gray-800/40">
                    {/* Name & Edition */}
                    <TableCell className="py-4 px-4">
                      <Link
                        href={`/admin/exhibitions/${item.id}`}
                        className="font-bold text-gray-900 hover:text-brand-600 dark:text-white dark:hover:text-brand-400 transition-colors block"
                      >
                        {item.defaultName}
                      </Link>
                      <div className="mt-0.5 flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
                        <span>{isAr ? `عام ${item.editionYear}` : `Year ${item.editionYear}`}</span>
                        {item.isFeatured && (
                          <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800 dark:bg-amber-900/30 dark:text-amber-400">
                            ★ {isAr ? "مميز (Hero)" : "Featured"}
                          </span>
                        )}
                      </div>
                    </TableCell>

                    {/* Venue & Location */}
                    <TableCell className="py-4 px-4 text-sm text-gray-600 dark:text-gray-300">
                      <div className="font-medium text-gray-900 dark:text-white">{item.venueName}</div>
                      {(item.venueCity || item.venueCountry) && (
                        <div className="mt-0.5 flex items-center gap-1 text-xs text-gray-500 dark:text-gray-400">
                          <span className="text-gray-400">📍</span>
                          <span>{[item.venueCity, item.venueCountry].filter(Boolean).join("، ")}</span>
                        </div>
                      )}
                    </TableCell>

                    {/* Dates */}
                    <TableCell className="py-4 px-4 text-sm text-gray-600 dark:text-gray-300">
                      <div>{item.startDate}</div>
                      <div className="text-xs text-gray-400">{isAr ? "إلى" : "to"} {item.endDate}</div>
                    </TableCell>

                    {/* Locales */}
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

                    {/* Status */}
                    <TableCell className="py-4 px-4">
                      {getStatusBadge(item.status)}
                    </TableCell>

                    {/* Actions */}
                    <TableCell className="py-4 px-4 text-end">
                      <div className="inline-flex items-center gap-2">
                        {/* Publish button if not published */}
                        {item.status !== ExhibitionStatus.Published && (
                          <button
                            onClick={() => promptPublish(item.id, item.defaultName)}
                            disabled={actionLoadingId === item.id}
                            className="rounded-md bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 disabled:opacity-50 dark:bg-emerald-950/40 dark:text-emerald-400"
                          >
                            {actionLoadingId === item.id ? "..." : (isAr ? "نشر" : "Publish")}
                          </button>
                        )}

                        {/* Archive button if published */}
                        {item.status === ExhibitionStatus.Published && (
                          <button
                            onClick={() => promptArchive(item.id, item.defaultName)}
                            disabled={actionLoadingId === item.id}
                            className="rounded-md bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-700 hover:bg-amber-100 disabled:opacity-50 dark:bg-amber-950/40 dark:text-amber-400"
                          >
                            {actionLoadingId === item.id ? "..." : (isAr ? "أرشفة" : "Archive")}
                          </button>
                        )}

                        {/* View link */}
                        <Link
                          href={`/admin/exhibitions/${item.id}`}
                          className="rounded-md bg-brand-50 px-2.5 py-1 text-xs font-semibold text-brand-700 hover:bg-brand-100 dark:bg-brand-950/40 dark:text-brand-400"
                        >
                          {isAr ? "عرض" : "View"}
                        </Link>

                        {/* Edit link */}
                        <Link
                          href={`/admin/exhibitions/${item.id}/edit`}
                          className="rounded-md bg-gray-100 px-2.5 py-1 text-xs font-semibold text-gray-700 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700"
                        >
                          {isAr ? "تعديل" : "Edit"}
                        </Link>

                        {/* Delete button */}
                        <button
                          onClick={() => promptDelete(item.id, item.defaultName)}
                          disabled={actionLoadingId === item.id}
                          className="rounded-md bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-50 dark:bg-rose-950/40 dark:text-rose-400"
                        >
                          {isAr ? "حذف" : "Delete"}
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
          {/* Summary & Page Size Selector */}
          <div className="flex flex-wrap items-center gap-4 text-xs text-gray-600 dark:text-gray-400">
            <div>
              {data && data.totalCount > 0 ? (
                isAr ? (
                  <span>
                    عرض <strong className="text-gray-900 dark:text-white">{(data.pageNumber - 1) * data.pageSize + 1}</strong> إلى{" "}
                    <strong className="text-gray-900 dark:text-white">{Math.min(data.pageNumber * data.pageSize, data.totalCount)}</strong> من أصل{" "}
                    <strong className="text-gray-900 dark:text-white">{data.totalCount}</strong> معرض
                  </span>
                ) : (
                  <span>
                    Showing <strong className="text-gray-900 dark:text-white">{(data.pageNumber - 1) * data.pageSize + 1}</strong> to{" "}
                    <strong className="text-gray-900 dark:text-white">{Math.min(data.pageNumber * data.pageSize, data.totalCount)}</strong> of{" "}
                    <strong className="text-gray-900 dark:text-white">{data.totalCount}</strong> exhibitions
                  </span>
                )
              ) : (
                <span>{isAr ? "إجمالي المعارض: 0" : "Total: 0"}</span>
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

          {/* Page Buttons & Navigation */}
          <div className="flex items-center gap-1 self-end sm:self-auto">
            {/* Previous Button */}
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

            {/* Page Number Buttons */}
            {data && data.totalPages > 0 && (
              <div className="flex items-center gap-1">
                {Array.from({ length: data.totalPages }, (_, i) => i + 1).map((num) => {
                  // If lots of pages, optionally limit visible pages or show all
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

            {/* Next Button */}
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

      {/* Custom Confirmation Popup Modal */}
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
        cancelText={isAr ? "إلغاء" : "Cancel"}
        variant={confirmState.variant}
        loading={Boolean(actionLoadingId)}
      />
    </div>
  );
}
