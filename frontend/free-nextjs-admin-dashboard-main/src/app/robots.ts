import type { MetadataRoute } from "next";
import { getSiteBaseUrl } from "@/lib/seo/eventSeo";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = getSiteBaseUrl();

  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: [
          "/admin",
          "/admin/",
          "/ar/admin",
          "/ar/admin/",
          "/en/admin",
          "/en/admin/",
          "/tr/admin",
          "/tr/admin/",
          "/signin",
          "/forgot-password",
          "/reset-password",
          "/accept-invite",
          "/api/",
        ],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
    host: baseUrl,
  };
}
