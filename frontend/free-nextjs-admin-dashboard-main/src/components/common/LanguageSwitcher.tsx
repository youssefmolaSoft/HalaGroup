"use client";

import React, { useState, useRef, useEffect } from "react";
import { useLanguage } from "@/context/LanguageContext";
import { SupportedLanguage } from "@/i18n/translations";

const languages: { code: SupportedLanguage; label: string; flagSrc: string; isDefault?: boolean }[] = [
  { code: "ar", label: "العربية", flagSrc: "/images/flags/sa.svg", isDefault: true },
  { code: "en", label: "English", flagSrc: "/images/flags/us.svg" },
  { code: "tr", label: "Türkçe", flagSrc: "/images/flags/tr.svg" },
];

export const LanguageSwitcher: React.FC = () => {
  const { language, setLanguage, dir } = useLanguage();
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const currentLang = languages.find((l) => l.code === language) || languages[0];

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        aria-expanded={isOpen}
        aria-haspopup="listbox"
        className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-lg hover:bg-gray-200/60 dark:hover:bg-gray-800 text-gray-700 dark:text-gray-300 transition-colors cursor-pointer select-none"
      >
        {/* Active Language Flag */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={currentLang.flagSrc}
          alt=""
          width={18}
          height={12}
          className="w-[18px] h-3 rounded-[2px] object-cover ring-1 ring-black/10 dark:ring-white/15 shrink-0"
        />

        <span>{currentLang.label}</span>

        <svg
          className={`w-3 h-3 text-gray-400 transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {isOpen && (
        <div
          className={`absolute top-full mt-1.5 z-50 min-w-[130px] bg-white dark:bg-[#18191c] rounded-xl border border-gray-200 dark:border-gray-800 shadow-xl py-1 text-xs font-medium overflow-hidden ${
            dir === "rtl" ? "start-0" : "end-0"
          }`}
        >
          {languages.map((lang) => (
            <button
              key={lang.code}
              type="button"
              onClick={() => {
                setLanguage(lang.code);
                setIsOpen(false);
              }}
              className={`w-full flex items-center justify-between px-3 py-2 text-start transition-colors cursor-pointer ${
                language === lang.code
                  ? "bg-brand-50 text-brand-600 dark:bg-brand-950/60 dark:text-brand-400 font-bold"
                  : "text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800"
              }`}
            >
              <div className="flex items-center gap-2.5">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={lang.flagSrc}
                  alt=""
                  width={18}
                  height={12}
                  className="w-[18px] h-3 rounded-[2px] object-cover ring-1 ring-black/10 dark:ring-white/15 shrink-0"
                />
                <span>{lang.label}</span>
                {lang.isDefault && (
                  <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400">
                    {language === "ar" ? "الأساسية" : language === "tr" ? "Varsayılan" : "Default"}
                  </span>
                )}
              </div>
              {language === lang.code && (
                <svg className="w-3.5 h-3.5 text-brand-500" fill="currentColor" viewBox="0 0 20 20">
                  <path
                    fillRule="evenodd"
                    d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                    clipRule="evenodd"
                  />
                </svg>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
