"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { Link } from "@/i18n/routing";
import { useLanguage } from "@/context/LanguageContext";
import { useAuth } from "@/context/AuthContext";
import { ConfirmModal } from "@/components/ui/modal/ConfirmModal";
import {
  AdminLegalLocaleCompletenessDto,
  AdminLegalPageListItemDto,
  AdminLegalPageListResponseDto,
  deleteAdminLegalPage,
  getAdminLegalPages,
  isConcurrencyConflictError,
  isConfirmationRequiredError,
  LEGAL_PAGE_KINDS,
  LegalPageKind,
  unpublishAdminLegalPage,
} from "@/lib/api/legalPages";
import { revalidateLegalPagesAction } from "@/actions/legalPages";

type StatusFilter = "all" | "published" | "draft";
type KindFilter = "all" | "system" | "custom";

function getKindLabel(kind: LegalPageKind, lang: string): string {
  const labels: Record<LegalPageKind, { ar: string; en: string; tr: string }> = {
    1: { ar: "سياسة الخصوصية", en: "Privacy Policy", tr: "Gizlilik Politikası" },
    2: { ar: "إشعار KVKK", en: "KVKK Notice", tr: "KVKK Aydınlatma Metni" },
    3: { ar: "الشروط والأحكام", en: "Terms of Use", tr: "Kullanım Koşulları" },
    4: { ar: "ملفات تعريف الارتباط", en: "Cookies Policy", tr: "Çerez Politikası" },
    5: { ar: "صفحة مخصصة", en: "Custom", tr: "Özel Sayfa" },
  };
  const loc = lang === "ar" || lang === "tr" ? lang : "en";
  return labels[kind]?.[loc] ?? labels[5][loc];
}

function CompletenessBadge({ comp, lang }: { comp: AdminLegalLocaleCompletenessDto; lang: string }) {
  const isAr = lang === "ar";
  const isTr = lang === "tr";
  const code = comp.locale.toUpperCase();

  let badgeClass =
    "border-gray-200 bg-gray-100 text-gray-600 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-400";
  let statusText = isAr ? "فارغ" : isTr ? "Boş" : "Empty";

  if (comp.isReadyForPublish) {
    badgeClass =
      "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800/50 dark:bg-emerald-950/40 dark:text-emerald-300";
    statusText = isAr ? "جاهز" : isTr ? "Hazır" : "Ready";
  } else if (comp.containsTodo) {
    badgeClass =
      "border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-800/50 dark:bg-amber-950/40 dark:text-amber-300";
    statusText = "TODO";
  } else if (comp.hasTitle || comp.hasContent) {
    badgeClass =
      "border-sky-200 bg-sky-50 text-sky-700 dark:border-sky-800/50 dark:bg-sky-950/40 dark:text-sky-300";
    statusText = isAr ? "ناقص" : isTr ? "Eksik" : "Partial";
  }

  return (
    <span
      title={`${code}: ${statusText} (${comp.plainTextLength} chars)`}
      className={`inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[11px] font-semibold ${badgeClass}`}
    >
      <span>{code}</span>
      <span className="opacity-80">· {statusText}</span>
    </span>
  );
}

