import React from "react";
import { getPublicExhibitionBySlug } from "@/lib/api/exhibitions";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { PublicExhibitionDetailClient } from "@/components/exhibitions/PublicExhibitionDetailClient";

export default async function PublicExhibitionDetailPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  const tVisitorProgram = await getTranslations({ locale, namespace: "visitorProgram" });

  let expo = null;
  try {
    expo = await getPublicExhibitionBySlug(slug, locale);
  } catch {
    notFound();
  }

  if (!expo) {
    notFound();
  }

  return (
    <PublicExhibitionDetailClient
      expo={expo}
      locale={locale}
      visitorProgramTitle={tVisitorProgram("title")}
      visitorProgramSubtitle={tVisitorProgram("subtitle")}
    />
  );
}
