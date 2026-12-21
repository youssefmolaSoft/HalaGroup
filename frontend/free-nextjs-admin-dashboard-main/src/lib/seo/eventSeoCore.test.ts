import test from "node:test";
import assert from "node:assert/strict";
import {
  buildEventDescription,
  buildEventHreflangMap,
  buildEventJsonLd,
  buildEventListingJsonLd,
  buildEventTitle,
  formatEventJsonLdDates,
  parseGeoCoordinates,
  resolveAbsoluteMediaUrl,
  resolveEventWrongLocaleRedirect,
  stripHtmlToPlainText,
} from "./eventSeoCore";
import { ExhibitionType } from "@/types/adminExhibitions";
import { PublicExhibitionDetail } from "@/types/entities";

test("stripHtmlToPlainText removes HTML tags, decodes entities, and collapses whitespace", () => {
  const html = "<p>Hello &amp; Welcome&nbsp;to <strong>Istanbul</strong>!</p><p>Second &quot;line&quot;.</p>";
  assert.equal(stripHtmlToPlainText(html), 'Hello & Welcome to Istanbul! Second "line".');
});

test("buildEventTitle passes through seoTitle verbatim and truncates generated name without truncating brand", () => {
  assert.deepEqual(
    buildEventTitle("Ignored", "Custom SEO Title That Exceeds Sixty Characters In Length For Warning", "en"),
    { title: "Custom SEO Title That Exceeds Sixty Characters In Length For Warning", exceeds60: true }
  );

  const generatedAr = buildEventTitle(
    "معرض إسطنبول الدولي للتكنولوجيا والابتكار الصناعي والذكاء الاصطناعي 2027",
    null,
    "ar"
  );
  assert.ok(generatedAr.title.endsWith(" | هلا جروب"));
  assert.ok(generatedAr.title.length <= 60);
  assert.equal(generatedAr.exceeds60, false);
});

test("buildEventDescription follows fallback priority and truncates at word boundary", () => {
  const fromHtml = buildEventDescription({
    name: "Tech Expo",
    seoDescription: "",
    shortDescription: "",
    description: "<p>معرض دولي متخصص في الحلول الرقمية الحديثة والتقنيات الصناعية المتقدمة في تركيا.</p>",
    startDate: "2027-05-10",
    endDate: "2027-05-14",
    venue: { id: "1", name: "Expo", address: "Addr", city: "Istanbul", country: "Turkey" },
  });
  assert.equal(
    fromHtml.description,
    "معرض دولي متخصص في الحلول الرقمية الحديثة والتقنيات الصناعية المتقدمة في تركيا."
  );

  const shortSeo = buildEventDescription({
    name: "Tech Expo",
    seoDescription: "ملتقى تقني دولي في إسطنبول لعام 2027.",
    shortDescription: "Longer short description",
    description: "",
    startDate: "2027-05-10",
    endDate: "2027-05-14",
    venue: { id: "1", name: "Expo", address: "Addr", city: "Istanbul", country: "Turkey" },
  });
  assert.equal(shortSeo.description, "ملتقى تقني دولي في إسطنبول لعام 2027.");
  assert.equal(shortSeo.isBelow70, true);
});

test("buildEventHreflangMap and resolveEventWrongLocaleRedirect handle per-locale slugs", () => {
  const alternates = [
    { locale: "ar", slug: "expo-ar" },
    { locale: "en", slug: "expo-en" },
  ];
  const { languages } = buildEventHreflangMap(alternates, ExhibitionType.Exhibition);
  assert.equal(languages.ar, "https://halagroup.com.tr/exhibitions/expo-ar");
  assert.equal(languages.en, "https://halagroup.com.tr/en/exhibitions/expo-en");
  assert.equal(languages["x-default"], "https://halagroup.com.tr/exhibitions/expo-ar");
  assert.equal(languages.tr, undefined);

  const redirect = resolveEventWrongLocaleRedirect(
    "en",
    "expo-ar",
    { slug: "expo-en", resolvedLocale: "en", alternates },
    ExhibitionType.Exhibition
  );
  assert.equal(redirect, "/exhibitions/expo-ar");

  // Fallback-only event (Arabic-only viewed under /en) must NOT redirect away from /en
  const noRedirectOnFallback = resolveEventWrongLocaleRedirect(
    "en",
    "expo-ar",
    { slug: "expo-ar", resolvedLocale: "ar", alternates: [{ locale: "ar", slug: "expo-ar" }] },
    ExhibitionType.Exhibition
  );
  assert.equal(noRedirectOnFallback, null);
});

