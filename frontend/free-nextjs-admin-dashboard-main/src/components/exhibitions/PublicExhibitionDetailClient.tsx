"use client";

import React, { useState, useEffect, useMemo } from "react";
import Image from "next/image";
import { createPortal } from "react-dom";
import { Link, usePathname, useRouter } from "@/i18n/routing";
import { useLanguage } from "@/context/LanguageContext";
import { SupportedLanguage } from "@/i18n/translations";
import { navigateToHomeSection } from "@/lib/utils/scrollToHomeSection";
import { PublicExhibitionDetail, PublicExhibitionListItem } from "@/types/entities";
import { isLocalMediaUrl, resolveMediaUrl } from "@/lib/api/config";
import { ServiceIcon } from "@/components/common/ServiceIcon";
import { ExhibitionRegisterModal } from "@/components/exhibitions/ExhibitionRegisterModal";
import { getRegistrationMessages } from "@/lib/utils/whatsappRegistration";

interface Props {
  expo: PublicExhibitionDetail;
  locale: string;
  visitorProgramTitle: string;
  visitorProgramSubtitle: string;
  eventType?: number;
  relatedEvents?: PublicExhibitionListItem[];
}

const exhibitionLabels = {
  ar: {
    home: "الرئيسية",
    section: "المعارض",
    sectors: "القطاعات",
    aboutNav: "من نحن",
    contactUs: "تواصل معنا",
    upcoming: "قادم قريباً",
    ongoing: "جاري الآن",
    past: "منتهي",
    edition: (n: number, y: number) => `النسخة ${n} · ${y}`,
    downloadBrochure: "تحميل البروشور (PDF)",
    officialWebsite: "الموقع الرسمي",
    relatedTitle: "معارض ذات صلة",
    date: "التاريخ",
    openingHours: "ساعات العمل",
    venue: "المكان",
    organizer: "الجهة المنظمة",
    aboutEvent: "عن المعرض",
    gallery: "معرض الصور",
    participatingSectors: "القطاعات المشاركة",
    venueLocation: "موقع المعرض",
    openInMaps: "افتح في الخرائط",
    startsInDays: (d: number) => `يبدأ بعد ${d} يوم`,
    planVisitTitle: "خطط لزيارتك الآن",
    planVisitDesc: "تواصل معنا للاستفسار عن المعرض وتفاصيل الحضور وخدمات الزوار",
    shareEvent: "مشاركة المعرض",
    copiedLink: "تم نسخ رابط المعرض!",
    discoverMore: "اكتشف المزيد من المعارض",
    discoverMoreSub: "معارض عالمية في قطاعات متعددة على مدار العام",
    browseAll: "تصفح كل المعارض",
    rights: "جميع الحقوق محفوظة.",
    noCover: "لا توجد صورة غلاف",
  },
  en: {
    home: "Home",
    section: "Exhibitions",
    sectors: "Sectors",
    aboutNav: "About Us",
    contactUs: "Contact Us",
    upcoming: "Upcoming",
    ongoing: "Ongoing",
    past: "Past",
    edition: (n: number, y: number) => `Edition ${n} · ${y}`,
    downloadBrochure: "Download Brochure (PDF)",
    officialWebsite: "Official Website",
    relatedTitle: "Related Exhibitions",
    date: "Date",
    openingHours: "Opening Hours",
    venue: "Venue",
    organizer: "Organizer",
    aboutEvent: "About the Exhibition",
    gallery: "Photo Gallery",
    participatingSectors: "Participating Sectors",
    venueLocation: "Venue Location",
    openInMaps: "Open in Maps",
    startsInDays: (d: number) => `Starts in ${d} days`,
    planVisitTitle: "Plan Your Visit",
    planVisitDesc: "Contact us for exhibition inquiries, attendance details, and visitor services.",
    shareEvent: "Share Exhibition",
    copiedLink: "Exhibition link copied!",
    discoverMore: "Discover More Exhibitions",
    discoverMoreSub: "Global exhibitions across multiple industries year-round",
    browseAll: "Browse All Exhibitions",
    rights: "All rights reserved.",
    noCover: "No cover image",
  },
  tr: {
    home: "Anasayfa",
    section: "Fuarlar",
    sectors: "Sektörler",
    aboutNav: "Hakkımızda",
    contactUs: "İletişim",
    upcoming: "Yakında",
    ongoing: "Devam Ediyor",
    past: "Tamamlandı",
    edition: (n: number, y: number) => `${n}. Edisyon · ${y}`,
    downloadBrochure: "Broşürü İndir (PDF)",
    officialWebsite: "Resmi Web Sitesi",
    relatedTitle: "Benzer Fuarlar",
    date: "Tarih",
    openingHours: "Ziyaret Saatleri",
    venue: "Fuar Alanı",
    organizer: "Organizatör",
    aboutEvent: "Fuar Hakkında",
    gallery: "Fotoğraf Galerisi",
    participatingSectors: "Katılımcı Sektörler",
    venueLocation: "Fuar Konumu",
    openInMaps: "Haritada Aç",
    startsInDays: (d: number) => `${d} gün sonra başlıyor`,
    planVisitTitle: "Ziyaretinizi Planlayın",
    planVisitDesc: "Fuar hakkında bilgi ve ziyaretçi hizmetleri için bizimle iletişime geçin.",
    shareEvent: "Fuarı Paylaş",
    copiedLink: "Fuar bağlantısı kopyalandı!",
    discoverMore: "Daha Fazla Fuar Keşfedin",
    discoverMoreSub: "Yıl boyunca birçok sektörde uluslararası fuarlar",
    browseAll: "Tüm Fuarları Gör",
    rights: "Tüm hakları saklıdır.",
    noCover: "Kapak görseli yok",
  },
};

