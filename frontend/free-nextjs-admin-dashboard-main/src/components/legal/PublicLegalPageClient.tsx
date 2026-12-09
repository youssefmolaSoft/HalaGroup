"use client";

import React, { useMemo, useState } from "react";
import { Link } from "@/i18n/routing";
import arMessages from "../../../messages/ar.json";
import enMessages from "../../../messages/en.json";
import trMessages from "../../../messages/tr.json";
import { PublicLegalPageDetailDto } from "@/lib/api/legalPages";
import { buildCanonicalUrl } from "@/lib/seo/eventSeo";
import { resolveRegistrationLocale } from "@/lib/utils/whatsappRegistration";

const MESSAGES_MAP = {
  ar: arMessages.legalPages,
  en: enMessages.legalPages,
  tr: trMessages.legalPages,
};

interface TocItem {
  id: string;
  level: 2 | 3;
  text: string;
}

function decodeBasicEntities(input: string): string {
  return input
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/g, "'");
}

function stripTags(input: string): string {
  return decodeBasicEntities(input.replace(/<[^>]+>/g, " "))
    .replace(/\s+/g, " ")
    .trim();
}

export function processLegalHtmlAndToc(rawHtml: string): {
  processedHtml: string;
  headings: TocItem[];
} {
  if (!rawHtml) return { processedHtml: "", headings: [] };

  const headings: TocItem[] = [];
  const usedIds = new Map<string, number>();

  let html = rawHtml.replace(
    /<(h[23])([^>]*)>([\s\S]*?)<\/\1>/gi,
    (_full, tag: string, attrs: string, inner: string) => {
      const level = tag.toLowerCase() === "h2" ? 2 : 3;
      const text = stripTags(inner);
      if (!text) return `<${tag}${attrs}>${inner}</${tag}>`;

      const slugBase =
        text
          .toLowerCase()
          .replace(/[^\p{L}\p{N}\s-]/gu, "")
          .trim()
          .replace(/\s+/g, "-")
          .slice(0, 48) || "section";

      const count = (usedIds.get(slugBase) ?? 0) + 1;
      usedIds.set(slugBase, count);
      const id = count === 1 ? `sec-${slugBase}` : `sec-${slugBase}-${count}`;

      headings.push({ id, level, text });

      const cleanAttrs = attrs.replace(/\s+id\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, "");
      const anchor = `<a href="#${id}" class="legal-heading-anchor" aria-label="${text.replace(/"/g, "&quot;")}">#</a>`;
      return `<${tag}${cleanAttrs} id="${id}">${inner}${anchor}</${tag}>`;
    }
  );

  // Wrap tables cleanly for horizontal scroll on mobile without breaking RTL
  html = html.replace(/<table([\s\S]*?)<\/table>/gi, '<div class="legal-table-wrap"><table$1</table></div>');

  return { processedHtml: html, headings };
}

function formatEffectiveDate(dateStr: string | null | undefined, locale: string): string | null {
  if (!dateStr) return null;
  try {
    const intlLoc = locale === "ar" ? "ar-EG" : locale === "tr" ? "tr-TR" : "en-US";
    const parsed = new Date(`${dateStr}T00:00:00Z`);
    if (Number.isNaN(parsed.getTime())) return dateStr;
    return new Intl.DateTimeFormat(intlLoc, {
      year: "numeric",
      month: "long",
      day: "numeric",
      timeZone: "UTC",
    }).format(parsed);
  } catch {
    return dateStr;
  }
}

interface PublicLegalPageClientProps {
  data: PublicLegalPageDetailDto;
  locale: string;
  isPreview?: boolean;
}

