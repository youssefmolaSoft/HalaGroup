"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "@/i18n/routing";
import { useLanguage } from "@/context/LanguageContext";
import { useAuth } from "@/context/AuthContext";
import { RichTextEditor } from "@/components/form/RichTextEditor";
import { ConfirmModal } from "@/components/ui/modal/ConfirmModal";
import {
  AdminLegalLocaleCompletenessDto,
  AdminLegalPageDetailDto,
  AdminLegalPageRevisionDto,
  AdminLegalPageTranslationDto,
  createAdminLegalPage,
  getAdminLegalPageById,
  getAdminLegalPageRevisions,
  isConcurrencyConflictError,
  isConfirmationRequiredError,
  LEGAL_PAGE_KINDS,
  LegalLocale,
  LegalPageKind,
  publishAdminLegalPage,
  SaveLegalPageRequest,
  unpublishAdminLegalPage,
  updateAdminLegalPage,
} from "@/lib/api/legalPages";
import { revalidateLegalPagesAction } from "@/actions/legalPages";
import { ApiError } from "@/lib/api/config";
import { buildLocalizedPath } from "@/lib/seo/eventSeo";

type MainTabKey = "content" | "settings" | "seo" | "history";

const LOCALES: { key: LegalLocale; label: string; dir: "rtl" | "ltr"; required?: boolean }[] = [
  { key: "ar", label: "العربية", dir: "rtl", required: true },
  { key: "en", label: "English", dir: "ltr" },
  { key: "tr", label: "Türkçe", dir: "ltr" },
];

const RESERVED_SLUGS = new Set([
  "admin",
  "api",
  "exhibitions",
  "conferences",
  "sectors",
  "venues",
  "visitor-services",
  "about",
  "services",
  "pages",
  "contact",
  "legal",
  "sitemap",
  "sitemap.xml",
  "robots",
  "robots.txt",
  "favicon",
  "login",
  "signin",
  "signup",
  "register",
  "auth",
  "forgot-password",
  "reset-password",
  "accept-invite",
  "profile",
  "settings",
  "site-content",
  "users",
  "health",
  "swagger",
  "uploads",
  "images",
  "assets",
  "new",
  "edit",
  "preview",
  "by-kind",
]);

const SLUG_REGEX = /^[a-z0-9]+(-[a-z0-9]+)*$/;

