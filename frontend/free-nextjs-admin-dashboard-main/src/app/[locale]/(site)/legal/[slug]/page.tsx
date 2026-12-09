import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getPublicLegalPageBySlug } from "@/lib/api/legalPages";
import { buildCanonicalUrl } from "@/lib/seo/eventSeo";
import { routing } from "@/i18n/routing";
import { PublicLegalPageClient } from "@/components/legal/PublicLegalPageClient";
import { PublicLegalPreviewLoader } from "@/components/legal/PublicLegalPreviewLoader";

interface LegalPageProps {
  params: Promise<{ locale: string; slug: string }>;
  searchParams: Promise<{ preview?: string; draftId?: string }>;
}

export async function generateMetadata({
  params,
  searchParams,
}: LegalPageProps): Promise<Metadata> {
  const { locale, slug } = await params;
  const sp = await searchParams;
  const activeLocale = locale || "ar";

  if (sp?.preview === "1") {
    return {
      title: "Legal Preview | Hala Expo",
      robots: { index: false, follow: false },
    };
  }

  const page = await getPublicLegalPageBySlug(slug, activeLocale);
  if (!page) {
    return { title: "Legal Page Not Found | Hala Expo" };
  }

  const title = page.seoTitle || `${page.title} | Hala Expo`;
  const description = page.seoDescription || page.title;

  const languages: Record<string, string> = {};
  const available = page.availableLocales?.length ? page.availableLocales : [page.contentLocale || activeLocale];
  for (const loc of routing.locales) {
    if (available.includes(loc)) {
      languages[loc] = buildCanonicalUrl(loc, `/legal/${page.slug}`);
    }
  }
  const canonicalLocale = page.isFallback ? page.contentLocale || "ar" : activeLocale;

  return {
    title,
    description,
    alternates: {
      canonical: buildCanonicalUrl(canonicalLocale, `/legal/${page.slug}`),
      languages,
    },
    openGraph: {
      title,
      description,
      url: buildCanonicalUrl(activeLocale, `/legal/${page.slug}`),
      type: "article",
    },
  };
}

export default async function PublicLegalSlugPage({ params, searchParams }: LegalPageProps) {
  const { locale, slug } = await params;
  const sp = await searchParams;
  const activeLocale = locale || "ar";

  if (sp?.preview === "1" && sp?.draftId) {
    return <PublicLegalPreviewLoader draftId={sp.draftId} locale={activeLocale} />;
  }

  const page = await getPublicLegalPageBySlug(slug, activeLocale);
  if (!page) {
    notFound();
  }

  return <PublicLegalPageClient data={page} locale={activeLocale} />;
}
