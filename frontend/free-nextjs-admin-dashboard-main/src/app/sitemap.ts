import type { MetadataRoute } from "next";
import { routing } from "@/i18n/routing";
import { getPublicExhibitions } from "@/lib/api/exhibitions";
import { getPublicServicePages } from "@/lib/api/servicePages";
import { buildCanonicalUrl } from "@/lib/seo/eventSeo";
import { ExhibitionType } from "@/types/adminExhibitions";
import { PublicExhibitionListItem } from "@/types/entities";

export const revalidate = 300;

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
  const staticRoutes = [
    { path: "/", priority: 1.0, changeFrequency: "daily" as const },
    { path: "/exhibitions", priority: 0.9, changeFrequency: "daily" as const },
    { path: "/conferences", priority: 0.9, changeFrequency: "daily" as const },
    { path: "/about", priority: 0.7, changeFrequency: "monthly" as const },
  ];

  for (const route of staticRoutes) {
    const alternates = {
      languages: buildLanguageAlternates(() => route.path),
    };
    for (const loc of routing.locales) {
      entries.push({
        url: buildCanonicalUrl(loc, route.path),
        changeFrequency: route.changeFrequency,
        priority: route.priority,
        alternates,
      });
    }
  }

  const localeResults = await Promise.all(
    routing.locales.map(async (loc) => {
      const [exhibitions, conferences, services] = await Promise.all([
        fetchAllPublishedEvents(ExhibitionType.Exhibition, loc),
        fetchAllPublishedEvents(ExhibitionType.Conference, loc),
        getPublicServicePages(loc),
      ]);
      return { loc, exhibitions, conferences, services };
    })
  );

  // Index by entity ID so localized hreflang alternates link each item's localized slug across ar/en/tr
  const expoSlugByIdLocale = new Map<string, Map<string, string>>();
  const confSlugByIdLocale = new Map<string, Map<string, string>>();
  const serviceSlugByIdLocale = new Map<string, Map<string, string>>();

  for (const res of localeResults) {
    for (const item of res.exhibitions) {
      if (!expoSlugByIdLocale.has(item.id)) expoSlugByIdLocale.set(item.id, new Map());
      expoSlugByIdLocale.get(item.id)!.set(res.loc, item.slug);
    }
    for (const item of res.conferences) {
      if (!confSlugByIdLocale.has(item.id)) confSlugByIdLocale.set(item.id, new Map());
      confSlugByIdLocale.get(item.id)!.set(res.loc, item.slug);
    }
    for (const svc of res.services) {
      if (!serviceSlugByIdLocale.has(svc.id)) serviceSlugByIdLocale.set(svc.id, new Map());
      serviceSlugByIdLocale.get(svc.id)!.set(res.loc, svc.slug);
    }
  }

  const emitLocalizedCollection = (
    byId: Map<string, Map<string, string>>,
    basePath: string,
    priority: number
  ) => {
    for (const slugMap of byId.values()) {
      const languages: Record<string, string> = {};
      for (const [loc, slug] of slugMap.entries()) {
        languages[loc] = buildCanonicalUrl(loc, `${basePath}/${slug}`);
      }
      for (const [loc, slug] of slugMap.entries()) {
        entries.push({
          url: buildCanonicalUrl(loc, `${basePath}/${slug}`),
          changeFrequency: "weekly",
          priority,
          alternates: { languages },
        });
      }
    }
  };

  emitLocalizedCollection(expoSlugByIdLocale, "/exhibitions", 0.8);
  emitLocalizedCollection(confSlugByIdLocale, "/conferences", 0.8);
  emitLocalizedCollection(serviceSlugByIdLocale, "/services", 0.7);

  return entries;
}
