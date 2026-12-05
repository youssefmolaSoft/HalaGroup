import React from "react";
import { getPublicExhibitions, getPublicExhibitionFilters } from "@/lib/api/exhibitions";
import { getPublicSectors } from "@/lib/api/sectors";
import { PublicExhibitionsClient } from "@/components/exhibitions/PublicExhibitionsClient";
import { PagedResult } from "@/types/adminExhibitions";
import { PublicExhibitionListItem, Sector } from "@/types/entities";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (locale === "en") {
    return {
      title: "All Exhibitions | Hala Group - Expo",
      description: "Discover global exhibitions and filter by sector, country, or status.",
    };
  }
  if (locale === "tr") {
    return {
      title: "Tüm Fuarlar | Hala Group - Expo",
      description: "Uluslararası fuarları keşfedin; sektör, ülke veya duruma göre filtreleyin.",
    };
  }
  return {
    title: "كل المعارض | هلا جروب - إكسبو",
    description: "اكتشف المعارض العالمية وصفّي حسب القطاع أو الدولة أو الحالة الزمنية.",
  };
}

interface SearchParamsShape {
  search?: string;
  sector?: string;
  sectorSlug?: string;
  country?: string;
  city?: string;
  year?: string;
  temporalStatus?: string;
  isFeatured?: string;
  page?: string;
}

export default async function PublicExhibitionsPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<SearchParamsShape>;
}) {
  const { locale } = await params;
  const sp = await searchParams;

  const sectorSlug = sp.sectorSlug || sp.sector || undefined;
  const search = sp.search || undefined;
  const country = sp.country || undefined;
  const city = sp.city || undefined;
  const year = sp.year && !Number.isNaN(Number(sp.year)) ? Number(sp.year) : undefined;
  const temporalStatus =
    sp.temporalStatus !== undefined && sp.temporalStatus !== "" && !Number.isNaN(Number(sp.temporalStatus))
      ? Number(sp.temporalStatus)
      : undefined;
  const isFeatured = sp.isFeatured === "true" ? true : undefined;
  const pageNumber = sp.page && Number(sp.page) > 0 ? Number(sp.page) : 1;

  const emptyPaged: PagedResult<PublicExhibitionListItem> = {
    items: [],
    pageNumber: 1,
    pageSize: 9,
    totalCount: 0,
    totalPages: 0,
    hasPreviousPage: false,
    hasNextPage: false,
  };

  const [filteredRes, filtersRes, sectorsRes] = await Promise.allSettled([
    getPublicExhibitions(
      {
        pageNumber,
        pageSize: 9,
        search,
        sectorSlug,
        country,
        city,
        year,
        temporalStatus,
        isFeatured,
      },
      locale
    ),
    getPublicExhibitionFilters(locale),
    getPublicSectors(locale),
  ]);

  const initialData: PagedResult<PublicExhibitionListItem> =
    filteredRes.status === "fulfilled" ? filteredRes.value : emptyPaged;
  const sectors: Sector[] = sectorsRes.status === "fulfilled" ? sectorsRes.value : [];

  let availableCountries: string[] = [];
  let availableCitiesByCountry: Record<string, string[]> = {};
  let availableYears: number[] = [];

  if (filtersRes.status === "fulfilled") {
    availableCountries = filtersRes.value.countries || [];
    availableCitiesByCountry = filtersRes.value.citiesByCountry || {};
    availableYears = filtersRes.value.years || [];
  } else {
    // Fallback if API hasn't been restarted yet with /filters
    const countrySet = new Set<string>();
    const citiesMap: Record<string, Set<string>> = {};
    const yearSet = new Set<number>();

    for (const item of initialData.items) {
      const itemCountry = item.country || item.venueCountry;
      const itemCity = item.city || item.venueCity;
      if (itemCountry) {
        countrySet.add(itemCountry);
        if (!citiesMap[itemCountry]) citiesMap[itemCountry] = new Set<string>();
        if (itemCity) citiesMap[itemCountry].add(itemCity);
      } else if (itemCity) {
        if (!citiesMap[""]) citiesMap[""] = new Set<string>();
        citiesMap[""].add(itemCity);
      }
      if (item.editionYear) {
        yearSet.add(item.editionYear);
      }
    }

    availableCountries = Array.from(countrySet).sort((a, b) => a.localeCompare(b));
    for (const [c, set] of Object.entries(citiesMap)) {
      availableCitiesByCountry[c] = Array.from(set).sort((a, b) => a.localeCompare(b));
    }
    availableYears = Array.from(yearSet).sort((a, b) => b - a);
  }

  return (
    <PublicExhibitionsClient
      initialData={initialData}
      sectors={sectors}
      availableCountries={availableCountries}
      availableCitiesByCountry={availableCitiesByCountry}
      availableYears={availableYears}
      initialFilters={{
        search,
        sectorSlug,
        country,
        city,
        year,
        temporalStatus,
        isFeatured,
        pageNumber,
      }}
      locale={locale}
    />
  );
}
