import { apiFetch, API_BASE_URL } from "./config";
import { getAccessToken } from "./auth";

export type SectionLocale = "ar" | "en" | "tr";

// =====================================
// Public DTOs
// =====================================

export interface PublicHomeServiceItemDto {
  id: string;
  slug: string;
  iconKey: string;
  title: string;
  shortDescription?: string | null;
  href: string;
}

export interface PublicHomeServicesSectionDto {
  isVisible: boolean;
  title: string;
  subtitle?: string | null;
  items: PublicHomeServiceItemDto[];
}

export interface PublicServicePageDetailDto {
  id: string;
  slug: string;
  iconKey: string;
  title: string;
  shortDescription?: string | null;
  description?: string | null;
  resolvedLocale: string;
}

export interface PublicTestimonialItemDto {
  id: string;
  authorName: string;
  authorRole?: string | null;
  quote: string;
  rating?: number | null;
  avatarUrl?: string | null;
}

export interface PublicHomeTestimonialsSectionDto {
  isVisible: boolean;
  title: string;
  subtitle?: string | null;
  items: PublicTestimonialItemDto[];
}

export interface PublicGalleryImageItemDto {
  id: string;
  imageUrl: string;
  thumbUrl?: string | null;
  width: number;
  height: number;
  altText: string;
  caption?: string | null;
}

export interface PublicHomeGallerySectionDto {
  isVisible: boolean;
  title: string;
  subtitle?: string | null;
  items: PublicGalleryImageItemDto[];
}

export interface PublicCtaBenefitDto {
  id: string;
  iconKey: string;
  title: string;
  description?: string | null;
}

export interface PublicCtaContactInfoDto {
  phone?: string | null;
  email?: string | null;
  whatsAppNumber?: string | null;
  whatsAppNote?: string | null;
}

export interface PublicHomeContactCtaDto {
  isVisible: boolean;
  title: string;
  intro?: string | null;
  benefits: PublicCtaBenefitDto[];
  featuredTestimonial?: PublicTestimonialItemDto | null;
  contact: PublicCtaContactInfoDto;
}

export interface PublicStatItemDto {
  id: string;
  value: number;
  suffix?: string | null;
  label: string;
}

export interface PublicHomeStatsSectionDto {
  isVisible: boolean;
  items: PublicStatItemDto[];
}

export interface PublicHomeSectionsDto {
  resolvedLocale: string;
  services?: PublicHomeServicesSectionDto | null;
  testimonials?: PublicHomeTestimonialsSectionDto | null;
  gallery?: PublicHomeGallerySectionDto | null;
  stats?: PublicHomeStatsSectionDto | null;
  contactCta?: PublicHomeContactCtaDto | null;
}

export interface AdminStatItemTranslationDto {
  locale: SectionLocale;
  label: string;
}

export interface AdminStatItemDto {
  id?: string;
  value: number;
  suffix?: string | null;
  sortOrder: number;
  isVisible: boolean;
  translations: AdminStatItemTranslationDto[];
}

export interface AdminHomeStatsSectionDto {
  id: string;
  isVisible: boolean;
  rowVersion: string;
  lastModifiedAtUtc?: string | null;
  lastModifiedBy?: string | null;
  items: AdminStatItemDto[];
}

export interface UpdateHomeStatsSectionRequest {
  isVisible: boolean;
  rowVersion?: string;
  items: AdminStatItemDto[];
}

// =====================================
// Admin DTOs
// =====================================

export interface AdminSectionTranslationDto {
  locale: SectionLocale;
  title: string;
  subtitle?: string | null;
}

export interface AdminSectionMetaDto {
  id: string;
  isVisible: boolean;
  rowVersion: string;
  lastModifiedAtUtc?: string | null;
  lastModifiedBy?: string | null;
  translations: AdminSectionTranslationDto[];
}

export interface AdminServicePageItemDto {
  id: string;
  slug: string;
  iconKey: string;
  showOnHome: boolean;
  homeSortOrder: number;
  isPublished: boolean;
  titleAr: string;
  titleEn: string;
}

export interface AdminHomeServicesSectionDto {
  section: AdminSectionMetaDto;
  services: AdminServicePageItemDto[];
}

export interface UpdateHomeServicesSectionRequest {
  isVisible: boolean;
  rowVersion?: string;
  translations: AdminSectionTranslationDto[];
  services: Array<{ id: string; showOnHome: boolean; homeSortOrder: number }>;
}

export interface AdminTestimonialTranslationDto {
  locale: SectionLocale;
  authorRole?: string | null;
  quote: string;
}

