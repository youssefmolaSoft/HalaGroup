import type { Metadata } from "next";
import arMessages from "../../../messages/ar.json";
import enMessages from "../../../messages/en.json";
import trMessages from "../../../messages/tr.json";
import { ApiError } from "@/lib/api/config";
import { getPublicExhibitionBySlug } from "@/lib/api/exhibitions";
import { ExhibitionType } from "@/types/adminExhibitions";
import { routing } from "@/i18n/routing";
import {
  DEFAULT_SHARE_IMAGE_PATH,
  buildEventCanonicalUrl,
  buildEventDescription,
  buildEventHreflangMap,
  buildEventOgImageUrl,
  buildEventTitle,
  getEventBrandName,
  resolveEventLocale,
} from "./eventSeoCore";

export interface EventListingSeoSearchParams {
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

const LISTING_PAGE_SUFFIX: Record<LocaleKey, (page: number) => string> = {
  ar: (page) => ` — صفحة ${page}`,
  en: (page) => ` — Page ${page}`,
  tr: (page) => ` — Sayfa ${page}`,
};

export function parseEventListingSeoState(sp?: EventListingSeoSearchParams): {
  pageNumber: number;
  hasFilters: boolean;
} {
  const rawPage = sp?.page ? Number(sp.page) : 1;
  const pageNumber = Number.isFinite(rawPage) && rawPage > 1 ? Math.floor(rawPage) : 1;
  const hasFilters = Boolean(
    sp?.search?.trim() ||
      sp?.q?.trim() ||
      sp?.sector?.trim() ||
      sp?.sectorSlug?.trim() ||
      sp?.country?.trim() ||
      sp?.city?.trim() ||
      sp?.year?.trim() ||
      (sp?.temporalStatus !== undefined && sp.temporalStatus !== "") ||
      sp?.isFeatured === "true" ||
      sp?.sort === "desc"
  );
  return { pageNumber, hasFilters };
}

export function getListingCanonicalUrl(
  locale: string,
  eventType: ExhibitionType,
  sp?: EventListingSeoSearchParams
): { canonicalUrl: string; pageNumber: number; hasFilters: boolean } {
  const loc = resolveSupportedLocale(locale);
  const path = eventType === ExhibitionType.Conference ? "/conferences" : "/exhibitions";
  const { pageNumber, hasFilters } = parseEventListingSeoState(sp);
  const baseCanonical = buildCanonicalUrl(loc, path);
  const canonicalUrl =
    !hasFilters && pageNumber > 1 ? `${baseCanonical}?page=${pageNumber}` : baseCanonical;
  return { canonicalUrl, pageNumber, hasFilters };
}

type LocaleKey = "ar" | "en" | "tr";

const MESSAGES_MAP = {
  ar: arMessages,
  en: enMessages,
  tr: trMessages,
};

export function resolveSupportedLocale(locale?: string): LocaleKey {
  const norm = (locale || "ar").toLowerCase();
  if (norm === "en" || norm === "tr") return norm;
  return "ar";
}

export function getSiteBaseUrl(): string {
  const raw = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  return raw ? raw.replace(/\/+$/, "") : "https://halagroup.com.tr";
}

export function buildLocalizedPath(locale: string, path: string): string {
  const cleanPath = path.startsWith("/") ? path : `/${path}`;
  if (locale === routing.defaultLocale) {
    return cleanPath === "/" ? "/" : cleanPath;
  }
  return cleanPath === "/" ? `/${locale}` : `/${locale}${cleanPath}`;
}

export function buildCanonicalUrl(locale: string, path: string): string {
  return `${getSiteBaseUrl()}${buildLocalizedPath(locale, path)}`;
}

export function buildAlternatesMetadata(
  locale: string,
  path: string,
  availableLocales?: string[]
): NonNullable<Metadata["alternates"]> {
  const activeLocales =
    availableLocales && availableLocales.length > 0
      ? routing.locales.filter((loc) => availableLocales.includes(loc))
      : [...routing.locales];

  const languages: Record<string, string> = {};
  for (const loc of activeLocales) {
    languages[loc] = buildCanonicalUrl(loc, path);
  }
  languages["x-default"] = buildCanonicalUrl(routing.defaultLocale, path);

  return {
    canonical: buildCanonicalUrl(locale, path),
    languages,
  };
}

export function generateEventListingMetadata(
  locale: string,
  eventType: ExhibitionType,
  searchParams?: EventListingSeoSearchParams
): Metadata {
  const loc = resolveSupportedLocale(locale);
  const messages = MESSAGES_MAP[loc];
  const isConference = eventType === ExhibitionType.Conference;
  const path = isConference ? "/conferences" : "/exhibitions";
  const seo = isConference ? messages.publicEvents.conferences : messages.publicEvents.exhibitions;
  const { canonicalUrl, pageNumber, hasFilters } = getListingCanonicalUrl(
    loc,
    eventType,
    searchParams
  );
  const brandName = getEventBrandName(loc);
  const shareImageUrl = `${getSiteBaseUrl()}${DEFAULT_SHARE_IMAGE_PATH}`;

  const baseTitle = seo.metaTitle;
  const title =
    !hasFilters && pageNumber > 1
      ? `${baseTitle}${LISTING_PAGE_SUFFIX[loc](pageNumber)}`
      : baseTitle;
  const description = seo.metaDesc;

  const pageQuery = !hasFilters && pageNumber > 1 ? `?page=${pageNumber}` : "";
  const languages: Record<string, string> = {};
  for (const l of routing.locales) {
    languages[l] = `${buildCanonicalUrl(l, path)}${pageQuery}`;
  }
  languages["x-default"] = `${buildCanonicalUrl(routing.defaultLocale, path)}${pageQuery}`;

  const alternateOgLocales = routing.locales
    .filter((l) => l !== loc)
    .map((l) => OG_LOCALE_BY_LANG[l as LocaleKey]);

  return {
    title,
    description,
    robots: hasFilters ? { index: false, follow: true } : undefined,
    alternates: hasFilters
      ? { canonical: canonicalUrl }
      : {
          canonical: canonicalUrl,
          languages,
        },
    openGraph: {
      title,
      description,
      url: canonicalUrl,
      siteName: brandName,
      locale: OG_LOCALE_BY_LANG[loc],
      alternateLocale: hasFilters ? undefined : alternateOgLocales,
      type: "website",
      images: [
        {
          url: shareImageUrl,
          width: 1024,
          height: 1024,
          alt: brandName,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [shareImageUrl],
    },
  };
}

const OG_LOCALE_BY_LANG: Record<LocaleKey, string> = {
  ar: "ar_AR",
  en: "en_US",
  tr: "tr_TR",
};

export async function generateEventDetailMetadata(
  slug: string,
  locale: string,
  eventType: ExhibitionType
): Promise<Metadata> {
  const loc = resolveSupportedLocale(locale);
  const isConference = eventType === ExhibitionType.Conference;
  const basePath = isConference ? "/conferences" : "/exhibitions";

  try {
    const expo = await getPublicExhibitionBySlug(slug, loc, eventType);
    const resolvedLoc = resolveEventLocale(expo.resolvedLocale);
    const isFallback = resolvedLoc !== loc;

    const { title } = buildEventTitle(expo.name, expo.seoTitle, resolvedLoc);
    const { description } = buildEventDescription(expo);
    const canonicalSlug = expo.slug || slug;
    const canonicalUrl = buildEventCanonicalUrl(resolvedLoc, `${basePath}/${canonicalSlug}`);
    const ogImageUrl = buildEventOgImageUrl(expo, resolvedLoc);
    const brandName = getEventBrandName(resolvedLoc);

    const { languages, alternateOgLocales } = buildEventHreflangMap(expo.alternates, eventType);

    const imageAlt =
      expo.venue?.name && expo.venue?.city && expo.venue.name !== "N/A"
        ? `${expo.name} — ${expo.venue.name}, ${expo.venue.city}`
        : expo.name;

    return {
      title,
      description,
      robots: isFallback ? { index: false, follow: true } : undefined,
      alternates: isFallback
        ? { canonical: canonicalUrl }
        : {
            canonical: canonicalUrl,
            languages,
          },
      openGraph: {
        title,
        description,
        url: canonicalUrl,
        siteName: brandName,
        locale: OG_LOCALE_BY_LANG[resolvedLoc],
        alternateLocale: isFallback
          ? undefined
          : alternateOgLocales.filter((l) => l !== OG_LOCALE_BY_LANG[resolvedLoc]),
        type: "website",
        images: [
          {
            url: ogImageUrl,
            width: 1200,
            height: 630,
            alt: imageAlt,
          },
        ],
      },
      twitter: {
        card: "summary_large_image",
        title,
        description,
        images: [ogImageUrl],
      },
    };
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) {
      return {
        title: isConference ? "Conference Not Found" : "Exhibition Not Found",
        robots: { index: false, follow: false },
      };
    }
    throw err;
  }
}
