import type { MetadataRoute } from "next";
import { routing } from "@/i18n/routing";
import { getExhibitionSitemapItems } from "@/lib/api/exhibitions";
import { getPublicServicePages } from "@/lib/api/servicePages";
import { getPublicLegalPages } from "@/lib/api/legalPages";
import { getPublicSiteSettings } from "@/lib/api/siteSettings";
import { buildCanonicalUrl } from "@/lib/seo/eventSeo";
import { ExhibitionType } from "@/types/adminExhibitions";

export const revalidate = 600;

// Stable fallback build timestamp (never Date.now() per request) for static routes without DB timestamps
const STATIC_BUILD_DATE = new Date("2026-12-09T00:00:00.000Z");

function toValidDate(raw?: string | null): Date | null {
  if (!raw) return null;
  const d = new Date(raw);
  return Number.isNaN(d.getTime()) ? null : d;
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
  const [settings, sitemapEvents, localeResults] = await Promise.all([
    getPublicSiteSettings("ar"),
    getExhibitionSitemapItems().catch(() => []),
    Promise.all(
      routing.locales.map(async (loc) => {
        const [services, legalPages] = await Promise.all([
          getPublicServicePages(loc),
          getPublicLegalPages(loc),
        ]);
        return { loc, services, legalPages };
      })
    ),
  ]);

  const homeLastMod = toValidDate(settings?.lastModifiedAtUtc) ?? STATIC_BUILD_DATE;
  const maxUpdatedByType = (type: ExhibitionType): Date | undefined => {
    let latest: Date | undefined;
    for (const item of sitemapEvents) {
      if (item.type !== type) continue;
      const d = toValidDate(item.updatedAt);
      if (d && (!latest || d.getTime() > latest.getTime())) {
        latest = d;
      }
    }
    return latest;
  };

  const staticRoutes: Array<{ path: string; lastModified?: Date }> = [
    { path: "/", lastModified: homeLastMod },
    { path: "/exhibitions", lastModified: maxUpdatedByType(ExhibitionType.Exhibition) },
    { path: "/conferences", lastModified: maxUpdatedByType(ExhibitionType.Conference) },
    { path: "/about", lastModified: STATIC_BUILD_DATE },
  ];

  for (const route of staticRoutes) {
    const alternates = {
      languages: buildLanguageAlternates(() => route.path),
    };
    for (const loc of routing.locales) {
      const entry: MetadataRoute.Sitemap[number] = {
        url: buildCanonicalUrl(loc, route.path),
        alternates,
      };
      if (route.lastModified) {
        entry.lastModified = route.lastModified;
      }
      entries.push(entry);
    }
  }

  for (const item of sitemapEvents) {
    if (!item.alternates || item.alternates.length === 0) continue;
    const basePath = item.type === ExhibitionType.Conference ? "/conferences" : "/exhibitions";
    const languages: Record<string, string> = {};
    for (const alt of item.alternates) {
      languages[alt.locale] = buildCanonicalUrl(alt.locale, `${basePath}/${alt.slug}`);
    }
    const arAlt = item.alternates.find((a) => a.locale === routing.defaultLocale);
    const defaultAlt = arAlt ?? item.alternates[0];
    if (defaultAlt) {
      languages["x-default"] = buildCanonicalUrl(defaultAlt.locale, `${basePath}/${defaultAlt.slug}`);
    }

    const lastMod = toValidDate(item.updatedAt);
    for (const alt of item.alternates) {
      const entry: MetadataRoute.Sitemap[number] = {
        url: buildCanonicalUrl(alt.locale, `${basePath}/${alt.slug}`),
        alternates: { languages },
      };
      if (lastMod) {
        entry.lastModified = lastMod;
      }
      entries.push(entry);
    }
  }

  // Index service & legal pages by ID
  const serviceById = new Map<string, { slugs: Map<string, string>; lastMod: Date }>();
  const legalById = new Map<string, { slugs: Map<string, string>; lastMod: Date }>();

  for (const res of localeResults) {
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

  emitLocalizedCollection(serviceById, "/services");
  emitLocalizedCollection(legalById, "/legal");

  return entries;
}
