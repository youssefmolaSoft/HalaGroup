import type { MetadataRoute } from "next";
import { routing } from "@/i18n/routing";
import { getPublicExhibitions } from "@/lib/api/exhibitions";
import { getPublicServicePages } from "@/lib/api/servicePages";
import { getPublicLegalPages } from "@/lib/api/legalPages";
import { getPublicSiteSettings } from "@/lib/api/siteSettings";
import { buildCanonicalUrl } from "@/lib/seo/eventSeo";
import { ExhibitionType } from "@/types/adminExhibitions";
import { PublicExhibitionListItem } from "@/types/entities";

export const revalidate = 300;

// Stable fallback build timestamp (never Date.now() per request) for static routes without DB timestamps
const STATIC_BUILD_DATE = new Date("2026-12-09T00:00:00.000Z");

function toValidDate(raw?: string | null): Date | null {
  if (!raw) return null;
  const d = new Date(raw);
  return Number.isNaN(d.getTime()) ? null : d;
}

async function fetchAllPublishedEvents(
  type: ExhibitionType,
  locale: string
): Promise<PublicExhibitionListItem[]> {
  const items: PublicExhibitionListItem[] = [];
  let pageNumber = 1;
  const maxPages = 20;

  while (pageNumber <= maxPages) {
    try {
      const page = await getPublicExhibitions(
        { type, pageNumber, pageSize: 100 },
        locale
      );
      items.push(...page.items);
      if (!page.hasNextPage) break;
      pageNumber += 1;
    } catch {
      break;
    }
  }

  return items;
}

function buildLanguageAlternates(
  pathForLocale: (loc: string) => string
): Record<string, string> {
  const languages: Record<string, string> = {};
  for (const loc of routing.locales) {
    languages[loc] = buildCanonicalUrl(loc, pathForLocale(loc));
  }
  languages["x-default"] = buildCanonicalUrl(
    routing.defaultLocale,
    pathForLocale(routing.defaultLocale)
  );
  return languages;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const entries: MetadataRoute.Sitemap = [];
  const settings = await getPublicSiteSettings("ar");
  const homeLastMod = toValidDate(settings?.lastModifiedAtUtc) ?? STATIC_BUILD_DATE;

  const staticRoutes = [
    { path: "/", lastModified: homeLastMod },
    { path: "/exhibitions", lastModified: STATIC_BUILD_DATE },
    { path: "/conferences", lastModified: STATIC_BUILD_DATE },
    { path: "/about", lastModified: STATIC_BUILD_DATE },
  ];

  for (const route of staticRoutes) {
    const alternates = {
      languages: buildLanguageAlternates(() => route.path),
    };
    for (const loc of routing.locales) {
      entries.push({
        url: buildCanonicalUrl(loc, route.path),
        lastModified: route.lastModified,
        alternates,
      });
    }
  }

  const localeResults = await Promise.all(
    routing.locales.map(async (loc) => {
      const [exhibitions, conferences, services, legalPages] = await Promise.all([
        fetchAllPublishedEvents(ExhibitionType.Exhibition, loc),
        fetchAllPublishedEvents(ExhibitionType.Conference, loc),
        getPublicServicePages(loc),
        getPublicLegalPages(loc),
      ]);
      return { loc, exhibitions, conferences, services, legalPages };
    })
  );

  // Index by entity ID so localized hreflang alternates link each item's localized slug across ar/en/tr
  const expoById = new Map<string, { slugs: Map<string, string>; lastMod: Date }>();
  const confById = new Map<string, { slugs: Map<string, string>; lastMod: Date }>();
  const serviceById = new Map<string, { slugs: Map<string, string>; lastMod: Date }>();
  const legalById = new Map<string, { slugs: Map<string, string>; lastMod: Date }>();

  for (const res of localeResults) {
    for (const item of res.exhibitions) {
      if (!expoById.has(item.id)) {
        expoById.set(item.id, { slugs: new Map(), lastMod: toValidDate(item.startDate) ?? STATIC_BUILD_DATE });
      }
      expoById.get(item.id)!.slugs.set(res.loc, item.slug);
    }
    for (const item of res.conferences) {
      if (!confById.has(item.id)) {
        confById.set(item.id, { slugs: new Map(), lastMod: toValidDate(item.startDate) ?? STATIC_BUILD_DATE });
      }
      confById.get(item.id)!.slugs.set(res.loc, item.slug);
    }
    for (const svc of res.services) {
      if (!serviceById.has(svc.id)) {
        serviceById.set(svc.id, { slugs: new Map(), lastMod: STATIC_BUILD_DATE });
      }
      serviceById.get(svc.id)!.slugs.set(res.loc, svc.slug);
    }
    for (const lp of res.legalPages) {
      if (lp.resolvedLocale?.toLowerCase() === res.loc.toLowerCase()) {
        if (!legalById.has(lp.id)) {
          legalById.set(lp.id, {
            slugs: new Map(),
            lastMod: toValidDate(lp.effectiveDate) ?? STATIC_BUILD_DATE,
          });
        }
        legalById.get(lp.id)!.slugs.set(res.loc, lp.slug);
      }
    }
  }

  const emitLocalizedCollection = (
    byId: Map<string, { slugs: Map<string, string>; lastMod: Date }>,
    basePath: string
  ) => {
    for (const entry of byId.values()) {
      const languages: Record<string, string> = {};
      for (const [loc, slug] of entry.slugs.entries()) {
        languages[loc] = buildCanonicalUrl(loc, `${basePath}/${slug}`);
      }
      for (const [loc, slug] of entry.slugs.entries()) {
        entries.push({
          url: buildCanonicalUrl(loc, `${basePath}/${slug}`),
          lastModified: entry.lastMod,
          alternates: { languages },
        });
      }
    }
  };

  emitLocalizedCollection(expoById, "/exhibitions");
  emitLocalizedCollection(confById, "/conferences");
  emitLocalizedCollection(serviceById, "/services");
  emitLocalizedCollection(legalById, "/legal");

  return entries;
}
