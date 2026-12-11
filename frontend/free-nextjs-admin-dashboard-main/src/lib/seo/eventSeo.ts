import type { Metadata } from "next";
import arMessages from "../../../messages/ar.json";
import enMessages from "../../../messages/en.json";
import trMessages from "../../../messages/tr.json";
import { ApiError } from "@/lib/api/config";
import { getPublicExhibitionBySlug } from "@/lib/api/exhibitions";
import { ExhibitionType } from "@/types/adminExhibitions";
import { routing } from "@/i18n/routing";
import {
  buildEventCanonicalUrl,
  buildEventDescription,
  buildEventHreflangMap,
  buildEventOgImageUrl,
  buildEventTitle,
  getEventBrandName,
  resolveEventLocale,
} from "./eventSeoCore";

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
  eventType: ExhibitionType
): Metadata {
  const loc = resolveSupportedLocale(locale);
  const messages = MESSAGES_MAP[loc];
  const isConference = eventType === ExhibitionType.Conference;
  const path = isConference ? "/conferences" : "/exhibitions";
  const seo = isConference ? messages.publicEvents.conferences : messages.publicEvents.exhibitions;

  return {
    title: seo.metaTitle,
    description: seo.metaDesc,
    alternates: buildAlternatesMetadata(loc, path),
    openGraph: {
      title: seo.metaTitle,
      description: seo.metaDesc,
      url: buildCanonicalUrl(loc, path),
      type: "website",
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
