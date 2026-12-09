import type { Metadata } from "next";
import { PublicSiteSettingsDto } from "@/lib/api/siteSettings";
import { resolveMediaUrl } from "@/lib/api/config";
import {
  buildAlternatesMetadata,
  buildCanonicalUrl,
  getSiteBaseUrl,
  resolveSupportedLocale,
} from "./eventSeo";

export type HomeSeoLocale = "ar" | "en" | "tr";

export const BRAND_NAME_EN = "Hala Group";
export const BRAND_NAME_AR = "هلا جروب";
export const DEFAULT_BRAND_IMAGE_PATH = "/images/logos/light/hala-logo-1024.png";

const ALLOWED_SOCIAL_HOSTS: Record<string, ReadonlySet<string>> = {
  facebook: new Set(["facebook.com", "www.facebook.com", "m.facebook.com", "fb.com", "www.fb.com"]),
  instagram: new Set(["instagram.com", "www.instagram.com"]),
  tiktok: new Set(["tiktok.com", "www.tiktok.com"]),
  snapchat: new Set(["snapchat.com", "www.snapchat.com"]),
  linkedin: new Set(["linkedin.com", "www.linkedin.com"]),
  youtube: new Set(["youtube.com", "www.youtube.com", "m.youtube.com", "youtu.be"]),
  x: new Set(["x.com", "www.x.com", "twitter.com", "www.twitter.com"]),
  telegram: new Set(["t.me", "telegram.me", "www.telegram.me"]),
  pinterest: new Set(["pinterest.com", "www.pinterest.com"]),
  whatsapp: new Set(["wa.me"]),
};

const HOME_COPY: Record<
  HomeSeoLocale,
  {
    brandName: string;
    alternateBrandName: string;
    title: string;
    description: string;
    ogLocale: string;
  }
> = {
  ar: {
    brandName: BRAND_NAME_AR,
    alternateBrandName: BRAND_NAME_EN,
    title: "هلا جروب | تنظيم المعارض والمؤتمرات الدولية في تركيا",
    description:
      "تصفح المعارض والمؤتمرات القادمة مع هلا جروب في تركيا والمنطقة العربية، وتعرف على خدمات تنظيم الأجنحة والفعاليات والتواصل المباشر.",
    ogLocale: "ar_AR",
  },
  en: {
    brandName: BRAND_NAME_EN,
    alternateBrandName: BRAND_NAME_AR,
    title: "Hala Group | International Exhibitions in Turkey",
    description:
      "Explore upcoming exhibitions and conferences organized by Hala Group in Turkey and the Arab region, discover our services, and contact us.",
    ogLocale: "en_US",
  },
  tr: {
    brandName: BRAND_NAME_EN,
    alternateBrandName: BRAND_NAME_AR,
    title: "Hala Group | Türkiye'deki Uluslararası Fuarlar",
    description:
      "Hala Group ile Türkiye ve Arap bölgesindeki yaklaşan fuar ve konferansları keşfedin, hizmetlerimizi inceleyin ve bizimle iletişime geçin.",
    ogLocale: "tr_TR",
  },
};

export function getBrandName(locale?: string): string {
  const loc = resolveSupportedLocale(locale);
  return HOME_COPY[loc].brandName;
}

export function getDefaultShareImageUrl(): string {
  return `${getSiteBaseUrl()}${DEFAULT_BRAND_IMAGE_PATH}`;
}

export function validateSocialProfileUrl(platform: string, rawUrl?: string | null): string | null {
  if (!rawUrl || !rawUrl.trim()) return null;
  const key = platform.trim().toLowerCase();
  const allowedHosts = ALLOWED_SOCIAL_HOSTS[key];
  if (!allowedHosts) return null;

  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    return null;
  }

  if (parsed.protocol !== "https:") return null;
  if (parsed.username || parsed.password) return null;

  const host = parsed.hostname.toLowerCase();
  if (!allowedHosts.has(host)) return null;

  return parsed.toString();
}

export function normalizeWhatsAppUrl(rawValue?: string | null): string | null {
  if (!rawValue || !rawValue.trim()) return null;
  const trimmed = rawValue.trim();

  if (/^https?:\/\//i.test(trimmed)) {
    let parsed: URL;
    try {
      parsed = new URL(trimmed);
    } catch {
      return null;
    }
    if (parsed.protocol !== "https:") return null;
    if (parsed.username || parsed.password) return null;
    if (parsed.hostname.toLowerCase() !== "wa.me") return null;

    const digits = parsed.pathname.replace(/\D/g, "");
    if (!/^[1-9]\d{6,14}$/.test(digits)) return null;
    return `https://wa.me/${digits}`;
  }

  let cleaned = trimmed.replace(/[\s\-().+]/g, "");
  if (cleaned.startsWith("00")) {
    cleaned = cleaned.slice(2);
  }
  const digits = cleaned.replace(/\D/g, "");
  if (!/^[1-9]\d{6,14}$/.test(digits)) return null;
  return `https://wa.me/${digits}`;
}

