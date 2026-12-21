import React from "react";
import {
  FilterCityOption,
  FilterSectorOption,
  getPublicExhibitionFilters,
  getPublicExhibitions,
} from "@/lib/api/exhibitions";
import { getPublicSectors } from "@/lib/api/sectors";
import { serverSearchQuery } from "@/lib/utils/search";
import { PublicExhibitionsClient } from "@/components/exhibitions/PublicExhibitionsClient";
import { ExhibitionType, PagedResult } from "@/types/adminExhibitions";
import { PublicExhibitionListItem, Sector } from "@/types/entities";
import { getListingCanonicalUrl, resolveSupportedLocale } from "@/lib/seo/eventSeo";
import { buildEventListingJsonLd } from "@/lib/seo/eventSeoCore";
import arMessages from "../../../messages/ar.json";
import enMessages from "../../../messages/en.json";
import trMessages from "../../../messages/tr.json";

const MESSAGES_MAP = {
  ar: arMessages,
  en: enMessages,
  tr: trMessages,
};

export interface EventListingSearchParams {
  search?: string;
  q?: string;
  sector?: string;
  sectorSlug?: string;
  country?: string;
  city?: string;
  year?: string;
  temporalStatus?: string;
  isFeatured?: string;
  sort?: string;
  page?: string;
}

interface EventListingPageServerProps {
  locale: string;
  eventType: ExhibitionType;
  searchParams: EventListingSearchParams;
}

export async function EventListingPageServer({
  locale,
  eventType,
  searchParams: sp,
}: EventListingPageServerProps) {
  const pageNumber = sp.page ? Math.max(1, Number(sp.page) || 1) : 1;
  const search = serverSearchQuery(sp.search ?? sp.q ?? "") || undefined;
  const sectorSlug = sp.sector || sp.sectorSlug || undefined;
  const country = sp.country || undefined;
  const city = sp.city || undefined;
  const year = sp.year ? Number(sp.year) || undefined : undefined;
  const temporalStatus =
    sp.temporalStatus !== undefined && sp.temporalStatus !== ""
      ? Number(sp.temporalStatus)
      : undefined;
  const isFeatured = sp.isFeatured === "true" ? true : undefined;
  const sortDirection: "asc" | "desc" = sp.sort === "desc" ? "desc" : "asc";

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
        type: eventType,
        pageNumber,
        pageSize: 9,
        search,
        sectorSlug,
        country,
        city,
        year,
        temporalStatus,
        isFeatured,
        sortDirection,
      },
      locale
    ),
    getPublicExhibitionFilters(locale, eventType),
    getPublicSectors(locale, { type: eventType, onlyWithEvents: true }),
  ]);

  const initialData: PagedResult<PublicExhibitionListItem> =
    filteredRes.status === "fulfilled" ? filteredRes.value : emptyPaged;
  const sectors: Sector[] = sectorsRes.status === "fulfilled" ? sectorsRes.value : [];

  let availableCountries: string[] = [];
  let availableCitiesByCountry: Record<string, string[]> = {};
  let availableYears: number[] = [];
  let sectorOptionsWithCounts: FilterSectorOption[] | undefined;
  let cityOptionsWithCounts: FilterCityOption[] | undefined;
  let countryCounts: Record<string, number> | undefined;
  let yearCounts: Record<number, number> | undefined;

  if (filtersRes.status === "fulfilled") {
    availableCountries = filtersRes.value.countries || [];
    availableCitiesByCountry = filtersRes.value.citiesByCountry || {};
    availableYears = filtersRes.value.years || [];
    sectorOptionsWithCounts = filtersRes.value.sectors;
    cityOptionsWithCounts = filtersRes.value.cities;
    countryCounts = filtersRes.value.countryCounts;
    yearCounts = filtersRes.value.yearCounts;
  } else {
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

  const loc = resolveSupportedLocale(locale);
  const messages = MESSAGES_MAP[loc];
  const isConference = eventType === ExhibitionType.Conference;
  const seo = isConference ? messages.publicEvents.conferences : messages.publicEvents.exhibitions;
  const { canonicalUrl } = getListingCanonicalUrl(loc, eventType, sp);
  const listingJsonLd = buildEventListingJsonLd({
    locale: loc,
    eventType,
    title: seo.metaTitle,
    description: seo.metaDesc,
    canonicalUrl,
    items: initialData.items,
    totalCount: initialData.totalCount,
    pageNumber: initialData.pageNumber || pageNumber,
    pageSize: initialData.pageSize || 9,
  });

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(listingJsonLd) }}
      />
      <PublicExhibitionsClient
        eventType={eventType}
        initialData={initialData}
        sectors={sectors}
        availableCountries={availableCountries}
        availableCitiesByCountry={availableCitiesByCountry}
        availableYears={availableYears}
        sectorOptionsWithCounts={sectorOptionsWithCounts}
        cityOptionsWithCounts={cityOptionsWithCounts}
        countryCounts={countryCounts}
        yearCounts={yearCounts}
        initialFilters={{
          search,
          sectorSlug,
          country,
          city,
          year,
          temporalStatus,
          isFeatured,
          sortDirection,
          pageNumber,
        }}
        locale={locale}
      />
    </>
  );
}