test("formatEventJsonLdDates uses date-only by default and DST-aware offset when openingHours has times", () => {
  assert.deepEqual(
    formatEventJsonLdDates("2027-05-10", "2027-05-14", null, "Europe/Istanbul"),
    { startDate: "2027-05-10", endDate: "2027-05-14" }
  );

  const withHours = formatEventJsonLdDates("2027-05-10", "2027-05-14", "09:00 - 18:00", "Europe/Istanbul");
  assert.equal(withHours.startDate, "2027-05-10T09:00:00+03:00");
  assert.equal(withHours.endDate, "2027-05-14T18:00:00+03:00");
});

test("parseGeoCoordinates validates numeric ranges and rejects invalid inputs", () => {
  assert.deepEqual(parseGeoCoordinates("40.9882", "28.8211"), { latitude: 40.9882, longitude: 28.8211 });
  assert.equal(parseGeoCoordinates("95.0", "28.0"), null);
  assert.equal(parseGeoCoordinates("abc", "28.0"), null);
});

test("resolveAbsoluteMediaUrl absolutizes relative upload paths", () => {
  assert.equal(
    resolveAbsoluteMediaUrl("/uploads/exhibitions/covers/abc.png", "https://api.halagroup.com.tr"),
    "https://api.halagroup.com.tr/uploads/exhibitions/covers/abc.png"
  );
  assert.equal(
    resolveAbsoluteMediaUrl("https://cdn.example.com/a.jpg", "https://api.halagroup.com.tr"),
    "https://cdn.example.com/a.jpg"
  );
});

test("buildEventJsonLd omits offers/aggregateRating and maps past temporalStatus to EventScheduled", () => {
  const expo: PublicExhibitionDetail = {
    id: "e1",
    type: ExhibitionType.Exhibition,
    name: "Past Expo",
    slug: "past-expo-ar",
    resolvedLocale: "ar",
    startDate: "2025-01-10",
    endDate: "2025-01-12",
    timeZoneId: "Europe/Istanbul",
    temporalStatus: 2, // Past
    editionYear: 2025,
    coverImageUrl: "/uploads/cover.png",
    gallery: [],
    organizerName: "Hala Group Expo",
    venue: {
      id: "v1",
      name: "Istanbul Expo Center",
      address: "Yesilkoy",
      city: "Istanbul",
      country: "Turkey",
      countryCode: "TR",
      latitude: "40.9882",
      longitude: "28.8211",
    },
    sectors: [{ id: "s1", name: "Tech", slug: "tech" }],
    availableLocales: ["ar"],
  };

  const jsonLd = buildEventJsonLd(
    expo,
    "ar",
    ExhibitionType.Exhibition,
    "وصف المعرض",
    "https://halagroup.com.tr/exhibitions/past-expo-ar"
  );
  const graph = jsonLd["@graph"] as Array<Record<string, unknown>>;
  const event = graph[0];
  assert.equal(event["@type"], "Event");
  assert.equal(event.eventStatus, "https://schema.org/EventScheduled");
  assert.equal(event.offers, undefined);
  assert.equal(event.aggregateRating, undefined);
});

test("buildEventListingJsonLd emits CollectionPage, ItemList, and BreadcrumbList", () => {
  const jsonLd = buildEventListingJsonLd({
    locale: "ar",
    eventType: ExhibitionType.Exhibition,
    title: "المعارض التجارية الدولية | هلا جروب",
    description: "وصف القائمة",
    canonicalUrl: "https://halagroup.com.tr/exhibitions?page=2",
    items: [
      { name: "معرض أ", slug: "expo-a" },
      { name: "معرض ب", slug: "expo-b" },
    ],
    totalCount: 15,
    pageNumber: 2,
    pageSize: 9,
  });

  const graph = jsonLd["@graph"] as Array<Record<string, unknown>>;
  const collection = graph[0];
  const breadcrumb = graph[1];
  assert.equal(collection["@type"], "CollectionPage");
  assert.equal(collection.url, "https://halagroup.com.tr/exhibitions?page=2");
  const mainEntity = collection.mainEntity as Record<string, unknown>;
  assert.equal(mainEntity["@type"], "ItemList");
  assert.equal(mainEntity.numberOfItems, 15);
  const elements = mainEntity.itemListElement as Array<Record<string, unknown>>;
  assert.equal(elements.length, 2);
  assert.equal(elements[0].position, 10);
  assert.equal(elements[0].url, "https://halagroup.com.tr/exhibitions/expo-a");
  assert.equal(breadcrumb["@type"], "BreadcrumbList");
  const crumbs = breadcrumb.itemListElement as Array<Record<string, unknown>>;
  assert.equal(crumbs.length, 2);
  assert.equal(crumbs[0].item, "https://halagroup.com.tr/");
  assert.equal(crumbs[1].item, "https://halagroup.com.tr/exhibitions");
});
