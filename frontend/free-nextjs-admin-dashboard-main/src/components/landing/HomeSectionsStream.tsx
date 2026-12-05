import React from "react";
import { getPublicHomeSections } from "@/lib/api/homeSections";
import { OurServicesSection } from "@/components/landing/OurServicesSection";
import { TestimonialsSection } from "@/components/landing/TestimonialsSection";
import { ExhibitionGalleryMarquee } from "@/components/landing/ExhibitionGalleryMarquee";
import { OrganizeExhibitionCtaSection } from "@/components/landing/OrganizeExhibitionCtaSection";

interface HomeSectionsStreamProps {
  locale: string;
}

export async function HomeSectionsStream({ locale }: HomeSectionsStreamProps) {
  const sections = await getPublicHomeSections(locale);
  const dir: "rtl" | "ltr" = locale === "ar" ? "rtl" : "ltr";

  return (
    <>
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

      {/* 9. STATISTICS COUNTER STRIP */}
      <section className="border-y border-gray-200 dark:border-gray-800 bg-gray-50/60 dark:bg-[#101113]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 text-center divide-y md:divide-y-0 md:divide-x md:divide-x-reverse divide-gray-200 dark:divide-gray-800">
            <div className="pt-4 md:pt-0">
              <div className="text-2xl sm:text-3xl lg:text-4xl font-black text-gray-900 dark:text-white" dir="ltr">
                45+
              </div>
              <div className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-1 font-medium">
                {locale === "ar" ? "معرض دولي سنوياً" : locale === "tr" ? "Yıllık Uluslararası Fuar" : "International Exhibitions"}
              </div>
            </div>

            <div className="pt-4 md:pt-0">
              <div className="text-2xl sm:text-3xl lg:text-4xl font-black text-gray-900 dark:text-white" dir="ltr">
                2,500+
              </div>
              <div className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-1 font-medium">
                {locale === "ar" ? "شركة عارضة ومشاركة" : locale === "tr" ? "Katılımcı ve Ortak Şirket" : "Exhibiting Companies"}
              </div>
            </div>

            <div className="pt-4 md:pt-0">
              <div className="text-2xl sm:text-3xl lg:text-4xl font-black text-gray-900 dark:text-white" dir="ltr">
                150,000+
              </div>
              <div className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-1 font-medium">
                {locale === "ar" ? "زائر ومشتري تجاري" : locale === "tr" ? "Ticari Ziyaretçi ve Alıcı" : "Trade Visitors"}
              </div>
            </div>

            <div className="pt-4 md:pt-0">
              <div className="text-2xl sm:text-3xl lg:text-4xl font-black text-gray-900 dark:text-white" dir="ltr">
                60+
              </div>
              <div className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-1 font-medium">
                {locale === "ar" ? "دولة ممثلة بالوفود" : locale === "tr" ? "Heyetlerle Temsil Edilen Ülke" : "Participating Countries"}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 10. ORGANIZE EXHIBITION / CONTACT CTA SECTION */}
      <OrganizeExhibitionCtaSection
        locale={locale}
        dir={dir}
        data={sections?.contactCta ?? null}
      />
    </>
  );
}