export function normalizeE164Phone(raw?: string | null): string | null {
  if (!raw || !raw.trim()) return null;
  let cleaned = raw.trim().replace(/[\s\-().]/g, "");
  if (cleaned.startsWith("00")) {
    cleaned = `+${cleaned.slice(2)}`;
  } else if (!cleaned.startsWith("+")) {
    cleaned = `+${cleaned.replace(/\D/g, "")}`;
  }
  return /^\+[1-9]\d{6,14}$/.test(cleaned) ? cleaned : null;
}

export function buildHomeMetadata(
  locale?: string,
  settings?: PublicSiteSettingsDto | null
): Metadata {
  const loc = resolveSupportedLocale(locale);
  const copy = HOME_COPY[loc];
  const canonicalUrl = buildCanonicalUrl(loc, "/");
  const title = settings?.homeSeoTitle?.trim() || copy.title;
  const description = settings?.homeSeoDescription?.trim() || copy.description;

  const hasCustomImage = Boolean(settings?.homeOgImageUrl?.trim());
  const shareImageUrl = hasCustomImage
    ? settings!.homeOgImageUrl!.trim().startsWith("/")
      ? `${getSiteBaseUrl()}${settings!.homeOgImageUrl!.trim()}`
      : resolveMediaUrl(settings!.homeOgImageUrl!.trim())
    : getDefaultShareImageUrl();
  const imageWidth = hasCustomImage ? settings?.homeOgImageWidth || 1200 : 1024;
  const imageHeight = hasCustomImage ? settings?.homeOgImageHeight || 630 : 1024;

  const alternateOgLocales = (Object.keys(HOME_COPY) as HomeSeoLocale[])
    .filter((k) => k !== loc)
    .map((k) => HOME_COPY[k].ogLocale);

  return {
    title,
    description,
    alternates: buildAlternatesMetadata(loc, "/"),
    openGraph: {
      title,
      description,
      url: canonicalUrl,
      siteName: copy.brandName,
      locale: copy.ogLocale,
      alternateLocale: alternateOgLocales,
      type: "website",
      images: [
        {
          url: shareImageUrl,
          width: imageWidth,
          height: imageHeight,
          alt: copy.brandName,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [shareImageUrl],
    },
  };
}

export function buildHomeJsonLd(
  locale?: string,
  settings?: PublicSiteSettingsDto | null
): Record<string, unknown> {
  const loc = resolveSupportedLocale(locale);
  const copy = HOME_COPY[loc];
  const baseUrl = getSiteBaseUrl();
  const orgId = `${baseUrl}/#organization`;
  const websiteId = `${baseUrl}/#website`;

  // sameAs: only validated non-WhatsApp social profile URLs from Site Settings
  const sameAs: string[] = [];
  const seenSameAs = new Set<string>();
  for (const link of settings?.socialLinks ?? []) {
    if (link.platform.trim().toLowerCase() === "whatsapp") continue;
    const validUrl = validateSocialProfileUrl(link.platform, link.url);
    if (validUrl && !seenSameAs.has(validUrl)) {
      seenSameAs.add(validUrl);
      sameAs.push(validUrl);
    }
  }

  const telephone = normalizeE164Phone(settings?.phone);
  const email = settings?.email?.trim() || null;
  const whatsAppFromSettings = normalizeWhatsAppUrl(settings?.whatsAppNumber);
  const whatsAppFromSocial = (settings?.socialLinks ?? [])
    .filter((l) => l.platform.trim().toLowerCase() === "whatsapp")
    .map((l) => normalizeWhatsAppUrl(l.url))
    .find(Boolean);
  const whatsAppUrl = whatsAppFromSettings || whatsAppFromSocial || null;

  const contactPoint: Record<string, unknown> = {
    "@type": "ContactPoint",
    contactType: "customer service",
    availableLanguage: ["Arabic", "English", "Turkish"],
  };
  if (telephone) contactPoint.telephone = telephone;
  if (email) contactPoint.email = email;
  if (whatsAppUrl) contactPoint.url = whatsAppUrl;

  const hasContactPoint = Boolean(telephone || email || whatsAppUrl);

  const organization: Record<string, unknown> = {
    "@type": "Organization",
    "@id": orgId,
    name: copy.brandName,
    alternateName: copy.alternateBrandName,
    url: `${baseUrl}/`,
    logo: getDefaultShareImageUrl(),
  };

  if (sameAs.length > 0) {
    organization.sameAs = sameAs;
  }
  if (hasContactPoint) {
    organization.contactPoint = [contactPoint];
  }

  const website: Record<string, unknown> = {
    "@type": "WebSite",
    "@id": websiteId,
    url: buildCanonicalUrl(loc, "/"),
    name: copy.brandName,
    inLanguage: loc,
    publisher: { "@id": orgId },
  };

  return {
    "@context": "https://schema.org",
    "@graph": [organization, website],
  };
}
