import type { Metadata } from "next";
import { Outfit, Cairo } from "next/font/google";
import { notFound } from "next/navigation";
import { getMessages, setRequestLocale } from "next-intl/server";
import { NextIntlClientProvider } from "next-intl";
import { routing } from "@/i18n/routing";

import "@/app/globals.css";
import { SidebarProvider } from "@/context/SidebarContext";
import { ThemeProvider } from "@/context/ThemeContext";
import { LanguageProvider } from "@/context/LanguageContext";
import { AuthProvider } from "@/context/AuthContext";

const outfit = Outfit({
  subsets: ["latin"],
  variable: "--font-outfit",
  display: "swap",
});

const cairo = Cairo({
  subsets: ["arabic", "latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-cairo",
  display: "swap",
});

export const metadata: Metadata = {
  title: "هلا جروب - إكسبو | بوابتك إلى أهم المعارض الدولية في تركيا",
  description:
    "ننظم مشاركتك من الفكرة حتى التنفيذ: حجز الجناح وتصميمه، دعوات الزوار، الوفود التجارية ولقاءات B2B مع المصنّعين والمورّدين الأتراك.",
  icons: {
    icon: "/images/logos/favicon/favicon.ico",
    shortcut: "/images/logos/favicon/hala-icon-HG-32.png",
    apple: "/images/logos/favicon/hala-icon-HG-180.png",
  },
};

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
  const activeFont = isArabic ? cairo : outfit;

  return (
    <html
      lang={locale}
      dir={dir}
      className={`${outfit.variable} ${cairo.variable} overflow-x-clip`}
      suppressHydrationWarning
    >
      <body
        className={`${activeFont.className} ${
          isArabic ? "font-cairo text-[15px] leading-relaxed" : "font-outfit"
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
