import React from "react";

export type SocialPlatform =
  | "Facebook"
  | "Instagram"
  | "LinkedIn"
  | "YouTube"
  | "X"
  | "TikTok"
  | "Snapchat"
  | "Telegram"
  | "Pinterest";

export const SOCIAL_PLATFORM_META: {
  platform: SocialPlatform;
  placeholder: string;
  labels: { ar: string; en: string; tr: string };
}[] = [
  { platform: "Instagram", placeholder: "https://instagram.com/...", labels: { ar: "إنستغرام", en: "Instagram", tr: "Instagram" } },
  { platform: "Facebook", placeholder: "https://facebook.com/...", labels: { ar: "فيسبوك", en: "Facebook", tr: "Facebook" } },
  { platform: "LinkedIn", placeholder: "https://linkedin.com/company/...", labels: { ar: "لينكدإن", en: "LinkedIn", tr: "LinkedIn" } },
  { platform: "YouTube", placeholder: "https://youtube.com/@...", labels: { ar: "يوتيوب", en: "YouTube", tr: "YouTube" } },
  { platform: "X", placeholder: "https://x.com/...", labels: { ar: "إكس (تويتر)", en: "X (Twitter)", tr: "X (Twitter)" } },
  { platform: "TikTok", placeholder: "https://tiktok.com/@...", labels: { ar: "تيك توك", en: "TikTok", tr: "TikTok" } },
  { platform: "Snapchat", placeholder: "https://snapchat.com/add/...", labels: { ar: "سناب شات", en: "Snapchat", tr: "Snapchat" } },
  { platform: "Telegram", placeholder: "https://t.me/...", labels: { ar: "تيليجرام", en: "Telegram", tr: "Telegram" } },
  { platform: "Pinterest", placeholder: "https://pinterest.com/...", labels: { ar: "بنترست", en: "Pinterest", tr: "Pinterest" } },
];

export function getPlatformLabel(platform: SocialPlatform, locale: string = "ar"): string {
  const meta = SOCIAL_PLATFORM_META.find((m) => m.platform === platform);
  if (!meta) return platform;
  if (locale === "ar") return meta.labels.ar;
  if (locale === "tr") return meta.labels.tr;
  return meta.labels.en;
}

