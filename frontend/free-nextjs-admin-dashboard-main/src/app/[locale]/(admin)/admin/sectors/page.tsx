"use client";

import React, { useEffect, useState, useCallback, useMemo } from "react";
import { createPortal } from "react-dom";
import { useLanguage } from "@/context/LanguageContext";
import { getAdminSectors } from "@/lib/api/admin/sectors";
import { getAccessToken } from "@/lib/api/auth";
import {
  createSectorAction,
  updateSectorAction,
  deleteSectorAction,
} from "@/actions/sectors";
import { Sector, CreateSectorPayload, SectorTranslation } from "@/types/entities";
import { ConfirmModal } from "@/components/ui/modal/ConfirmModal";
import { FileUploadField } from "@/components/common/FileUploadField";
import { CustomSelect, CustomSelectOption } from "@/components/form/CustomSelect";
import { resolveMediaUrl } from "@/lib/api/admin/media";
import Image from "next/image";

export default function AdminSectorsPage() {
  const { language, dir } = useLanguage();
  const isAr = language === "ar" || dir === "rtl";

  // Raw Sectors List
  const [sectors, setSectors] = useState<Sector[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  // Modals state
  const [showAddModal, setShowAddModal] = useState(false);
  const [viewSector, setViewSector] = useState<Sector | null>(null);
  const [editSector, setEditSector] = useState<Sector | null>(null);
  const [activeViewTab, setActiveViewTab] = useState<"ar" | "en" | "tr">("ar");
  const [mounted, setMounted] = useState<boolean>(false);

  // Confirm Modal state
  const [confirmState, setConfirmState] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    confirmText?: string;
    variant: "danger" | "warning" | "success" | "primary";
    onConfirm: () => Promise<void>;
  }>({
    isOpen: false,
    title: "",
    message: "",
    variant: "danger",
    onConfirm: async () => {},
  });

  // Filter & Search states
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedLocaleFilter, setSelectedLocaleFilter] = useState("");

  // Pagination states
  const [pageSize, setPageSize] = useState<number>(10);
  const [currentPage, setCurrentPage] = useState<number>(1);

  // Form State (for both Add and Edit)
  const [formIconUrl, setFormIconUrl] = useState("");

  const [formArName, setFormArName] = useState("");
  const [formArSlug, setFormArSlug] = useState("");

  const [formEnName, setFormEnName] = useState("");
  const [formEnSlug, setFormEnSlug] = useState("");

  const [formTrName, setFormTrName] = useState("");
  const [formTrSlug, setFormTrSlug] = useState("");

  useEffect(() => {
    setMounted(true);
  }, []);

  // Lock body scroll and close on Escape
  useEffect(() => {
    const isAnyModalOpen = Boolean(viewSector || editSector || showAddModal);
    if (!isAnyModalOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !actionLoading) {
        setViewSector(null);
        setEditSector(null);
        setShowAddModal(false);
      }
    };

    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [viewSector, editSector, showAddModal, actionLoading]);

  const fetchSectors = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getAdminSectors(language);
      setSectors(data || []);
    } catch {
      setError(isAr ? "فشل تحميل القطاعات." : "Failed to load sectors.");
    } finally {
      setLoading(false);
    }
  }, [language, isAr]);

  useEffect(() => {
    fetchSectors();
  }, [fetchSectors]);

  // Filtered & Searched Sectors
  const filteredSectors = useMemo(() => {
    return sectors.filter((s) => {
      const locTrans = s.translations.find((t) => t.locale === language);
      const name = (locTrans?.name || s.name || "").toLowerCase();
      const slug = (locTrans?.slug || s.slug || "").toLowerCase();

      // Check all translations for search matching
      const allTransText = s.translations
        .map((t) => `${t.name} ${t.slug}`)
        .join(" ")
        .toLowerCase();

      // Locale Filter
      if (selectedLocaleFilter) {
        const hasLocale = s.translations.some(
          (t) => t.locale.toLowerCase() === selectedLocaleFilter.toLowerCase()
        );
        if (!hasLocale) return false;
      }

      // Search Filter
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase().trim();
        const matchesCurrent = name.includes(query) || slug.includes(query);
        const matchesAnyTrans = allTransText.includes(query);

        if (!matchesCurrent && !matchesAnyTrans) {
          return false;
        }
      }

      return true;
    });
  }, [sectors, language, selectedLocaleFilter, searchQuery]);

  // Reset page when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, selectedLocaleFilter, pageSize]);

  // Pagination calculation
  const totalCount = filteredSectors.length;
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  const validCurrentPage = Math.min(currentPage, totalPages);

  const paginatedSectors = useMemo(() => {
    const startIndex = (validCurrentPage - 1) * pageSize;
    return filteredSectors.slice(startIndex, startIndex + pageSize);
  }, [filteredSectors, validCurrentPage, pageSize]);

  const localeOptions: CustomSelectOption[] = useMemo(
    () => [
      { value: "", label: isAr ? "جميع اللغات (الكل)" : "All Locales" },
      { value: "ar", label: isAr ? "العربية (AR)" : "Arabic (AR)" },
      { value: "en", label: isAr ? "الإنجليزية (EN)" : "English (EN)" },
      { value: "tr", label: isAr ? "التركية (TR)" : "Turkish (TR)" },
    ],
    [isAr]
  );

  const resetFilters = () => {
    setSearchQuery("");
    setSelectedLocaleFilter("");
    setCurrentPage(1);
  };

  // Helper slug generator
  const slugify = (text: string) => {
    return text
      .toLowerCase()
      .trim()
      .replace(/[\s\W-]+/g, "-")
      .replace(/^-+|-+$/g, "");
  };

  // Open Edit Modal and prefill form
  const handleOpenEdit = (sector: Sector) => {
    setEditSector(sector);

    const arT = sector.translations.find((t) => t.locale === "ar");
    const enT = sector.translations.find((t) => t.locale === "en");
    const trT = sector.translations.find((t) => t.locale === "tr");

    setFormIconUrl(sector.iconUrl || "");

    setFormArName(arT?.name || sector.name || "");
    setFormArSlug(arT?.slug || sector.slug || "");

    setFormEnName(enT?.name || "");
    setFormEnSlug(enT?.slug || "");

    setFormTrName(trT?.name || "");
    setFormTrSlug(trT?.slug || "");
  };

  // Open Create Modal
  const handleOpenAdd = () => {
    setShowAddModal(true);
    setFormIconUrl("");

    setFormArName("");
    setFormArSlug("");

    setFormEnName("");
    setFormEnSlug("");

    setFormTrName("");
    setFormTrSlug("");
  };

  // Submit Create Sector
  const handleCreateSector = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formArName.trim() || !formArSlug.trim()) {
      setError(
        isAr
          ? "الاسم والرابط الدائم (Slug) باللغة العربية مطلوبان."
          : "Arabic name and slug are required."
      );
      return;
    }

    const translations: SectorTranslation[] = [
      {
        locale: "ar",
        name: formArName.trim(),
        slug: formArSlug.trim().toLowerCase(),
      },
    ];

    if (formEnName.trim()) {
      translations.push({
        locale: "en",
        name: formEnName.trim(),
        slug: (formEnSlug.trim() || slugify(formEnName)).toLowerCase(),
      });
    }

    if (formTrName.trim()) {
      translations.push({
        locale: "tr",
        name: formTrName.trim(),
        slug: (formTrSlug.trim() || slugify(formTrName)).toLowerCase(),
      });
    }

    const payload: CreateSectorPayload = {
      iconUrl: formIconUrl.trim() || undefined,
      translations,
    };

    setActionLoading(true);
    setError(null);
    setSuccessMsg(null);
    try {
      const res = await createSectorAction(payload, language, getAccessToken() || undefined);
      if (!res.success) {
        setError(
          res.error || (isAr ? "فشل إضافة القطاع." : "Failed to create sector.")
        );
      } else {
        setShowAddModal(false);
        setSuccessMsg(
          isAr ? "تمت إضافة القطاع بنجاح." : "Sector created successfully."
        );
        fetchSectors();
      }
    } catch {
      setError(isAr ? "حدث خطأ أثناء الإضافة." : "An error occurred.");
    } finally {
      setActionLoading(false);
    }
  };

  // Submit Update Sector
  const handleUpdateSector = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editSector) return;

    if (!formArName.trim() || !formArSlug.trim()) {
      setError(
        isAr
          ? "الاسم والرابط الدائم (Slug) باللغة العربية مطلوبان."
          : "Arabic name and slug are required."
      );
      return;
    }

    const translations: SectorTranslation[] = [
      {
        locale: "ar",
        name: formArName.trim(),
        slug: formArSlug.trim().toLowerCase(),
      },
    ];

    if (formEnName.trim()) {
      translations.push({
        locale: "en",
        name: formEnName.trim(),
        slug: (formEnSlug.trim() || slugify(formEnName)).toLowerCase(),
      });
    }

    if (formTrName.trim()) {
      translations.push({
        locale: "tr",
        name: formTrName.trim(),
        slug: (formTrSlug.trim() || slugify(formTrName)).toLowerCase(),
      });
    }

    const payload: CreateSectorPayload = {
      iconUrl: formIconUrl.trim() || undefined,
      translations,
    };

    setActionLoading(true);
    setError(null);
    setSuccessMsg(null);
    try {
      const res = await updateSectorAction(editSector.id, payload, language, getAccessToken() || undefined);
      if (!res.success) {
        setError(
          res.error || (isAr ? "فشل تحديث القطاع." : "Failed to update sector.")
        );
      } else {
        setEditSector(null);
        setSuccessMsg(
          isAr ? "تم تحديث بيانات القطاع بنجاح." : "Sector updated successfully."
        );
        fetchSectors();
      }
    } catch {
      setError(isAr ? "حدث خطأ أثناء التحديث." : "An error occurred.");
    } finally {
      setActionLoading(false);
    }
  };

  // Prompt Custom Delete Modal
  const promptDeleteSector = (id: string, name: string) => {
    setConfirmState({
      isOpen: true,
      title: isAr ? "تأكيد حذف القطاع" : "Confirm Delete Sector",
      message: isAr
        ? `هل أنت متأكد من حذف القطاع: "${name}" نهائياً؟ ملاحظة: قد يفشل الحذف إذا كان هناك معارض مرتبطة بهذا القطاع.`
        : `Are you sure you want to permanently delete "${name}"? Note: deletion will fail if there are exhibitions linked to this sector.`,
      confirmText: isAr ? "حذف القطاع" : "Delete Sector",
      variant: "danger",
      onConfirm: async () => {
        setActionLoading(true);
        setError(null);
        setSuccessMsg(null);
        try {
          const res = await deleteSectorAction(id, language, getAccessToken() || undefined);
          if (!res.success) {
            setError(
              res.error ||
                (isAr
                  ? "فشل الحذف. قد يكون القطاع مرتبطاً بمعارض قائمة."
                  : "Failed to delete sector. It may be linked to active exhibitions.")
            );
          } else {
            setSuccessMsg(
              isAr ? "تم حذف القطاع بنجاح." : "Sector deleted successfully."
            );
            fetchSectors();
          }
        } catch {
          setError(
            isAr ? "حدث خطأ غير متوقع أثناء الحذف." : "Failed to delete sector."
          );
        } finally {
          setActionLoading(false);
        }
      },
    });
  };

  const closeConfirm = () => {
    setConfirmState((prev) => ({ ...prev, isOpen: false }));
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            {isAr ? "إدارة القطاعات والتصنيفات (Sectors)" : "Sectors Management"}
          </h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
            {isAr
              ? "تصنيفات المعارض الصناعية والتجارية مع الأيقونات والترجمات"
              : "Industry sectors and classifications with icons and multi-language slugs"}
          </p>
        </div>

        <button
          onClick={handleOpenAdd}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-brand-500 hover:bg-brand-600 text-white font-bold text-sm shadow-sm transition-colors cursor-pointer"
        >
          <svg
            className="w-4 h-4"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
              d="M12 4v16m8-8H4"
            />
          </svg>
          <span>{isAr ? "إضافة قطاع جديد" : "Add New Sector"}</span>
        </button>
      </div>

      {/* Notifications */}
      {error && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm flex items-center justify-between">
          <div className="flex items-center gap-2">
            <svg
              className="w-5 h-5 flex-shrink-0 text-rose-500"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
            <span>{error}</span>
          </div>
          <button
            onClick={() => setError(null)}
            className="text-rose-400 hover:text-rose-600 text-xs font-bold"
          >
            ✕
          </button>
        </div>
      )}

      {successMsg && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm flex items-center justify-between">
          <div className="flex items-center gap-2">
            <svg
              className="w-5 h-5 flex-shrink-0 text-emerald-600"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M5 13l4 4L19 7"
              />
            </svg>
            <span>{successMsg}</span>
          </div>
          <button
            onClick={() => setSuccessMsg(null)}
            className="text-emerald-500 hover:text-emerald-700 text-xs font-bold"
          >
            ✕
          </button>
        </div>
      )}

      {/* 1) الفلتر والبحث (Filter & Search Bar) */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 p-5 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 mb-4 border-b border-gray-100 dark:border-gray-700/60">
          <div className="flex items-center gap-2 text-sm font-bold text-gray-800 dark:text-gray-200">
            <svg
              className="w-4 h-4 text-brand-500"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z"
              />
            </svg>
            <span>
              {isAr ? "فلاتر البحث والتصفية" : "Search & Filter Sectors"}
            </span>
            <span className="text-xs font-normal text-gray-500 dark:text-gray-400 bg-gray-100 dark:bg-gray-700 px-2 py-0.5 rounded-full">
              {isAr
                ? `${totalCount} قطاع متوفر`
                : `${totalCount} sectors available`}
            </span>
          </div>

          {(searchQuery || selectedLocaleFilter) && (
            <button
              onClick={resetFilters}
              className="inline-flex items-center gap-1 text-xs font-semibold text-brand-500 hover:text-brand-600 transition-colors cursor-pointer"
            >
              <svg
                className="w-3.5 h-3.5"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
              <span>{isAr ? "إعادة ضبط الفلاتر" : "Reset Filters"}</span>
            </button>
          )}
        </div>

        {/* 2-Column Grid for Search and Locale Filter */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
          {/* 1. البحث (Search) */}
          <div className="md:col-span-2">
            <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1.5">
              {isAr ? "البحث باسم القطاع أو الرابط (Slug)" : "Search by Name or Slug"}
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 start-0 flex items-center ps-3 pointer-events-none text-gray-400">
                <svg
                  className="w-4 h-4"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                  />
                </svg>
              </span>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={
                  isAr
                    ? "ابحث باسم القطاع، مثل: التكنولوجيا، الأغذية، energy..."
                    : "Search sector name or slug..."
                }
                className="w-full ps-9 pe-8 py-2 rounded-xl border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-sm text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition-all"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery("")}
                  className="absolute inset-y-0 end-0 flex items-center pe-2.5 text-gray-400 hover:text-gray-600 cursor-pointer"
                >
                  ✕
                </button>
              )}
            </div>
          </div>

          {/* 2. فلتر اللغات المتوفرة (Locale Filter) */}
          <div>
            <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1.5">
              {isAr ? "اللغات المتوفرة" : "Available Locales"}
            </label>
            <CustomSelect
              options={localeOptions}
              value={selectedLocaleFilter}
              onChange={(val) => setSelectedLocaleFilter(val)}
              placeholder={isAr ? "جميع اللغات (الكل)" : "All Locales"}
            />
          </div>
        </div>
      </div>

      {/* Sectors Table */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-start text-sm">
            <thead className="bg-gray-50 dark:bg-gray-700/50 text-gray-500 dark:text-gray-400 font-semibold border-b border-gray-200 dark:border-gray-700">
              <tr>
                <th className="py-3.5 px-4 text-start">{isAr ? "الأيقونة" : "Icon"}</th>
                <th className="py-3.5 px-4 text-start">{isAr ? "اسم القطاع" : "Sector Name"}</th>
                <th className="py-3.5 px-4 text-start">{isAr ? "الرابط الدائم (Slug)" : "Slug"}</th>
                <th className="py-3.5 px-4 text-start">{isAr ? "اللغات المتوفرة" : "Locales"}</th>
                <th className="py-3.5 px-4 text-end">{isAr ? "الإجراءات" : "Actions"}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
              {loading ? (
                <tr>
                  <td colSpan={5} className="py-14 text-center text-gray-400">
                    <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-brand-500"></div>
                    <p className="mt-2 text-xs text-gray-400">
                      {isAr ? "جاري تحميل القطاعات..." : "Loading sectors..."}
                    </p>
                  </td>
                </tr>
              ) : paginatedSectors.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-14 text-center text-gray-400">
                    <svg
                      className="w-10 h-10 mx-auto text-gray-300 dark:text-gray-600 mb-2"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="1.5"
                        d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"
                      />
                    </svg>
                    <p className="text-sm font-medium text-gray-500 dark:text-gray-400">
                      {isAr
                        ? "لم يتم العثور على أي قطاعات تطابق معايير البحث."
                        : "No sectors match the selected filters."}
                    </p>
                    {(searchQuery || selectedLocaleFilter) && (
                      <button
                        onClick={resetFilters}
                        className="mt-2 text-xs font-bold text-brand-500 hover:underline cursor-pointer"
                      >
                        {isAr ? "إعادة تعيين الفلاتر" : "Reset Filters"}
                      </button>
                    )}
                  </td>
                </tr>
              ) : (
                paginatedSectors.map((s) => {
                  const locTrans = s.translations.find(
                    (t) => t.locale === language
                  );
                  const displayName = locTrans?.name || s.name;
                  const displaySlug = locTrans?.slug || s.slug;

                  return (
                    <tr
                      key={s.id}
                      className="hover:bg-gray-50/60 dark:hover:bg-gray-750 transition-colors"
                    >
                      {/* Icon */}
                      <td className="py-4 px-4">
                        {s.iconUrl ? (
                          <div className="h-10 w-10 rounded-xl bg-gray-100 dark:bg-gray-700/60 p-1.5 flex items-center justify-center border border-gray-200 dark:border-gray-600">
                            <Image
                              src={resolveMediaUrl(s.iconUrl)}
                              alt={displayName}
                              width={28}
                              height={28}
                              className="object-contain"
                              unoptimized
                            />
                          </div>
                        ) : (
                          <div className="h-10 w-10 rounded-xl bg-gray-100 dark:bg-gray-700/60 flex items-center justify-center text-sm font-bold text-gray-400 border border-gray-200 dark:border-gray-600">
                            📁
                          </div>
                        )}
                      </td>

                      {/* Name */}
                      <td className="py-4 px-4 font-bold text-gray-900 dark:text-white">
                        <div className="flex items-center gap-2">
                          <span className="w-2 h-2 rounded-full bg-brand-500 shrink-0"></span>
                          <span>{displayName}</span>
                        </div>
                      </td>

                      {/* Slug */}
                      <td className="py-4 px-4 font-mono text-xs text-gray-500 dark:text-gray-400">
                        <span className="px-2 py-1 rounded-md bg-gray-100 dark:bg-gray-700/70 border border-gray-200 dark:border-gray-600">
                          {displaySlug}
                        </span>
                      </td>

                      {/* Locales */}
                      <td className="py-4 px-4">
                        <div className="flex gap-1">
                          {s.translations.map((t) => (
                            <span
                              key={t.locale}
                              className="px-1.5 py-0.5 rounded text-[11px] font-bold uppercase bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300"
                            >
                              {t.locale}
                            </span>
                          ))}
                        </div>
                      </td>

                      {/* Actions: View + Edit + Delete */}
                      <td className="py-4 px-4 text-end">
                        <div className="inline-flex items-center gap-1.5 justify-end">
                          {/* 3. زر عرض (View) */}
                          <button
                            onClick={() => {
                              setViewSector(s);
                              setActiveViewTab(
                                (language as "ar" | "en" | "tr") || "ar"
                              );
                            }}
                            title={isAr ? "عرض التفاصيل" : "View Details"}
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-gray-700 bg-gray-100 hover:bg-gray-200 dark:text-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600 rounded-lg transition-colors cursor-pointer"
                          >
                            <svg
                              className="w-3.5 h-3.5"
                              fill="none"
                              stroke="currentColor"
                              viewBox="0 0 24 24"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth="2"
                                d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                              />
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth="2"
                                d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
                              />
                            </svg>
                            <span>{isAr ? "عرض" : "View"}</span>
                          </button>

                          {/* 4. زر تعديل (Edit) */}
                          <button
                            onClick={() => handleOpenEdit(s)}
                            title={isAr ? "تعديل القطاع" : "Edit Sector"}
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-amber-700 bg-amber-50 hover:bg-amber-100 dark:text-amber-300 dark:bg-amber-950/40 dark:hover:bg-amber-900/40 rounded-lg transition-colors cursor-pointer"
                          >
                            <svg
                              className="w-3.5 h-3.5"
                              fill="none"
                              stroke="currentColor"
                              viewBox="0 0 24 24"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth="2"
                                d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
                              />
                            </svg>
                            <span>{isAr ? "تعديل" : "Edit"}</span>
                          </button>

                          {/* زر حذف مع ConfirmModal */}
                          <button
                            onClick={() => promptDeleteSector(s.id, displayName)}
                            disabled={actionLoading}
                            title={isAr ? "حذف القطاع" : "Delete Sector"}
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg transition-colors cursor-pointer"
                          >
                            <svg
                              className="w-3.5 h-3.5"
                              fill="none"
                              stroke="currentColor"
                              viewBox="0 0 24 24"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth="2"
                                d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                              />
                            </svg>
                            <span>{isAr ? "حذف" : "Delete"}</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* 5) باجينيشن (Pagination Footer) */}
        {!loading && totalCount > 0 && (
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 p-4 border-t border-gray-100 dark:border-gray-700 bg-gray-50/50 dark:bg-gray-800">
            {/* Range info and page size */}
            <div className="flex items-center gap-4 text-xs text-gray-500 dark:text-gray-400">
              <div>
                {isAr ? (
                  <>
                    عرض{" "}
                    <span className="font-bold text-gray-900 dark:text-white">
                      {(validCurrentPage - 1) * pageSize + 1}
                    </span>{" "}
                    إلى{" "}
                    <span className="font-bold text-gray-900 dark:text-white">
                      {Math.min(validCurrentPage * pageSize, totalCount)}
                    </span>{" "}
                    من أصل{" "}
                    <span className="font-bold text-gray-900 dark:text-white">
                      {totalCount}
                    </span>{" "}
                    قطاع
                  </>
                ) : (
                  <>
                    Showing{" "}
                    <span className="font-bold text-gray-900 dark:text-white">
                      {(validCurrentPage - 1) * pageSize + 1}
                    </span>{" "}
                    to{" "}
                    <span className="font-bold text-gray-900 dark:text-white">
                      {Math.min(validCurrentPage * pageSize, totalCount)}
                    </span>{" "}
                    of{" "}
                    <span className="font-bold text-gray-900 dark:text-white">
                      {totalCount}
                    </span>{" "}
                    sectors
                  </>
                )}
              </div>

              {/* Items per page selector */}
              <div className="flex items-center gap-1.5 border-s border-gray-200 dark:border-gray-700 ps-4">
                <span>{isAr ? "عدد العناصر:" : "Per page:"}</span>
                <select
                  value={pageSize}
                  onChange={(e) => setPageSize(Number(e.target.value))}
                  className="rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 px-2 py-1 text-xs text-gray-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-brand-500 cursor-pointer"
                >
                  <option value={5}>5</option>
                  <option value={10}>10</option>
                  <option value={20}>20</option>
                  <option value={50}>50</option>
                </select>
              </div>
            </div>

            {/* Pagination Controls */}
            <div className="flex items-center gap-1.5 self-center sm:self-auto">
              {/* Previous */}
              <button
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={validCurrentPage <= 1}
                className="inline-flex items-center gap-1 rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 shadow-xs hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700 transition-colors cursor-pointer"
              >
                <svg
                  className="w-3.5 h-3.5 rtl:rotate-180"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    d="M15 19l-7-7 7-7"
                  />
                </svg>
                <span>{isAr ? "السابق" : "Prev"}</span>
              </button>

              {/* Page Number Buttons */}
              <div className="flex items-center gap-1">
                {Array.from({ length: totalPages }, (_, i) => i + 1).map(
                  (pageNum) => {
                    const isActive = pageNum === validCurrentPage;
                    return (
                      <button
                        key={pageNum}
                        onClick={() => setCurrentPage(pageNum)}
                        className={`min-w-[32px] h-8 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                          isActive
                            ? "bg-brand-500 text-white shadow-xs"
                            : "border border-gray-300 bg-white text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700"
                        }`}
                      >
                        {pageNum}
                      </button>
                    );
                  }
                )}
              </div>

              {/* Next */}
              <button
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                disabled={validCurrentPage >= totalPages}
                className="inline-flex items-center gap-1 rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 shadow-xs hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700 transition-colors cursor-pointer"
              >
                <span>{isAr ? "التالي" : "Next"}</span>
                <svg
                  className="w-3.5 h-3.5 rtl:rotate-180"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    d="M9 5l7 7-7 7"
                  />
                </svg>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* 3) نافذة عرض تفاصيل القطاع (View Sector Modal) */}
      {mounted && viewSector && typeof document !== "undefined" && createPortal(
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setViewSector(null);
          }}
          className="fixed inset-0 z-[999999] flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-150 overflow-y-auto"
        >
          <div className="bg-white dark:bg-gray-800 rounded-3xl max-w-xl w-full p-6 sm:p-7 shadow-2xl border border-gray-200 dark:border-gray-700 max-h-[90vh] overflow-y-auto my-auto relative">
            {/* Modal Header */}
            <div className="flex items-start justify-between pb-4 border-b border-gray-100 dark:border-gray-700 mb-6 gap-3">
              <div className="flex items-center gap-3">
                {viewSector.iconUrl ? (
                  <div className="w-12 h-12 rounded-2xl bg-gray-100 dark:bg-gray-700 p-2 flex items-center justify-center border border-gray-200 dark:border-gray-600 shrink-0">
                    <Image
                      src={resolveMediaUrl(viewSector.iconUrl)}
                      alt={viewSector.name}
                      width={32}
                      height={32}
                      className="object-contain"
                      unoptimized
                    />
                  </div>
                ) : (
                  <div className="w-12 h-12 rounded-2xl bg-gray-100 dark:bg-gray-700 flex items-center justify-center text-xl shrink-0">
                    📁
                  </div>
                )}
                <div>
                  <div className="flex items-center gap-2 mb-1 flex-wrap">
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-brand-50 text-brand-600 dark:bg-brand-950/50 dark:text-brand-400">
                      {isAr ? "تفاصيل القطاع" : "Sector Details"}
                    </span>
                    <div className="flex gap-1">
                      {viewSector.translations.map((t) => (
                        <span
                          key={t.locale}
                          className="px-1.5 py-0.5 rounded text-[10px] font-bold uppercase bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300"
                        >
                          {t.locale}
                        </span>
                      ))}
                    </div>
                  </div>
                  <h2 className="text-xl font-bold text-gray-900 dark:text-white">
                    {viewSector.name}
                  </h2>
                </div>
              </div>
              <button
                onClick={() => setViewSector(null)}
                className="w-9 h-9 shrink-0 rounded-full bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 flex items-center justify-center text-gray-500 hover:text-gray-700 dark:hover:text-white transition-colors cursor-pointer"
              >
                ✕
              </button>
            </div>

            {/* Quick Details Cards */}
            <div className="space-y-4 mb-6">
              <div className="p-3.5 rounded-2xl bg-gray-50 dark:bg-gray-750 border border-gray-100 dark:border-gray-700">
                <span className="text-[11px] font-bold text-gray-400 uppercase block mb-1">
                  {isAr ? "الرابط الدائم الحالي (Slug)" : "Active Slug"}
                </span>
                <span className="font-mono text-sm font-semibold text-brand-600 dark:text-brand-400">
                  /{viewSector.slug}
                </span>
              </div>

              {viewSector.iconUrl && (
                <div className="p-3.5 rounded-2xl bg-gray-50 dark:bg-gray-750 border border-gray-100 dark:border-gray-700">
                  <span className="text-[11px] font-bold text-gray-400 uppercase block mb-1">
                    {isAr ? "رابط الأيقونة (Icon URL)" : "Icon URL"}
                  </span>
                  <a
                    href={resolveMediaUrl(viewSector.iconUrl)}
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs text-brand-600 dark:text-brand-400 hover:underline break-all"
                  >
                    {viewSector.iconUrl}
                  </a>
                </div>
              )}
            </div>

            {/* Multilingual Details Tabs */}
            <div className="border border-gray-100 dark:border-gray-700 rounded-2xl p-4 bg-gray-50/50 dark:bg-gray-750/50">
              <div className="flex items-center justify-between mb-4 pb-2 border-b border-gray-200 dark:border-gray-700">
                <span className="text-xs font-bold text-gray-700 dark:text-gray-200">
                  {isAr ? "البيانات بجميع اللغات" : "Multi-language Details"}
                </span>
                <div className="flex gap-1">
                  {(["ar", "en", "tr"] as const).map((loc) => {
                    const hasLocale = viewSector.translations.some(
                      (t) => t.locale === loc
                    );
                    const isActive = activeViewTab === loc;
                    return (
                      <button
                        key={loc}
                        onClick={() => setActiveViewTab(loc)}
                        className={`px-3 py-1 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                          isActive
                            ? "bg-brand-500 text-white shadow-xs"
                            : hasLocale
                            ? "bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-200 border border-gray-200 dark:border-gray-600"
                            : "bg-gray-100 dark:bg-gray-800 text-gray-400 border border-transparent opacity-60"
                        }`}
                      >
                        {loc.toUpperCase()}{" "}
                        {hasLocale ? "✓" : `(${isAr ? "فارغ" : "Empty"})`}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Tab Content */}
              {(() => {
                const trans = viewSector.translations.find(
                  (t) => t.locale === activeViewTab
                );
                if (!trans) {
                  return (
                    <div className="py-6 text-center text-xs text-gray-400">
                      {isAr
                        ? `لا توجد ترجمة مدخلة للغة (${activeViewTab.toUpperCase()}) لهذا القطاع.`
                        : `No translation entered for (${activeViewTab.toUpperCase()}).`}
                    </div>
                  );
                }
                return (
                  <div className="space-y-3 text-xs">
                    <div>
                      <span className="text-gray-400 block mb-0.5">
                        {isAr ? "اسم القطاع" : "Sector Name"}:
                      </span>
                      <p className="font-bold text-gray-900 dark:text-white text-sm">
                        {trans.name}
                      </p>
                    </div>
                    <div>
                      <span className="text-gray-400 block mb-0.5">
                        {isAr ? "الرابط الدائم (Slug)" : "Slug"}:
                      </span>
                      <p className="font-mono text-gray-700 dark:text-gray-300">
                        {trans.slug}
                      </p>
                    </div>
                  </div>
                );
              })()}
            </div>

            {/* Modal Actions */}
            <div className="flex items-center justify-end gap-3 pt-6 mt-6 border-t border-gray-100 dark:border-gray-700">
              <button
                onClick={() => setViewSector(null)}
                className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-xl text-sm font-semibold hover:bg-gray-50 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300 transition-colors cursor-pointer"
              >
                {isAr ? "إغلاق" : "Close"}
              </button>
              <button
                onClick={() => {
                  const target = viewSector;
                  setViewSector(null);
                  handleOpenEdit(target);
                }}
                className="inline-flex items-center gap-1.5 px-5 py-2 bg-brand-500 hover:bg-brand-600 text-white font-bold text-sm rounded-xl shadow-xs transition-colors cursor-pointer"
              >
                <svg
                  className="w-4 h-4"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
                  />
                </svg>
                <span>{isAr ? "تعديل هذا القطاع" : "Edit Sector"}</span>
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* 4) نافذة تعديل القطاع (Edit Sector Modal) */}
      {mounted && editSector && typeof document !== "undefined" && createPortal(
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget && !actionLoading) setEditSector(null);
          }}
          className="fixed inset-0 z-[999999] flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-150 overflow-y-auto"
        >
          <div className="bg-white dark:bg-gray-800 rounded-3xl max-w-xl w-full p-6 sm:p-7 shadow-2xl border border-gray-200 dark:border-gray-700 max-h-[90vh] overflow-y-auto my-auto relative">
            <div className="flex items-center justify-between pb-4 border-b border-gray-100 dark:border-gray-700 mb-6 gap-3">
              <div>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-400">
                  {isAr ? "تعديل القطاع" : "Edit Sector"}
                </span>
                <h2 className="text-lg font-bold text-gray-900 dark:text-white mt-1">
                  {editSector.name}
                </h2>
              </div>
              <button
                onClick={() => setEditSector(null)}
                className="w-9 h-9 shrink-0 rounded-full bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 flex items-center justify-center text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition-colors cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleUpdateSector} className="space-y-6">
              {/* Arabic Details (Required) */}
              <div className="p-4 rounded-2xl bg-gray-50 dark:bg-gray-750/70 border border-gray-100 dark:border-gray-700 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-sm text-brand-600 dark:text-brand-400 flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-brand-500"></span>
                    <span>
                      {isAr
                        ? "البيانات باللغة العربية (مطلوب)"
                        : "Arabic Details (Required)"}
                    </span>
                  </h3>
                  <span className="text-[11px] font-bold text-brand-600 bg-brand-50 dark:bg-brand-950/50 px-2 py-0.5 rounded-md">
                    AR
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                      {isAr ? "اسم القطاع بالعربي *" : "Name (AR) *"}
                    </label>
                    <input
                      type="text"
                      required
                      value={formArName}
                      onChange={(e) => {
                        setFormArName(e.target.value);
                        if (!formArSlug) setFormArSlug(slugify(e.target.value));
                      }}
                      placeholder="مثال: التكنولوجيا والذكاء الاصطناعي"
                      className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-gray-600 dark:bg-gray-800 text-sm focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                      {isAr ? "الرابط الدائم (Slug) *" : "Slug (AR) *"}
                    </label>
                    <input
                      type="text"
                      required
                      value={formArSlug}
                      onChange={(e) => setFormArSlug(e.target.value)}
                      placeholder="technology-ai-ar"
                      className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-gray-600 dark:bg-gray-800 text-sm font-mono focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500"
                    />
                  </div>
                </div>
              </div>

              {/* English Details (Optional) */}
              <div className="p-4 rounded-2xl bg-gray-50 dark:bg-gray-750/70 border border-gray-100 dark:border-gray-700 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-sm text-gray-700 dark:text-gray-300">
                    {isAr
                      ? "البيانات باللغة الإنجليزية (اختياري)"
                      : "English Details (Optional)"}
                  </h3>
                  <span className="text-[11px] font-bold text-gray-600 bg-gray-200 dark:bg-gray-600 px-2 py-0.5 rounded-md">
                    EN
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium mb-1">
                      Name (EN)
                    </label>
                    <input
                      type="text"
                      value={formEnName}
                      onChange={(e) => {
                        setFormEnName(e.target.value);
                        if (!formEnSlug) setFormEnSlug(slugify(e.target.value));
                      }}
                      placeholder="Technology & AI"
                      className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-gray-600 dark:bg-gray-800 text-sm focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">
                      Slug (EN)
                    </label>
                    <input
                      type="text"
                      value={formEnSlug}
                      onChange={(e) => setFormEnSlug(e.target.value)}
                      placeholder="technology-ai"
                      className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-gray-600 dark:bg-gray-800 text-sm font-mono focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500"
                    />
                  </div>
                </div>
              </div>

              {/* Turkish Details (Optional) */}
              <div className="p-4 rounded-2xl bg-gray-50 dark:bg-gray-750/70 border border-gray-100 dark:border-gray-700 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-sm text-gray-700 dark:text-gray-300">
                    {isAr
                      ? "البيانات باللغة التركية (اختياري)"
                      : "Turkish Details (Optional)"}
                  </h3>
                  <span className="text-[11px] font-bold text-gray-600 bg-gray-200 dark:bg-gray-600 px-2 py-0.5 rounded-md">
                    TR
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium mb-1">
                      İsim (TR)
                    </label>
                    <input
                      type="text"
                      value={formTrName}
                      onChange={(e) => {
                        setFormTrName(e.target.value);
                        if (!formTrSlug) setFormTrSlug(slugify(e.target.value));
                      }}
                      placeholder="Teknoloji ve Yapay Zeka"
                      className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-gray-600 dark:bg-gray-800 text-sm focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">
                      Slug (TR)
                    </label>
                    <input
                      type="text"
                      value={formTrSlug}
                      onChange={(e) => setFormTrSlug(e.target.value)}
                      placeholder="teknoloji-yapay-zeka"
                      className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-gray-600 dark:bg-gray-800 text-sm font-mono focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500"
                    />
                  </div>
                </div>
              </div>

              {/* Sector Icon Upload */}
              <FileUploadField
                label={isAr ? "أيقونة القطاع" : "Sector Icon"}
                value={formIconUrl}
                onChange={(url) => setFormIconUrl(url)}
                folder="sectors"
                accept="image/*,.svg"
                isAr={isAr}
                previewFit="contain"
                helperText={
                  isAr
                    ? "اختر صورة الأيقونة من جهازك أو اسحبها هنا (PNG, SVG, JPG, WEBP)"
                    : "Choose icon from device or drag & drop (PNG, SVG, JPG, WEBP)"
                }
              />

              {/* Form Buttons */}
              <div className="flex items-center justify-end gap-3 pt-4 border-t border-gray-100 dark:border-gray-700">
                <button
                  type="button"
                  onClick={() => setEditSector(null)}
                  className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-xl text-sm font-semibold hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors cursor-pointer"
                >
                  {isAr ? "إلغاء" : "Cancel"}
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="px-6 py-2 bg-brand-500 hover:bg-brand-600 disabled:opacity-50 text-white font-bold text-sm rounded-xl shadow-xs transition-colors flex items-center gap-2 cursor-pointer"
                >
                  {actionLoading ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                      <span>{isAr ? "جاري الحفظ..." : "Saving..."}</span>
                    </>
                  ) : (
                    <span>{isAr ? "حفظ التعديلات" : "Save Changes"}</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

      {/* نافذة إضافة قطاع جديد (Add Modal) */}
      {mounted && showAddModal && typeof document !== "undefined" && createPortal(
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget && !actionLoading) setShowAddModal(false);
          }}
          className="fixed inset-0 z-[999999] flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-150 overflow-y-auto"
        >
          <div className="bg-white dark:bg-gray-800 rounded-3xl max-w-xl w-full p-6 sm:p-7 shadow-2xl border border-gray-200 dark:border-gray-700 max-h-[90vh] overflow-y-auto my-auto relative">
            <div className="flex items-center justify-between pb-4 border-b border-gray-100 dark:border-gray-700 mb-6 gap-3">
              <div>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-brand-50 text-brand-600 dark:bg-brand-950/50 dark:text-brand-400">
                  {isAr ? "قطاع جديد" : "New Sector"}
                </span>
                <h2 className="text-lg font-bold text-gray-900 dark:text-white mt-1">
                  {isAr ? "إضافة قطاع جديد" : "Add New Sector"}
                </h2>
              </div>
              <button
                onClick={() => setShowAddModal(false)}
                className="w-9 h-9 shrink-0 rounded-full bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 flex items-center justify-center text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition-colors cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateSector} className="space-y-6">
              {/* Arabic Details (Required) */}
              <div className="p-4 rounded-2xl bg-gray-50 dark:bg-gray-750/70 border border-gray-100 dark:border-gray-700 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-sm text-brand-600 dark:text-brand-400 flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-brand-500"></span>
                    <span>
                      {isAr
                        ? "البيانات باللغة العربية (مطلوب)"
                        : "Arabic Details (Required)"}
                    </span>
                  </h3>
                  <span className="text-[11px] font-bold text-brand-600 bg-brand-50 dark:bg-brand-950/50 px-2 py-0.5 rounded-md">
                    AR
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                      {isAr ? "اسم القطاع بالعربي *" : "Name (AR) *"}
                    </label>
                    <input
                      type="text"
                      required
                      value={formArName}
                      onChange={(e) => {
                        setFormArName(e.target.value);
                        if (!formArSlug) setFormArSlug(slugify(e.target.value));
                      }}
                      placeholder="مثال: التكنولوجيا والذكاء الاصطناعي"
                      className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-gray-600 dark:bg-gray-800 text-sm focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                      {isAr ? "الرابط الدائم (Slug) *" : "Slug (AR) *"}
                    </label>
                    <input
                      type="text"
                      required
                      value={formArSlug}
                      onChange={(e) => setFormArSlug(e.target.value)}
                      placeholder="technology-ai-ar"
                      className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-gray-600 dark:bg-gray-800 text-sm font-mono focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500"
                    />
                  </div>
                </div>
              </div>

              {/* English Details (Optional) */}
              <div className="p-4 rounded-2xl bg-gray-50 dark:bg-gray-750/70 border border-gray-100 dark:border-gray-700 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-sm text-gray-700 dark:text-gray-300">
                    {isAr
                      ? "البيانات باللغة الإنجليزية (اختياري)"
                      : "English Details (Optional)"}
                  </h3>
                  <span className="text-[11px] font-bold text-gray-600 bg-gray-200 dark:bg-gray-600 px-2 py-0.5 rounded-md">
                    EN
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium mb-1">
                      Name (EN)
                    </label>
                    <input
                      type="text"
                      value={formEnName}
                      onChange={(e) => {
                        setFormEnName(e.target.value);
                        if (!formEnSlug) setFormEnSlug(slugify(e.target.value));
                      }}
                      placeholder="Technology & AI"
                      className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-gray-600 dark:bg-gray-800 text-sm focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">
                      Slug (EN)
                    </label>
                    <input
                      type="text"
                      value={formEnSlug}
                      onChange={(e) => setFormEnSlug(e.target.value)}
                      placeholder="technology-ai"
                      className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-gray-600 dark:bg-gray-800 text-sm font-mono focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500"
                    />
                  </div>
                </div>
              </div>

              {/* Turkish Details (Optional) */}
              <div className="p-4 rounded-2xl bg-gray-50 dark:bg-gray-750/70 border border-gray-100 dark:border-gray-700 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-sm text-gray-700 dark:text-gray-300">
                    {isAr
                      ? "البيانات باللغة التركية (اختياري)"
                      : "Turkish Details (Optional)"}
                  </h3>
                  <span className="text-[11px] font-bold text-gray-600 bg-gray-200 dark:bg-gray-600 px-2 py-0.5 rounded-md">
                    TR
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium mb-1">
                      İsim (TR)
                    </label>
                    <input
                      type="text"
                      value={formTrName}
                      onChange={(e) => {
                        setFormTrName(e.target.value);
                        if (!formTrSlug) setFormTrSlug(slugify(e.target.value));
                      }}
                      placeholder="Teknoloji ve Yapay Zeka"
                      className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-gray-600 dark:bg-gray-800 text-sm focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">
                      Slug (TR)
                    </label>
                    <input
                      type="text"
                      value={formTrSlug}
                      onChange={(e) => setFormTrSlug(e.target.value)}
                      placeholder="teknoloji-yapay-zeka"
                      className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-gray-600 dark:bg-gray-800 text-sm font-mono focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500"
                    />
                  </div>
                </div>
              </div>

              {/* Sector Icon Upload */}
              <FileUploadField
                label={isAr ? "أيقونة القطاع" : "Sector Icon"}
                value={formIconUrl}
                onChange={(url) => setFormIconUrl(url)}
                folder="sectors"
                accept="image/*,.svg"
                isAr={isAr}
                previewFit="contain"
                helperText={
                  isAr
                    ? "اختر صورة الأيقونة من جهازك أو اسحبها هنا (PNG, SVG, JPG, WEBP)"
                    : "Choose icon from device or drag & drop (PNG, SVG, JPG, WEBP)"
                }
              />

              {/* Form Buttons */}
              <div className="flex items-center justify-end gap-3 pt-4 border-t border-gray-100 dark:border-gray-700">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-xl text-sm font-semibold hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors cursor-pointer"
                >
                  {isAr ? "إلغاء" : "Cancel"}
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="px-6 py-2 bg-brand-500 hover:bg-brand-600 disabled:opacity-50 text-white font-bold text-sm rounded-xl shadow-xs transition-colors flex items-center gap-2 cursor-pointer"
                >
                  {actionLoading ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                      <span>{isAr ? "جاري الإضافة..." : "Adding..."}</span>
                    </>
                  ) : (
                    <span>{isAr ? "إضافة القطاع" : "Add Sector"}</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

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
        loading={actionLoading}
      />
    </div>
  );
}
