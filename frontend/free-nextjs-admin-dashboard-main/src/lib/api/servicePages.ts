import { cache } from "react";
import { apiFetch, API_BASE_URL } from "./config";
import { getAccessToken } from "./auth";
import type { PublicExhibitionListItem } from "@/types/entities";

export type ServiceLocale = "ar" | "en" | "tr";
export type ServicePageCtaMode = 0 | 1 | 2; // 0 = WhatsApp, 1 = Contact, 2 = Custom

export const SERVICE_ICON_KEYS = [
  "handshake",
  "users",
  "calendar",
  "map-pin",
  "globe",
  "shield",
  "shield-check",
  "star",
  "briefcase",
  "building",
  "sparkles",
  "trending-up",
  "share",
  "check-circle",
] as const;

// =====================================
// Public DTOs
// =====================================

export interface PublicServiceListItemDto {
  id: string;
  slug: string;
  iconKey: string;
  title: string;
  shortDescription?: string | null;
  showOnHome: boolean;
  homeSortOrder: number;
  showInNavigation: boolean;
  sortOrder: number;
  href: string;
}

export interface PublicServiceBenefitDto {
  id: string;
  iconKey: string;
  title: string;
  description?: string | null;
}

export interface PublicServiceCtaDto {
  mode: "WhatsApp" | "Contact" | "Custom" | string;
  title?: string | null;
  text?: string | null;
  buttonLabel?: string | null;
  href?: string | null;
}

export interface PublicServiceDetailDto {
  id: string;
  slug: string;
  iconKey: string;
  title: string;
  shortDescription?: string | null;
  intro?: string | null;
  description?: string | null;
  coverImageUrl?: string | null;
  coverImageThumbUrl?: string | null;
  coverImageWidth?: number | null;
  coverImageHeight?: number | null;
  coverImageAlt?: string | null;
  seoTitle?: string | null;
  seoDescription?: string | null;
  exhibitionsSectionTitle?: string | null;
  emptyTitle?: string | null;
  emptyText?: string | null;
  benefits: PublicServiceBenefitDto[];
  exhibitions: PublicExhibitionListItem[];
  cta?: PublicServiceCtaDto | null;
  resolvedLocale: string;
}

// =====================================
// Admin DTOs
// =====================================

export interface AdminServicePageListItemDto {
  id: string;
  slug: string;
  title: string;
  iconKey: string;
  isPublished: boolean;
  showOnHome: boolean;
  homeSortOrder: number;
  showInNavigation: boolean;
  sortOrder: number;
  benefitCount: number;
  exhibitionCount: number;
  hasCoverImage: boolean;
  lastModifiedAtUtc?: string | null;
  rowVersion: string;
}

export interface AdminServicePageTranslationDto {
  locale: ServiceLocale;
  title: string;
  shortDescription?: string | null;
  description?: string | null;
  intro?: string | null;
  coverImageAlt?: string | null;
  seoTitle?: string | null;
  seoDescription?: string | null;
  exhibitionsSectionTitle?: string | null;
  emptyTitle?: string | null;
  emptyText?: string | null;
  ctaTitle?: string | null;
  ctaText?: string | null;
  ctaButtonLabel?: string | null;
}

export interface AdminServiceBenefitTranslationDto {
  locale: ServiceLocale;
  title: string;
  description?: string | null;
}

export interface AdminServiceBenefitDto {
  id?: string | null;
  iconKey: string;
  sortOrder: number;
  translations: AdminServiceBenefitTranslationDto[];
}

export interface AdminServiceExhibitionDto {
  exhibitionId: string;
  title: string;
  slug: string;
  isPublished: boolean;
  temporalStatus: number;
  startDate: string;
  endDate: string;
  coverImageUrl?: string | null;
  sortOrder: number;
}

export interface AdminServicePageDetailDto {
  id: string;
  slug: string;
  isSlugLocked: boolean;
  iconKey: string;
  sortOrder: number;
  showOnHome: boolean;
  homeSortOrder: number;
  showInNavigation: boolean;
  isPublished: boolean;
  coverImageUrl?: string | null;
  coverImageThumbUrl?: string | null;
  coverImageWidth?: number | null;
  coverImageHeight?: number | null;
  ctaMode: ServicePageCtaMode;
  ctaCustomUrl?: string | null;
  rowVersion: string;
  createdAtUtc: string;
  lastModifiedAtUtc?: string | null;
  translations: AdminServicePageTranslationDto[];
  benefits: AdminServiceBenefitDto[];
  exhibitions: AdminServiceExhibitionDto[];
}

