import { cache } from "react";
import { apiFetch, ApiError, ProblemDetails } from "./config";

export type LegalLocale = "ar" | "en" | "tr";

export type LegalPageKind = 1 | 2 | 3 | 4 | 5;
export const LEGAL_PAGE_KINDS = {
  PrivacyPolicy: 1 as LegalPageKind,
  Kvkk: 2 as LegalPageKind,
  Terms: 3 as LegalPageKind,
  Cookies: 4 as LegalPageKind,
  Custom: 5 as LegalPageKind,
};

export type LegalPageRevisionReason = 1 | 2 | 3;

export interface LegalProblemDetails extends ProblemDetails {
  requiresConfirmation?: boolean;
  warningCode?: string;
}

export interface PublicLegalNavItemDto {
  id: string;
  kind: LegalPageKind;
  slug: string;
  title: string;
  showInFooter: boolean;
  footerOrder: number;
  effectiveDate?: string | null;
  resolvedLocale: string;
}

export interface PublicLegalPageDetailDto {
  id: string;
  kind: LegalPageKind;
  slug: string;
  title: string;
  contentHtml: string;
  seoTitle?: string | null;
  seoDescription?: string | null;
  effectiveDate?: string | null;
  publishedAtUtc?: string | null;
  resolvedLocale: string;
  contentLocale: string;
  isFallback: boolean;
  availableLocales: string[];
}

export interface AdminLegalLocaleCompletenessDto {
  locale: LegalLocale;
  hasTitle: boolean;
  hasContent: boolean;
  containsTodo: boolean;
  plainTextLength: number;
  isReadyForPublish: boolean;
}

export interface AdminLegalPageListItemDto {
  id: string;
  kind: LegalPageKind;
  slug: string;
  title: string;
  isPublished: boolean;
  hasBeenPublished: boolean;
  publishedAtUtc?: string | null;
  effectiveDate?: string | null;
  showInFooter: boolean;
  footerOrder: number;
  lastModifiedBy?: string | null;
  createdAtUtc: string;
  lastModifiedAtUtc?: string | null;
  rowVersion: string;
  completeness: AdminLegalLocaleCompletenessDto[];
}

export interface AdminLegalPageListResponseDto {
  items: AdminLegalPageListItemDto[];
  isWhatsAppRegistrationEnabled: boolean;
  hasPublishedPrivacyOrKvkk: boolean;
}

export interface AdminLegalPageTranslationDto {
  locale: LegalLocale;
  title: string;
  contentHtml?: string | null;
  seoTitle?: string | null;
  seoDescription?: string | null;
}

export interface AdminLegalPageDetailDto {
  id: string;
  kind: LegalPageKind;
  isSystemKind: boolean;
  slug: string;
  isSlugLocked: boolean;
  isPublished: boolean;
  hasBeenPublished: boolean;
  publishedAtUtc?: string | null;
  effectiveDate?: string | null;
  showInFooter: boolean;
  footerOrder: number;
  rowVersion: string;
  createdAtUtc: string;
  createdBy?: string | null;
  lastModifiedAtUtc?: string | null;
  lastModifiedBy?: string | null;
  translations: AdminLegalPageTranslationDto[];
  completeness: AdminLegalLocaleCompletenessDto[];
  publishBlockingReasons: string[];
}

export interface SaveLegalPageRequest {
  kind: LegalPageKind;
  slug: string;
  isPublished: boolean;
  effectiveDate?: string | null;
  showInFooter: boolean;
  footerOrder: number;
  rowVersion?: string | null;
  translations: AdminLegalPageTranslationDto[];
}

export interface AdminLegalPageRevisionDto {
  id: string;
  locale: LegalLocale;
  titleSnapshot: string;
  contentHtml: string;
  changedBy?: string | null;
  changedAtUtc: string;
  contentHash: string;
  reason: LegalPageRevisionReason;
}

export function resolvePrivacyPolicyHref(pages: PublicLegalNavItemDto[]): string | null {
  if (!pages || pages.length === 0) return null;
  const privacy = pages.find((p) => p.kind === LEGAL_PAGE_KINDS.PrivacyPolicy);
  if (privacy) return `/legal/${privacy.slug}`;
  const kvkk = pages.find((p) => p.kind === LEGAL_PAGE_KINDS.Kvkk);
  if (kvkk) return `/legal/${kvkk.slug}`;
  return null;
}

// =====================================
// Public Fetches (ISR Tagged)
// =====================================

export async function getPublicLegalPages(
  locale: string = "ar"
): Promise<PublicLegalNavItemDto[]> {
  try {
    return await apiFetch<PublicLegalNavItemDto[]>("/api/v1/legal-pages", {
      lang: locale,
      params: { lang: locale },
      tags: ["legal-pages"],
      revalidate: 3600,
    });
  } catch {
    return [];
  }
}

