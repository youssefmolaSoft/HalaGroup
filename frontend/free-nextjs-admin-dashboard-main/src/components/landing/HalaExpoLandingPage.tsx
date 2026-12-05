"use client";

import React, { useState, useEffect, useMemo } from "react";
import { Link, useRouter } from "@/i18n/routing";
import Image from "next/image";
import { CustomDropdown, DropdownOption } from "@/components/common/CustomDropdown";
import { ServiceIcon } from "@/components/common/ServiceIcon";
import { ExhibitionRegisterModal } from "@/components/exhibitions/ExhibitionRegisterModal";
import { getRegistrationMessages } from "@/lib/utils/whatsappRegistration";
import { useLanguage } from "@/context/LanguageContext";
import { PublicExhibitionDetail, PublicExhibitionListItem, Sector, VisitorServiceBrief } from "@/types/entities";
import { isLocalMediaUrl, resolveMediaUrl } from "@/lib/api/config";
import { getFeaturedExhibition, getUpcomingExhibitions } from "@/lib/api/exhibitions";
import { getPublicSectors } from "@/lib/api/sectors";
import { getPublicHero, PublicHeroDto } from "@/lib/api/siteContent";

// Swiper for sleek horizontal carousels
import { Swiper, SwiperSlide } from "swiper/react";
import type { Swiper as SwiperType } from "swiper";
import { Navigation, FreeMode } from "swiper/modules";
import "swiper/css";
import "swiper/css/navigation";
import "swiper/css/free-mode";

interface HalaExpoLandingPageProps {
  initialFeatured?: PublicExhibitionDetail | null;
  initialUpcoming?: PublicExhibitionListItem[];
  initialSectors?: Sector[];
  initialHero?: PublicHeroDto | null;
  sectionsSlot?: React.ReactNode;
  locale?: string;
}

// Helper: Format exhibition date range (e.g. 18 – 22 فبراير 2027 or 28 أكتوبر – 2 نوفمبر 2026)
function formatExhibitionDates(startDateStr?: string, endDateStr?: string, locale: string = "ar") {
  if (!startDateStr) return "";
  try {
    const intlLocale = locale === "ar" ? "ar-EG" : locale === "tr" ? "tr-TR" : "en-US";
    const start = new Date(startDateStr);
    if (!endDateStr) {
      return new Intl.DateTimeFormat(intlLocale, { day: "numeric", month: "long", year: "numeric" }).format(start);
    }
    const end = new Date(endDateStr);
    const startYear = start.getFullYear();
    const endYear = end.getFullYear();
    const startMonth = start.getMonth();
    const endMonth = end.getMonth();
    const startDay = start.getDate();
    const endDay = end.getDate();

    if (startYear === endYear && startMonth === endMonth && startDay === endDay) {
      return new Intl.DateTimeFormat(intlLocale, { day: "numeric", month: "long", year: "numeric" }).format(start);
    }

    const monthFmt = new Intl.DateTimeFormat(intlLocale, { month: "long" });
    const sMonth = monthFmt.format(start);
    const eMonth = monthFmt.format(end);

    if (startYear === endYear && startMonth === endMonth) {
      // Same month & year: 18 – 22 فبراير 2027
      return `${startDay} – ${endDay} ${sMonth} ${startYear}`;
    }

    if (startYear === endYear) {
      // Different months, same year: 28 أكتوبر – 2 نوفمبر 2026 / 28 Ekim – 2 Kasım 2026
      return `${startDay} ${sMonth} – ${endDay} ${eMonth} ${startYear}`;
    }

    // Different years: 28 ديسمبر 2026 – 4 يناير 2027
    return `${startDay} ${sMonth} ${startYear} – ${endDay} ${eMonth} ${endYear}`;
  } catch {
    return startDateStr || "";
  }
}

// Helper: Extract Day & Month for card corner badge (e.g. Day: 18, Month: فبراير)
function getExhibitionDateBadge(dateStr?: string, locale: string = "ar") {
  if (!dateStr) return { day: "01", month: "---" };
  try {
    const d = new Date(dateStr);
    const day = String(d.getDate()).padStart(2, "0");
    const month = d.toLocaleDateString(locale === "ar" ? "ar-EG" : locale === "tr" ? "tr-TR" : "en-US", {
      month: "short",
    });
    return { day, month };
  } catch {
    return { day: "01", month: "---" };
  }
}

// Helper: Calculate remaining time until target date
function calculateTimeLeft(targetDateStr?: string) {
  if (!targetDateStr) {
    return { days: 42, hours: 14, minutes: 28, seconds: 50 };
  }
  const diff = new Date(targetDateStr).getTime() - new Date().getTime();
  if (diff <= 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0 };
  }
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const minutes = Math.floor((diff / (1000 * 60)) % 60);
  const seconds = Math.floor((diff / 1000) % 60);
  return { days, hours, minutes, seconds };
}

const EMPTY_UPCOMING: PublicExhibitionListItem[] = [];
const EMPTY_SECTORS: Sector[] = [];

