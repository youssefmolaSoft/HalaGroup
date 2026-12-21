import type { Metadata } from "next";
import React from "react";
import {
  EventListingPageServer,
  EventListingSearchParams,
} from "@/components/exhibitions/EventListingPageServer";
import { generateEventListingMetadata } from "@/lib/seo/eventSeo";
import { ExhibitionType } from "@/types/adminExhibitions";

export const revalidate = 600;

export async function generateMetadata({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<EventListingSearchParams>;
}): Promise<Metadata> {
  const [{ locale }, sp] = await Promise.all([params, searchParams]);
  return generateEventListingMetadata(locale || "ar", ExhibitionType.Exhibition, sp);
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
