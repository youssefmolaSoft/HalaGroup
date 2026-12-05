"use client";

import React, { useEffect, useState, useCallback, useMemo } from "react";
import { useSearchParams } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { useLanguage } from "@/context/LanguageContext";
import { useTheme, ThemePreference } from "@/context/ThemeContext";
import { SupportedLanguage } from "@/i18n/translations";
import { FileUploadField } from "@/components/common/FileUploadField";
import { CustomSelect } from "@/components/form/CustomSelect";
import { ConfirmModal } from "@/components/ui/modal/ConfirmModal";
import { resolveMediaUrl } from "@/lib/api/admin/media";
import {
  ApiError,
  apiChangePassword,
  apiDeleteMyAvatar,
  apiGetMyActivity,
  apiGetMySessions,
  apiRevokeMySession,
  apiRevokeOtherSessions,
  apiUpdateMyPreferences,
  apiUpdateMyProfile,
  apiUploadMyAvatar,
} from "@/lib/api/auth";
import { UserActivity, UserSession } from "@/types/auth";

type ProfileTab = "profile" | "security" | "preferences";

const copy = {
  ar: {
    pageTitle: "ملفي الشخصي",
    pageSubtitle: "إدارة بيانات حسابك، الأمان والجلسات، وتفضيلات الواجهة",
    tabs: { profile: "الملف الشخصي", security: "الأمان", preferences: "التفضيلات" },
    avatarTitle: "الصورة الشخصية",
    avatarHelp: "JPG أو PNG أو WebP بحد أقصى 2 ميجابايت",
    removeAvatar: "إزالة الصورة",
    fullName: "الاسم الكامل",
    email: "البريد الإلكتروني",
    emailNote: "لا يمكن تغيير البريد الإلكتروني",
    phone: "رقم الهاتف",
    phonePlaceholder: "مثال: +966 50 123 4567",
    jobTitle: "المسمى الوظيفي",
    jobTitlePlaceholder: "مثال: مدير المعارض",
    saveProfile: "حفظ التغييرات",
    saving: "جاري الحفظ...",
    profileSaved: "تم تحديث البيانات الشخصية بنجاح.",
    avatarUpdated: "تم تحديث الصورة الشخصية بنجاح.",
    avatarRemoved: "تمت إزالة الصورة الشخصية.",
    accountInfo: "معلومات الحساب والصلاحيات",
    roles: "الأدوار",
    permissions: "الصلاحيات",
    showPermissions: "عرض الصلاحيات",
    hidePermissions: "إخفاء الصلاحيات",
    createdAt: "تاريخ إنشاء الحساب",
    lastLogin: "آخر تسجيل دخول",
    never: "غير متوفر",
    changePassword: "تغيير كلمة المرور",
    changePasswordDesc: "سيتم الإبقاء على جلستك الحالية وإنهاء جميع الجلسات الأخرى.",
    currentPassword: "كلمة المرور الحالية",
    newPassword: "كلمة المرور الجديدة",
    confirmPassword: "تأكيد كلمة المرور الجديدة",
    updatePassword: "تحديث كلمة المرور",
    passwordChanged: "تم تغيير كلمة المرور بنجاح وإنهاء الجلسات الأخرى.",
    passwordMismatch: "كلمة المرور الجديدة وتأكيدها غير متطابقتين.",
    rules: {
      length: "8 أحرف على الأقل",
      upper: "حرف كبير واحد على الأقل (A-Z)",
      lower: "حرف صغير واحد على الأقل (a-z)",
      digit: "رقم واحد على الأقل (0-9)",
      symbol: "رمز خاص واحد على الأقل (!@#$...)",
    },
    sessionsTitle: "الجلسات النشطة",
    sessionsDesc: "الأجهزة المسجل دخولها حالياً على حسابك",
    thisDevice: "هذا الجهاز",
    ip: "عنوان IP",
    created: "بدأت في",
    lastUsed: "آخر استخدام",
    signOutDevice: "إنهاء الجلسة",
    signOutOthers: "تسجيل الخروج من كل الأجهزة الأخرى",
    sessionRevoked: "تم إنهاء الجلسة بنجاح.",
    otherSessionsRevoked: "تم تسجيل الخروج من جميع الأجهزة الأخرى.",
    noSessions: "لا توجد جلسات نشطة حالياً.",
    confirmRevokeTitle: "إنهاء الجلسة",
    confirmRevokeMsg: "هل أنت متأكد من إنهاء هذه الجلسة؟ سيحتاج الجهاز لإعادة تسجيل الدخول.",
    confirmRevokeOthersTitle: "إنهاء جميع الجلسات الأخرى",
    confirmRevokeOthersMsg: "سيتم تسجيل الخروج من كافة الأجهزة ما عدا هذا الجهاز.",
    activityTitle: "النشاط الأمني الأخير",
    activityDesc: "آخر 20 حدثاً أمنياً على حسابك (للقراءة فقط)",
    noActivity: "لا يوجد نشاط مسجل حتى الآن.",
    twoFactorTitle: "المصادقة الثنائية (2FA / TOTP)",
    twoFactorDesc: "طبقة حماية إضافية لحسابك عبر تطبيقات المصادقة.",
    comingSoon: "قريباً",
    prefsTitle: "تفضيلات الواجهة",
    prefsDesc: "يتم حفظ التفضيلات على حسابك لتتبعك عبر جميع أجهزتك.",
    language: "لغة الواجهة",
    theme: "المظهر (Theme)",
    themeLight: "فاتح (Light)",
    themeDark: "داكن (Dark)",
    themeSystem: "حسب النظام (System)",
    savePrefs: "حفظ التفضيلات",
    prefsSaved: "تم حفظ التفضيلات وتطبيقها.",
    unsavedTitle: "تغييرات غير محفوظة",
    unsavedMsg: "لديك تعديلات غير محفوظة في هذا التاب. هل تريد المتابعة وتجاهل التغييرات؟",
    discard: "تجاهل ومتابعة",
    stay: "البقاء",
  },
  en: {
    pageTitle: "My Profile",
    pageSubtitle: "Manage your personal details, security sessions, and interface preferences",
    tabs: { profile: "Profile", security: "Security", preferences: "Preferences" },
    avatarTitle: "Profile Picture",
    avatarHelp: "JPG, PNG, or WebP up to 2 MB",
    removeAvatar: "Remove photo",
    fullName: "Full Name",
    email: "Email Address",
    emailNote: "Email cannot be changed",
    phone: "Phone Number",
    phonePlaceholder: "e.g. +966 50 123 4567",
    jobTitle: "Job Title",
    jobTitlePlaceholder: "e.g. Exhibition Manager",
    saveProfile: "Save Changes",
    saving: "Saving...",
    profileSaved: "Profile updated successfully.",
    avatarUpdated: "Profile picture updated.",
    avatarRemoved: "Profile picture removed.",
    accountInfo: "Account & Permissions",
    roles: "Roles",
    permissions: "Permissions",
    showPermissions: "Show permissions",
    hidePermissions: "Hide permissions",
    createdAt: "Account Created",
    lastLogin: "Last Login",
    never: "Not available",
    changePassword: "Change Password",
    changePasswordDesc: "Your current session will remain active; all other devices will be signed out.",
    currentPassword: "Current Password",
    newPassword: "New Password",
    confirmPassword: "Confirm New Password",
    updatePassword: "Update Password",
    passwordChanged: "Password updated and other sessions revoked.",
    passwordMismatch: "New password and confirmation do not match.",
    rules: {
      length: "At least 8 characters",
      upper: "At least one uppercase letter (A-Z)",
      lower: "At least one lowercase letter (a-z)",
      digit: "At least one number (0-9)",
      symbol: "At least one special character (!@#$...)",
    },
    sessionsTitle: "Active Sessions",
    sessionsDesc: "Devices currently signed in to your account",
    thisDevice: "This device",
    ip: "IP Address",
    created: "Created",
    lastUsed: "Last used",
    signOutDevice: "Sign out",
    signOutOthers: "Sign out of all other devices",
    sessionRevoked: "Session signed out.",
    otherSessionsRevoked: "All other sessions signed out.",
    noSessions: "No active sessions found.",
    confirmRevokeTitle: "Sign out session",
    confirmRevokeMsg: "Are you sure you want to sign out this device?",
    confirmRevokeOthersTitle: "Sign out all other devices",
    confirmRevokeOthersMsg: "All sessions except this device will be signed out.",
    activityTitle: "Recent Activity",
    activityDesc: "Your last 20 security events (read-only)",
    noActivity: "No recent security events.",
    twoFactorTitle: "Two-Factor Authentication (TOTP)",
    twoFactorDesc: "Add an extra layer of security with an authenticator app.",
    comingSoon: "Coming soon",
    prefsTitle: "Interface Preferences",
    prefsDesc: "Saved to your account so your preferences follow you across devices.",
    language: "Interface Language",
    theme: "Theme",
    themeLight: "Light",
    themeDark: "Dark",
    themeSystem: "System",
    savePrefs: "Save Preferences",
    prefsSaved: "Preferences saved and applied.",
    unsavedTitle: "Unsaved Changes",
    unsavedMsg: "You have unsaved changes on this tab. Discard them and continue?",
    discard: "Discard & continue",
    stay: "Stay",
  },
  tr: {
    pageTitle: "Profilim",
    pageSubtitle: "Kişisel bilgilerinizi, güvenlik oturumlarınızı ve arayüz tercihlerinizi yönetin",
    tabs: { profile: "Profil", security: "Güvenlik", preferences: "Tercihler" },
    avatarTitle: "Profil Fotoğrafı",
    avatarHelp: "JPG, PNG veya WebP, en fazla 2 MB",
    removeAvatar: "Fotoğrafı kaldır",
    fullName: "Ad Soyad",
    email: "E-posta Adresi",
    emailNote: "E-posta adresi değiştirilemez",
    phone: "Telefon Numarası",
    phonePlaceholder: "ör. +90 555 123 4567",
    jobTitle: "Ünvan",
    jobTitlePlaceholder: "ör. Fuar Yöneticisi",
    saveProfile: "Değişiklikleri Kaydet",
    saving: "Kaydediliyor...",
    profileSaved: "Profil bilgileri güncellendi.",
    avatarUpdated: "Profil fotoğrafı güncellendi.",
    avatarRemoved: "Profil fotoğrafı kaldırıldı.",
    accountInfo: "Hesap ve Yetkiler",
    roles: "Roller",
    permissions: "İzinler",
    showPermissions: "İzinleri göster",
    hidePermissions: "İzinleri gizle",
    createdAt: "Hesap Oluşturma",
    lastLogin: "Son Giriş",
    never: "Mevcut değil",
    changePassword: "Şifre Değiştir",
    changePasswordDesc: "Mevcut oturumunuz açık kalır, diğer tüm cihazlardan çıkış yapılır.",
    currentPassword: "Mevcut Şifre",
    newPassword: "Yeni Şifre",
    confirmPassword: "Yeni Şifre (Tekrar)",
    updatePassword: "Şifreyi Güncelle",
    passwordChanged: "Şifre güncellendi ve diğer oturumlar sonlandırıldı.",
    passwordMismatch: "Yeni şifre ve tekrarı eşleşmiyor.",
    rules: {
      length: "En az 8 karakter",
      upper: "En az bir büyük harf (A-Z)",
      lower: "En az bir küçük harf (a-z)",
      digit: "En az bir rakam (0-9)",
      symbol: "En az bir özel karakter (!@#$...)",
    },
    sessionsTitle: "Aktif Oturumlar",
    sessionsDesc: "Hesabınıza şu anda giriş yapmış cihazlar",
    thisDevice: "Bu cihaz",
    ip: "IP Adresi",
    created: "Oluşturulma",
    lastUsed: "Son kullanım",
    signOutDevice: "Çıkış yap",
    signOutOthers: "Diğer tüm cihazlardan çıkış yap",
    sessionRevoked: "Oturum sonlandırıldı.",
    otherSessionsRevoked: "Diğer tüm oturumlar sonlandırıldı.",
    noSessions: "Aktif oturum bulunamadı.",
    confirmRevokeTitle: "Oturumu kapat",
    confirmRevokeMsg: "Bu cihazdaki oturumu sonlandırmak istediğinize emin misiniz?",
    confirmRevokeOthersTitle: "Diğer tüm cihazlardan çıkış yap",
    confirmRevokeOthersMsg: "Bu cihaz dışındaki tüm oturumlar sonlandırılacaktır.",
    activityTitle: "Son Güvenlik Etkinlikleri",
    activityDesc: "Hesabınızdaki son 20 güvenlik olayı (salt okunur)",
    noActivity: "Henüz kayıtlı etkinlik yok.",
    twoFactorTitle: "İki Faktörlü Doğrulama (TOTP)",
    twoFactorDesc: "Kimlik doğrulayıcı uygulama ile ekstra güvenlik katmanı ekleyin.",
    comingSoon: "Yakında",
    prefsTitle: "Arayüz Tercihleri",
    prefsDesc: "Tercihleriniz hesabınıza kaydedilir ve tüm cihazlarınızda uygulanır.",
    language: "Arayüz Dili",
    theme: "Tema",
    themeLight: "Açık (Light)",
    themeDark: "Koyu (Dark)",
    themeSystem: "Sistem (System)",
    savePrefs: "Tercihleri Kaydet",
    prefsSaved: "Tercihler kaydedildi ve uygulandı.",
    unsavedTitle: "Kaydedilmemiş Değişiklikler",
    unsavedMsg: "Bu sekmede kaydedilmemiş değişiklikler var. Değişiklikleri silip devam edilsin mi?",
    discard: "Sil ve devam et",
    stay: "Kal",
  },
};

