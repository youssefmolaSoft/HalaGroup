import React from "react";
import { getPublicHomeSections } from "@/lib/api/homeSections";
import { OurServicesSection } from "@/components/landing/OurServicesSection";
import { TestimonialsSection } from "@/components/landing/TestimonialsSection";
import { ExhibitionGalleryMarquee } from "@/components/landing/ExhibitionGalleryMarquee";
import { HomeStatsSection } from "@/components/landing/HomeStatsSection";
import { OrganizeExhibitionCtaSection } from "@/components/landing/OrganizeExhibitionCtaSection";

interface HomeSectionsStreamProps {
  locale: string;
}

export async function HomeSectionsStream({ locale }: HomeSectionsStreamProps) {
  const sections = await getPublicHomeSections(locale);
  const dir: "rtl" | "ltr" = locale === "ar" ? "rtl" : "ltr";

  return (
    <div>
      {/* 6. OUR SERVICES SECTION */}
      <OurServicesSection
        locale={locale}
        dir={dir}
        data={sections?.services ?? null}
      />

      {/* 7. CLIENT TESTIMONIALS SECTION */}
      <TestimonialsSection
        locale={locale}
        data={sections?.testimonials ?? null}
      />

      {/* 8. EXHIBITION GALLERY SECTION */}
      <ExhibitionGalleryMarquee
        locale={locale}
        data={sections?.gallery ?? null}
      />

      {/* 9. STATISTICS COUNTER STRIP (DYNAMIC FROM DASHBOARD + COUNT-UP ANIMATION) */}
      <HomeStatsSection data={sections?.stats ?? null} />

      {/* 10. ORGANIZE EXHIBITION / CONTACT CTA SECTION */}
      <OrganizeExhibitionCtaSection
        locale={locale}
        dir={dir}
        data={sections?.contactCta ?? null}
      />
    </div>
  );
}
