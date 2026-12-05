import type { Metadata } from "next";
import React from "react";
import {
  EventListingPageServer,
  EventListingSearchParams,
} from "@/components/exhibitions/EventListingPageServer";
import { generateEventListingMetadata } from "@/lib/seo/eventSeo";
import { ExhibitionType } from "@/types/adminExhibitions";

export const revalidate = 60;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  return generateEventListingMetadata(locale || "ar", ExhibitionType.Exhibition);
}

export default async function ExhibitionsPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<EventListingSearchParams>;
}) {
  const { locale } = await params;
  const sp = await searchParams;

  return (
    <EventListingPageServer
      locale={locale || "ar"}
      eventType={ExhibitionType.Exhibition}
      searchParams={sp}
    />
  );
}