function stripHtmlToText(html: string | null | undefined): string {
  if (!html) return "";
  return html
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function createEmptyTranslation(locale: LegalLocale): AdminLegalPageTranslationDto {
  return {
    locale,
    title: "",
    contentHtml: "",
    seoTitle: "",
    seoDescription: "",
  };
}

function getFieldErrorList(
  fieldErrors: Record<string, string[]>,
  key: string
): string[] {
  const lower = key.toLowerCase();
  const out: string[] = [];
  for (const [k, msgs] of Object.entries(fieldErrors)) {
    if (k.toLowerCase() === lower) {
      out.push(...msgs);
    }
  }
  return out;
}

function mapKeyToTabAndLocale(key: string): {
  tab: MainTabKey;
  locale?: LegalLocale;
  field: string;
} {
  const lower = key.toLowerCase();
  const match = lower.match(/^translations\[(ar|en|tr)\]\.(.+)$/);
  if (match) {
    const loc = match[1] as LegalLocale;
    const field = match[2];
    if (field === "seotitle" || field === "seodescription") {
      return { tab: "seo", locale: loc, field };
    }
    return { tab: "content", locale: loc, field };
  }
  return { tab: "settings", field: lower };
}

interface LegalPageEditorProps {
  initialData?: AdminLegalPageDetailDto | null;
}

export const LegalPageEditor: React.FC<LegalPageEditorProps> = ({ initialData }) => {
  const { language, dir } = useLanguage();
  const { hasPermission } = useAuth();
  const router = useRouter();
  const isAr = language === "ar";
  const isTr = language === "tr";

  const canWrite = hasPermission("Permissions.LegalPages.Write");
  const canPublish = hasPermission("Permissions.LegalPages.Publish");

  const [detail, setDetail] = useState<AdminLegalPageDetailDto | null>(initialData ?? null);
  const isEdit = Boolean(detail?.id);

  // Core editable fields
  const [kind, setKind] = useState<LegalPageKind>(detail?.kind ?? LEGAL_PAGE_KINDS.Custom);
  const [slug, setSlug] = useState(detail?.slug ?? "");
  const [effectiveDate, setEffectiveDate] = useState(detail?.effectiveDate ?? "");
  const [showInFooter, setShowInFooter] = useState(detail?.showInFooter ?? true);
  const [footerOrder, setFooterOrder] = useState<number>(detail?.footerOrder ?? 10);
  const [isPublished, setIsPublished] = useState<boolean>(detail?.isPublished ?? false);
  const [isSlugLocked, setIsSlugLocked] = useState<boolean>(detail?.isSlugLocked ?? false);
  const [rowVersion, setRowVersion] = useState<string>(detail?.rowVersion ?? "");

  const [translations, setTranslations] = useState<Record<LegalLocale, AdminLegalPageTranslationDto>>(() => {
    const map: Record<LegalLocale, AdminLegalPageTranslationDto> = {
      ar: createEmptyTranslation("ar"),
      en: createEmptyTranslation("en"),
      tr: createEmptyTranslation("tr"),
    };
    detail?.translations.forEach((tr) => {
      const loc = tr.locale.toLowerCase() as LegalLocale;
      if (loc === "ar" || loc === "en" || loc === "tr") {
        map[loc] = {
          locale: loc,
          title: tr.title ?? "",
          contentHtml: tr.contentHtml ?? "",
          seoTitle: tr.seoTitle ?? "",
          seoDescription: tr.seoDescription ?? "",
        };
      }
    });
    return map;
  });

  // Read-only guard: Viewer can never write; Editor can edit drafts ONLY (not published pages)
  const isReadOnly = !canWrite || (isPublished && !canPublish);

  // Tabs
  const mainTabs = useMemo<{ key: MainTabKey; label: string }[]>(() => {
    const base: { key: MainTabKey; label: string }[] = [
      { key: "content", label: isAr ? "المحتوى" : isTr ? "İçerik" : "Content" },
      { key: "settings", label: isAr ? "الإعدادات والنشر" : isTr ? "Ayarlar ve Yayın" : "Settings & Publishing" },
      { key: "seo", label: isAr ? "تحسين محركات البحث (SEO)" : isTr ? "SEO" : "SEO" },
    ];
    if (isEdit) {
      base.push({ key: "history", label: isAr ? "سجل التعديلات" : isTr ? "Revizyon Geçmişi" : "History" });
    }
    return base;
  }, [isAr, isEdit, isTr]);

  const [activeTab, setActiveTab] = useState<MainTabKey>("content");
  const [activeContentLocale, setActiveContentLocale] = useState<LegalLocale>("ar");
  const [activeSeoLocale, setActiveSeoLocale] = useState<LegalLocale>("ar");

  const mainTabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const contentLocaleRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const seoLocaleRefs = useRef<(HTMLButtonElement | null)[]>([]);

  // Field focus refs
  const titleInputRef = useRef<HTMLInputElement | null>(null);
  const slugInputRef = useRef<HTMLInputElement | null>(null);
  const effectiveDateInputRef = useRef<HTMLInputElement | null>(null);
  const footerOrderInputRef = useRef<HTMLInputElement | null>(null);
  const seoTitleInputRef = useRef<HTMLInputElement | null>(null);
  const seoDescInputRef = useRef<HTMLTextAreaElement | null>(null);
  const editorWrapperRef = useRef<HTMLDivElement | null>(null);

  // Feedback / concurrency / error state
  const [saving, setSaving] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [success, setSuccess] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [concurrencyConflict, setConcurrencyConflict] = useState<string | null>(null);
  const [copiedNotice, setCopiedNotice] = useState(false);

  // Unpublish confirmation modal
  const [unpublishConfirmMsg, setUnpublishConfirmMsg] = useState<string | null>(null);

  // History state
  const [historyLocale, setHistoryLocale] = useState<"all" | LegalLocale>("all");
  const [revisions, setRevisions] = useState<AdminLegalPageRevisionDto[]>([]);
  const [revisionsLoaded, setRevisionsLoaded] = useState(false);
  const [revisionsLoading, setRevisionsLoading] = useState(false);
  const [inspectedRevision, setInspectedRevision] = useState<AdminLegalPageRevisionDto | null>(null);
  const [portalMounted, setPortalMounted] = useState(false);

  useEffect(() => {
    setPortalMounted(true);
  }, []);

  useEffect(() => {
    const handler = (e: BeforeUnloadEvent) => {
      if (dirty) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [dirty]);

  // Close revision inspector modal on Escape
  useEffect(() => {
    if (!inspectedRevision) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setInspectedRevision(null);
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [inspectedRevision]);

  const syncFromDetail = useCallback((next: AdminLegalPageDetailDto) => {
    setDetail(next);
    setKind(next.kind);
    setSlug(next.slug);
    setEffectiveDate(next.effectiveDate ?? "");
    setShowInFooter(next.showInFooter);
    setFooterOrder(next.footerOrder);
    setIsPublished(next.isPublished);
    setIsSlugLocked(next.isSlugLocked);
    setRowVersion(next.rowVersion);

    const map: Record<LegalLocale, AdminLegalPageTranslationDto> = {
      ar: createEmptyTranslation("ar"),
      en: createEmptyTranslation("en"),
      tr: createEmptyTranslation("tr"),
    };
    next.translations.forEach((tr) => {
      const loc = tr.locale.toLowerCase() as LegalLocale;
      if (loc === "ar" || loc === "en" || loc === "tr") {
        map[loc] = {
          locale: loc,
          title: tr.title ?? "",
          contentHtml: tr.contentHtml ?? "",
          seoTitle: tr.seoTitle ?? "",
          seoDescription: tr.seoDescription ?? "",
        };
      }
    });
    setTranslations(map);
    setDirty(false);
    setConcurrencyConflict(null);
    setRevisionsLoaded(false);
  }, []);

  const loadRevisions = useCallback(async () => {
    if (!detail?.id) return;
    setRevisionsLoading(true);
    try {
      const list = await getAdminLegalPageRevisions(
        detail.id,
        historyLocale === "all" ? undefined : historyLocale
      );
      setRevisions(list);
      setRevisionsLoaded(true);
    } catch {
      // ignore quietly or display inline if needed
    } finally {
      setRevisionsLoading(false);
    }
  }, [detail?.id, historyLocale]);

  useEffect(() => {
    if (activeTab === "history" && isEdit && !revisionsLoaded) {
      void loadRevisions();
    }
  }, [activeTab, isEdit, loadRevisions, revisionsLoaded]);

  useEffect(() => {
    if (activeTab === "history" && isEdit) {
      void loadRevisions();
    }
  }, [historyLocale, activeTab, isEdit, loadRevisions]);

  const updateTranslation = (
    loc: LegalLocale,
    field: keyof AdminLegalPageTranslationDto,
    value: string
  ) => {
    if (isReadOnly) return;
    setDirty(true);
    setTranslations((prev) => ({
      ...prev,
      [loc]: { ...prev[loc], [field]: value },
    }));
  };

  const clearOptionalLocale = (loc: LegalLocale) => {
    if (loc === "ar" || isReadOnly) return;
    setDirty(true);
    setTranslations((prev) => ({
      ...prev,
      [loc]: createEmptyTranslation(loc),
    }));
  };

  // Compute live completeness matching backend logic
  const liveCompleteness = useMemo<AdminLegalLocaleCompletenessDto[]>(() => {
    return LOCALES.map((l) => {
      const tr = translations[l.key];
      const titleTrimmed = (tr.title ?? "").trim();
      const html = (tr.contentHtml ?? "").trim();
      const plain = stripHtmlToText(html);
      const containsTodo =
        titleTrimmed.toUpperCase().includes("[TODO") ||
        html.toUpperCase().includes("[TODO");
      const hasTitle = titleTrimmed.length >= 3;
      const hasContent = plain.length >= 200;
      const isReadyForPublish = hasTitle && hasContent && !containsTodo;
      return {
        locale: l.key,
        hasTitle,
        hasContent,
        containsTodo,
        plainTextLength: plain.length,
        isReadyForPublish,
      };
    });
  }, [translations]);

  // Live publish blocking reasons (mirroring backend + permission check)
  const clientPublishBlockers = useMemo(() => {
    const reasons: string[] = [];
    if (!canPublish) {
      reasons.push(
        isAr
          ? "صلاحية النشر (Permissions.LegalPages.Publish) مطلوبة لنشر هذه الصفحة."
          : isTr
            ? "Bu sayfayı yayınlamak için yayınlama yetkisi gereklidir."
            : "Publish permission is required to publish legal pages."
      );
    }

    const ar = liveCompleteness.find((c) => c.locale === "ar");
    if (ar) {
      if (!ar.hasTitle) {
        reasons.push(
          isAr ? "عنوان العربية مطلوب (3 أحرف على الأقل)." : "Arabic title is required (at least 3 chars)."
        );
      }
      if (!ar.hasContent) {
        reasons.push(
          isAr
            ? `محتوى العربية يحتاج 200 حرف على الأقل قبل النشر (الحالي: ${ar.plainTextLength}).`
            : `Arabic body needs at least 200 plain-text characters before publishing (currently ${ar.plainTextLength}).`
        );
      }
      if (ar.containsTodo) {
        reasons.push(
          isAr ? "يجب إزالة علامات [TODO] من النسخة العربية قبل النشر." : "Remove [TODO] placeholders from Arabic version before publishing."
        );
      }
    }

    for (const loc of ["en", "tr"] as LegalLocale[]) {
      const tr = translations[loc];
      const hasAny =
        Boolean((tr.title ?? "").trim()) || Boolean(stripHtmlToText(tr.contentHtml));
      if (!hasAny) continue;
      const c = liveCompleteness.find((x) => x.locale === loc)!;
      if (c.containsTodo) {
        reasons.push(
          isAr
            ? `نسخة (${loc.toUpperCase()}) تحتوي على [TODO]؛ أكملها أو قم بتفريغها.`
            : `${loc.toUpperCase()} translation contains [TODO]; complete or clear it.`
        );
      } else if (!c.hasTitle || !c.hasContent) {
        reasons.push(
          isAr
            ? `نسخة (${loc.toUpperCase()}) غير مكتملة (${c.plainTextLength}/200 حرف)؛ أكملها أو فرّغها.`
            : `${loc.toUpperCase()} translation is incomplete (${c.plainTextLength}/200 chars); complete or clear it.`
        );
      }
    }

    return reasons;
  }, [canPublish, isAr, isTr, liveCompleteness, translations]);

  // Live slug check hint
  const slugValidationHint = useMemo(() => {
    const s = slug.trim().toLowerCase();
    if (!s) return null;
    if (s.length < 3 || s.length > 80) {
      return isAr ? "يجب أن يكون طول الرابط بين 3 و 80 حرفاً." : "Slug must be 3–80 characters.";
    }
    if (!SLUG_REGEX.test(s)) {
      return isAr
        ? "أحرف إنجليزية صغيرة وأرقام وشرطة (-) فقط."
        : "Lowercase letters, digits, and single hyphens only.";
    }
    if (RESERVED_SLUGS.has(s)) {
      return isAr ? `الرابط '${s}' محجوز للنظام.` : `Slug '${s}' is reserved.`;
    }
    return null;
  }, [isAr, slug]);

  // Error counts per locale & tab for tab badges
  const errorCounts = useMemo(() => {
    const byTab: Record<MainTabKey, number> = { content: 0, settings: 0, seo: 0, history: 0 };
    const byContentLocale: Record<LegalLocale, number> = { ar: 0, en: 0, tr: 0 };
    const bySeoLocale: Record<LegalLocale, number> = { ar: 0, en: 0, tr: 0 };

    for (const [k, msgs] of Object.entries(fieldErrors)) {
      const count = msgs.length;
      const mapped = mapKeyToTabAndLocale(k);
      byTab[mapped.tab] += count;
      if (mapped.locale) {
        if (mapped.tab === "content") byContentLocale[mapped.locale] += count;
        if (mapped.tab === "seo") bySeoLocale[mapped.locale] += count;
      }
    }
    return { byTab, byContentLocale, bySeoLocale };
  }, [fieldErrors]);

  const errorSummaryItems = useMemo(() => {
    const items: { key: string; message: string; tab: MainTabKey; locale?: LegalLocale; field: string }[] = [];
    for (const [k, msgs] of Object.entries(fieldErrors)) {
      const mapped = mapKeyToTabAndLocale(k);
      for (const msg of msgs) {
        items.push({ key: k, message: msg, ...mapped });
      }
    }
    return items;
  }, [fieldErrors]);

  const focusFieldFromError = (item: { tab: MainTabKey; locale?: LegalLocale; field: string }) => {
    setActiveTab(item.tab);
    if (item.tab === "content" && item.locale) setActiveContentLocale(item.locale);
    if (item.tab === "seo" && item.locale) setActiveSeoLocale(item.locale);

    requestAnimationFrame(() => {
      setTimeout(() => {
        if (item.field === "slug") slugInputRef.current?.focus();
        else if (item.field === "effectivedate") effectiveDateInputRef.current?.focus();
        else if (item.field === "footerorder") footerOrderInputRef.current?.focus();
        else if (item.field === "title") titleInputRef.current?.focus();
        else if (item.field === "seotitle") seoTitleInputRef.current?.focus();
        else if (item.field === "seodescription") seoDescInputRef.current?.focus();
        else if (item.field === "contenthtml") {
          const el = editorWrapperRef.current?.querySelector<HTMLElement>("[contenteditable='true']");
          el?.focus();
        }
      }, 40);
    });
  };

  const handleRovingTabKeyDown = <T,>(
    e: React.KeyboardEvent<HTMLButtonElement>,
    idx: number,
    list: T[],
    refs: React.MutableRefObject<(HTMLButtonElement | null)[]>,
    onSelect: (item: T) => void
  ) => {
    let nextIdx: number | null = null;
    if (e.key === "ArrowRight") {
      nextIdx = dir === "rtl" ? (idx - 1 + list.length) % list.length : (idx + 1) % list.length;
    } else if (e.key === "ArrowLeft") {
      nextIdx = dir === "rtl" ? (idx + 1) % list.length : (idx - 1 + list.length) % list.length;
    } else if (e.key === "Home") {
      nextIdx = 0;
    } else if (e.key === "End") {
      nextIdx = list.length - 1;
    }
    if (nextIdx !== null) {
      e.preventDefault();
      onSelect(list[nextIdx]);
      refs.current[nextIdx]?.focus();
    }
  };

  const buildPayload = (): SaveLegalPageRequest => ({
    kind,
    slug: slug.trim().toLowerCase(),
    isPublished,
    effectiveDate: effectiveDate.trim() || null,
    showInFooter,
    footerOrder: Number.isFinite(footerOrder) ? footerOrder : 0,
    rowVersion: rowVersion || null,
    translations: LOCALES.map((l) => translations[l.key]),
  });

  const handleApiError = (err: unknown, fallbackMessage: string) => {
    if (isConcurrencyConflictError(err)) {
      setConcurrencyConflict(err.message);
      setError(err.message);
      return;
    }
    if (err instanceof ApiError) {
      if (err.errors && Object.keys(err.errors).length > 0) {
        setFieldErrors(err.errors);
        const firstKey = Object.keys(err.errors)[0];
        const firstMapped = mapKeyToTabAndLocale(firstKey);
        setActiveTab(firstMapped.tab);
        if (firstMapped.tab === "content" && firstMapped.locale) {
          setActiveContentLocale(firstMapped.locale);
        } else if (firstMapped.tab === "seo" && firstMapped.locale) {
          setActiveSeoLocale(firstMapped.locale);
        }
      }
      setError(err.message || fallbackMessage);
      return;
    }
    setError(err instanceof Error ? err.message : fallbackMessage);
  };

  const handleSave = async (e?: React.FormEvent): Promise<AdminLegalPageDetailDto | null> => {
    if (e) e.preventDefault();
    if (isReadOnly) return null;

    setSaving(true);
    setError(null);
    setFieldErrors({});
    setSuccess(null);
    setConcurrencyConflict(null);

    try {
      const payload = buildPayload();
      if (isEdit && detail?.id) {
        const updated = await updateAdminLegalPage(detail.id, payload, rowVersion, language);
        syncFromDetail(updated);
        await revalidateLegalPagesAction(updated.slug);
        setSuccess(
          isAr ? "تم حفظ التعديلات بنجاح." : isTr ? "Değişiklikler kaydedildi." : "Changes saved successfully."
        );
        return updated;
      } else {
        const created = await createAdminLegalPage({ ...payload, isPublished: false }, language);
        setDirty(false);
        await revalidateLegalPagesAction(created.slug);
        router.push(`/admin/pages/legal/${created.id}/edit`);
        return created;
      }
    } catch (err) {
      handleApiError(
        err,
        isAr ? "حدث خطأ أثناء الحفظ." : isTr ? "Kaydetme başarısız." : "Failed to save changes."
      );
      return null;
    } finally {
      setSaving(false);
    }
  };

  const handlePublish = async () => {
    if (!detail?.id || !canPublish || clientPublishBlockers.length > 0) return;

    setPublishing(true);
    setError(null);
    setFieldErrors({});
    setSuccess(null);
    setConcurrencyConflict(null);

    try {
      let currentDetail: AdminLegalPageDetailDto | null = detail;
      let latestRowVersion = rowVersion;

      if (dirty) {
        const saved = await updateAdminLegalPage(detail.id, buildPayload(), rowVersion, language);
        currentDetail = saved;
        latestRowVersion = saved.rowVersion;
      }

      const published = await publishAdminLegalPage(
        currentDetail.id,
        {
          effectiveDate: effectiveDate.trim() || null,
          rowVersion: latestRowVersion,
        },
        language
      );
      syncFromDetail(published);
      await revalidateLegalPagesAction(published.slug);
      setSuccess(
        isAr ? "تم نشر الصفحة القانونية بنجاح." : isTr ? "Yasal sayfa yayınlandı." : "Legal page published."
      );
    } catch (err) {
      handleApiError(err, isAr ? "فشل نشر الصفحة." : "Failed to publish legal page.");
    } finally {
      setPublishing(false);
    }
  };

  const handleUnpublish = async (confirm = false) => {
    if (!detail?.id || !canPublish) return;
    setPublishing(true);
    setError(null);
    setSuccess(null);
    setConcurrencyConflict(null);

    try {
      const updated = await unpublishAdminLegalPage(
        detail.id,
        { confirm, rowVersion },
        language
      );
      syncFromDetail(updated);
      setUnpublishConfirmMsg(null);
      await revalidateLegalPagesAction(updated.slug);
      setSuccess(
        isAr ? "تم إلغاء نشر الصفحة." : isTr ? "Sayfa yayından kaldırıldı." : "Legal page unpublished."
      );
    } catch (err) {
      if (isConfirmationRequiredError(err)) {
        setUnpublishConfirmMsg(err.message);
      } else {
        handleApiError(err, isAr ? "فشل إلغاء النشر." : "Failed to unpublish.");
      }
    } finally {
      setPublishing(false);
    }
  };

  const handleReloadLatest = async () => {
    if (!detail?.id) return;
    try {
      const latest = await getAdminLegalPageById(detail.id, language);
      syncFromDetail(latest);
      setError(null);
      setFieldErrors({});
      setSuccess(
        isAr ? "تم تحميل أحدث نسخة من الخادم." : isTr ? "En son sürüm yüklendi." : "Latest version loaded."
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to reload latest version.");
    }
  };

  const handleCopyDraft = async () => {
    try {
      const snapshot = JSON.stringify(
        {
          slug,
          effectiveDate,
          showInFooter,
          footerOrder,
          translations,
        },
        null,
        2
      );
      await navigator.clipboard.writeText(snapshot);
      setCopiedNotice(true);
      setTimeout(() => setCopiedNotice(false), 2500);
    } catch {
      // ignore clipboard errors
    }
  };

  const activeComp = liveCompleteness.find((c) => c.locale === activeContentLocale);
  const currentTranslation = translations[activeContentLocale];
  const titleFieldErrors = getFieldErrorList(
    fieldErrors,
    `translations[${activeContentLocale}].title`
  );
  const contentFieldErrors = getFieldErrorList(
    fieldErrors,
    `translations[${activeContentLocale}].contentHtml`
  );
  const seoTitleErrors = getFieldErrorList(
    fieldErrors,
    `translations[${activeSeoLocale}].seoTitle`
  );
  const seoDescErrors = getFieldErrorList(
    fieldErrors,
    `translations[${activeSeoLocale}].seoDescription`
  );
  const slugErrors = getFieldErrorList(fieldErrors, "slug");
  const effectiveDateErrors = getFieldErrorList(fieldErrors, "effectiveDate");
  const footerOrderErrors = getFieldErrorList(fieldErrors, "footerOrder");

  return (
    <form dir={dir} onSubmit={handleSave} className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
              {isEdit
                ? translations.ar.title || detail?.slug
                : isAr
                  ? "إنشاء صفحة قانونية مخصصة"
                  : isTr
                    ? "Yeni Özel Yasal Sayfa"
                    : "Create Custom Legal Page"}
            </h1>
            {isEdit && (
              <span
                className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                  isPublished
                    ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300"
                    : "bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300"
                }`}
              >
                {isPublished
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
            )}
          </div>
          <p className="text-xs text-gray-500 dark:text-gray-400 font-mono" dir="ltr">
            {buildLocalizedPath(language, `/legal/${slug || "..."}`)}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => router.push("/admin/pages/legal")}
            className="rounded-xl border border-gray-200 dark:border-gray-700 px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-800"
          >
            {isAr ? "رجوع" : isTr ? "Geri" : "Back"}
          </button>

          {isEdit && detail?.id && (
            <a
              href={`${buildLocalizedPath(language, `/legal/${detail.slug}`)}?preview=1&draftId=${detail.id}`}
              target="_blank"
              rel="noopener noreferrer"
              data-testid="legal-preview-btn"
              className="rounded-xl border border-gray-200 dark:border-gray-700 px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-800"
            >
              {isAr ? "معاينة" : isTr ? "Önizle" : "Preview"} ↗
            </a>
          )}

          {!isReadOnly && (
            <button
              type="submit"
              disabled={saving || publishing}
              data-testid="save-legal-page-btn"
              className="rounded-xl bg-brand-600 hover:bg-brand-700 px-5 py-2 text-sm font-semibold text-white disabled:opacity-60 transition-colors"
            >
              {saving
                ? isAr
                  ? "جاري الحفظ..."
                  : isTr
                    ? "Kaydediliyor..."
                    : "Saving..."
                : isEdit
                  ? isAr
                    ? "حفظ المسودة"
                    : isTr
                      ? "Kaydet"
                      : "Save"
                  : isAr
                    ? "إنشاء مسودة"
                    : isTr
                      ? "Taslak Oluştur"
                      : "Create Draft"}
            </button>
          )}
        </div>
      </div>

      {/* Role restriction notice for Viewer / Editor on published pages */}
      {isReadOnly && (
        <div className="rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-800 dark:border-blue-800/40 dark:bg-blue-950/30 dark:text-blue-200">
          {!canWrite
            ? isAr
              ? "وضع القراءة فقط: ليس لديك صلاحية تعديل الصفحات القانونية."
              : "Read-only mode: you do not have permission to edit legal pages."
            : isAr
              ? "هذه الصفحة منشورة: صلاحية Editor تسمح بتحرير المسودات فقط. يتطلب تعديل أو إلغاء نشر صفحة منشورة صلاحية Admin."
              : "This page is published: Editor permission allows editing drafts only. Admin permission is required to edit or unpublish a published legal page."}
        </div>
      )}

      {/* Concurrency 409 Conflict Banner */}
      {concurrencyConflict && (
        <div
          role="alert"
          data-testid="concurrency-conflict-banner"
          className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-700/50 dark:bg-amber-950/40 dark:text-amber-200 flex flex-wrap items-center justify-between gap-3"
        >
          <p className="font-semibold">{concurrencyConflict}</p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleCopyDraft}
              className="rounded-lg border border-amber-700/40 px-3 py-1.5 text-xs font-semibold hover:bg-amber-100 dark:hover:bg-amber-900/40"
            >
              {copiedNotice
                ? isAr
                  ? "تم النسخ ✓"
                  : "Copied ✓"
                : isAr
                  ? "نسخ مسودتي"
                  : isTr
                    ? "Taslağımı Kopyala"
                    : "Copy my draft"}
            </button>
            <button
              type="button"
              onClick={handleReloadLatest}
              className="rounded-lg bg-amber-800 text-white px-3 py-1.5 text-xs font-semibold hover:bg-amber-900"
            >
              {isAr ? "إعادة تحميل أحدث نسخة" : isTr ? "En Son Sürümü Yükle" : "Reload latest"}
            </button>
          </div>
        </div>
      )}

      {success && (
        <div
          role="status"
          className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700 dark:border-emerald-800/40 dark:bg-emerald-950/30 dark:text-emerald-300"
        >
          {success}
        </div>
      )}

      {/* Error Summary Banner with clickable jump links */}
      {error && (
        <div
          role="alert"
          data-testid="legal-error-summary"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-800/40 dark:bg-red-950/30 dark:text-red-300 space-y-2"
        >
          <p className="font-semibold">{error}</p>
          {errorSummaryItems.length > 0 && (
            <ul className="list-disc list-inside text-xs space-y-1">
              {errorSummaryItems.map((item, idx) => (
                <li key={`${item.key}-${idx}`}>
                  <button
                    type="button"
                    onClick={() => focusFieldFromError(item)}
                    className="underline text-start hover:text-red-900 dark:hover:text-red-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500 rounded"
                  >
                    {item.locale ? `[${item.locale.toUpperCase()}] ` : ""}
                    {item.message}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {/* Top-level Tabs */}
      <div
        role="tablist"
        aria-label={isAr ? "أقسام المحرر القانوني" : "Legal editor sections"}
        className="flex flex-wrap gap-2 border-b border-gray-200 dark:border-gray-800 pb-3"
      >
        {mainTabs.map((t, idx) => {
          const isActive = activeTab === t.key;
          const errCount = errorCounts.byTab[t.key];
          return (
            <button
              key={t.key}
              ref={(el) => {
                mainTabRefs.current[idx] = el;
              }}
              type="button"
              role="tab"
              aria-selected={isActive}
              tabIndex={isActive ? 0 : -1}
              data-testid={`legal-tab-${t.key}`}
              onClick={() => setActiveTab(t.key)}
              onKeyDown={(e) =>
                handleRovingTabKeyDown(e, idx, mainTabs, mainTabRefs, (sel) => setActiveTab(sel.key))
              }
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs sm:text-sm font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 ${
                isActive
                  ? "bg-brand-600 text-white"
                  : "bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700"
              }`}
            >
              <span>{t.label}</span>
              {errCount > 0 && (
                <span className="inline-flex items-center justify-center rounded-full bg-red-600 text-white px-1.5 min-w-[18px] h-[18px] text-[10px] font-bold">
                  {errCount}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* TAB 1: CONTENT */}
      {activeTab === "content" && (
        <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-6 space-y-5">
          {/* Locale Sub-tabs with completeness + error badge */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 dark:border-gray-800 pb-3">
            <div
              role="tablist"
              aria-label={isAr ? "لغات المحتوى" : "Content languages"}
              className="flex flex-wrap gap-2"
            >
              {LOCALES.map((loc, idx) => {
                const comp = liveCompleteness.find((c) => c.locale === loc.key)!;
                const isActive = activeContentLocale === loc.key;
                const locErrors = errorCounts.byContentLocale[loc.key];
                return (
                  <button
                    key={loc.key}
                    ref={(el) => {
                      contentLocaleRefs.current[idx] = el;
                    }}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    tabIndex={isActive ? 0 : -1}
                    data-testid={`legal-locale-tab-${loc.key}`}
                    onClick={() => setActiveContentLocale(loc.key)}
                    onKeyDown={(e) =>
                      handleRovingTabKeyDown(e, idx, LOCALES, contentLocaleRefs, (sel) =>
                        setActiveContentLocale(sel.key)
                      )
                    }
                    className={`inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-semibold border transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 ${
                      isActive
                        ? "border-brand-500 bg-brand-50 text-brand-700 dark:bg-brand-950/40 dark:text-brand-300"
                        : "border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800"
                    }`}
                  >
                    <span>
                      {loc.label}
                      {loc.required ? " *" : ""}
                    </span>
                    <span
                      className={`rounded px-1.5 py-0.5 text-[10px] ${
                        comp.isReadyForPublish
                          ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                          : comp.containsTodo
                            ? "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
                            : "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400"
                      }`}
                    >
                      {comp.isReadyForPublish
                        ? isAr
                          ? "جاهز"
                          : "Ready"
                        : comp.containsTodo
                          ? "TODO"
                          : `${comp.plainTextLength} ch`}
                    </span>
                    {locErrors > 0 && (
                      <span
                        data-testid={`locale-error-badge-${loc.key}`}
                        className="rounded-full bg-red-600 text-white px-1.5 min-w-[16px] h-[16px] inline-flex items-center justify-center text-[10px]"
                      >
                        {locErrors}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {activeContentLocale !== "ar" && !isReadOnly && (
              <button
                type="button"
                onClick={() => clearOptionalLocale(activeContentLocale)}
                className="rounded-lg border border-gray-200 dark:border-gray-700 px-2.5 py-1 text-xs font-medium text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800"
              >
                {isAr ? "تفريغ هذه اللغة" : isTr ? "Bu Dili Temizle" : "Clear optional locale"}
              </button>
            )}
          </div>

          {activeComp?.containsTodo && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-800 dark:border-amber-800/40 dark:bg-amber-950/30 dark:text-amber-200">
              {isAr
                ? "تحتوي هذه الترجمة على نص مؤقت [TODO]. يجب استبداله بالنص القانوني الفعلي (أو تفريغ اللغات الاختيارية) قبل النشر."
                : "This translation contains [TODO] placeholder text. Replace it with real legal text (or clear optional locales) before publishing."}
            </div>
          )}

          <div
            dir={LOCALES.find((l) => l.key === activeContentLocale)?.dir}
            className="space-y-4"
          >
            <div>
              <label
                htmlFor={`legal-title-${activeContentLocale}`}
                className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1"
              >
                {isAr ? "عنوان الصفحة" : isTr ? "Sayfa Başlığı" : "Page Title"}
                {activeContentLocale === "ar" ? " *" : ""}
              </label>
              <input
                id={`legal-title-${activeContentLocale}`}
                ref={titleInputRef}
                type="text"
                disabled={isReadOnly}
                maxLength={200}
                value={currentTranslation.title ?? ""}
                onChange={(e) => updateTranslation(activeContentLocale, "title", e.target.value)}
                data-testid={`legal-title-input-${activeContentLocale}`}
                className={`w-full rounded-xl border bg-transparent px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 disabled:opacity-60 ${
                  titleFieldErrors.length > 0
                    ? "border-red-500 dark:border-red-500"
                    : "border-gray-300 dark:border-gray-700"
                }`}
              />
              {titleFieldErrors.length > 0 && (
                <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                  {titleFieldErrors[0]}
                </p>
              )}
            </div>

            <div ref={editorWrapperRef}>
              <label
                htmlFor={`legal-content-${activeContentLocale}`}
                className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1"
              >
                {isAr ? "النص القانوني الكامل" : isTr ? "Yasal Metin" : "Legal Body Content"}
                {activeContentLocale === "ar" ? " *" : ""}
              </label>
              <RichTextEditor
                id={`legal-content-${activeContentLocale}`}
                variant="legal"
                disabled={isReadOnly}
                hasError={contentFieldErrors.length > 0}
                showCharacterCount
                minTextLength={200}
                maxHtmlLength={200000}
                dir={LOCALES.find((l) => l.key === activeContentLocale)?.dir}
                isAr={isAr}
                value={currentTranslation.contentHtml ?? ""}
                onChange={(html) => updateTranslation(activeContentLocale, "contentHtml", html)}
              />
              {contentFieldErrors.length > 0 && (
                <p
                  data-testid={`legal-content-error-${activeContentLocale}`}
                  className="mt-1 text-xs text-red-600 dark:text-red-400"
                >
                  {contentFieldErrors[0]}
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: SETTINGS & PUBLISHING */}
      {activeTab === "settings" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Core Settings */}
          <div className="lg:col-span-7 rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-6 space-y-4">
            <h2 className="text-base font-bold text-gray-900 dark:text-white">
              {isAr ? "إعدادات الرابط والعرض" : isTr ? "URL ve Görünüm Ayarları" : "Slug & Display Settings"}
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  {isAr ? "نوع الصفحة" : isTr ? "Sayfa Türü" : "Page Kind"}
                </label>
                <select
                  disabled={isEdit || isReadOnly}
                  value={kind}
                  onChange={(e) => {
                    setDirty(true);
                    setKind(Number(e.target.value) as LegalPageKind);
                  }}
                  className="w-full rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 px-3 py-2 text-sm disabled:opacity-60"
                >
                  <option value={5}>{isAr ? "صفحة مخصصة (Custom)" : "Custom Legal Page"}</option>
                  {isEdit && kind === 1 && <option value={1}>Privacy Policy</option>}
                  {isEdit && kind === 2 && <option value={2}>KVKK Notice</option>}
                  {isEdit && kind === 3 && <option value={3}>Terms of Use</option>}
                  {isEdit && kind === 4 && <option value={4}>Cookies Policy</option>}
                </select>
              </div>

              <div>
                <label
                  htmlFor="legal-slug-input"
                  className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1"
                >
                  {isAr ? "الرابط الدائم (Slug) *" : isTr ? "Kalıcı Bağlantı (Slug) *" : "URL Slug *"}
                </label>
                <input
                  id="legal-slug-input"
                  ref={slugInputRef}
                  type="text"
                  dir="ltr"
                  disabled={isSlugLocked || isReadOnly}
                  value={slug}
                  onChange={(e) => {
                    setDirty(true);
                    setSlug(e.target.value.toLowerCase());
                  }}
                  placeholder="privacy-policy"
                  data-testid="legal-slug-input"
                  className={`w-full rounded-xl border bg-transparent px-3.5 py-2 text-sm font-mono disabled:opacity-60 ${
                    slugErrors.length > 0 || slugValidationHint
                      ? "border-red-500"
                      : "border-gray-300 dark:border-gray-700"
                  }`}
                />
                {isSlugLocked && (
                  <p className="mt-1 text-[11px] text-gray-500">
                    {isAr
                      ? "🔒 تم قفل الرابط بشكل دائم بعد النشر الأول."
                      : "🔒 Slug is permanently locked after first publish."}
                  </p>
                )}
                {(slugErrors[0] || slugValidationHint) && (
                  <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                    {slugErrors[0] ?? slugValidationHint}
                  </p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="legal-effective-date"
                  className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1"
                >
                  {isAr ? "تاريخ السريان (Effective Date)" : isTr ? "Yürürlük Tarihi" : "Effective Date"}
                </label>
                <input
                  id="legal-effective-date"
                  ref={effectiveDateInputRef}
                  type="date"
                  disabled={isReadOnly}
                  value={effectiveDate}
                  onChange={(e) => {
                    setDirty(true);
                    setEffectiveDate(e.target.value);
                  }}
                  className="w-full rounded-xl border border-gray-300 dark:border-gray-700 bg-transparent px-3.5 py-2 text-sm disabled:opacity-60"
                />
                {effectiveDateErrors[0] && (
                  <p className="mt-1 text-xs text-red-600 dark:text-red-400">{effectiveDateErrors[0]}</p>
                )}
              </div>

              <div>
                <label
                  htmlFor="legal-footer-order"
                  className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1"
                >
                  {isAr ? "الترتيب في التذييل" : isTr ? "Alt Bilgi Sırası" : "Footer Order"}
                </label>
                <input
                  id="legal-footer-order"
                  ref={footerOrderInputRef}
                  type="number"
                  min={0}
                  max={1000}
                  disabled={isReadOnly}
                  value={footerOrder}
                  onChange={(e) => {
                    setDirty(true);
                    setFooterOrder(Number(e.target.value) || 0);
                  }}
                  className="w-full rounded-xl border border-gray-300 dark:border-gray-700 bg-transparent px-3.5 py-2 text-sm disabled:opacity-60"
                />
                {footerOrderErrors[0] && (
                  <p className="mt-1 text-xs text-red-600 dark:text-red-400">{footerOrderErrors[0]}</p>
                )}
              </div>
            </div>

            <label className="inline-flex items-center gap-2.5 text-sm font-medium text-gray-800 dark:text-gray-200 cursor-pointer pt-1">
              <input
                type="checkbox"
                disabled={isReadOnly}
                checked={showInFooter}
                onChange={(e) => {
                  setDirty(true);
                  setShowInFooter(e.target.checked);
                }}
                className="w-4 h-4 rounded border-gray-300 text-brand-600 focus:ring-brand-500"
              />
              <span>
                {isAr
                  ? "إظهار رابط الصفحة في تذييل الموقع العام (Footer)"
                  : isTr
                    ? "Sayfa bağlantısını genel site alt bilgisinde göster"
                    : "Show link in public site footer when published"}
              </span>
            </label>
          </div>

          {/* Publish / Unpublish Card */}
          <div className="lg:col-span-5 rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-6 space-y-4">
            <h2 className="text-base font-bold text-gray-900 dark:text-white">
              {isAr ? "حالة النشر" : isTr ? "Yayın Durumu" : "Publishing Control"}
            </h2>

            {!isEdit ? (
              <p className="text-xs text-gray-600 dark:text-gray-400">
                {isAr
                  ? "احفظ الصفحة أولاً كمسودة، ثم يمكنك مراجعتها ونشرها من هنا."
                  : "Save this page as a draft first, then you can review and publish it here."}
              </p>
            ) : (
              <>
                <div className="rounded-xl bg-gray-50 dark:bg-gray-800/50 border border-gray-200 dark:border-gray-700 p-3.5 text-xs space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-gray-500">{isAr ? "الحالة الحالية" : "Current status"}:</span>
                    <span className="font-bold text-gray-900 dark:text-white">
                      {isPublished
                        ? isAr
                          ? "منشورة"
                          : "Published"
                        : isAr
                          ? "مسودة غير منشورة"
                          : "Unpublished Draft"}
                    </span>
                  </div>
                  {detail?.publishedAtUtc && (
                    <div className="flex items-center justify-between">
                      <span className="text-gray-500">{isAr ? "تاريخ النشر" : "Published at"}:</span>
                      <span className="font-mono" dir="ltr">
                        {new Date(detail.publishedAtUtc).toISOString().slice(0, 10)}
                      </span>
                    </div>
                  )}
                </div>

                {clientPublishBlockers.length > 0 && !isPublished && (
                  <div
                    data-testid="publish-blockers-list"
                    className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900 dark:border-amber-800/40 dark:bg-amber-950/30 dark:text-amber-200 space-y-1.5"
                  >
                    <p className="font-bold">
                      {isAr ? "سبب تعذر النشر الآن:" : "Why publishing is currently disabled:"}
                    </p>
                    <ul className="list-disc list-inside space-y-1">
                      {clientPublishBlockers.map((reason, idx) => (
                        <li key={idx}>{reason}</li>
                      ))}
                    </ul>
                  </div>
                )}

                <div className="flex flex-wrap gap-2.5 pt-1">
                  {!isPublished ? (
                    <button
                      type="button"
                      disabled={
                        !canPublish || publishing || saving || clientPublishBlockers.length > 0
                      }
                      onClick={handlePublish}
                      data-testid="publish-legal-page-btn"
                      className="rounded-xl bg-emerald-600 hover:bg-emerald-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                    >
                      {publishing
                        ? isAr
                          ? "جاري النشر..."
                          : "Publishing..."
                        : isAr
                          ? "نشر الصفحة الآن"
                          : isTr
                            ? "Şimdi Yayınla"
                            : "Publish Page"}
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={!canPublish || publishing || saving}
                      onClick={() => handleUnpublish(false)}
                      data-testid="unpublish-legal-page-btn"
                      className="rounded-xl border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-800 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-200 px-4 py-2 text-sm font-semibold disabled:opacity-50"
                    >
                      {publishing
                        ? isAr
                          ? "جاري الإلغاء..."
                          : "Unpublishing..."
                        : isAr
                          ? "إلغاء النشر (تحويل لمسودة)"
                          : isTr
                            ? "Yayından Kaldır"
                            : "Unpublish (Revert to Draft)"}
                    </button>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: SEO */}
      {activeTab === "seo" && (
        <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-6 space-y-5">
          <div
            role="tablist"
            aria-label={isAr ? "لغات SEO" : "SEO languages"}
            className="flex flex-wrap gap-2 border-b border-gray-100 dark:border-gray-800 pb-3"
          >
            {LOCALES.map((loc, idx) => {
              const isActive = activeSeoLocale === loc.key;
              const locErrors = errorCounts.bySeoLocale[loc.key];
              return (
                <button
                  key={loc.key}
                  ref={(el) => {
                    seoLocaleRefs.current[idx] = el;
                  }}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  tabIndex={isActive ? 0 : -1}
                  onClick={() => setActiveSeoLocale(loc.key)}
                  onKeyDown={(e) =>
                    handleRovingTabKeyDown(e, idx, LOCALES, seoLocaleRefs, (sel) =>
                      setActiveSeoLocale(sel.key)
                    )
                  }
                  className={`inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-semibold border ${
                    isActive
                      ? "border-brand-500 bg-brand-50 text-brand-700 dark:bg-brand-950/40 dark:text-brand-300"
                      : "border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300"
                  }`}
                >
                  <span>{loc.label}</span>
                  {locErrors > 0 && (
                    <span className="rounded-full bg-red-600 text-white px-1.5 min-w-[16px] h-[16px] inline-flex items-center justify-center text-[10px]">
                      {locErrors}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div
            dir={LOCALES.find((l) => l.key === activeSeoLocale)?.dir}
            className="space-y-4 max-w-2xl"
          >
            <div>
              <div className="flex items-center justify-between mb-1">
                <label
                  htmlFor={`legal-seo-title-${activeSeoLocale}`}
                  className="text-xs font-semibold text-gray-700 dark:text-gray-300"
                >
                  {isAr ? "عنوان محركات البحث (SEO Title)" : "SEO Title"}
                </label>
                <span className="text-[11px] font-mono text-gray-400">
                  {(translations[activeSeoLocale].seoTitle ?? "").length} / 70
                </span>
              </div>
              <input
                id={`legal-seo-title-${activeSeoLocale}`}
                ref={seoTitleInputRef}
                type="text"
                maxLength={70}
                disabled={isReadOnly}
                value={translations[activeSeoLocale].seoTitle ?? ""}
                onChange={(e) => updateTranslation(activeSeoLocale, "seoTitle", e.target.value)}
                className="w-full rounded-xl border border-gray-300 dark:border-gray-700 bg-transparent px-3.5 py-2 text-sm disabled:opacity-60"
              />
              {seoTitleErrors[0] && (
                <p className="mt-1 text-xs text-red-600 dark:text-red-400">{seoTitleErrors[0]}</p>
              )}
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label
                  htmlFor={`legal-seo-desc-${activeSeoLocale}`}
                  className="text-xs font-semibold text-gray-700 dark:text-gray-300"
                >
                  {isAr ? "وصف محركات البحث (Meta Description)" : "SEO Description"}
                </label>
                <span className="text-[11px] font-mono text-gray-400">
                  {(translations[activeSeoLocale].seoDescription ?? "").length} / 170
                </span>
              </div>
              <textarea
                id={`legal-seo-desc-${activeSeoLocale}`}
                ref={seoDescInputRef}
                rows={3}
                maxLength={170}
                disabled={isReadOnly}
                value={translations[activeSeoLocale].seoDescription ?? ""}
                onChange={(e) =>
                  updateTranslation(activeSeoLocale, "seoDescription", e.target.value)
                }
                className="w-full rounded-xl border border-gray-300 dark:border-gray-700 bg-transparent px-3.5 py-2 text-sm disabled:opacity-60"
              />
              {seoDescErrors[0] && (
                <p className="mt-1 text-xs text-red-600 dark:text-red-400">{seoDescErrors[0]}</p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: HISTORY (Read-only Revision Log) */}
      {activeTab === "history" && isEdit && (
        <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-gray-900 dark:text-white">
                {isAr ? "سجل المراجعات والتدقيق" : isTr ? "Revizyon Geçmişi" : "Revision History"}
              </h2>
              <p className="text-xs text-gray-500">
                {isAr
                  ? "لقطات قراءة فقط لآخر 50 تعديل لكل لغة (حفظ، نشر، إلغاء نشر)."
                  : "Read-only audit snapshots of the latest 50 changes per locale."}
              </p>
            </div>

            <select
              aria-label={isAr ? "تصفية حسب اللغة" : "Filter revisions by locale"}
              value={historyLocale}
              onChange={(e) => setHistoryLocale(e.target.value as "all" | LegalLocale)}
              className="rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 px-3 py-1.5 text-xs"
            >
              <option value="all">{isAr ? "كل اللغات" : "All locales"}</option>
              <option value="ar">AR</option>
              <option value="en">EN</option>
              <option value="tr">TR</option>
            </select>
          </div>

          {revisionsLoading ? (
            <div className="py-6 text-center text-xs text-gray-500">
              {isAr ? "جاري تحميل السجل..." : "Loading revision history..."}
            </div>
          ) : revisions.length === 0 ? (
            <div className="py-6 text-center text-xs text-gray-500">
              {isAr ? "لا توجد مراجعات مسجلة حتى الآن." : "No revisions recorded yet."}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-gray-50 dark:bg-gray-800/50 text-gray-600 dark:text-gray-300 border-b border-gray-200 dark:border-gray-800">
                  <tr>
                    <th className="px-3 py-2.5 text-start">{isAr ? "اللغة" : "Locale"}</th>
                    <th className="px-3 py-2.5 text-start">{isAr ? "الإجراء" : "Event"}</th>
                    <th className="px-3 py-2.5 text-start">{isAr ? "العنوان" : "Title Snapshot"}</th>
                    <th className="px-3 py-2.5 text-start">{isAr ? "بواسطة" : "Changed By"}</th>
                    <th className="px-3 py-2.5 text-start">{isAr ? "التوقيت" : "Timestamp"}</th>
                    <th className="px-3 py-2.5 text-end">{isAr ? "فحص" : "Inspect"}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                  {revisions.map((rev) => (
                    <tr key={rev.id} className="hover:bg-gray-50/70 dark:hover:bg-gray-800/30">
                      <td className="px-3 py-2.5 font-mono uppercase">{rev.locale}</td>
                      <td className="px-3 py-2.5">
                        <span
                          className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-medium ${
                            rev.reason === 2
                              ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300"
                              : rev.reason === 3
                                ? "bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300"
                                : "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300"
                          }`}
                        >
                          {rev.reason === 2
                            ? isAr
                              ? "نشر"
                              : "Published"
                            : rev.reason === 3
                              ? isAr
                                ? "إلغاء نشر"
                                : "Unpublished"
                              : isAr
                                ? "حفظ تعديل"
                                : "Saved"}
                        </span>
                      </td>
                      <td className="px-3 py-2.5 font-medium text-gray-900 dark:text-white">
                        {rev.titleSnapshot}
                      </td>
                      <td className="px-3 py-2.5 text-gray-600 dark:text-gray-300">
                        {rev.changedBy || "—"}
                      </td>
                      <td className="px-3 py-2.5 text-gray-500 font-mono" dir="ltr">
                        {new Date(rev.changedAtUtc).toISOString().replace("T", " ").slice(0, 19)} UTC
                      </td>
                      <td className="px-3 py-2.5 text-end">
                        <button
                          type="button"
                          onClick={() => setInspectedRevision(rev)}
                          data-testid={`inspect-revision-${rev.id}`}
                          className="rounded-lg border border-gray-200 dark:border-gray-700 px-2.5 py-1 text-xs font-medium hover:bg-gray-100 dark:hover:bg-gray-800"
                        >
                          {isAr ? "عرض النسخة" : isTr ? "İncele" : "View Snapshot"}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Unpublish confirmation modal */}
      <ConfirmModal
        isOpen={Boolean(unpublishConfirmMsg)}
        onClose={() => !publishing && setUnpublishConfirmMsg(null)}
        onConfirm={() => void handleUnpublish(true)}
        loading={publishing}
        title={isAr ? "تأكيد إلغاء النشر" : isTr ? "Yayından Kaldırma Onayı" : "Confirm Unpublish"}
        message={unpublishConfirmMsg ?? ""}
        confirmText={isAr ? "تأكيد إلغاء النشر" : "Confirm Unpublish"}
        cancelText={isAr ? "إلغاء" : "Cancel"}
        variant="warning"
      />

      {/* Revision Snapshot Viewer Modal */}
      {portalMounted &&
        inspectedRevision &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={isAr ? "معاينة النسخة المؤرشفة" : "Revision Snapshot Viewer"}
            className="fixed inset-0 z-99999 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4"
            onClick={() => setInspectedRevision(null)}
          >
            <div
              dir={inspectedRevision.locale === "ar" ? "rtl" : "ltr"}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-3xl max-h-[85vh] flex flex-col rounded-2xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 shadow-2xl overflow-hidden"
            >
              <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-gray-200 dark:border-gray-800">
                <div>
                  <h3 className="text-base font-bold text-gray-900 dark:text-white">
                    {inspectedRevision.titleSnapshot}
                  </h3>
                  <p className="text-xs text-gray-500 font-mono mt-0.5" dir="ltr">
                    {inspectedRevision.locale.toUpperCase()} · {inspectedRevision.changedBy || "—"} ·{" "}
                    {inspectedRevision.contentHash.slice(0, 12)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setInspectedRevision(null)}
                  className="rounded-lg border border-gray-200 dark:border-gray-700 px-3 py-1.5 text-xs font-semibold hover:bg-gray-100 dark:hover:bg-gray-800"
                >
                  {isAr ? "إغلاق" : "Close"}
                </button>
              </div>
              <div className="p-6 overflow-y-auto prose dark:prose-invert max-w-none text-sm leading-relaxed">
                <div dangerouslySetInnerHTML={{ __html: inspectedRevision.contentHtml }} />
              </div>
            </div>
          </div>,
          document.body
        )}
    </form>
  );
};
