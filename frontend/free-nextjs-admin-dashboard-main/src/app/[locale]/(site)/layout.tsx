import React from "react";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { FloatingWhatsAppButton } from "@/components/layout/FloatingWhatsAppButton";
import { getPublicSiteSettings } from "@/lib/api/siteSettings";
import { getPublicServicePages } from "@/lib/api/servicePages";
import { getPublicLegalPages } from "@/lib/api/legalPages";
import { PublicLegalPagesProvider } from "@/context/PublicLegalPagesContext";

export default async function PublicSiteLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const [settings, servicePages, legalPages] = await Promise.all([
    getPublicSiteSettings(locale),
    getPublicServicePages(locale),
    getPublicLegalPages(locale),
  ]);

  return (
    <PublicLegalPagesProvider legalPages={legalPages}>
      <div className="min-h-screen flex flex-col bg-white text-gray-900 dark:bg-[#0c0d0e] dark:text-gray-100 font-sans transition-colors duration-200 antialiased selection:bg-brand-500 selection:text-white overflow-x-clip">
        <SiteHeader settings={settings} servicePages={servicePages} />
        <div className="flex-1">{children}</div>
        <SiteFooter settings={settings} servicePages={servicePages} legalPages={legalPages} />
        <FloatingWhatsAppButton whatsAppNumber={settings?.whatsAppNumber} />
      </div>
    </PublicLegalPagesProvider>
  );
}
