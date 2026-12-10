"use client";

import { serverSearchQuery } from "@/lib/utils/search";

import React, { useEffect, useState, useCallback } from "react";
import { createPortal } from "react-dom";
import { useAuth } from "@/context/AuthContext";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { ConfirmModal } from "@/components/ui/modal/ConfirmModal";
import {
  apiGetUsers,
  apiInviteUser,
  apiUpdateUserRole,
  apiToggleUserStatus,
  apiResendInvite,
} from "@/lib/api/auth";
import { UserListItem } from "@/types/auth";
import { useLanguage } from "@/context/LanguageContext";
import { CustomSelect } from "@/components/form/CustomSelect";
import { resolveMediaUrl } from "@/lib/api/admin/media";

export default function AdminUsersPage() {
  const { hasPermission, user: currentUser } = useAuth();
  const { language, dir } = useLanguage();
  const isAr = language === "ar" || dir === "rtl";

  const canManage = hasPermission("Permissions.Users.Manage");

  // Users data state
  const [users, setUsers] = useState<UserListItem[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [pageNumber, setPageNumber] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Filters state
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(serverSearchQuery(searchQuery));
    }, 350);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Modals state
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteFullName, setInviteFullName] = useState("");
  const [inviteRole, setInviteRole] = useState("Editor");
  const [invitePassword, setInvitePassword] = useState("");
  const [showInvitePassword, setShowInvitePassword] = useState(false);
  const [inviteFormError, setInviteFormError] = useState<string | null>(null);

  // Role Edit Modal
  const [roleModalUser, setRoleModalUser] = useState<UserListItem | null>(null);
  const [selectedRole, setSelectedRole] = useState<string>("");

  // Confirm Modal state
  const [confirmState, setConfirmState] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    confirmText?: string;
    variant: "danger" | "warning" | "success" | "primary";
    onConfirm: () => Promise<void>;
  }>({
    isOpen: false,
    title: "",
    message: "",
    variant: "danger",
    onConfirm: async () => {},
  });

  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!showInviteModal && !roleModalUser) return;
    const prevBodyOverflow = document.body.style.overflow;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !actionLoading) {
        setShowInviteModal(false);
        setRoleModalUser(null);
      }
    };
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = prevBodyOverflow;
      document.documentElement.style.overflow = prevHtmlOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [showInviteModal, roleModalUser, actionLoading]);

  // Fetch Users
  const fetchUsers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await apiGetUsers({
        pageNumber,
        pageSize,
        search: debouncedSearch || undefined,
        role: roleFilter || undefined,
        status: statusFilter || undefined,
      });

      setUsers(response.items);
      setTotalCount(response.totalCount);
      setTotalPages(response.totalPages);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : isAr ? "فشل تحميل قائمة المستخدمين" : "Failed to load users");
    } finally {
      setLoading(false);
    }
  }, [pageNumber, pageSize, debouncedSearch, roleFilter, statusFilter, isAr]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  // Handle Create User
  const handleInviteSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setInviteFormError(null);

    const passwordErrors: string[] = [];
    if (invitePassword.length < 8) {
      passwordErrors.push(isAr ? "يجب أن لا تقل كلمة المرور عن 8 أحرف" : "Password must be at least 8 characters");
    }
    if (!/[A-Z]/.test(invitePassword)) {
      passwordErrors.push(isAr ? "يجب أن تحتوي كلمة المرور على حرف كبير واحد على الأقل" : "Password must contain at least one uppercase letter");
    }
    if (!/[a-z]/.test(invitePassword)) {
      passwordErrors.push(isAr ? "يجب أن تحتوي كلمة المرور على حرف صغير واحد على الأقل" : "Password must contain at least one lowercase letter");
    }
    if (!/[0-9]/.test(invitePassword)) {
      passwordErrors.push(isAr ? "يجب أن تحتوي كلمة المرور على رقم واحد على الأقل" : "Password must contain at least one number");
    }
    if (!/[\W_]/.test(invitePassword)) {
      passwordErrors.push(isAr ? "يجب أن تحتوي كلمة المرور على رمز خاص واحد على الأقل" : "Password must contain at least one special character");
    }
    if (passwordErrors.length > 0) {
      setInviteFormError(passwordErrors.join(" • "));
      return;
    }

    setActionLoading(true);

    try {
      await apiInviteUser({
        email: inviteEmail.trim(),
        fullName: inviteFullName.trim(),
        role: inviteRole,
        password: invitePassword,
      });

      setShowInviteModal(false);
      const createdEmail = inviteEmail.trim();
      setInviteEmail("");
      setInviteFullName("");
      setInviteRole("Editor");
      setInvitePassword("");
      setShowInvitePassword(false);
      setSuccessMsg(
        isAr
          ? `تم إنشاء حساب (${createdEmail}) بنجاح ويمكنه تسجيل الدخول فوراً.`
          : `Account (${createdEmail}) created successfully and can log in immediately.`
      );
      fetchUsers();
    } catch (err: unknown) {
      setInviteFormError(err instanceof Error ? err.message : isAr ? "فشل إنشاء الحساب" : "Failed to create account");
    } finally {
      setActionLoading(false);
    }
  };

  // Handle Update Role
  const handleUpdateRole = async () => {
    if (!roleModalUser || !selectedRole) return;
    setActionLoading(true);
    try {
      await apiUpdateUserRole(roleModalUser.id, selectedRole);
      setRoleModalUser(null);
      setSuccessMsg(
        isAr
          ? `تم تحديث دور المستخدم (${roleModalUser.fullName}) إلى ${selectedRole} وإلغاء جلساته السابقة.`
          : `User role updated to ${selectedRole} and previous sessions invalidated.`
      );
      fetchUsers();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : isAr ? "فشل تحديث دور المستخدم" : "Failed to update role");
    } finally {
      setActionLoading(false);
    }
  };

  // Handle Toggle Status (Activate / Deactivate)
  const promptToggleStatus = (targetUser: UserListItem) => {
    const isDeactivating = targetUser.isActive;
    setConfirmState({
      isOpen: true,
      title: isDeactivating
        ? isAr
          ? `تعطيل حساب ${targetUser.fullName}`
          : `Deactivate ${targetUser.fullName}`
        : isAr
        ? `تفعيل حساب ${targetUser.fullName}`
        : `Activate ${targetUser.fullName}`,
      message: isDeactivating
        ? isAr
          ? `هل أنت متأكد من تعطيل هذا الحساب؟ سيتم إلغاء كافة رموز التحديث والجلسات النشطة للمستخدم فوراً، ولن يتمكن من تسجيل الدخول حتى يعاد تفعيله.`
          : `Are you sure you want to deactivate this account? All active sessions and refresh tokens will be revoked immediately.`
        : isAr
        ? `هل تريد إعادة تفعيل حساب هذا المستخدم وتمكينه من تسجيل الدخول مجدداً؟`
        : `Restore account access for this user?`,
      confirmText: isDeactivating ? (isAr ? "تعطيل الحساب فوراً" : "Deactivate") : isAr ? "تفعيل الحساب" : "Activate",
      variant: isDeactivating ? "danger" : "success",
      onConfirm: async () => {
        setActionLoading(true);
        try {
          await apiToggleUserStatus(targetUser.id);
          setConfirmState((prev) => ({ ...prev, isOpen: false }));
          setSuccessMsg(
            isDeactivating
              ? isAr
                ? `تم تعطيل حساب (${targetUser.fullName}) بنجاح وإبطال جلساته.`
                : `Account (${targetUser.fullName}) deactivated.`
              : isAr
              ? `تم تفعيل حساب (${targetUser.fullName}) بنجاح.`
              : `Account (${targetUser.fullName}) activated.`
          );
          fetchUsers();
        } catch (err: unknown) {
          setError(err instanceof Error ? err.message : isAr ? "فشل تغيير حالة الحساب" : "Failed to update user status");
        } finally {
          setActionLoading(false);
        }
      },
    });
  };

  // Handle Resend Invite
  const handleResendInvite = async (targetUser: UserListItem) => {
    setActionLoading(true);
    try {
      await apiResendInvite(targetUser.id);
      setSuccessMsg(
        isAr
          ? `تمت إعادة إرسال رابط الدعوة إلى (${targetUser.email}).`
          : `Invite link resent to (${targetUser.email}).`
      );
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : isAr ? "فشل إعادة إرسال الدعوة" : "Failed to resend invite");
    } finally {
      setActionLoading(false);
    }
  };

  // Helper for role badge colors
  const getRoleBadge = (role: string) => {
    switch (role) {
      case "SuperAdmin":
        return "bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950/40 dark:text-purple-300 dark:border-purple-800";
      case "Admin":
        return "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/40 dark:text-blue-300 dark:border-blue-800";
      case "Editor":
        return "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800";
      case "Viewer":
      default:
        return "bg-gray-100 text-gray-700 border-gray-200 dark:bg-gray-800 dark:text-gray-300 dark:border-gray-700";
    }
  };

  return (
    <AuthGuard requiredPermission="Permissions.Users.Read">
      <div className="space-y-6 pb-12">
        {/* Page Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-bold tracking-tight text-gray-900 dark:text-white sm:text-3xl">
                {isAr ? "إدارة المستخدمين والصلاحيات" : "Users & Permissions Management"}
              </h1>
              <span className="rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-semibold text-brand-600 dark:bg-brand-950/50 dark:text-brand-400">
                {totalCount} {isAr ? "مستخدم" : "users"}
              </span>
            </div>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              {isAr
                ? "إدارة حسابات فريق العمل وتعيين الأدوار الإدارية والصلاحيات"
                : "Manage team accounts, assign administrative roles, and permissions"}
            </p>
          </div>

          {canManage && (
            <button
              onClick={() => {
                setInviteFormError(null);
                setShowInviteModal(true);
              }}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-brand-700 focus:outline-none focus:ring-2 focus:ring-brand-500 transition-colors"
            >
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
              <span>{isAr ? "إضافة مسؤول جديد" : "Add New Admin"}</span>
            </button>
          )}
        </div>

        {/* Alerts */}
        {successMsg && (
          <div className="flex items-center justify-between rounded-xl bg-emerald-50 p-4 text-emerald-800 border border-emerald-200 dark:bg-emerald-950/30 dark:border-emerald-900/50 dark:text-emerald-300">
            <div className="flex items-center gap-2">
              <svg className="h-5 w-5 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
              <span className="text-sm font-medium">{successMsg}</span>
            </div>
            <button
              onClick={() => setSuccessMsg(null)}
              className="text-emerald-600 hover:text-emerald-800 dark:hover:text-emerald-200"
            >
              ✕
            </button>
          </div>
        )}

        {error && (
          <div className="flex items-center justify-between rounded-xl bg-red-50 p-4 text-red-800 border border-red-200 dark:bg-red-950/30 dark:border-red-900/50 dark:text-red-300">
            <div className="flex items-center gap-2">
              <svg className="h-5 w-5 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <span className="text-sm font-medium">{error}</span>
            </div>
            <button
              onClick={() => setError(null)}
              className="text-red-600 hover:text-red-800 dark:hover:text-red-200"
            >
              ✕
            </button>
          </div>
        )}

        {/* Filters & Search Toolbar */}
        <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-900">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-4">
            {/* Search Input */}
            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">
                {isAr ? "البحث بالاسم أو البريد" : "Search by name or email"}
              </label>
              <div className="relative">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setPageNumber(1);
                  }}
                  placeholder={isAr ? "ابحث عن مسؤول..." : "Search user..."}
                  className="w-full rounded-xl border border-gray-200 bg-white px-4 py-2.5 ps-10 text-sm text-gray-900 placeholder-gray-400 focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500 dark:border-gray-800 dark:bg-gray-900 dark:text-white"
                />
                <svg
                  className={`absolute top-3 ${isAr ? "right-3" : "left-3"} h-4 w-4 text-gray-400`}
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
              </div>
            </div>

            {/* Role Filter */}
            <div>
              <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">
                {isAr ? "الدور الوظيفي" : "Role"}
              </label>
              <CustomSelect
                value={roleFilter}
                onChange={(val) => {
                  setRoleFilter(val);
                  setPageNumber(1);
                }}
                options={[
                  { value: "", label: isAr ? "كافة الأدوار" : "All Roles" },
                  { value: "SuperAdmin", label: "SuperAdmin" },
                  { value: "Admin", label: "Admin" },
                  { value: "Editor", label: "Editor" },
                  { value: "Viewer", label: "Viewer" },
                ]}
              />
            </div>

            {/* Status Filter */}
            <div>
              <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">
                {isAr ? "حالة الحساب" : "Account Status"}
              </label>
              <CustomSelect
                value={statusFilter}
                onChange={(val) => {
                  setStatusFilter(val);
                  setPageNumber(1);
                }}
                options={[
                  { value: "", label: isAr ? "كافة الحالات" : "All Statuses" },
                  { value: "active", label: isAr ? "نشط فقط" : "Active only" },
                  { value: "pending", label: isAr ? "في انتظار التفعيل" : "Invite Pending" },
                  { value: "inactive", label: isAr ? "معطّل" : "Deactivated" },
                ]}
              />
            </div>
          </div>
        </div>

        {/* Users Table */}
        <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-900">
          <div className="overflow-x-auto">
            <table className="w-full text-start text-sm">
              <thead className="border-b border-gray-200 bg-gray-50/75 text-xs uppercase text-gray-500 dark:border-gray-800 dark:bg-gray-800/50 dark:text-gray-400">
                <tr>
                  <th className="px-6 py-4 text-start font-semibold">{isAr ? "المسؤول" : "User"}</th>
                  <th className="px-6 py-4 text-start font-semibold">{isAr ? "الدور" : "Role"}</th>
                  <th className="px-6 py-4 text-start font-semibold">{isAr ? "الحالة" : "Status"}</th>
                  <th className="px-6 py-4 text-start font-semibold">{isAr ? "تاريخ الإنشاء / الدعوة" : "Created / Invited"}</th>
                  <th className="px-6 py-4 text-end font-semibold">{isAr ? "الإجراءات" : "Actions"}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 dark:divide-gray-800">
                {loading ? (
                  <tr>
                    <td colSpan={5} className="py-12 text-center text-gray-500 dark:text-gray-400">
                      <div className="flex flex-col items-center justify-center gap-2">
                        <div className="h-6 w-6 animate-spin rounded-full border-2 border-brand-500 border-t-transparent" />
                        <span className="text-xs">{isAr ? "جاري تحميل المستخدمين..." : "Loading users..."}</span>
                      </div>
                    </td>
                  </tr>
                ) : users.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-12 text-center text-gray-500 dark:text-gray-400">
                      <div className="flex flex-col items-center justify-center gap-1">
                        <svg className="h-10 w-10 text-gray-300 dark:text-gray-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
                        </svg>
                        <p className="font-medium text-gray-600 dark:text-gray-300">
                          {isAr ? "لم يتم العثور على أي مستخدمين" : "No users found"}
                        </p>
                        <p className="text-xs text-gray-400">
                          {isAr ? "جرب تغيير معايير البحث أو الفلترة" : "Try adjusting your search or filters"}
                        </p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  users.map((u) => {
                    const isSelf = currentUser?.id === u.id;
                    const isPendingInvite = u.isActive && !u.inviteAcceptedAtUtc;

                    return (
                      <tr key={u.id} className="hover:bg-gray-50/50 dark:hover:bg-gray-800/40 transition-colors">
                        {/* User Cell */}
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-brand-50 dark:bg-brand-950/60 text-brand-600 dark:text-brand-400 font-bold border border-brand-200 dark:border-brand-900/50">
                              {(u.avatarThumbnailUrl || u.avatarUrl) ? (
                                <img
                                  src={resolveMediaUrl(u.avatarThumbnailUrl || u.avatarUrl || "")}
                                  alt={u.fullName}
                                  className="h-full w-full object-cover"
                                />
                              ) : (
                                u.fullName.charAt(0) || "U"
                              )}
                            </div>
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="font-semibold text-gray-900 dark:text-white">
                                  {u.fullName}
                                </span>
                                {isSelf && (
                                  <span className="rounded bg-gray-100 px-1.5 py-0.5 text-[10px] font-medium text-gray-600 dark:bg-gray-800 dark:text-gray-300">
                                    {isAr ? "أنت" : "You"}
                                  </span>
                                )}
                              </div>
                              <span className="block text-xs text-gray-500 dark:text-gray-400">
                                {u.email}
                              </span>
                            </div>
                          </div>
                        </td>

                        {/* Role Cell */}
                        <td className="px-6 py-4">
                          <span className={`inline-flex items-center rounded-lg border px-2.5 py-1 text-xs font-semibold ${getRoleBadge(u.role)}`}>
                            {u.role}
                          </span>
                        </td>

                        {/* Status Cell */}
                        <td className="px-6 py-4">
                          {!u.isActive ? (
                            <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 px-2.5 py-1 text-xs font-medium text-rose-700 dark:bg-rose-950/40 dark:text-rose-400 border border-rose-200 dark:border-rose-900/40">
                              <span className="h-1.5 w-1.5 rounded-full bg-rose-500" />
                              {isAr ? "معطّل" : "Deactivated"}
                            </span>
                          ) : isPendingInvite ? (
                            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-700 dark:bg-amber-950/40 dark:text-amber-400 border border-amber-200 dark:border-amber-900/40">
                              <span className="h-1.5 w-1.5 rounded-full bg-amber-500 animate-pulse" />
                              {isAr ? "في انتظار التفعيل" : "Invite Pending"}
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-900/40">
                              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                              {isAr ? "نشط" : "Active"}
                            </span>
                          )}
                        </td>

                        {/* Date Cell */}
                        <td className="px-6 py-4 text-xs text-gray-500 dark:text-gray-400">
                          <div>
                            {new Date(u.createdAtUtc).toLocaleDateString(isAr ? "ar-EG" : "en-US", {
                              year: "numeric",
                              month: "short",
                              day: "numeric",
                            })}
                          </div>
                          {isPendingInvite && u.invitedAtUtc && (
                            <div className="text-[11px] text-amber-600 dark:text-amber-400 mt-0.5">
                              {isAr ? "أُرسلت الدعوة" : "Invited"}:{" "}
                              {new Date(u.invitedAtUtc).toLocaleDateString(isAr ? "ar-EG" : "en-US", {
                                month: "short",
                                day: "numeric",
                              })}
                            </div>
                          )}
                        </td>

                        {/* Actions Cell */}
                        <td className="px-6 py-4 text-end">
                          <div className="inline-flex items-center gap-1.5 justify-end">
                            {canManage && (
                              <>
                                {/* Change Role Button */}
                                <button
                                  onClick={() => {
                                    setRoleModalUser(u);
                                    setSelectedRole(u.role);
                                  }}
                                  title={isAr ? "تغيير الدور والصلاحيات" : "Change Role"}
                                  className="rounded-lg p-1.5 text-gray-500 hover:bg-gray-100 hover:text-gray-900 dark:text-gray-400 dark:hover:bg-gray-800 dark:hover:text-white transition-colors"
                                >
                                  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                                  </svg>
                                </button>

                                {/* Resend Invite Button (if pending) */}
                                {isPendingInvite && (
                                  <button
                                    onClick={() => handleResendInvite(u)}
                                    title={isAr ? "إعادة إرسال رابط الدعوة" : "Resend Invite Link"}
                                    disabled={actionLoading}
                                    className="rounded-lg p-1.5 text-amber-600 hover:bg-amber-50 dark:text-amber-400 dark:hover:bg-amber-950/40 transition-colors"
                                  >
                                    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                                    </svg>
                                  </button>
                                )}

                                {/* Toggle Active/Deactivate Button */}
                                {!isSelf && (
                                  <button
                                    onClick={() => promptToggleStatus(u)}
                                    title={u.isActive ? (isAr ? "تعطيل الحساب" : "Deactivate Account") : isAr ? "تفعيل الحساب" : "Activate Account"}
                                    className={`rounded-lg p-1.5 transition-colors ${
                                      u.isActive
                                        ? "text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/40"
                                        : "text-emerald-600 hover:bg-emerald-50 dark:text-emerald-400 dark:hover:bg-emerald-950/40"
                                    }`}
                                  >
                                    {u.isActive ? (
                                      <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636" />
                                      </svg>
                                    ) : (
                                      <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                                      </svg>
                                    )}
                                  </button>
                                )}
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination Footer */}
          {!loading && totalCount > 0 && (
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-gray-200 px-6 py-4 dark:border-gray-800">
              <div className="flex items-center gap-3 text-xs text-gray-500 dark:text-gray-400">
                <span>
                  {isAr
                    ? `عرض ${(pageNumber - 1) * pageSize + 1} إلى ${Math.min(pageNumber * pageSize, totalCount)} من أصل ${totalCount} مستخدم`
                    : `Showing ${(pageNumber - 1) * pageSize + 1} to ${Math.min(pageNumber * pageSize, totalCount)} of ${totalCount} users`}
                </span>
                <div className="w-32">
                  <CustomSelect
                    direction="up"
                    value={String(pageSize)}
                    onChange={(val) => {
                      setPageSize(Number(val));
                      setPageNumber(1);
                    }}
                    options={[
                      { value: "5", label: `5 / ${isAr ? "صفحة" : "page"}` },
                      { value: "10", label: `10 / ${isAr ? "صفحة" : "page"}` },
                      { value: "20", label: `20 / ${isAr ? "صفحة" : "page"}` },
                      { value: "50", label: `50 / ${isAr ? "صفحة" : "page"}` },
                    ]}
                  />
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  disabled={pageNumber <= 1}
                  onClick={() => setPageNumber((p) => Math.max(1, p - 1))}
                  className="rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed dark:border-gray-800 dark:text-gray-300 dark:hover:bg-gray-800"
                >
                  {isAr ? "السابق" : "Previous"}
                </button>
                {Array.from({ length: Math.max(1, totalPages) }, (_, i) => i + 1).map((p) => (
                  <button
                    key={p}
                    onClick={() => setPageNumber(p)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                      p === pageNumber
                        ? "bg-brand-600 text-white"
                        : "border border-gray-200 text-gray-700 hover:bg-gray-50 dark:border-gray-800 dark:text-gray-300 dark:hover:bg-gray-800"
                    }`}
                  >
                    {p}
                  </button>
                ))}
                <button
                  disabled={pageNumber >= totalPages}
                  onClick={() => setPageNumber((p) => Math.min(totalPages, p + 1))}
                  className="rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed dark:border-gray-800 dark:text-gray-300 dark:hover:bg-gray-800"
                >
                  {isAr ? "التالي" : "Next"}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Add User Modal */}
        {showInviteModal && mounted && createPortal(
          <div
            role="dialog"
            aria-modal="true"
            onClick={() => {
              if (!actionLoading) setShowInviteModal(false);
            }}
            className="fixed inset-0 z-[999999] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm overscroll-contain animate-in fade-in duration-150"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl dark:bg-gray-900 border border-gray-100 dark:border-gray-800"
            >
              <div className="flex items-center justify-between border-b border-gray-100 pb-4 dark:border-gray-800">
                <h3 className="text-lg font-bold text-gray-900 dark:text-white">
                  {isAr ? "إضافة مسؤول جديد" : "Add New Administrator"}
                </h3>
                <button
                  onClick={() => setShowInviteModal(false)}
                  className="rounded-lg p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600 dark:hover:bg-gray-800"
                >
                  ✕
                </button>
              </div>

              {inviteFormError && (
                <div className="mt-4 rounded-xl bg-red-50 p-3 text-xs text-red-700 border border-red-200 dark:bg-red-950/30 dark:border-red-900/50 dark:text-red-400">
                  {inviteFormError.includes(" • ") ? (
                    <ul className="list-disc list-inside space-y-1">
                      {inviteFormError.split(" • ").map((msg, idx) => (
                        <li key={idx}>{msg}</li>
                      ))}
                    </ul>
                  ) : (
                    inviteFormError
                  )}
                </div>
              )}

              <form onSubmit={handleInviteSubmit} className="mt-4 space-y-4">
                <div>
                  <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                    {isAr ? "الاسم الكامل" : "Full Name"} <span className="text-brand-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={inviteFullName}
                    onChange={(e) => setInviteFullName(e.target.value)}
                    placeholder={isAr ? "مثال: م. أحمد الخالد" : "e.g. John Doe"}
                    className="w-full rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm text-gray-900 focus:border-brand-500 focus:outline-none dark:border-gray-800 dark:bg-gray-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                    {isAr ? "البريد الإلكتروني المعتمد" : "Email Address"} <span className="text-brand-500">*</span>
                  </label>
                  <input
                    type="email"
                    required
                    value={inviteEmail}
                    onChange={(e) => setInviteEmail(e.target.value)}
                    placeholder="user@halagroup.com"
                    dir="ltr"
                    className="w-full rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm text-gray-900 focus:border-brand-500 focus:outline-none dark:border-gray-800 dark:bg-gray-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                    {isAr ? "كلمة المرور" : "Password"} <span className="text-brand-500">*</span>
                  </label>
                  <div className="relative" dir="ltr">
                    <input
                      type={showInvitePassword ? "text" : "password"}
                      required
                      minLength={8}
                      value={invitePassword}
                      onChange={(e) => setInvitePassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full rounded-xl border border-gray-200 bg-white px-4 py-2.5 pr-11 text-left text-sm text-gray-900 focus:border-brand-500 focus:outline-none dark:border-gray-800 dark:bg-gray-900 dark:text-white"
                    />
                    <button
                      type="button"
                      onClick={() => setShowInvitePassword((prev) => !prev)}
                      aria-label={showInvitePassword ? (isAr ? "إخفاء كلمة المرور" : "Hide password") : (isAr ? "إظهار كلمة المرور" : "Show password")}
                      className="absolute inset-y-0 right-0 flex items-center px-3 text-gray-400 hover:text-gray-600 dark:text-gray-500 dark:hover:text-gray-300"
                    >
                      {showInvitePassword ? (
                        <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                        </svg>
                      ) : (
                        <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                        </svg>
                      )}
                    </button>
                  </div>
                  <p className="mt-1 text-[11px] text-gray-500 dark:text-gray-400">
                    {isAr
                      ? "8 أحرف على الأقل تشمل حرف كبير، حرف صغير، رقم، ورمز خاص."
                      : "At least 8 characters including uppercase, lowercase, number, and symbol."}
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                    {isAr ? "الدور الوظيفي والصلاحيات" : "Role & Permissions"} <span className="text-brand-500">*</span>
                  </label>
                  <CustomSelect
                    value={inviteRole}
                    onChange={(val) => setInviteRole(val)}
                    options={[
                      { value: "Editor", label: isAr ? "Editor (محرر - إدارة المعارض والقطاعات)" : "Editor (Manages content)" },
                      { value: "Admin", label: isAr ? "Admin (مسؤول - صلاحيات شاملة باستثناء إعدادات النظام الحساسة)" : "Admin (Full operations)" },
                      { value: "Viewer", label: isAr ? "Viewer (مشاهد - للاطلاع والتقارير فقط)" : "Viewer (Read-only)" },
                      ...(currentUser?.roles?.includes("SuperAdmin")
                        ? [{ value: "SuperAdmin", label: isAr ? "SuperAdmin (مدير النظام الأعلى)" : "SuperAdmin (Full system)" }]
                        : []),
                    ]}
                  />
                </div>

                <div className="flex items-center justify-end gap-3 pt-3">
                  <button
                    type="button"
                    disabled={actionLoading}
                    onClick={() => setShowInviteModal(false)}
                    className="rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-semibold text-gray-600 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
                  >
                    {isAr ? "إلغاء" : "Cancel"}
                  </button>
                  <button
                    type="submit"
                    disabled={actionLoading}
                    className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-50"
                  >
                    {actionLoading && <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />}
                    <span>{isAr ? "إنشاء الحساب" : "Create Account"}</span>
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body
        )}

        {/* Change Role Modal */}
        {roleModalUser && mounted && createPortal(
          <div
            role="dialog"
            aria-modal="true"
            onClick={() => {
              if (!actionLoading) setRoleModalUser(null);
            }}
            className="fixed inset-0 z-[999999] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm overscroll-contain animate-in fade-in duration-150"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-md max-h-[90vh] overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl dark:bg-gray-900 border border-gray-100 dark:border-gray-800"
            >
              <h3 className="text-lg font-bold text-gray-900 dark:text-white">
                {isAr ? "تغيير الدور والصلاحيات" : "Change User Role"}
              </h3>
              <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                {isAr
                  ? `تعديل الدور الوظيفي للمستخدم (${roleModalUser.fullName})`
                  : `Update role for ${roleModalUser.fullName}`}
              </p>

              <div className="mt-4 space-y-4">
                <div>
                  <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                    {isAr ? "الدور الجديد" : "New Role"}
                  </label>
                  <CustomSelect
                    value={selectedRole}
                    onChange={(val) => setSelectedRole(val)}
                    options={[
                      { value: "Editor", label: "Editor" },
                      { value: "Admin", label: "Admin" },
                      { value: "Viewer", label: "Viewer" },
                      ...(currentUser?.roles?.includes("SuperAdmin")
                        ? [{ value: "SuperAdmin", label: "SuperAdmin" }]
                        : []),
                    ]}
                  />
                </div>

                <div className="rounded-xl bg-amber-50 p-3 text-xs text-amber-800 dark:bg-amber-950/30 dark:text-amber-300 leading-relaxed border border-amber-200 dark:border-amber-900/40">
                  ⚠️ {isAr
                    ? "تغيير الدور سيؤدي لإبطال جميع الجلسات النشطة للمستخدم فوراً وتحديث الختم الأمني (Security Stamp)، وسيتطلب منه إعادة تسجيل الدخول للحصول على صلاحياته الجديدة."
                    : "Changing role will immediately invalidate all active sessions and refresh tokens."}
                </div>

                <div className="flex items-center justify-end gap-3 pt-2">
                  <button
                    type="button"
                    disabled={actionLoading}
                    onClick={() => setRoleModalUser(null)}
                    className="rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-semibold text-gray-600 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
                  >
                    {isAr ? "إلغاء" : "Cancel"}
                  </button>
                  <button
                    type="button"
                    disabled={actionLoading || selectedRole === roleModalUser.role}
                    onClick={handleUpdateRole}
                    className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-50"
                  >
                    {actionLoading && <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />}
                    <span>{isAr ? "حفظ التغيير" : "Save Changes"}</span>
                  </button>
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}

        {/* Global Confirm Modal for Status Toggle */}
        <ConfirmModal
          isOpen={confirmState.isOpen}
          title={confirmState.title}
          message={confirmState.message}
          confirmText={confirmState.confirmText}
          variant={confirmState.variant}
          loading={actionLoading}
          onClose={() => setConfirmState((prev) => ({ ...prev, isOpen: false }))}
          onConfirm={confirmState.onConfirm}
        />
      </div>
    </AuthGuard>
  );
}
