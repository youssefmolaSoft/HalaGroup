import { cache } from "react";
import { API_BASE_URL, ApiError, apiFetch } from "./config";
import { getAccessToken } from "./auth";

export type AboutLocale = "ar" | "en" | "tr";

export interface PublicAboutValueDto {
  id: string;
  iconKey: string;
  title: string;
  description?: string | null;
}

export interface PublicAboutGalleryImageDto {
  id: string;
  imageUrl: string;
  thumbUrl: string;
  width: number;
  height: number;
  altText: string;
  caption?: string | null;
}

export interface PublicAboutPageDto {
  resolvedLocale: string;
  title: string;
  subtitle?: string | null;
  story?: string | null;
  vision?: string | null;
  mission?: string | null;
  heroImageUrl?: string | null;
  storyImageUrl?: string | null;
  values: PublicAboutValueDto[];
  gallery: PublicAboutGalleryImageDto[];
  seoTitle?: string | null;
  seoDescription?: string | null;
}

export interface AdminAboutPageTranslationDto {
  locale: AboutLocale;
  title: string;
  subtitle?: string | null;
  story?: string | null;
  vision?: string | null;
  mission?: string | null;
  seoTitle?: string | null;
  seoDescription?: string | null;
}

export interface AdminAboutValueTranslationDto {
  locale: AboutLocale;
  title: string;
  description?: string | null;
}

export interface AdminAboutValueDto {
  id?: string;
  iconKey: string;
  displayOrder: number;
  translations: AdminAboutValueTranslationDto[];
}

export interface AdminAboutImageTranslationDto {
  locale: AboutLocale;
  caption?: string | null;
  altText?: string | null;
}

export interface AdminAboutImageDto {
  id?: string;
  imageUrl: string;
  thumbUrl: string;
  width: number;
  height: number;
  displayOrder: number;
  translations: AdminAboutImageTranslationDto[];
}

export interface AdminAboutPageDto {
  id: string;
  isPublished: boolean;
  heroImageUrl?: string | null;
  heroThumbUrl?: string | null;
  storyImageUrl?: string | null;
  storyThumbUrl?: string | null;
  rowVersion: string;
  lastModifiedAtUtc?: string | null;
  lastModifiedBy?: string | null;
  translations: AdminAboutPageTranslationDto[];
  values: AdminAboutValueDto[];
  gallery: AdminAboutImageDto[];
}

export interface UpdateAboutPageRequest {
  rowVersion?: string | null;
  isPublished?: boolean | null;
  heroImageUrl?: string | null;
  heroThumbUrl?: string | null;
  storyImageUrl?: string | null;
  storyThumbUrl?: string | null;
  translations: AdminAboutPageTranslationDto[];
  values: AdminAboutValueDto[];
  gallery: AdminAboutImageDto[];
}

export interface AboutImageUploadResponse {
  url: string;
  thumbUrl: string;
  width: number;
  height: number;
  originalName: string;
  size: number;
}

export const getPublicAboutPage = cache(async (
  locale: string = "ar"
): Promise<PublicAboutPageDto | null> => {
  try {
    return await apiFetch<PublicAboutPageDto>("/api/v1/pages/about", {
      params: { lang: locale },
      lang: locale,
      tags: ["about-page"],
      revalidate: 3600,
    });
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) {
      return null;
    }
    throw err;
  }
});

export async function getAdminAboutPage(): Promise<AdminAboutPageDto> {
  return apiFetch<AdminAboutPageDto>("/api/admin/pages/about", {
    cache: "no-store",
  });
}

export async function updateAdminAboutPage(
  payload: UpdateAboutPageRequest
): Promise<AdminAboutPageDto> {
  return apiFetch<AdminAboutPageDto>("/api/admin/pages/about", {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

export async function publishAboutPage(): Promise<AdminAboutPageDto> {
  return apiFetch<AdminAboutPageDto>("/api/admin/pages/about/publish", {
    method: "POST",
  });
}

export async function unpublishAboutPage(): Promise<AdminAboutPageDto> {
  return apiFetch<AdminAboutPageDto>("/api/admin/pages/about/unpublish", {
    method: "POST",
  });
}

export async function getAdminAboutPagePreview(
  locale: string = "ar",
  token?: string
): Promise<PublicAboutPageDto> {
  return apiFetch<PublicAboutPageDto>("/api/admin/pages/about/preview", {
    params: { lang: locale },
    lang: locale,
    token,
    cache: "no-store",
  });
}

export function uploadAboutImageWithProgress(
  file: File,
  slot: "hero" | "story" | "gallery",
  onProgress?: (percent: number) => void
): Promise<AboutImageUploadResponse> {
  return new Promise((resolve, reject) => {
    const formData = new FormData();
    formData.append("file", file);

    const xhr = new XMLHttpRequest();
    xhr.open(
      "POST",
      `${API_BASE_URL}/api/admin/pages/about/images?slot=${encodeURIComponent(slot)}`
    );
    xhr.withCredentials = true;
    xhr.setRequestHeader("X-Requested-With", "XMLHttpRequest");

    const token = getAccessToken();
    if (token) {
      xhr.setRequestHeader("Authorization", `Bearer ${token}`);
    }

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && onProgress) {
        onProgress(Math.round((event.loaded / event.total) * 100));
      }
    };

    xhr.onload = () => {
      let parsed: (AboutImageUploadResponse & { detail?: string; title?: string }) | null = null;
      try {
        parsed = JSON.parse(xhr.responseText);
      } catch {
        parsed = null;
      }

      if (xhr.status >= 200 && xhr.status < 300 && parsed) {
        resolve(parsed as AboutImageUploadResponse);
      } else {
        reject(
          new Error(
            parsed?.detail ||
              parsed?.title ||
              "فشل رفع الصورة. تأكد أن الصيغة JPG/PNG/WebP والحجم أقل من 5 ميجابايت."
          )
        );
      }
    };

    xhr.onerror = () => {
      reject(new Error("تعذر الاتصال بالخادم أثناء رفع الصورة."));
    };

    xhr.send(formData);
  });
}

export async function deleteAboutUploadedImage(
  url: string,
  thumbUrl?: string | null
): Promise<void> {
  await apiFetch("/api/admin/pages/about/images", {
    method: "DELETE",
    params: {
      url,
      thumbUrl: thumbUrl || undefined,
    },
  });
}
