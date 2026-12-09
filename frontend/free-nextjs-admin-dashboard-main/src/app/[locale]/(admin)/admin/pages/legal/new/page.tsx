"use client";

import React from "react";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { LegalPageEditor } from "@/components/admin/legal-pages/LegalPageEditor";

export default function NewLegalPage() {
  return (
    <AuthGuard requiredPermission="Permissions.LegalPages.Write">
      <LegalPageEditor />
    </AuthGuard>
  );
}