const conferenceLabels = {
  ar: {
    ...exhibitionLabels.ar,
    section: "المؤتمرات",
    aboutEvent: "عن المؤتمر",
    venueLocation: "موقع المؤتمر",
    planVisitDesc: "تواصل معنا للاستفسار عن المؤتمر وتفاصيل الحضور وخدمات الزوار",
    shareEvent: "مشاركة المؤتمر",
    copiedLink: "تم نسخ رابط المؤتمر!",
    discoverMore: "اكتشف المزيد من المؤتمرات",
    discoverMoreSub: "مؤتمرات ومنتديات دولية في قطاعات متعددة على مدار العام",
    browseAll: "تصفح كل المؤتمرات",
    relatedTitle: "مؤتمرات ذات صلة",
  },
  en: {
    ...exhibitionLabels.en,
    section: "Conferences",
    aboutEvent: "About the Conference",
    venueLocation: "Conference Venue",
    planVisitDesc: "Contact us for conference inquiries, attendance details, and visitor services.",
    shareEvent: "Share Conference",
    copiedLink: "Conference link copied!",
    discoverMore: "Discover More Conferences",
    discoverMoreSub: "International conferences and summits across multiple industries year-round",
    browseAll: "Browse All Conferences",
    relatedTitle: "Related Conferences",
  },
  tr: {
    ...exhibitionLabels.tr,
    section: "Konferanslar",
    venue: "Konferans Alanı",
    aboutEvent: "Konferans Hakkında",
    venueLocation: "Konferans Konumu",
    planVisitDesc: "Konferans hakkında bilgi ve ziyaretçi hizmetleri için bizimle iletişime geçin.",
    shareEvent: "Konferansı Paylaş",
    copiedLink: "Konferans bağlantısı kopyalandı!",
    discoverMore: "Daha Fazla Konferans Keşfedin",
    discoverMoreSub: "Yıl boyunca birçok sektörde uluslararası konferanslar ve zirveler",
    browseAll: "Tüm Konferansları Gör",
    relatedTitle: "Benzer Konferanslar",
  },
};

