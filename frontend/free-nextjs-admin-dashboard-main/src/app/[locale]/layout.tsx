import type { Metadata, Viewport } from "next";
import { Cairo, Outfit } from "next/font/google";
import { notFound } from "next/navigation";
import { getMessages, setRequestLocale } from "next-intl/server";
import { NextIntlClientProvider } from "next-intl";
import { routing } from "@/i18n/routing";

import "@/app/globals.css";
import { SidebarProvider } from "@/context/SidebarContext";
import { ThemeProvider } from "@/context/ThemeContext";
import { LanguageProvider } from "@/context/LanguageContext";
import { AuthProvider } from "@/context/AuthContext";

import { buildHomeMetadata } from "@/lib/seo/homeSeo";

const cairo = Cairo({
  subsets: ["arabic", "latin"],
  display: "swap",
  adjustFontFallback: true,
  variable: "--next-font-cairo",
});

const outfit = Outfit({
  subsets: ["latin"],
  display: "swap",
  adjustFontFallback: true,
  variable: "--next-font-outfit",
});

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0c0d0e" },
  ],
};

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const homeMeta = buildHomeMetadata(locale);

  return {
    title: homeMeta.title,
    description: homeMeta.description,
    alternates: homeMeta.alternates,
    openGraph: homeMeta.openGraph,
    twitter: homeMeta.twitter,
    icons: {
      icon: [
        { url: "/images/logos/favicon/hala-icon-HG-16.png", sizes: "16x16", type: "image/png" },
        { url: "/images/logos/favicon/hala-icon-HG-32.png", sizes: "32x32", type: "image/png" },
      ],
      apple: "/images/logos/favicon/hala-icon-HG-180.png",
    },
  };
}

import { SupportedLanguage } from "@/i18n/translations";

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;

  if (!routing.locales.includes(locale as SupportedLanguage)) {
    notFound();
  }

  // Enable static rendering
  setRequestLocale(locale);

  const messages = await getMessages();
  const dir = locale === "ar" ? "rtl" : "ltr";
  const isArabic = locale === "ar";

  return (
    <html
      lang={locale}
      dir={dir}
      className="overflow-x-clip"
      suppressHydrationWarning
    >
      <body
        className={`${
          isArabic
            ? `${cairo.variable} ${cairo.className} font-cairo text-[15px] leading-relaxed`
            : `${outfit.variable} ${outfit.className} font-outfit`
        } dark:bg-gray-900 antialiased overflow-x-clip min-h-screen`}
      >
        <NextIntlClientProvider messages={messages} locale={locale}>
          <LanguageProvider initialLocale={locale as SupportedLanguage}>
            <ThemeProvider>
              <AuthProvider>
                <SidebarProvider>{children}</SidebarProvider>
              </AuthProvider>
            </ThemeProvider>
          </LanguageProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
