import type { Metadata } from "next";
import React, { Suspense } from "react";
import HalaExpoLandingPage from "@/components/landing/HalaExpoLandingPage";
import { HomeSectionsStream } from "@/components/landing/HomeSectionsStream";
import { HomeSectionsSkeleton } from "@/components/landing/HomeSectionsSkeleton";
import { getFeaturedExhibition, getUpcomingExhibitions } from "@/lib/api/exhibitions";
import { getPublicSectors } from "@/lib/api/sectors";
import { getPublicHero } from "@/lib/api/siteContent";

export const metadata: Metadata = {
  title: "Hala Expo | بوابة المعارض الدولية في تركيا",
  description:
    "اكتشف المعارض والفعاليات الدولية في تركيا، استعرض التفاصيل والقطاعات وخطط لحضورك بسهولة.",
};

export default async function HomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const activeLocale = locale || "ar";

  const [featuredRes, upcomingRes, sectorsRes, heroRes] = await Promise.allSettled([
    getFeaturedExhibition(activeLocale),
    getUpcomingExhibitions(6, activeLocale),
    getPublicSectors(activeLocale),
    getPublicHero(activeLocale),
  ]);

  return (
    <HalaExpoLandingPage
      initialFeatured={featuredRes.status === "fulfilled" ? featuredRes.value : null}
      initialUpcoming={upcomingRes.status === "fulfilled" ? upcomingRes.value : []}
      initialSectors={sectorsRes.status === "fulfilled" ? sectorsRes.value : []}
      initialHero={heroRes.status === "fulfilled" ? heroRes.value : null}
      sectionsSlot={
        <Suspense fallback={<HomeSectionsSkeleton />}>
          <HomeSectionsStream locale={activeLocale} />
        </Suspense>
      }
      locale={activeLocale}
    />
  );
}
