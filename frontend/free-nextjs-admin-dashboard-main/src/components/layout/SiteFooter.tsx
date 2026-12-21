"use client";

import React, { useState } from "react";
import Image from "next/image";
import { Link, usePathname, useRouter } from "@/i18n/routing";
import { buildLocalizedPath } from "@/lib/seo/eventSeo";
import { navigateToHomeSection } from "@/lib/utils/scrollToHomeSection";
import { useLanguage } from "@/context/LanguageContext";
import { PublicSiteSettingsDto } from "@/lib/api/siteSettings";
import { PublicServiceListItemDto } from "@/lib/api/servicePages";
import { LEGAL_PAGE_KINDS, PublicLegalNavItemDto } from "@/lib/api/legalPages";
import { getPlatformLabel, SocialPlatformIcon } from "@/components/common/SocialPlatformIcon";

export const SiteFooter: React.FC<{
  settings?: PublicSiteSettingsDto | null;
  servicePages?: PublicServiceListItemDto[];
  legalPages?: PublicLegalNavItemDto[];
}> = ({ settings, servicePages = [], legalPages = [] }) => {
  const { language: currentLocale } = useLanguage();
  const pathname = usePathname();
  const router = useRouter();
  const isAr = currentLocale === "ar";
  const navServices = servicePages.filter((sp) => sp.showInNavigation);
  const footerLegalPages = [...legalPages]
    .filter((lp) => lp.showInFooter)
    .sort((a, b) => a.footerOrder - b.footerOrder);
  const hasLegalColumn = footerLegalPages.length > 0;
  const bottomLegalLinks = footerLegalPages
    .filter(
      (lp) =>
        lp.kind === LEGAL_PAGE_KINDS.PrivacyPolicy ||
        lp.kind === LEGAL_PAGE_KINDS.Kvkk ||
        lp.kind === LEGAL_PAGE_KINDS.Terms
    )
    .slice(0, 3);

  const [openSections, setOpenSections] = useState<Record<string, boolean>>({});

  const toggleSection = (key: string) => {
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const phone = settings?.phone?.trim() || null;
  const email = settings?.email?.trim() || null;
  const address = settings?.address?.trim() || null;
  const socialLinks = settings?.socialLinks || [];
  const hasContactInfo = Boolean(address || phone || email);

  const renderChevron = (isOpen: boolean) => (
    <svg
      className={`md:hidden w-4 h-4 text-gray-500 dark:text-gray-400 transition-transform duration-200 shrink-0 ${
        isOpen ? "rotate-180" : ""
      }`}
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      aria-hidden="true"
    >
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
    </svg>
  );

  return (
    <footer className="bg-gray-100/90 dark:bg-[#090a0b] text-gray-600 dark:text-gray-400 border-t border-gray-200 dark:border-gray-800 pt-10 md:pt-12 pb-6 text-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-12 gap-4 md:gap-8 pb-8 md:pb-10 border-b border-gray-200 dark:border-gray-800/80">
          {/* Brand Column */}
          <div
            className={`md:col-span-3 ${
              hasLegalColumn ? "lg:col-span-4" : "lg:col-span-5"
            } space-y-4 pb-4 md:pb-0 border-b border-gray-200/80 dark:border-gray-800/80 md:border-b-0`}
          >
            <Link href="/" className="inline-flex items-center gap-3 group">
              <div className="relative w-11 h-11 shrink-0">
                <Image
                  className="dark:hidden object-contain"
                  src="/images/logos/light/hala-icon-HG-192.png"
                  alt="Hala Group Logo"
                  fill
                  sizes="44px"
                />
                <Image
                  className="hidden dark:block object-contain"
                  src="/images/logos/dark/hala-icon-HG-dark-192.png"
                  alt="Hala Group Logo"
                  fill
                  sizes="44px"
                />
              </div>
              <div className="flex flex-col">
                <span className="text-lg font-black text-gray-900 dark:text-white tracking-tight leading-tight group-hover:text-brand-500 transition-colors">
                  {isAr ? "هلا جروب" : "HALA GROUP"}
                </span>
                <span className="text-[10px] font-bold tracking-wider text-gray-500 dark:text-gray-400 uppercase leading-none mt-0.5">
                  <bdi>
                    {isAr
                      ? "Exhibitions & B2B"
                      : currentLocale === "tr"
                      ? "FUARCILIK · EXPO"
                      : "EXPO · EXHIBITIONS"}
                  </bdi>
                </span>
              </div>
            </Link>
            <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed max-w-sm">
              {isAr
                ? "شركة رائدة في تنظيم المعارض والفعاليات في تركيا والمنطقة العربية، بخدمات متكاملة من التخطيط حتى التنفيذ."
                : currentLocale === "tr"
                ? "Türkiye ve Arap bölgesinde fuar ve etkinlik organizasyonunda lider şirket."
                : "Leading exhibition and event organizer in Turkey and the Arab region, delivering end-to-end services."}
            </p>

            {socialLinks.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 pt-2">
                {socialLinks.map((link) => (
                  <a
                    key={link.platform}
                    href={link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={getPlatformLabel(link.platform, currentLocale)}
                    title={getPlatformLabel(link.platform, currentLocale)}
                    className="w-10 h-10 min-w-[44px] min-h-[44px] md:min-w-0 md:min-h-0 rounded-xl bg-white dark:bg-gray-900 border border-gray-200/90 dark:border-gray-800 text-gray-700 dark:text-gray-300 hover:bg-brand-500 hover:text-white hover:border-brand-500 dark:hover:bg-brand-500 dark:hover:text-white dark:hover:border-brand-500 shadow-xs flex items-center justify-center transition-colors"
                  >
                    <SocialPlatformIcon platform={link.platform} className="w-4 h-4" />
                  </a>
                ))}
              </div>
            )}
          </div>

          {/* Exhibitions & Conferences Column */}
          <div className="lg:col-span-2 border-b border-gray-200/80 dark:border-gray-800/80 md:border-b-0">
            <button
              type="button"
              onClick={() => toggleSection("events")}
              aria-expanded={Boolean(openSections.events)}
              aria-controls="footer-section-events"
              className="w-full min-h-[44px] md:min-h-0 py-2 md:py-0 flex items-center justify-between text-start font-bold text-gray-900 dark:text-white text-sm md:mb-3 md:pointer-events-none focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 rounded-lg"
            >
              <span>
                {isAr ? "المعارض والمؤتمرات" : currentLocale === "tr" ? "Fuarlar ve Konferanslar" : "Events"}
              </span>
              {renderChevron(Boolean(openSections.events))}
            </button>
            <ul
              id="footer-section-events"
              className={`${openSections.events ? "block pb-4" : "hidden"} md:block space-y-2.5`}
            >
              <li>
                <Link href="/exhibitions?temporalStatus=0" prefetch={false} className="hover:text-brand-500 transition-colors">
                  {isAr ? "المعارض القادمة" : currentLocale === "tr" ? "Gelecek Fuarlar" : "Upcoming Expos"}
                </Link>
              </li>
              <li>
                <Link href="/exhibitions" className="hover:text-brand-500 transition-colors">
                  {isAr ? "كل المعارض" : currentLocale === "tr" ? "Tüm Fuarlar" : "All Exhibitions"}
                </Link>
              </li>
              <li>
                <Link href="/conferences" className="hover:text-brand-500 transition-colors">
                  {isAr ? "المؤتمرات" : currentLocale === "tr" ? "Konferanslar" : "Conferences"}
                </Link>
              </li>
              <li>
                <Link
                  href="/"
                  onClick={(e) => {
                    e.preventDefault();
                    navigateToHomeSection("sectors", pathname, router);
                  }}
                  className="hover:text-brand-500 transition-colors"
                >
                  {isAr ? "القطاعات" : currentLocale === "tr" ? "Sektörler" : "Sectors"}
                </Link>
              </li>
            </ul>
          </div>

          {/* Company Column */}
          <div
            className={`${
              hasLegalColumn ? "lg:col-span-2" : "lg:col-span-3"
            } border-b border-gray-200/80 dark:border-gray-800/80 md:border-b-0`}
          >
            <button
              type="button"
              onClick={() => toggleSection("company")}
              aria-expanded={Boolean(openSections.company)}
              aria-controls="footer-section-company"
              className="w-full min-h-[44px] md:min-h-0 py-2 md:py-0 flex items-center justify-between text-start font-bold text-gray-900 dark:text-white text-sm md:mb-3 md:pointer-events-none focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 rounded-lg"
            >
              <span>{isAr ? "الشركة" : currentLocale === "tr" ? "Şirket" : "Company"}</span>
              {renderChevron(Boolean(openSections.company))}
            </button>
            <ul
              id="footer-section-company"
              className={`${openSections.company ? "block pb-4" : "hidden"} md:block space-y-2.5`}
            >
              <li>
                <Link href="/about" className="hover:text-brand-500 transition-colors">
                  {isAr ? "من نحن" : currentLocale === "tr" ? "Hakkımızda" : "About Us"}
                </Link>
              </li>
              {navServices.length > 0 ? (
                navServices.map((sp) => (
                  <li key={sp.id}>
                    <Link href={sp.href || `/services/${sp.slug}`} className="hover:text-brand-500 transition-colors">
                      {sp.title}
                    </Link>
                  </li>
                ))
              ) : (
                <li>
                  <Link href="/#services" className="hover:text-brand-500 transition-colors">
                    {isAr ? "خدماتنا" : currentLocale === "tr" ? "Hizmetlerimiz" : "Services"}
                  </Link>
                </li>
              )}
            </ul>
          </div>

          {/* Legal Column (rendered ONLY when at least one published legal page has showInFooter) */}
          {hasLegalColumn && (
            <div
              data-testid="footer-legal-column"
              className="lg:col-span-2 border-b border-gray-200/80 dark:border-gray-800/80 md:border-b-0"
            >
              <button
                type="button"
                onClick={() => toggleSection("legal")}
                aria-expanded={Boolean(openSections.legal)}
                aria-controls="footer-section-legal"
                className="w-full min-h-[44px] md:min-h-0 py-2 md:py-0 flex items-center justify-between text-start font-bold text-gray-900 dark:text-white text-sm md:mb-3 md:pointer-events-none focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 rounded-lg"
              >
                <span>{isAr ? "قانوني" : currentLocale === "tr" ? "Yasal" : "Legal"}</span>
                {renderChevron(Boolean(openSections.legal))}
              </button>
              <ul
                id="footer-section-legal"
                className={`${openSections.legal ? "block pb-4" : "hidden"} md:block space-y-2.5`}
              >
                {footerLegalPages.map((lp) => (
                  <li key={lp.id}>
                    <Link
                      href={`/legal/${lp.slug}`}
                      className="hover:text-brand-500 transition-colors"
                    >
                      {lp.title}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Contact Details (hidden completely when all contact details are empty) */}
          {hasContactInfo && (
            <div className="lg:col-span-2 border-b border-gray-200/80 dark:border-gray-800/80 md:border-b-0">
              <button
                type="button"
                onClick={() => toggleSection("contact")}
                aria-expanded={Boolean(openSections.contact)}
                aria-controls="footer-section-contact"
                className="w-full min-h-[44px] md:min-h-0 py-2 md:py-0 flex items-center justify-between text-start font-bold text-gray-900 dark:text-white text-sm md:mb-3 md:pointer-events-none focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 rounded-lg"
              >
                <span>{isAr ? "تواصل معنا" : currentLocale === "tr" ? "İletişim" : "Contact Info"}</span>
                {renderChevron(Boolean(openSections.contact))}
              </button>
              <ul
                id="footer-section-contact"
                className={`${openSections.contact ? "block pb-4" : "hidden"} md:block space-y-2.5 text-gray-500 dark:text-gray-400`}
              >
                {address && (
                  <li className="flex items-start gap-2">
                    <svg className="w-3.5 h-3.5 text-brand-500 shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                    </svg>
                    <span>{address}</span>
                  </li>
                )}
                {phone && (
                  <li>
                    <a
                      href={`tel:${phone}`}
                      dir="ltr"
                      className="inline-flex min-h-[44px] sm:min-h-0 items-center gap-2 hover:text-brand-500 transition-colors"
                    >
                      <svg className="w-3.5 h-3.5 text-brand-500 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                      </svg>
                      <span>{phone}</span>
                    </a>
                  </li>
                )}
                {email && (
                  <li>
                    <a
                      href={`mailto:${email}`}
                      dir="ltr"
                      className="inline-flex min-h-[44px] sm:min-h-0 items-center gap-2 hover:text-brand-500 transition-colors"
                    >
                      <svg className="w-3.5 h-3.5 text-brand-500 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                      </svg>
                      <span>{email}</span>
                    </a>
                  </li>
                )}
              </ul>
            </div>
          )}
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-gray-500 dark:text-gray-400">
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-x-3 gap-y-1">
            <p>
              © {new Date().getFullYear()}{" "}
              <a
                href="https://molacw.com/"
                target="_blank"
                rel="noopener noreferrer"
                className="font-bold text-gray-700 hover:text-brand-500 dark:text-gray-200 dark:hover:text-brand-400 transition-colors"
              >
                Mola Soft
              </a>
              .{" "}
              {isAr
                ? "جميع الحقوق محفوظة."
                : currentLocale === "tr"
                ? "Tüm hakları saklıdır."
                : "All rights reserved."}
            </p>
            {bottomLegalLinks.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 text-[11px]">
                {bottomLegalLinks.map((lp) => (
                  <React.Fragment key={lp.id}>
                    <span aria-hidden="true">·</span>
                    <Link href={`/legal/${lp.slug}`} className="hover:text-brand-500 transition-colors">
                      {lp.title}
                    </Link>
                  </React.Fragment>
                ))}
              </div>
            )}
          </div>
          <div className="flex items-center gap-3">
            <a
              href={buildLocalizedPath("ar", pathname || "/")}
              className={`hover:text-brand-500 transition-colors ${currentLocale === "ar" ? "font-bold text-gray-800 dark:text-gray-200" : ""}`}
            >
              العربية
            </a>
            <span aria-hidden="true">•</span>
            <Link
              href={pathname || "/"}
              locale="en"
              className={`hover:text-brand-500 transition-colors ${currentLocale === "en" ? "font-bold text-gray-800 dark:text-gray-200" : ""}`}
            >
              English
            </Link>
            <span aria-hidden="true">•</span>
            <Link
              href={pathname || "/"}
              locale="tr"
              className={`hover:text-brand-500 transition-colors ${currentLocale === "tr" ? "font-bold text-gray-800 dark:text-gray-200" : ""}`}
            >
              Türkçe
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
};
