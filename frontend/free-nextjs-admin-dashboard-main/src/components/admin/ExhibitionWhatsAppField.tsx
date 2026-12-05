"use client";

import React from "react";

interface ExhibitionWhatsAppFieldProps {
  value: string;
  onChange: (next: string) => void;
  globalWhatsAppNumber: string | null;
  error?: string;
  isAr: boolean;
  customLabel?: string;
}

/**
 * Shared public WhatsApp override field for admin exhibition forms.
 * Clearly distinguishes the public registration number from internal admin contact fields
 * and shows the resolved effective number (override vs Site Settings fallback).
 */
export function ExhibitionWhatsAppField({
  value,
  onChange,
  globalWhatsAppNumber,
  error,
  isAr,
  customLabel,
}: ExhibitionWhatsAppFieldProps) {
  const trimmedOverride = value.trim();
  const formattedGlobal = globalWhatsAppNumber
    ? globalWhatsAppNumber.startsWith("+")
      ? globalWhatsAppNumber
      : `+${globalWhatsAppNumber}`
    : null;

  return (
    <div className="pt-4 border-t border-gray-100 dark:border-gray-800 space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label
          htmlFor="registrationWhatsAppNumber"
          className="text-xs font-medium text-gray-700 dark:text-gray-300"
        >
          {customLabel ||
            (isAr
              ? "رقم واتساب التسجيل للمعرض (مخصص — اختياري)"
              : "Exhibition Registration WhatsApp Override (Optional)")}
        </label>
        <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800 border border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800/60">
          {isAr ? "عام — يظهر للزوار على الموقع" : "PUBLIC — Visible to visitors"}
        </span>
      </div>

      <input
        id="registrationWhatsAppNumber"
        type="tel"
        dir="ltr"
        maxLength={20}
        placeholder="+905551234567"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={Boolean(error)}
        className={`w-full px-3.5 py-2 rounded-lg border dark:bg-gray-900 text-sm ${
          error
            ? "border-red-500 focus:border-red-500"
            : "border-gray-300 dark:border-gray-700"
        }`}
      />

      {error && <p className="text-xs text-red-600">{error}</p>}

      <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed">
        {trimmedOverride ? (
          <>
            {isAr
              ? "الرقم الفعلي للتسجيل لهذا المعرض (مخصص): "
              : "Effective registration number (exhibition override): "}
            <span dir="ltr" className="font-mono font-semibold text-gray-800 dark:text-gray-200">
              {trimmedOverride}
            </span>
          </>
        ) : formattedGlobal ? (
          <>
            {isAr
              ? "الرقم الفعلي للتسجيل (الافتراضي من إعدادات الموقع): "
              : "Effective registration number (global Site Settings fallback): "}
            <span dir="ltr" className="font-mono font-semibold text-emerald-700 dark:text-emerald-400">
              {formattedGlobal}
            </span>
          </>
        ) : (
          <span className="text-amber-700 dark:text-amber-400">
            {isAr
              ? "لا يوجد رقم مخصص ولا رقم عام في إعدادات الموقع — ستختفي أزرار التسجيل حتى يتم تحديد رقم."
              : "No exhibition override or global WhatsApp number configured — registration buttons will stay hidden."}
          </span>
        )}
      </p>
    </div>
  );
}
