"use client";

import React, { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { LegalPageEditor } from "@/components/admin/legal-pages/LegalPageEditor";
import { AdminLegalPageDetailDto, getAdminLegalPageById } from "@/lib/api/legalPages";
import { useLanguage } from "@/context/LanguageContext";

export default function EditLegalPage() {
  const params = useParams();
  const { language } = useLanguage();
  const id = String(params?.id || "");

  const [data, setData] = useState<AdminLegalPageDetailDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    setError(null);
    getAdminLegalPageById(id, language)
      .then((res) => setData(res))
      .catch((err) =>
        setError(
          err instanceof Error
            ? err.message
            : language === "ar"
              ? "فشل تحميل الصفحة القانونية."
              : "Failed to load legal page."
        )
      )
      .finally(() => setLoading(false));
  }, [id, language]);

  return (
    <AuthGuard requiredPermission="Permissions.LegalPages.Read">
      {loading ? (
        <div className="p-8 text-center text-sm text-gray-500">
          {language === "ar" ? "جاري التحميل..." : "Loading..."}
        </div>
      ) : error || !data ? (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-800/40 dark:bg-red-950/30 dark:text-red-300">
          {error || (language === "ar" ? "الصفحة القانونية غير موجودة." : "Legal page not found.")}
        </div>
      ) : (
        <LegalPageEditor initialData={data} />
      )}
    </AuthGuard>
  );
}
