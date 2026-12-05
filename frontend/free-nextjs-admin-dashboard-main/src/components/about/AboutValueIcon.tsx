import React from "react";

export type AboutIconKey =
  | "award"
  | "compass"
  | "shield"
  | "handshake"
  | "lightbulb"
  | "globe"
  | "users"
  | "sparkles";

export const ABOUT_ICON_OPTIONS: {
  key: AboutIconKey;
  labels: { ar: string; en: string; tr: string };
}[] = [
  { key: "award", labels: { ar: "التميز والجودة", en: "Excellence", tr: "Mükemmellik" } },
  { key: "compass", labels: { ar: "التوجيه والرؤية", en: "Direction", tr: "Yönlendirme" } },
  { key: "shield", labels: { ar: "الموثوقية والأمان", en: "Trust & Integrity", tr: "Güvenilirlik" } },
  { key: "handshake", labels: { ar: "الشراكة", en: "Partnership", tr: "İş Birliği" } },
  { key: "lightbulb", labels: { ar: "الابتكار", en: "Innovation", tr: "Yenilikçilik" } },
  { key: "globe", labels: { ar: "العالمية", en: "Global Reach", tr: "Küresel Erişim" } },
  { key: "users", labels: { ar: "التركيز على العملاء", en: "Client Focus", tr: "Müşteri Odaklılık" } },
  { key: "sparkles", labels: { ar: "الإبداع", en: "Creativity", tr: "Yaratıcılık" } },
];

export const AboutValueIcon: React.FC<{
  iconKey?: string | null;
  className?: string;
}> = ({ iconKey, className = "w-5 h-5" }) => {
  switch (iconKey) {
    case "compass":
      return (
        <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M12 21a9 9 0 100-18 9 9 0 000 18z" />
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M15.5 8.5l-2.2 5.2-5.2 2.2 2.2-5.2 5.2-2.2z" />
        </svg>
      );
    case "shield":
      return (
        <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M12 3l7 3v5c0 4.5-3 8.5-7 10-4-1.5-7-5.5-7-10V6l7-3z" />
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M9.5 12l1.8 1.8 3.7-3.8" />
        </svg>
      );
    case "handshake":
      return (
        <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M7 11l4-4a2.8 2.8 0 014 0l2 2m-10 2l-3 3m13-5l3 3M9 17l-2-2m6 2l2-2m-4 4l1.5-1.5" />
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M3 10l4 4m14-4l-4 4" />
        </svg>
      );
    case "lightbulb":
      return (
        <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
        </svg>
      );
    case "globe":
      return (
        <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M12 21a9 9 0 100-18 9 9 0 000 18z" />
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M3.6 9h16.8M3.6 15h16.8M12 3a13.5 13.5 0 010 18M12 3a13.5 13.5 0 000 18" />
        </svg>
      );
    case "users":
      return (
        <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
        </svg>
      );
    case "sparkles":
      return (
        <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />
        </svg>
      );
    case "award":
    default:
      return (
        <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M12 15a5 5 0 100-10 5 5 0 000 10z" />
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M8.5 14l-1.5 7 5-2.5 5 2.5-1.5-7" />
        </svg>
      );
  }
};
