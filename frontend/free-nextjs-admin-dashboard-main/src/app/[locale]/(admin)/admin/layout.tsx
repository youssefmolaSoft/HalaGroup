"use client";

import { useSidebar } from "@/context/SidebarContext";
import { useLanguage } from "@/context/LanguageContext";
import { AuthGuard } from "@/components/auth/AuthGuard";
import AppHeader from "@/layout/AppHeader";
import AppSidebar from "@/layout/AppSidebar";
import Backdrop from "@/layout/Backdrop";
import React from "react";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { isExpanded, isHovered, isMobileOpen } = useSidebar();
  const { dir, language } = useLanguage();
  const isRtl = dir === "rtl" || language === "ar";

  // Dynamic class for main content margin based on sidebar state and RTL direction
  const mainContentMargin = isMobileOpen
    ? isRtl ? "mr-0 ml-0" : "ml-0 mr-0"
    : isExpanded || isHovered
    ? isRtl ? "lg:mr-[290px] lg:ml-0" : "lg:ml-[290px] lg:mr-0"
    : isRtl ? "lg:mr-[90px] lg:ml-0" : "lg:ml-[90px] lg:mr-0";

  return (
    <AuthGuard>
      <div className="min-h-screen xl:flex">
        {/* Sidebar and Backdrop */}
        <AppSidebar />
        <Backdrop />
        {/* Main Content Area */}
        <div
          className={`flex-1 transition-all duration-300 ease-in-out ${mainContentMargin}`}
        >
          {/* Header */}
          <AppHeader />
          {/* Page Content */}
          <div className="p-4 mx-auto max-w-(--breakpoint-2xl) md:p-6">{children}</div>
        </div>
      </div>
    </AuthGuard>
  );
}
