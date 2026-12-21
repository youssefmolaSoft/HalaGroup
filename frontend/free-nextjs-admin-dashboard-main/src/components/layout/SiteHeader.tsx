"use client";

import React, { useState } from "react";
import Image from "next/image";
import { Link, usePathname, useRouter } from "@/i18n/routing";
import { navigateToHomeSection } from "@/lib/utils/scrollToHomeSection";
import { useLanguage } from "@/context/LanguageContext";
import { LanguageSwitcher } from "@/components/common/LanguageSwitcher";
import { ThemeToggleButton } from "@/components/common/ThemeToggleButton";
import { PublicSiteSettingsDto } from "@/lib/api/siteSettings";
import { PublicServiceListItemDto } from "@/lib/api/servicePages";
import { getPlatformLabel, SocialPlatformIcon } from "@/components/common/SocialPlatformIcon";

export const SiteHeader: React.FC<{
  settings?: PublicSiteSettingsDto | null;
  servicePages?: PublicServiceListItemDto[];
}> = ({ settings, servicePages = [] }) => {
  const { language: currentLocale, dir } = useLanguage();
  const pathname = usePathname();
  const router = useRouter();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [servicesMenuOpen, setServicesMenuOpen] = useState(false);

  const isHome = pathname === "/";
  const isExhibitions = pathname.startsWith("/exhibitions");
  const isConferences = pathname.startsWith("/conferences");
  const isServices = pathname.startsWith("/services");
  const isAbout = pathname.startsWith("/about");
  const navServices = servicePages.filter((sp) => sp.showInNavigation);

  const phone = settings?.phone?.trim() || null;
  const whatsApp = settings?.whatsAppNumber?.trim() || null;
  const email = settings?.email?.trim() || null;
  const socialLinks = settings?.socialLinks || [];
  const hasContactItems = Boolean(phone || whatsApp || email);
  const hasTopBar = hasContactItems || socialLinks.length > 0;

  return (
    <>
      {/* Top Contact Bar (always rendered for LanguageSwitcher; contact/social items hidden when empty) */}
      <div
        data-legal-no-print="true"
        className="bg-gray-100 dark:bg-[#131416] border-b border-gray-200 dark:border-gray-800/80 text-[12px] text-gray-600 dark:text-gray-400 print:hidden"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 min-h-[44px] flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1 sm:gap-3">
            {phone && (
              <a
                href={`tel:${phone}`}
                className="min-h-[44px] px-2 hover:text-brand-500 transition-colors flex items-center gap-1.5"
              >
                <svg className="w-3.5 h-3.5 text-brand-500 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"
                  />
                </svg>
                <span dir="ltr">{phone}</span>
              </a>
            )}

            {whatsApp && (
              <a
                href={`https://wa.me/${whatsApp}`}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[44px] px-2 hover:text-brand-500 transition-colors flex items-center gap-1.5"
              >
                <svg className="w-3.5 h-3.5 text-emerald-500 shrink-0" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M12.031 2c-5.516 0-9.969 4.453-9.969 9.969 0 1.766.469 3.484 1.344 5l-1.406 5.156 5.281-1.375a9.927 9.927 0 004.75 1.219c5.516 0 9.969-4.453 9.969-9.969S17.547 2 12.031 2zm5.813 14.125c-.25.703-1.438 1.344-2 1.422-.516.078-1.172.109-1.891-.125-.438-.141-1-.328-1.719-.641-3.016-1.313-4.984-4.359-5.141-4.563-.156-.203-1.234-1.641-1.234-3.125s.781-2.219 1.063-2.516c.281-.297.609-.375.813-.375.203 0 .406 0 .578.016.188.016.438-.078.688.516.25.609.859 2.094.938 2.25.078.156.125.344.031.547-.094.203-.141.328-.297.5-.156.172-.313.391-.453.516-.156.141-.313.297-.141.594.172.297.766 1.266 1.656 2.047 1.141 1.016 2.094 1.328 2.391 1.484.297.156.469.125.641-.078.172-.203.75-.875.953-1.172.203-.297.406-.25.672-.156.266.094 1.703.813 1.984.953.281.141.484.219.547.344.063.125.063.719-.188 1.422z" />
                </svg>
                <span>{currentLocale === "ar" ? "واتساب" : "WhatsApp"}</span>
              </a>
            )}

            {email && (
              <a
                href={`mailto:${email}`}
                className="min-h-[44px] px-2 hover:text-brand-500 transition-colors hidden sm:flex items-center gap-1.5"
              >
                <svg className="w-3.5 h-3.5 text-gray-400 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
                  />
                </svg>
                <span dir="ltr">{email}</span>
              </a>
            )}

            {!hasTopBar && <span className="sr-only">Hala Group</span>}
          </div>

          <div className="flex items-center gap-1 sm:gap-2">
            {socialLinks.length > 0 && (
              <>
                <div className="hidden sm:flex items-center text-gray-500 dark:text-gray-400">
                  {socialLinks.map((link) => (
                    <a
                      key={link.platform}
                      href={link.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={getPlatformLabel(link.platform, currentLocale)}
                      title={getPlatformLabel(link.platform, currentLocale)}
                      className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center hover:text-brand-500 transition-colors"
                    >
                      <SocialPlatformIcon platform={link.platform} className="w-3.5 h-3.5" />
                    </a>
                  ))}
                </div>
                <span className="hidden sm:inline text-gray-300 dark:text-gray-700">|</span>
              </>
            )}
            <LanguageSwitcher />
          </div>
        </div>
      </div>

      {/* Main Sticky Navbar */}
      <header className="sticky top-0 z-40 bg-white/95 dark:bg-[#0c0d0e]/95 backdrop-blur-md border-b border-gray-200 dark:border-gray-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-3 group">
            <div className="relative w-11 h-11 sm:w-12 sm:h-12 shrink-0">
              <Image
                className="dark:hidden object-contain"
                src="/images/logos/light/hala-icon-HG-192.png"
                alt="Hala Group Logo"
                fill
                priority
              />
              <Image
                className="hidden dark:block object-contain"
                src="/images/logos/dark/hala-icon-HG-dark-192.png"
                alt="Hala Group Logo"
                fill
                priority
              />
            </div>
            <div className="flex flex-col">
              <span className="text-lg sm:text-xl font-black text-gray-900 dark:text-white tracking-tight leading-tight group-hover:text-brand-500 transition-colors">
                {currentLocale === "ar" ? "هلا جروب" : "HALA GROUP"}
              </span>
              <span className="text-[10px] sm:text-[11px] font-bold tracking-wider text-gray-500 dark:text-gray-400 uppercase leading-none mt-0.5">
                <bdi>
                  {currentLocale === "ar"
                    ? "Exhibitions & B2B"
                    : currentLocale === "tr"
                    ? "FUARCILIK · EXPO"
                    : "EXPO · EXHIBITIONS"}
                </bdi>
              </span>
            </div>
          </Link>

          <nav className="hidden lg:flex items-center gap-4 xl:gap-7 text-[13.5px] xl:text-[14px] font-medium text-gray-700 dark:text-gray-300">
            <Link
              href="/"
              className={`whitespace-nowrap hover:text-brand-500 transition-colors ${isHome ? "text-brand-500 font-bold" : ""}`}
            >
              {currentLocale === "ar" ? "الرئيسية" : currentLocale === "tr" ? "Anasayfa" : "Home"}
            </Link>
            <Link
              href="/exhibitions"
              className={`whitespace-nowrap hover:text-brand-500 transition-colors ${isExhibitions ? "text-brand-500 font-bold" : ""}`}
            >
              {currentLocale === "ar" ? "المعارض" : currentLocale === "tr" ? "Fuarlar" : "Exhibitions"}
            </Link>
            <Link
              href="/conferences"
              className={`whitespace-nowrap hover:text-brand-500 transition-colors ${isConferences ? "text-brand-500 font-bold" : ""}`}
            >
              {currentLocale === "ar" ? "المؤتمرات" : currentLocale === "tr" ? "Konferanslar" : "Conferences"}
            </Link>
            <Link
              href="/"
              onClick={(e) => {
                e.preventDefault();
                navigateToHomeSection("sectors", pathname, router);
              }}
              className="whitespace-nowrap hover:text-brand-500 transition-colors"
            >
              {currentLocale === "ar" ? "القطاعات" : currentLocale === "tr" ? "Sektörler" : "Sectors"}
            </Link>
            {navServices.length > 0 && (
              <div
                className="relative"
                onMouseEnter={() => setServicesMenuOpen(true)}
                onMouseLeave={() => setServicesMenuOpen(false)}
              >
                <button
                  type="button"
                  aria-expanded={servicesMenuOpen}
                  aria-haspopup="menu"
                  onClick={() => setServicesMenuOpen((prev) => !prev)}
                  className={`whitespace-nowrap inline-flex items-center gap-1 hover:text-brand-500 transition-colors ${isServices ? "text-brand-500 font-bold" : ""}`}
                >
                  <span>{currentLocale === "ar" ? "خدماتنا" : currentLocale === "tr" ? "Hizmetlerimiz" : "Services"}</span>
                  <svg className="w-3.5 h-3.5 opacity-70" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </button>
                {servicesMenuOpen && (
                  <div
                    role="menu"
                    className="absolute top-full start-0 pt-2 w-56 z-50"
                  >
                    <div className="rounded-xl bg-white dark:bg-[#141518] border border-gray-200 dark:border-gray-800 shadow-xl py-1.5">
                      {navServices.map((sp) => (
                        <Link
                          key={sp.id}
                          href={sp.href || `/services/${sp.slug}`}
                          role="menuitem"
                          onClick={() => setServicesMenuOpen(false)}
                          className="block px-4 py-2 text-xs font-semibold text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-800 hover:text-brand-600 dark:hover:text-brand-400 transition-colors"
                        >
                          {sp.title}
                        </Link>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
            <Link
              href="/about"
              className={`whitespace-nowrap hover:text-brand-500 transition-colors ${isAbout ? "text-brand-500 font-bold" : ""}`}
            >
              {currentLocale === "ar" ? "من نحن" : currentLocale === "tr" ? "Hakkımızda" : "About Us"}
            </Link>
            <Link
              href="/"
              onClick={(e) => {
                e.preventDefault();
                navigateToHomeSection("contact", pathname, router);
              }}
              className="whitespace-nowrap hover:text-brand-500 transition-colors"
            >
              {currentLocale === "ar" ? "تواصل معنا" : currentLocale === "tr" ? "İletişim" : "Contact Us"}
            </Link>
          </nav>

          <div className="flex items-center gap-2.5 sm:gap-3">
            <Link
              href="/exhibitions"
              className="flex w-10 h-10 rounded-full border border-gray-200 dark:border-gray-800 items-center justify-center text-gray-500 dark:text-gray-400 hover:text-brand-500 hover:border-brand-500 transition-colors"
              title={currentLocale === "ar" ? "بحث في المعارض" : currentLocale === "tr" ? "Fuarlarda Ara" : "Search Exhibitions"}
              aria-label={currentLocale === "ar" ? "بحث" : currentLocale === "tr" ? "Ara" : "Search"}
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </Link>

            <div className="hidden lg:flex">
              <ThemeToggleButton />
            </div>

            <Link
              href="/"
              onClick={(e) => {
                e.preventDefault();
                navigateToHomeSection("contact", pathname, router);
              }}
              className="hidden sm:inline-flex items-center gap-2 px-4 py-2 sm:px-5 sm:py-2.5 text-xs sm:text-sm font-bold text-white rounded-xl bg-brand-500 hover:bg-brand-600 shadow-sm transition-all"
            >
              <span>{currentLocale === "ar" ? "تواصل معنا" : currentLocale === "tr" ? "İletişim" : "Contact Us"}</span>
              <span className={`text-xs ${dir === "rtl" ? "" : "rotate-180"}`}>&larr;</span>
            </Link>

            <button
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="lg:hidden w-10 h-10 rounded-lg border border-gray-200 dark:border-gray-800 flex items-center justify-center text-gray-600 dark:text-gray-300"
              aria-label="Menu"
            >
              {mobileMenuOpen ? (
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              ) : (
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                </svg>
              )}
            </button>
          </div>
        </div>

      </header>

      {mobileMenuOpen && (
          <div className="lg:hidden fixed inset-0 z-50 flex justify-end">
            {/* Backdrop */}
            <div
              className="fixed inset-0 bg-black/50 backdrop-blur-xs transition-opacity"
              onClick={() => setMobileMenuOpen(false)}
              aria-hidden="true"
            />

            {/* Slide-out Side Drawer */}
            <aside
              role="dialog"
              aria-modal="true"
              aria-label={currentLocale === "ar" ? "القائمة الجانبية" : currentLocale === "tr" ? "Yan Menü" : "Navigation Menu"}
              className="relative z-10 w-72 max-w-[85vw] h-full bg-white dark:bg-[#111214] border-s border-gray-200 dark:border-gray-800 shadow-2xl flex flex-col justify-between overflow-y-auto"
            >
              <div>
                {/* Drawer Header */}
                <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 dark:border-gray-800">
                  <span className="text-sm font-black text-gray-900 dark:text-white tracking-tight">
                    {currentLocale === "ar" ? "هلا جروب" : "HALA GROUP"}
                  </span>
                  <button
                    type="button"
                    onClick={() => setMobileMenuOpen(false)}
                    aria-label={currentLocale === "ar" ? "إغلاق القائمة" : currentLocale === "tr" ? "Menüyü Kapat" : "Close Menu"}
                    className="w-9 h-9 rounded-lg border border-gray-200 dark:border-gray-800 flex items-center justify-center text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white transition-colors"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>

                {/* Drawer Links */}
                <nav className="px-5 py-4 space-y-1.5 text-sm font-semibold">
                  <Link href="/" onClick={() => setMobileMenuOpen(false)} className={`block py-2 px-2 rounded-lg transition-colors ${isHome ? "text-brand-500 bg-brand-50/60 dark:bg-brand-950/30 font-bold" : "text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-800/50"}`}>
                    {currentLocale === "ar" ? "الرئيسية" : currentLocale === "tr" ? "Anasayfa" : "Home"}
                  </Link>
                  <Link href="/exhibitions" onClick={() => setMobileMenuOpen(false)} className={`block py-2 px-2 rounded-lg transition-colors ${isExhibitions ? "text-brand-500 bg-brand-50/60 dark:bg-brand-950/30 font-bold" : "text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-800/50"}`}>
                    {currentLocale === "ar" ? "المعارض" : currentLocale === "tr" ? "Fuarlar" : "Exhibitions"}
                  </Link>
                  <Link href="/conferences" onClick={() => setMobileMenuOpen(false)} className={`block py-2 px-2 rounded-lg transition-colors ${isConferences ? "text-brand-500 bg-brand-50/60 dark:bg-brand-950/30 font-bold" : "text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-800/50"}`}>
                    {currentLocale === "ar" ? "المؤتمرات" : currentLocale === "tr" ? "Konferanslar" : "Conferences"}
                  </Link>
                  <Link
                    href="/"
                    onClick={(e) => {
                      e.preventDefault();
                      setMobileMenuOpen(false);
                      navigateToHomeSection("sectors", pathname, router);
                    }}
                    className="block py-2 px-2 rounded-lg text-gray-700 dark:text-gray-200 hover:text-brand-500 hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors"
                  >
                    {currentLocale === "ar" ? "القطاعات" : currentLocale === "tr" ? "Sektörler" : "Sectors"}
                  </Link>
                  {navServices.length > 0 && (
                    <div className="py-2 space-y-1">
                      <div className="px-2 text-[11px] font-bold text-gray-400 uppercase tracking-wider">
                        {currentLocale === "ar" ? "خدماتنا" : currentLocale === "tr" ? "Hizmetlerimiz" : "Services"}
                      </div>
                      {navServices.map((sp) => (
                        <Link
                          key={sp.id}
                          href={sp.href || `/services/${sp.slug}`}
                          onClick={() => setMobileMenuOpen(false)}
                          className="block py-1.5 ps-4 pe-2 rounded-lg text-gray-700 dark:text-gray-200 hover:text-brand-500 hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors"
                        >
                          {sp.title}
                        </Link>
                      ))}
                    </div>
                  )}
                  <Link href="/about" onClick={() => setMobileMenuOpen(false)} className={`block py-2 px-2 rounded-lg transition-colors ${isAbout ? "text-brand-500 bg-brand-50/60 dark:bg-brand-950/30 font-bold" : "text-gray-700 dark:text-gray-200 hover:text-brand-500 hover:bg-gray-50 dark:hover:bg-gray-800/50"}`}>
                    {currentLocale === "ar" ? "من نحن" : currentLocale === "tr" ? "Hakkımızda" : "About Us"}
                  </Link>
                  <Link
                    href="/"
                    onClick={(e) => {
                      e.preventDefault();
                      setMobileMenuOpen(false);
                      navigateToHomeSection("contact", pathname, router);
                    }}
                    className="block py-2 px-2 rounded-lg text-gray-700 dark:text-gray-200 hover:text-brand-500 hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors"
                  >
                    {currentLocale === "ar" ? "تواصل معنا" : currentLocale === "tr" ? "İletişim" : "Contact Us"}
                  </Link>
                </nav>
              </div>

              {/* Drawer Footer: Theme Toggle */}
              <div className="px-5 py-4 border-t border-gray-100 dark:border-gray-800 flex items-center justify-between">
                <span className="text-xs font-semibold text-gray-500 dark:text-gray-400">
                  {currentLocale === "ar" ? "المظهر" : currentLocale === "tr" ? "Tema" : "Theme"}
                </span>
                <ThemeToggleButton />
              </div>
            </aside>
          </div>
        )}
    </>
  );
};