export const PublicLegalPageClient: React.FC<PublicLegalPageClientProps> = ({
  data,
  locale,
  isPreview = false,
}) => {
  const activeLoc = resolveRegistrationLocale(locale);
  const msg = MESSAGES_MAP[activeLoc];
  const uiDir: "rtl" | "ltr" = activeLoc === "ar" ? "rtl" : "ltr";
  const contentLoc = (data.contentLocale || activeLoc).toLowerCase();
  const contentDir: "rtl" | "ltr" = contentLoc === "ar" ? "rtl" : "ltr";

  const [mobileTocOpen, setMobileTocOpen] = useState(false);

  const { processedHtml, headings } = useMemo(
    () => processLegalHtmlAndToc(data.contentHtml || ""),
    [data.contentHtml]
  );

  const formattedDate = formatEffectiveDate(
    data.effectiveDate || (data.publishedAtUtc ? data.publishedAtUtc.slice(0, 10) : null),
    activeLoc
  );

  const contentLocaleLabel =
    msg.localeNames[contentLoc as keyof typeof msg.localeNames] || contentLoc.toUpperCase();

  const canonicalUrl = buildCanonicalUrl(activeLoc, `/legal/${data.slug}`);

  const jsonLd = !isPreview
    ? {
        "@context": "https://schema.org",
        "@type": "WebPage",
        name: data.seoTitle || data.title,
        description: data.seoDescription || undefined,
        url: canonicalUrl,
        inLanguage: contentLoc,
        dateModified: data.publishedAtUtc || data.effectiveDate || undefined,
      }
    : null;

  return (
    <div id="legal-page-top" dir={uiDir} className="bg-white dark:bg-[#0c0d0e] min-h-[70vh]">
      {jsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      )}

      {/* Preview Banner */}
      {isPreview && (
        <div
          role="status"
          data-legal-no-print="true"
          data-testid="legal-preview-banner"
          className="bg-amber-500 text-gray-950 px-4 py-2.5 text-center text-xs sm:text-sm font-bold"
        >
          {msg.previewBanner}
        </div>
      )}

      {/* Header Band */}
      <section className="bg-gray-50/70 dark:bg-[#101113] border-b border-gray-200 dark:border-gray-800/80 py-8 sm:py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-5">
          {/* Breadcrumb */}
          <nav
            aria-label="Breadcrumb"
            className="text-xs text-gray-500 dark:text-gray-400 flex flex-wrap items-center gap-2"
          >
            <Link href="/" className="hover:text-brand-600 dark:hover:text-brand-400 transition-colors">
              {msg.home}
            </Link>
            <span aria-hidden="true">/</span>
            <span>{msg.breadcrumbRoot}</span>
            <span aria-hidden="true">/</span>
            <span className="font-semibold text-gray-900 dark:text-white">{data.title}</span>
          </nav>

          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-2 max-w-3xl">
              <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black text-gray-900 dark:text-white leading-tight">
                {data.title}
              </h1>
              {formattedDate && (
                <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400">
                  {msg.lastUpdated}: <span className="font-semibold text-gray-700 dark:text-gray-200">{formattedDate}</span>
                </p>
              )}
              <p className="hidden legal-print-meta" dir="ltr">
                {canonicalUrl}
              </p>
            </div>

            <button
              type="button"
              data-legal-no-print="true"
              data-testid="legal-print-btn"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 px-3.5 py-2 text-xs font-semibold text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors print:hidden focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z"
                />
              </svg>
              <span>{msg.print}</span>
            </button>
          </div>

          {/* Language Fallback Notice */}
          {data.isFallback && (
            <div
              role="status"
              data-testid="legal-fallback-banner"
              className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs sm:text-sm text-amber-900 dark:border-amber-800/40 dark:bg-amber-950/30 dark:text-amber-200"
            >
              {msg.fallbackNotice.replace("{localeName}", contentLocaleLabel)}
            </div>
          )}
        </div>
      </section>

      {/* Main Content + Sticky TOC */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          {/* Mobile Collapsible TOC */}
          {headings.length > 0 && (
            <div
              data-legal-no-print="true"
              className="lg:hidden rounded-2xl border border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-900/50 p-4 print:hidden"
            >
              <button
                type="button"
                aria-expanded={mobileTocOpen}
                onClick={() => setMobileTocOpen((v) => !v)}
                className="w-full flex items-center justify-between text-sm font-bold text-gray-900 dark:text-white"
              >
                <span>{msg.tocTitle}</span>
                <span aria-hidden="true">{mobileTocOpen ? "−" : "+"}</span>
              </button>
              {mobileTocOpen && (
                <nav aria-label={msg.tocTitle} className="mt-3 pt-3 border-t border-gray-200 dark:border-gray-800">
                  <ul className="space-y-2 text-xs">
                    {headings.map((h) => (
                      <li key={h.id} className={h.level === 3 ? "ps-4" : ""}>
                        <a
                          href={`#${h.id}`}
                          onClick={() => setMobileTocOpen(false)}
                          className="block py-0.5 text-gray-600 dark:text-gray-300 hover:text-brand-600 dark:hover:text-brand-400"
                        >
                          {h.text}
                        </a>
                      </li>
                    ))}
                  </ul>
                </nav>
              )}
            </div>
          )}

          {/* Legal Document Article */}
          <div className="lg:col-span-8">
            <article
              dir={contentDir}
              lang={contentLoc}
              data-testid="legal-document-article"
              className="legal-prose max-w-[72ch] text-gray-800 dark:text-gray-200"
              dangerouslySetInnerHTML={{ __html: processedHtml }}
            />

            <div
              data-legal-no-print="true"
              className="mt-12 pt-6 border-t border-gray-200 dark:border-gray-800 flex items-center justify-between print:hidden"
            >
              <a
                href="#legal-page-top"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-600 dark:text-gray-300 hover:text-brand-600 dark:hover:text-brand-400"
              >
                <span aria-hidden="true">↑</span>
                <span>{msg.backToTop}</span>
              </a>
            </div>
          </div>

          {/* Desktop Sticky TOC Sidebar */}
          {headings.length > 0 && (
            <aside
              data-legal-no-print="true"
              aria-label={msg.tocTitle}
              className="hidden lg:block lg:col-span-4 sticky top-24 print:hidden"
            >
              <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-900/50 p-5 space-y-3">
                <h2 className="text-sm font-bold text-gray-900 dark:text-white">{msg.tocTitle}</h2>
                <ul className="space-y-2 text-xs">
                  {headings.map((h) => (
                    <li key={h.id} className={h.level === 3 ? "ps-4" : ""}>
                      <a
                        href={`#${h.id}`}
                        className="block py-0.5 text-gray-600 dark:text-gray-300 hover:text-brand-600 dark:hover:text-brand-400 transition-colors"
                      >
                        {h.text}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            </aside>
          )}
        </div>
      </section>
    </div>
  );
};
