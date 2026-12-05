"use client";

import React, { useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { useLanguage } from "@/context/LanguageContext";
import { Link } from "@/i18n/routing";
import { resolveMediaUrl } from "@/lib/api/admin/media";
import { Dropdown } from "../ui/dropdown/Dropdown";

export default function UserDropdown() {
  const [isOpen, setIsOpen] = useState(false);
  const [imgError, setImgError] = useState(false);
  const { user, logout, logoutAll } = useAuth();
  const { language } = useLanguage();

  const labels = {
    ar: {
      adminFallback: "المسؤول",
      myProfile: "ملفي الشخصي",
      security: "الأمان",
      logout: "تسجيل الخروج",
      logoutAll: "تسجيل الخروج من كل الأجهزة",
    },
    en: {
      adminFallback: "Administrator",
      myProfile: "My profile",
      security: "Security",
      logout: "Logout",
      logoutAll: "Sign out all devices",
    },
    tr: {
      adminFallback: "Yönetici",
      myProfile: "Profilim",
      security: "Güvenlik",
      logout: "Çıkış Yap",
      logoutAll: "Tüm cihazlardan çıkış",
    },
  }[language] || {
    adminFallback: "Administrator",
    myProfile: "My profile",
    security: "Security",
    logout: "Logout",
    logoutAll: "Sign out all devices",
  };

  function toggleDropdown(e: React.MouseEvent<HTMLButtonElement, MouseEvent>) {
    e.stopPropagation();
    setIsOpen((prev) => !prev);
  }

  function closeDropdown() {
    setIsOpen(false);
  }

  const primaryRole = user?.roles?.[0] || "Viewer";
  const avatarSrc = !imgError && (user?.avatarThumbnailUrl || user?.avatarUrl)
    ? resolveMediaUrl(user?.avatarThumbnailUrl || user?.avatarUrl || "")
    : "";

  return (
    <div className="relative">
      <button
        onClick={toggleDropdown}
        className="flex items-center text-gray-700 dark:text-gray-400 dropdown-toggle gap-2.5 p-1 rounded-xl hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
      >
        <span className="flex items-center justify-center rounded-full h-9 w-9 overflow-hidden bg-brand-50 dark:bg-brand-950/60 text-brand-600 dark:text-brand-400 font-bold text-sm border border-brand-200 dark:border-brand-900/50 shrink-0">
          {avatarSrc ? (
            <img
              src={avatarSrc}
              alt={user?.fullName || labels.adminFallback}
              onError={() => setImgError(true)}
              className="h-full w-full object-cover"
            />
          ) : (
            user?.fullName?.charAt(0)?.toUpperCase() || "U"
          )}
        </span>

        <div className="hidden text-start md:block">
          <span className="block font-medium text-theme-sm text-gray-800 dark:text-gray-200 line-clamp-1">
            {user?.fullName || labels.adminFallback}
          </span>
          <span className="block text-theme-xs text-gray-400 dark:text-gray-500 font-normal">
            {primaryRole}
          </span>
        </div>

        <svg
          className={`stroke-gray-500 dark:stroke-gray-400 transition-transform duration-200 ${
            isOpen ? "rotate-180" : ""
          }`}
          width="16"
          height="16"
          viewBox="0 0 18 20"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M4.3125 8.65625L9 13.3437L13.6875 8.65625"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>

      <Dropdown
        isOpen={isOpen}
        onClose={closeDropdown}
        className="absolute right-0 rtl:right-auto rtl:left-0 mt-3 flex w-[260px] flex-col rounded-2xl border border-gray-200 bg-white p-3 shadow-theme-lg dark:border-gray-800 dark:bg-gray-900 z-9999"
      >
        <div className="px-2 py-1.5 border-b border-gray-100 dark:border-gray-800">
          <span className="block font-semibold text-gray-800 text-sm dark:text-gray-200">
            {user?.fullName || "المسؤول"}
          </span>
          <span className="mt-0.5 block text-xs text-gray-500 dark:text-gray-400 truncate">
            {user?.email}
          </span>
          <div className="mt-2 inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium bg-brand-50 text-brand-700 dark:bg-brand-950/40 dark:text-brand-300">
            {primaryRole}
          </div>
        </div>

        <ul className="flex flex-col gap-1 pt-2 pb-1">
          <li>
            <Link
              href="/admin/profile"
              onClick={closeDropdown}
              className="w-full flex items-center gap-2.5 px-3 py-2 text-sm text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-xl transition-colors font-medium text-start"
            >
              <svg className="w-4 h-4 text-gray-500 dark:text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
              </svg>
              {labels.myProfile}
            </Link>
          </li>
          <li>
            <Link
              href="/admin/profile?tab=security"
              onClick={closeDropdown}
              className="w-full flex items-center gap-2.5 px-3 py-2 text-sm text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-xl transition-colors font-medium text-start"
            >
              <svg className="w-4 h-4 text-gray-500 dark:text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
              </svg>
              {labels.security}
            </Link>
          </li>
          <li className="border-t border-gray-100 dark:border-gray-800 mt-1 pt-1">
            <button
              onClick={() => {
                closeDropdown();
                logout();
              }}
              className="w-full flex items-center gap-2.5 px-3 py-2 text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 rounded-xl transition-colors font-medium text-start"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
              </svg>
              {labels.logout}
            </button>
          </li>
          <li>
            <button
              onClick={() => {
                closeDropdown();
                logoutAll();
              }}
              className="w-full flex items-center gap-2.5 px-3 py-2 text-xs text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-xl transition-colors text-start"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
              </svg>
              إنهاء كافة الجلسات النشطة
            </button>
          </li>
        </ul>
      </Dropdown>
    </div>
  );
}