export interface AdminTestimonialDto {
  id: string;
  authorName: string;
  rating?: number | null;
  avatarUrl?: string | null;
  isActive: boolean;
  isFeatured: boolean;
  sortOrder: number;
  rowVersion: string;
  lastModifiedAtUtc?: string | null;
  lastModifiedBy?: string | null;
  translations: AdminTestimonialTranslationDto[];
}

export interface AdminTestimonialsSectionDto {
  section: AdminSectionMetaDto;
  items: AdminTestimonialDto[];
}

export interface UpsertTestimonialRequest {
  authorName: string;
  rating?: number | null;
  avatarUrl?: string | null;
  isActive: boolean;
  isFeatured: boolean;
  sortOrder: number;
  rowVersion?: string;
  translations: AdminTestimonialTranslationDto[];
}

export interface AdminGalleryImageTranslationDto {
  locale: SectionLocale;
  altText: string;
  caption?: string | null;
}

export interface AdminGalleryImageDto {
  id: string;
  imageUrl: string;
  thumbUrl?: string | null;
  width: number;
  height: number;
  sortOrder: number;
  isActive: boolean;
  rowVersion: string;
  translations: AdminGalleryImageTranslationDto[];
}

export interface AdminGallerySectionDto {
  section: AdminSectionMetaDto;
  images: AdminGalleryImageDto[];
}

export interface UpdateGallerySectionRequest {
  isVisible: boolean;
  rowVersion?: string;
  translations: AdminSectionTranslationDto[];
  images: Array<{
    id: string;
    sortOrder: number;
    isActive: boolean;
    translations: AdminGalleryImageTranslationDto[];
  }>;
}

export interface AdminContactCtaTranslationDto {
  locale: SectionLocale;
  title: string;
  intro?: string | null;
}

export interface AdminContactCtaBenefitTranslationDto {
  locale: SectionLocale;
  title: string;
  description?: string | null;
}

export interface AdminContactCtaBenefitDto {
  id?: string;
  iconKey: string;
  sortOrder: number;
  translations: AdminContactCtaBenefitTranslationDto[];
}

export interface AdminHomeContactCtaDto {
  id: string;
  isVisible: boolean;
  rowVersion: string;
  lastModifiedAtUtc?: string | null;
  lastModifiedBy?: string | null;
  translations: AdminContactCtaTranslationDto[];
  benefits: AdminContactCtaBenefitDto[];
  featuredTestimonial?: PublicTestimonialItemDto | null;
}

export interface UpdateHomeContactCtaRequest {
  isVisible: boolean;
  rowVersion?: string;
  translations: AdminContactCtaTranslationDto[];
  benefits: AdminContactCtaBenefitDto[];
}

// =====================================
// Public Fetchers
// =====================================

export async function getPublicHomeSections(
  locale: string = "ar"
): Promise<PublicHomeSectionsDto | null> {
  try {
    return await apiFetch<PublicHomeSectionsDto>("/api/v1/home/sections", {
      params: { lang: locale },
      lang: locale,
      tags: ["home-sections", "home-services", "home-testimonials", "home-gallery", "home-stats", "home-cta"],
      revalidate: 3600,
      retries: 1,
    });
  } catch {
    return null;
  }
}

export async function getPublicServiceBySlug(
  slug: string,
  locale: string = "ar"
): Promise<PublicServicePageDetailDto | null> {
  try {
    return await apiFetch<PublicServicePageDetailDto>(`/api/v1/services/${encodeURIComponent(slug)}`, {
      params: { lang: locale },
      lang: locale,
      tags: ["home-services", `service-${slug}`],
      revalidate: 3600,
      retries: 1,
    });
  } catch {
    return null;
  }
}

// =====================================
// Admin Fetchers
// =====================================

export async function getAdminHomeServices(): Promise<AdminHomeServicesSectionDto> {
  return apiFetch<AdminHomeServicesSectionDto>("/api/v1/admin/site/sections/services", {
    cache: "no-store",
  });
}

export async function updateAdminHomeServices(
  payload: UpdateHomeServicesSectionRequest
): Promise<AdminHomeServicesSectionDto> {
  return apiFetch<AdminHomeServicesSectionDto>("/api/v1/admin/site/sections/services", {
    method: "PUT",
    body: JSON.stringify(payload),
    headers: payload.rowVersion ? { "If-Match": `"${payload.rowVersion}"` } : undefined,
  });
}

export async function getAdminHomeTestimonials(): Promise<AdminTestimonialsSectionDto> {
  return apiFetch<AdminTestimonialsSectionDto>("/api/v1/admin/site/sections/testimonials", {
    cache: "no-store",
  });
}

