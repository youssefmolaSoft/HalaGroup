"use client";

import React, { useState } from "react";
import Image from "next/image";
import { Link } from "@/i18n/routing";
import { useLanguage } from "@/context/LanguageContext";
import { PublicSiteSettingsDto } from "@/lib/api/siteSettings";
import { PublicServiceListItemDto } from "@/lib/api/servicePages";
import { getPlatformLabel, SocialPlatformIcon } from "@/components/common/SocialPlatformIcon";

export const SiteFooter: React.FC<{
  settings?: PublicSiteSettingsDto | null;
  servicePages?: PublicServiceListItemDto[];
}> = ({ settings, servicePages = [] }) => {
  const { language: currentLocale } = useLanguage();
  const isAr = currentLocale === "ar";
  const navServices = servicePages.filter((sp) => sp.showInNavigation);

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
    <footer className="bg-gray-100 dark:bg-[#090a0b] text-gray-600 dark:text-gray-400 border-t border-gray-200 dark:border-gray-800 pt-12 md:pt-16 pb-8 text-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 md:gap-8 pb-8 md:pb-12 border-b border-gray-200 dark:border-gray-800/80">
          {/* Brand Column */}
          <div className="md:col-span-2 lg:col-span-2 space-y-4 pb-4 md:pb-0 border-b border-gray-200/80 dark:border-gray-800/80 md:border-b-0">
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
                  {isAr
                    ? "HALA GROUP · EXPO"
                    : currentLocale === "tr"
                    ? "FUARCILIK · EXPO"
                    : "EXPO · EXHIBITIONS"}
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
                    className="w-11 h-11 min-w-[44px] min-h-[44px] rounded-xl bg-gray-200 dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-brand-500 hover:text-white dark:hover:bg-brand-500 dark:hover:text-white flex items-center justify-center transition-colors"
                  >
                    <SocialPlatformIcon platform={link.platform} className="w-4 h-4" />
                  </a>
                ))}
              </div>
            )}
          </div>

          {/* Exhibitions & Conferences Column */}
          <div className="border-b border-gray-200/80 dark:border-gray-800/80 md:border-b-0">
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
                <Link href="/exhibitions?temporalStatus=0" className="hover:text-brand-500 transition-colors">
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
                <Link href="/#sectors" className="hover:text-brand-500 transition-colors">
                  {isAr ? "القطاعات" : currentLocale === "tr" ? "Sektörler" : "Sectors"}
                </Link>
              </li>
            </ul>
          </div>

          {/* Company Column */}
          <div className="border-b border-gray-200/80 dark:border-gray-800/80 md:border-b-0">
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

          {/* Contact Details (hidden completely when all contact details are empty) */}
          {hasContactInfo && (
            <div className="border-b border-gray-200/80 dark:border-gray-800/80 md:border-b-0">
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
                className={`${openSections.contact ? "block pb-4" : "hidden"} md:block space-y-2 text-gray-500 dark:text-gray-400`}
              >
                {address && <li>{address}</li>}
                {phone && (
                  <li>
                    <a
                      href={`tel:${phone}`}
                      dir="ltr"
                      className="inline-flex min-h-[44px] sm:min-h-0 items-center hover:text-brand-500 transition-colors"
                    >
                      {phone}
                    </a>
                  </li>
                )}
                {email && (
                  <li>
                    <a
                      href={`mailto:${email}`}
                      dir="ltr"
                      className="inline-flex min-h-[44px] sm:min-h-0 items-center hover:text-brand-500 transition-colors"
                    >
                      {email}
                    </a>
                  </li>
                )}
              </ul>
            </div>
          )}
        </div>

        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-gray-500">
          <p>© {new Date().getFullYear()} Hala Group. {isAr ? "جميع الحقوق محفوظة." : "All rights reserved."}</p>
          <div className="flex items-center gap-3">
            <span>العربية</span>
            <span>•</span>
            <span>English</span>
            <span>•</span>
            <span>Türkçe</span>
          </div>
        </div>
      </div>
    </footer>
  );
};
