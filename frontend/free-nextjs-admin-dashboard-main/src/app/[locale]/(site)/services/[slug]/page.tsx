import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getPublicServicePageBySlug } from "@/lib/api/servicePages";
import { resolveMediaUrl } from "@/lib/api/config";
import { buildAlternatesMetadata } from "@/lib/seo/eventSeo";
import { PublicServicePageClient } from "@/components/services/PublicServicePageClient";

export const revalidate = 3600;

interface ServiceDetailPageProps {
  params: Promise<{ locale: string; slug: string }>;
}

export async function generateMetadata({ params }: ServiceDetailPageProps): Promise<Metadata> {
  const { locale, slug } = await params;
  const activeLocale = locale || "ar";
  const service = await getPublicServicePageBySlug(slug, activeLocale);

  if (!service) {
    return { title: "Service Not Found | Hala Expo" };
  }

  const title = service.seoTitle || `${service.title} | Hala Expo`;
  const description = service.seoDescription || service.intro || service.shortDescription || service.title;
  const ogImage = service.coverImageUrl ? resolveMediaUrl(service.coverImageUrl) : undefined;

  return {
    title,
    description,
    alternates: buildAlternatesMetadata(activeLocale, `/services/${service.slug}`),
    openGraph: ogImage
      ? {
          title,
          description,
          images: [{ url: ogImage, alt: service.coverImageAlt || service.title }],
        }
      : { title, description },
  };
}

export default async function ServiceDetailPage({ params }: ServiceDetailPageProps) {
  const { locale, slug } = await params;
  const activeLocale = locale || "ar";

  const service = await getPublicServicePageBySlug(slug, activeLocale);
  if (!service) {
    notFound();
  }

  return <PublicServicePageClient data={service} locale={activeLocale} />;
}
