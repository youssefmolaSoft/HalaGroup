"use client";

import React from "react";
import arMessages from "../../../messages/ar.json";
import enMessages from "../../../messages/en.json";
import trMessages from "../../../messages/tr.json";
import { PublicHomeContactCtaDto } from "@/lib/api/homeSections";
import { resolveRegistrationLocale } from "@/lib/utils/whatsappRegistration";
import { renderSectionIcon } from "./HomeSectionIcons";

interface OrganizeExhibitionCtaSectionProps {
  locale: string;
  dir: "rtl" | "ltr";
  data?: PublicHomeContactCtaDto | null;
}

const CTA_MESSAGES = {
  ar: arMessages.organizeCtaSection,
  en: enMessages.organizeCtaSection,
  tr: trMessages.organizeCtaSection,
};

export const OrganizeExhibitionCtaSection: React.FC<OrganizeExhibitionCtaSectionProps> = ({
  locale,
  dir,
  data,
}) => {
  if (!data || !data.isVisible) {
    return null;
  }

  const cMsg = CTA_MESSAGES[resolveRegistrationLocale(locale)];

  const phone = data.contact?.phone?.trim() || null;
  const email = data.contact?.email?.trim() || null;
  const whatsAppDigits = data.contact?.whatsAppNumber?.replace(/\D/g, "") || null;
  const whatsAppNote = data.contact?.whatsAppNote?.trim() || null;

  const channels = [
    phone
      ? {
          key: "phone",
          title: cMsg.directCall,
          subtitle: phone,
          subtitleDir: "ltr" as const,
          href: `tel:${phone}`,
          external: false,
          icon: (
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"
              />
            </svg>
          ),
        }
      : null,
    email
      ? {
          key: "email",
          title: cMsg.emailLabel,
          subtitle: email,
          subtitleDir: "ltr" as const,
          href: `mailto:${email}`,
          external: false,
          icon: (
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
              />
            </svg>
          ),
        }
      : null,
    whatsAppDigits
      ? {
          key: "whatsapp",
          title: cMsg.whatsappLabel,
          subtitle: whatsAppNote,
          subtitleDir: undefined,
          href: `https://wa.me/${whatsAppDigits}?text=${encodeURIComponent(cMsg.whatsappGreeting)}`,
          external: true,
          icon: (
            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M12.031 2c-5.516 0-9.969 4.453-9.969 9.969 0 1.766.469 3.484 1.344 5l-1.406 5.156 5.281-1.375a9.927 9.927 0 004.75 1.219c5.516 0 9.969-4.453 9.969-9.969S17.547 2 12.031 2zm5.813 14.125c-.25.703-1.438 1.344-2 1.422-.516.078-1.172.109-1.891-.125-.438-.141-1-.328-1.719-.641-3.016-1.313-4.984-4.359-5.141-4.563-.156-.203-1.234-1.641-1.234-3.125s.781-2.219 1.063-2.516c.281-.297.609-.375.813-.375.203 0 .406 0 .578.016.188.016.438-.078.688.516.25.609.859 2.094.938 2.25.078.156.125.344.031.547-.094.203-.141.328-.297.5-.156.172-.313.391-.453.516-.156.141-.313.297-.141.594.172.297.766 1.266 1.656 2.047 1.141 1.016 2.094 1.328 2.391 1.484.297.156.469.125.641-.078.172-.203.75-.875.953-1.172.203-.297.406-.25.672-.156.266.094 1.703.813 1.984.953.281.141.484.219.547.344.063.125.063.719-.188 1.422z" />
            </svg>
          ),
        }
      : null,
  ].filter((c): c is NonNullable<typeof c> => c !== null);

  const featured = data.featuredTestimonial;

  return (
    <section
      id="contact"
      data-testid="organize-cta-section"
      className="scroll-mt-24 py-12 sm:py-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8"
    >
      <div className="relative overflow-hidden rounded-3xl bg-[#0d0e11] text-white border border-gray-800/80 p-6 sm:p-10 lg:p-12 shadow-2xl">
        {/* Subtle Crimson Glow Accent */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -end-24 w-96 h-96 rounded-full bg-brand-600/20 blur-3xl"
        />

        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
          {/* Start Column: Headline, Intro & Benefits */}
          <div className="lg:col-span-6 space-y-6">
            <div>
              <h2 className="text-2xl sm:text-3xl font-black leading-snug text-white">
                {data.title}
              </h2>
              {data.intro && (
                <p className="mt-2.5 text-xs sm:text-sm text-gray-400 leading-relaxed">
                  {data.intro}
                </p>
              )}
            </div>

            {data.benefits && data.benefits.length > 0 && (
              <div className="space-y-4 pt-1">
                {data.benefits.map((b) => (
                  <div key={b.id} className="flex items-start gap-3.5">
                    <div className="w-10 h-10 rounded-xl bg-brand-950/80 border border-brand-900/50 text-brand-400 flex items-center justify-center shrink-0">
                      {renderSectionIcon(b.iconKey, "w-4 h-4")}
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-sm font-bold text-white">{b.title}</h3>
                      {b.description && (
                        <p className="text-xs text-gray-400 mt-0.5 leading-relaxed">
                          {b.description}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* End Column: White Contact Card + Optional Featured Quote Card */}
          <div className="lg:col-span-6 space-y-4">
            {channels.length > 0 && (
              <div className="rounded-2xl bg-white dark:bg-[#16181d] text-gray-900 dark:text-gray-100 p-5 sm:p-6 shadow-xl border border-gray-100 dark:border-gray-800">
                <h3 className="text-xs font-bold text-gray-500 dark:text-gray-400 mb-3.5">
                  {cMsg.channelsHeading}
                </h3>

                <div className="space-y-2.5">
                  {channels.map((ch) => (
                    <a
                      key={ch.key}
                      href={ch.href}
                      target={ch.external ? "_blank" : undefined}
                      rel={ch.external ? "noopener noreferrer" : undefined}
                      data-testid={`cta-channel-${ch.key}`}
                      className="flex items-center justify-between gap-3 rounded-xl bg-gray-50 hover:bg-brand-50/60 dark:bg-[#1e2026] dark:hover:bg-brand-950/30 border border-gray-100 hover:border-brand-200 dark:border-gray-800 dark:hover:border-brand-900/50 px-3.5 py-3 transition-colors group"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-9 h-9 rounded-lg bg-brand-50 dark:bg-brand-950/60 text-brand-600 dark:text-brand-400 flex items-center justify-center shrink-0">
                          {ch.icon}
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs sm:text-sm font-bold text-gray-900 dark:text-white">
                            {ch.title}
                          </div>
                          {ch.subtitle && (
                            <div
                              dir={ch.subtitleDir}
                              className="text-xs text-gray-500 dark:text-gray-400 truncate mt-0.5"
                            >
                              {ch.subtitle}
                            </div>
                          )}
                        </div>
                      </div>

                      <span
                        aria-hidden="true"
                        className="text-sm font-bold text-brand-600 dark:text-brand-400 transition-transform group-hover:-translate-x-0.5 ltr:group-hover:translate-x-0.5 shrink-0"
                      >
                        {dir === "rtl" ? "←" : "→"}
                      </span>
                    </a>
                  ))}
                </div>
              </div>
            )}

            {/* Featured Partner Quote (only when set in DB) */}
            {featured && (
              <div
                data-testid="cta-featured-testimonial"
                className="rounded-2xl bg-white/[0.04] border border-white/10 p-5"
              >
                {typeof featured.rating === "number" && featured.rating > 0 && (
                  <div
                    role="img"
                    className="flex items-center gap-1 text-amber-400 mb-2.5"
                    aria-label={`${featured.rating} / 5`}
                  >
                    {Array.from({ length: Math.min(5, Math.max(1, featured.rating)) }).map((_, star) => (
                      <svg key={star} className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 20 20" aria-hidden="true">
                        <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                      </svg>
                    ))}
                  </div>
                )}
                <p className="text-xs text-gray-300 leading-relaxed">
                  {featured.quote}
                </p>
                <div className="mt-3 text-[11px] text-gray-400">
                  <span className="font-bold text-white">{featured.authorName}</span>
                  {featured.authorRole && (
                    <>
                      {" - "}
                      <span>{featured.authorRole}</span>
                    </>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
