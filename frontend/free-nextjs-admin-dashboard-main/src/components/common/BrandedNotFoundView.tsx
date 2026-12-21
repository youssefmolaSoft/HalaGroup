import React from "react";
import Image from "next/image";
import Link from "next/link";
import { buildLocalizedPath, resolveSupportedLocale } from "@/lib/seo/eventSeo";

interface BrandedNotFoundViewProps {
  locale?: string;
}

const COPY = {
  ar: {
    badge: "خطأ 404 • الصفحة غير موجودة",
    title: "عذراً، هذه الصفحة غير متوفرة",
    description:
      "ربما تم نقل الرابط أو تغيير عنوانه أو أن المعرض الذي تبحث عنه لم يعد متاحاً. يمكنك العودة إلى الصفحة الرئيسية أو تصفح أجندة المعارض والمؤتمرات.",
    homeCta: "العودة إلى الرئيسية",
    exhibitionsCta: "تصفح المعارض",
    conferencesLink: "المؤتمرات الدولية",
    aboutLink: "من نحن",
    quickLinksLabel: "روابط سريعة:",
    brandName: "هلا جروب",
    brandTagline: "Exhibitions & B2B",
    rights: "جميع الحقوق محفوظة.",
  },
  en: {
    badge: "Error 404 • Page Not Found",
    title: "We couldn’t find this page",
    description:
      "The link you followed may have moved, changed its address, or is no longer available. Head back to the home page or explore our upcoming exhibitions and conferences.",
    homeCta: "Back to Home",
    exhibitionsCta: "Browse Exhibitions",
    conferencesLink: "Conferences",
    aboutLink: "About Us",
    quickLinksLabel: "Quick links:",
    brandName: "HALA GROUP",
    brandTagline: "EXPO · EXHIBITIONS",
    rights: "All rights reserved.",
  },
  tr: {
    badge: "Hata 404 • Sayfa Bulunamadı",
    title: "Aradığınız sayfaya ulaşılamıyor",
    description:
      "Açmaya çalıştığınız bağlantı taşınmış, adı değişmiş veya artık mevcut olmayabilir. Anasayfaya dönebilir ya da yaklaşan fuar ve konferanslarımızı inceleyebilirsiniz.",
    homeCta: "Anasayfaya Dön",
    exhibitionsCta: "Fuarları İncele",
    conferencesLink: "Konferanslar",
    aboutLink: "Hakkımızda",
    quickLinksLabel: "Hızlı bağlantılar:",
    brandName: "HALA GROUP",
    brandTagline: "FUARCILIK · EXPO",
    rights: "Tüm hakları saklıdır.",
  },
} as const;

