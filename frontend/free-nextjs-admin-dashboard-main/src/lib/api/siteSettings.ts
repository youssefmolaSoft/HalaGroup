import { cache } from "react";
import { apiFetch } from "./config";
import type { SocialPlatform } from "@/components/common/SocialPlatformIcon";

export type SettingsLocale = "ar" | "en" | "tr";

export interface PublicSocialLinkDto {
  platform: SocialPlatform;
  url: string;
}

export interface PublicSiteSettingsDto {
  resolvedLocale: string;
  phone?: string | null;
  email?: string | null;
  whatsAppNumber?: string | null;
  whatsAppNote?: string | null;
  address?: string | null;
  homeSeoTitle?: string | null;
  homeSeoDescription?: string | null;
  homeOgImageUrl?: string | null;
  homeOgImageWidth?: number | null;
  homeOgImageHeight?: number | null;
  lastModifiedAtUtc?: string | null;
  socialLinks: PublicSocialLinkDto[];
}

export interface AdminSiteSettingsTranslationDto {
  locale: SettingsLocale;
  address?: string | null;
  whatsAppNote?: string | null;
  homeSeoTitle?: string | null;
  homeSeoDescription?: string | null;
  homeOgImageUrl?: string | null;
  homeOgImageWidth?: number | null;
  homeOgImageHeight?: number | null;
}

export interface AdminSocialLinkDto {
  id?: string;
  platform: SocialPlatform;
  url: string;
  displayOrder: number;
  isActive: boolean;
}

export interface AdminSiteSettingsDto {
  id: string;
  phone?: string | null;
  email?: string | null;
  whatsAppNumber?: string | null;
  rowVersion: string;
  lastModifiedAtUtc?: string | null;
  lastModifiedBy?: string | null;
  translations: AdminSiteSettingsTranslationDto[];
  socialLinks: AdminSocialLinkDto[];
}

export interface UpdateSiteSettingsRequest {
  rowVersion?: string | null;
  phone?: string | null;
  email?: string | null;
  whatsAppNumber?: string | null;
  translations: AdminSiteSettingsTranslationDto[];
  socialLinks: AdminSocialLinkDto[];
}

export const getPublicSiteSettings = cache(async (
  locale: string = "ar"
): Promise<PublicSiteSettingsDto | null> => {
  try {
    return await apiFetch<PublicSiteSettingsDto>("/api/v1/site-settings", {
      params: { lang: locale },
      lang: locale,
      tags: ["site-settings"],
      revalidate: 3600,
      retries: 1,
    });
  } catch {
    return null;
  }
});

export async function getAdminSiteSettings(): Promise<AdminSiteSettingsDto> {
  return apiFetch<AdminSiteSettingsDto>("/api/admin/site-settings", {
    cache: "no-store",
  });
}

export async function updateAdminSiteSettings(
  payload: UpdateSiteSettingsRequest
): Promise<AdminSiteSettingsDto> {
  return apiFetch<AdminSiteSettingsDto>("/api/admin/site-settings", {
    method: "PUT",
    body: JSON.stringify(payload),
    cache: "no-store",
  });
}
