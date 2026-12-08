import type { Metadata } from "next";
import React, { Suspense } from "react";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { AdminStatsDashboardClient } from "@/components/admin/stats/AdminStatsDashboardClient";
import { WidgetSkeleton } from "@/components/admin/stats/WidgetCard";

export const metadata: Metadata = {
  title: "Booths Admin Dashboard",
  description: "Booths Platform Operational & Content Statistics Dashboard",
};

function DashboardFallback() {
  return (
    <div className="space-y-6">
      <WidgetSkeleton heightClass="h-[88px]" />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <WidgetSkeleton heightClass="h-[156px]" />
        <WidgetSkeleton heightClass="h-[156px]" />
        <WidgetSkeleton heightClass="h-[156px]" />
        <WidgetSkeleton heightClass="h-[156px]" />
      </div>
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <WidgetSkeleton heightClass="h-[340px]" className="xl:col-span-7" />
        <WidgetSkeleton heightClass="h-[340px]" className="xl:col-span-5" />
      </div>
    </div>
  );
}

export default function AdminDashboard() {
  return (
    <AuthGuard requiredPermission="Permissions.Statistics.Read">
      <Suspense fallback={<DashboardFallback />}>
        <AdminStatsDashboardClient />
      </Suspense>
    </AuthGuard>
  );
}
