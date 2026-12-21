"use client";

import { matchesSearch, searchTokens } from "@/lib/utils/search";

import React, { useEffect, useState, useCallback, useMemo } from "react";
import { createPortal } from "react-dom";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { useLanguage } from "@/context/LanguageContext";
import {
  getAdminVisitorServices,
  activateVisitorService,
  deactivateVisitorService,
  reorderVisitorServices,
} from "@/lib/api/admin/visitorServices";
import {
  createVisitorServiceAction,
  updateVisitorServiceAction,
  deleteVisitorServiceAction,
  revalidateVisitorServicesCache,
} from "@/actions/visitorServices";
import { getAccessToken } from "@/lib/api/auth";
import {
  AdminVisitorService,
  CreateVisitorServicePayload,
  UpdateVisitorServicePayload,
  VisitorServiceTranslation,
} from "@/types/entities";
import { ConfirmModal } from "@/components/ui/modal/ConfirmModal";
import { FileUploadField } from "@/components/common/FileUploadField";
import { ServiceIcon } from "@/components/common/ServiceIcon";
import { ApiError } from "@/lib/api/config";

type LangTab = "ar" | "en" | "tr";

function generateEnglishSlug(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[\s_\\/.]+/g, "-")
    .replace(/[^a-z0-9-]/g, "")
    .replace(/-+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export default function AdminVisitorServicesPage() {
  const { language, dir } = useLanguage();
  const isAr = language === "ar" || dir === "rtl";

  const [services, setServices] = useState<AdminVisitorService[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");

  // Modal state
  const [mounted, setMounted] = useState(false);
  const [showFormModal, setShowFormModal] = useState(false);
  const [editingService, setEditingService] = useState<AdminVisitorService | null>(null);
  const [activeTab, setActiveTab] = useState<LangTab>("ar");

  // Form fields
  const [formSlug, setFormSlug] = useState("");
  const [slugManuallyEdited, setSlugManuallyEdited] = useState(false);
  const [formIconUrl, setFormIconUrl] = useState("");
  const [formDisplayOrder, setFormDisplayOrder] = useState<number>(0);
  const [formTranslations, setFormTranslations] = useState<
    Record<LangTab, { name: string; description: string }>
  >({
    ar: { name: "", description: "" },
    en: { name: "", description: "" },
    tr: { name: "", description: "" },
  });
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  // Confirm modal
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

  useEffect(() => {
    setMounted(true);
  }, []);

  const fetchServices = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getAdminVisitorServices(language, getAccessToken() || undefined);
      setServices(Array.isArray(data) ? data : []);
    } catch (err: unknown) {
      setError(
        err instanceof ApiError
          ? err.message
          : isAr
          ? "فشل تحميل خدمات الزوار من الخادم."
          : "Failed to load visitor services."
      );
    } finally {
      setLoading(false);
    }
  }, [language, isAr]);

  useEffect(() => {
    fetchServices();
  }, [fetchServices]);

  const filteredServices = useMemo(() => {
    if (!searchQuery.trim()) return services;
    const tokens = searchTokens(searchQuery);
    return services.filter((s) => matchesSearch(tokens, s.name, s.slug, ...s.translations.map((t) => t.name)));
  }, [services, searchQuery]);

  const openCreateModal = () => {
    setEditingService(null);
    setActiveTab("ar");
    setFormSlug("");
    setSlugManuallyEdited(false);
    setFormIconUrl("");
    setFormDisplayOrder(services.length + 1);
    setFormTranslations({
      ar: { name: "", description: "" },
      en: { name: "", description: "" },
      tr: { name: "", description: "" },
    });
    setFormError(null);
    setFieldErrors({});
    setShowFormModal(true);
  };

  const openEditModal = (svc: AdminVisitorService) => {
    setEditingService(svc);
    setActiveTab("ar");
    setFormSlug(svc.slug);
    setSlugManuallyEdited(true);
    setFormIconUrl(svc.iconUrl || "");
    setFormDisplayOrder(svc.displayOrder);

    const map: Record<LangTab, { name: string; description: string }> = {
      ar: { name: "", description: "" },
      en: { name: "", description: "" },
      tr: { name: "", description: "" },
    };
    svc.translations.forEach((t) => {
      const loc = t.locale.toLowerCase() as LangTab;
      if (loc === "ar" || loc === "en" || loc === "tr") {
        map[loc] = { name: t.name || "", description: t.description || "" };
      }
    });

    setFormTranslations(map);
    setFormError(null);
    setFieldErrors({});
    setShowFormModal(true);
  };

  const updateTranslationField = (
    locale: LangTab,
    field: "name" | "description",
    value: string
  ) => {
    setFormTranslations((prev) => ({
      ...prev,
      [locale]: { ...prev[locale], [field]: value },
    }));

    // Auto-fill slug from English name only (never Arabic), if not manually edited
    if (locale === "en" && field === "name" && !slugManuallyEdited) {
      setFormSlug(generateEnglishSlug(value));
    }
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setFieldErrors({});

    const translationsPayload: VisitorServiceTranslation[] = [];
    (["ar", "en", "tr"] as LangTab[]).forEach((loc) => {
      const t = formTranslations[loc];
      if (t.name.trim()) {
        translationsPayload.push({
          locale: loc,
          name: t.name.trim(),
          description: t.description.trim() || null,
        });
      }
    });

    if (translationsPayload.length === 0) {
      setFormError(
        isAr
          ? "يجب إدخال اسم الخدمة بلغة واحدة على الأقل."
          : "Please enter a service name in at least one language."
      );
      return;
    }

    setActionLoading(true);
    try {
      const token = getAccessToken() || undefined;

      if (editingService) {
        const payload: UpdateVisitorServicePayload = {
          slug: formSlug.trim() || undefined,
          iconUrl: formIconUrl.trim() || undefined,
          displayOrder: Number(formDisplayOrder) || 0,
          translations: translationsPayload,
        };
        const res = await updateVisitorServiceAction(editingService.id, payload, language, token);
        if (!res.success) {
          setFormError(res.error || (isAr ? "فشل تحديث الخدمة." : "Failed to update service."));
          if (res.fieldErrors) setFieldErrors(res.fieldErrors);
          return;
        }
        setSuccessMsg(isAr ? "تم تحديث خدمة الزوار بنجاح." : "Visitor service updated successfully.");
      } else {
        const payload: CreateVisitorServicePayload = {
          slug: formSlug.trim() || undefined,
          iconUrl: formIconUrl.trim() || undefined,
          displayOrder: Number(formDisplayOrder) || 0,
          translations: translationsPayload,
        };
        const res = await createVisitorServiceAction(payload, language, token);
        if (!res.success) {
          setFormError(res.error || (isAr ? "فشل إنشاء الخدمة." : "Failed to create service."));
          if (res.fieldErrors) setFieldErrors(res.fieldErrors);
          return;
        }
        setSuccessMsg(
          isAr
            ? "تم إنشاء الخدمة بحالة (غير نشطة). يمكنك تفعيلها متى اكتملت الترجمتان العربية والإنجليزية."
            : "Visitor service created as Inactive. Activate it once Arabic and English names are ready."
        );
      }

      setShowFormModal(false);
      await fetchServices();
    } finally {
      setActionLoading(false);
    }
  };

  const promptToggleStatus = (svc: AdminVisitorService) => {
    const isDeactivating = svc.isActive;
    setConfirmState({
      isOpen: true,
      title: isDeactivating
        ? isAr
          ? `تعطيل "${svc.name}"`
          : `Deactivate "${svc.name}"`
        : isAr
        ? `تفعيل "${svc.name}"`
        : `Activate "${svc.name}"`,
      message: isDeactivating
        ? isAr
          ? "سيتم إخفاء هذه الخدمة من الموقع العام، مع بقائها ظاهرة على المعارض المرتبطة بها داخل لوحة التحكم."
          : "This service will be hidden from public pages while staying visible on existing exhibitions in the admin dashboard."
        : isAr
        ? "سيصبح بإمكان الزوار رؤية هذه الخدمة في الموقع العام وربطها بالمعارض الجديدة. يتطلب التفعيل وجود الاسم باللغة العربية."
        : "This service will become publicly visible and selectable for exhibitions. Activation requires an Arabic name.",
      confirmText: isDeactivating
        ? isAr
          ? "تعطيل الخدمة"
          : "Deactivate"
        : isAr
        ? "تفعيل الخدمة"
        : "Activate",
      variant: isDeactivating ? "warning" : "success",
      onConfirm: async () => {
        setActionLoading(true);
        setError(null);
        setSuccessMsg(null);
        try {
          if (isDeactivating) {
            await deactivateVisitorService(svc.id);
            await revalidateVisitorServicesCache(language);
            setSuccessMsg(isAr ? "تم تعطيل الخدمة بنجاح." : "Visitor service deactivated.");
          } else {
            await activateVisitorService(svc.id);
            await revalidateVisitorServicesCache(language);
            setSuccessMsg(isAr ? "تم تفعيل الخدمة بنجاح." : "Visitor service activated.");
          }
          setConfirmState((prev) => ({ ...prev, isOpen: false }));
          await fetchServices();
        } catch (err: unknown) {
          setConfirmState((prev) => ({ ...prev, isOpen: false }));
          setError(
            err instanceof ApiError
              ? err.message
              : isAr
              ? "فشل تغيير حالة الخدمة."
              : "Failed to change service status."
          );
        } finally {
          setActionLoading(false);
        }
      },
    });
  };

  const promptDelete = (svc: AdminVisitorService) => {
    setConfirmState({
      isOpen: true,
      title: isAr ? `حذف "${svc.name}" نهائياً` : `Delete "${svc.name}"`,
      message: isAr
        ? "هل أنت متأكد من حذف هذه الخدمة؟ لن يُسمح بالحذف إذا كانت مربوطة بأي معرض حالي."
        : "Are you sure you want to delete this service? Deletion is blocked if it is linked to any exhibition.",
      confirmText: isAr ? "حذف نهائي" : "Delete",
      variant: "danger",
      onConfirm: async () => {
        setActionLoading(true);
        setError(null);
        setSuccessMsg(null);
        try {
          const res = await deleteVisitorServiceAction(
            svc.id,
            language,
            getAccessToken() || undefined
          );
          setConfirmState((prev) => ({ ...prev, isOpen: false }));

          if (!res.success) {
            if (res.data?.status === 422 || res.error?.toLowerCase().includes("linked")) {
              setError(
                isAr
                  ? `تعذر حذف "${svc.name}" لأنها مربوطة بمعارض حالية. يُرجى استخدام زر "تعطيل" بدلاً من الحذف لإخفائها من الموقع العام مع الحفاظ على سجل المعارض.`
                  : `Cannot delete "${svc.name}" because it is linked to one or more exhibitions. Please Deactivate it instead to hide it from the public site.`
              );
            } else {
              setError(res.error || (isAr ? "فشل حذف الخدمة." : "Failed to delete service."));
            }
            return;
          }

          setSuccessMsg(isAr ? "تم حذف الخدمة بنجاح." : "Visitor service deleted.");
          await fetchServices();
        } finally {
          setActionLoading(false);
        }
      },
    });
  };

  const handleMove = async (index: number, direction: "up" | "down") => {
    if (searchQuery.trim()) return; // Reorder on full list only to keep DisplayOrder consistent
    const targetIndex = direction === "up" ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= services.length) return;

    const reordered = [...services];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(targetIndex, 0, moved);

    const payload = reordered.map((item, idx) => ({
      id: item.id,
      displayOrder: idx + 1,
    }));

    setActionLoading(true);
    setError(null);
    try {
      await reorderVisitorServices(payload);
      await revalidateVisitorServicesCache(language);
      await fetchServices();
      setSuccessMsg(isAr ? "تم حفظ الترتيب الجديد." : "Display order updated.");
    } catch (err: unknown) {
      setError(
        err instanceof ApiError
          ? err.message
          : isAr
          ? "فشل إعادة ترتيب الخدمات."
          : "Failed to reorder visitor services."
      );
    } finally {
      setActionLoading(false);
    }
  };

  const hasArAndEnNames =
    Boolean(formTranslations.ar.name.trim()) && Boolean(formTranslations.en.name.trim());

  return (
    <AuthGuard requiredPermission="Permissions.VisitorServices.Manage">
      <div className="space-y-6 pb-12">
        {/* Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-bold tracking-tight text-gray-900 dark:text-white sm:text-3xl">
                {isAr ? "برنامج الزوار الدوليين" : "International Visitor Services"}
              </h1>
              <span className="rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-semibold text-brand-600 dark:bg-brand-950/50 dark:text-brand-400">
                {services.length}
              </span>
            </div>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              {isAr
                ? "إدارة خدمات الوفود والزوار الدوليين المرتبطة بالمعارض وترتيب عرضها"
                : "Manage International Visitor Program services, translations, activation status, and display order"}
            </p>
          </div>

          <button
            onClick={openCreateModal}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-brand-700 transition-colors"
          >
            <span>+</span>
            <span>{isAr ? "إضافة خدمة زوار جديدة" : "Add Visitor Service"}</span>
          </button>
        </div>

        {/* Alerts */}
        {successMsg && (
          <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-medium text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-300">
            <span>{successMsg}</span>
            <button onClick={() => setSuccessMsg(null)} className="px-2">✕</button>
          </div>
        )}
        {error && (
          <div
            role="alert"
            className="flex items-center justify-between rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm font-medium text-rose-800 dark:border-rose-900/50 dark:bg-rose-950/30 dark:text-rose-300"
          >
            <span>{error}</span>
            <button onClick={() => setError(null)} className="px-2">✕</button>
          </div>
        )}

        {/* Search Bar */}
        <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-900">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={isAr ? "ابحث باسم الخدمة أو الـ Slug..." : "Search by service name or slug..."}
            className="w-full max-w-md rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm text-gray-900 focus:border-brand-500 focus:outline-none dark:border-gray-800 dark:bg-gray-950 dark:text-white"
          />
        </div>

        {/* Table */}
        <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-900">
          <div className="overflow-x-auto">
            <table className="w-full text-start text-sm">
              <thead className="border-b border-gray-200 bg-gray-50/75 text-xs uppercase text-gray-500 dark:border-gray-800 dark:bg-gray-800/50 dark:text-gray-400">
                <tr>
                  <th className="px-4 py-3.5 text-start font-semibold">{isAr ? "الترتيب" : "Order"}</th>
                  <th className="px-4 py-3.5 text-start font-semibold">{isAr ? "الأيقونة" : "Icon"}</th>
                  <th className="px-4 py-3.5 text-start font-semibold">{isAr ? "الاسم" : "Name"}</th>
                  <th className="px-4 py-3.5 text-start font-semibold">Slug</th>
                  <th className="px-4 py-3.5 text-start font-semibold">{isAr ? "الحالة" : "Status"}</th>
                  <th className="px-4 py-3.5 text-end font-semibold">{isAr ? "الإجراءات" : "Actions"}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 dark:divide-gray-800">
                {loading ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-gray-500">
                      <div className="inline-block h-6 w-6 animate-spin rounded-full border-2 border-brand-500 border-t-transparent" />
                    </td>
                  </tr>
                ) : filteredServices.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-gray-500 dark:text-gray-400">
                      {isAr ? "لا توجد خدمات زوار مطابقة." : "No visitor services found."}
                    </td>
                  </tr>
                ) : (
                  filteredServices.map((svc, idx) => (
                    <tr key={svc.id} className="hover:bg-gray-50/60 dark:hover:bg-gray-800/40 transition-colors">
                      {/* Order + Up/Down */}
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-1.5">
                          <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-gray-100 text-xs font-bold text-gray-700 dark:bg-gray-800 dark:text-gray-200">
                            {svc.displayOrder}
                          </span>
                          {!searchQuery.trim() && (
                            <div className="flex flex-col gap-0.5">
                              <button
                                type="button"
                                disabled={idx === 0 || actionLoading}
                                onClick={() => handleMove(idx, "up")}
                                aria-label={isAr ? "تحريك للأعلى" : "Move up"}
                                className="rounded px-1 text-[10px] leading-none text-gray-500 hover:bg-gray-200 disabled:opacity-30 dark:hover:bg-gray-700"
                              >
                                ▲
                              </button>
                              <button
                                type="button"
                                disabled={idx === filteredServices.length - 1 || actionLoading}
                                onClick={() => handleMove(idx, "down")}
                                aria-label={isAr ? "تحريك للأسفل" : "Move down"}
                                className="rounded px-1 text-[10px] leading-none text-gray-500 hover:bg-gray-200 disabled:opacity-30 dark:hover:bg-gray-700"
                              >
                                ▼
                              </button>
                            </div>
                          )}
                        </div>
                      </td>

                      {/* Icon */}
                      <td className="px-4 py-3.5">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-gray-200 bg-gray-50 p-1.5 dark:border-gray-700 dark:bg-gray-800">
                          <ServiceIcon iconUrl={svc.iconUrl} alt={svc.name} sizeClass="w-6 h-6" />
                        </div>
                      </td>

                      {/* Name + Description */}
                      <td className="px-4 py-3.5">
                        <div className="font-semibold text-gray-900 dark:text-white">{svc.name}</div>
                        {svc.description && (
                          <div className="mt-0.5 text-xs text-gray-500 dark:text-gray-400 line-clamp-1 max-w-xs">
                            {svc.description}
                          </div>
                        )}
                      </td>

                      {/* Slug */}
                      <td className="px-4 py-3.5 font-mono text-xs text-gray-500 dark:text-gray-400" dir="ltr">
                        {svc.slug}
                      </td>

                      {/* Status */}
                      <td className="px-4 py-3.5">
                        {svc.isActive ? (
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700 border border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-400 dark:border-emerald-900/40">
                            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                            {isAr ? "نشط" : "Active"}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-gray-100 px-2.5 py-1 text-xs font-medium text-gray-600 border border-gray-200 dark:bg-gray-800 dark:text-gray-400 dark:border-gray-700">
                            <span className="h-1.5 w-1.5 rounded-full bg-gray-400" />
                            {isAr ? "غير نشط" : "Inactive"}
                          </span>
                        )}
                      </td>

                      {/* Actions */}
                      <td className="px-4 py-3.5 text-end">
                        <div className="inline-flex items-center gap-1.5 justify-end">
                          <button
                            type="button"
                            onClick={() => openEditModal(svc)}
                            className="rounded-lg border border-gray-200 px-2.5 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-100 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800"
                          >
                            {isAr ? "تعديل" : "Edit"}
                          </button>

                          <button
                            type="button"
                            disabled={actionLoading}
                            onClick={() => promptToggleStatus(svc)}
                            className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold border transition-colors ${
                              svc.isActive
                                ? "border-amber-200 text-amber-700 hover:bg-amber-50 dark:border-amber-900/50 dark:text-amber-300 dark:hover:bg-amber-950/30"
                                : "border-emerald-200 text-emerald-700 hover:bg-emerald-50 dark:border-emerald-900/50 dark:text-emerald-300 dark:hover:bg-emerald-950/30"
                            }`}
                          >
                            {svc.isActive ? (isAr ? "تعطيل" : "Deactivate") : isAr ? "تفعيل" : "Activate"}
                          </button>

                          <button
                            type="button"
                            disabled={actionLoading}
                            onClick={() => promptDelete(svc)}
                            className="rounded-lg border border-rose-200 px-2.5 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:border-rose-900/50 dark:text-rose-400 dark:hover:bg-rose-950/30"
                          >
                            {isAr ? "حذف" : "Delete"}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Create / Edit Modal */}
        {showFormModal &&
          mounted &&
          createPortal(
            <div
              role="dialog"
              aria-modal="true"
              className="fixed inset-0 z-[999999] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
            >
              <div className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl dark:bg-gray-900 border border-gray-200 dark:border-gray-800">
                <div className="flex items-center justify-between border-b border-gray-100 pb-4 dark:border-gray-800">
                  <div>
                    <h2 className="text-lg font-bold text-gray-900 dark:text-white">
                      {editingService
                        ? isAr
                          ? "تعديل خدمة الزوار"
                          : "Edit Visitor Service"
                        : isAr
                        ? "إضافة خدمة زوار جديدة"
                        : "New Visitor Service"}
                    </h2>
                    {!editingService && (
                      <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">
                        {isAr
                          ? "تُنشأ الخدمة الجديدة بحالة (غير نشطة) افتراضياً."
                          : "New services default to Inactive until explicitly activated."}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => !actionLoading && setShowFormModal(false)}
                    className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800"
                  >
                    ✕
                  </button>
                </div>

                {/* Activation rule notice BEFORE user hits 422 */}
                <div
                  className={`mt-4 rounded-xl border p-3 text-xs leading-relaxed ${
                    hasArAndEnNames
                      ? "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/40 dark:bg-emerald-950/30 dark:text-emerald-300"
                      : "border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900/40 dark:bg-amber-950/30 dark:text-amber-300"
                  }`}
                >
                  {isAr
                    ? "ملاحظة التفعيل: يتطلب تفعيل الخدمة وظهورها للجمهور إدخال الاسم باللغتين العربية (ar) والإنجليزية (en) على الأقل."
                    : "Activation requirement: Both Arabic (ar) and English (en) names are required to activate this service."}
                </div>

                {formError && (
                  <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/30 dark:text-rose-300 space-y-1">
                    <div className="font-semibold">{formError}</div>
                    {Object.entries(fieldErrors).map(([key, msgs]) => (
                      <div key={key}>
                        • <span className="font-mono">{key}</span>: {msgs.join(", ")}
                      </div>
                    ))}
                  </div>
                )}

                <form onSubmit={handleFormSubmit} className="mt-5 space-y-5">
                  {/* Language Tabs */}
                  <div className="flex gap-2 border-b border-gray-200 pb-3 dark:border-gray-800">
                    {(["ar", "en", "tr"] as LangTab[]).map((loc) => (
                      <button
                        key={loc}
                        type="button"
                        onClick={() => setActiveTab(loc)}
                        className={`rounded-xl px-4 py-2 text-xs font-semibold transition-colors ${
                          activeTab === loc
                            ? "bg-brand-600 text-white"
                            : "bg-gray-100 text-gray-600 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-300"
                        }`}
                      >
                        {loc === "ar" ? "العربية (ar)" : loc === "en" ? "English (en)" : "Türkçe (tr)"}
                      </button>
                    ))}
                  </div>

                  {/* Active Language Name & Description */}
                  <div dir={activeTab === "ar" ? "rtl" : "ltr"} className="space-y-4">
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-gray-700 dark:text-gray-300">
                        {isAr ? "اسم الخدمة" : "Service Name"} ({activeTab.toUpperCase()})
                      </label>
                      <input
                        type="text"
                        maxLength={250}
                        value={formTranslations[activeTab].name}
                        onChange={(e) => updateTranslationField(activeTab, "name", e.target.value)}
                        placeholder={
                          activeTab === "ar"
                            ? "مثال: استقبال المطار"
                            : activeTab === "en"
                            ? "e.g. Airport Pickup"
                            : "Örn. Havalimanı Transferi"
                        }
                        className="w-full rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm text-gray-900 focus:border-brand-500 focus:outline-none dark:border-gray-800 dark:bg-gray-950 dark:text-white"
                      />
                    </div>

                    <div>
                      <label className="mb-1 block text-xs font-semibold text-gray-700 dark:text-gray-300">
                        {isAr ? "وصف مختصر (اختياري)" : "Short Description (Optional)"} ({activeTab.toUpperCase()})
                      </label>
                      <textarea
                        rows={2}
                        maxLength={500}
                        value={formTranslations[activeTab].description}
                        onChange={(e) => updateTranslationField(activeTab, "description", e.target.value)}
                        className="w-full rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm text-gray-900 focus:border-brand-500 focus:outline-none dark:border-gray-800 dark:bg-gray-950 dark:text-white"
                      />
                    </div>
                  </div>

                  {/* Slug + DisplayOrder */}
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 border-t border-gray-100 pt-4 dark:border-gray-800">
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-gray-700 dark:text-gray-300">
                        Slug ({isAr ? "يتولّد من الإنجليزية فقط" : "Auto-generated from English name"})
                      </label>
                      <input
                        type="text"
                        dir="ltr"
                        maxLength={150}
                        value={formSlug}
                        onChange={(e) => {
                          setSlugManuallyEdited(true);
                          setFormSlug(e.target.value.toLowerCase());
                        }}
                        placeholder="airport-pickup"
                        className="w-full rounded-xl border border-gray-200 bg-white px-4 py-2.5 font-mono text-sm text-gray-900 focus:border-brand-500 focus:outline-none dark:border-gray-800 dark:bg-gray-950 dark:text-white"
                      />
                      {fieldErrors["Slug"] && (
                        <p className="mt-1 text-xs text-rose-600">{fieldErrors["Slug"][0]}</p>
                      )}
                    </div>

                    <div>
                      <label className="mb-1 block text-xs font-semibold text-gray-700 dark:text-gray-300">
                        {isAr ? "ترتيب العرض" : "Display Order"}
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={formDisplayOrder}
                        onChange={(e) => setFormDisplayOrder(Number(e.target.value))}
                        className="w-full rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm text-gray-900 focus:border-brand-500 focus:outline-none dark:border-gray-800 dark:bg-gray-950 dark:text-white"
                      />
                    </div>
                  </div>

                  {/* Icon Upload (same pattern as Sectors) */}
                  <div>
                    <FileUploadField
                      label={isAr ? "أيقونة الخدمة (اختياري)" : "Service Icon (Optional)"}
                      value={formIconUrl}
                      onChange={setFormIconUrl}
                      folder="visitor-services"
                    />
                  </div>

                  <div className="flex items-center justify-end gap-3 border-t border-gray-100 pt-4 dark:border-gray-800">
                    <button
                      type="button"
                      disabled={actionLoading}
                      onClick={() => setShowFormModal(false)}
                      className="rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-semibold text-gray-600 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
                    >
                      {isAr ? "إلغاء" : "Cancel"}
                    </button>
                    <button
                      type="submit"
                      disabled={actionLoading}
                      className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-50"
                    >
                      {actionLoading && (
                        <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                      )}
                      <span>{isAr ? "حفظ" : "Save"}</span>
                    </button>
                  </div>
                </form>
              </div>
            </div>,
            document.body
          )}

        <ConfirmModal
          isOpen={confirmState.isOpen}
          title={confirmState.title}
          message={confirmState.message}
          confirmText={confirmState.confirmText}
          cancelText={isAr ? "إلغاء" : "Cancel"}
          variant={confirmState.variant}
          loading={actionLoading}
          onClose={() => setConfirmState((prev) => ({ ...prev, isOpen: false }))}
          onConfirm={confirmState.onConfirm}
        />
      </div>
    </AuthGuard>
  );
}
