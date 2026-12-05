"use client";

import React, { useState } from "react";
import { Link } from "@/i18n/routing";
import { apiForgotPassword } from "@/lib/api/auth";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setErrorMessage(null);

    try {
      await apiForgotPassword(email);
      setIsSubmitted(true);
    } catch (err: unknown) {
      setErrorMessage(err instanceof Error ? err.message : "حدث خطأ أثناء إرسال الطلب");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col flex-1 lg:w-1/2 w-full justify-center px-6 sm:px-12 py-10">
      <div className="flex flex-col justify-center flex-1 w-full max-w-md mx-auto">
        <div className="mb-6 sm:mb-8 text-center sm:text-start">
          <Link
            href="/signin"
            className="inline-flex items-center text-xs text-gray-500 hover:text-brand-600 mb-4 transition-colors gap-1.5"
          >
            <span>←</span> العودة لتسجيل الدخول
          </Link>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white sm:text-3xl">
            استعادة كلمة المرور
          </h1>
          <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
            أدخل بريدك الإلكتروني المسجل وسنرسل لك رابطاً مشفراً لإعادة تعيين كلمة المرور
          </p>
        </div>

        {errorMessage && (
          <div className="mb-5 p-4 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/50 text-red-700 dark:text-red-400 text-sm">
            {errorMessage}
          </div>
        )}

        {isSubmitted ? (
          <div className="p-6 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/50 text-emerald-800 dark:text-emerald-300 space-y-3">
            <div className="flex items-center gap-2 font-semibold">
              <svg className="w-5 h-5 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
              تم استلام طلبك بنجاح
            </div>
            <p className="text-sm text-emerald-700 dark:text-emerald-400 leading-relaxed">
              إذا كان البريد الإلكتروني (<strong>{email}</strong>) مسجلاً لدينا، فستصلك رسالة تحتوي على تعليمات إعادة تعيين كلمة المرور خلال دقائق قليلة.
            </p>
            <div className="pt-2">
              <Link
                href="/signin"
                className="inline-block text-sm font-medium text-emerald-700 dark:text-emerald-300 underline"
              >
                العودة لصفحة الدخول
              </Link>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5 text-start">
                البريد الإلكتروني <span className="text-brand-500">*</span>
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@halagroup.com"
                className="w-full px-4 py-3 rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition-all text-sm"
                dir="ltr"
              />
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-3.5 px-4 rounded-xl bg-brand-600 hover:bg-brand-700 active:bg-brand-800 text-white font-medium text-sm transition-all shadow-sm flex items-center justify-center gap-2 disabled:opacity-60"
            >
              {isLoading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span>جاري الإرسال...</span>
                </>
              ) : (
                <span>إرسال رابط الاستعادة</span>
              )}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
