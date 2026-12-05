"use client";

import React, { useEffect } from "react";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Link from "@tiptap/extension-link";

interface RichTextEditorProps {
  value: string;
  onChange: (html: string) => void;
  dir?: "rtl" | "ltr";
  placeholder?: string;
  isAr?: boolean;
}

export const RichTextEditor: React.FC<RichTextEditorProps> = ({
  value,
  onChange,
  dir = "rtl",
  placeholder,
  isAr = true,
}) => {
  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3] },
      }),
      Link.configure({
        openOnClick: false,
        HTMLAttributes: {
          rel: "noopener noreferrer",
          target: "_blank",
        },
      }),
    ],
    content: value || "",
    editorProps: {
      attributes: {
        dir,
        class:
          "min-h-[160px] px-4 py-3 text-sm text-gray-900 dark:text-gray-100 focus:outline-none [&_p]:mb-2 [&_ul]:list-disc [&_ul]:ps-6 [&_ul]:mb-2 [&_ol]:list-decimal [&_ol]:ps-6 [&_ol]:mb-2 [&_li]:mb-1 [&_h2]:text-lg [&_h2]:font-bold [&_h2]:mb-2 [&_h3]:text-base [&_h3]:font-semibold [&_h3]:mb-1.5 [&_a]:text-brand-600 dark:[&_a]:text-brand-400 [&_a]:underline",
      },
    },
    onUpdate: ({ editor: ed }) => {
      const html = ed.isEmpty ? "" : ed.getHTML();
      onChange(html);
    },
  });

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
      <div className="h-[205px] rounded-xl border border-gray-300 dark:border-gray-700 bg-gray-50 dark:bg-gray-900 animate-pulse" />
    );
  }

  const handleSetLink = () => {
    const previousUrl = editor.getAttributes("link").href || "";
    const url = window.prompt(isAr ? "أدخل الرابط (URL):" : "Enter URL:", previousUrl);
    if (url === null) return;
    if (url.trim() === "") {
      editor.chain().focus().extendMarkRange("link").unsetLink().run();
      return;
    }
    editor.chain().focus().extendMarkRange("link").setLink({ href: url.trim() }).run();
  };

  const btnClass = (active: boolean) =>
    `px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors ${
      active
        ? "bg-brand-600 text-white"
        : "text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700"
    }`;

  return (
    <div className="rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 overflow-hidden focus-within:border-brand-500">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-1 border-b border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-800/60 px-2.5 py-2">
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
          className={btnClass(editor.isActive("heading", { level: 2 }))}
          title="H2"
        >
          H2
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
          className={btnClass(editor.isActive("heading", { level: 3 }))}
          title="H3"
        >
          H3
        </button>
        <span className="h-4 w-px bg-gray-300 dark:bg-gray-700 mx-1" />
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleBold().run()}
          className={btnClass(editor.isActive("bold"))}
          title={isAr ? "عريض" : "Bold"}
        >
          B
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleItalic().run()}
          className={btnClass(editor.isActive("italic"))}
          title={isAr ? "مائل" : "Italic"}
        >
          <em>I</em>
        </button>
        <span className="h-4 w-px bg-gray-300 dark:bg-gray-700 mx-1" />
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleBulletList().run()}
          className={btnClass(editor.isActive("bulletList"))}
          title={isAr ? "قائمة نقطية" : "Bullet list"}
        >
          • {isAr ? "قائمة" : "List"}
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
          className={btnClass(editor.isActive("orderedList"))}
          title={isAr ? "قائمة مرقمة" : "Numbered list"}
        >
          1. {isAr ? "مرقمة" : "Numbered"}
        </button>
        <span className="h-4 w-px bg-gray-300 dark:bg-gray-700 mx-1" />
        <button
          type="button"
          onClick={handleSetLink}
          className={btnClass(editor.isActive("link"))}
          title={isAr ? "إضافة رابط" : "Link"}
        >
          🔗
        </button>
      </div>

      <div className="relative">
        {editor.isEmpty && placeholder && (
          <span className="pointer-events-none absolute top-3 start-4 text-sm text-gray-400">
            {placeholder}
          </span>
        )}
        <EditorContent editor={editor} />
      </div>
    </div>
  );
};
