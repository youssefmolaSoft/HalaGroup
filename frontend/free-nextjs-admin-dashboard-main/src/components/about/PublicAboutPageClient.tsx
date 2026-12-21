"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import { Link, usePathname, useRouter } from "@/i18n/routing";
import { navigateToHomeSection } from "@/lib/utils/scrollToHomeSection";
import { useLanguage } from "@/context/LanguageContext";
import { useAuth } from "@/context/AuthContext";
import {
  getAdminAboutPagePreview,
  PublicAboutGalleryImageDto,
  PublicAboutPageDto,
} from "@/lib/api/aboutPage";
import { resolveMediaUrl, ApiError } from "@/lib/api/config";
import { AboutValueIcon } from "@/components/about/AboutValueIcon";

const ABOUT_LABELS = {
  ar: {
    home: "الرئيسية",
    aboutUs: "من نحن",
    ourStory: "قصتنا",
    ourVision: "رؤيتنا",
    ourMission: "رسالتنا",
    ourValues: "قيمنا",
    gallery: "معرض الصور",
    photosCount: (n: number) => (n === 1 ? "صورة واحدة" : `${n} صور`),
    closingTitle: "هل تريد معرفة المزيد؟",
    closingDesc: "تواصل مع فريقنا وسنرد على استفساراتك في أقرب وقت.",
    contactUs: "تواصل معنا",
    previewBanner: "وضع المعاينة — هذه النسخة مسودة محفوظة للمشرفين فقط ولا تظهر للزوار حتى يتم النشر.",
    unauthorizedTitle: "غير مصرح بعرض المعاينة",
    unauthorizedDesc: "تتطلب معاينة المسودة تسجيل الدخول بحساب يمتلك صلاحية إدارة صفحة من نحن.",
    backHome: "العودة للرئيسية",
    closeLightbox: "إغلاق المعرض",
    prevPhoto: "الصورة السابقة",
    nextPhoto: "الصورة التالية",
    photoFallback: "تعذر تحميل الصورة",
  },
  en: {
    home: "Home",
    aboutUs: "About Us",
    ourStory: "Our Story",
    ourVision: "Our Vision",
    ourMission: "Our Mission",
    ourValues: "Our Values",
    gallery: "Photo Gallery",
    photosCount: (n: number) => (n === 1 ? "1 Photo" : `${n} Photos`),
    closingTitle: "Want to know more?",
    closingDesc: "Get in touch with our team and we will respond to your inquiries promptly.",
    contactUs: "Contact Us",
    previewBanner: "Preview Mode — Viewing the saved draft (admins only). Visitors will not see this until published.",
    unauthorizedTitle: "Preview Not Authorized",
    unauthorizedDesc: "Previewing an unpublished draft requires signing in with AboutPage.Manage permission.",
    backHome: "Back to Home",
    closeLightbox: "Close gallery",
    prevPhoto: "Previous photo",
    nextPhoto: "Next photo",
    photoFallback: "Image unavailable",
  },
  tr: {
    home: "Anasayfa",
    aboutUs: "Hakkımızda",
    ourStory: "Hikayemiz",
    ourVision: "Vizyonumuz",
    ourMission: "Misyonumuz",
    ourValues: "Değerlerimiz",
    gallery: "Fotoğraf Galerisi",
    photosCount: (n: number) => `${n} Fotoğraf`,
    closingTitle: "Daha fazlasını öğrenmek ister misiniz?",
    closingDesc: "Ekibimizle iletişime geçin, sorularınızı en kısa sürede yanıtlayalım.",
    contactUs: "İletişim",
    previewBanner: "Önizleme Modu — Yalnızca yöneticiler için kaydedilmiş taslak görüntüleniyor.",
    unauthorizedTitle: "Önizleme Yetkisi Yok",
    unauthorizedDesc: "Taslağı önizlemek için yetkili yönetici hesabıyla giriş yapmalısınız.",
    backHome: "Anasayfaya Dön",
    closeLightbox: "Galeriyi kapat",
    prevPhoto: "Önceki fotoğraf",
    nextPhoto: "Sonraki fotoğraf",
    photoFallback: "Görsel yüklenemedi",
  },
};

