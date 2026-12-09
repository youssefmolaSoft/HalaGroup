"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { TableKit } from "@tiptap/extension-table";

interface RichTextEditorProps {
  value: string;
  onChange: (html: string) => void;
  dir?: "rtl" | "ltr";
  placeholder?: string;
  isAr?: boolean;
  variant?: "default" | "legal";
  showCharacterCount?: boolean;
  minTextLength?: number;
  maxHtmlLength?: number;
  id?: string;
  disabled?: boolean;
  hasError?: boolean;
}

function isAllowedLegalUrl(raw: string): boolean {
  const url = raw.trim();
  if (!url) return false;
  if (/[\u0000-\u001F\u007F]/.test(url)) return false;
  if (url.startsWith("//") || url.startsWith("\\")) return false;
  if (url.startsWith("/") || url.startsWith("#")) return true;
  try {
    const parsed = new URL(url);
    return (
      parsed.protocol === "https:" ||
      parsed.protocol === "mailto:" ||
      parsed.protocol === "tel:"
    );
  } catch {
    return false;
  }
}

function cleanPastedHtml(rawHtml: string): string {
  if (typeof window === "undefined" || !rawHtml) return rawHtml;
  try {
    const parser = new DOMParser();
    const doc = parser.parseFromString(rawHtml, "text/html");

    const blockedSelectors = "script, style, meta, link, xml, iframe, form, img, object, embed";
    doc.body.querySelectorAll(blockedSelectors).forEach((el) => el.remove());

    // Remove MS Office namespaced elements like <o:p>
    doc.body.querySelectorAll("*").forEach((el) => {
      if (el.tagName.includes(":")) {
        const frag = doc.createDocumentFragment();
        while (el.firstChild) frag.appendChild(el.firstChild);
        el.replaceWith(frag);
        return;
      }

      // Strip Word/Google Docs attributes
      for (const attr of Array.from(el.attributes)) {
        const name = attr.name.toLowerCase();
        if (el.tagName === "A" && name === "href") continue;
        el.removeAttribute(attr.name);
      }

      if (el.tagName === "SPAN" || el.tagName === "FONT") {
        const frag = doc.createDocumentFragment();
        while (el.firstChild) frag.appendChild(el.firstChild);
        el.replaceWith(frag);
      } else if (el.tagName === "H1") {
        const h2 = doc.createElement("h2");
        while (el.firstChild) h2.appendChild(el.firstChild);
        el.replaceWith(h2);
      }
    });

    return doc.body.innerHTML;
  } catch {
    return rawHtml;
  }
}

