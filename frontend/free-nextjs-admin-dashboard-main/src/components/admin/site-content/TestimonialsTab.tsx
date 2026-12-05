"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  AdminSectionTranslationDto,
  AdminTestimonialDto,
  AdminTestimonialTranslationDto,
  createAdminTestimonial,
  deleteAdminTestimonial,
  getAdminHomeTestimonials,
  reorderAdminTestimonials,
  SectionLocale,
  updateAdminTestimonial,
  updateAdminTestimonialsSettings,
  uploadTestimonialAvatar,
} from "@/lib/api/homeSections";
import { revalidateHomeSectionTagAction } from "@/actions/homeSections";
import { ApiError, resolveMediaUrl } from "@/lib/api/config";
import { LOCALE_TABS, SectionHeaderCard } from "./SectionHeaderCard";
import { ConfirmModal } from "@/components/ui/modal/ConfirmModal";

const EMPTY_TRANS: AdminTestimonialTranslationDto[] = [
  { locale: "ar", authorRole: "", quote: "" },
  { locale: "en", authorRole: "", quote: "" },
  { locale: "tr", authorRole: "", quote: "" },
];

export const TestimonialsTab: React.FC<{
  isAr: boolean;
  onDirtyChange: (dirty: boolean) => void;
}> = ({ isAr, onDirtyChange }) => {
  const [loading, setLoading] = useState(true);
  const [savingSettings, setSavingSettings] = useState(false);
  const [isVisible, setIsVisible] = useState(true);
  const [rowVersion, setRowVersion] = useState("");
  const [lastModified, setLastModified] = useState<{ at?: string | null; by?: string | null }>({});
  const [translations, setTranslations] = useState<AdminSectionTranslationDto[]>([]);
  const [items, setItems] = useState<AdminTestimonialDto[]>([]);
  const [savedSnapshot, setSavedSnapshot] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Drawer state
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editing, setEditing] = useState<AdminTestimonialDto | null>(null);
  const [authorName, setAuthorName] = useState("");
  const [rating, setRating] = useState<string>("5");
  const [avatarUrl, setAvatarUrl] = useState("");
  const [itemActive, setItemActive] = useState(true);
  const [itemFeatured, setItemFeatured] = useState(false);
  const [itemTrans, setItemTrans] = useState<AdminTestimonialTranslationDto[]>(EMPTY_TRANS);
  const [drawerLocale, setDrawerLocale] = useState<SectionLocale>("ar");
  const [savingItem, setSavingItem] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<AdminTestimonialDto | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const dto = await getAdminHomeTestimonials();
      setIsVisible(dto.section.isVisible);
      setRowVersion(dto.section.rowVersion);
      setLastModified({ at: dto.section.lastModifiedAtUtc, by: dto.section.lastModifiedBy });
      setTranslations(dto.section.translations);
      setItems(dto.items);
      setSavedSnapshot(JSON.stringify({ isVisible: dto.section.isVisible, translations: dto.section.translations }));
      onDirtyChange(false);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : isAr ? "فشل تحميل آراء العملاء." : "Failed to load testimonials.");
    } finally {
      setLoading(false);
    }
  }, [isAr, onDirtyChange]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!savedSnapshot) return;
    onDirtyChange(JSON.stringify({ isVisible, translations }) !== savedSnapshot);
  }, [isVisible, translations, savedSnapshot, onDirtyChange]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    setError(null);
    try {
      const updated = await updateAdminTestimonialsSettings({ isVisible, rowVersion, translations });
      await revalidateHomeSectionTagAction("home-testimonials").catch(() => {});
      setRowVersion(updated.rowVersion);
      setLastModified({ at: updated.lastModifiedAtUtc, by: updated.lastModifiedBy });
      setTranslations(updated.translations);
      setSavedSnapshot(JSON.stringify({ isVisible: updated.isVisible, translations: updated.translations }));
      onDirtyChange(false);
      showToast(isAr ? "تم حفظ إعدادات آراء العملاء." : "Testimonials section settings saved.");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : isAr ? "فشل الحفظ." : "Failed to save.");
    } finally {
      setSavingSettings(false);
    }
  };

  const openCreateDrawer = () => {
    setEditing(null);
    setAuthorName("");
    setRating("5");
    setAvatarUrl("");
    setItemActive(true);
    setItemFeatured(false);
    setItemTrans(EMPTY_TRANS.map((t) => ({ ...t })));
    setDrawerLocale("ar");
    setDrawerOpen(true);
  };

  const openEditDrawer = (item: AdminTestimonialDto) => {
    setEditing(item);
    setAuthorName(item.authorName);
    setRating(item.rating ? String(item.rating) : "");
    setAvatarUrl(item.avatarUrl || "");
    setItemActive(item.isActive);
    setItemFeatured(item.isFeatured);
    setItemTrans(
      LOCALE_TABS.map((tab) => {
        const found = item.translations.find((t) => t.locale === tab.key);
        return found ? { ...found } : { locale: tab.key, authorRole: "", quote: "" };
      })
    );
    setDrawerLocale("ar");
    setDrawerOpen(true);
  };

  const handleSaveItem = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingItem(true);
    setError(null);
    try {
      const payload = {
        authorName: authorName.trim(),
        rating: rating ? Number(rating) : null,
        avatarUrl: avatarUrl.trim() || null,
        isActive: itemActive,
        isFeatured: itemFeatured,
        sortOrder: editing ? editing.sortOrder : items.length,
        rowVersion: editing?.rowVersion,
        translations: itemTrans,
      };
      if (editing) {
        await updateAdminTestimonial(editing.id, payload);
      } else {
        await createAdminTestimonial(payload);
      }
      await revalidateHomeSectionTagAction("home-testimonials").catch(() => {});
      await revalidateHomeSectionTagAction("home-cta").catch(() => {});
      setDrawerOpen(false);
      await load();
      showToast(isAr ? "تم حفظ رأي العميل بنجاح." : "Testimonial saved.");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : isAr ? "فشل حفظ الرأي." : "Failed to save testimonial.");
    } finally {
      setSavingItem(false);
    }
  };

  const moveItem = async (idx: number, delta: -1 | 1) => {
    const nextIdx = idx + delta;
    if (nextIdx < 0 || nextIdx >= items.length) return;
    const copy = [...items];
    const [moved] = copy.splice(idx, 1);
    copy.splice(nextIdx, 0, moved);
    setItems(copy);
    await reorderAdminTestimonials(copy.map((x) => x.id));
    await revalidateHomeSectionTagAction("home-testimonials").catch(() => {});
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteAdminTestimonial(deleteTarget.id);
      await revalidateHomeSectionTagAction("home-testimonials").catch(() => {});
      await revalidateHomeSectionTagAction("home-cta").catch(() => {});
      setDeleteTarget(null);
      await load();
      showToast(isAr ? "تم حذف الرأي." : "Testimonial deleted.");
    } catch (err) {
      setDeleteTarget(null);
      setError(err instanceof ApiError ? err.message : isAr ? "تعذر الحذف." : "Delete failed.");
    }
  };

  const currentItemTrans = itemTrans.find((t) => t.locale === drawerLocale) || itemTrans[0];
  const updateItemTrans = (field: "authorRole" | "quote", val: string) => {
    setItemTrans((prev) => prev.map((t) => (t.locale === drawerLocale ? { ...t, [field]: val } : t)));
  };

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
        <div className="h-8 w-8 animate-spin rounded-full border-3 border-brand-500 border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {toast && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-medium text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-300">
          {toast}
        </div>
      )}
      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-800 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300">
          {error}
        </div>
      )}

      <form onSubmit={handleSaveSettings} className="space-y-4">
        <SectionHeaderCard
          isAr={isAr}
          isVisible={isVisible}
          onVisibilityChange={setIsVisible}
          placementNote={
            isAr
              ? "يظهر أسفل خدماتنا. يُخفى تلقائياً إذا لم توجد آراء نشطة. الرأي المميز (★) يظهر أيضاً في بطاقة التواصل."
              : "Appears below Our Services. Auto-hidden if no active items. Featured (★) also appears in Contact CTA."
          }
          translations={translations}
          onTranslationsChange={setTranslations}
          lastModifiedAt={lastModified.at}
          lastModifiedBy={lastModified.by}
        />
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={savingSettings}
            className="rounded-xl bg-brand-600 px-5 py-2 text-xs font-bold text-white hover:bg-brand-700 disabled:opacity-50"
          >
            {isAr ? "حفظ إعدادات القسم" : "Save Section Header"}
          </button>
        </div>
      </form>

      {/* Testimonials List */}
      <div className="rounded-2xl border border-gray-200 bg-white p-5 sm:p-6 shadow-xs dark:border-gray-800 dark:bg-white/[0.03] space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-gray-900 dark:text-white">
            {isAr ? "قائمة آراء العملاء" : "Testimonials List"} ({items.length})
          </h3>
          <button
            type="button"
            onClick={openCreateDrawer}
            className="rounded-xl bg-brand-600 px-4 py-2 text-xs font-bold text-white hover:bg-brand-700"
          >
            + {isAr ? "إضافة رأي عميل" : "Add Testimonial"}
          </button>
        </div>

        {items.length === 0 ? (
          <p className="py-8 text-center text-xs text-gray-500">
            {isAr ? "لا توجد آراء مضافة بعد. القسم مخفي حالياً في الموقع العام." : "No testimonials yet. Section is hidden on public site."}
          </p>
        ) : (
          <div className="space-y-2.5">
            {items.map((item, idx) => (
              <div
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-gray-200 dark:border-gray-800 p-4 bg-gray-50/50 dark:bg-gray-900/50"
              >
                <div className="flex items-center gap-3 min-w-0">
                  {item.avatarUrl && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={resolveMediaUrl(item.avatarUrl)} alt={item.authorName} className="w-10 h-10 rounded-full object-cover" />
                  )}
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-gray-900 dark:text-white">{item.authorName}</span>
                      {item.isFeatured && (
                        <span className="rounded-full bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300 px-2 py-0.5 text-[11px] font-bold">
                          ★ {isAr ? "مميز" : "Featured"}
                        </span>
                      )}
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                          item.isActive
                            ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300"
                            : "bg-gray-200 text-gray-600 dark:bg-gray-800 dark:text-gray-400"
                        }`}
                      >
                        {item.isActive ? (isAr ? "نشط" : "Active") : isAr ? "معطل" : "Inactive"}
                      </span>
                    </div>
                    <p className="text-xs text-gray-500 truncate max-w-md mt-0.5">
                      {item.translations.find((t) => t.locale === (isAr ? "ar" : "en"))?.quote || ""}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <button type="button" onClick={() => moveItem(idx, -1)} disabled={idx === 0} className="rounded-lg border px-2 py-1 text-xs disabled:opacity-30">↑</button>
                  <button type="button" onClick={() => moveItem(idx, 1)} disabled={idx === items.length - 1} className="rounded-lg border px-2 py-1 text-xs disabled:opacity-30">↓</button>
                  <button type="button" onClick={() => openEditDrawer(item)} className="rounded-lg border px-3 py-1 text-xs font-semibold hover:bg-gray-100 dark:hover:bg-gray-800">
                    {isAr ? "تعديل" : "Edit"}
                  </button>
                  <button
                    type="button"
                    disabled={item.isFeatured}
                    title={item.isFeatured ? (isAr ? "لا يمكن حذف رأي مميز؛ عطله أو أزل التمييز أولاً" : "Featured testimonial cannot be deleted; soft-disable instead") : ""}
                    onClick={() => setDeleteTarget(item)}
                    className="rounded-lg border border-red-200 text-red-600 px-3 py-1 text-xs font-semibold hover:bg-red-50 disabled:opacity-40"
                  >
                    {isAr ? "حذف" : "Delete"}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Create / Edit Modal Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/50 p-4" onClick={() => setDrawerOpen(false)}>
          <div
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-2xl bg-white dark:bg-[#141518] p-6 shadow-2xl border border-gray-200 dark:border-gray-800 max-h-[90vh] overflow-y-auto space-y-4"
          >
            <div className="flex items-center justify-between border-b pb-3 dark:border-gray-800">
              <h3 className="text-base font-bold text-gray-900 dark:text-white">
                {editing ? (isAr ? "تعديل رأي عميل" : "Edit Testimonial") : isAr ? "إضافة رأي عميل" : "New Testimonial"}
              </h3>
              <button type="button" onClick={() => setDrawerOpen(false)} className="text-gray-400 hover:text-gray-700">✕</button>
            </div>

            <form onSubmit={handleSaveItem} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">{isAr ? "اسم العميل *" : "Author Name *"}</label>
                  <input
                    type="text"
                    required
                    maxLength={120}
                    value={authorName}
                    onChange={(e) => setAuthorName(e.target.value)}
                    className="w-full rounded-xl border border-gray-300 dark:border-gray-700 px-3 py-2 text-sm bg-white dark:bg-gray-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">{isAr ? "التقييم (1–5 اختياري)" : "Rating (1–5 optional)"}</label>
                  <input
                    type="number"
                    min={1}
                    max={5}
                    value={rating}
                    onChange={(e) => setRating(e.target.value)}
                    className="w-full rounded-xl border border-gray-300 dark:border-gray-700 px-3 py-2 text-sm bg-white dark:bg-gray-900"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">{isAr ? "صورة العميل (اختياري)" : "Avatar (optional)"}</label>
                <div className="flex items-center gap-3">
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={async (e) => {
                      const f = e.target.files?.[0];
                      if (!f) return;
                      setUploadingAvatar(true);
                      try {
                        const res = await uploadTestimonialAvatar(f);
                        setAvatarUrl(res.url);
                      } catch (err) {
                        setError(err instanceof Error ? err.message : "Upload failed");
                      } finally {
                        setUploadingAvatar(false);
                      }
                    }}
                    className="text-xs"
                  />
                  {uploadingAvatar && <span className="text-xs text-gray-500">...</span>}
                  {avatarUrl && (
                    <button type="button" onClick={() => setAvatarUrl("")} className="text-xs text-red-600 underline">
                      {isAr ? "إزالة" : "Clear"}
                    </button>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap gap-4">
                <label className="inline-flex items-center gap-2 text-xs font-semibold">
                  <input type="checkbox" checked={itemActive} onChange={(e) => setItemActive(e.target.checked)} className="h-4 w-4 rounded text-brand-600" />
                  <span>{isAr ? "نشط (يظهر بالموقع)" : "Active"}</span>
                </label>
                <label className="inline-flex items-center gap-2 text-xs font-semibold">
                  <input type="checkbox" checked={itemFeatured} onChange={(e) => setItemFeatured(e.target.checked)} className="h-4 w-4 rounded text-amber-500" />
                  <span>★ {isAr ? "مميز في بطاقة التواصل" : "Featured in Contact CTA"}</span>
                </label>
              </div>

              <div className="flex gap-2 pt-2">
                {LOCALE_TABS.map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setDrawerLocale(tab.key)}
                    className={`rounded-lg px-3 py-1 text-xs font-bold ${
                      drawerLocale === tab.key ? "bg-brand-600 text-white" : "bg-gray-100 dark:bg-gray-800"
                    }`}
                  >
                    {tab.key.toUpperCase()}
                  </button>
                ))}
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">{isAr ? "المنصب والشركة" : "Author Role / Company"} ({drawerLocale.toUpperCase()})</label>
                <input
                  type="text"
                  maxLength={150}
                  value={currentItemTrans.authorRole || ""}
                  onChange={(e) => updateItemTrans("authorRole", e.target.value)}
                  className="w-full rounded-xl border border-gray-300 dark:border-gray-700 px-3 py-2 text-sm bg-white dark:bg-gray-900"
                />
              </div>

              <div>
                <div className="flex justify-between mb-1">
                  <label className="text-xs font-semibold">{isAr ? "نص الرأي" : "Quote"} ({drawerLocale.toUpperCase()})</label>
                  <span className="text-[11px] text-gray-400">{currentItemTrans.quote.length}/400</span>
                </div>
                <textarea
                  rows={3}
                  maxLength={400}
                  value={currentItemTrans.quote}
                  onChange={(e) => updateItemTrans("quote", e.target.value)}
                  className="w-full rounded-xl border border-gray-300 dark:border-gray-700 px-3 py-2 text-sm bg-white dark:bg-gray-900"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t dark:border-gray-800">
                <button type="button" onClick={() => setDrawerOpen(false)} className="rounded-xl border px-4 py-2 text-xs font-semibold">
                  {isAr ? "إلغاء" : "Cancel"}
                </button>
                <button type="submit" disabled={savingItem} className="rounded-xl bg-brand-600 px-5 py-2 text-xs font-bold text-white">
                  {savingItem ? "..." : isAr ? "حفظ" : "Save"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title={isAr ? "حذف رأي العميل" : "Delete Testimonial"}
        message={isAr ? `هل أنت متأكد من حذف رأي "${deleteTarget?.authorName}"؟` : `Delete testimonial by "${deleteTarget?.authorName}"?`}
        confirmText={isAr ? "حذف" : "Delete"}
        cancelText={isAr ? "إلغاء" : "Cancel"}
        variant="danger"
      />
    </div>
  );
};