export default function HalaExpoLandingPage({
  initialFeatured,
  initialUpcoming = EMPTY_UPCOMING,
  initialSectors = EMPTY_SECTORS,
  initialHero,
  sectionsSlot = null,
  locale: propLocale,
}: HalaExpoLandingPageProps) {
  const { t, dir, language } = useLanguage();
  const router = useRouter();
  const currentLocale = language || propLocale || "ar";
  const isAr = currentLocale === "ar" || dir === "rtl";

  // Data states
  const [featured, setFeatured] = useState<PublicExhibitionDetail | null>(initialFeatured || null);
  const [upcoming, setUpcoming] = useState<PublicExhibitionListItem[]>(initialUpcoming);
  const [sectors, setSectors] = useState<Sector[]>(initialSectors);
  const [heroContent, setHeroContent] = useState<PublicHeroDto | null>(initialHero || null);

  useEffect(() => {
    let active = true;
    getPublicHero(currentLocale)
      .then((res) => {
        if (active) setHeroContent(res);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [currentLocale]);

  const heroBadge =
    heroContent?.badge ||
    (isAr
      ? "تنظيم المعارض والفعاليات - تركيا والمنطقة العربية"
      : "Exhibitions & Events Organization - Turkey & MENA");
  const heroTitle1 =
    heroContent?.titlePart1 ||
    (currentLocale === "ar"
      ? "بوابتك إلى أهم"
      : currentLocale === "tr"
      ? "Türkiye'deki En Önemli"
      : "Your Gateway to Premier");
  const heroTitleHighlight =
    heroContent?.titleHighlight ||
    (currentLocale === "ar"
      ? "المعارض الدولية"
      : currentLocale === "tr"
      ? "Uluslararası Fuarlara"
      : "International Exhibitions");
  const heroTitle2 =
    heroContent?.titlePart2 ??
    (currentLocale === "ar"
      ? "في تركيا"
      : currentLocale === "tr"
      ? "Açılan Kapınız"
      : "in Turkey");
  const heroDescription =
    heroContent?.description ||
    (currentLocale === "ar"
      ? "شركة رائدة في تنظيم المعارض والفعاليات في تركيا والمنطقة العربية، بخدمات متكاملة من التخطيط حتى التنفيذ."
      : currentLocale === "tr"
      ? "Katılımınızı fikirden uygulamaya kadar yönetiyoruz: stand rezervasyonu ve özel tasarımı, ziyaretçi davetiyeleri, ticari heyetler ve Türk üreticilerle B2B görüşmeleri."
      : "A leading organizer of exhibitions and events in Turkey and the Arab region, offering end-to-end services from planning to execution.");

  // Quick Filter State in Hero
  const [selectedSector, setSelectedSector] = useState("");
  const [selectedCity, setSelectedCity] = useState("");
  const [selectedDateFilter, setSelectedDateFilter] = useState("");

  // UI state
  const [heroRegisterOpen, setHeroRegisterOpen] = useState(false);
  const regMessages = useMemo(() => getRegistrationMessages(currentLocale), [currentLocale]);

  // Swiper instances for carousel navigation
  const [sectorsSwiper, setSectorsSwiper] = useState<SwiperType | null>(null);

  // Hero Featured / Ongoing Exhibition resolution
  const heroExpo = featured || (upcoming.length > 0 ? upcoming[0] : null);
  const heroVisitorServices: VisitorServiceBrief[] =
    heroExpo && "visitorServices" in heroExpo && Array.isArray(heroExpo.visitorServices)
      ? heroExpo.visitorServices
      : [];
  const heroRegistrationWhatsApp =
    heroExpo && "registrationWhatsAppNumber" in heroExpo
      ? heroExpo.registrationWhatsAppNumber || null
      : null;

  // Determine exhibition temporal status: Completed (2), Ongoing (1), or Upcoming (0)
  const isHeroCompleted = useMemo(() => {
    if (!heroExpo) return false;
    if (heroExpo.temporalStatus === 2) return true;
    if (heroExpo.endDate) {
      const end = new Date(heroExpo.endDate).getTime();
      return Date.now() > end;
    }
    return false;
  }, [heroExpo]);

  const isHeroOngoing = useMemo(() => {
    if (!heroExpo || isHeroCompleted) return false;
    if (heroExpo.temporalStatus === 1) return true;
    if (heroExpo.startDate && heroExpo.endDate) {
      const start = new Date(heroExpo.startDate).getTime();
      const end = new Date(heroExpo.endDate).getTime();
      const now = Date.now();
      return now >= start && now <= end;
    }
    return false;
  }, [heroExpo, isHeroCompleted]);

  // Target date for countdown: if ongoing, count down to endDate; if upcoming, count down to startDate
  const targetTimerDate = useMemo(() => {
    if (!heroExpo || isHeroCompleted) return undefined;
    if (isHeroOngoing && heroExpo.endDate) {
      return heroExpo.endDate;
    }
    return heroExpo.startDate;
  }, [heroExpo, isHeroOngoing, isHeroCompleted]);

  // Dynamic Countdown timer state (stable snapshot on SSR, live ticks once mounted)
  const [timeLeft, setTimeLeft] = useState({
    days: 0,
    hours: 0,
    minutes: 0,
    seconds: 0,
  });

  // Countdown timer tick effect
  useEffect(() => {
    if (!targetTimerDate) return;
    setTimeLeft(calculateTimeLeft(targetTimerDate));
    const interval = setInterval(() => {
      setTimeLeft(calculateTimeLeft(targetTimerDate));
    }, 1000);
    return () => clearInterval(interval);
  }, [targetTimerDate]);

  // Client-side fetch fallback if props were empty or locale changed
  useEffect(() => {
    let isMounted = true;
    const needsFetch = !initialFeatured || initialUpcoming.length === 0 || initialSectors.length === 0 || currentLocale !== propLocale;
    if (!needsFetch) return;

    async function loadData() {
      try {
        const [fRes, uRes, sRes] = await Promise.allSettled([
          getFeaturedExhibition(currentLocale),
          getUpcomingExhibitions(6, currentLocale),
          getPublicSectors(currentLocale),
        ]);
        if (!isMounted) return;
        if (fRes.status === "fulfilled" && fRes.value) setFeatured(fRes.value);
        if (uRes.status === "fulfilled" && uRes.value?.length > 0) setUpcoming(uRes.value);
        if (sRes.status === "fulfilled" && sRes.value?.length > 0) setSectors(sRes.value);
      } catch {
        // Fallback silently if offline
      }
    }
    loadData();
    return () => {
      isMounted = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentLocale]);

  // Extract cities for quick search filter
  const availableCities = useMemo(() => {
    const set = new Set<string>();
    upcoming.forEach((u) => {
      const c = u.city || u.venueCity;
      if (c && c.trim()) set.add(c.trim());
    });
    if (featured?.venue?.city) set.add(featured.venue.city.trim());
    if (set.size === 0) {
      return isAr ? ["إسطنبول", "الرياض", "دبي", "أنطاليا", "بورصة"] : ["Istanbul", "Riyadh", "Dubai", "Antalya"];
    }
    return Array.from(set);
  }, [upcoming, featured, isAr]);

  // Memoized Options for Search Filter CustomDropdowns
  const sectorOptions = useMemo(() => {
    const list: DropdownOption[] = [
      {
        value: "",
        label:
          currentLocale === "ar"
            ? "كل القطاعات"
            : currentLocale === "tr"
            ? "Tüm Sektörler"
            : "All Sectors",
      },
    ];
    sectors.forEach((s) => {
      list.push({ value: s.slug, label: s.name });
    });
    return list;
  }, [sectors, currentLocale]);

  const cityOptions = useMemo(() => {
    const list: DropdownOption[] = [
      {
        value: "",
        label:
          currentLocale === "ar"
            ? "كل المدن"
            : currentLocale === "tr"
            ? "Tüm Şehirler"
            : "All Cities",
      },
    ];
    availableCities.forEach((c) => {
      list.push({ value: c, label: c });
    });
    return list;
  }, [availableCities, currentLocale]);

  const dateOptions = useMemo(() => {
    return [
      {
        value: "",
        label:
          currentLocale === "ar"
            ? "أي وقت"
            : currentLocale === "tr"
            ? "Herhangi Bir Zaman"
            : "Any Time",
      },
      {
        value: "month",
        label:
          currentLocale === "ar"
            ? "هذا الشهر"
            : currentLocale === "tr"
            ? "Bu Ay İçinde"
            : "This Month",
      },
      {
        value: "q1",
        label:
          currentLocale === "ar"
            ? "الـ 3 أشهر القادمة"
            : currentLocale === "tr"
            ? "Gelecek 3 Ay"
            : "Next 3 Months",
      },
      {
        value: "q2",
        label:
          currentLocale === "ar"
            ? "الـ 6 أشهر القادمة"
            : currentLocale === "tr"
            ? "Gelecek 6 Ay"
            : "Next 6 Months",
      },
    ];
  }, [currentLocale]);

  // Handle Hero Quick Search
  const handleQuickSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const queryParams = new URLSearchParams();
    if (selectedSector) queryParams.set("sector", selectedSector);
    if (selectedCity) queryParams.set("city", selectedCity);
    if (selectedDateFilter) queryParams.set("date", selectedDateFilter);
    router.push(`/exhibitions?${queryParams.toString()}`);
  };

  return (
    <div dir={dir}>
      {/* ========================================================
          3. HERO SECTION (2-COLUMNS: HEADLINE & FILTER + FEATURED CARD)
      ======================================================== */}
      <section className="relative overflow-hidden flex items-center min-h-[calc(100svh-117px)] py-6 sm:py-8 lg:py-10 bg-dot-pattern">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
          <div className={`grid grid-cols-1 ${heroExpo ? "lg:grid-cols-12 gap-6 lg:gap-10 items-center" : "items-center"}`}>
            
            {/* TEXT COLUMN: HEADLINE, DESCRIPTION & QUICK SEARCH FILTER (55% ON DESKTOP) */}
            <div className={heroExpo ? "lg:col-span-7 flex flex-col justify-center" : "max-w-3xl mx-auto text-center flex flex-col items-center"}>
              {/* Badge with pulse dot */}
              <div className="inline-flex items-center gap-2 text-xs font-semibold text-gray-600 dark:text-gray-400 mb-2.5">
                <span className="w-2 h-2 rounded-full bg-brand-500 animate-pulse"></span>
                <span>{heroBadge}</span>
              </div>

              {/* Main Headline */}
              <h1 className="text-[clamp(1.5rem,2.8vw,2.35rem)] font-black text-gray-900 dark:text-white leading-[1.25] tracking-tight mb-2.5">
                {heroTitle1}{" "}
                <span className="text-brand-500">{heroTitleHighlight}</span>{" "}
                {heroTitle2}
              </h1>

              {/* Paragraph Description */}
              <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-300 leading-relaxed mb-4 max-w-xl line-clamp-2">
                {heroDescription}
              </p>

              {/* Quick Search Filter Bar with CustomDropdowns */}
              <form
                onSubmit={handleQuickSearch}
                className="p-1.5 sm:p-2 bg-white dark:bg-[#141518] rounded-2xl border border-gray-200 dark:border-gray-800 shadow-md w-full"
              >
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 items-center">
                  {/* القطاع (Sector Dropdown) */}
                  <CustomDropdown
                    label={currentLocale === "ar" ? "القطاع" : currentLocale === "tr" ? "Sektör" : "Sector"}
                    value={selectedSector}
                    onChange={(val) => setSelectedSector(val)}
                    options={sectorOptions}
                    dir={dir}
                  />

                  {/* المدينة (City Dropdown) */}
                  <CustomDropdown
                    label={currentLocale === "ar" ? "المدينة" : currentLocale === "tr" ? "Şehir" : "City"}
                    value={selectedCity}
                    onChange={(val) => setSelectedCity(val)}
                    options={cityOptions}
                    dir={dir}
                  />

                  {/* الموعد (Date Dropdown) */}
                  <CustomDropdown
                    label={currentLocale === "ar" ? "الموعد" : currentLocale === "tr" ? "Tarih" : "Date"}
                    value={selectedDateFilter}
                    onChange={(val) => setSelectedDateFilter(val)}
                    options={dateOptions}
                    dir={dir}
                  />

                  {/* Search Submit Button */}
                  <button
                    type="submit"
                    className="w-full h-full min-h-[46px] px-4 py-2.5 bg-brand-500 hover:bg-brand-600 text-white font-bold text-xs sm:text-sm rounded-xl flex items-center justify-center gap-2 shadow-sm transition-all cursor-pointer"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                    </svg>
                    <span>{currentLocale === "ar" ? "ابحث عن معرض" : currentLocale === "tr" ? "Fuar Ara" : "Search"}</span>
                  </button>
                </div>
              </form>
            </div>

            {/* FEATURED EXHIBITION CARD (45% ON DESKTOP, FITS 100% ABOVE THE FOLD) */}
            {heroExpo && (
              <div className="lg:col-span-5 w-full flex justify-center">
                <div className="bg-white dark:bg-[#141518] rounded-2xl border border-gray-200 dark:border-gray-800 shadow-xl shadow-gray-200/40 dark:shadow-black/60 p-3.5 sm:p-4 w-full max-w-md transition-all">
                  
                  {/* Top Badge Row */}
                  <div className="flex items-center justify-between pb-2 mb-2 border-b border-gray-100 dark:border-gray-800/80">
                    {isHeroCompleted ? (
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-gray-500 dark:text-gray-400 bg-gray-100 dark:bg-gray-800 px-2.5 py-0.5 rounded-full border border-gray-200 dark:border-gray-700">
                        <span className="w-1.5 h-1.5 rounded-full bg-gray-400"></span>
                        <span>
                          {currentLocale === "ar"
                            ? "معرض منتهي"
                            : currentLocale === "tr"
                            ? "Tamamlanan Fuar"
                            : "Completed Exhibition"}
                        </span>
                      </span>
                    ) : isHeroOngoing ? (
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 px-2.5 py-0.5 rounded-full border border-emerald-200/60 dark:border-emerald-800/60">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                        <span>
                          {currentLocale === "ar"
                            ? "المعرض الجاري حالياً"
                            : currentLocale === "tr"
                            ? "Şu Anda Devam Eden Fuar"
                            : "Ongoing Exhibition"}
                        </span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-brand-500 bg-brand-50 dark:bg-brand-950/60 px-2.5 py-0.5 rounded-full border border-brand-200/60 dark:border-brand-900/60">
                        <span className="w-1.5 h-1.5 rounded-full bg-brand-500 animate-pulse"></span>
                        <span>
                          {currentLocale === "ar"
                            ? "المعرض القادم"
                            : currentLocale === "tr"
                            ? "Gelecek Fuar"
                            : "Upcoming Featured Expo"}
                        </span>
                      </span>
                    )}

                    <span className="text-[11px] text-gray-400 font-medium">
                      {currentLocale === "ar"
                        ? `النسخة ${heroExpo.editionNumber || 1} - ${heroExpo.editionYear || new Date().getFullYear()}`
                        : currentLocale === "tr"
                        ? `${heroExpo.editionNumber || 1}. Edisyon - ${heroExpo.editionYear || new Date().getFullYear()}`
                        : `Edition ${heroExpo.editionNumber || 1} - ${heroExpo.editionYear || new Date().getFullYear()}`}
                    </span>
                  </div>

                  {/* Cover Image Container (16/9 Aspect Ratio, max-h-40) */}
                  <div className="relative w-full aspect-[16/9] max-h-40 rounded-xl overflow-hidden mb-2 bg-gray-100 dark:bg-gray-800 border border-gray-100 dark:border-gray-700/60 group">
                    {heroExpo.coverImageUrl ? (() => {
                      const heroCoverSrc = resolveMediaUrl(heroExpo.coverImageUrl);
                      return (
                        <Image
                          src={heroCoverSrc}
                          alt={heroExpo.name}
                          fill
                          priority
                          fetchPriority="high"
                          sizes="(max-width: 1024px) 100vw, 480px"
                          unoptimized={isLocalMediaUrl(heroCoverSrc)}
                          className="object-cover group-hover:scale-105 transition-transform duration-500"
                        />
                      );
                    })() : (
                      <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-brand-500/10 to-brand-500/5 text-brand-500">
                        <svg className="w-9 h-9 mb-1 opacity-60" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                        </svg>
                        <span className="text-xs font-bold text-gray-500 dark:text-gray-400">{heroExpo.name}</span>
                      </div>
                    )}
                  </div>

                  {/* Exhibition Details */}
                  <div className="mb-2">
                    <h3 className="text-sm sm:text-base font-black text-gray-900 dark:text-white mb-0.5 leading-snug line-clamp-2">
                      {heroExpo.name}
                    </h3>
                    {heroExpo.shortDescription && (
                      <p className="text-[11px] sm:text-xs text-gray-600 dark:text-gray-300 line-clamp-2 leading-relaxed mb-1.5">
                        {heroExpo.shortDescription}
                      </p>
                    )}

                    {/* Metadata Row (Date & Venue) */}
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-gray-500 dark:text-gray-400">
                      <div className="flex items-center gap-1">
                        <svg className="w-3.5 h-3.5 text-brand-500 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                        </svg>
                        <span>{formatExhibitionDates(heroExpo.startDate, heroExpo.endDate, currentLocale)}</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <svg className="w-3.5 h-3.5 text-brand-500 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                        </svg>
                        <span className="truncate max-w-[170px]">
                          {((heroExpo && "venue" in heroExpo && heroExpo.venue?.name) || (heroExpo && "venueName" in heroExpo && (heroExpo as PublicExhibitionListItem).venueName) || "")} - {((heroExpo && "venue" in heroExpo && heroExpo.venue?.city) || (heroExpo && "city" in heroExpo && (heroExpo as PublicExhibitionListItem).city) || "")}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Countdown Timer Header & Digits (Hidden when Completed) */}
                  {!isHeroCompleted && (
                    <>
                      <div className="flex items-center justify-between text-[10px] font-semibold text-gray-500 dark:text-gray-400 mb-1">
                        <span>
                          {isHeroOngoing
                            ? currentLocale === "ar"
                              ? "الوقت المتبقي حتى اختتام المعرض:"
                              : currentLocale === "tr"
                              ? "Fuarın kapanmasına kalan süre:"
                              : "Time left until expo closes:"
                            : currentLocale === "ar"
                            ? "الوقت المتبقي حتى انطلاق المعرض:"
                            : currentLocale === "tr"
                            ? "Fuarın başlamasına kalan süre:"
                            : "Countdown to expo opening:"}
                        </span>
                        {isHeroOngoing && (
                          <span className="text-emerald-600 dark:text-emerald-400 font-bold flex items-center gap-1">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping"></span>
                            {currentLocale === "ar" ? "الفعالية جارية الآن" : currentLocale === "tr" ? "Şu Anda Canlı" : "Live Now"}
                          </span>
                        )}
                      </div>

                      {/* Countdown Timer (4 Compact Columns) */}
                      <div className="grid grid-cols-4 gap-1.5 mb-2 text-center">
                        <div className="bg-gray-50 dark:bg-[#1a1b1e] rounded-lg py-1 px-1.5 border border-gray-100 dark:border-gray-800">
                          <div className="text-sm sm:text-base font-black text-gray-900 dark:text-white" suppressHydrationWarning>
                            {String(timeLeft.days).padStart(2, "0")}
                          </div>
                          <div className="text-[9px] text-gray-500 dark:text-gray-400 mt-0.5">
                            {currentLocale === "ar" ? "يوم" : currentLocale === "tr" ? "Gün" : "Days"}
                          </div>
                        </div>
                        <div className="bg-gray-50 dark:bg-[#1a1b1e] rounded-lg py-1 px-1.5 border border-gray-100 dark:border-gray-800">
                          <div className="text-sm sm:text-base font-black text-gray-900 dark:text-white" suppressHydrationWarning>
                            {String(timeLeft.hours).padStart(2, "0")}
                          </div>
                          <div className="text-[9px] text-gray-500 dark:text-gray-400 mt-0.5">
                            {currentLocale === "ar" ? "ساعة" : currentLocale === "tr" ? "Saat" : "Hours"}
                          </div>
                        </div>
                        <div className="bg-gray-50 dark:bg-[#1a1b1e] rounded-lg py-1 px-1.5 border border-gray-100 dark:border-gray-800">
                          <div className="text-sm sm:text-base font-black text-gray-900 dark:text-white" suppressHydrationWarning>
                            {String(timeLeft.minutes).padStart(2, "0")}
                          </div>
                          <div className="text-[9px] text-gray-500 dark:text-gray-400 mt-0.5">
                            {currentLocale === "ar" ? "دقيقة" : currentLocale === "tr" ? "Dakika" : "Minutes"}
                          </div>
                        </div>
                        <div className="bg-gray-50 dark:bg-[#1a1b1e] rounded-lg py-1 px-1.5 border border-gray-100 dark:border-gray-800">
                          <div className="text-sm sm:text-base font-black text-brand-500" suppressHydrationWarning>
                            {String(timeLeft.seconds).padStart(2, "0")}
                          </div>
                          <div className="text-[9px] text-gray-500 dark:text-gray-400 mt-0.5">
                            {currentLocale === "ar" ? "ثانية" : currentLocale === "tr" ? "Saniye" : "Seconds"}
                          </div>
                        </div>
                      </div>
                    </>
                  )}

                  {/* Card Footer Actions, Sector Tag & Compact Visitor Services */}
                  <div className="pt-2 border-t border-gray-100 dark:border-gray-800 flex flex-wrap items-center justify-between gap-2">
                    {/* Sector Tag + Visitor Services Chips */}
                    <div className="flex items-center gap-1.5 min-w-0">
                      {heroExpo.sectors && heroExpo.sectors.length > 0 && (
                        <span className="text-[10px] font-semibold text-gray-600 dark:text-gray-300 bg-gray-100 dark:bg-gray-800 px-2 py-0.5 rounded-md truncate max-w-[110px] inline-block">
                          {typeof heroExpo.sectors[0] === "string" ? heroExpo.sectors[0] : heroExpo.sectors[0].name}
                        </span>
                      )}

                      {heroVisitorServices.length > 0 && (
                        <div
                          className="flex items-center gap-1 shrink-0"
                          aria-label={t.visitorProgram.heroLabel}
                        >
                          {heroVisitorServices.slice(0, 3).map((svc) => (
                            <span
                              key={svc.id}
                              tabIndex={0}
                              title={svc.name}
                              aria-label={svc.name}
                              className="group/chip relative inline-flex items-center justify-center w-6 h-6 rounded-full bg-brand-50 dark:bg-brand-950/60 border border-brand-200/70 dark:border-brand-800/60 p-1 transition-transform hover:scale-110 focus:outline-none focus:ring-2 focus:ring-brand-500"
                            >
                              <ServiceIcon
                                iconUrl={svc.iconUrl}
                                alt={svc.name}
                                sizeClass="w-3.5 h-3.5"
                              />
                              <span
                                role="tooltip"
                                className="pointer-events-none opacity-0 group-hover/chip:opacity-100 group-focus-visible/chip:opacity-100 transition-opacity absolute bottom-full mb-1.5 start-1/2 -translate-x-1/2 rtl:translate-x-1/2 whitespace-nowrap rounded-lg bg-gray-900 dark:bg-gray-700 px-2 py-1 text-[10px] font-medium text-white shadow-lg z-30"
                              >
                                {svc.name}
                              </span>
                            </span>
                          ))}

                          {heroVisitorServices.length > 3 && (
                            <span
                              tabIndex={0}
                              title={heroVisitorServices
                                .slice(3)
                                .map((s) => s.name)
                                .join(" • ")}
                              aria-label={`+${heroVisitorServices.length - 3}: ${heroVisitorServices
                                .slice(3)
                                .map((s) => s.name)
                                .join(", ")}`}
                              className="inline-flex items-center justify-center h-6 min-w-[24px] px-1.5 rounded-full bg-gray-100 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-[10px] font-bold text-gray-700 dark:text-gray-200"
                            >
                              +{heroVisitorServices.length - 3}
                            </span>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Action Buttons */}
                    <div className="flex items-center gap-1.5 shrink-0 ms-auto">
                      {!isHeroCompleted && heroRegistrationWhatsApp && (
                        <button
                          type="button"
                          data-testid="hero-card-register-btn"
                          onClick={() => setHeroRegisterOpen(true)}
                          className="px-3.5 py-1.5 bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs rounded-xl shadow-xs transition-all cursor-pointer shrink-0 whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
                        >
                          {regMessages.cta}
                        </button>
                      )}
                      <Link
                        href={`/exhibitions/${heroExpo.slug}`}
                        className={
                          !isHeroCompleted && heroRegistrationWhatsApp
                            ? "px-3 py-1.5 border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 hover:bg-gray-50 dark:hover:bg-gray-800 text-gray-800 dark:text-gray-200 font-bold text-xs rounded-xl transition-all flex items-center justify-center gap-1 cursor-pointer shrink-0 whitespace-nowrap"
                            : "px-4 py-1.5 bg-brand-500 hover:bg-brand-600 text-white font-bold text-xs rounded-xl shadow-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer shrink-0 whitespace-nowrap"
                        }
                      >
                        <span>
                          {currentLocale === "ar" ? "تفاصيل المعرض" : currentLocale === "tr" ? "Fuar Detayları" : "Exhibition Details"}
                        </span>
                        <span className={dir === "rtl" ? "" : "rotate-180"}>&larr;</span>
                      </Link>
                    </div>
                  </div>

                </div>
              </div>
            )}

          </div>
        </div>
      </section>

      {/* ========================================================
          4. SECTORS SLIDER (5 PER ROW WITH HORIZONTAL SCROLL)
      ======================================================== */}
      <section id="sectors" className="py-12 sm:py-16 border-t border-gray-200 dark:border-gray-800/80 overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          
          {/* Section Header */}
          <div className="flex items-center justify-between mb-8 sm:mb-10">
            <div>
              <h2 className="text-xl sm:text-2xl font-black text-gray-900 dark:text-white">
                {currentLocale === "ar" ? "القطاعات والتصنيفات" : currentLocale === "tr" ? "Sektörler ve Kategoriler" : "Sectors & Categories"}
              </h2>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                {currentLocale === "ar"
                  ? "استكشف أبرز قطاعات المعارض والفعاليات"
                  : currentLocale === "tr"
                  ? "Öne çıkan fuar ve etkinlik sektörlerini keşfedin"
                  : "Explore leading exhibition sectors and industries"}
              </p>
            </div>

            <div className="flex items-center gap-2.5">
              {/* Prev / Next navigation buttons */}
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => sectorsSwiper?.slidePrev()}
                  className="w-8 h-8 rounded-full border border-gray-200 dark:border-gray-700 bg-white dark:bg-[#18191c] flex items-center justify-center text-gray-600 dark:text-gray-300 hover:border-brand-500 hover:text-brand-500 transition-colors shadow-xs cursor-pointer"
                  aria-label="Previous"
                >
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d={dir === "rtl" ? "M9 5l7 7-7 7" : "M15 19l-7-7 7-7"} />
                  </svg>
                </button>
                <button
                  type="button"
                  onClick={() => sectorsSwiper?.slideNext()}
                  className="w-8 h-8 rounded-full border border-gray-200 dark:border-gray-700 bg-white dark:bg-[#18191c] flex items-center justify-center text-gray-600 dark:text-gray-300 hover:border-brand-500 hover:text-brand-500 transition-colors shadow-xs cursor-pointer"
                  aria-label="Next"
                >
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d={dir === "rtl" ? "M15 19l-7-7 7-7" : "M9 5l7 7-7 7"} />
                  </svg>
                </button>
              </div>

              <Link
                href="/exhibitions"
                className="text-xs font-bold text-gray-500 hover:text-brand-500 transition-colors flex items-center gap-1 ms-2"
              >
                <span>{currentLocale === "ar" ? "الكل" : currentLocale === "tr" ? "Tümü" : "All"}</span>
                <span className={dir === "rtl" ? "" : "rotate-180"}>&larr;</span>
              </Link>
            </div>
          </div>

          {/* Sector Slider - 5 per row */}
          <Swiper
            dir={dir}
            grabCursor={true}
            onSwiper={setSectorsSwiper}
            modules={[Navigation, FreeMode]}
            freeMode={{ enabled: true, momentum: true }}
            spaceBetween={18}
            slidesPerView={2.2}
            breakpoints={{
              480: { slidesPerView: 3, spaceBetween: 16 },
              768: { slidesPerView: 4, spaceBetween: 20 },
              1024: { slidesPerView: 5, spaceBetween: 24 },
            }}
            className="!pb-3 cursor-grab active:cursor-grabbing"
          >
            {sectors.map((s) => (
              <SwiperSlide key={s.id} className="!h-auto">
                <Link
                  href={`/exhibitions?sector=${s.slug}`}
                  className="flex flex-col items-center justify-center p-5 rounded-3xl bg-white dark:bg-[#141518] border border-gray-100 dark:border-gray-800/80 hover:border-brand-500/60 hover:shadow-lg transition-all duration-300 group cursor-pointer h-full"
                >
                  {/* Circle Container */}
                  <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-gray-50 dark:bg-[#18191c] border border-gray-200 dark:border-gray-700/80 flex items-center justify-center transition-all duration-300 group-hover:scale-110 group-hover:border-brand-500 group-hover:shadow-md shrink-0">
                    {s.iconUrl ? (() => {
                      const sectorIconSrc = resolveMediaUrl(s.iconUrl);
                      return (
                        <Image
                          src={sectorIconSrc}
                          alt={s.name}
                          width={36}
                          height={36}
                          unoptimized={isLocalMediaUrl(sectorIconSrc)}
                          className="object-contain w-8 h-8 sm:w-9 sm:h-9 group-hover:scale-110 transition-transform"
                        />
                      );
                    })() : (
                      <span className="text-2xl">📁</span>
                    )}
                  </div>

                  {/* Name */}
                  <span className="text-xs sm:text-sm font-bold text-center text-gray-800 dark:text-gray-200 mt-3 line-clamp-2 group-hover:text-brand-500 transition-colors">
                    {s.name}
                  </span>
                </Link>
              </SwiperSlide>
            ))}
          </Swiper>

        </div>
      </section>

      {/* ========================================================
          5. UPCOMING EXHIBITIONS SLIDER (4 PER ROW WITH ARROWS)
      ======================================================== */}
      <section className="py-12 sm:py-16 border-t border-gray-200 dark:border-gray-800/80 bg-gray-50/50 dark:bg-[#0f1012] overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          
          {/* Section Header */}
          <div className="flex items-center justify-between mb-8 sm:mb-10">
            <div>
              <h2 className="text-xl sm:text-2xl font-black text-gray-900 dark:text-white">
                {currentLocale === "ar" ? "المعارض القادمة" : currentLocale === "tr" ? "Gelecek Fuarlar" : "Upcoming Exhibitions"}
              </h2>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                {currentLocale === "ar"
                  ? "مرتبة من الأقرب للأبعد"
                  : currentLocale === "tr"
                  ? "En Yakından En Uzağa Sıralı"
                  : "Sorted Soonest First"}
              </p>
            </div>

            <div>
              <Link
                href="/exhibitions"
                className="text-xs font-bold text-gray-500 hover:text-brand-500 transition-colors flex items-center gap-1"
              >
                <span>{currentLocale === "ar" ? "كل المعارض" : currentLocale === "tr" ? "Tüm Fuarlar" : "All Exhibitions"}</span>
                <span className={dir === "rtl" ? "" : "rotate-180"}>&larr;</span>
              </Link>
            </div>
          </div>

          {/* Cards Slider - 3 per row on laptop/desktop with smooth drag/swipe scroll */}
          <Swiper
            dir={dir}
            grabCursor={true}
            modules={[FreeMode]}
            freeMode={{ enabled: true, momentum: true }}
            spaceBetween={24}
            slidesPerView={1.15}
            breakpoints={{
              640: { slidesPerView: 2, spaceBetween: 20 },
              1024: { slidesPerView: 3, spaceBetween: 24 },
              1280: { slidesPerView: 3, spaceBetween: 28 },
            }}
            className="!pb-4 cursor-grab active:cursor-grabbing"
          >
            {upcoming.map((expo) => {
              const dateBadge = getExhibitionDateBadge(expo.startDate, currentLocale);
              const sectorObj = expo.sectors && expo.sectors.length > 0 ? expo.sectors[0] : null;
              const sectorName = typeof sectorObj === "string" ? sectorObj : sectorObj?.name;

              return (
                <SwiperSlide key={expo.id} className="!h-auto">
                  <div
                    className="rounded-3xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-[#141518] overflow-hidden shadow-xs hover:shadow-lg transition-all duration-300 flex flex-col justify-between h-full group"
                  >
                    {/* Cover Image Container with Date Badge */}
                    <div className="relative h-44 sm:h-48 w-full overflow-hidden bg-gray-100 dark:bg-gray-800">
                      {expo.coverImageUrl ? (() => {
                        const expoCoverSrc = resolveMediaUrl(expo.coverImageUrl);
                        return (
                          <Image
                            src={expoCoverSrc}
                            alt={expo.name}
                            fill
                            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                            unoptimized={isLocalMediaUrl(expoCoverSrc)}
                            className="object-cover group-hover:scale-105 transition-transform duration-500"
                          />
                        );
                      })() : (
                        <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-brand-500/10 to-brand-500/5 text-brand-500">
                          <svg className="w-10 h-10 mb-1 opacity-50" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                          </svg>
                          <span className="text-[10px] font-bold text-gray-500 dark:text-gray-400 text-center px-2">{expo.name}</span>
                        </div>
                      )}

                      {/* Date Badge in Top Corner (Red Top + Box Bottom) */}
                      <div className="absolute top-3 start-3 flex flex-col rounded-xl overflow-hidden shadow-md text-center min-w-[48px] z-10">
                        <span className="bg-brand-500 text-white text-[10px] font-bold py-0.5 px-2">
                          {dateBadge.month}
                        </span>
                        <span className="bg-white/95 dark:bg-gray-900/95 backdrop-blur-md text-gray-900 dark:text-white font-black text-base py-0.5 px-2 border-x border-b border-gray-200/50 dark:border-gray-700/50">
                          {dateBadge.day}
                        </span>
                      </div>
                    </div>

                    {/* Card Body */}
                    <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between">
                      <div>
                        {/* Title */}
                        <Link href={`/exhibitions/${expo.slug}`}>
                          <h3 className="text-sm sm:text-base font-black text-gray-900 dark:text-white group-hover:text-brand-500 transition-colors leading-snug line-clamp-2">
                            {expo.name}
                          </h3>
                        </Link>

                        {/* Short Description */}
                        {expo.shortDescription && (
                          <p className="text-xs text-gray-600 dark:text-gray-300 line-clamp-2 mt-2 leading-relaxed">
                            {expo.shortDescription}
                          </p>
                        )}

                        {/* Date & Venue Info */}
                        <div className="mt-3 space-y-1 text-xs text-gray-500 dark:text-gray-400">
                          <div className="flex items-center gap-1.5">
                            <svg className="w-3.5 h-3.5 text-brand-500 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                            </svg>
                            <span className="truncate">{formatExhibitionDates(expo.startDate, expo.endDate, currentLocale)}</span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <svg className="w-3.5 h-3.5 text-brand-500 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                            </svg>
                            <span className="truncate">
                              {expo.venueName || ""} - {expo.city || expo.venueCity || ""}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Card Footer (Sector & Arrow Link) */}
                      <div className="mt-4 pt-3 border-t border-gray-100 dark:border-gray-800 flex items-center justify-between gap-2">
                        {sectorName ? (
                          <span className="text-[10px] font-semibold text-gray-600 dark:text-gray-300 bg-gray-100 dark:bg-gray-800 px-2.5 py-1 rounded-md truncate max-w-[130px]">
                            {sectorName}
                          </span>
                        ) : (
                          <span></span>
                        )}

                        <Link
                          href={`/exhibitions/${expo.slug}`}
                          className="text-xs font-bold text-gray-700 dark:text-gray-200 hover:text-brand-500 transition-colors flex items-center gap-1.5 group/btn shrink-0"
                        >
                          <span>{currentLocale === "ar" ? "التفاصيل" : currentLocale === "tr" ? "Detaylar" : "Details"}</span>
                          <svg
                            className={`w-3.5 h-3.5 text-brand-500 transition-transform ${
                              dir === "rtl" ? "group-hover/btn:-translate-x-1" : "group-hover/btn:translate-x-1"
                            }`}
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2.5}
                              d={dir === "rtl" ? "M15 19l-7-7 7-7" : "M9 5l7 7-7 7"}
                            />
                          </svg>
                        </Link>
                      </div>
                    </div>
                  </div>
                </SwiperSlide>
              );
            })}
          </Swiper>

        </div>
      </section>

      {/* ========================================================
          6–10. STREAMED HOME SECTIONS (SUSPENSE)
      ======================================================== */}
      {sectionsSlot}

      {!isHeroCompleted && heroExpo && heroRegistrationWhatsApp && (
        <ExhibitionRegisterModal
          isOpen={heroRegisterOpen}
          onClose={() => setHeroRegisterOpen(false)}
          exhibitionName={heroExpo.name}
          dateRange={formatExhibitionDates(heroExpo.startDate, heroExpo.endDate, currentLocale)}
          whatsAppDigits={heroRegistrationWhatsApp}
          locale={currentLocale}
        />
      )}

    </div>
  );
}
