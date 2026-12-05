"use client";

import React, { useCallback, useEffect, useState } from "react";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { Link } from "@/i18n/routing";
import { useLanguage } from "@/context/LanguageContext";
import { ConfirmModal } from "@/components/ui/modal/ConfirmModal";
import { renderSectionIcon } from "@/components/landing/HomeSectionIcons";
import {
  AdminServicePageListItemDto,
  deleteAdminServicePage,
  getAdminServicePages,
  reorderAdminServicePages,
} from "@/lib/api/servicePages";
import { revalidateServicePagesAction } from "@/actions/servicePages";

export default function AdminServicePagesListPage() {
  const { language, dir } = useLanguage();
  const isAr = language === "ar";

  const [items, setItems] = useState<AdminServicePageListItemDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [reordering, setReordering] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<AdminServicePageListItemDto | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getAdminServicePages();
      setItems(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : isAr ? "فشل تحميل صفحات الخدمات." : "Failed to load service pages.");
    } finally {
      setLoading(false);
    }
  }, [isAr]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleMove = async (index: number, direction: -1 | 1) => {
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= items.length) return;

    const next = [...items];
    const [moved] = next.splice(index, 1);
    next.splice(targetIdx, 0, moved);
    setItems(next);
    setReordering(true);
    setError(null);

    try {
      await reorderAdminServicePages(next.map((x) => x.id));
      await revalidateServicePagesAction();
      setToast(isAr ? "تم تحديث الترتيب بنجاح." : "Order updated.");
      setTimeout(() => setToast(null), 2500);
    } catch (err) {
      setError(err instanceof Error ? err.message : isAr ? "فشل حفظ الترتيب." : "Failed to save order.");
      void loadData();
    } finally {
      setReordering(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    const target = deleteTarget;
    setDeleteTarget(null);
    setError(null);

    try {
      await deleteAdminServicePage(target.id);
      await revalidateServicePagesAction(target.slug);
      setItems((prev) => prev.filter((x) => x.id !== target.id));
      setToast(isAr ? "تم حذف صفحة الخدمة بنجاح." : "Service page deleted.");
      setTimeout(() => setToast(null), 3000);
    } catch (err) {
      setError(err instanceof Error ? err.message : isAr ? "فشل حذف صفحة الخدمة." : "Failed to delete service page.");
    }
  };

  return (
    <AuthGuard requiredPermission="Permissions.ServicePages.Read">
      <div dir={dir} className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
              {isAr ? "صفحات الخدمات" : "Service Pages"}
            </h1>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
              {isAr
                ? "إدارة صفحات الخدمات العامة (مثل معارض الـ B2B)، المميزات، المعارض المرتبطة، وأزرار التواصل."
                : "Manage public service pages, benefits, linked exhibitions, and CTAs."}
            </p>
          </div>

          <Link
            href="/admin/pages/services/new"
            data-testid="create-service-page-btn"
            className="inline-flex items-center gap-2 rounded-xl bg-brand-600 hover:bg-brand-700 px-4 py-2.5 text-sm font-semibold text-white transition-colors"
          >
            <span>+</span>
            <span>{isAr ? "إضافة صفحة خدمة" : "New Service Page"}</span>
          </Link>
        </div>

        {toast && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700 dark:border-emerald-800/40 dark:bg-emerald-950/30 dark:text-emerald-300">
            {toast}
          </div>
        )}

        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-800/40 dark:bg-red-950/30 dark:text-red-300">
            {error}
          </div>
        )}

        {loading ? (
          <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-8 text-center text-sm text-gray-500">
            {isAr ? "جاري التحميل..." : "Loading..."}
          </div>
        ) : items.length === 0 ? (
          <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-10 text-center">
            <p className="text-sm text-gray-500 dark:text-gray-400">
              {isAr ? "لا توجد صفحات خدمات بعد." : "No service pages yet."}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 dark:bg-gray-800/60 text-xs uppercase text-gray-500 dark:text-gray-400">
                <tr>
                  <th className="px-4 py-3 text-start">{isAr ? "الترتيب" : "Order"}</th>
                  <th className="px-4 py-3 text-start">{isAr ? "الخدمة" : "Service"}</th>
                  <th className="px-4 py-3 text-start">{isAr ? "الحالة" : "Status"}</th>
                  <th className="px-4 py-3 text-start">{isAr ? "المميزات / المعارض" : "Benefits / Expos"}</th>
                  <th className="px-4 py-3 text-end">{isAr ? "إجراءات" : "Actions"}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                {items.map((item, idx) => (
                  <tr key={item.id} data-testid={`service-row-${item.slug}`} className="hover:bg-gray-50/70 dark:hover:bg-gray-800/30">
                    <td className="px-4 py-3 whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          disabled={idx === 0 || reordering}
                          onClick={() => handleMove(idx, -1)}
                          aria-label={isAr ? "تحريك لأعلى" : "Move up"}
                          className="rounded-lg border border-gray-200 dark:border-gray-700 px-2 py-1 text-xs disabled:opacity-40 hover:bg-gray-100 dark:hover:bg-gray-800"
                        >
                          ↑
                        </button>
                        <button
                          type="button"
                          disabled={idx === items.length - 1 || reordering}
                          onClick={() => handleMove(idx, 1)}
                          aria-label={isAr ? "تحريك لأسفل" : "Move down"}
                          className="rounded-lg border border-gray-200 dark:border-gray-700 px-2 py-1 text-xs disabled:opacity-40 hover:bg-gray-100 dark:hover:bg-gray-800"
                        >
                          ↓
                        </button>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-lg bg-brand-50 dark:bg-brand-950/50 text-brand-600 dark:text-brand-400 flex items-center justify-center shrink-0">
                          {renderSectionIcon(item.iconKey, "w-4 h-4")}
                        </div>
                        <div>
                          <div className="font-semibold text-gray-900 dark:text-white">{item.title}</div>
                          <div className="text-xs text-gray-500 font-mono" dir="ltr">/services/{item.slug}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1.5">
                        <span
                          className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
                            item.isPublished
                              ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300"
                              : "bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300"
                          }`}
                        >
                          {item.isPublished ? (isAr ? "منشورة" : "Published") : isAr ? "مسودة" : "Draft"}
                        </span>
                        {item.showInNavigation && (
                          <span className="inline-flex items-center rounded-full bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300 px-2.5 py-0.5 text-xs font-medium">
                            {isAr ? "في القائمة" : "In Nav"}
                          </span>
                        )}
                        {item.showOnHome && (
                          <span className="inline-flex items-center rounded-full bg-brand-50 text-brand-700 dark:bg-brand-950/40 dark:text-brand-300 px-2.5 py-0.5 text-xs font-medium">
                            {isAr ? "في الرئيسية" : "On Home"}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs text-gray-600 dark:text-gray-300">
                      <span>{item.benefitCount} {isAr ? "مميزات" : "benefits"}</span>
                      <span className="mx-1.5 text-gray-300 dark:text-gray-700">·</span>
                      <span>{item.exhibitionCount} {isAr ? "معارض" : "exhibitions"}</span>
                    </td>
                    <td className="px-4 py-3 text-end whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        {item.isPublished && (
                          <Link
                            href={`/services/${item.slug}`}
                            target="_blank"
                            className="rounded-lg border border-gray-200 dark:border-gray-700 px-3 py-1.5 text-xs font-medium text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800"
                          >
                            {isAr ? "معاينة" : "View"}
                          </Link>
                        )}
                        <Link
                          href={`/admin/pages/services/${item.id}/edit`}
                          data-testid={`edit-service-${item.slug}`}
                          className="rounded-lg bg-gray-900 dark:bg-white text-white dark:text-gray-900 px-3 py-1.5 text-xs font-semibold hover:opacity-90"
                        >
                          {isAr ? "تعديل" : "Edit"}
                        </Link>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(item)}
                          className="rounded-lg border border-red-200 dark:border-red-900/50 px-3 py-1.5 text-xs font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30"
                        >
                          {isAr ? "حذف" : "Delete"}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <ConfirmModal
          isOpen={Boolean(deleteTarget)}
          onClose={() => setDeleteTarget(null)}
          onConfirm={handleConfirmDelete}
          title={isAr ? "حذف صفحة الخدمة" : "Delete Service Page"}
          message={
            isAr
              ? `هل أنت متأكد من حذف "${deleteTarget?.title}"؟ لن يتم حذف المعارض المرتبطة.`
              : `Delete "${deleteTarget?.title}"? Linked exhibitions will NOT be deleted.`
          }
          confirmText={isAr ? "حذف" : "Delete"}
          cancelText={isAr ? "إلغاء" : "Cancel"}
          variant="danger"
        />
      </div>
    </AuthGuard>
  );
}
