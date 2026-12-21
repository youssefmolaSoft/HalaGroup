import { PublicExhibitionDetail, PublicExhibitionListItem } from "@/types/entities";
import { ExhibitionType } from "@/types/adminExhibitions";

export type SupportedEventLocale = "ar" | "en" | "tr";

export const SUPPORTED_EVENT_LOCALES: readonly SupportedEventLocale[] = ["ar", "en", "tr"];
export const DEFAULT_EVENT_LOCALE: SupportedEventLocale = "ar";
export const BRAND_NAME_AR = "هلا جروب";
export const BRAND_NAME_EN = "Hala Group";
export const DEFAULT_SHARE_IMAGE_PATH = "/images/logos/light/hala-logo-1024.png";

const OG_LOCALES: Record<SupportedEventLocale, string> = {
  ar: "ar_AR",
  en: "en_US",
  tr: "tr_TR",
};

const BREADCRUMB_LABELS: Record<
  SupportedEventLocale,
  { home: string; exhibitions: string; conferences: string }
> = {
  ar: { home: "الرئيسية", exhibitions: "المعارض", conferences: "المؤتمرات" },
  en: { home: "Home", exhibitions: "Exhibitions", conferences: "Conferences" },
  tr: { home: "Anasayfa", exhibitions: "Fuarlar", conferences: "Konferanslar" },
};

export function resolveEventLocale(locale?: string): SupportedEventLocale {
  const norm = (locale || DEFAULT_EVENT_LOCALE).trim().toLowerCase();
  if (norm === "en" || norm === "tr") return norm;
  return "ar";
}

export function getEventBrandName(locale?: string): string {
  return resolveEventLocale(locale) === "ar" ? BRAND_NAME_AR : BRAND_NAME_EN;
}

export function getEventSiteBaseUrl(): string {
  const raw = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  return raw ? raw.replace(/\/+$/, "") : "https://halagroup.com.tr";
}

export function getPublicMediaBaseUrl(): string {
  const raw =
    process.env.NEXT_PUBLIC_PUBLIC_MEDIA_URL?.trim() ||
    process.env.NEXT_PUBLIC_API_URL?.trim();
  if (raw) return raw.replace(/\/+$/, "");
  return getEventSiteBaseUrl();
}

export function buildEventLocalizedPath(locale: string, path: string): string {
  const loc = resolveEventLocale(locale);
  const cleanPath = path.startsWith("/") ? path : `/${path}`;
  if (loc === DEFAULT_EVENT_LOCALE) {
    return cleanPath === "/" ? "/" : cleanPath;
  }
  return cleanPath === "/" ? `/${loc}` : `/${loc}${cleanPath}`;
}

export function buildEventCanonicalUrl(locale: string, path: string): string {
  return `${getEventSiteBaseUrl()}${buildEventLocalizedPath(locale, path)}`;
}

export function resolveAbsoluteMediaUrl(
  url?: string | null,
  mediaBaseUrl?: string
): string | null {
  if (!url || !url.trim()) return null;
  const trimmed = url.trim();
  if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
    return trimmed;
  }
  if (trimmed.startsWith("data:")) {
    return null;
  }
  const base = (mediaBaseUrl ?? getPublicMediaBaseUrl()).replace(/\/+$/, "");
  const cleanPath = trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
  return `${base}${cleanPath}`;
}

export function truncateAtWordBoundary(
  text: string,
  maxLength: number,
  addEllipsis: boolean
): string {
  const clean = text.trim();
  if (clean.length <= maxLength) return clean;

  const limit = addEllipsis ? Math.max(1, maxLength - 1) : maxLength;
  const slice = clean.slice(0, limit);
  const lastSpace = slice.lastIndexOf(" ");
  const cut = lastSpace > Math.floor(limit * 0.4) ? slice.slice(0, lastSpace) : slice;
  return addEllipsis ? `${cut.trimEnd()}…` : cut.trimEnd();
}

export function stripHtmlToPlainText(html?: string | null): string {
  if (!html) return "";
  const withSpaces = html
    .replace(/<\/(p|div|li|h[1-6]|br|tr)>/gi, " ")
    .replace(/<br\s*\/?>/gi, " ")
    .replace(/<[^>]+>/g, "");

  const decoded = withSpaces
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&#(\d+);/g, (_, dec) => {
      const code = Number(dec);
      return Number.isFinite(code) ? String.fromCodePoint(code) : "";
    })
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => {
      const code = parseInt(hex, 16);
      return Number.isFinite(code) ? String.fromCodePoint(code) : "";
    });

  return decoded.replace(/\s+/g, " ").trim();
}