export default function AdminProfilePage() {
  const searchParams = useSearchParams();
  const { user, isLoading: authLoading, refreshMe, updateUserState } = useAuth();
  const { language, setLanguage } = useLanguage();
  const { themePreference, setThemePreference } = useTheme();
  const isAr = language === "ar";
  const t = copy[language] || copy.en;

  const initialTabParam = searchParams.get("tab");
  const initialTab: ProfileTab =
    initialTabParam === "security" || initialTabParam === "preferences" ? initialTabParam : "profile";

  const [activeTab, setActiveTab] = useState<ProfileTab>(initialTab);
  const [toast, setToast] = useState<{ type: "success" | "error"; message: string } | null>(null);

  // Profile tab state
  const [fullName, setFullName] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [jobTitle, setJobTitle] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileErrors, setProfileErrors] = useState<Record<string, string[]>>({});
  const [permissionsExpanded, setPermissionsExpanded] = useState(false);

  // Security tab state
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);

  const [sessions, setSessions] = useState<UserSession[]>([]);
  const [sessionsLoading, setSessionsLoading] = useState(false);
  const [activity, setActivity] = useState<UserActivity[]>([]);
  const [activityLoading, setActivityLoading] = useState(false);

  // Preferences tab state
  const [prefLocale, setPrefLocale] = useState<SupportedLanguage>(language);
  const [prefTheme, setPrefTheme] = useState<ThemePreference>(themePreference);
  const [prefsSaving, setPrefsSaving] = useState(false);

  // Confirm modals (session revoke & unsaved changes)
  const [confirmModal, setConfirmModal] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    confirmText?: string;
    variant: "danger" | "warning" | "primary";
    onConfirm: () => Promise<void> | void;
  }>({
    isOpen: false,
    title: "",
    message: "",
    variant: "danger",
    onConfirm: () => {},
  });
  const [modalActionLoading, setModalActionLoading] = useState(false);

  useEffect(() => {
    const param = searchParams.get("tab");
    if (param === "profile" || param === "security" || param === "preferences") {
      setActiveTab(param);
    }
  }, [searchParams]);

  // Populate profile fields when user loads
  useEffect(() => {
    if (!user) return;
    setFullName(user.fullName || "");
    setPhoneNumber(user.phoneNumber || "");
    setJobTitle(user.jobTitle || "");
    setAvatarUrl(user.avatarUrl || "");
    if (user.preferredLocale === "ar" || user.preferredLocale === "en" || user.preferredLocale === "tr") {
      setPrefLocale(user.preferredLocale);
    } else {
      setPrefLocale(language);
    }
    if (user.preferredTheme === "light" || user.preferredTheme === "dark" || user.preferredTheme === "system") {
      setPrefTheme(user.preferredTheme);
    } else {
      setPrefTheme(themePreference);
    }
  }, [user, language, themePreference]);

  const loadSecurityData = useCallback(async () => {
    setSessionsLoading(true);
    setActivityLoading(true);
    try {
      const [sessList, actList] = await Promise.all([apiGetMySessions(), apiGetMyActivity(20)]);
      setSessions(sessList);
      setActivity(actList);
    } catch (err: unknown) {
      setToast({
        type: "error",
        message: err instanceof Error ? err.message : "Failed to load security data",
      });
    } finally {
      setSessionsLoading(false);
      setActivityLoading(false);
    }
  }, []);

  useEffect(() => {
    if (activeTab === "security" && user) {
      loadSecurityData();
    }
  }, [activeTab, user, loadSecurityData]);

  // Dirty state tracking for unsaved changes warning
  const isProfileDirty = useMemo(() => {
    if (!user) return false;
    return (
      fullName.trim() !== (user.fullName || "").trim() ||
      phoneNumber.trim() !== (user.phoneNumber || "").trim() ||
      jobTitle.trim() !== (user.jobTitle || "").trim()
    );
  }, [user, fullName, phoneNumber, jobTitle]);

  const isSecurityDirty = Boolean(currentPassword || newPassword || confirmPassword);

  const isPrefsDirty = useMemo(() => {
    const savedLocale = user?.preferredLocale || language;
    const savedTheme = user?.preferredTheme || themePreference;
    return prefLocale !== savedLocale || prefTheme !== savedTheme;
  }, [user, prefLocale, prefTheme, language, themePreference]);

  const hasUnsavedChanges =
    (activeTab === "profile" && isProfileDirty) ||
    (activeTab === "security" && isSecurityDirty) ||
    (activeTab === "preferences" && isPrefsDirty);

  useEffect(() => {
    if (!hasUnsavedChanges) return;
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [hasUnsavedChanges]);

  const handleTabSwitch = (nextTab: ProfileTab) => {
    if (nextTab === activeTab) return;
    if (hasUnsavedChanges) {
      setConfirmModal({
        isOpen: true,
        title: t.unsavedTitle,
        message: t.unsavedMsg,
        confirmText: t.discard,
        variant: "warning",
        onConfirm: () => {
          if (user) {
            setFullName(user.fullName || "");
            setPhoneNumber(user.phoneNumber || "");
            setJobTitle(user.jobTitle || "");
          }
          setCurrentPassword("");
          setNewPassword("");
          setConfirmPassword("");
          setConfirmModal((prev) => ({ ...prev, isOpen: false }));
          setActiveTab(nextTab);
        },
      });
      return;
    }
    setActiveTab(nextTab);
  };

  const formatDate = (iso?: string | null) => {
    if (!iso) return t.never;
    const localeCode = language === "ar" ? "ar-EG" : language === "tr" ? "tr-TR" : "en-US";
    return new Intl.DateTimeFormat(localeCode, {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(iso));
  };

  // Profile Save
  const handleProfileSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileErrors({});
    setToast(null);
    setProfileSaving(true);
    try {
      const updated = await apiUpdateMyProfile({
        fullName: fullName.trim(),
        phoneNumber: phoneNumber.trim() || null,
        jobTitle: jobTitle.trim() || null,
      });
      updateUserState(updated);
      setToast({ type: "success", message: t.profileSaved });
    } catch (err) {
      if (err instanceof ApiError && err.problemDetails?.errors) {
        setProfileErrors(err.problemDetails.errors);
      }
      setToast({ type: "error", message: err instanceof Error ? err.message : "Error" });
    } finally {
      setProfileSaving(false);
    }
  };

  // Password Rules
  const passwordChecks = useMemo(
    () => ({
      length: newPassword.length >= 8,
      upper: /[A-Z]/.test(newPassword),
      lower: /[a-z]/.test(newPassword),
      digit: /[0-9]/.test(newPassword),
      symbol: /[\W_]/.test(newPassword),
    }),
    [newPassword]
  );
  const isPasswordStrong = Object.values(passwordChecks).every(Boolean);

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError(null);
    setToast(null);

    if (newPassword !== confirmPassword) {
      setPasswordError(t.passwordMismatch);
      return;
    }

    if (!isPasswordStrong) {
      setPasswordError(Object.values(t.rules).join(" • "));
      return;
    }

    setPasswordSaving(true);
    try {
      await apiChangePassword(currentPassword, newPassword);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setToast({ type: "success", message: t.passwordChanged });
      loadSecurityData();
    } catch (err: unknown) {
      setPasswordError(err instanceof Error ? err.message : "Failed to change password");
    } finally {
      setPasswordSaving(false);
    }
  };

  // Preferences Save
  const handlePreferencesSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setToast(null);
    setPrefsSaving(true);
    try {
      const updated = await apiUpdateMyPreferences({
        preferredLocale: prefLocale,
        preferredTheme: prefTheme,
      });
      updateUserState(updated);
      setThemePreference(prefTheme);
      setToast({ type: "success", message: t.prefsSaved });
      if (prefLocale !== language) {
        setLanguage(prefLocale);
      }
    } catch (err: unknown) {
      setToast({
        type: "error",
        message: err instanceof Error ? err.message : "Failed to save preferences",
      });
    } finally {
      setPrefsSaving(false);
    }
  };

  if (authLoading || !user) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-8 w-56 rounded-xl bg-gray-200 dark:bg-gray-800" />
        <div className="h-12 w-80 rounded-xl bg-gray-200 dark:bg-gray-800" />
        <div className="h-72 rounded-2xl bg-gray-200 dark:bg-gray-800" />
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-5xl">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">{t.pageTitle}</h1>
        <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">{t.pageSubtitle}</p>
      </div>

      {/* Toast */}
      {toast && (
        <div
          role="status"
          className={`flex items-center justify-between rounded-xl border p-4 text-sm font-medium ${
            toast.type === "success"
              ? "bg-emerald-50 border-emerald-200 text-emerald-800 dark:bg-emerald-950/30 dark:border-emerald-900/50 dark:text-emerald-300"
              : "bg-red-50 border-red-200 text-red-800 dark:bg-red-950/30 dark:border-red-900/50 dark:text-red-300"
          }`}
        >
          <span>{toast.message}</span>
          <button onClick={() => setToast(null)} className="opacity-70 hover:opacity-100">
            ✕
          </button>
        </div>
      )}

      {/* Tabs */}
      <div
        role="tablist"
        aria-label={t.pageTitle}
        className="inline-flex rounded-2xl border border-gray-200 bg-white p-1.5 shadow-sm dark:border-gray-800 dark:bg-gray-900"
      >
        {(["profile", "security", "preferences"] as ProfileTab[]).map((tab) => (
          <button
            key={tab}
            role="tab"
            aria-selected={activeTab === tab}
            onClick={() => handleTabSwitch(tab)}
            className={`rounded-xl px-4 py-2 text-sm font-semibold transition-colors ${
              activeTab === tab
                ? "bg-brand-600 text-white shadow-sm"
                : "text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800"
            }`}
          >
            {t.tabs[tab]}
          </button>
        ))}
      </div>

      {/* TAB 1: PROFILE */}
      {activeTab === "profile" && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* Avatar & Form */}
          <div className="lg:col-span-2 space-y-6">
            <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-gray-900 space-y-5">
              <div className="flex items-center gap-4">
                <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full bg-brand-50 text-xl font-bold text-brand-600 border border-brand-200 dark:bg-brand-950/60 dark:text-brand-400 dark:border-brand-900/50">
                  {avatarUrl ? (
                    <img src={resolveMediaUrl(avatarUrl)} alt={user.fullName} className="h-full w-full object-cover" />
                  ) : (
                    user.fullName?.charAt(0)?.toUpperCase() || "U"
                  )}
                </div>
                <div>
                  <h2 className="text-base font-bold text-gray-900 dark:text-white">{user.fullName}</h2>
                  <p className="text-xs text-gray-500 dark:text-gray-400">{user.email}</p>
                </div>
              </div>

              <FileUploadField
                label={t.avatarTitle}
                value={avatarUrl}
                isAr={isAr}
                accept="image/jpeg,image/png,image/webp"
                allowedTypes={["image/jpeg", "image/png", "image/webp"]}
                maxSizeMb={2}
                allowManualInput={false}
                helperText={t.avatarHelp}
                customUploadFn={async (file) => {
                  const res = await apiUploadMyAvatar(file);
                  await refreshMe();
                  setToast({ type: "success", message: t.avatarUpdated });
                  return res.avatarUrl;
                }}
                onRemove={async () => {
                  await apiDeleteMyAvatar();
                  await refreshMe();
                  setToast({ type: "success", message: t.avatarRemoved });
                }}
                onChange={(url) => setAvatarUrl(url)}
              />

              <form onSubmit={handleProfileSubmit} className="space-y-4 pt-2 border-t border-gray-100 dark:border-gray-800">
                <div>
                  <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                    {t.fullName} <span className="text-brand-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={150}
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm text-gray-900 focus:border-brand-500 focus:outline-none dark:border-gray-800 dark:bg-gray-900 dark:text-white"
                  />
                  {profileErrors.FullName?.map((m, i) => (
                    <p key={i} className="mt-1 text-xs text-red-600">{m}</p>
                  ))}
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                    {t.email}
                  </label>
                  <input
                    type="email"
                    readOnly
                    disabled
                    dir="ltr"
                    value={user.email}
                    className="w-full rounded-xl border border-gray-200 bg-gray-100 px-4 py-2.5 text-sm text-gray-500 cursor-not-allowed dark:border-gray-800 dark:bg-gray-800/60 dark:text-gray-400"
                  />
                  <p className="mt-1 text-[11px] text-gray-400">{t.emailNote}</p>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                      {t.phone}
                    </label>
                    <input
                      type="tel"
                      dir="ltr"
                      maxLength={30}
                      value={phoneNumber}
                      onChange={(e) => setPhoneNumber(e.target.value)}
                      placeholder={t.phonePlaceholder}
                      className="w-full rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm text-gray-900 focus:border-brand-500 focus:outline-none dark:border-gray-800 dark:bg-gray-900 dark:text-white"
                    />
                    {profileErrors.PhoneNumber?.map((m, i) => (
                      <p key={i} className="mt-1 text-xs text-red-600">{m}</p>
                    ))}
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                      {t.jobTitle}
                    </label>
                    <input
                      type="text"
                      maxLength={120}
                      value={jobTitle}
                      onChange={(e) => setJobTitle(e.target.value)}
                      placeholder={t.jobTitlePlaceholder}
                      className="w-full rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm text-gray-900 focus:border-brand-500 focus:outline-none dark:border-gray-800 dark:bg-gray-900 dark:text-white"
                    />
                    {profileErrors.JobTitle?.map((m, i) => (
                      <p key={i} className="mt-1 text-xs text-red-600">{m}</p>
                    ))}
                  </div>
                </div>

                <div className="flex justify-end pt-2">
                  <button
                    type="submit"
                    disabled={profileSaving || !isProfileDirty}
                    className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-50"
                  >
                    {profileSaving && <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />}
                    <span>{profileSaving ? t.saving : t.saveProfile}</span>
                  </button>
                </div>
              </form>
            </div>
          </div>

          {/* Read-only Info Block */}
          <div className="space-y-6">
            <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-gray-900 space-y-4">
              <h3 className="text-base font-bold text-gray-900 dark:text-white">{t.accountInfo}</h3>

              <div>
                <span className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1.5">{t.roles}</span>
                <div className="flex flex-wrap gap-1.5">
                  {user.roles.map((r) => (
                    <span
                      key={r}
                      className="inline-flex items-center rounded-lg border border-brand-200 bg-brand-50 px-2.5 py-1 text-xs font-semibold text-brand-700 dark:border-brand-900/50 dark:bg-brand-950/40 dark:text-brand-300"
                    >
                      {r}
                    </span>
                  ))}
                </div>
              </div>

              <div>
                <span className="block text-xs font-medium text-gray-500 dark:text-gray-400">{t.createdAt}</span>
                <span className="mt-0.5 block text-sm font-medium text-gray-800 dark:text-gray-200">
                  {formatDate(user.createdAtUtc)}
                </span>
              </div>

              <div>
                <span className="block text-xs font-medium text-gray-500 dark:text-gray-400">{t.lastLogin}</span>
                <span className="mt-0.5 block text-sm font-medium text-gray-800 dark:text-gray-200">
                  {formatDate(user.lastLoginAtUtc)}
                </span>
                {user.lastLoginIp && (
                  <span className="mt-0.5 block text-xs text-gray-500 dark:text-gray-400" dir="ltr">
                    {user.lastLoginIp}
                  </span>
                )}
              </div>

              <div className="pt-2 border-t border-gray-100 dark:border-gray-800">
                <button
                  type="button"
                  onClick={() => setPermissionsExpanded((p) => !p)}
                  className="flex w-full items-center justify-between text-xs font-semibold text-brand-600 hover:text-brand-700 dark:text-brand-400"
                >
                  <span>
                    {permissionsExpanded ? t.hidePermissions : t.showPermissions} ({user.permissions.length})
                  </span>
                  <span>{permissionsExpanded ? "▲" : "▼"}</span>
                </button>
                {permissionsExpanded && (
                  <ul className="mt-2 max-h-48 overflow-y-auto space-y-1 text-xs text-gray-600 dark:text-gray-400">
                    {user.permissions.map((perm) => (
                      <li key={perm} className="rounded bg-gray-50 px-2 py-1 font-mono dark:bg-gray-800/60" dir="ltr">
                        {perm}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: SECURITY */}
      {activeTab === "security" && (
        <div className="space-y-6">
          {/* Change Password */}
          <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-gray-900">
            <h2 className="text-base font-bold text-gray-900 dark:text-white">{t.changePassword}</h2>
            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">{t.changePasswordDesc}</p>

            {passwordError && (
              <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-400">
                {passwordError}
              </div>
            )}

            <form onSubmit={handlePasswordSubmit} className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
              <div>
                <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                  {t.currentPassword}
                </label>
                <input
                  type="password"
                  required
                  dir="ltr"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="w-full rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm text-gray-900 focus:border-brand-500 focus:outline-none dark:border-gray-800 dark:bg-gray-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                  {t.newPassword}
                </label>
                <input
                  type="password"
                  required
                  dir="ltr"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm text-gray-900 focus:border-brand-500 focus:outline-none dark:border-gray-800 dark:bg-gray-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                  {t.confirmPassword}
                </label>
                <input
                  type="password"
                  required
                  dir="ltr"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm text-gray-900 focus:border-brand-500 focus:outline-none dark:border-gray-800 dark:bg-gray-900 dark:text-white"
                />
              </div>

              {/* Live Strength Rules */}
              <div className="md:col-span-3 flex flex-wrap gap-2 pt-1">
                {(Object.keys(passwordChecks) as (keyof typeof passwordChecks)[]).map((ruleKey) => (
                  <span
                    key={ruleKey}
                    className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium ${
                      passwordChecks[ruleKey]
                        ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300"
                        : "bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400"
                    }`}
                  >
                    <span>{passwordChecks[ruleKey] ? "✓" : "•"}</span>
                    <span>{t.rules[ruleKey]}</span>
                  </span>
                ))}
              </div>

              <div className="md:col-span-3 flex justify-end">
                <button
                  type="submit"
                  disabled={passwordSaving}
                  className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-50"
                >
                  {passwordSaving && <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />}
                  <span>{t.updatePassword}</span>
                </button>
              </div>
            </form>
          </div>

          {/* Active Sessions */}
          <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-gray-900">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
              <div>
                <h2 className="text-base font-bold text-gray-900 dark:text-white">{t.sessionsTitle}</h2>
                <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">{t.sessionsDesc}</p>
              </div>

              {sessions.some((s) => !s.isCurrent) && (
                <button
                  type="button"
                  onClick={() =>
                    setConfirmModal({
                      isOpen: true,
                      title: t.confirmRevokeOthersTitle,
                      message: t.confirmRevokeOthersMsg,
                      confirmText: t.signOutOthers,
                      variant: "danger",
                      onConfirm: async () => {
                        setModalActionLoading(true);
                        try {
                          await apiRevokeOtherSessions();
                          setToast({ type: "success", message: t.otherSessionsRevoked });
                          setConfirmModal((prev) => ({ ...prev, isOpen: false }));
                          loadSecurityData();
                        } finally {
                          setModalActionLoading(false);
                        }
                      },
                    })
                  }
                  className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-semibold text-red-700 hover:bg-red-100 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300"
                >
                  {t.signOutOthers}
                </button>
              )}
            </div>

            {sessionsLoading ? (
              <div className="space-y-3 animate-pulse">
                <div className="h-16 rounded-xl bg-gray-100 dark:bg-gray-800" />
                <div className="h-16 rounded-xl bg-gray-100 dark:bg-gray-800" />
              </div>
            ) : sessions.length === 0 ? (
              <p className="text-sm text-gray-500 dark:text-gray-400">{t.noSessions}</p>
            ) : (
              <div className="divide-y divide-gray-100 dark:divide-gray-800">
                {sessions.map((s) => (
                  <div key={s.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-3.5">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-sm text-gray-900 dark:text-white">{s.deviceName}</span>
                        {s.isCurrent && (
                          <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 border border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-900/50">
                            {t.thisDevice}
                          </span>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-gray-500 dark:text-gray-400">
                        <span dir="ltr">{t.ip}: {s.ipAddress}</span>
                        <span>{t.created}: {formatDate(s.createdAtUtc)}</span>
                        <span>{t.lastUsed}: {formatDate(s.lastUsedAtUtc)}</span>
                      </div>
                    </div>

                    {!s.isCurrent && (
                      <button
                        type="button"
                        onClick={() =>
                          setConfirmModal({
                            isOpen: true,
                            title: t.confirmRevokeTitle,
                            message: t.confirmRevokeMsg,
                            confirmText: t.signOutDevice,
                            variant: "danger",
                            onConfirm: async () => {
                              setModalActionLoading(true);
                              try {
                                await apiRevokeMySession(s.id);
                                setToast({ type: "success", message: t.sessionRevoked });
                                setConfirmModal((prev) => ({ ...prev, isOpen: false }));
                                loadSecurityData();
                              } finally {
                                setModalActionLoading(false);
                              }
                            },
                          })
                        }
                        className="self-start sm:self-center rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50 dark:border-gray-700 dark:text-red-400 dark:hover:bg-red-950/30"
                      >
                        {t.signOutDevice}
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Two-Factor Authentication (Coming Soon) */}
          <div className="rounded-2xl border border-dashed border-gray-300 bg-gray-50/70 p-5 opacity-75 dark:border-gray-700 dark:bg-gray-900/40">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-gray-800 dark:text-gray-200">{t.twoFactorTitle}</h3>
                <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">{t.twoFactorDesc}</p>
              </div>
              <span className="rounded-full bg-gray-200 px-3 py-1 text-xs font-semibold text-gray-700 dark:bg-gray-800 dark:text-gray-300">
                {t.comingSoon}
              </span>
            </div>
          </div>

          {/* Recent Activity */}
          <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-gray-900">
            <h2 className="text-base font-bold text-gray-900 dark:text-white">{t.activityTitle}</h2>
            <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400 mb-4">{t.activityDesc}</p>

            {activityLoading ? (
              <div className="space-y-2 animate-pulse">
                <div className="h-10 rounded-lg bg-gray-100 dark:bg-gray-800" />
                <div className="h-10 rounded-lg bg-gray-100 dark:bg-gray-800" />
              </div>
            ) : activity.length === 0 ? (
              <p className="text-sm text-gray-500 dark:text-gray-400">{t.noActivity}</p>
            ) : (
              <div className="divide-y divide-gray-100 dark:divide-gray-800">
                {activity.map((item) => (
                  <div key={item.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 py-2.5 text-xs">
                    <div>
                      <span className="font-semibold text-gray-800 dark:text-gray-200">{item.eventType}</span>
                      {item.details && (
                        <span className="ms-2 text-gray-500 dark:text-gray-400">— {item.details}</span>
                      )}
                    </div>
                    <div className="flex items-center gap-3 text-gray-500 dark:text-gray-400 shrink-0">
                      <span dir="ltr">{item.ipAddress}</span>
                      <span>{formatDate(item.timestampUtc)}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: PREFERENCES */}
      {activeTab === "preferences" && (
        <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-gray-900 max-w-2xl">
          <h2 className="text-base font-bold text-gray-900 dark:text-white">{t.prefsTitle}</h2>
          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">{t.prefsDesc}</p>

          <form onSubmit={handlePreferencesSubmit} className="mt-5 space-y-4">
            <div>
              <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                {t.language}
              </label>
              <CustomSelect
                value={prefLocale}
                onChange={(val) => setPrefLocale(val as SupportedLanguage)}
                options={[
                  { value: "ar", label: "العربية (Arabic)" },
                  { value: "en", label: "English" },
                  { value: "tr", label: "Türkçe (Turkish)" },
                ]}
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                {t.theme}
              </label>
              <CustomSelect
                value={prefTheme}
                onChange={(val) => {
                  const next = val as ThemePreference;
                  setPrefTheme(next);
                  setThemePreference(next);
                }}
                options={[
                  { value: "light", label: t.themeLight },
                  { value: "dark", label: t.themeDark },
                  { value: "system", label: t.themeSystem },
                ]}
              />
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="submit"
                disabled={prefsSaving}
                className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-50"
              >
                {prefsSaving && <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />}
                <span>{t.savePrefs}</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Confirm Modal */}
      <ConfirmModal
        isOpen={confirmModal.isOpen}
        title={confirmModal.title}
        message={confirmModal.message}
        confirmText={confirmModal.confirmText}
        cancelText={t.stay}
        variant={confirmModal.variant}
        loading={modalActionLoading}
        onClose={() => setConfirmModal((prev) => ({ ...prev, isOpen: false }))}
        onConfirm={confirmModal.onConfirm}
      />
    </div>
  );
}
