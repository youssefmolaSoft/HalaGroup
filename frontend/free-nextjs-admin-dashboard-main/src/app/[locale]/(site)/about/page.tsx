import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getPublicAboutPage } from "@/lib/api/aboutPage";
import { resolveMediaUrl } from "@/lib/api/config";
import {
  PublicAboutPageClient,
  PublicAboutPreviewLoader,
} from "@/components/about/PublicAboutPageClient";

const SITE_ORIGIN = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const data = await getPublicAboutPage(locale).catch(() => null);

  if (!data) {
    return {
      title: locale === "en" ? "About Us | Hala Group" : locale === "tr" ? "Hakkımızda | Hala Group" : "من نحن | هلا جروب",
    };
  }

  const title = data.seoTitle || data.title;
  const description = data.seoDescription || data.subtitle || undefined;
  const canonicalPath = locale === "ar" ? "/about" : `/${locale}/about`;

  return {
    title,
    description,
    alternates: {
      canonical: `${SITE_ORIGIN}${canonicalPath}`,
      languages: {
        ar: `${SITE_ORIGIN}/ar/about`,
        en: `${SITE_ORIGIN}/en/about`,
        tr: `${SITE_ORIGIN}/tr/about`,
      },
    },
    openGraph: {
      title,
      description,
      images: data.heroImageUrl ? [resolveMediaUrl(data.heroImageUrl)] : undefined,
    },
  };
}

export default async function PublicAboutPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ preview?: string }>;
}) {
  const { locale } = await params;
  const sp = await searchParams;

  if (sp.preview === "1") {
    return <PublicAboutPreviewLoader locale={locale} />;
  }

  const data = await getPublicAboutPage(locale);
  if (!data) {
    notFound();
  }

  const organizationLd = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: locale === "ar" ? "هلا جروب - إكسبو" : "Hala Group - Expo",
    url: SITE_ORIGIN,
    logo: `${SITE_ORIGIN}/images/logos/light/hala-icon-HG-192.png`,
    description: data.seoDescription || data.subtitle || data.title,
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationLd) }}
      />
      <PublicAboutPageClient data={data} locale={locale} />
    </>
  );
}
