"use client";
import React, { useCallback } from "react";
import { Link } from "@/i18n/routing";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useSidebar } from "../context/SidebarContext";
import { useLanguage } from "@/context/LanguageContext";
import {
  GridIcon,
  CalenderIcon,
  BoxIcon,
  FolderIcon,
  GroupIcon,
  PageIcon,
  HorizontaLDots,
} from "../icons/index";
import { useAuth } from "@/context/AuthContext";

type NavItem = {
  name: string;
  icon: React.ReactNode;
  path: string;
  requiredPermission?: string;
  labels: { ar: string; en: string; tr: string };
};

const navItems: NavItem[] = [
  {
    icon: <GridIcon />,
    name: "Dashboard",
    path: "/admin",
    labels: {
      ar: "لوحة التحكم والإحصائيات",
      en: "Dashboard & Statistics",
      tr: "Kontrol Paneli ve İstatistikler",
    },
    requiredPermission: "Permissions.Statistics.Read",
  },
  {
    icon: <CalenderIcon />,
    name: "Exhibitions",
    path: "/admin/exhibitions",
    labels: { ar: "إدارة المعارض", en: "Exhibitions", tr: "Fuarlar" },
  },
  {
    icon: <CalenderIcon />,
    name: "Conferences",
    path: "/admin/conferences",
    labels: { ar: "إدارة المؤتمرات", en: "Conferences", tr: "Konferanslar" },
  },
  {
    icon: <BoxIcon />,
    name: "Venues",
    path: "/admin/venues",
    labels: { ar: "أماكن المعارض", en: "Venues", tr: "Fuar Merkezleri" },
  },
  {
    icon: <FolderIcon />,
    name: "Sectors",
    path: "/admin/sectors",
    labels: { ar: "القطاعات والتصنيفات", en: "Sectors", tr: "Sektörler" },
  },
  {
    icon: <BoxIcon />,
    name: "VisitorServices",
    path: "/admin/visitor-services",
    requiredPermission: "Permissions.VisitorServices.Manage",
    labels: { ar: "برنامج الزوار الدوليين", en: "Visitor Services", tr: "Ziyaretçi Hizmetleri" },
  },
  {
    icon: <PageIcon />,
    name: "SiteContent",
    path: "/admin/site-content",
    requiredPermission: "Permissions.SiteContent.Manage",
    labels: { ar: "محتوى الرئيسية (Hero)", en: "Site Content", tr: "Ana Sayfa İçeriği" },
  },
  {
    icon: <PageIcon />,
    name: "LegalPages",
    path: "/admin/pages/legal",
    requiredPermission: "Permissions.LegalPages.Read",
    labels: { ar: "الصفحات القانونية", en: "Legal Pages", tr: "Yasal Sayfalar" },
  },
  {
    icon: <PageIcon />,
    name: "AboutPage",
    path: "/admin/pages/about",
    requiredPermission: "Permissions.AboutPage.Manage",
    labels: { ar: "صفحة من نحن", en: "About Page", tr: "Hakkımızda Sayfası" },
  },
  {
    icon: <PageIcon />,
    name: "ServicePages",
    path: "/admin/pages/services",
    requiredPermission: "Permissions.ServicePages.Read",
    labels: { ar: "صفحات الخدمات", en: "Service Pages", tr: "Hizmet Sayfaları" },
  },
  {
    icon: <PageIcon />,
    name: "SiteSettings",
    path: "/admin/settings",
    requiredPermission: "Permissions.SiteSettings.Manage",
    labels: { ar: "إعدادات الموقع", en: "Site Settings", tr: "Site Ayarları" },
  },
  {
    icon: <GroupIcon />,
    name: "Users",
    path: "/admin/users",
    requiredPermission: "Permissions.Users.Read",
    labels: { ar: "إدارة المستخدمين", en: "Users & Team", tr: "Kullanıcılar" },
  },
];

