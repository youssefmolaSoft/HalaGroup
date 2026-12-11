import test from "node:test";
import assert from "node:assert/strict";
import {
  buildHomeJsonLd,
  buildHomeMetadata,
  DEFAULT_BRAND_IMAGE_PATH,
  normalizeE164Phone,
  normalizeWhatsAppUrl,
  validateSocialProfileUrl,
} from "./homeSeo";
import type { PublicSiteSettingsDto } from "../api/siteSettings";

test("validateSocialProfileUrl enforces HTTPS and per-platform host allow-list", () => {
  assert.equal(
    validateSocialProfileUrl("Snapchat", "https://www.snapchat.com/@uniexpo"),
    "https://www.snapchat.com/@uniexpo"
  );
  assert.equal(
    validateSocialProfileUrl("TikTok", "https://www.tiktok.com/@u.expo"),
    "https://www.tiktok.com/@u.expo"
  );
  assert.equal(
    validateSocialProfileUrl("Instagram", "https://www.instagram.com/u.expo"),
    "https://www.instagram.com/u.expo"
  );
  assert.equal(
    validateSocialProfileUrl("Facebook", "https://www.facebook.com/UNIEXPO.TR"),
    "https://www.facebook.com/UNIEXPO.TR"
  );

  // Reject HTTP, mismatched host, and credentials
  assert.equal(validateSocialProfileUrl("Facebook", "http://www.facebook.com/UNIEXPO.TR"), null);
  assert.equal(validateSocialProfileUrl("Instagram", "https://evil.com/u.expo"), null);
  assert.equal(validateSocialProfileUrl("TikTok", "https://user:pass@www.tiktok.com/@u.expo"), null);
});

test("normalizeWhatsAppUrl enforces https://wa.me/{digitsOnly} with no plus sign", () => {
  assert.equal(normalizeWhatsAppUrl("+905550255111"), "https://wa.me/905550255111");
  assert.equal(normalizeWhatsAppUrl("0090 555 025 51 11"), "https://wa.me/905550255111");
  assert.equal(normalizeWhatsAppUrl("https://wa.me/+905550255111"), "https://wa.me/905550255111");
  assert.equal(normalizeWhatsAppUrl("http://wa.me/905550255111"), null);
  assert.equal(normalizeWhatsAppUrl("https://evil.com/905550255111"), null);
});

test("normalizeE164Phone normalizes international phone numbers", () => {
  assert.equal(normalizeE164Phone("+90 555 025 51 11"), "+905550255111");
  assert.equal(normalizeE164Phone("00905550255111"), "+905550255111");
  assert.equal(normalizeE164Phone("123"), null);
});

test("buildHomeJsonLd puts 4 social profiles in sameAs, WhatsApp in contactPoint, and omits empty email", () => {
  const settings: PublicSiteSettingsDto = {
    resolvedLocale: "ar",
    phone: "+905550255111",
    email: null,
    whatsAppNumber: "+905550255111",
    socialLinks: [
      { platform: "Snapchat", url: "https://www.snapchat.com/@uniexpo" },
      { platform: "TikTok", url: "https://www.tiktok.com/@u.expo" },
      { platform: "Instagram", url: "https://www.instagram.com/u.expo" },
      { platform: "Facebook", url: "https://www.facebook.com/UNIEXPO.TR" },
      { platform: "Instagram", url: "http://www.instagram.com/insecure" },
      { platform: "Facebook", url: "https://phishing.example.com/fake" },
    ],
  };

  const jsonLd = buildHomeJsonLd("ar", settings) as {
    "@graph": Array<Record<string, unknown>>;
  };
  const org = jsonLd["@graph"][0];
  const website = jsonLd["@graph"][1];

  assert.equal(org.name, "هلا جروب");
  assert.equal(org.alternateName, "Hala Group");
  assert.equal(org.url, "https://halagroup.com.tr/");
  assert.deepEqual(org.sameAs, [
    "https://www.snapchat.com/@uniexpo",
    "https://www.tiktok.com/@u.expo",
    "https://www.instagram.com/u.expo",
    "https://www.facebook.com/UNIEXPO.TR",
  ]);

  const contactPoints = org.contactPoint as Array<Record<string, unknown>>;
  assert.equal(contactPoints.length, 1);
  assert.equal(contactPoints[0].telephone, "+905550255111");
  assert.equal(contactPoints[0].url, "https://wa.me/905550255111");
  assert.equal("email" in contactPoints[0], false);

  assert.equal(website.name, "هلا جروب");
  assert.equal(website.inLanguage, "ar");
  assert.equal("potentialAction" in website, false);
});

