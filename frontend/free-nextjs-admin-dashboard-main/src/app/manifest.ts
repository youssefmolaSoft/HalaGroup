import type { MetadataRoute } from "next";
import { getSiteBaseUrl } from "@/lib/seo/eventSeo";
import { BRAND_NAME_EN } from "@/lib/seo/homeSeo";

export default function manifest(): MetadataRoute.Manifest {
  const rootUrl = `${getSiteBaseUrl()}/`;

  return {
    id: rootUrl,
    name: BRAND_NAME_EN,
    short_name: BRAND_NAME_EN,
    description:
      "Hala Group — International exhibitions and conferences in Turkey and the Arab region.",
    start_url: rootUrl,
    scope: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#e11d48",
    icons: [
      {
        src: "/images/logos/light/hala-icon-HG-192.png",
        sizes: "192x192",
        type: "image/png",
      },
      {
        src: "/images/logos/light/hala-icon-HG-512.png",
        sizes: "512x512",
        type: "image/png",
      },
    ],
  };
}
