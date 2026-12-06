"use client";

import React, { useEffect, useState, useMemo, useCallback } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { Link, useRouter } from "@/i18n/routing";
import { useLanguage } from "@/context/LanguageContext";
import { getAdminExhibitionById } from "@/lib/api/admin/exhibitions";
import { getAdminVenueById } from "@/lib/api/admin/venues";
import { getAdminSectors } from "@/lib/api/admin/sectors";
import { getAccessToken } from "@/lib/api/auth";
import { isLocalMediaUrl, resolveMediaUrl } from "@/lib/api/config";
import {
  publishExhibitionAction,
  archiveExhibitionAction,
  deleteExhibitionAction,
} from "@/actions/exhibitions";
import {
  AdminExhibitionDetail,
  ExhibitionStatus,
  ExhibitionType,
} from "@/types/adminExhibitions";
import { Venue, Sector } from "@/types/entities";
import Badge from "@/components/ui/badge/Badge";
import { ConfirmModal } from "@/components/ui/modal/ConfirmModal";

interface AdminEventDetailClientProps {
  id: string;
  eventType: ExhibitionType;
}

export function AdminEventDetailClient({ id, eventType }: AdminEventDetailClientProps) {
  const isConference = eventType === ExhibitionType.Conference;
  const typeKey = isConference ? "conference" : "exhibition";
  const basePath = isConference ? "/admin/conferences" : "/admin/exhibitions";
  const publicBasePath = isConference ? "/conferences" : "/exhibitions";
  const t = useTranslations("adminEvents");

  const { language } = useLanguage();
  const isAr = language === "ar";
  const router = useRouter();

  const [expo, setExpo] = useState<AdminExhibitionDetail | null>(null);
  const [venue, setVenue] = useState<Venue | null>(null);
  const [sectors, setSectors] = useState<Sector[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState<boolean>(false);

  const [activeTab, setActiveTab] = useState<"ar" | "en" | "tr">(
    (language as "ar" | "en" | "tr") || "ar"
  );

  const [mounted, setMounted] = useState<boolean>(false);
  const [lightboxOpen, setLightboxOpen] = useState<boolean>(false);
  const [currentImageIndex, setCurrentImageIndex] = useState<number>(0);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (lightboxOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [lightboxOpen]);

  const allImages = useMemo(() => {
    if (!expo) return [];
    const list: { url: string; title: string }[] = [];
    if (expo.coverImageUrl) {
      list.push({ url: resolveMediaUrl(expo.coverImageUrl), title: isAr ? "صورة الغلاف" : "Cover Image" });
    }
    if (expo.gallery && Array.isArray(expo.gallery)) {
      expo.gallery.forEach((url, i) => {
        list.push({ url: resolveMediaUrl(url), title: isAr ? `صورة ${i + 1}` : `Gallery Photo ${i + 1}` });
      });
    }
    return list;
  }, [expo, isAr]);

  const openLightbox = (index: number) => {
    setCurrentImageIndex(index);
    setLightboxOpen(true);
  };

  const closeLightbox = () => {
    setLightboxOpen(false);
  };

  const nextImage = useCallback(() => {
    if (allImages.length === 0) return;
    setCurrentImageIndex((prev) => (prev + 1) % allImages.length);
  }, [allImages.length]);

  const prevImage = useCallback(() => {
    if (allImages.length === 0) return;
    setCurrentImageIndex((prev) => (prev - 1 + allImages.length) % allImages.length);
  }, [allImages.length]);

  useEffect(() => {
    if (!lightboxOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeLightbox();
      if (e.key === "ArrowRight") {
        if (isAr) prevImage();
        else nextImage();
      }
      if (e.key === "ArrowLeft") {
        if (isAr) nextImage();
        else prevImage();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [lightboxOpen, isAr, nextImage, prevImage]);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getAdminExhibitionById(id, language);
      setExpo(data);

      if (data.venueId) {
        getAdminVenueById(data.venueId, language)
          .then((v) => setVenue(v))
          .catch(() => {});
      }

      getAdminSectors(language)
        .then((sList) => {
          if (Array.isArray(sList) && data.sectorIds) {
            setSectors(sList.filter((s) => data.sectorIds.includes(s.id)));
          }
        })
        .catch(() => {});
    } catch {
      setError(t("common.serverError"));
    } finally {
      setLoading(false);
    }
  }, [id, language, t]);

  useEffect(() => {
    loadData();
  }, [loadData]);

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

  const resolvedEventType =
    expo?.type === ExhibitionType.Conference
      ? ExhibitionType.Conference
      : eventType;
  const resolvedTypeKey =
    resolvedEventType === ExhibitionType.Conference ? "conference" : "exhibition";

  const executePublish = async () => {
    if (!expo) return;
    setActionLoading(true);
    setError(null);
    try {
      const res = await publishExhibitionAction(expo.id, language, getAccessToken() || undefined, resolvedEventType);
      if (!res.success) {
        setError(res.error || t("common.unexpectedError"));
      } else {
        setSuccessMsg(t(`${resolvedTypeKey}.publishSuccess`));
        loadData();
      }
    } catch {
      setError(t("common.unexpectedError"));
    } finally {
      setActionLoading(false);
    }
  };

  const promptPublish = () => {
    if (!expo) return;
    setConfirmState({
      isOpen: true,
      title: t(`${resolvedTypeKey}.confirmPublishTitle`),
      message: t(`${resolvedTypeKey}.confirmPublishMsg`, { name: primaryName }),
      confirmText: t(`${resolvedTypeKey}.confirmPublishAction`),
      variant: "success",
      onConfirm: executePublish,
    });
  };

  const executeArchive = async () => {
    if (!expo) return;
    setActionLoading(true);
    setError(null);
    try {
      const res = await archiveExhibitionAction(expo.id, language, getAccessToken() || undefined, resolvedEventType);
      if (!res.success) {
        setError(res.error || t("common.unexpectedError"));
      } else {
        setSuccessMsg(t(`${resolvedTypeKey}.archiveSuccess`));
        loadData();
      }
    } catch {
      setError(t("common.unexpectedError"));
    } finally {
      setActionLoading(false);
    }
  };

  const promptArchive = () => {
    if (!expo) return;
    setConfirmState({
      isOpen: true,
      title: t(`${resolvedTypeKey}.confirmArchiveTitle`),
      message: t(`${resolvedTypeKey}.confirmArchiveMsg`, { name: primaryName }),
      confirmText: t(`${resolvedTypeKey}.confirmArchiveAction`),
      variant: "warning",
      onConfirm: executeArchive,
    });
  };

  const executeDelete = async () => {
    if (!expo) return;
    setActionLoading(true);
    try {
      const res = await deleteExhibitionAction(expo.id, language, getAccessToken() || undefined, resolvedEventType);
      if (!res.success) {
        setError(res.error || t("common.unexpectedError"));
        setActionLoading(false);
      } else {
        router.push(basePath);
      }
    } catch {
      setError(t("common.unexpectedError"));
      setActionLoading(false);
    }
  };

  const promptDelete = () => {
    if (!expo) return;
    setConfirmState({
      isOpen: true,
      title: t(`${resolvedTypeKey}.confirmDeleteTitle`),
      message: t(`${resolvedTypeKey}.confirmDeleteMsg`, { name: primaryName }),
      confirmText: t("common.deletePermanent"),
      variant: "danger",
      onConfirm: executeDelete,
    });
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

  if (loading) {
    return (
      <div className="flex min-h-[400px] flex-col items-center justify-center p-8">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-solid border-brand-500 border-r-transparent"></div>
        <p className="mt-4 text-sm font-medium text-gray-500 dark:text-gray-400">
          {t("common.loadingItem")}
        </p>
      </div>
    );
  }

  if (error && !expo) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-center dark:border-red-900/50 dark:bg-red-900/20">
        <h2 className="text-lg font-bold text-red-800 dark:text-red-300">
          {t(`${typeKey}.notFoundTitle`)}
        </h2>
        <p className="mt-2 text-sm text-red-600 dark:text-red-400">{error}</p>
        <div className="mt-4">
          <Link
            href={basePath}
            className="inline-flex items-center rounded-lg bg-brand-500 px-4 py-2 text-sm font-medium text-white hover:bg-brand-600 transition-colors"
          >
            {t(`${typeKey}.backToList`)}
          </Link>
        </div>
      </div>
    );
  }

  if (!expo) return null;

  const currentTranslation =
    expo.translations?.find((tr) => tr.locale === activeTab) ||
    expo.translations?.find((tr) => tr.locale === "ar") ||
    expo.translations?.[0];

  const primaryName =
    expo.translations?.find((tr) => tr.locale === language)?.name ||
    expo.translations?.[0]?.name ||
    t(`typeBadge.${resolvedTypeKey}`);

  const publicSlug = currentTranslation?.slug || expo.translations?.[0]?.slug;

  return (
    <div className="space-y-6 pb-12">
      {/* Top Navigation & Breadcrumb */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Link
            href={basePath}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-gray-500 hover:text-brand-600 dark:text-gray-400 dark:hover:text-brand-400 transition-colors mb-2"
          >
            <svg className="w-4 h-4 rtl:rotate-180" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
            <span>{t(`${resolvedTypeKey}.backToList`)}</span>
          </Link>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
              {primaryName}
            </h1>
            <span className="inline-flex items-center rounded-full border border-brand-200 bg-brand-50 px-2.5 py-0.5 text-xs font-bold text-brand-700 dark:border-brand-800/60 dark:bg-brand-950/40 dark:text-brand-300">
              {t(`typeBadge.${resolvedTypeKey}`)}
            </span>
            {getStatusBadge(expo.status)}
            {expo.isFeatured && (
              <span className="rounded bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">
                ★ {t(`${resolvedTypeKey}.featuredLabel`)}
              </span>
            )}
          </div>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            {t("common.editionOf", {
              edition: expo.editionNumber || 1,
              year: expo.editionYear,
            })}
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-2.5">
          {publicSlug && expo.status === ExhibitionStatus.Published && (
            <Link
              href={`${publicBasePath}/${publicSlug}`}
              target="_blank"
              className="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3.5 py-2 text-sm font-medium text-gray-700 shadow-sm hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700 transition-colors"
            >
              <svg className="w-4 h-4 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
              </svg>
              <span>{t("common.viewLive")}</span>
            </Link>
          )}

          {expo.status !== ExhibitionStatus.Published && (
            <button
              onClick={promptPublish}
              disabled={actionLoading}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-emerald-700 disabled:opacity-50 transition-colors"
            >
              <span>{t(`${resolvedTypeKey}.publishBtn`)}</span>
            </button>
          )}

          {expo.status === ExhibitionStatus.Published && (
            <button
              onClick={promptArchive}
              disabled={actionLoading}
              className="inline-flex items-center gap-1.5 rounded-lg bg-amber-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-amber-700 disabled:opacity-50 transition-colors"
            >
              <span>{t(`${resolvedTypeKey}.archiveBtn`)}</span>
            </button>
          )}

          <Link
            href={`${basePath}/${expo.id}/edit`}
            className="inline-flex items-center gap-1.5 rounded-lg bg-brand-500 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-brand-600 transition-colors"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
            </svg>
            <span>{t(`${resolvedTypeKey}.editBtn`)}</span>
          </Link>

          <button
            onClick={promptDelete}
            disabled={actionLoading}
            className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2 text-sm font-medium text-rose-700 hover:bg-rose-100 dark:border-rose-900/50 dark:bg-rose-900/20 dark:text-rose-300 transition-colors"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
            <span>{t("common.delete")}</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800 dark:border-red-900/50 dark:bg-red-900/20 dark:text-red-300">
          {error}
        </div>
      )}
      {successMsg && (
        <div className="rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-800 dark:border-green-900/50 dark:bg-green-900/20 dark:text-green-300">
          {successMsg}
        </div>
      )}

      {/* Main Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-6">
          <div className="rounded-xl border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-900 overflow-hidden">
            <div className="flex items-center justify-between border-b border-gray-200 bg-gray-50/70 px-5 py-3 dark:border-gray-800 dark:bg-gray-800/40">
              <span className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                {isAr ? "محتوى الترجمات" : "Localized Content"}
              </span>

              <div className="flex items-center gap-1 rounded-lg bg-gray-200/60 p-1 dark:bg-gray-700">
                {[
                  { key: "ar", label: "العربية (AR)" },
                  { key: "en", label: "English (EN)" },
                  { key: "tr", label: "Türkçe (TR)" },
                ].map((tab) => (
                  <button
                    key={tab.key}
                    onClick={() => setActiveTab(tab.key as "ar" | "en" | "tr")}
                    className={`rounded-md px-3 py-1 text-xs font-semibold transition-colors ${
                      activeTab === tab.key
                        ? "bg-white text-brand-600 shadow-sm dark:bg-gray-800 dark:text-white"
                        : "text-gray-600 hover:text-gray-900 dark:text-gray-300 dark:hover:text-white"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="p-6 space-y-6">
              {currentTranslation ? (
                <>
                  <div>
                    <label className="text-xs font-semibold uppercase text-gray-400">
                      {t(`${resolvedTypeKey}.nameSearchLabel`)}
                    </label>
                    <h2 className="text-xl font-bold text-gray-900 dark:text-white mt-1">
                      {currentTranslation.name}
                    </h2>
                    <div className="mt-1 flex items-center gap-1 text-xs text-gray-500 dark:text-gray-400">
                      <span>{isAr ? "الرابط الثابت (Slug):" : "Slug:"}</span>
                      <code className="rounded bg-gray-100 px-1.5 py-0.5 text-xs text-brand-600 dark:bg-gray-800 dark:text-brand-400">
                        {currentTranslation.slug}
                      </code>
                    </div>
                  </div>

                  {currentTranslation.shortDescription && (
                    <div>
                      <label className="text-xs font-semibold uppercase text-gray-400">
                        {isAr ? "الوصف المختصر" : "Short Description"}
                      </label>
                      <p className="mt-1 text-sm text-gray-700 dark:text-gray-300 leading-relaxed bg-gray-50 dark:bg-gray-800/40 p-3.5 rounded-lg border border-gray-100 dark:border-gray-800">
                        {currentTranslation.shortDescription}
                      </p>
                    </div>
                  )}

                  {currentTranslation.description && (
                    <div>
                      <label className="text-xs font-semibold uppercase text-gray-400">
                        {isAr ? "الوصف الكامل" : "Full Description"}
                      </label>
                      <div
                        className="mt-1 text-sm text-gray-700 dark:text-gray-300 leading-relaxed bg-gray-50 dark:bg-gray-800/40 p-4 rounded-lg border border-gray-100 dark:border-gray-800 [&_p]:mb-2 [&_ul]:list-disc [&_ul]:ps-6 [&_ul]:mb-2 [&_ol]:list-decimal [&_ol]:ps-6 [&_ol]:mb-2 [&_li]:mb-1 [&_h2]:text-base [&_h2]:font-bold [&_h3]:text-sm [&_h3]:font-semibold"
                        dangerouslySetInnerHTML={{ __html: currentTranslation.description }}
                      />
                    </div>
                  )}

                  {(currentTranslation.seoTitle || currentTranslation.seoDescription) && (
                    <div className="border-t border-gray-100 pt-4 dark:border-gray-800">
                      <label className="text-xs font-bold uppercase tracking-wider text-gray-400">
                        🔍 {isAr ? "بيانات محركات البحث (SEO)" : "SEO Metadata"}
                      </label>
                      <div className="mt-2 space-y-1 rounded-lg border border-dashed border-gray-200 p-3 dark:border-gray-800 text-xs">
                        {currentTranslation.seoTitle && (
                          <div>
                            <span className="font-semibold text-gray-500">{isAr ? "العنوان:" : "Title:"}</span>{" "}
                            <span className="text-gray-800 dark:text-gray-200">{currentTranslation.seoTitle}</span>
                          </div>
                        )}
                        {currentTranslation.seoDescription && (
                          <div>
                            <span className="font-semibold text-gray-500">{isAr ? "الوصف:" : "Description:"}</span>{" "}
                            <span className="text-gray-800 dark:text-gray-200">{currentTranslation.seoDescription}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <div className="py-8 text-center text-sm text-gray-400">
                  {isAr
                    ? "لا توجد ترجمة متوفرة لهذه اللغة حتى الآن."
                    : "No translation available for this language yet."}
                </div>
              )}
            </div>
          </div>

          {/* Media & Gallery Card */}
          <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-bold text-gray-900 dark:text-white flex items-center gap-2">
                <span>🖼</span>
                <span>{isAr ? "الوسائط ومعرض الصور" : "Media & Gallery"}</span>
              </h3>
              {allImages.length > 0 && (
                <button
                  type="button"
                  onClick={() => openLightbox(0)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-600 dark:text-brand-400 hover:underline"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                  </svg>
                  <span>{isAr ? "عرض كل الصور في شاشة كاملة" : "Open Gallery"}</span>
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="sm:col-span-2">
                <span className="text-xs font-medium text-gray-500 mb-1 block">
                  {isAr ? "صورة الغلاف (انقر للتكبير)" : "Cover Image (Click to view)"}
                </span>
                {expo.coverImageUrl ? (() => {
                  const coverSrc = resolveMediaUrl(expo.coverImageUrl);
                  return (
                    <button
                      type="button"
                      onClick={() => openLightbox(0)}
                      className="group relative h-48 w-full rounded-lg overflow-hidden border border-gray-200 dark:border-gray-700 block focus:outline-none focus:ring-2 focus:ring-brand-500"
                    >
                      <Image
                        src={coverSrc}
                        alt="Cover"
                        fill
                        unoptimized={isLocalMediaUrl(coverSrc)}
                        className="object-cover group-hover:scale-105 transition-transform duration-200"
                        sizes="(max-width: 768px) 100vw, 500px"
                      />
                    </button>
                  );
                })() : (
                  <div className="flex h-48 items-center justify-center rounded-lg border border-dashed border-gray-300 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-xs text-gray-400">
                    {isAr ? "لا توجد صورة غلاف" : "No cover image"}
                  </div>
                )}
              </div>
            </div>

            {expo.gallery && expo.gallery.length > 0 && (
              <div className="mt-4 pt-4 border-t border-gray-100 dark:border-gray-800">
                <span className="text-xs font-medium text-gray-500 mb-2 block">
                  {isAr ? `صور الألبوم (${expo.gallery.length} صور)` : `Gallery Photos (${expo.gallery.length})`}
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {expo.gallery.map((imgUrl, i) => {
                    const galleryIndex = (expo.coverImageUrl ? 1 : 0) + i;
                    const gallerySrc = resolveMediaUrl(imgUrl);
                    return (
                      <button
                        key={i}
                        type="button"
                        onClick={() => openLightbox(galleryIndex)}
                        className="group relative h-24 rounded-lg overflow-hidden border border-gray-200 dark:border-gray-700 block focus:outline-none focus:ring-2 focus:ring-brand-500"
                      >
                        <Image
                          src={gallerySrc}
                          alt={`Gallery ${i}`}
                          fill
                          unoptimized={isLocalMediaUrl(gallerySrc)}
                          className="object-cover group-hover:scale-105 transition-transform duration-200"
                          sizes="150px"
                        />
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Column */}
        <div className="space-y-6">
          <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900">
            <h3 className="text-sm font-bold text-gray-900 dark:text-white mb-3 flex items-center gap-2">
              <span>📅</span>
              <span>{isAr ? "المواعيد والفترة الزمنية" : "Dates & Schedule"}</span>
            </h3>

            <div className="space-y-3 text-sm">
              <div className="flex items-center justify-between py-1.5 border-b border-gray-100 dark:border-gray-800">
                <span className="text-gray-500">{isAr ? "تاريخ البدء:" : "Start Date:"}</span>
                <span className="font-semibold text-gray-900 dark:text-white">{expo.startDate}</span>
              </div>

              <div className="flex items-center justify-between py-1.5 border-b border-gray-100 dark:border-gray-800">
                <span className="text-gray-500">{isAr ? "تاريخ الانتهاء:" : "End Date:"}</span>
                <span className="font-semibold text-gray-900 dark:text-white">{expo.endDate}</span>
              </div>

              {expo.openingHours && (
                <div className="flex items-center justify-between py-1.5 border-b border-gray-100 dark:border-gray-800">
                  <span className="text-gray-500">{isAr ? "ساعات العمل:" : "Opening Hours:"}</span>
                  <span className="font-semibold text-gray-900 dark:text-white">{expo.openingHours}</span>
                </div>
              )}

              <div className="flex items-center justify-between py-1.5">
                <span className="text-gray-500">{isAr ? "المنطقة الزمنية:" : "Timezone:"}</span>
                <code className="text-xs bg-gray-100 dark:bg-gray-800 px-2 py-0.5 rounded text-gray-700 dark:text-gray-300">
                  {expo.timeZoneId}
                </code>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900">
            <h3 className="text-sm font-bold text-gray-900 dark:text-white mb-3 flex items-center gap-2">
              <span>📍</span>
              <span>{t("common.colVenue")}</span>
            </h3>

            {venue ? (
              <div className="space-y-3 text-sm">
                <div>
                  <div className="font-bold text-gray-900 dark:text-white">{venue.name}</div>
                  <div className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                    {[venue.city, venue.country].filter(Boolean).join("، ")}
                  </div>
                </div>
                {venue.address && (
                  <p className="text-xs text-gray-600 dark:text-gray-300 bg-gray-50 dark:bg-gray-800/40 p-2.5 rounded-lg border border-gray-100 dark:border-gray-800">
                    {venue.address}
                  </p>
                )}
                {venue.websiteUrl && (
                  <a
                    href={venue.websiteUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-brand-600 dark:text-brand-400 hover:underline"
                  >
                    <span>{isAr ? "زيارة موقع المركز ↗" : "Venue Website ↗"}</span>
                  </a>
                )}
              </div>
            ) : (
              <div className="text-xs text-gray-400">
                {isAr ? "معرّف المكان:" : "Venue ID:"} {expo.venueId}
              </div>
            )}
          </div>

          <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900">
            <h3 className="text-sm font-bold text-gray-900 dark:text-white mb-3 flex items-center gap-2">
              <span>🏷</span>
              <span>{t("common.sector")}</span>
            </h3>

            {sectors.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {sectors.map((s) => (
                  <span
                    key={s.id}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-gray-50 px-2.5 py-1 text-xs font-medium text-gray-800 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
                  >
                    {s.iconUrl && (() => {
                      const iconSrc = resolveMediaUrl(s.iconUrl);
                      return (
                        <span className="relative h-4 w-4 shrink-0">
                          <Image
                            src={iconSrc}
                            alt={s.name}
                            fill
                            sizes="16px"
                            unoptimized={isLocalMediaUrl(iconSrc)}
                            className="object-contain"
                          />
                        </span>
                      );
                    })()}
                    <span>{s.name}</span>
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-xs text-gray-400">
                {isAr ? "لم يتم ربط قطاعات بعد." : "No sectors linked."}
              </p>
            )}
          </div>

          <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900">
            <h3 className="text-sm font-bold text-gray-900 dark:text-white mb-3 flex items-center gap-2">
              <span>🌐</span>
              <span>{isAr ? "الروابط والجهة المنظمة" : "Organizer & Links"}</span>
            </h3>

            <div className="space-y-3 text-xs">
              {expo.organizerName && (
                <div>
                  <span className="text-gray-500 block">{isAr ? "الجهة المنظمة:" : "Organizer:"}</span>
                  <span className="font-semibold text-gray-900 dark:text-white">{expo.organizerName}</span>
                </div>
              )}

              {expo.officialWebsiteUrl && (
                <div>
                  <span className="text-gray-500 block">{isAr ? "الموقع الرسمي:" : "Official Website:"}</span>
                  <a
                    href={expo.officialWebsiteUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-brand-600 dark:text-brand-400 font-semibold hover:underline truncate block"
                  >
                    {expo.officialWebsiteUrl} ↗
                  </a>
                </div>
              )}

              {expo.brochureUrl && (
                <div>
                  <span className="text-gray-500 block">{isAr ? "البروشور (PDF):" : "Brochure (PDF):"}</span>
                  <a
                    href={expo.brochureUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded bg-gray-100 px-2.5 py-1 font-semibold text-gray-700 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700 mt-1"
                  >
                    <span>📄</span>
                    <span>{isAr ? "تحميل البروشور (PDF)" : "Download Brochure (PDF)"}</span>
                  </a>
                </div>
              )}

              {expo.registrationWhatsAppNumber && (
                <div className="pt-2 border-t border-gray-100 dark:border-gray-800">
                  <span className="text-emerald-700 dark:text-emerald-400 font-semibold block text-xs mb-1">
                    {isAr ? "واتساب التسجيل المخصص (عام):" : "Registration WhatsApp (Public):"}
                  </span>
                  <div className="text-xs font-mono" dir="ltr">+{expo.registrationWhatsAppNumber}</div>
                </div>
              )}

              {(expo.contactPersonName || expo.contactPhone) && (
                <div className="pt-2 border-t border-gray-100 dark:border-gray-800">
                  <span className="text-amber-700 dark:text-amber-400 font-semibold block text-xs mb-1">
                    {isAr ? "بيانات التواصل الداخلية:" : "Internal Contact:"}
                  </span>
                  {expo.contactPersonName && <div className="text-xs font-medium">{expo.contactPersonName}</div>}
                  {expo.contactPhone && <div className="text-xs font-mono" dir="ltr">{expo.contactPhone}</div>}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Lightbox Modal */}
      {lightboxOpen && mounted && allImages.length > 0 && typeof document !== "undefined" && createPortal(
        <div
          role="dialog"
          aria-modal="true"
          onClick={closeLightbox}
          className="fixed inset-0 z-[999999] flex flex-col items-center justify-between bg-black/95 p-4 sm:p-6 backdrop-blur-xl animate-in fade-in duration-200"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex w-full max-w-6xl items-center justify-between text-white border-b border-white/10 pb-4 pt-1 px-2"
          >
            <div className="flex items-center gap-3">
              <span className="text-base font-bold text-white tracking-wide">
                {allImages[currentImageIndex]?.title}
              </span>
              <span className="rounded-full bg-white/20 px-3 py-0.5 text-xs font-semibold text-gray-100">
                {currentImageIndex + 1} / {allImages.length}
              </span>
            </div>

            <button
              type="button"
              onClick={closeLightbox}
              className="flex items-center gap-1.5 rounded-lg bg-rose-600/80 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-rose-600 transition-colors shadow-lg"
            >
              <span>{isAr ? "إغلاق" : "Close"}</span>
            </button>
          </div>

          <div
            onClick={(e) => e.stopPropagation()}
            className="relative flex flex-1 w-full max-w-6xl items-center justify-center my-3"
          >
            {allImages.length > 1 && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  if (isAr) nextImage();
                  else prevImage();
                }}
                className="absolute left-2 sm:left-4 z-20 rounded-full bg-black/70 p-3.5 text-white hover:bg-brand-500 transition-colors shadow-2xl border border-white/20"
              >
                ‹
              </button>
            )}

            <div className="relative max-h-[72vh] max-w-full h-full w-full flex items-center justify-center p-2">
              <img
                src={allImages[currentImageIndex]?.url}
                alt={allImages[currentImageIndex]?.title || "Image"}
                className="max-h-[72vh] max-w-[85vw] object-contain rounded-xl shadow-2xl select-none border border-white/10"
              />
            </div>

            {allImages.length > 1 && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  if (isAr) prevImage();
                  else nextImage();
                }}
                className="absolute right-2 sm:right-4 z-20 rounded-full bg-black/70 p-3.5 text-white hover:bg-brand-500 transition-colors shadow-2xl border border-white/20"
              >
                ›
              </button>
            )}
          </div>
        </div>,
        document.body
      )}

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
        loading={actionLoading}
      />
    </div>
  );
}