export function buildEventTitle(
  name: string,
  seoTitle: string | null | undefined,
  locale: string
): { title: string; exceeds60: boolean } {
  const custom = seoTitle?.trim();
  if (custom) {
    return { title: custom, exceeds60: custom.length > 60 };
  }

  const brand = getEventBrandName(locale);
  const suffix = ` | ${brand}`;
  const maxNameLen = Math.max(10, 60 - suffix.length);
  const cleanName = name.trim();
  const finalName =
    cleanName.length <= maxNameLen
      ? cleanName
      : truncateAtWordBoundary(cleanName, maxNameLen, false);
  const title = `${finalName}${suffix}`;
  return { title, exceeds60: title.length > 60 };
}

export function buildEventDescription(
  expo: Pick<
    PublicExhibitionDetail,
    "name" | "seoDescription" | "shortDescription" | "description" | "startDate" | "endDate" | "venue"
  >
): { description: string; isBelow70: boolean } {
  const candidates = [
    expo.seoDescription?.trim(),
    expo.shortDescription?.trim(),
    stripHtmlToPlainText(expo.description),
  ];

  let chosen = candidates.find((c) => Boolean(c && c.length > 0)) || "";

  if (!chosen) {
    const locationParts = [expo.venue?.city, expo.venue?.country]
      .map((s) => s?.trim())
      .filter((s) => Boolean(s && s !== "N/A"));
    const datePart =
      expo.startDate && expo.endDate && expo.startDate !== expo.endDate
        ? `${expo.startDate} – ${expo.endDate}`
        : expo.startDate || "";
    chosen = [expo.name?.trim(), locationParts.join(", "), datePart]
      .filter(Boolean)
      .join(" — ");
  }

  const finalDesc =
    chosen.length <= 160 ? chosen : truncateAtWordBoundary(chosen, 160, true);
  return {
    description: finalDesc,
    isBelow70: finalDesc.length < 70,
  };
}

export function resolveEventWrongLocaleRedirect(
  requestedLocale: string,
  requestedSlug: string,
  expo: Pick<PublicExhibitionDetail, "slug" | "resolvedLocale" | "alternates">,
  eventType: ExhibitionType
): string | null {
  const reqLoc = resolveEventLocale(requestedLocale);
  const resolvedLoc = resolveEventLocale(expo.resolvedLocale);

  // Never redirect when the event fell back to another locale (e.g. Arabic-only event viewed under /en or /tr):
  // those URLs must stay in the user's chosen UI locale and emit `noindex, follow` + canonical to resolvedLocale.
  if (resolvedLoc !== reqLoc) {
    return null;
  }

  const reqSlug = requestedSlug.trim().toLowerCase();
  if (expo.slug && expo.slug.trim().toLowerCase() === reqSlug) {
    return null;
  }

  const basePath = eventType === ExhibitionType.Conference ? "/conferences" : "/exhibitions";
  const matchedAlt = expo.alternates?.find(
    (a) => a.slug.trim().toLowerCase() === reqSlug
  );
  if (matchedAlt && matchedAlt.locale.toLowerCase() !== reqLoc) {
    return buildEventLocalizedPath(matchedAlt.locale, `${basePath}/${matchedAlt.slug}`);
  }

  return null;
}

export function buildEventHreflangMap(
  alternates: Array<{ locale: string; slug: string }> | undefined,
  eventType: ExhibitionType
): {
  languages: Record<string, string>;
  alternateOgLocales: string[];
} {
  const basePath = eventType === ExhibitionType.Conference ? "/conferences" : "/exhibitions";
  const validAlts = (alternates ?? []).filter(
    (a) => a.locale && a.slug && SUPPORTED_EVENT_LOCALES.includes(a.locale as SupportedEventLocale)
  );

  const languages: Record<string, string> = {};
  for (const alt of validAlts) {
    languages[alt.locale] = buildEventCanonicalUrl(alt.locale, `${basePath}/${alt.slug}`);
  }

  const arAlt = validAlts.find((a) => a.locale === "ar");
  const defaultAlt = arAlt ?? validAlts[0];
  if (defaultAlt) {
    languages["x-default"] = buildEventCanonicalUrl(
      defaultAlt.locale,
      `${basePath}/${defaultAlt.slug}`
    );
  }

  return {
    languages,
    alternateOgLocales: validAlts.map((a) => OG_LOCALES[a.locale as SupportedEventLocale]),
  };
}

