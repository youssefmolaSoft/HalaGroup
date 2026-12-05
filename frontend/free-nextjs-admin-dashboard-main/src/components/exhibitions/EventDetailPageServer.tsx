import React from "react";
import { notFound } from "next/navigation";
import { getPublicExhibitionBySlug } from "@/lib/api/exhibitions";
import { PublicExhibitionDetailClient } from "@/components/exhibitions/PublicExhibitionDetailClient";
import { ExhibitionType } from "@/types/adminExhibitions";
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

export async function EventDetailPageServer({
  slug,
  locale,
  eventType,
}: EventDetailPageServerProps) {
  let expo;
  try {
    expo = await getPublicExhibitionBySlug(slug, locale, eventType);
  } catch {
    notFound();
  }

  if (!expo) {
    notFound();
  }

  const msgs = MESSAGES_MAP[(locale as keyof typeof MESSAGES_MAP) || "ar"] || arMessages;
  const isConference = eventType === ExhibitionType.Conference;

  return (
    <PublicExhibitionDetailClient
      expo={expo}
      locale={locale}
      eventType={eventType}
      visitorProgramTitle={msgs.visitorProgram.title}
      visitorProgramSubtitle={
        isConference && msgs.visitorProgram.subtitleConference
          ? msgs.visitorProgram.subtitleConference
          : msgs.visitorProgram.subtitle
      }
    />
  );
}