export interface SaveServicePageRequest {
  slug: string;
  iconKey: string;
  sortOrder: number;
  showOnHome: boolean;
  homeSortOrder: number;
  showInNavigation: boolean;
  isPublished: boolean;
  ctaMode: ServicePageCtaMode;
  ctaCustomUrl?: string | null;
  translations: AdminServicePageTranslationDto[];
  benefits: AdminServiceBenefitDto[];
  exhibitionIds: string[];
}

export interface UploadServiceCoverResponse {
  coverImageUrl: string;
  coverImageThumbUrl: string;
  coverImageWidth: number;
  coverImageHeight: number;
  rowVersion: string;
}

// =====================================
// Public Fetches
// =====================================

export async function getPublicServicePages(
  locale: string = "ar"
): Promise<PublicServiceListItemDto[]> {
  try {
    return await apiFetch<PublicServiceListItemDto[]>("/api/v1/pages/services", {
      lang: locale,
      params: { lang: locale },
      tags: ["service-pages"],
      revalidate: 3600,
    });
  } catch {
    return [];
  }
}

export const getPublicServicePageBySlug = cache(async (
  slug: string,
  locale: string = "ar"
): Promise<PublicServiceDetailDto | null> => {
  try {
    return await apiFetch<PublicServiceDetailDto>(
      `/api/v1/pages/services/${encodeURIComponent(slug)}`,
      {
        lang: locale,
        params: { lang: locale },
        tags: ["service-pages", `service-page-${slug.toLowerCase()}`],
        revalidate: 3600,
      }
    );
  } catch {
    return null;
  }
});

// =====================================
// Admin Fetches
// =====================================

export async function getAdminServicePages(): Promise<AdminServicePageListItemDto[]> {
  return apiFetch<AdminServicePageListItemDto[]>("/api/v1/admin/pages/services");
}

export async function getAdminServicePageById(
  id: string
): Promise<AdminServicePageDetailDto> {
  return apiFetch<AdminServicePageDetailDto>(`/api/v1/admin/pages/services/${id}`);
}

export async function createAdminServicePage(
  payload: SaveServicePageRequest
): Promise<AdminServicePageDetailDto> {
  return apiFetch<AdminServicePageDetailDto>("/api/v1/admin/pages/services", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function updateAdminServicePage(
  id: string,
  payload: SaveServicePageRequest,
  rowVersion?: string
): Promise<AdminServicePageDetailDto> {
  const headers: Record<string, string> = {};
  if (rowVersion) headers["If-Match"] = `"${rowVersion}"`;
  return apiFetch<AdminServicePageDetailDto>(`/api/v1/admin/pages/services/${id}`, {
    method: "PUT",
    headers,
    body: JSON.stringify(payload),
  });
}

export async function deleteAdminServicePage(id: string): Promise<void> {
  await apiFetch<void>(`/api/v1/admin/pages/services/${id}`, {
    method: "DELETE",
  });
}

export async function reorderAdminServicePages(orderedIds: string[]): Promise<void> {
  await apiFetch<void>("/api/v1/admin/pages/services/reorder", {
    method: "PUT",
    body: JSON.stringify({ orderedIds }),
  });
}

export async function uploadServicePageCover(
  id: string,
  file: File
): Promise<UploadServiceCoverResponse> {
  const formData = new FormData();
  formData.append("file", file);
  const token = getAccessToken();

  const res = await fetch(`${API_BASE_URL}/api/v1/admin/pages/services/${id}/cover`, {
    method: "POST",
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    credentials: "include",
    body: formData,
  });

  if (!res.ok) {
    let detail = "فشل رفع صورة الغلاف.";
    try {
      const err = await res.json();
      detail = err?.detail || err?.title || detail;
    } catch {
      // ignore
    }
    throw new Error(detail);
  }

  return res.json();
}

export async function removeServicePageCover(
  id: string
): Promise<{ rowVersion: string }> {
  return apiFetch<{ rowVersion: string }>(`/api/v1/admin/pages/services/${id}/cover`, {
    method: "DELETE",
  });
}