export function parseGeoCoordinates(
  latStr?: string | null,
  lngStr?: string | null
): { latitude: number; longitude: number } | null {
  if (!latStr || !lngStr) return null;
  const lat = Number(latStr.trim());
  const lng = Number(lngStr.trim());
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  if (lat < -90 || lat > 90 || lng < -180 || lng > 180) return null;
  return { latitude: lat, longitude: lng };
}

function getTimeZoneOffsetString(dateStr: string, timeStr: string, timeZoneId: string): string | null {
  try {
    const [y, m, d] = dateStr.split("-").map(Number);
    const [hh, mm] = timeStr.split(":").map(Number);
    if (!y || !m || !d || Number.isNaN(hh) || Number.isNaN(mm)) return null;

    const utcGuess = new Date(Date.UTC(y, m - 1, d, hh, mm, 0));
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone: timeZoneId,
      timeZoneName: "longOffset",
    }).formatToParts(utcGuess);

    const tzPart = parts.find((p) => p.type === "timeZoneName")?.value;
    if (!tzPart) return null;
    if (tzPart === "GMT" || tzPart === "UTC") return "+00:00";
    const match = tzPart.match(/^GMT([+-]\d{2}:\d{2})$/);
    return match ? match[1] : null;
  } catch {
    return null;
  }
}

export function formatEventJsonLdDates(
  startDate: string,
  endDate: string,
  openingHours?: string | null,
  timeZoneId?: string | null
): { startDate: string; endDate: string } {
  const safeEnd = endDate >= startDate ? endDate : startDate;
  if (!openingHours || !timeZoneId) {
    return { startDate, endDate: safeEnd };
  }

  const timeMatch = openingHours.match(/(\d{1,2}:\d{2})\s*[-–—to]+\s*(\d{1,2}:\d{2})/i);
  if (!timeMatch) {
    return { startDate, endDate: safeEnd };
  }

  const padTime = (t: string) => {
    const [h, m] = t.split(":");
    return `${h.padStart(2, "0")}:${m.padStart(2, "0")}`;
  };
  const startTime = padTime(timeMatch[1]);
  const endTime = padTime(timeMatch[2]);

  const startOffset = getTimeZoneOffsetString(startDate, startTime, timeZoneId);
  const endOffset = getTimeZoneOffsetString(safeEnd, endTime, timeZoneId);
  if (!startOffset || !endOffset) {
    return { startDate, endDate: safeEnd };
  }

  return {
    startDate: `${startDate}T${startTime}:00${startOffset}`,
    endDate: `${safeEnd}T${endTime}:00${endOffset}`,
  };
}

export function buildEventOgImageUrl(
  expo: Pick<PublicExhibitionDetail, "name" | "coverImageUrl">,
  locale: string
): string {
  const coverAbs = resolveAbsoluteMediaUrl(expo.coverImageUrl);
  if (!coverAbs) {
    return `${getEventSiteBaseUrl()}${DEFAULT_SHARE_IMAGE_PATH}`;
  }
  const params = new URLSearchParams({
    cover: coverAbs,
    title: expo.name,
    locale: resolveEventLocale(locale),
  });
  return `${getEventSiteBaseUrl()}/api/og/event?${params.toString()}`;
}

