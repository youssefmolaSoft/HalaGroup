import type { Metadata } from "next";
import React, { Suspense } from "react";
import HalaExpoLandingPage from "@/components/landing/HalaExpoLandingPage";
import { HomeSectionsStream } from "@/components/landing/HomeSectionsStream";
import { HomeSectionsSkeleton } from "@/components/landing/HomeSectionsSkeleton";
import {
  getFeaturedExhibition,
  getPublicExhibitionFilters,
  getUpcomingExhibitions,
} from "@/lib/api/exhibitions";
import { ExhibitionType } from "@/types/adminExhibitions";
import { getPublicSectors } from "@/lib/api/sectors";
import { getPublicHero } from "@/lib/api/siteContent";
import { getPublicSiteSettings } from "@/lib/api/siteSettings";
import { buildHomeJsonLd, buildHomeMetadata } from "@/lib/seo/homeSeo";

export const revalidate = 600;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const activeLocale = locale || "ar";
  const settings = await getPublicSiteSettings(activeLocale);
  return buildHomeMetadata(activeLocale, settings);
}

export default async function HomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const activeLocale = locale || "ar";

  const [featuredRes, upcomingRes, upcomingConferencesRes, sectorsRes, filtersRes, heroRes, settingsRes] =
    await Promise.allSettled([
      getFeaturedExhibition(activeLocale, ExhibitionType.Exhibition),
      getUpcomingExhibitions(6, activeLocale, ExhibitionType.Exhibition),
      getUpcomingExhibitions(6, activeLocale, ExhibitionType.Conference),
      getPublicSectors(activeLocale),
      getPublicExhibitionFilters(activeLocale, ExhibitionType.Exhibition),
      getPublicHero(activeLocale),
      getPublicSiteSettings(activeLocale),
    ]);

  const homeJsonLd = buildHomeJsonLd(
    activeLocale,
    settingsRes.status === "fulfilled" ? settingsRes.value : null
  );

  const initialCities: string[] = [];
  if (filtersRes.status === "fulfilled" && filtersRes.value) {
    const seen = new Set<string>();
    const fromCounts = filtersRes.value.cities?.map((c) => c.city) || [];
    const fromCountryMap = Object.values(filtersRes.value.citiesByCountry || {}).flat();
    for (const city of [...fromCounts, ...fromCountryMap]) {
      const trimmed = city?.trim();
      if (trimmed && !seen.has(trimmed.toLowerCase())) {
        seen.add(trimmed.toLowerCase());
        initialCities.push(trimmed);
      }
    }
  }

  return (
    <div dir={activeLocale === "ar" ? "rtl" : "ltr"}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(homeJsonLd) }}
      />
      <HalaExpoLandingPage
        initialFeatured={featuredRes.status === "fulfilled" ? featuredRes.value : null}
        initialUpcoming={upcomingRes.status === "fulfilled" ? upcomingRes.value : []}
        initialUpcomingConferences={
          upcomingConferencesRes.status === "fulfilled" ? upcomingConferencesRes.value : []
        }
        initialSectors={sectorsRes.status === "fulfilled" ? sectorsRes.value : []}
        initialCities={initialCities}
        initialHero={heroRes.status === "fulfilled" ? heroRes.value : null}
        locale={activeLocale}
        ssrLoaded
      />
      <Suspense fallback={<HomeSectionsSkeleton />}>
        <HomeSectionsStream locale={activeLocale} />
      </Suspense>
    </div>
  );
}
