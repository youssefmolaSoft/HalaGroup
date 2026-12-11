import React from "react";
import { notFound, permanentRedirect } from "next/navigation";
import { ApiError } from "@/lib/api/config";
import { getPublicExhibitionBySlug, getPublicExhibitions } from "@/lib/api/exhibitions";
import { PublicExhibitionDetailClient } from "@/components/exhibitions/PublicExhibitionDetailClient";
import { ExhibitionType } from "@/types/adminExhibitions";
import { PublicExhibitionListItem } from "@/types/entities";
import {
  buildEventCanonicalUrl,
  buildEventDescription,
  buildEventJsonLd,
  resolveEventLocale,
  resolveEventWrongLocaleRedirect,
} from "@/lib/seo/eventSeoCore";
import arMessages from "../../../messages/ar.json";
import enMessages from "../../../messages/en.json";
import trMessages from "../../../messages/tr.json";

const MESSAGES_MAP = {
  ar: arMessages,
  en: enMessages,
  tr: trMessages,
};

interface EventDetailPageServerProps {
  slug: string;
  locale: string;
  eventType: ExhibitionType;
}

function pickRelatedEvents(
  candidates: PublicExhibitionListItem[],
  currentId: string,
  currentSectorNames: string[],
  currentCity: string
): PublicExhibitionListItem[] {
  const sectorSet = new Set(currentSectorNames.map((s) => s.toLowerCase()));
  const cityNorm = currentCity.trim().toLowerCase();

  return candidates
    .filter((item) => item.id !== currentId)
    .map((item) => {
      const sharedSectors = (item.sectors ?? []).filter((s) =>
        sectorSet.has((typeof s === "string" ? s : s.name).toLowerCase())
      ).length;
      const sameCity =
        cityNorm && item.venueCity?.trim().toLowerCase() === cityNorm ? 1 : 0;
      return { item, sharedSectors, sameCity };
    })
    .sort((a, b) => {
      if (b.sharedSectors !== a.sharedSectors) return b.sharedSectors - a.sharedSectors;
      if (b.sameCity !== a.sameCity) return b.sameCity - a.sameCity;
      return a.item.startDate.localeCompare(b.item.startDate);
    })
    .slice(0, 6)
    .map((x) => x.item);
}

export async function EventDetailPageServer({
  slug,
  locale,
  eventType,
}: EventDetailPageServerProps) {
  const reqLoc = resolveEventLocale(locale);
  let expo;
  try {
    expo = await getPublicExhibitionBySlug(slug, reqLoc, eventType);
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) {
      notFound();
    }
    throw err;
  }

  if (!expo) {
    notFound();
  }

  // If the requested slug belongs to another locale of this event, permanently redirect to that locale's URL
  const redirectPath = resolveEventWrongLocaleRedirect(reqLoc, slug, expo, eventType);
  if (redirectPath) {
    permanentRedirect(redirectPath);
  }

  const resolvedLoc = resolveEventLocale(expo.resolvedLocale);
  const isConference = eventType === ExhibitionType.Conference;
  const basePath = isConference ? "/conferences" : "/exhibitions";
  const canonicalUrl = buildEventCanonicalUrl(resolvedLoc, `${basePath}/${expo.slug || slug}`);
  const { description } = buildEventDescription(expo);
  const jsonLd = buildEventJsonLd(expo, resolvedLoc, eventType, description, canonicalUrl);

  let relatedEvents: PublicExhibitionListItem[] = [];
  try {
    const listPage = await getPublicExhibitions(
      { type: eventType, pageNumber: 1, pageSize: 24, sortDirection: "asc" },
      reqLoc
    );
    relatedEvents = pickRelatedEvents(
      listPage.items ?? [],
      expo.id,
      (expo.sectors ?? []).map((s) => s.name),
      expo.venue?.city ?? ""
    );
  } catch {
    relatedEvents = [];
  }

  const msgs = MESSAGES_MAP[reqLoc] || arMessages;

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <PublicExhibitionDetailClient
        expo={expo}
        locale={reqLoc}
        eventType={eventType}
        relatedEvents={relatedEvents}
        visitorProgramTitle={msgs.visitorProgram.title}
        visitorProgramSubtitle={
          isConference && msgs.visitorProgram.subtitleConference
            ? msgs.visitorProgram.subtitleConference
            : msgs.visitorProgram.subtitle
        }
      />
    </>
  );
}
