"use client";

import React, { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { ServicePageEditor } from "@/components/admin/service-pages/ServicePageEditor";
import { AdminServicePageDetailDto, getAdminServicePageById } from "@/lib/api/servicePages";

export default function EditServicePage() {
  const params = useParams();
  const id = String(params?.id || "");
  const [data, setData] = useState<AdminServicePageDetailDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    getAdminServicePageById(id)
      .then((res) => setData(res))
      .catch((err) => setError(err instanceof Error ? err.message : "Failed to load service page."))
      .finally(() => setLoading(false));
  }, [id]);

  return (
    <AuthGuard requiredPermission="Permissions.ServicePages.Read">
      {loading ? (
        <div className="p-8 text-center text-sm text-gray-500">Loading...</div>
      ) : error || !data ? (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error || "Service page not found."}
        </div>
      ) : (
        <ServicePageEditor initialData={data} />
      )}
    </AuthGuard>
  );
}
