"use client";

import React, { useEffect, useState } from "react";
import { useLanguage } from "@/context/LanguageContext";
import { usePathname } from "@/i18n/routing";

export const FloatingWhatsAppButton: React.FC<{
  whatsAppNumber?: string | null;
}> = ({ whatsAppNumber }) => {
  const { language } = useLanguage();
  const pathname = usePathname();
  const [sheetOpen, setSheetOpen] = useState(false);

  useEffect(() => {
    const sync = () => {
      setSheetOpen(document.documentElement.dataset.filterSheetOpen === "true");
    };
    sync();
    window.addEventListener("filter-sheet-change", sync);
    return () => window.removeEventListener("filter-sheet-change", sync);
  }, []);

  if (!whatsAppNumber || sheetOpen) return null;

  // Lift above the mobile sticky registration bar when viewing an exhibition/conference detail page
  const isEventDetailPage = /^\/(exhibitions|conferences)\/[^/]+$/.test(pathname || "");
  const isListingPage = /^\/(exhibitions|conferences)\/?$/.test(pathname || "");

  const label =
    language === "ar"
      ? "تواصل عبر واتساب"
      : language === "tr"
      ? "WhatsApp ile İletişim"
      : "Chat on WhatsApp";

  const positionClass = isEventDetailPage
    ? "bottom-24 end-5 w-12 h-12"
    : isListingPage
    ? "bottom-[calc(1rem+env(safe-area-inset-bottom))] end-3 w-11 h-11"
    : "bottom-[calc(1.25rem+env(safe-area-inset-bottom))] end-5 w-12 h-12";

  return (
    <a
      href={`https://wa.me/${whatsAppNumber}`}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={label}
      title={label}
      className={`md:hidden fixed ${positionClass} z-40 min-w-[44px] min-h-[44px] rounded-full bg-emerald-500 hover:bg-emerald-600 text-white shadow-lg shadow-emerald-600/30 flex items-center justify-center transition-transform active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400`}
    >
      <svg className={isListingPage ? "w-5 h-5" : "w-6 h-6"} fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M12.031 2c-5.516 0-9.969 4.453-9.969 9.969 0 1.766.469 3.484 1.344 5l-1.406 5.156 5.281-1.375a9.927 9.927 0 004.75 1.219c5.516 0 9.969-4.453 9.969-9.969S17.547 2 12.031 2zm5.813 14.125c-.25.703-1.438 1.344-2 1.422-.516.078-1.172.109-1.891-.125-.438-.141-1-.328-1.719-.641-3.016-1.313-4.984-4.359-5.141-4.563-.156-.203-1.234-1.641-1.234-3.125s.781-2.219 1.063-2.516c.281-.297.609-.375.813-.375.203 0 .406 0 .578.016.188.016.438-.078.688.516.25.609.859 2.094.938 2.25.078.156.125.344.031.547-.094.203-.141.328-.297.5-.156.172-.313.391-.453.516-.156.141-.313.297-.141.594.172.297.766 1.266 1.656 2.047 1.141 1.016 2.094 1.328 2.391 1.484.297.156.469.125.641-.078.172-.203.75-.875.953-1.172.203-.297.406-.25.672-.156.266.094 1.703.813 1.984.953.281.141.484.219.547.344.063.125.063.719-.188 1.422z" />
      </svg>
    </a>
  );
};
