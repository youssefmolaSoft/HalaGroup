import { apiFetch } from "./config";
import { PublicExhibitionDetail, PublicExhibitionListItem } from "@/types/entities";
import { PagedResult } from "@/types/adminExhibitions";

export interface PublicExhibitionFilterParams {
  pageNumber?: number;
  pageSize?: number;
  sectorSlug?: string;
  country?: string;
  city?: string;
  year?: number;
  temporalStatus?: number;
  isFeatured?: boolean;
  search?: string;
}

export interface PublicExhibitionFilterOptions {
  countries: string[];
  citiesByCountry: Record<string, string[]>;
  years: number[];
}

export async function getPublicExhibitionFilters(
  locale: string = "ar"
): Promise<PublicExhibitionFilterOptions> {
  return apiFetch<PublicExhibitionFilterOptions>("/api/v1/exhibitions/filters", {
    lang: locale,
    tags: ["exhibitions"],
    revalidate: 60,
  });
}

/**
 * Public Exhibitions Read Queries with ISR Caching and Tags
 */
export async function getPublicExhibitions(
  params: PublicExhibitionFilterParams = {},
  locale: string = "ar"
): Promise<PagedResult<PublicExhibitionListItem>> {
  return apiFetch<PagedResult<PublicExhibitionListItem>>("/api/v1/exhibitions", {
    params: {
      pageNumber: params.pageNumber,
      pageSize: params.pageSize,
      sectorSlug: params.sectorSlug,
      country: params.country,
      city: params.city,
      year: params.year,
      temporalStatus: params.temporalStatus,
      isFeatured: params.isFeatured,
      search: params.search,
    },
    lang: locale,
    tags: ["exhibitions"],
    revalidate: 60,
  });
}

export async function getPublicExhibitionBySlug(
  slug: string,
  locale: string = "ar"
): Promise<PublicExhibitionDetail> {
  return apiFetch<PublicExhibitionDetail>(`/api/v1/exhibitions/${slug}`, {
    lang: locale,
    tags: ["exhibitions", slug],
    revalidate: 300,
  });
}

export async function getFeaturedExhibition(
  locale: string = "ar"
): Promise<PublicExhibitionDetail | null> {
  try {
    return await apiFetch<PublicExhibitionDetail>("/api/v1/exhibitions/featured", {
      lang: locale,
      tags: ["featured-exhibition", "exhibitions"],
      revalidate: 60,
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
  locale: string = "ar"
): Promise<PublicExhibitionListItem[]> {
  void _count;
  try {
    const featured = await getFeaturedExhibition(locale);
    return featured ? [featured as unknown as PublicExhibitionListItem] : [];
  } catch {
    return [];
  }
}

export async function getUpcomingExhibitions(
  limit: number = 6,
  locale: string = "ar"
): Promise<PublicExhibitionListItem[]> {
  try {
    return await apiFetch<PublicExhibitionListItem[]>("/api/v1/exhibitions/upcoming", {
      params: { limit },
      lang: locale,
      tags: ["upcoming-exhibitions", "exhibitions"],
      revalidate: 60,
    });
  } catch {
    return [];
  }
}
