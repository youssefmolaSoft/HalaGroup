import type { Metadata } from "next";
import React from "react";
import { getLocale } from "next-intl/server";
import { BrandedNotFoundView } from "@/components/common/BrandedNotFoundView";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default async function NotFound() {
  const locale = await getLocale().catch(() => "ar");
  return <BrandedNotFoundView locale={locale} />;
}
