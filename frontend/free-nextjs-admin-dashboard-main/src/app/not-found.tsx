import type { Metadata } from "next";
import { Cairo } from "next/font/google";
import React from "react";
import "@/app/globals.css";
import { BrandedNotFoundView } from "@/components/common/BrandedNotFoundView";

const cairo = Cairo({
  subsets: ["arabic", "latin"],
  display: "swap",
  adjustFontFallback: true,
  variable: "--next-font-cairo",
});

export const metadata: Metadata = {
  title: "404 — الصفحة غير موجودة | هلا جروب",
  robots: { index: false, follow: false },
};

export default function RootNotFound() {
  return (
    <html lang="ar" dir="rtl" suppressHydrationWarning>
      <body className={`${cairo.variable} ${cairo.className} font-cairo antialiased min-h-screen`}>
        <BrandedNotFoundView locale="ar" />
      </body>
    </html>
  );
}