function GalleryPhoto({
  img,
  className = "",
  fallbackText,
  priority = false,
}: {
  img: PublicAboutGalleryImageDto;
  className?: string;
  fallbackText: string;
  priority?: boolean;
}) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-gray-100 dark:bg-gray-800 text-xs text-gray-400">
        {fallbackText}
      </div>
    );
  }

  const resolvedUrl = resolveMediaUrl(img.imageUrl);
  const isLocal = resolvedUrl.startsWith("http://localhost") || resolvedUrl.startsWith("http://127.0.0.1");

  return (
    <Image
      src={resolvedUrl}
      alt={img.altText}
      width={img.width > 0 ? img.width : 1200}
      height={img.height > 0 ? img.height : 800}
      unoptimized={isLocal}
      loading={priority ? "eager" : "lazy"}
      onError={() => setFailed(true)}
      className={`w-full h-full object-cover transition-transform duration-300 group-hover:scale-105 ${className}`}
    />
  );
}

export const PublicAboutPageClient: React.FC<{
  data: PublicAboutPageDto;
  locale: string;
  isPreview?: boolean;
}> = ({ data, locale: propLocale, isPreview = false }) => {
  const { language, dir } = useLanguage();
  const pathname = usePathname();
  const router = useRouter();
  const currentLocale = (language || propLocale || "ar") as "ar" | "en" | "tr";
  const t = ABOUT_LABELS[currentLocale] || ABOUT_LABELS.ar;
  const isRtl = dir === "rtl" || currentLocale === "ar";

  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [storyImgFailed, setStoryImgFailed] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [mounted, setMounted] = useState(false);

  const dialogRef = useRef<HTMLDivElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const lastTriggerRef = useRef<HTMLElement | null>(null);
  const touchStartX = useRef<number | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  const gallery = data.gallery || [];

  const openLightbox = (index: number, triggerEl: HTMLElement) => {
    lastTriggerRef.current = triggerEl;
    setLightboxIndex(index);
  };

  const closeLightbox = useCallback(() => {
    setLightboxIndex(null);
    // Restore focus cleanly to the clicked thumbnail button
    setTimeout(() => {
      lastTriggerRef.current?.focus();
    }, 0);
  }, []);

  const goPrev = useCallback(() => {
    setLightboxIndex((prev) =>
      prev === null || gallery.length === 0 ? null : (prev - 1 + gallery.length) % gallery.length
    );
  }, [gallery.length]);

  const goNext = useCallback(() => {
    setLightboxIndex((prev) =>
      prev === null || gallery.length === 0 ? null : (prev + 1) % gallery.length
    );
  }, [gallery.length]);

  // Accessible keyboard handling + focus trap inside lightbox
  useEffect(() => {
    if (lightboxIndex === null) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeBtnRef.current?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        closeLightbox();
        return;
      }

      if (e.key === "ArrowRight") {
        e.preventDefault();
        if (isRtl) goPrev();
        else goNext();
        return;
      }

      if (e.key === "ArrowLeft") {
        e.preventDefault();
        if (isRtl) goNext();
        else goPrev();
        return;
      }

      if (e.key === "Tab" && dialogRef.current) {
        const focusable = dialogRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], [tabindex]:not([tabindex="-1"])'
        );
        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];

        if (e.shiftKey) {
          if (document.activeElement === first || !dialogRef.current.contains(document.activeElement)) {
            e.preventDefault();
            last.focus();
          }
        } else {
          if (document.activeElement === last || !dialogRef.current.contains(document.activeElement)) {
            e.preventDefault();
            first.focus();
          }
        }
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [lightboxIndex, closeLightbox, goNext, goPrev, isRtl]);

  const hasVision = Boolean(data.vision?.trim());
  const hasMission = Boolean(data.mission?.trim());
  const hasValues = (data.values?.length ?? 0) > 0;
  const hasGallery = gallery.length > 0;
  const hasHeroImage = Boolean(data.heroImageUrl) && !heroImgFailed;
  const hasStoryImage = Boolean(data.storyImageUrl) && !storyImgFailed;

  const currentLightboxItem = lightboxIndex !== null ? gallery[lightboxIndex] : null;

  return (
    <div dir={dir} className="bg-[#f8f9fa] dark:bg-[#0c0d0e] text-gray-900 dark:text-gray-100">
      {/* Preview Banner */}
      {isPreview && (
        <div className="bg-amber-500 text-gray-950 text-xs font-bold px-4 py-2 text-center">
          {t.previewBanner}
        </div>
      )}

      {/* 1. Header Section */}
      <section className="bg-gradient-to-b from-white via-[#fdf8f8] to-[#f8f9fa] dark:from-[#121316] dark:via-[#101114] dark:to-[#0c0d0e] border-b border-gray-200/70 dark:border-gray-800/70 pt-6 pb-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-5">
          {/* Breadcrumb */}
          <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
            <Link href="/" className="hover:text-brand-500 transition-colors">
              {t.home}
            </Link>
            <span>/</span>
            <span className="font-semibold text-gray-800 dark:text-gray-200">{t.aboutUs}</span>
          </nav>

          {/* Eyebrow Chip */}
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 border border-brand-200/70 px-3 py-1 text-xs font-bold text-brand-700 dark:bg-brand-950/40 dark:border-brand-900/50 dark:text-brand-300">
              <span className="h-1.5 w-1.5 rounded-full bg-brand-600" />
              <span>{t.aboutUs}</span>
            </span>
          </div>

          {/* H1 Title + Subtitle */}
          <div className="max-w-3xl space-y-2.5">
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-gray-900 dark:text-white leading-tight">
              {data.title}
            </h1>
            {data.subtitle && (
              <p className="text-sm sm:text-base text-gray-600 dark:text-gray-300 leading-relaxed">
                {data.subtitle}
              </p>
            )}
          </div>

          {/* Wide Hero Image (21:9 desktop, 4:3 mobile) */}
          {hasHeroImage && data.heroImageUrl && (() => {
            const heroSrc = resolveMediaUrl(data.heroImageUrl);
            return (
              <div className="relative aspect-[4/3] sm:aspect-[21/9] w-full overflow-hidden rounded-2xl border border-gray-200/80 bg-gray-100 shadow-md dark:border-gray-800 dark:bg-gray-800">
                <Image
                  src={heroSrc}
                  alt={data.title}
                  fill
                  unoptimized={heroSrc.startsWith("http://localhost") || heroSrc.startsWith("http://127.0.0.1")}
                  priority
                  fetchPriority="high"
                  sizes="(max-width: 768px) 100vw, 1280px"
                  onError={() => setHeroImgFailed(true)}
                  className="object-cover"
                />
              </div>
            );
          })()}
        </div>
      </section>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-12 sm:space-y-16">
        {/* 2. Story Section */}
        {data.story && (
          <section aria-labelledby="about-story-heading">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <div className={hasStoryImage ? "lg:col-span-7 space-y-4" : "lg:col-span-12 space-y-4 max-w-4xl"}>
                <h2
                  id="about-story-heading"
                  className="text-2xl sm:text-3xl font-extrabold text-gray-900 dark:text-white"
                >
                  {t.ourStory}
                </h2>
                <div
                  className="text-sm sm:text-[15px] text-gray-700 dark:text-gray-300 leading-relaxed [&_p]:mb-3.5 [&_ul]:list-none [&_ul]:ps-0 [&_ul]:space-y-2 [&_ul]:mb-4 [&_ul>li]:relative [&_ul>li]:ps-5 [&_ul>li]:before:content-[''] [&_ul>li]:before:absolute [&_ul>li]:before:start-0 [&_ul>li]:before:top-2.5 [&_ul>li]:before:w-1.5 [&_ul>li]:before:h-1.5 [&_ul>li]:before:rounded-full [&_ul>li]:before:bg-brand-600 [&_ol]:list-decimal [&_ol]:ps-6 [&_ol]:space-y-1.5 [&_ol]:mb-4 [&_h2]:text-lg [&_h2]:font-bold [&_h2]:text-gray-900 dark:[&_h2]:text-white [&_h2]:mt-5 [&_h2]:mb-2 [&_h3]:text-base [&_h3]:font-semibold [&_h3]:text-gray-900 dark:[&_h3]:text-white [&_h3]:mt-4 [&_h3]:mb-1.5 [&_a]:text-brand-600 dark:[&_a]:text-brand-400 [&_a]:underline"
                  dangerouslySetInnerHTML={{ __html: data.story }}
                />
              </div>

              {hasStoryImage && data.storyImageUrl && (() => {
                const storySrc = resolveMediaUrl(data.storyImageUrl);
                return (
                  <div className="lg:col-span-5">
                    <div className="relative aspect-[4/5] w-full overflow-hidden rounded-2xl border border-gray-200/80 bg-gray-100 shadow-sm dark:border-gray-800 dark:bg-gray-800">
                      <Image
                        src={storySrc}
                        alt={t.ourStory}
                        fill
                        unoptimized={storySrc.startsWith("http://localhost") || storySrc.startsWith("http://127.0.0.1")}
                        loading="lazy"
                        sizes="(max-width: 1024px) 100vw, 480px"
                        onError={() => setStoryImgFailed(true)}
                        className="object-cover"
                      />
                    </div>
                  </div>
                );
              })()}
            </div>
          </section>
        )}

        {/* 3. Vision & Mission */}
        {(hasVision || hasMission) && (
          <section
            aria-label="Vision and Mission"
            className={`grid grid-cols-1 ${hasVision && hasMission ? "md:grid-cols-2" : ""} gap-6`}
          >
            {hasVision && (
              <div className="rounded-2xl border border-gray-200/90 bg-white p-6 sm:p-7 shadow-xs dark:border-gray-800 dark:bg-[#141518] space-y-3">
                <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-950/40 dark:text-brand-400">
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                  </svg>
                </div>
                <h2 className="text-lg font-extrabold text-gray-900 dark:text-white">{t.ourVision}</h2>
                <p className="text-sm text-gray-600 dark:text-gray-300 leading-relaxed whitespace-pre-line">
                  {data.vision}
                </p>
              </div>
            )}

            {hasMission && (
              <div className="rounded-2xl border border-gray-200/90 bg-white p-6 sm:p-7 shadow-xs dark:border-gray-800 dark:bg-[#141518] space-y-3">
                <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-950/40 dark:text-brand-400">
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M12 2a10 10 0 100 20 10 10 0 000-20zm0 5a5 5 0 100 10 5 5 0 000-10zm0 3.5a1.5 1.5 0 100 3 1.5 1.5 0 000-3z" />
                  </svg>
                </div>
                <h2 className="text-lg font-extrabold text-gray-900 dark:text-white">{t.ourMission}</h2>
                <p className="text-sm text-gray-600 dark:text-gray-300 leading-relaxed whitespace-pre-line">
                  {data.mission}
                </p>
              </div>
            )}
          </section>
        )}

        {/* 4. Values */}
        {hasValues && (
          <section aria-labelledby="about-values-heading" className="space-y-6">
            <h2
              id="about-values-heading"
              className="text-2xl sm:text-3xl font-extrabold text-gray-900 dark:text-white"
            >
              {t.ourValues}
            </h2>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
              {data.values.map((val) => (
                <div
                  key={val.id}
                  className="rounded-2xl border border-gray-200/90 bg-white p-4 sm:p-6 shadow-xs dark:border-gray-800 dark:bg-[#141518] space-y-3"
                >
                  <div className="inline-flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-950/40 dark:text-brand-400">
                    <AboutValueIcon iconKey={val.iconKey} className="w-5 h-5" />
                  </div>
                  <h3 className="text-sm sm:text-base font-extrabold text-gray-900 dark:text-white leading-snug">
                    {val.title}
                  </h3>
                  {val.description && (
                    <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400 leading-relaxed">
                      {val.description}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}

        {/* 5. Photo Gallery */}
        {hasGallery && (
          <section aria-labelledby="about-gallery-heading" className="space-y-6">
            <div className="flex items-center justify-between">
              <h2
                id="about-gallery-heading"
                className="text-2xl sm:text-3xl font-extrabold text-gray-900 dark:text-white"
              >
                {t.gallery}
              </h2>
              <span className="text-xs font-semibold text-gray-500 dark:text-gray-400">
                {t.photosCount(gallery.length)}
              </span>
            </div>

            {/* Desktop Bento/Mosaic Grid */}
            <div className="hidden md:grid md:grid-cols-4 gap-4">
              {gallery.map((img, idx) => {
                const isHeroTile = idx === 0;
                return (
                  <button
                    key={img.id || idx}
                    type="button"
                    onClick={(e) => openLightbox(idx, e.currentTarget)}
                    aria-label={img.caption || img.altText}
                    className={`group relative overflow-hidden rounded-2xl border border-gray-200 dark:border-gray-800 bg-gray-100 dark:bg-gray-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 ${
                      isHeroTile ? "col-span-2 row-span-2 aspect-[4/3]" : "aspect-[4/3]"
                    }`}
                  >
                    <GalleryPhoto img={img} fallbackText={t.photoFallback} priority={idx === 0} />
                  </button>
                );
              })}
            </div>

            {/* Mobile 2-Column Grid */}
            <div className="grid grid-cols-2 gap-3 md:hidden">
              {gallery.map((img, idx) => {
                const isLead = idx === 0;
                return (
                  <button
                    key={img.id || idx}
                    type="button"
                    onClick={(e) => openLightbox(idx, e.currentTarget)}
                    aria-label={img.caption || img.altText}
                    className={`group relative overflow-hidden rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-100 dark:bg-gray-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 ${
                      isLead ? "col-span-2 aspect-[16/10]" : "aspect-[4/3]"
                    }`}
                  >
                    <GalleryPhoto img={img} fallbackText={t.photoFallback} />
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {/* 6. Closing Red CTA Card */}
        <section aria-label="Contact CTA">
          <div className="rounded-2xl bg-brand-600 px-6 py-7 sm:px-10 sm:py-9 flex flex-col sm:flex-row sm:items-center justify-between gap-5 shadow-md">
            <div className="space-y-1.5">
              <h2 className="text-xl sm:text-2xl font-extrabold text-white">{t.closingTitle}</h2>
              <p className="text-xs sm:text-sm text-white/90 leading-relaxed">{t.closingDesc}</p>
            </div>
            <Link
              href="/"
              onClick={(e) => {
                e.preventDefault();
                navigateToHomeSection("contact", pathname, router);
              }}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-white hover:bg-gray-100 px-6 py-3 text-sm font-bold text-brand-700 shadow-sm transition-colors shrink-0"
            >
              <span>{t.contactUs}</span>
              <span>{isRtl ? "←" : "→"}</span>
            </Link>
          </div>
        </section>
      </main>

      {/* Accessible Lightbox */}
      {lightboxIndex !== null && mounted && currentLightboxItem && createPortal(
        <div
          ref={dialogRef}
          role="dialog"
          aria-modal="true"
          aria-label={t.gallery}
          onClick={closeLightbox}
          onTouchStart={(e) => {
            touchStartX.current = e.touches[0].clientX;
          }}
          onTouchEnd={(e) => {
            if (touchStartX.current === null) return;
            const delta = e.changedTouches[0].clientX - touchStartX.current;
            touchStartX.current = null;
            if (Math.abs(delta) < 40) return;
            if (delta > 0) {
              if (isRtl) goNext();
              else goPrev();
            } else {
              if (isRtl) goPrev();
              else goNext();
            }
          }}
          className="fixed inset-0 z-[999999] flex flex-col items-center justify-center bg-black/92 p-4"
        >
          {/* Top Bar: Counter + Close */}
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-5xl flex items-center justify-between text-white pb-3"
          >
            <span dir="ltr" className="rounded-full bg-white/15 px-3 py-1 text-xs font-bold">
              {lightboxIndex + 1} / {gallery.length}
            </span>

            <button
              ref={closeBtnRef}
              type="button"
              onClick={closeLightbox}
              aria-label={t.closeLightbox}
              className="rounded-full bg-white/15 hover:bg-white/25 px-3 py-1.5 text-sm font-bold text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              ✕
            </button>
          </div>

          {/* Image + Prev/Next Controls */}
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative flex items-center justify-center w-full max-w-5xl flex-1 max-h-[78vh]"
          >
            {gallery.length > 1 && (
              <button
                type="button"
                onClick={isRtl ? goNext : goPrev}
                aria-label={isRtl ? t.nextPhoto : t.prevPhoto}
                className="absolute start-2 z-10 h-10 w-10 rounded-full bg-white/15 hover:bg-white/30 text-white text-lg font-bold flex items-center justify-center focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                {isRtl ? "→" : "←"}
              </button>
            )}

            <div className="relative flex items-center justify-center w-full h-full px-12">
              <Image
                src={resolveMediaUrl(currentLightboxItem.imageUrl)}
                alt={currentLightboxItem.altText}
                width={currentLightboxItem.width > 0 ? currentLightboxItem.width : 1600}
                height={currentLightboxItem.height > 0 ? currentLightboxItem.height : 1000}
                unoptimized={resolveMediaUrl(currentLightboxItem.imageUrl).startsWith("http://localhost") || resolveMediaUrl(currentLightboxItem.imageUrl).startsWith("http://127.0.0.1")}
                className="max-h-[74vh] w-auto h-auto object-contain rounded-lg"
                priority
              />
            </div>

            {gallery.length > 1 && (
              <button
                type="button"
                onClick={isRtl ? goPrev : goNext}
                aria-label={isRtl ? t.prevPhoto : t.nextPhoto}
                className="absolute end-2 z-10 h-10 w-10 rounded-full bg-white/15 hover:bg-white/30 text-white text-lg font-bold flex items-center justify-center focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                {isRtl ? "←" : "→"}
              </button>
            )}
          </div>

          {/* Caption */}
          {(currentLightboxItem.caption || currentLightboxItem.altText) && (
            <p
              onClick={(e) => e.stopPropagation()}
              className="mt-3 max-w-2xl text-center text-xs sm:text-sm text-gray-200"
            >
              {currentLightboxItem.caption || currentLightboxItem.altText}
            </p>
          )}
        </div>,
        document.body
      )}
    </div>
  );
};

export const PublicAboutPreviewLoader: React.FC<{ locale: string }> = ({ locale }) => {
  const { isLoading: authLoading, hasPermission, isAuthenticated } = useAuth();
  const currentLocale = (locale === "en" || locale === "tr" ? locale : "ar") as "ar" | "en" | "tr";
  const t = ABOUT_LABELS[currentLocale] || ABOUT_LABELS.ar;

  const [data, setData] = useState<PublicAboutPageDto | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [fetching, setFetching] = useState(true);

  useEffect(() => {
    if (authLoading) return;
    if (!isAuthenticated || !hasPermission("Permissions.AboutPage.Manage")) {
      setFetching(false);
      return;
    }

    let active = true;
    setFetching(true);
    getAdminAboutPagePreview(locale)
      .then((res) => {
        if (active) setData(res);
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof ApiError ? err.message : t.unauthorizedDesc);
        }
      })
      .finally(() => {
        if (active) setFetching(false);
      });

    return () => {
      active = false;
    };
  }, [authLoading, hasPermission, isAuthenticated, locale, t.unauthorizedDesc]);

  if (authLoading || fetching) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-6 animate-pulse">
        <div className="h-8 w-56 rounded bg-gray-200 dark:bg-gray-800" />
        <div className="h-64 w-full rounded-2xl bg-gray-200 dark:bg-gray-800" />
      </div>
    );
  }

  if (!isAuthenticated || !hasPermission("Permissions.AboutPage.Manage") || error || !data) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="text-2xl font-extrabold text-gray-900 dark:text-white">{t.unauthorizedTitle}</h1>
        <p className="text-sm text-gray-600 dark:text-gray-400">{error || t.unauthorizedDesc}</p>
        <Link
          href="/"
          className="inline-flex items-center rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-bold text-white"
        >
          {t.backHome}
        </Link>
      </div>
    );
  }

  return <PublicAboutPageClient data={data} locale={locale} isPreview={true} />;
};