export const RichTextEditor: React.FC<RichTextEditorProps> = ({
  value,
  onChange,
  dir = "rtl",
  placeholder,
  isAr = true,
  variant = "default",
  showCharacterCount = false,
  minTextLength = 200,
  maxHtmlLength = 200000,
  id,
  disabled = false,
  hasError = false,
}) => {
  const isLegal = variant === "legal";
  const [linkPromptOpen, setLinkPromptOpen] = useState(false);
  const [linkInput, setLinkInput] = useState("");
  const [linkError, setLinkError] = useState<string | null>(null);
  const toolbarRef = useRef<HTMLDivElement>(null);

  const extensions = useMemo(() => {
    const base = [
      StarterKit.configure({
        heading: { levels: isLegal ? [2, 3, 4] : [2, 3] },
        code: isLegal ? false : undefined,
        codeBlock: isLegal ? false : undefined,
        strike: isLegal ? false : undefined,
        link: {
          openOnClick: false,
          HTMLAttributes: {
            rel: "noopener noreferrer",
            target: "_blank",
          },
        },
      }),
    ];

    if (isLegal) {
      base.push(TableKit.configure({ table: { resizable: false } }) as never);
    }

    return base;
  }, [isLegal]);

  const editor = useEditor({
    immediatelyRender: false,
    editable: !disabled,
    extensions,
    content: value || "",
    editorProps: {
      attributes: {
        ...(id ? { id } : {}),
        dir,
        "aria-multiline": "true",
        role: "textbox",
        class:
          "min-h-[220px] px-4 py-3 text-sm text-gray-900 dark:text-gray-100 focus:outline-none [&_p]:mb-2 [&_ul]:list-disc [&_ul]:ps-6 [&_ul]:mb-2 [&_ol]:list-decimal [&_ol]:ps-6 [&_ol]:mb-2 [&_li]:mb-1 [&_h2]:text-lg [&_h2]:font-bold [&_h2]:mb-2 [&_h3]:text-base [&_h3]:font-semibold [&_h3]:mb-1.5 [&_h4]:text-sm [&_h4]:font-semibold [&_h4]:mb-1 [&_blockquote]:border-s-4 [&_blockquote]:border-brand-500 [&_blockquote]:ps-3 [&_blockquote]:py-1 [&_blockquote]:italic [&_blockquote]:text-gray-600 dark:[&_blockquote]:text-gray-300 [&_blockquote]:mb-2 [&_hr]:my-4 [&_hr]:border-gray-200 dark:[&_hr]:border-gray-700 [&_table]:w-full [&_table]:border-collapse [&_table]:mb-3 [&_th]:border [&_th]:border-gray-300 dark:[&_th]:border-gray-700 [&_th]:bg-gray-100 dark:[&_th]:bg-gray-800 [&_th]:px-3 [&_th]:py-1.5 [&_th]:text-start [&_th]:font-semibold [&_td]:border [&_td]:border-gray-300 dark:[&_td]:border-gray-700 [&_td]:px-3 [&_td]:py-1.5 [&_a]:text-brand-600 dark:[&_a]:text-brand-400 [&_a]:underline",
      },
      transformPastedHTML: (html) => (isLegal ? cleanPastedHtml(html) : html),
    },
    onUpdate: ({ editor: ed }) => {
      const html = ed.isEmpty ? "" : ed.getHTML();
      onChange(html);
    },
  });

  useEffect(() => {
    if (!editor) return;
    editor.setEditable(!disabled);
  }, [disabled, editor]);

  // Sync external content changes (e.g. switching language tabs or loading edit form)
  useEffect(() => {
    if (!editor) return;
    const current = editor.isEmpty ? "" : editor.getHTML();
    const next = value || "";
    if (current !== next) {
      editor.commands.setContent(next, { emitUpdate: false });
    }
  }, [value, editor]);

  if (!editor) {
    return (
      <div className="h-[260px] rounded-xl border border-gray-300 dark:border-gray-700 bg-gray-50 dark:bg-gray-900 animate-pulse" />
    );
  }

  const openLinkInput = () => {
    const previousUrl = editor.getAttributes("link").href || "";
    if (isLegal) {
      setLinkInput(previousUrl);
      setLinkError(null);
      setLinkPromptOpen((prev) => !prev);
      return;
    }

    const url = window.prompt(isAr ? "أدخل الرابط (URL):" : "Enter URL:", previousUrl);
    if (url === null) return;
    if (url.trim() === "") {
      editor.chain().focus().extendMarkRange("link").unsetLink().run();
      return;
    }
    editor.chain().focus().extendMarkRange("link").setLink({ href: url.trim() }).run();
  };

  const applyLegalLink = () => {
    const trimmed = linkInput.trim();
    if (!trimmed) {
      editor.chain().focus().extendMarkRange("link").unsetLink().run();
      setLinkPromptOpen(false);
      setLinkError(null);
      return;
    }

    if (!isAllowedLegalUrl(trimmed)) {
      setLinkError(
        isAr
          ? "يُسمح فقط بروابط https:// أو mailto: أو tel: أو مسار داخلي يبدأ بـ / أو #."
          : "Only https://, mailto:, tel:, or relative /... links are allowed."
      );
      return;
    }

    const isExternalHttps = /^https:\/\//i.test(trimmed);
    editor
      .chain()
      .focus()
      .extendMarkRange("link")
      .setLink({
        href: trimmed,
        target: isExternalHttps ? "_blank" : null,
        rel: isExternalHttps ? "noopener noreferrer" : null,
      })
      .run();
    setLinkPromptOpen(false);
    setLinkError(null);
  };

  const handleToolbarKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (!toolbarRef.current) return;
    const buttons = Array.from(
      toolbarRef.current.querySelectorAll<HTMLButtonElement>("button:not([disabled])")
    );
    const idx = buttons.indexOf(document.activeElement as HTMLButtonElement);
    if (idx === -1) return;

    const isNext = dir === "rtl" ? e.key === "ArrowLeft" : e.key === "ArrowRight";
    const isPrev = dir === "rtl" ? e.key === "ArrowRight" : e.key === "ArrowLeft";
    if (isNext) {
      e.preventDefault();
      buttons[(idx + 1) % buttons.length]?.focus();
    } else if (isPrev) {
      e.preventDefault();
      buttons[(idx - 1 + buttons.length) % buttons.length]?.focus();
    } else if (e.key === "Home") {
      e.preventDefault();
      buttons[0]?.focus();
    } else if (e.key === "End") {
      e.preventDefault();
      buttons[buttons.length - 1]?.focus();
    }
  };

  const btnClass = (active: boolean) =>
    `px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 disabled:opacity-40 ${
      active
        ? "bg-brand-600 text-white"
        : "text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700"
    }`;

  const plainTextLength = editor.getText().trim().length;
  const htmlLength = (value || "").length;

  return (
    <div
      className={`rounded-xl border bg-white dark:bg-gray-900 overflow-hidden transition-colors ${
        hasError
          ? "border-red-500 focus-within:border-red-600"
          : "border-gray-300 dark:border-gray-700 focus-within:border-brand-500"
      }`}
    >
      {/* Toolbar */}
      <div
        ref={toolbarRef}
        role="toolbar"
        aria-label={isAr ? "أدوات تنسيق النص" : "Text formatting toolbar"}
        onKeyDown={handleToolbarKeyDown}
        className="flex flex-wrap items-center gap-1 border-b border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-800/60 px-2.5 py-2"
      >
        <button
          type="button"
          disabled={disabled}
          aria-pressed={editor.isActive("heading", { level: 2 })}
          onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
          className={btnClass(editor.isActive("heading", { level: 2 }))}
          title="H2"
        >
          H2
        </button>
        <button
          type="button"
          disabled={disabled}
          aria-pressed={editor.isActive("heading", { level: 3 })}
          onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
          className={btnClass(editor.isActive("heading", { level: 3 }))}
          title="H3"
        >
          H3
        </button>
        {isLegal && (
          <button
            type="button"
            disabled={disabled}
            aria-pressed={editor.isActive("heading", { level: 4 })}
            onClick={() => editor.chain().focus().toggleHeading({ level: 4 }).run()}
            className={btnClass(editor.isActive("heading", { level: 4 }))}
            title="H4"
          >
            H4
          </button>
        )}

        <span className="h-4 w-px bg-gray-300 dark:bg-gray-700 mx-1" aria-hidden="true" />

        <button
          type="button"
          disabled={disabled}
          aria-pressed={editor.isActive("bold")}
          onClick={() => editor.chain().focus().toggleBold().run()}
          className={btnClass(editor.isActive("bold"))}
          title={isAr ? "عريض" : "Bold"}
        >
          B
        </button>
        <button
          type="button"
          disabled={disabled}
          aria-pressed={editor.isActive("italic")}
          onClick={() => editor.chain().focus().toggleItalic().run()}
          className={btnClass(editor.isActive("italic"))}
          title={isAr ? "مائل" : "Italic"}
        >
          <em>I</em>
        </button>
        {isLegal && (
          <button
            type="button"
            disabled={disabled}
            aria-pressed={editor.isActive("underline")}
            onClick={() => editor.chain().focus().toggleUnderline().run()}
            className={btnClass(editor.isActive("underline"))}
            title={isAr ? "تسطير" : "Underline"}
          >
            <u>U</u>
          </button>
        )}

        <span className="h-4 w-px bg-gray-300 dark:bg-gray-700 mx-1" aria-hidden="true" />

        <button
          type="button"
          disabled={disabled}
          aria-pressed={editor.isActive("bulletList")}
          onClick={() => editor.chain().focus().toggleBulletList().run()}
          className={btnClass(editor.isActive("bulletList"))}
          title={isAr ? "قائمة نقطية" : "Bullet list"}
        >
          • {isAr ? "قائمة" : "List"}
        </button>
        <button
          type="button"
          disabled={disabled}
          aria-pressed={editor.isActive("orderedList")}
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
          className={btnClass(editor.isActive("orderedList"))}
          title={isAr ? "قائمة مرقمة" : "Numbered list"}
        >
          1. {isAr ? "مرقمة" : "Numbered"}
        </button>

        {isLegal && (
          <>
            <span className="h-4 w-px bg-gray-300 dark:bg-gray-700 mx-1" aria-hidden="true" />
            <button
              type="button"
              disabled={disabled}
              aria-pressed={editor.isActive("blockquote")}
              onClick={() => editor.chain().focus().toggleBlockquote().run()}
              className={btnClass(editor.isActive("blockquote"))}
              title={isAr ? "اقتباس" : "Blockquote"}
            >
              “”
            </button>
            <button
              type="button"
              disabled={disabled}
              onClick={() => editor.chain().focus().setHorizontalRule().run()}
              className={btnClass(false)}
              title={isAr ? "فاصل أفقي" : "Divider"}
            >
              ―
            </button>
            <button
              type="button"
              disabled={disabled}
              aria-pressed={editor.isActive("table")}
              onClick={() =>
                editor.chain().focus().insertTable({ rows: 3, cols: 2, withHeaderRow: true }).run()
              }
              className={btnClass(editor.isActive("table"))}
              title={isAr ? "إدراج جدول" : "Insert Table"}
            >
              {isAr ? "جدول" : "Table"}
            </button>
            {editor.isActive("table") && (
              <>
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => editor.chain().focus().addRowAfter().run()}
                  className={btnClass(false)}
                  title={isAr ? "إضافة صف" : "Add row"}
                >
                  +{isAr ? "صف" : "Row"}
                </button>
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => editor.chain().focus().addColumnAfter().run()}
                  className={btnClass(false)}
                  title={isAr ? "إضافة عمود" : "Add col"}
                >
                  +{isAr ? "عمود" : "Col"}
                </button>
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => editor.chain().focus().deleteTable().run()}
                  className={btnClass(false)}
                  title={isAr ? "حذف الجدول" : "Delete table"}
                >
                  ×{isAr ? "جدول" : "Tbl"}
                </button>
              </>
            )}
          </>
        )}

        <span className="h-4 w-px bg-gray-300 dark:bg-gray-700 mx-1" aria-hidden="true" />

        <button
          type="button"
          disabled={disabled}
          aria-pressed={editor.isActive("link")}
          onClick={openLinkInput}
          className={btnClass(editor.isActive("link"))}
          title={isAr ? "إضافة رابط" : "Link"}
        >
          🔗
        </button>
      </div>

      {isLegal && linkPromptOpen && (
        <div className="border-b border-gray-200 dark:border-gray-800 bg-gray-50/90 dark:bg-gray-800/40 px-3 py-2 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              dir="ltr"
              value={linkInput}
              onChange={(e) => {
                setLinkInput(e.target.value);
                setLinkError(null);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  applyLegalLink();
                } else if (e.key === "Escape") {
                  setLinkPromptOpen(false);
                }
              }}
              placeholder="https://... , mailto:... , tel:... , /path"
              className="flex-1 min-w-[220px] rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 px-3 py-1.5 text-xs focus:outline-none focus:border-brand-500"
            />
            <button
              type="button"
              onClick={applyLegalLink}
              className="rounded-lg bg-brand-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-700"
            >
              {isAr ? "تطبيق" : "Apply"}
            </button>
            <button
              type="button"
              onClick={() => {
                editor.chain().focus().extendMarkRange("link").unsetLink().run();
                setLinkPromptOpen(false);
              }}
              className="rounded-lg border border-gray-300 dark:border-gray-700 px-3 py-1.5 text-xs font-medium text-gray-700 dark:text-gray-300"
            >
              {isAr ? "إزالة" : "Remove"}
            </button>
          </div>
          {linkError && <p className="text-[11px] font-medium text-red-600 dark:text-red-400">{linkError}</p>}
        </div>
      )}

      <div className="relative">
        {editor.isEmpty && placeholder && (
          <span className="pointer-events-none absolute top-3 start-4 text-sm text-gray-400">
            {placeholder}
          </span>
        )}
        <EditorContent editor={editor} />
      </div>

      {showCharacterCount && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-gray-100 dark:border-gray-800 bg-gray-50/60 dark:bg-gray-900/60 px-3 py-1.5 text-[11px] text-gray-500 dark:text-gray-400">
          <span>
            {isAr
              ? `عدد الأحرف النصية: ${plainTextLength} (الحد الأدنى للنشر: ${minTextLength})`
              : `Plain text characters: ${plainTextLength} (min to publish: ${minTextLength})`}
          </span>
          <span className={htmlLength > maxHtmlLength ? "text-red-600 font-semibold" : ""}>
            HTML: {htmlLength.toLocaleString()} / {maxHtmlLength.toLocaleString()}
          </span>
        </div>
      )}
    </div>
  );
};
