"use client";

import React from "react";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { ServicePageEditor } from "@/components/admin/service-pages/ServicePageEditor";

export default function NewServicePage() {
  return (
    <AuthGuard requiredPermission="Permissions.ServicePages.Write">
      <ServicePageEditor />
    </AuthGuard>
  );
}