export const SocialPlatformIcon: React.FC<{
  platform: SocialPlatform | string;
  className?: string;
}> = ({ platform, className = "w-4 h-4" }) => {
  switch (platform) {
    case "Facebook":
      return (
        <svg className={className} fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M9 8h-3v4h3v12h5v-12h3.642l.358-4h-4v-1.667c0-.955.192-1.333 1.115-1.333h2.885v-5h-3.808c-3.596 0-5.192 1.583-5.192 4.615v3.385z" />
        </svg>
      );
    case "Instagram":
      return (
        <svg className={className} fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" />
        </svg>
      );
    case "LinkedIn":
      return (
        <svg className={className} fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M19 0h-14c-2.761 0-5 2.239-5 5v14c0 2.761 2.239 5 5 5h14c2.762 0 5-2.239 5-5v-14c0-2.761-2.238-5-5-5zm-11 19h-3v-11h3v11zm-1.5-12.268c-.966 0-1.75-.79-1.75-1.764s.784-1.764 1.75-1.764 1.75.79 1.75 1.764-.783 1.764-1.75 1.764zm13.5 12.268h-3v-5.604c0-3.368-4-3.113-4 0v5.604h-3v-11h3v1.765c1.396-2.586 7-2.777 7 2.476v6.759z" />
        </svg>
      );
    case "YouTube":
      return (
        <svg className={className} fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M23.498 6.186a3.016 3.016 0 00-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 00.502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 002.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 002.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
        </svg>
      );
    case "X":
      return (
        <svg className={className} fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
        </svg>
      );
    case "TikTok":
      return (
        <svg className={className} fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M19.59 6.69a4.83 4.83 0 01-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 01-5.2 1.74 2.89 2.89 0 012.31-4.64 2.93 2.93 0 01.88.13V9.4a6.84 6.84 0 00-1-.05A6.33 6.33 0 005 20.1a6.34 6.34 0 0010.86-4.43v-7a8.16 8.16 0 004.77 1.52v-3.4a4.85 4.85 0 01-1-.1z" />
        </svg>
      );
    case "Snapchat":
      return (
        <svg className={className} fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M12.206 2c3.52 0 5.565 2.094 5.565 5.412 0 .647-.082 1.41-.136 1.88.352.164.79.222 1.196.153.505-.086.993.26 1.076.762.083.502-.252.976-.748 1.064-.65.115-1.26.473-1.456.86-.143.285-.014.664.28 1.055.973 1.292 2.417 2.297 3.797 2.642.548.137.895.676.774 1.218-.108.487-.544.826-1.033.826a1.1 1.1 0 01-.247-.028c-1.084-.245-2.11-.105-2.615.357-.26.238-.42.633-.523 1.11-.138.64-.735 1.073-1.384.996-.762-.09-1.36-.33-2.01-.59-.596-.24-1.213-.487-2.167-.487s-1.571.247-2.167.486c-.65.261-1.248.501-2.01.591-.649.077-1.246-.355-1.384-.996-.103-.477-.263-.872-.523-1.11-.505-.462-1.531-.602-2.615-.357a1.1 1.1 0 01-.247.028c-.489 0-.925-.339-1.033-.826-.121-.542.226-1.081.774-1.218 1.38-.345 2.824-1.35 3.797-2.642.294-.391.423-.77.28-1.055-.196-.387-.806-.745-1.456-.86-.496-.088-.831-.562-.748-1.064.083-.502.57-.848 1.076-.762.406.069.844.011 1.196-.153-.054-.47-.136-1.233-.136-1.88C6.641 4.094 8.686 2 12.206 2z" />
        </svg>
      );
    case "Telegram":
      return (
        <svg className={className} fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M11.944 0A12 12 0 000 12a12 12 0 0012 12 12 12 0 0012-12A12 12 0 0012 0zm5.818 8.053l-1.976 9.313c-.145.658-.537.818-1.084.508l-3-2.21-1.447 1.394c-.16.16-.295.295-.605.295l.213-3.053 5.56-5.023c.242-.213-.054-.334-.373-.121l-6.871 4.326-2.962-.924c-.643-.204-.657-.643.136-.953l11.57-4.461c.537-.194 1.006.131.839.91z" />
        </svg>
      );
    case "Pinterest":
      return (
        <svg className={className} fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M12.017 0C5.396 0 .029 5.367.029 11.987c0 5.079 3.158 9.417 7.618 11.162-.105-.949-.199-2.403.041-3.439.219-.937 1.406-5.957 1.406-5.957s-.359-.72-.359-1.781c0-1.663.967-2.911 2.168-2.911 1.024 0 1.518.769 1.518 1.688 0 1.029-.653 2.567-.992 3.992-.285 1.193.6 2.165 1.775 2.165 2.128 0 3.768-2.245 3.768-5.487 0-2.861-2.063-4.869-5.008-4.869-3.41 0-5.409 2.562-5.409 5.199 0 1.033.394 2.143.889 2.741.099.12.112.225.085.345-.09.375-.293 1.199-.334 1.363-.053.225-.172.271-.401.165-1.495-.69-2.433-2.878-2.433-4.646 0-3.776 2.748-7.252 7.92-7.252 4.158 0 7.392 2.967 7.392 6.923 0 4.135-2.607 7.462-6.233 7.462-1.214 0-2.354-.629-2.758-1.379l-.749 2.848c-.269 1.045-1.004 2.352-1.498 3.146 1.123.345 2.306.535 3.55.535 6.607 0 11.985-5.365 11.985-11.987C23.97 5.39 18.592.026 11.985.026z" />
        </svg>
      );
    default:
      return null;
  }
};