export async function updateAdminTestimonialsSettings(payload: {
  isVisible: boolean;
  rowVersion?: string;
  translations: AdminSectionTranslationDto[];
}): Promise<AdminSectionMetaDto> {
  return apiFetch<AdminSectionMetaDto>("/api/v1/admin/site/sections/testimonials/settings", {
    method: "PUT",
    body: JSON.stringify(payload),
    headers: payload.rowVersion ? { "If-Match": `"${payload.rowVersion}"` } : undefined,
  });
}

export async function createAdminTestimonial(
  payload: UpsertTestimonialRequest
): Promise<AdminTestimonialDto> {
  return apiFetch<AdminTestimonialDto>("/api/v1/admin/site/sections/testimonials", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function updateAdminTestimonial(
  id: string,
  payload: UpsertTestimonialRequest
): Promise<AdminTestimonialDto> {
  return apiFetch<AdminTestimonialDto>(`/api/v1/admin/site/sections/testimonials/${id}`, {
    method: "PUT",
    body: JSON.stringify(payload),
    headers: payload.rowVersion ? { "If-Match": `"${payload.rowVersion}"` } : undefined,
  });
}

export async function deleteAdminTestimonial(id: string): Promise<void> {
  await apiFetch<void>(`/api/v1/admin/site/sections/testimonials/${id}`, {
    method: "DELETE",
  });
}

export async function reorderAdminTestimonials(orderedIds: string[]): Promise<void> {
  await apiFetch<void>("/api/v1/admin/site/sections/testimonials/reorder", {
    method: "POST",
    body: JSON.stringify({ orderedIds }),
  });
}

export async function uploadTestimonialAvatar(file: File): Promise<{ url: string }> {
  const token = getAccessToken();
  const formData = new FormData();
  formData.append("file", file);

  const res = await fetch(`${API_BASE_URL}/api/v1/admin/site/sections/testimonials/avatar`, {
    method: "POST",
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    credentials: "include",
    body: formData,
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err?.detail || err?.title || "Failed to upload avatar");
  }
  return res.json();
}

export async function getAdminHomeGallery(): Promise<AdminGallerySectionDto> {
  return apiFetch<AdminGallerySectionDto>("/api/v1/admin/site/sections/gallery", {
    cache: "no-store",
  });
}

export async function updateAdminHomeGallery(
  payload: UpdateGallerySectionRequest
): Promise<AdminGallerySectionDto> {
  return apiFetch<AdminGallerySectionDto>("/api/v1/admin/site/sections/gallery", {
    method: "PUT",
    body: JSON.stringify(payload),
    headers: payload.rowVersion ? { "If-Match": `"${payload.rowVersion}"` } : undefined,
  });
}

export async function uploadAdminGalleryImages(files: File[]): Promise<AdminGalleryImageDto[]> {
  const token = getAccessToken();
  const formData = new FormData();
  files.forEach((f) => formData.append("files", f));

  const res = await fetch(`${API_BASE_URL}/api/v1/admin/site/sections/gallery/upload`, {
    method: "POST",
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    credentials: "include",
    body: formData,
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err?.detail || err?.title || "Failed to upload images");
  }
  return res.json();
}

export async function deleteAdminGalleryImage(id: string): Promise<void> {
  await apiFetch<void>(`/api/v1/admin/site/sections/gallery/images/${id}`, {
    method: "DELETE",
  });
}

export async function getAdminHomeContactCta(): Promise<AdminHomeContactCtaDto> {
  return apiFetch<AdminHomeContactCtaDto>("/api/v1/admin/site/sections/contact-cta", {
    cache: "no-store",
  });
}

export async function updateAdminHomeContactCta(
  payload: UpdateHomeContactCtaRequest
): Promise<AdminHomeContactCtaDto> {
  return apiFetch<AdminHomeContactCtaDto>("/api/v1/admin/site/sections/contact-cta", {
    method: "PUT",
    body: JSON.stringify(payload),
    headers: payload.rowVersion ? { "If-Match": `"${payload.rowVersion}"` } : undefined,
  });
}

export async function getAdminHomeStats(): Promise<AdminHomeStatsSectionDto> {
  return apiFetch<AdminHomeStatsSectionDto>("/api/v1/admin/site/sections/stats", {
    cache: "no-store",
  });
}

export async function updateAdminHomeStats(
  payload: UpdateHomeStatsSectionRequest
): Promise<AdminHomeStatsSectionDto> {
  return apiFetch<AdminHomeStatsSectionDto>("/api/v1/admin/site/sections/stats", {
    method: "PUT",
    body: JSON.stringify(payload),
    headers: payload.rowVersion ? { "If-Match": `"${payload.rowVersion}"` } : undefined,
  });
}
