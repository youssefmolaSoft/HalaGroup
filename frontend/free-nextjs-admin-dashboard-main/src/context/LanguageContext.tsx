"use client";

import React, { createContext, useContext } from "react";
import { useLocale } from "next-intl";
import { usePathname, useRouter } from "@/i18n/routing";
import { SupportedLanguage, Translations, translations } from "@/i18n/translations";

interface LanguageContextType {
  language: SupportedLanguage;
  setLanguage: (lang: SupportedLanguage) => void;
  dir: "rtl" | "ltr";
  t: Translations;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export const LanguageProvider: React.FC<{
  children: React.ReactNode;
  initialLocale?: SupportedLanguage;
}> = ({ children, initialLocale }) => {
  let currentLocale: SupportedLanguage = "ar";
  try {
    const nextIntlLocale = useLocale();
    if (nextIntlLocale === "ar" || nextIntlLocale === "en" || nextIntlLocale === "tr") {
      currentLocale = nextIntlLocale;
    }
  } catch {
    if (initialLocale) {
      currentLocale = initialLocale;
    }
  }

  const router = useRouter();
  const pathname = usePathname();

  const setLanguage = (lang: SupportedLanguage) => {
    try {
      if (typeof document !== "undefined") {
        document.cookie = `NEXT_LOCALE=${lang}; path=/; max-age=31536000; SameSite=Lax`;
      }
      router.replace(pathname, { locale: lang });
    } catch {
      // Fallback
      window.location.href = lang === "ar" ? "/" : `/${lang}`;
    }
  };

  const dir: "rtl" | "ltr" = currentLocale === "ar" ? "rtl" : "ltr";
  const t = translations[currentLocale] || translations.ar;

  return (
    <LanguageContext.Provider
      value={{
        language: currentLocale,
        setLanguage,
        dir,
        t,
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = (): LanguageContextType => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error("useLanguage must be used within a LanguageProvider");
  }
  return context;
};
