import { cache } from "react";
import { apiFetch } from "./config";
import { PublicExhibitionDetail, PublicExhibitionListItem } from "@/types/entities";
import { ExhibitionType, PagedResult } from "@/types/adminExhibitions";

export interface ExhibitionSitemapItem {
  type: ExhibitionType;
  updatedAt: string;
  alternates: Array<{ locale: string; slug: string }>;
}

export interface PublicExhibitionFilterParams {
  type?: ExhibitionType;
  pageNumber?: number;
  pageSize?: number;
  sectorSlug?: string;
  country?: string;
  city?: string;
  year?: number;
  temporalStatus?: number;
  isFeatured?: boolean;
  search?: string;
  sortDirection?: "asc" | "desc";
}

export interface FilterSectorOption {
  id: string;
  name: string;
  slug: string;
  iconUrl?: string;
  count: number;
}

export interface FilterCityOption {
  city: string;
  country?: string;
  count: number;
}

export interface PublicExhibitionFilterOptions {
  countries: string[];
  citiesByCountry: Record<string, string[]>;
  years: number[];
  sectors?: FilterSectorOption[];
  cities?: FilterCityOption[];
  countryCounts?: Record<string, number>;
  yearCounts?: Record<string, number>;
}

function getBaseTag(type: ExhibitionType = ExhibitionType.Exhibition): string {
  return type === ExhibitionType.Conference ? "conferences" : "exhibitions";
}

function getFeaturedTag(type: ExhibitionType = ExhibitionType.Exhibition): string {
  return type === ExhibitionType.Conference ? "featured-conference" : "featured-exhibition";
}

function getUpcomingTag(type: ExhibitionType = ExhibitionType.Exhibition): string {
  return type === ExhibitionType.Conference ? "upcoming-conferences" : "upcoming-exhibitions";
}

export async function getPublicExhibitionFilters(
  locale: string = "ar",
  type: ExhibitionType = ExhibitionType.Exhibition
): Promise<PublicExhibitionFilterOptions> {
  return apiFetch<PublicExhibitionFilterOptions>("/api/v1/exhibitions/filters", {
    params: { type },
    lang: locale,
    tags: [getBaseTag(type)],
    revalidate: 600,
  });
}

/**
 * Public Exhibitions / Conferences Read Queries with type-isolated ISR Caching and Tags
 */
export async function getPublicExhibitions(
  params: PublicExhibitionFilterParams = {},
  locale: string = "ar"
): Promise<PagedResult<PublicExhibitionListItem>> {
  const eventType = params.type ?? ExhibitionType.Exhibition;
  return apiFetch<PagedResult<PublicExhibitionListItem>>("/api/v1/exhibitions", {
    params: {
      type: eventType,
      pageNumber: params.pageNumber,
      pageSize: params.pageSize,
      sectorSlug: params.sectorSlug,
      country: params.country,
      city: params.city,
      year: params.year,
      temporalStatus: params.temporalStatus,
      isFeatured: params.isFeatured,
      search: params.search,
      sortDirection: params.sortDirection,
    },
    lang: locale,
    tags: [getBaseTag(eventType)],
    revalidate: 600,
  });
}

export const getPublicExhibitionBySlug = cache(async (
  slug: string,
  locale: string = "ar",
  type: ExhibitionType = ExhibitionType.Exhibition
): Promise<PublicExhibitionDetail> => {
  const baseTag = getBaseTag(type);
  return apiFetch<PublicExhibitionDetail>(`/api/v1/exhibitions/${slug}`, {
    params: { type },
    lang: locale,
    tags: [baseTag, `${baseTag}:${slug}`],
    revalidate: 600,
  });
});

export async function getExhibitionSitemapItems(): Promise<ExhibitionSitemapItem[]> {
  return apiFetch<ExhibitionSitemapItem[]>("/api/v1/exhibitions/sitemap", {
    tags: ["exhibitions", "conferences"],
    revalidate: 600,
  });
}

export async function getHeroExhibition(
  locale: string = "ar"
): Promise<PublicExhibitionDetail | null> {
  try {
    const res = await apiFetch<PublicExhibitionDetail>("/api/v1/exhibitions/hero", {
      lang: locale,
      tags: ["hero-exhibition", "site-hero", "exhibitions"],
      revalidate: 600,
    });
    return res && "id" in res && res.id ? res : null;
  } catch (err: unknown) {
    const status = (err as { status?: number })?.status;
    if (status === 404) {
      return getFeaturedExhibition(locale, ExhibitionType.Exhibition);
    }
    return null;
  }
}

export async function getFeaturedExhibition(
  locale: string = "ar",
  type: ExhibitionType = ExhibitionType.Exhibition
): Promise<PublicExhibitionDetail | null> {
  try {
    return await apiFetch<PublicExhibitionDetail>("/api/v1/exhibitions/featured", {
      params: { type },
      lang: locale,
      tags: [getFeaturedTag(type), getBaseTag(type)],
      revalidate: 600,
    });
  } catch (err: unknown) {
    if ((err as { status?: number })?.status === 204) {
      return null;
    }
    return null;
  }
}

export async function getFeaturedExhibitions(
  _count: number = 6,
  locale: string = "ar",
  type: ExhibitionType = ExhibitionType.Exhibition
): Promise<PublicExhibitionListItem[]> {
  void _count;
  try {
    const featured = await getFeaturedExhibition(locale, type);
    return featured ? [featured as unknown as PublicExhibitionListItem] : [];
  } catch {
    return [];
  }
}

export async function getUpcomingExhibitions(
  limit: number = 6,
  locale: string = "ar",
  type: ExhibitionType = ExhibitionType.Exhibition
): Promise<PublicExhibitionListItem[]> {
  try {
    return await apiFetch<PublicExhibitionListItem[]>("/api/v1/exhibitions/upcoming", {
      params: { limit, type },
      lang: locale,
      tags: [getUpcomingTag(type), getBaseTag(type)],
      revalidate: 600,
    });
  } catch {
    return [];
  }
}
