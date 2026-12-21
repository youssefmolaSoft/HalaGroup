import { apiFetch } from "./config";

export interface PublicHeroDto {
  badge: string;
  titlePart1: string;
  titleHighlight: string;
  titlePart2: string;
  description: string;
  resolvedLocale: string;
}

export interface HeroTranslationDto {
  locale: "ar" | "en" | "tr";
  badge: string;
  titlePart1: string;
  titleHighlight: string;
  titlePart2: string;
  description: string;
}

export interface HeroExhibitionOptionDto {
  id: string;
  nameAr: string;
  nameEn?: string | null;
  startDate: string;
  endDate: string;
  temporalStatus: number;
}

export interface AdminHeroDto {
  id: string;
  heroExhibitionId?: string | null;
  lastModifiedAtUtc?: string | null;
  lastModifiedBy?: string | null;
  translations: HeroTranslationDto[];
  availableExhibitions?: HeroExhibitionOptionDto[];
}

export async function getPublicHero(locale: string = "ar"): Promise<PublicHeroDto> {
  return apiFetch<PublicHeroDto>("/api/v1/site/hero", {
    lang: locale,
    tags: ["site-hero"],
    revalidate: 3600,
    retries: 1,
  });
}

export async function getAdminHero(): Promise<AdminHeroDto> {
  return apiFetch<AdminHeroDto>("/api/v1/admin/site/hero", {
    cache: "no-store",
  });
}

export async function updateAdminHero(
  translations: HeroTranslationDto[],
  heroExhibitionId?: string | null
): Promise<AdminHeroDto> {
  return apiFetch<AdminHeroDto>("/api/v1/admin/site/hero", {
    method: "PUT",
    body: JSON.stringify({
      heroExhibitionId: heroExhibitionId || null,
      translations,
    }),
    headers: {
      "X-Requested-With": "XMLHttpRequest",
    },
  });
}