export default function AdminLegalPagesListPage() {
  const { language, dir } = useLanguage();
  const { hasPermission } = useAuth();
  const isAr = language === "ar";
  const isTr = language === "tr";

  const canWrite = hasPermission("Permissions.LegalPages.Write");
  const canPublish = hasPermission("Permissions.LegalPages.Publish");

  const [data, setData] = useState<AdminLegalPageListResponseDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [kindFilter, setKindFilter] = useState<KindFilter>("all");

  const [deleteTarget, setDeleteTarget] = useState<AdminLegalPageListItemDto | null>(null);
  const [unpublishConfirmTarget, setUnpublishConfirmTarget] = useState<{
    item: AdminLegalPageListItemDto;
    warningMessage: string;
  } | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await getAdminLegalPages(language);
      setData(res);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : isAr
            ? "فشل تحميل الصفحات القانونية."
            : isTr
              ? "Yasal sayfalar yüklenemedi."
              : "Failed to load legal pages."
      );
    } finally {
      setLoading(false);
    }
  }, [isAr, isTr, language]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const filteredItems = useMemo(() => {
    const items = data?.items ?? [];
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      if (statusFilter === "published" && !item.isPublished) return false;
      if (statusFilter === "draft" && item.isPublished) return false;
      if (kindFilter === "system" && item.kind === LEGAL_PAGE_KINDS.Custom) return false;
      if (kindFilter === "custom" && item.kind !== LEGAL_PAGE_KINDS.Custom) return false;
      if (q) {
        const matchesTitle = item.title.toLowerCase().includes(q);
        const matchesSlug = item.slug.toLowerCase().includes(q);
        if (!matchesTitle && !matchesSlug) return false;
      }
      return true;
    });
  }, [data?.items, kindFilter, search, statusFilter]);

  const privacyDraft = useMemo(
    () => data?.items.find((x) => x.kind === LEGAL_PAGE_KINDS.PrivacyPolicy),
    [data?.items]
  );
  const kvkkDraft = useMemo(
    () => data?.items.find((x) => x.kind === LEGAL_PAGE_KINDS.Kvkk),
    [data?.items]
  );

  const handleUnpublishClick = async (item: AdminLegalPageListItemDto) => {
    setActionLoading(true);
    setError(null);
    try {
      await unpublishAdminLegalPage(item.id, { confirm: false, rowVersion: item.rowVersion }, language);
      await revalidateLegalPagesAction(item.slug);
      setToast(
        isAr ? "تم إلغاء نشر الصفحة." : isTr ? "Sayfa yayından kaldırıldı." : "Legal page unpublished."
      );
      setTimeout(() => setToast(null), 3000);
      await loadData();
    } catch (err) {
      if (isConfirmationRequiredError(err)) {
        setUnpublishConfirmTarget({
          item,
          warningMessage: err.message,
        });
      } else if (isConcurrencyConflictError(err)) {
        setError(
          isAr
            ? "تم تعديل هذه الصفحة من مستخدم آخر. تم تحديث القائمة."
            : "This page was modified elsewhere. Refreshing list."
        );
        await loadData();
      } else {
        setError(err instanceof Error ? err.message : "Failed to unpublish legal page.");
      }
    } finally {
      setActionLoading(false);
    }
  };

  const handleConfirmUnpublish = async () => {
    if (!unpublishConfirmTarget) return;
    const target = unpublishConfirmTarget.item;
    setActionLoading(true);
    setError(null);
    try {
      await unpublishAdminLegalPage(target.id, { confirm: true, rowVersion: target.rowVersion }, language);
      await revalidateLegalPagesAction(target.slug);
      setUnpublishConfirmTarget(null);
      setToast(
        isAr ? "تم إلغاء نشر الصفحة." : isTr ? "Sayfa yayından kaldırıldı." : "Legal page unpublished."
      );
      setTimeout(() => setToast(null), 3000);
      await loadData();
    } catch (err) {
      setUnpublishConfirmTarget(null);
      setError(err instanceof Error ? err.message : "Failed to unpublish legal page.");
    } finally {
      setActionLoading(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    const target = deleteTarget;
    setActionLoading(true);
    setError(null);
    try {
      await deleteAdminLegalPage(target.id, language);
      await revalidateLegalPagesAction(target.slug);
      setDeleteTarget(null);
      setToast(
        isAr
          ? `تم حذف "${target.title}".`
          : isTr
            ? `"${target.title}" silindi.`
            : `"${target.title}" deleted.`
      );
      setTimeout(() => setToast(null), 3000);
      await loadData();
    } catch (err) {
      setDeleteTarget(null);
      setError(
        err instanceof Error
          ? err.message
          : isAr
            ? "فشل حذف الصفحة القانونية."
            : "Failed to delete legal page."
      );
    } finally {
      setActionLoading(false);
    }
  };

  const formatDateTime = (iso?: string | null) => {
    if (!iso) return "—";
    try {
      return new Intl.DateTimeFormat(isAr ? "ar-EG" : isTr ? "tr-TR" : "en-US", {
        dateStyle: "medium",
        timeStyle: "short",
      }).format(new Date(iso));
    } catch {
      return iso;
    }
  };

  return (
    <AuthGuard requiredPermission="Permissions.LegalPages.Read">
      <div dir={dir} className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
              {isAr ? "الصفحات القانونية" : isTr ? "Yasal Sayfalar" : "Legal Pages"}
            </h1>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
              {isAr
                ? "إدارة سياسات الخصوصية و KVKK والشروط والأحكام وملفات الارتباط والصفحات القانونية المخصصة."
                : isTr
                  ? "Gizlilik politikası, KVKK, kullanım koşulları, çerezler ve özel yasal sayfaları yönetin."
                  : "Manage Privacy Policy, KVKK Notice, Terms, Cookies Policy, and custom legal pages."}
            </p>
          </div>

          {canWrite && (
            <Link
              href="/admin/pages/legal/new"
              data-testid="create-legal-page-btn"
              className="inline-flex items-center gap-2 rounded-xl bg-brand-600 hover:bg-brand-700 px-4 py-2.5 text-sm font-semibold text-white transition-colors"
            >
              + {isAr ? "إضافة صفحة قانونية مخصصة" : isTr ? "Özel Yasal Sayfa Ekle" : "Create Custom Legal Page"}
            </Link>
          )}
        </div>

        {/* WhatsApp Registration Compliance Warning */}
        {data && data.isWhatsAppRegistrationEnabled && !data.hasPublishedPrivacyOrKvkk && (
          <div
            role="status"
            data-testid="missing-privacy-warning"
            className="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-amber-950 dark:border-amber-700/60 dark:bg-amber-950/30 dark:text-amber-200 flex flex-wrap items-start justify-between gap-4"
          >
            <div className="space-y-1 max-w-3xl">
              <p className="text-sm font-bold flex items-center gap-2">
                <span aria-hidden="true">⚠</span>
                {isAr
                  ? "تنبيه جاهزية التسجيل عبر واتساب"
                  : isTr
                    ? "WhatsApp Kayıt Uyumluluk Uyarısı"
                    : "WhatsApp Registration Readiness Warning"}
              </p>
              <p className="text-xs leading-relaxed opacity-90">
                {isAr
                  ? "التسجيل عبر واتساب مفعّل حالياً في فعاليات منشورة، ولكن لا توجد صفحة «سياسة الخصوصية» أو «KVKK» منشورة بعد. سيظهر مربع الموافقة في نموذج التسجيل بدون رابط قابل للنقر حتى يتم نشر إحداهما."
                  : isTr
                    ? "Yayındaki etkinliklerde WhatsApp kaydı etkin ancak henüz yayında olan bir Gizlilik Politikası veya KVKK sayfası yok. Biri yayınlanana kadar onay kutusu tıklanabilir bağlantı olmadan görünecektir."
                    : "WhatsApp registration is enabled on published events, but neither a Privacy Policy nor a KVKK Notice is published yet. The registration consent checkbox will display without a clickable link until one is published."}
              </p>
            </div>

            <div className="flex flex-wrap gap-2 shrink-0">
              {privacyDraft && (
                <Link
                  href={`/admin/pages/legal/${privacyDraft.id}/edit`}
                  className="rounded-lg bg-amber-900 text-white dark:bg-amber-500 dark:text-gray-950 px-3 py-1.5 text-xs font-semibold hover:opacity-90"
                >
                  {isAr ? "تحرير سياسة الخصوصية" : isTr ? "Gizliliği Düzenle" : "Edit Privacy Policy"}
                </Link>
              )}
              {kvkkDraft && (
                <Link
                  href={`/admin/pages/legal/${kvkkDraft.id}/edit`}
                  className="rounded-lg border border-amber-700/40 px-3 py-1.5 text-xs font-semibold hover:bg-amber-100 dark:hover:bg-amber-900/40"
                >
                  {isAr ? "تحرير KVKK" : isTr ? "KVKK Düzenle" : "Edit KVKK"}
                </Link>
              )}
            </div>
          </div>
        )}

        {toast && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700 dark:border-emerald-800/40 dark:bg-emerald-950/30 dark:text-emerald-300">
            {toast}
          </div>
        )}
        {error && (
          <div
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-800/40 dark:bg-red-950/30 dark:text-red-300"
          >
            {error}
          </div>
        )}

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            data-testid="legal-search-input"
            placeholder={
              isAr
                ? "بحث بالعنوان أو الرابط (slug)..."
                : isTr
                  ? "Başlık veya slug ile ara..."
                  : "Search by title or slug..."
            }
            className="flex-1 min-w-[220px] rounded-xl border border-gray-200 dark:border-gray-700 bg-transparent px-3.5 py-2 text-sm text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500"
          />

          <select
            aria-label={isAr ? "تصفية حسب الحالة" : "Filter by status"}
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
            className="rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 px-3 py-2 text-sm text-gray-700 dark:text-gray-200"
          >
            <option value="all">{isAr ? "كل الحالات" : isTr ? "Tüm Durumlar" : "All statuses"}</option>
            <option value="published">{isAr ? "منشورة" : isTr ? "Yayında" : "Published"}</option>
            <option value="draft">{isAr ? "مسودة" : isTr ? "Taslak" : "Draft"}</option>
          </select>

          <select
            aria-label={isAr ? "تصفية حسب النوع" : "Filter by kind"}
            value={kindFilter}
            onChange={(e) => setKindFilter(e.target.value as KindFilter)}
            className="rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 px-3 py-2 text-sm text-gray-700 dark:text-gray-200"
          >
            <option value="all">{isAr ? "كل الأنواع" : isTr ? "Tüm Türler" : "All types"}</option>
            <option value="system">{isAr ? "أساسية (نظام)" : isTr ? "Sistem Sayfaları" : "System Pages"}</option>
            <option value="custom">{isAr ? "مخصصة" : isTr ? "Özel Sayfalar" : "Custom Pages"}</option>
          </select>
        </div>

        {/* Table */}
        {loading ? (
          <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-8 text-center text-sm text-gray-500">
            {isAr ? "جاري التحميل..." : isTr ? "Yükleniyor..." : "Loading..."}
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-10 text-center space-y-2">
            <p className="text-sm font-semibold text-gray-800 dark:text-gray-100">
              {isAr
                ? "لا توجد صفحات مطابقة لخيارات البحث."
                : isTr
                  ? "Arama kriterlerine uyan sayfa bulunamadı."
                  : "No matching legal pages found."}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 dark:bg-gray-800/50 text-xs font-semibold text-gray-600 dark:text-gray-300 border-b border-gray-200 dark:border-gray-800">
                <tr>
                  <th className="px-4 py-3 text-start">{isAr ? "الصفحة والنوع" : isTr ? "Sayfa ve Tür" : "Page & Kind"}</th>
                  <th className="px-4 py-3 text-start">{isAr ? "الحالة والتاريخ" : isTr ? "Durum ve Tarih" : "Status & Effective"}</th>
                  <th className="px-4 py-3 text-start">{isAr ? "التذييل" : isTr ? "Alt Bilgi" : "Footer"}</th>
                  <th className="px-4 py-3 text-start">{isAr ? "اكتمال اللغات" : isTr ? "Dil Durumu" : "Languages"}</th>
                  <th className="px-4 py-3 text-start">{isAr ? "آخر تعديل" : isTr ? "Son Güncelleme" : "Last Updated"}</th>
                  <th className="px-4 py-3 text-end">{isAr ? "إجراءات" : isTr ? "İşlemler" : "Actions"}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                {filteredItems.map((item) => {
                  const isCustom = item.kind === LEGAL_PAGE_KINDS.Custom;
                  const canDelete = isCustom && canWrite && (!item.isPublished || canPublish);
                  return (
                    <tr
                      key={item.id}
                      data-testid={`legal-row-${item.slug}`}
                      className="hover:bg-gray-50/70 dark:hover:bg-gray-800/30 align-top"
                    >
                      <td className="px-4 py-3.5">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-semibold text-gray-900 dark:text-white">{item.title}</span>
                            <span
                              className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium ${
                                isCustom
                                  ? "bg-purple-50 text-purple-700 dark:bg-purple-950/40 dark:text-purple-300"
                                  : "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                              }`}
                            >
                              {getKindLabel(item.kind, language)}
                            </span>
                          </div>
                          <div className="flex items-center gap-1.5 text-xs text-gray-500 font-mono" dir="ltr">
                            <span>/legal/{item.slug}</span>
                            {item.hasBeenPublished && (
                              <span
                                title={
                                  isAr
                                    ? "الرابط ثابت بعد النشر الأول"
                                    : "Slug is locked after first publish"
                                }
                                className="text-[11px] text-gray-400"
                              >
                                🔒
                              </span>
                            )}
                          </div>
                        </div>
                      </td>

                      <td className="px-4 py-3.5">
                        <div className="space-y-1">
                          <span
                            className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
                              item.isPublished
                                ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300"
                                : "bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300"
                            }`}
                          >
                            {item.isPublished
                              ? isAr
                                ? "منشورة"
                                : isTr
                                  ? "Yayında"
                                  : "Published"
                              : isAr
                                ? "مسودة"
                                : isTr
                                  ? "Taslak"
                                  : "Draft"}
                          </span>
                          {item.effectiveDate && (
                            <div className="text-[11px] text-gray-500 font-mono" dir="ltr">
                              {item.effectiveDate}
                            </div>
                          )}
                        </div>
                      </td>

                      <td className="px-4 py-3.5 text-xs text-gray-600 dark:text-gray-300">
                        {item.showInFooter ? (
                          <span className="inline-flex items-center gap-1 rounded-md bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300 px-2 py-0.5 font-medium">
                            {isAr ? "نعم" : isTr ? "Evet" : "Shown"} (#{item.footerOrder})
                          </span>
                        ) : (
                          <span className="text-gray-400">{isAr ? "مخفية" : isTr ? "Gizli" : "Hidden"}</span>
                        )}
                      </td>

                      <td className="px-4 py-3.5">
                        <div className="flex flex-wrap gap-1.5">
                          {item.completeness.map((comp) => (
                            <CompletenessBadge key={comp.locale} comp={comp} lang={language} />
                          ))}
                        </div>
                      </td>

                      <td className="px-4 py-3.5 text-xs text-gray-600 dark:text-gray-300">
                        <div className="font-medium text-gray-800 dark:text-gray-200">
                          {item.lastModifiedBy || "—"}
                        </div>
                        <div className="text-[11px] text-gray-400">
                          {formatDateTime(item.lastModifiedAtUtc ?? item.createdAtUtc)}
                        </div>
                      </td>

                      <td className="px-4 py-3.5 text-end whitespace-nowrap">
                        <div className="inline-flex flex-wrap justify-end items-center gap-1.5">
                          <Link
                            href={`/legal/${item.slug}?preview=1&draftId=${item.id}`}
                            target="_blank"
                            data-testid={`preview-legal-${item.slug}`}
                            className="rounded-lg border border-gray-200 dark:border-gray-700 px-2.5 py-1.5 text-xs font-medium text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800"
                          >
                            {isAr ? "معاينة" : isTr ? "Önizle" : "Preview"}
                          </Link>

                          <Link
                            href={`/admin/pages/legal/${item.id}/edit`}
                            data-testid={`edit-legal-${item.slug}`}
                            className="rounded-lg bg-gray-900 dark:bg-white text-white dark:text-gray-900 px-3 py-1.5 text-xs font-semibold hover:opacity-90"
                          >
                            {canWrite
                              ? isAr
                                ? "تحرير"
                                : isTr
                                  ? "Düzenle"
                                  : "Edit"
                              : isAr
                                ? "عرض"
                                : isTr
                                  ? "Görüntüle"
                                  : "View"}
                          </Link>

                          {item.isPublished && canPublish && (
                            <button
                              type="button"
                              disabled={actionLoading}
                              data-testid={`unpublish-legal-${item.slug}`}
                              onClick={() => handleUnpublishClick(item)}
                              className="rounded-lg border border-amber-200 dark:border-amber-800/50 px-2.5 py-1.5 text-xs font-medium text-amber-700 dark:text-amber-300 hover:bg-amber-50 dark:hover:bg-amber-950/30 disabled:opacity-50"
                            >
                              {isAr ? "إلغاء النشر" : isTr ? "Yayından Kaldır" : "Unpublish"}
                            </button>
                          )}

                          {canDelete && (
                            <button
                              type="button"
                              disabled={actionLoading}
                              data-testid={`delete-legal-${item.slug}`}
                              onClick={() => setDeleteTarget(item)}
                              className="rounded-lg border border-red-200 dark:border-red-900/50 px-2.5 py-1.5 text-xs font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 disabled:opacity-50"
                            >
                              {isAr ? "حذف" : isTr ? "Sil" : "Delete"}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Delete ConfirmModal (Custom pages only) */}
        <ConfirmModal
          isOpen={Boolean(deleteTarget)}
          onClose={() => !actionLoading && setDeleteTarget(null)}
          onConfirm={handleConfirmDelete}
          loading={actionLoading}
          title={isAr ? "حذف الصفحة القانونية" : isTr ? "Yasal Sayfayı Sil" : "Delete Legal Page"}
          message={
            isAr
              ? `هل أنت متأكد من حذف الصفحة المخصصة «${deleteTarget?.title}» (/legal/${deleteTarget?.slug}) نهائياً مع سجل تعديلاتها؟`
              : isTr
                ? `«${deleteTarget?.title}» (/legal/${deleteTarget?.slug}) özel sayfasını ve revizyon geçmişini kalıcı olarak silmek istiyor musunuz?`
                : `Permanently delete custom legal page "${deleteTarget?.title}" (/legal/${deleteTarget?.slug}) and its revision history?`
          }
          confirmText={isAr ? "حذف" : isTr ? "Sil" : "Delete"}
          cancelText={isAr ? "إلغاء" : isTr ? "İptal" : "Cancel"}
          variant="danger"
        />

        {/* WhatsApp Unpublish Warning ConfirmModal */}
        <ConfirmModal
          isOpen={Boolean(unpublishConfirmTarget)}
          onClose={() => !actionLoading && setUnpublishConfirmTarget(null)}
          onConfirm={handleConfirmUnpublish}
          loading={actionLoading}
          title={
            isAr
              ? "تأكيد إلغاء النشر"
              : isTr
                ? "Yayından Kaldırma Onayı"
                : "Confirm Unpublish"
          }
          message={unpublishConfirmTarget?.warningMessage ?? ""}
          confirmText={isAr ? "تأكيد إلغاء النشر" : isTr ? "Evet, Yayından Kaldır" : "Confirm Unpublish"}
          cancelText={isAr ? "إلغاء" : isTr ? "İptal" : "Cancel"}
          variant="warning"
        />
      </div>
    </AuthGuard>
  );
}
