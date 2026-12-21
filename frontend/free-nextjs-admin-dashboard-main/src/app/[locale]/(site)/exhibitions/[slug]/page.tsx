import type { Metadata } from "next";
import React from "react";
import { EventDetailPageServer } from "@/components/exhibitions/EventDetailPageServer";
import { generateEventDetailMetadata } from "@/lib/seo/eventSeo";
import { ExhibitionType } from "@/types/adminExhibitions";

export const revalidate = 600;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string; locale: string }>;
}): Promise<Metadata> {
  const { slug, locale } = await params;
  return generateEventDetailMetadata(slug, locale || "ar", ExhibitionType.Exhibition);
}

export default async function ExhibitionDetailPage({
  params,
}: {
  params: Promise<{ slug: string; locale: string }>;
}) {
  const { slug, locale } = await params;

  return (
    <EventDetailPageServer
      slug={slug}
      locale={locale || "ar"}
      eventType={ExhibitionType.Exhibition}
    />
  );
}