const AppSidebar: React.FC = () => {
  const { isExpanded, isMobileOpen, isHovered, setIsHovered } = useSidebar();
  const { language, dir } = useLanguage();
  const { hasPermission } = useAuth();
  const isRtl = dir === "rtl" || language === "ar";
  const pathname = usePathname();

  // Filter items based on user's granted permissions
  const visibleNavItems = navItems.filter(
    (nav) => !nav.requiredPermission || hasPermission(nav.requiredPermission)
  );

  const siteLabel =
    language === "ar"
      ? "الموقع الرئيسي (User Site)"
      : language === "tr"
      ? "Ana Siteye Dön"
      : "Main Website (User Site)";

  const isActive = useCallback(
    (path: string) => {
      if (path === "/admin") {
        return pathname === "/admin" || pathname.endsWith("/admin");
      }
      return pathname.includes(path);
    },
    [pathname]
  );

  return (
    <aside
      className={`fixed mt-16 flex flex-col lg:mt-0 top-0 px-5 bg-white dark:bg-gray-900 dark:border-gray-800 text-gray-900 h-screen transition-all duration-300 ease-in-out z-50 
        ${isRtl ? "right-0 border-l" : "left-0 border-r"} border-gray-200
        ${
          isExpanded || isMobileOpen
            ? "w-[290px]"
            : isHovered
            ? "w-[290px]"
            : "w-[90px]"
        }
        ${
          isMobileOpen 
            ? "translate-x-0" 
            : isRtl 
            ? "translate-x-full" 
            : "-translate-x-full"
        }
        lg:translate-x-0`}
      onMouseEnter={() => !isExpanded && setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* Brand / Logo */}
      <div
        className={`py-8 flex ${
          !isExpanded && !isHovered ? "lg:justify-center" : "justify-start"
        }`}
      >
        <Link href="/admin">
          {isExpanded || isHovered || isMobileOpen ? (
            <div className="flex items-center gap-2">
              <Image
                className="dark:hidden h-10 w-auto object-contain"
                src="/images/logos/light/hala-logo.webp"
                alt="Booths Logo"
                width={160}
                height={40}
                priority
              />
              <Image
                className="hidden dark:block h-10 w-auto object-contain"
                src="/images/logos/dark/hala-logo-dark.webp"
                alt="Booths Logo"
                width={160}
                height={40}
                priority
              />
            </div>
          ) : (
            <div className="flex items-center justify-center">
              <Image
                className="dark:hidden size-8 object-contain"
                src="/images/logos/light/hala-icon-HG-192.png"
                alt="Booths Logo"
                width={32}
                height={32}
                priority
              />
              <Image
                className="hidden dark:block size-8 object-contain"
                src="/images/logos/dark/hala-icon-HG-dark-192.png"
                alt="Booths Logo"
                width={32}
                height={32}
                priority
              />
            </div>
          )}
        </Link>
      </div>

      {/* Navigation */}
      <div className="flex flex-col flex-1 justify-between overflow-y-auto duration-300 ease-linear no-scrollbar">
        <nav className="mb-6">
          <div className="flex flex-col gap-4">
            <div>
              <h2
                className={`mb-4 text-xs uppercase flex leading-[20px] text-gray-400 ${
                  !isExpanded && !isHovered
                    ? "lg:justify-center"
                    : "justify-start"
                }`}
              >
                {isExpanded || isHovered || isMobileOpen ? (
                  isRtl ? "القائمة" : language === "tr" ? "Menü" : "Menu"
                ) : (
                  <HorizontaLDots />
                )}
              </h2>
              <ul className="flex flex-col gap-2">
                {visibleNavItems.map((nav) => (
                  <li key={nav.name}>
                    <Link
                      href={nav.path}
                      className={`menu-item group ${
                        isActive(nav.path)
                          ? "menu-item-active"
                          : "menu-item-inactive"
                      }`}
                    >
                      <span
                        className={`${
                          isActive(nav.path)
                            ? "menu-item-icon-active"
                            : "menu-item-icon-inactive"
                        }`}
                      >
                        {nav.icon}
                      </span>
                      {(isExpanded || isHovered || isMobileOpen) && (
                        <span className="menu-item-text">
                          {nav.labels[language as "ar" | "en" | "tr"] || nav.labels.ar}
                        </span>
                      )}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </nav>

        {/* Link back to Main Website for Normal Users */}
        <div className="pb-6">
          <Link
            href="/"
            className="flex items-center gap-3 px-3 py-2.5 text-sm font-medium text-gray-600 rounded-lg dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
          >
            <svg
              className={`w-5 h-5 shrink-0 transition-transform ${isRtl ? "rotate-180" : ""}`}
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M10 19l-7-7m0 0l7-7m-7 7h18"
              />
            </svg>
            {(isExpanded || isHovered || isMobileOpen) && (
              <span>{siteLabel}</span>
            )}
          </Link>
        </div>
      </div>
    </aside>
  );
};

export default AppSidebar;