export const PublicExhibitionDetailClient: React.FC<Props> = ({
  expo,
  locale,
  visitorProgramTitle,
  visitorProgramSubtitle,
  eventType,
  relatedEvents = [],
}) => {
  const isAr = locale === "ar";
  const dir = isAr ? "rtl" : "ltr";
  const resolvedType = eventType ?? expo.type ?? 1;
  const isConference = resolvedType === 2;
  const basePath = isConference ? "/conferences" : "/exhibitions";
  const palette = isConference ? conferenceLabels : exhibitionLabels;
  const t = palette[locale as keyof typeof palette] || palette.en;

  const [shareToast, setShareToast] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const pathname = usePathname();
  const router = useRouter();
  const { setLocaleAlternates } = useLanguage();
  const [registerOpen, setRegisterOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    if (!expo.alternates || expo.alternates.length === 0) {
      setLocaleAlternates(null);
      return;
    }
    const map: Partial<Record<SupportedLanguage, string>> = {};
    for (const alt of expo.alternates) {
      if (alt.locale === "ar" || alt.locale === "en" || alt.locale === "tr") {
        map[alt.locale] = `${basePath}/${alt.slug}`;
      }
    }
    setLocaleAlternates(map);
    return () => setLocaleAlternates(null);
  }, [expo.alternates, basePath, setLocaleAlternates]);

  const regMessages = useMemo(() => getRegistrationMessages(locale, resolvedType), [locale, resolvedType]);
  const canRegister = expo.temporalStatus !== 2 && Boolean(expo.registrationWhatsAppNumber);

  useEffect(() => {
    setMounted(true);
  }, []);

  const galleryImages = useMemo(() => expo.gallery || [], [expo.gallery]);

  useEffect(() => {
    if (lightboxIndex === null) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLightboxIndex(null);
      if (e.key === "ArrowRight") {
        setLightboxIndex((i) => (i === null ? null : (i + (isAr ? -1 : 1) + galleryImages.length) % galleryImages.length));
      }
      if (e.key === "ArrowLeft") {
        setLightboxIndex((i) => (i === null ? null : (i + (isAr ? 1 : -1) + galleryImages.length) % galleryImages.length));
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [lightboxIndex, galleryImages.length, isAr]);

  const formatDateRange = (start: string, end: string) => {
    const loc = locale === "ar" ? "ar-EG" : locale === "tr" ? "tr-TR" : "en-US";
    const s = new Date(start + "T00:00:00");
    const e = new Date(end + "T00:00:00");
    const fmt = new Intl.DateTimeFormat(loc, { day: "numeric", month: "long", year: "numeric" });
    return `${fmt.format(s)} — ${fmt.format(e)}`;
  };

  const daysUntilStart = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const start = new Date(expo.startDate + "T00:00:00");
    const diff = Math.ceil((start.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
    return diff > 0 ? diff : null;
  }, [expo.startDate]);

  const statusBadge =
    expo.temporalStatus === 0
      ? { label: t.upcoming, cls: "bg-brand-50 text-brand-700 border-brand-200 dark:bg-brand-950/40 dark:text-brand-300 dark:border-brand-900/50", dot: "bg-brand-500" }
      : expo.temporalStatus === 1
      ? { label: t.ongoing, cls: "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-900/50", dot: "bg-emerald-500" }
      : { label: t.past, cls: "bg-gray-100 text-gray-600 border-gray-200 dark:bg-gray-800 dark:text-gray-300 dark:border-gray-700", dot: "bg-gray-400" };

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setShareToast(true);
      setTimeout(() => setShareToast(false), 2500);
    } catch {
      // Ignore clipboard errors
    }
  };

  const hasCoords = Boolean(expo.venue.latitude && expo.venue.longitude);
  const mapsUrl = hasCoords
    ? `https://www.google.com/maps/search/?api=1&query=${expo.venue.latitude},${expo.venue.longitude}`
    : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${expo.venue.name} ${expo.venue.city} ${expo.venue.country}`)}`;

  return (
    <div dir={dir} className="bg-[#f8f9fa] dark:bg-[#0c0d0e] text-gray-900 dark:text-gray-100">
      {/* Hero Section */}
      <section className="bg-gradient-to-b from-white via-[#fdfafa] to-[#f8f9fa] dark:from-[#121316] dark:via-[#101114] dark:to-[#0c0d0e] border-b border-gray-200/70 dark:border-gray-800/70 pt-6 pb-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Breadcrumb */}
          <nav className="flex flex-wrap items-center gap-2 text-xs text-gray-500 dark:text-gray-400 mb-6">
            <Link href="/" className="hover:text-brand-500 transition-colors">{t.home}</Link>
            <span>/</span>
            <Link href={basePath} className="hover:text-brand-500 transition-colors">{t.section}</Link>
            <span>/</span>
            <span className="font-semibold text-gray-800 dark:text-gray-200 truncate">{expo.name}</span>
          </nav>

          {/* Split Hero */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-4">
              {/* Badges */}
              <div className="flex flex-wrap items-center gap-2">
                <span className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold ${statusBadge.cls}`}>
                  <span className={`h-1.5 w-1.5 rounded-full ${statusBadge.dot}`} />
                  {statusBadge.label}
                </span>
                <span className="inline-flex items-center rounded-full border border-gray-200 bg-white px-3 py-1 text-xs font-semibold text-gray-700 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200">
                  {expo.editionNumber ? t.edition(expo.editionNumber, expo.editionYear) : expo.editionYear}
                </span>
              </div>

              {/* Main Title (compact & balanced) */}
              <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 dark:text-white leading-snug">
                {expo.name}
              </h1>

              {expo.shortDescription && (
                <p className="text-sm sm:text-base text-gray-600 dark:text-gray-300 leading-relaxed max-w-2xl">
                  {expo.shortDescription}
                </p>
              )}

              {/* Hero CTAs */}
              {(canRegister || expo.brochureUrl) && (
                <div className="flex flex-wrap items-center gap-3 pt-2">
                  {canRegister && (
                    <button
                      type="button"
                      data-testid="expo-header-register-btn"
                      onClick={() => setRegisterOpen(true)}
                      className="inline-flex items-center gap-2 rounded-xl bg-brand-600 hover:bg-brand-700 px-5 py-2.5 text-sm font-bold text-white shadow-sm transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
                    >
                      <span>{regMessages.cta}</span>
                    </button>
                  )}
                  {expo.brochureUrl && (
                    <a
                      href={resolveMediaUrl(expo.brochureUrl)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 rounded-xl border border-gray-300 bg-white hover:bg-gray-50 px-5 py-2.5 text-sm font-bold text-gray-800 shadow-xs transition-colors dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100 dark:hover:bg-gray-800"
                    >
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                      </svg>
                      <span>{t.downloadBrochure}</span>
                    </a>
                  )}
                </div>
              )}
            </div>

            {/* Cover Image Card */}
            <div className="lg:col-span-5">
              <div className="relative aspect-[16/10] w-full overflow-hidden rounded-2xl border border-gray-200/80 bg-gray-100 shadow-lg dark:border-gray-800 dark:bg-gray-800">
                {expo.coverImageUrl ? (
                  <Image
                    src={resolveMediaUrl(expo.coverImageUrl)}
                    alt={
                      expo.venue?.name && expo.venue?.city && expo.venue.name !== "N/A"
                        ? `${expo.name} — ${expo.venue.name}, ${expo.venue.city}`
                        : expo.name
                    }
                    fill
                    priority
                    fetchPriority="high"
                    unoptimized={isLocalMediaUrl(resolveMediaUrl(expo.coverImageUrl))}
                    className="object-cover"
                    sizes="(max-width: 1024px) 100vw, 480px"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-xs font-medium text-gray-400">
                    {t.noCover}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* 4-Column Quick Info Strip */}
          <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x sm:rtl:divide-x-reverse divide-gray-200 dark:divide-gray-800 rounded-2xl border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-[#141518]">
            <div className="flex items-center gap-3 p-4">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-950/50 dark:text-brand-400">
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
              </div>
              <div className="min-w-0">
                <span className="block text-[11px] font-medium text-gray-400">{t.date}</span>
                <time
                  dateTime={expo.startDate}
                  className="block text-xs sm:text-sm font-bold text-gray-900 dark:text-white truncate"
                >
                  {formatDateRange(expo.startDate, expo.endDate)}
                </time>
              </div>
            </div>

            <div className="flex items-center gap-3 p-4">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-950/50 dark:text-brand-400">
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <div className="min-w-0">
                <span className="block text-[11px] font-medium text-gray-400">{t.openingHours}</span>
                <span className="block text-xs sm:text-sm font-bold text-gray-900 dark:text-white truncate" dir="ltr">
                  {expo.openingHours || "—"}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-3 p-4">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-950/50 dark:text-brand-400">
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
              </div>
              <div className="min-w-0">
                <span className="block text-[11px] font-medium text-gray-400">{t.venue}</span>
                <span className="block text-xs sm:text-sm font-bold text-gray-900 dark:text-white truncate">
                  {expo.venue.name}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-3 p-4">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-950/50 dark:text-brand-400">
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5" />
                </svg>
              </div>
              <div className="min-w-0">
                <span className="block text-[11px] font-medium text-gray-400">{t.organizer}</span>
                <span className="block text-xs sm:text-sm font-bold text-gray-900 dark:text-white truncate">
                  {expo.organizerName || "—"}
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Content + Sticky Sidebar */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Main Column */}
          <div className="lg:col-span-8 space-y-8">
            {/* About the Exhibition */}
            {expo.description && (
              <section className="rounded-2xl border border-gray-200 bg-white p-6 sm:p-7 shadow-sm dark:border-gray-800 dark:bg-[#141518]">
                <div className="flex items-center gap-2.5 mb-4">
                  <span className="h-5 w-1 rounded-full bg-brand-600" />
                  <h2 className="text-lg font-bold text-gray-900 dark:text-white">{t.aboutEvent}</h2>
                </div>
                <div
                  className="text-sm sm:text-[15px] text-gray-700 dark:text-gray-300 leading-relaxed [&_p]:mb-3 [&_ul]:list-disc [&_ul]:ps-6 [&_ul]:mb-3 [&_ol]:list-decimal [&_ol]:ps-6 [&_ol]:mb-3 [&_li]:mb-1.5 [&_h2]:text-base [&_h2]:font-bold [&_h2]:text-gray-900 dark:[&_h2]:text-white [&_h2]:mt-4 [&_h2]:mb-2 [&_h3]:text-sm [&_h3]:font-semibold [&_h3]:text-gray-900 dark:[&_h3]:text-white [&_h3]:mt-3 [&_h3]:mb-1.5 [&_a]:text-brand-600 dark:[&_a]:text-brand-400 [&_a]:underline"
                  dangerouslySetInnerHTML={{ __html: expo.description }}
                />
              </section>
            )}

            {/* Photo Gallery */}
            {galleryImages.length > 0 && (
              <section className="rounded-2xl border border-gray-200 bg-white p-6 sm:p-7 shadow-sm dark:border-gray-800 dark:bg-[#141518]">
                <div className="flex items-center gap-2.5 mb-4">
                  <span className="h-5 w-1 rounded-full bg-brand-600" />
                  <h2 className="text-lg font-bold text-gray-900 dark:text-white">{t.gallery}</h2>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {galleryImages.map((imgUrl, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setLightboxIndex(idx)}
                      className={`group relative overflow-hidden rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-100 dark:bg-gray-800 ${
                        idx === 0 && galleryImages.length > 2 ? "col-span-2 aspect-[16/9]" : "aspect-[4/3]"
                      }`}
                    >
                      <Image
                        src={resolveMediaUrl(imgUrl)}
                        alt={`${expo.name} — ${isAr ? "صورة" : locale === "tr" ? "Fotoğraf" : "Photo"} ${idx + 1}`}
                        fill
                        sizes={
                          idx === 0 && galleryImages.length > 2
                            ? "(max-width: 640px) 100vw, 500px"
                            : "(max-width: 640px) 50vw, 250px"
                        }
                        unoptimized={isLocalMediaUrl(resolveMediaUrl(imgUrl))}
                        className="object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                    </button>
                  ))}
                </div>
              </section>
            )}

            {/* Participating Sectors */}
            {expo.sectors && expo.sectors.length > 0 && (
              <section className="rounded-2xl border border-gray-200 bg-white p-6 sm:p-7 shadow-sm dark:border-gray-800 dark:bg-[#141518]">
                <div className="flex items-center gap-2.5 mb-4">
                  <span className="h-5 w-1 rounded-full bg-brand-600" />
                  <h2 className="text-lg font-bold text-gray-900 dark:text-white">{t.participatingSectors}</h2>
                </div>
                <div className="flex flex-wrap gap-2.5">
                  {expo.sectors.map((sec) => (
                    <Link
                      key={sec.id}
                      href={`${basePath}?sector=${encodeURIComponent(sec.slug)}`}
                      prefetch={false}
                      className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-gray-50 hover:border-brand-400 hover:text-brand-600 px-3.5 py-2 text-xs sm:text-sm font-semibold text-gray-800 dark:border-gray-700 dark:bg-gray-800/70 dark:text-gray-200 dark:hover:border-brand-500 transition-colors"
                    >
                      <ServiceIcon iconUrl={sec.iconUrl} alt={sec.name} sizeClass="w-4 h-4" />
                      <span>{sec.name}</span>
                    </Link>
                  ))}
                </div>
              </section>
            )}

            {/* Visitor Services (International Visitor Program - Display Only) */}
            {expo.visitorServices && expo.visitorServices.length > 0 && (
              <section
                aria-labelledby="visitor-program-heading"
                className="rounded-2xl border border-gray-200 bg-white p-6 sm:p-7 shadow-sm dark:border-gray-800 dark:bg-[#141518]"
              >
                <div className="mb-5">
                  <div className="flex items-center gap-2.5">
                    <span className="h-5 w-1 rounded-full bg-brand-600" />
                    <h2 id="visitor-program-heading" className="text-lg font-bold text-gray-900 dark:text-white">
                      {visitorProgramTitle}
                    </h2>
                  </div>
                  <p className="mt-1 text-xs sm:text-sm text-gray-500 dark:text-gray-400">
                    {visitorProgramSubtitle}
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {expo.visitorServices.map((service) => (
                    <div
                      key={service.id}
                      className="flex flex-col gap-2.5 p-4 rounded-xl bg-gray-50 dark:bg-gray-900/50 border border-gray-100 dark:border-gray-800"
                    >
                      <div className="w-10 h-10 rounded-xl bg-brand-50 dark:bg-brand-950/50 border border-brand-100 dark:border-brand-900/50 flex items-center justify-center p-2">
                        <ServiceIcon iconUrl={service.iconUrl} alt={service.name} sizeClass="w-5 h-5" />
                      </div>
                      <h3 className="text-sm font-bold text-gray-900 dark:text-white leading-snug">{service.name}</h3>
                      {service.description && (
                        <p className="text-xs text-gray-600 dark:text-gray-300 leading-relaxed">{service.description}</p>
                      )}
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Venue Location */}
            <section className="rounded-2xl border border-gray-200 bg-white p-6 sm:p-7 shadow-sm dark:border-gray-800 dark:bg-[#141518]">
              <div className="flex items-center gap-2.5 mb-3">
                <span className="h-5 w-1 rounded-full bg-brand-600" />
                <h2 className="text-lg font-bold text-gray-900 dark:text-white">{t.venueLocation}</h2>
              </div>
              <p className="text-sm font-bold text-gray-900 dark:text-white">{expo.venue.name}</p>
              <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-0.5 mb-4">
                {expo.venue.address} — {expo.venue.city}, {expo.venue.country}
              </p>

              {hasCoords && (
                <div className="overflow-hidden rounded-xl border border-gray-200 dark:border-gray-800 mb-4 h-56 bg-gray-100 dark:bg-gray-800">
                  <iframe
                    title={expo.venue.name}
                    className="w-full h-full border-0"
                    loading="lazy"
                    src={`https://www.openstreetmap.org/export/embed.html?bbox=${Number(expo.venue.longitude) - 0.02}%2C${Number(expo.venue.latitude) - 0.02}%2C${Number(expo.venue.longitude) + 0.02}%2C${Number(expo.venue.latitude) + 0.02}&layer=mapnik&marker=${expo.venue.latitude}%2C${expo.venue.longitude}`}
                  />
                </div>
              )}

              <div className="flex flex-wrap gap-3">
                <a
                  href={mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-xl bg-brand-600 hover:bg-brand-700 px-4 py-2 text-xs sm:text-sm font-bold text-white transition-colors"
                >
                  {t.openInMaps}
                </a>
              </div>
            </section>
          </div>

          {/* Sticky Sidebar */}
          <aside className="lg:col-span-4 space-y-4 lg:sticky lg:top-24 lg:self-start">
            {/* Plan Your Visit Card */}
            <div className="rounded-2xl border border-brand-200/70 bg-gradient-to-b from-brand-50/60 to-white p-6 shadow-sm dark:border-brand-900/40 dark:from-brand-950/20 dark:to-[#141518]">
              <div className="flex justify-center mb-3">
                <span className="rounded-full bg-white px-3 py-1 text-xs font-bold text-brand-700 shadow-xs border border-brand-100 dark:bg-gray-900 dark:text-brand-300 dark:border-brand-900/50">
                  {daysUntilStart ? t.startsInDays(daysUntilStart) : statusBadge.label}
                </span>
              </div>
              <h3 className="text-base font-bold text-center text-gray-900 dark:text-white">{t.planVisitTitle}</h3>
              <p className="mt-1.5 text-xs text-center text-gray-600 dark:text-gray-400 leading-relaxed">
                {t.planVisitDesc}
              </p>

              <div className="mt-5 space-y-2.5">
                {canRegister && (
                  <button
                    type="button"
                    data-testid="expo-sidebar-register-btn"
                    onClick={() => setRegisterOpen(true)}
                    className="flex w-full items-center justify-center rounded-xl bg-brand-600 hover:bg-brand-700 px-4 py-2.5 text-sm font-bold text-white shadow-sm transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
                  >
                    {regMessages.cta}
                  </button>
                )}
                <Link
                  href="/"
                  onClick={(e) => {
                    e.preventDefault();
                    navigateToHomeSection("contact", pathname, router);
                  }}
                  className={
                    canRegister
                      ? "flex w-full items-center justify-center rounded-xl border border-gray-300 bg-white hover:bg-gray-50 px-4 py-2.5 text-sm font-semibold text-gray-800 transition-colors dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200 dark:hover:bg-gray-800"
                      : "flex w-full items-center justify-center rounded-xl bg-brand-600 hover:bg-brand-700 px-4 py-2.5 text-sm font-bold text-white shadow-sm transition-colors"
                  }
                >
                  {t.contactUs}
                </Link>
              </div>
            </div>

            {/* Quick Links Card */}
            <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-[#141518] divide-y divide-gray-100 dark:divide-gray-800 text-sm">
              {expo.officialWebsiteUrl && (
                <a
                  href={expo.officialWebsiteUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between py-3 font-semibold text-gray-700 hover:text-brand-600 dark:text-gray-200 dark:hover:text-brand-400 transition-colors"
                >
                  <span>{t.officialWebsite}</span>
                  <span>↗</span>
                </a>
              )}
              {expo.brochureUrl && (
                <a
                  href={resolveMediaUrl(expo.brochureUrl)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between py-3 font-semibold text-gray-700 hover:text-brand-600 dark:text-gray-200 dark:hover:text-brand-400 transition-colors"
                >
                  <span>{t.downloadBrochure}</span>
                  <span>↓</span>
                </a>
              )}
              <button
                type="button"
                onClick={handleShare}
                className="flex w-full items-center justify-between py-3 font-semibold text-gray-700 hover:text-brand-600 dark:text-gray-200 dark:hover:text-brand-400 transition-colors text-start"
              >
                <span>{shareToast ? t.copiedLink : t.shareEvent}</span>
                <span>🔗</span>
              </button>
            </div>

            {/* Discover More Exhibitions CTA Card */}
            <div className="rounded-2xl bg-[#111315] dark:bg-[#17191d] p-5 border border-gray-800 shadow-sm">
              <h3 className="text-base font-bold text-white">{t.discoverMore}</h3>
              <p className="text-xs text-gray-400 mt-1.5 leading-relaxed">{t.discoverMoreSub}</p>
              <Link
                href={basePath}
                className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-brand-600 hover:bg-brand-700 px-4 py-2.5 text-sm font-bold text-white shadow-sm transition-colors"
              >
                <span>{t.browseAll}</span>
                <span>{isAr ? "←" : "→"}</span>
              </Link>
            </div>
          </aside>
        </div>

        {/* Related Events */}
        {relatedEvents.length > 0 && (
          <section className="mt-12 pt-8 border-t border-gray-200 dark:border-gray-800">
            <div className="flex items-center justify-between gap-4 mb-6">
              <div className="flex items-center gap-2.5">
                <span className="h-5 w-1 rounded-full bg-brand-600" />
                <h2 className="text-xl font-bold text-gray-900 dark:text-white">{t.relatedTitle}</h2>
              </div>
              <Link
                href={basePath}
                className="text-xs sm:text-sm font-semibold text-brand-600 hover:text-brand-700 dark:text-brand-400"
              >
                {t.browseAll}
              </Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {relatedEvents.map((rel) => (
                <Link
                  key={rel.id}
                  href={`${basePath}/${rel.slug}`}
                  prefetch={false}
                  className="group rounded-2xl border border-gray-200 bg-white p-5 shadow-xs hover:border-brand-400 hover:shadow-md transition-all dark:border-gray-800 dark:bg-[#141518]"
                >
                  <h3 className="text-base font-bold text-gray-900 dark:text-white group-hover:text-brand-600 dark:group-hover:text-brand-400 line-clamp-2">
                    {rel.name}
                  </h3>
                  <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                    {rel.venueCity}, {rel.venueCountry} · {formatDateRange(rel.startDate, rel.endDate)}
                  </p>
                  {rel.shortDescription && (
                    <p className="mt-2 text-xs text-gray-600 dark:text-gray-300 line-clamp-2">
                      {rel.shortDescription}
                    </p>
                  )}
                </Link>
              ))}
            </div>
          </section>
        )}
      </main>

      {/* Gallery Lightbox */}
      {lightboxIndex !== null && mounted && galleryImages[lightboxIndex] && createPortal(
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setLightboxIndex(null)}
          className="fixed inset-0 z-[999999] flex items-center justify-center bg-black/90 p-4"
        >
          <button
            type="button"
            onClick={() => setLightboxIndex(null)}
            className="absolute top-4 end-4 rounded-full bg-white/10 p-2 text-white hover:bg-white/20"
            aria-label="Close"
          >
            ✕
          </button>
          <div onClick={(e) => e.stopPropagation()} className="relative max-w-4xl w-full max-h-[85vh] aspect-[16/10]">
            <Image
              src={resolveMediaUrl(galleryImages[lightboxIndex])}
              alt={expo.name}
              fill
              sizes="(max-width: 1024px) 100vw, 896px"
              unoptimized={isLocalMediaUrl(resolveMediaUrl(galleryImages[lightboxIndex]))}
              className="object-contain"
            />
          </div>
        </div>,
        document.body
      )}

      {/* Mobile Sticky Registration Bar */}
      {canRegister && (
        <div
          data-testid="expo-mobile-sticky-bar"
          className="lg:hidden fixed inset-x-0 bottom-0 z-40 border-t border-gray-200/90 dark:border-gray-800 bg-white/95 dark:bg-[#141518]/95 backdrop-blur-md px-4 pt-3 shadow-[0_-4px_20px_rgba(0,0,0,0.08)]"
          style={{ paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))" }}
        >
          <button
            type="button"
            data-testid="expo-mobile-register-btn"
            onClick={() => setRegisterOpen(true)}
            className="flex w-full min-h-[44px] items-center justify-center rounded-xl bg-brand-600 hover:bg-brand-700 px-5 py-2.5 text-sm font-bold text-white shadow-sm transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
          >
            {regMessages.cta}
          </button>
        </div>
      )}

      {/* WhatsApp Registration Modal */}
      {canRegister && expo.registrationWhatsAppNumber && (
        <ExhibitionRegisterModal
          isOpen={registerOpen}
          onClose={() => setRegisterOpen(false)}
          exhibitionName={expo.name}
          dateRange={formatDateRange(expo.startDate, expo.endDate)}
          whatsAppDigits={expo.registrationWhatsAppNumber}
          locale={locale}
          eventType={resolvedType}
        />
      )}
    </div>
  );
};
