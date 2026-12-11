import type { Metadata } from "next";
import arMessages from "../../../messages/ar.json";
import enMessages from "../../../messages/en.json";
import trMessages from "../../../messages/tr.json";
import { getPublicExhibitionBySlug } from "@/lib/api/exhibitions";
import { ExhibitionType } from "@/types/adminExhibitions";
import { routing } from "@/i18n/routing";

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
    const messages = MESSAGES_MAP[loc];
    const word = isConference
      ? messages.publicEvents.conferences.detailsWord
      : messages.publicEvents.exhibitions.detailsWord;

    const title = expo.seoTitle || `${expo.name} | ${word} — Hala Group Expo`;
    const description = expo.seoDescription || expo.shortDescription || undefined;

    return {
      title,
      description,
      alternates: buildAlternatesMetadata(
        loc,
        `${basePath}/${slug}`,
        expo.availableLocales
      ),
      openGraph: {
        title,
        description,
        url: buildCanonicalUrl(loc, `${basePath}/${slug}`),
        type: "article",
      },
    };
  } catch {
    return {
      title: isConference ? "Conference | Hala Group Expo" : "Exhibition | Hala Group Expo",
    };
  }
}