export function buildEventJsonLd(
  expo: PublicExhibitionDetail,
  locale: string,
  eventType: ExhibitionType,
  plainDescription: string,
  canonicalUrl: string
): Record<string, unknown> {
  const loc = resolveEventLocale(locale);
  const isConference = eventType === ExhibitionType.Conference;
  const basePath = isConference ? "/conferences" : "/exhibitions";
  const crumbs = BREADCRUMB_LABELS[loc];

  const coverAbs = resolveAbsoluteMediaUrl(expo.coverImageUrl);
  const galleryAbs = (expo.gallery ?? [])
    .map((g) => resolveAbsoluteMediaUrl(g))
    .filter((u): u is string => Boolean(u));
  const images = Array.from(
    new Set([coverAbs, ...galleryAbs].filter((u): u is string => Boolean(u)))
  );

  const dates = formatEventJsonLdDates(
    expo.startDate,
    expo.endDate,
    expo.openingHours,
    expo.timeZoneId
  );

  const postalAddress: Record<string, unknown> = {
    "@type": "PostalAddress",
  };
  if (expo.venue?.address && expo.venue.address !== "N/A") {
    postalAddress.streetAddress = expo.venue.address;
  }
  if (expo.venue?.city && expo.venue.city !== "N/A") {
    postalAddress.addressLocality = expo.venue.city;
  }
  if (expo.venue?.countryCode && /^[A-Z]{2}$/.test(expo.venue.countryCode)) {
    postalAddress.addressCountry = expo.venue.countryCode;
  }

  const location: Record<string, unknown> = {
    "@type": "Place",
    name: expo.venue?.name || expo.name,
    address: postalAddress,
  };
  if (expo.venue?.websiteUrl) {
    location.url = expo.venue.websiteUrl;
  }
  const geo = parseGeoCoordinates(expo.venue?.latitude, expo.venue?.longitude);
  if (geo) {
    location.geo = {
      "@type": "GeoCoordinates",
      latitude: geo.latitude,
      longitude: geo.longitude,
    };
  }

  const organizer: Record<string, unknown> = {
    "@type": "Organization",
    url: `${getEventSiteBaseUrl()}/`,
  };
  if (expo.organizerName?.trim()) {
    organizer.name = expo.organizerName.trim();
  }

  const eventNode: Record<string, unknown> = {
    "@type": "Event",
    name: expo.name,
    description: plainDescription,
    url: canonicalUrl,
    inLanguage: loc,
    startDate: dates.startDate,
    endDate: dates.endDate,
    eventStatus: "https://schema.org/EventScheduled",
    eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
    location,
    organizer,
  };

  if (images.length > 0) {
    eventNode.image = images;
  }

  if (expo.officialWebsiteUrl?.trim()) {
    try {
      const parsed = new URL(expo.officialWebsiteUrl.trim());
      if (parsed.protocol === "http:" || parsed.protocol === "https:") {
        eventNode.sameAs = [parsed.toString()];
      }
    } catch {
      // Omit invalid URL
    }
  }

  if (expo.sectors && expo.sectors.length > 0) {
    eventNode.about = expo.sectors.slice(0, 5).map((s) => ({
      "@type": "Thing",
      name: s.name,
    }));
  }

  const breadcrumbNode: Record<string, unknown> = {
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: crumbs.home,
        item: buildEventCanonicalUrl(loc, "/"),
      },
      {
        "@type": "ListItem",
        position: 2,
        name: isConference ? crumbs.conferences : crumbs.exhibitions,
        item: buildEventCanonicalUrl(loc, basePath),
      },
      {
        "@type": "ListItem",
        position: 3,
        name: expo.name,
        item: canonicalUrl,
      },
    ],
  };

  return {
    "@context": "https://schema.org",
    "@graph": [eventNode, breadcrumbNode],
  };
}

export function buildEventListingJsonLd(options: {
  locale: string;
  eventType: ExhibitionType;
  title: string;
  description: string;
  canonicalUrl: string;
  items: Pick<PublicExhibitionListItem, "name" | "slug">[];
  totalCount: number;
  pageNumber: number;
  pageSize: number;
}): Record<string, unknown> {
  const loc = resolveEventLocale(options.locale);
  const isConference = options.eventType === ExhibitionType.Conference;
  const basePath = isConference ? "/conferences" : "/exhibitions";
  const crumbs = BREADCRUMB_LABELS[loc];
  const baseUrl = getEventSiteBaseUrl();
  const startPosition = (Math.max(1, options.pageNumber) - 1) * options.pageSize + 1;

  const collectionNode: Record<string, unknown> = {
    "@type": "CollectionPage",
    name: options.title,
    description: options.description,
    url: options.canonicalUrl,
    inLanguage: loc,
    isPartOf: { "@id": `${baseUrl}/#website` },
  };

  if (options.items.length > 0) {
    collectionNode.mainEntity = {
      "@type": "ItemList",
      numberOfItems: options.totalCount,
      itemListElement: options.items.map((item, idx) => ({
        "@type": "ListItem",
        position: startPosition + idx,
        name: item.name,
        url: buildEventCanonicalUrl(loc, `${basePath}/${item.slug}`),
      })),
    };
  }

  const breadcrumbNode: Record<string, unknown> = {
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: crumbs.home,
        item: buildEventCanonicalUrl(loc, "/"),
      },
      {
        "@type": "ListItem",
        position: 2,
        name: isConference ? crumbs.conferences : crumbs.exhibitions,
        item: buildEventCanonicalUrl(loc, basePath),
      },
    ],
  };

  return {
    "@context": "https://schema.org",
    "@graph": [collectionNode, breadcrumbNode],
  };
}