export const getPublicLegalPageBySlug = cache(async (
  slug: string,
  locale: string = "ar"
): Promise<PublicLegalPageDetailDto | null> => {
  try {
    return await apiFetch<PublicLegalPageDetailDto>(
      `/api/v1/legal-pages/${encodeURIComponent(slug)}`,
      {
        lang: locale,
        params: { lang: locale },
        tags: ["legal-pages", `legal-page-${slug.toLowerCase()}`],
        revalidate: 3600,
      }
    );
  } catch {
    return null;
  }
});

export async function getPublicLegalPageByKind(
  kind: string | number,
  locale: string = "ar"
): Promise<PublicLegalPageDetailDto | null> {
  try {
    return await apiFetch<PublicLegalPageDetailDto>(
      `/api/v1/legal-pages/by-kind/${encodeURIComponent(String(kind))}`,
      {
        lang: locale,
        params: { lang: locale },
        tags: ["legal-pages"],
        revalidate: 3600,
      }
    );
  } catch {
    return null;
  }
}

// =====================================
// Admin Fetches
// =====================================

export async function getAdminLegalPages(lang?: string): Promise<AdminLegalPageListResponseDto> {
  return apiFetch<AdminLegalPageListResponseDto>("/api/v1/admin/legal-pages", {
    lang: lang || "ar",
    cache: "no-store",
  });
}

export async function getAdminLegalPageById(
  id: string,
  lang?: string
): Promise<AdminLegalPageDetailDto> {
  return apiFetch<AdminLegalPageDetailDto>(`/api/v1/admin/legal-pages/${id}`, {
    lang: lang || "ar",
    cache: "no-store",
  });
}

export async function getAdminLegalPagePreview(
  id: string,
  locale: string = "ar"
): Promise<PublicLegalPageDetailDto> {
  return apiFetch<PublicLegalPageDetailDto>(
    `/api/v1/admin/legal-pages/${id}/preview`,
    {
      lang: locale,
      params: { lang: locale },
      cache: "no-store",
    }
  );
}

export async function getAdminLegalPageRevisions(
  id: string,
  locale?: string
): Promise<AdminLegalPageRevisionDto[]> {
  return apiFetch<AdminLegalPageRevisionDto[]>(
    `/api/v1/admin/legal-pages/${id}/revisions`,
    {
      params: locale ? { locale } : undefined,
      cache: "no-store",
    }
  );
}

export async function createAdminLegalPage(
  payload: SaveLegalPageRequest,
  lang: string = "ar"
): Promise<AdminLegalPageDetailDto> {
  return apiFetch<AdminLegalPageDetailDto>("/api/v1/admin/legal-pages", {
    method: "POST",
    lang,
    body: JSON.stringify(payload),
  });
}

export async function updateAdminLegalPage(
  id: string,
  payload: SaveLegalPageRequest,
  rowVersion?: string | null,
  lang: string = "ar"
): Promise<AdminLegalPageDetailDto> {
  const headers: Record<string, string> = {};
  if (rowVersion) headers["If-Match"] = `"${rowVersion}"`;
  return apiFetch<AdminLegalPageDetailDto>(`/api/v1/admin/legal-pages/${id}`, {
    method: "PUT",
    lang,
    headers,
    body: JSON.stringify(payload),
  });
}

export async function publishAdminLegalPage(
  id: string,
  payload: { effectiveDate?: string | null; rowVersion?: string | null } = {},
  lang: string = "ar"
): Promise<AdminLegalPageDetailDto> {
  const headers: Record<string, string> = {};
  if (payload.rowVersion) headers["If-Match"] = `"${payload.rowVersion}"`;
  return apiFetch<AdminLegalPageDetailDto>(`/api/v1/admin/legal-pages/${id}/publish`, {
    method: "POST",
    lang,
    headers,
    body: JSON.stringify(payload),
  });
}

export async function unpublishAdminLegalPage(
  id: string,
  payload: { confirm?: boolean; rowVersion?: string | null } = {},
  lang: string = "ar"
): Promise<AdminLegalPageDetailDto> {
  const headers: Record<string, string> = {};
  if (payload.rowVersion) headers["If-Match"] = `"${payload.rowVersion}"`;
  return apiFetch<AdminLegalPageDetailDto>(`/api/v1/admin/legal-pages/${id}/unpublish`, {
    method: "POST",
    lang,
    headers,
    body: JSON.stringify(payload),
  });
}

export async function deleteAdminLegalPage(id: string, lang: string = "ar"): Promise<void> {
  await apiFetch<void>(`/api/v1/admin/legal-pages/${id}`, {
    method: "DELETE",
    lang,
  });
}

export function isConfirmationRequiredError(err: unknown): err is ApiError {
  if (!(err instanceof ApiError) || err.status !== 409) return false;
  const details = err.problemDetails as LegalProblemDetails | undefined;
  return Boolean(details?.requiresConfirmation);
}

export function isConcurrencyConflictError(err: unknown): err is ApiError {
  if (!(err instanceof ApiError)) return false;
  if (err.status === 412) return true;
  if (err.status !== 409) return false;
  const details = err.problemDetails as LegalProblemDetails | undefined;
  return !details?.requiresConfirmation;
}