test("buildHomeJsonLd includes email in contactPoint when provided", () => {
  const settings: PublicSiteSettingsDto = {
    resolvedLocale: "en",
    phone: "+905550255111",
    email: "info@halaexpo.com.tr",
    whatsAppNumber: "905550255111",
    socialLinks: [],
  };

  const jsonLd = buildHomeJsonLd("en", settings) as {
    "@graph": Array<Record<string, unknown>>;
  };
  const org = jsonLd["@graph"][0];
  const contactPoints = org.contactPoint as Array<Record<string, unknown>>;

  assert.equal(org.name, "Hala Group");
  assert.equal(org.alternateName, "هلا جروب");
  assert.equal(contactPoints[0].email, "info@halaexpo.com.tr");
  assert.equal(contactPoints[0].url, "https://wa.me/905550255111");
  assert.equal("sameAs" in org, false);
});

test("buildHomeMetadata produces canonical, hreflang alternates, brand siteName, and valid fallback image", () => {
  const arMeta = buildHomeMetadata("ar");
  assert.equal(arMeta.alternates?.canonical, "https://halagroup.com.tr/");
  assert.equal(arMeta.openGraph?.siteName, "هلا جروب");

  const enMeta = buildHomeMetadata("en");
  assert.equal(enMeta.alternates?.canonical, "https://halagroup.com.tr/en");
  assert.equal(enMeta.openGraph?.siteName, "Hala Group");
  assert.deepEqual(enMeta.alternates?.languages, {
    ar: "https://halagroup.com.tr/",
    en: "https://halagroup.com.tr/en",
    tr: "https://halagroup.com.tr/tr",
    "x-default": "https://halagroup.com.tr/",
  });

  const images = enMeta.openGraph?.images as Array<{ url: string; width: number; height: number }>;
  assert.equal(images[0].url, `https://halagroup.com.tr${DEFAULT_BRAND_IMAGE_PATH}`);
  assert.equal(images[0].width, 1024);
  assert.equal(images[0].height, 1024);

  const customMeta = buildHomeMetadata("ar", {
    resolvedLocale: "ar",
    homeSeoTitle: "هلا جروب — عنوان مخصص",
    homeSeoDescription: "وصف مخصص من لوحة التحكم.",
    homeOgImageUrl: "/uploads/site-settings/seo/og-ar.webp",
    homeOgImageWidth: 1200,
    homeOgImageHeight: 630,
    socialLinks: [],
  });
  assert.equal(customMeta.title, "هلا جروب — عنوان مخصص");
  const customImages = customMeta.openGraph?.images as Array<{ url: string; width: number; height: number }>;
  assert.equal(customImages[0].width, 1200);
  assert.equal(customImages[0].height, 630);
});

test("buildHomeMetadata default titles stay <= 60 chars and exclude unverified or online-booking claims", () => {
  const forbidden = [
    /trade delegations/i,
    /b2b matchmaking/i,
    /book online/i,
    /book now/i,
    /حجز أونلاين/,
    /احجز الآن/,
    /hemen rezervasyon/i,
  ];
  for (const locale of ["ar", "en", "tr"] as const) {
    const meta = buildHomeMetadata(locale);
    const title = String(meta.title ?? "");
    const description = String(meta.description ?? "");
    assert.ok(title.length <= 60, `${locale} title too long: ${title.length}`);
    for (const pattern of forbidden) {
      assert.equal(pattern.test(title), false, `${locale} title matched ${pattern}`);
      assert.equal(pattern.test(description), false, `${locale} description matched ${pattern}`);
    }
  }
});
