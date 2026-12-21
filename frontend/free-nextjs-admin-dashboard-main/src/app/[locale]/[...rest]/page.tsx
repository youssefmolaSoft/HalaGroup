import type { Metadata } from "next";
import { notFound } from "next/navigation";

const TITLES: Record<string, string> = {
  ar: "404 — الصفحة غير موجودة | هلا جروب",
  en: "404 — Page Not Found | Hala Group",
  tr: "404 — Sayfa Bulunamadı | Hala Group",
};

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  return {
    title: TITLES[locale] || TITLES.ar,
    robots: { index: false, follow: false },
  };
}

export default function CatchAllNotFoundPage() {
  notFound();
}