export function BrandedNotFoundView({ locale = "ar" }: BrandedNotFoundViewProps) {
  const loc = resolveSupportedLocale(locale);
  const isAr = loc === "ar";
  const dir = isAr ? "rtl" : "ltr";
  const t = COPY[loc];

  const homeHref = buildLocalizedPath(loc, "/");
  const exhibitionsHref = buildLocalizedPath(loc, "/exhibitions");
  const conferencesHref = buildLocalizedPath(loc, "/conferences");
  const aboutHref = buildLocalizedPath(loc, "/about");
  const currentYear = new Date().getFullYear();

  return (
    <div
      dir={dir}
      className="relative flex min-h-screen flex-col justify-between overflow-hidden bg-[#f8f9fa] text-gray-900 dark:bg-[#0c0d0e] dark:text-gray-100"
    >
      {/* Subtle Brand Ambient Glows & Dot Grid */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <div className="absolute -top-32 start-1/2 h-[420px] w-[420px] -translate-x-1/2 rounded-full bg-brand-500/10 blur-3xl dark:bg-brand-600/15" />
        <div className="absolute -bottom-40 end-0 h-[340px] w-[340px] rounded-full bg-brand-500/5 blur-3xl dark:bg-brand-500/10" />
        <div
          className="absolute inset-0 opacity-[0.35] dark:opacity-[0.15]"
          style={{
            backgroundImage:
              "radial-gradient(circle, rgba(160,160,163,0.45) 1px, transparent 1px)",
            backgroundSize: "24px 24px",
          }}
        />
      </div>

      {/* Top Minimal Brand Header */}
      <header className="relative z-10 mx-auto flex w-full max-w-7xl items-center justify-between px-4 pt-6 sm:px-6 lg:px-8">
        <Link href={homeHref} className="inline-flex items-center gap-3 group">
          <div className="relative h-11 w-11 shrink-0 sm:h-12 sm:w-12">
            <Image
              className="object-contain dark:hidden"
              src="/images/logos/light/hala-icon-HG-192.png"
              alt="Hala Group Logo"
              fill
              sizes="48px"
              priority
            />
            <Image
              className="hidden object-contain dark:block"
              src="/images/logos/dark/hala-icon-HG-dark-192.png"
              alt="Hala Group Logo"
              fill
              sizes="48px"
              priority
            />
          </div>
          <div className="flex flex-col">
            <span className="text-lg font-black leading-tight tracking-tight text-gray-900 transition-colors group-hover:text-brand-500 dark:text-white sm:text-xl">
              {t.brandName}
            </span>
            <span className="mt-0.5 text-[10px] font-bold uppercase leading-none tracking-wider text-gray-500 dark:text-gray-400 sm:text-[11px]">
              <bdi>{t.brandTagline}</bdi>
            </span>
          </div>
        </Link>
      </header>

      {/* Center 404 Card */}
      <main className="relative z-10 mx-auto flex w-full max-w-2xl flex-1 flex-col items-center justify-center px-4 py-12 text-center sm:px-6">
        <div className="w-full rounded-3xl border border-gray-200/80 bg-white/90 p-8 shadow-xl backdrop-blur-md dark:border-gray-800/90 dark:bg-[#141518]/90 sm:p-12">
          {/* Status Pill */}
          <div className="inline-flex items-center gap-2 rounded-full border border-brand-200 bg-brand-50 px-3.5 py-1.5 text-xs font-bold text-brand-700 dark:border-brand-900/60 dark:bg-brand-950/40 dark:text-brand-300">
            <span className="h-2 w-2 rounded-full bg-brand-500" />
            <span>{t.badge}</span>
          </div>

          {/* Custom Hala Crimson 404 Emblem */}
          <div className="mt-6 flex items-center justify-center gap-3 sm:gap-5" dir="ltr">
            <span className="text-6xl font-black tracking-tighter text-gray-900 dark:text-white sm:text-8xl">
              4
            </span>
            <div className="relative flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-500 to-brand-700 text-white shadow-lg shadow-brand-500/25 sm:h-20 sm:w-20">
              <svg
                className="h-8 w-8 sm:h-10 sm:w-10"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                aria-hidden="true"
              >
                <circle cx="12" cy="12" r="9" strokeOpacity="0.35" />
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M16.24 7.76l-2.12 6.36-6.36 2.12 2.12-6.36 6.36-2.12z"
                />
              </svg>
            </div>
            <span className="text-6xl font-black tracking-tighter text-gray-900 dark:text-white sm:text-8xl">
              4
            </span>
          </div>

          {/* Heading & Message */}
          <h1 className="mt-6 text-2xl font-black leading-snug text-gray-900 dark:text-white sm:text-3xl">
            {t.title}
          </h1>
          <p className="mx-auto mt-3 max-w-lg text-sm leading-relaxed text-gray-600 dark:text-gray-400 sm:text-base">
            {t.description}
          </p>

          {/* Primary & Secondary CTAs */}
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link
              href={homeHref}
              className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-brand-600 px-6 py-3 text-sm font-bold text-white shadow-sm transition-all hover:bg-brand-700 sm:w-auto"
            >
              <span>{t.homeCta}</span>
              <span aria-hidden="true">{isAr ? "←" : "→"}</span>
            </Link>
            <Link
              href={exhibitionsHref}
              className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl border border-gray-200 bg-gray-50 px-6 py-3 text-sm font-bold text-gray-800 transition-colors hover:border-brand-400 hover:text-brand-600 dark:border-gray-700 dark:bg-gray-800/80 dark:text-gray-100 dark:hover:border-brand-500 sm:w-auto"
            >
              <span>{t.exhibitionsCta}</span>
            </Link>
          </div>

          {/* Quick Secondary Links */}
          <div className="mt-7 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 border-t border-gray-100 pt-5 text-xs text-gray-500 dark:border-gray-800 dark:text-gray-400">
            <span>{t.quickLinksLabel}</span>
            <Link
              href={conferencesHref}
              className="font-semibold text-gray-700 transition-colors hover:text-brand-500 dark:text-gray-200 dark:hover:text-brand-400"
            >
              {t.conferencesLink}
            </Link>
            <span aria-hidden="true">•</span>
            <Link
              href={aboutHref}
              className="font-semibold text-gray-700 transition-colors hover:text-brand-500 dark:text-gray-200 dark:hover:text-brand-400"
            >
              {t.aboutLink}
            </Link>
          </div>
        </div>
      </main>

      {/* Bottom Copyright */}
      <footer className="relative z-10 mx-auto w-full max-w-7xl px-4 pb-6 text-center text-xs text-gray-500 dark:text-gray-400 sm:px-6 lg:px-8">
        <p>
          © {currentYear}{" "}
          <a
            href="https://molacw.com/"
            target="_blank"
            rel="noopener noreferrer"
            className="font-bold text-gray-700 transition-colors hover:text-brand-500 dark:text-gray-200 dark:hover:text-brand-400"
          >
            Mola Soft
          </a>
          . {t.rights}
        </p>
      </footer>
    </div>
  );
}
