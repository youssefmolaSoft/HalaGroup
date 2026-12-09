"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useRouter, usePathname } from "@/i18n/routing";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { useLanguage } from "@/context/LanguageContext";
import { HeroTab } from "@/components/admin/site-content/HeroTab";
import { ServicesTab } from "@/components/admin/site-content/ServicesTab";
import { TestimonialsTab } from "@/components/admin/site-content/TestimonialsTab";
import { GalleryTab } from "@/components/admin/site-content/GalleryTab";
import { ContactCtaTab } from "@/components/admin/site-content/ContactCtaTab";
import { StatsTab } from "@/components/admin/site-content/StatsTab";
import { HomeSeoTab } from "@/components/admin/site-content/HomeSeoTab";
import { ConfirmModal } from "@/components/ui/modal/ConfirmModal";

type SiteContentTabKey = "hero" | "services" | "testimonials" | "gallery" | "stats" | "contact-cta" | "home-seo";

const TABS: { key: SiteContentTabKey; ar: string; en: string }[] = [
  { key: "hero", ar: "الهيرو (Hero)", en: "Hero" },
  { key: "services", ar: "خدماتنا", en: "Services" },
  { key: "testimonials", ar: "آراء عملائنا", en: "Testimonials" },
  { key: "gallery", ar: "معرض الصور", en: "Gallery" },
  { key: "stats", ar: "الأرقام والإحصائيات", en: "Stats" },
  { key: "contact-cta", ar: "تواصل معنا (CTA)", en: "Contact CTA" },
  { key: "home-seo", ar: "تحسين محركات البحث للرئيسية (Home SEO)", en: "Home SEO" },
];

export default function AdminSiteContentPage() {
  const { language, dir } = useLanguage();
  const isAr = language === "ar" || dir === "rtl";
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const initialTab = (searchParams.get("tab") as SiteContentTabKey) || "hero";
  const validInitial = TABS.some((t) => t.key === initialTab) ? initialTab : "hero";

  const [activeTab, setActiveTab] = useState<SiteContentTabKey>(validInitial);
  const [isDirty, setIsDirty] = useState(false);
  const [pendingTab, setPendingTab] = useState<SiteContentTabKey | null>(null);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  useEffect(() => {
    const urlTab = searchParams.get("tab") as SiteContentTabKey | null;
    if (urlTab && TABS.some((t) => t.key === urlTab) && urlTab !== activeTab) {
      setActiveTab(urlTab);
    }
  }, [searchParams, activeTab]);

  useEffect(() => {
    if (!isDirty) return;
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [isDirty]);

  const commitTabSwitch = useCallback(
    (next: SiteContentTabKey) => {
      setIsDirty(false);
      setActiveTab(next);
      router.replace(`${pathname}?tab=${next}`);
    },
    [pathname, router]
  );

  const requestTabSwitch = (next: SiteContentTabKey) => {
    if (next === activeTab) return;
    if (isDirty) {
      setPendingTab(next);
      return;
    }
    commitTabSwitch(next);
  };

  const handleTabKeyDown = (e: React.KeyboardEvent, idx: number) => {
    let nextIdx = idx;
    if (e.key === "ArrowRight") nextIdx = isAr ? (idx - 1 + TABS.length) % TABS.length : (idx + 1) % TABS.length;
    else if (e.key === "ArrowLeft") nextIdx = isAr ? (idx + 1) % TABS.length : (idx - 1 + TABS.length) % TABS.length;
    else if (e.key === "Home") nextIdx = 0;
    else if (e.key === "End") nextIdx = TABS.length - 1;
    else return;

    e.preventDefault();
    tabRefs.current[nextIdx]?.focus();
    requestTabSwitch(TABS[nextIdx].key);
  };

  return (
    <AuthGuard requiredPermission="Permissions.SiteContent.Manage">
      <div dir={isAr ? "rtl" : "ltr"} className="space-y-6 pb-12">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-gray-900 dark:text-white sm:text-3xl">
            {isAr ? "محتوى الموقع" : "Site Content"}
          </h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            {isAr
              ? "إدارة الهيرو وأقسام الصفحة الرئيسية (الخدمات، الآراء، معرض الصور، ودعوة التواصل)"
              : "Manage Home Hero and landing page sections (Services, Testimonials, Gallery, Contact CTA)"}
          </p>
        </div>

        {/* Keyboard-accessible Tab Bar */}
        <div
          role="tablist"
          aria-label={isAr ? "أقسام محتوى الموقع" : "Site Content Sections"}
          className="flex flex-wrap gap-2 border-b border-gray-200 dark:border-gray-800 pb-3"
        >
          {TABS.map((tab, idx) => {
            const active = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                ref={(el) => {
                  tabRefs.current[idx] = el;
                }}
                type="button"
                role="tab"
                id={`site-content-tab-${tab.key}`}
                aria-selected={active}
                tabIndex={active ? 0 : -1}
                onKeyDown={(e) => handleTabKeyDown(e, idx)}
                onClick={() => requestTabSwitch(tab.key)}
                className={`rounded-xl px-4 py-2 text-sm font-bold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 ${
                  active
                    ? "bg-brand-600 text-white shadow-sm"
                    : "bg-gray-100 text-gray-700 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700"
                }`}
              >
                {isAr ? tab.ar : tab.en}
              </button>
            );
          })}
        </div>

        {/* Tab Panels */}
        <div role="tabpanel" aria-labelledby={`site-content-tab-${activeTab}`}>
          {activeTab === "hero" && <HeroTab isAr={isAr} onDirtyChange={setIsDirty} />}
          {activeTab === "services" && <ServicesTab isAr={isAr} onDirtyChange={setIsDirty} />}
          {activeTab === "testimonials" && <TestimonialsTab isAr={isAr} onDirtyChange={setIsDirty} />}
          {activeTab === "gallery" && <GalleryTab isAr={isAr} onDirtyChange={setIsDirty} />}
          {activeTab === "stats" && <StatsTab isAr={isAr} onDirtyChange={setIsDirty} />}
          {activeTab === "contact-cta" && <ContactCtaTab isAr={isAr} onDirtyChange={setIsDirty} />}
          {activeTab === "home-seo" && <HomeSeoTab isAr={isAr} onDirtyChange={setIsDirty} />}
        </div>

        <ConfirmModal
          isOpen={Boolean(pendingTab)}
          onClose={() => setPendingTab(null)}
          onConfirm={() => {
            if (pendingTab) commitTabSwitch(pendingTab);
            setPendingTab(null);
          }}
          title={isAr ? "تغييرات غير محفوظة" : "Unsaved Changes"}
          message={
            isAr
              ? "لديك تعديلات غير محفوظة في هذا التبويب. هل تريد تجاهلها والانتقال؟"
              : "You have unsaved changes in this tab. Discard them and switch?"
          }
          confirmText={isAr ? "تجاهل والانتقال" : "Discard & Switch"}
          cancelText={isAr ? "البقاء هنا" : "Stay"}
          variant="danger"
        />
      </div>
    </AuthGuard>
  );
}
