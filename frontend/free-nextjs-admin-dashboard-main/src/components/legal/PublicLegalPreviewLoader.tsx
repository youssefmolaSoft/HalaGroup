"use client";

import React, { useEffect, useState } from "react";
import { Link } from "@/i18n/routing";
import { useAuth } from "@/context/AuthContext";
import { getAdminLegalPagePreview, PublicLegalPageDetailDto } from "@/lib/api/legalPages";
import { PublicLegalPageClient } from "@/components/legal/PublicLegalPageClient";
import arMessages from "../../../messages/ar.json";
import enMessages from "../../../messages/en.json";
import trMessages from "../../../messages/tr.json";
import { resolveRegistrationLocale } from "@/lib/utils/whatsappRegistration";

const MESSAGES_MAP = {
  ar: arMessages.legalPages,
  en: enMessages.legalPages,
  tr: trMessages.legalPages,
};

interface PublicLegalPreviewLoaderProps {
  draftId: string;
  locale: string;
}

export const PublicLegalPreviewLoader: React.FC<PublicLegalPreviewLoaderProps> = ({
  draftId,
  locale,
}) => {
  const { isAuthenticated, isLoading: authLoading, hasPermission } = useAuth();
  const activeLoc = resolveRegistrationLocale(locale);
  const msg = MESSAGES_MAP[activeLoc];
  const dir: "rtl" | "ltr" = activeLoc === "ar" ? "rtl" : "ltr";

  const [data, setData] = useState<PublicLegalPageDetailDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const canPreview = isAuthenticated && hasPermission("Permissions.LegalPages.Read");

  useEffect(() => {
    if (authLoading) return;
    if (!canPreview) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    getAdminLegalPagePreview(draftId, activeLoc)
      .then((res) => setData(res))
      .catch((err) => setError(err instanceof Error ? err.message : "Preview not available."))
      .finally(() => setLoading(false));
  }, [activeLoc, authLoading, canPreview, draftId]);

  if (authLoading || loading) {
    return (
      <div dir={dir} className="max-w-4xl mx-auto px-4 py-16 space-y-4">
        <div className="h-8 w-64 rounded-lg bg-gray-200 dark:bg-gray-800 animate-pulse" />
        <div className="h-4 w-40 rounded bg-gray-100 dark:bg-gray-800/70 animate-pulse" />
        <div className="h-48 w-full rounded-2xl bg-gray-100 dark:bg-gray-800/60 animate-pulse mt-6" />
      </div>
    );
  }

  if (!canPreview) {
    return (
      <div dir={dir} className="max-w-xl mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
          {msg.unauthorizedTitle}
        </h1>
        <p className="text-sm text-gray-500 dark:text-gray-400">{msg.unauthorizedDesc}</p>
        <Link
          href="/"
          className="inline-flex items-center justify-center rounded-xl bg-brand-600 hover:bg-brand-700 px-5 py-2.5 text-sm font-semibold text-white"
        >
          {msg.backHome}
        </Link>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div dir={dir} className="max-w-xl mx-auto px-4 py-20 text-center space-y-4">
        <p className="text-sm text-red-600 dark:text-red-400">{error || "Not found."}</p>
        <Link
          href="/admin/pages/legal"
          className="inline-flex items-center justify-center rounded-xl border border-gray-300 dark:border-gray-700 px-4 py-2 text-xs font-semibold"
        >
          {msg.title}
        </Link>
      </div>
    );
  }

  return <PublicLegalPageClient data={data} locale={activeLoc} isPreview />;
};
