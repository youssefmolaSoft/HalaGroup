import { AdminExhibitionTranslation } from "@/types/adminExhibitions";

export type TabLang = "ar" | "en" | "tr";

export interface ExhibitionValidationInput {
  startDate: string;
  endDate: string;
  timeZoneId: string;
  editionNumber?: number;
  venueId: string;
  officialWebsiteUrl?: string;
  brochureUrl?: string;
  coverImageUrl?: string;
  contactPersonName?: string;
  contactPhone?: string;
  registrationWhatsAppNumber?: string;
  translations: Record<TabLang, AdminExhibitionTranslation>;
}

function isValidInternationalPhoneInput(value?: string): boolean {
  if (!value || !value.trim()) return true;
  let cleaned = value.trim().replace(/[\s\-().]/g, "");
  if (cleaned.startsWith("00")) cleaned = "+" + cleaned.slice(2);
  return /^\+[1-9]\d{6,14}$/.test(cleaned) && cleaned.length <= 20;
}

export interface ValidationResult {
  isValid: boolean;
  errors: Record<string, string>;
  tabErrors: Record<TabLang, boolean>;
}

const SLUG_REGEX = /^[a-z0-9\-_\u0600-\u06FF]+$/;

export function isValidUrlOrUploadPath(value?: string): boolean {
  if (!value || !value.trim()) return true;
  const trimmed = value.trim();
  if (trimmed.startsWith("/")) return true;
  try {
    const url = new URL(trimmed);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

export function generateSlug(text: string): string {
  if (!text) return "";

  // 1. Turkish character transliteration
  const turkishMap: Record<string, string> = {
    ç: "c", Ç: "c",
    ğ: "g", Ğ: "g",
    ı: "i", I: "i", İ: "i",
    ö: "o", Ö: "o",
    ş: "s", Ş: "s",
    ü: "u", Ü: "u",
  };

  let slug = text.replace(/[çÇğĞıIİöÖşŞüÜ]/g, (ch) => turkishMap[ch] || ch);

  // 2. Arabic normalization & diacritics removal
  slug = slug
    // Strip Arabic Tashkeel / Harakat
    .replace(/[\u064B-\u065F\u0670]/g, "")
    // Normalize Alef forms (أ, إ, آ, ٱ -> ا)
    .replace(/[أإآٱ]/g, "ا")
    // Normalize Taa Marbuta (ة -> ه)
    .replace(/ة/g, "ه")
    // Normalize Alef Maqsura (ى -> ي)
    .replace(/ى/g, "ي");

  // 3. Lowercase & clean URL-safe formatting
  return slug
    .trim()
    .toLowerCase()
    // Replace whitespace, underscores, slashes, and dots with hyphens
    .replace(/[\s_\\/.]+/g, "-")
    // Keep only lowercase letters, digits, hyphens, and Arabic letters (\u0600-\u06FF)
    .replace(/[^a-z0-9\-\u0600-\u06FF]/g, "")
    // Collapse consecutive hyphens
    .replace(/-+/g, "-")
    // Trim leading/trailing hyphens
    .replace(/^-+|-+$/g, "");
}

export function validateExhibitionForm(
  data: ExhibitionValidationInput,
  isAr: boolean
): ValidationResult {
  const errors: Record<string, string> = {};
  const tabErrors: Record<TabLang, boolean> = { ar: false, en: false, tr: false };

  // 1. Dates
  if (!data.startDate) {
    errors.startDate = isAr ? "تاريخ البداية مطلوب." : "Start date is required.";
  }

  if (!data.endDate) {
    errors.endDate = isAr ? "تاريخ النهاية مطلوب." : "End date is required.";
  } else if (data.startDate && data.endDate < data.startDate) {
    errors.endDate = isAr
      ? "تاريخ النهاية يجب أن يكون مساوياً أو بعد تاريخ البداية."
      : "End date must be on or after start date.";
  }

  // 2. Time Zone & Venue
  if (!data.timeZoneId) {
    errors.timeZoneId = isAr ? "المنطقة الزمنية مطلوبة." : "Time zone is required.";
  }

  if (!data.venueId) {
    errors.venueId = isAr ? "يرجى اختيار مكان المعرض." : "Please select a venue.";
  }

  // 3. Edition Number
  if (data.editionNumber !== undefined && data.editionNumber < 0) {
    errors.editionNumber = isAr
      ? "رقم النسخة لا يمكن أن يكون سالباً."
      : "Edition number cannot be negative.";
  }

  // 4. Internal Contact
  if (data.contactPersonName && data.contactPersonName.trim().length > 150) {
    errors.contactPersonName = isAr
      ? "اسم مسؤول التواصل يجب ألا يتجاوز 150 حرفاً."
      : "Contact person name must not exceed 150 characters.";
  }

  if (!isValidInternationalPhoneInput(data.contactPhone)) {
    errors.contactPhone = isAr
      ? "رقم الهاتف الدولي غير صالح (مثال: +905551234567)."
      : "Invalid international phone number (e.g. +905551234567).";
  }

  if (!isValidInternationalPhoneInput(data.registrationWhatsAppNumber)) {
    errors.registrationWhatsAppNumber = isAr
      ? "رقم واتساب التسجيل غير صالح (مثال: +905551234567)."
      : "Invalid WhatsApp registration number (e.g. +905551234567).";
  }

  // 5. URLs
  if (!isValidUrlOrUploadPath(data.officialWebsiteUrl)) {
    errors.officialWebsiteUrl = isAr
      ? "رابط الموقع الرسمي غير صحيح (يجب أن يبدأ بـ http:// أو https://)."
      : "Invalid website URL.";
  }

  if (!isValidUrlOrUploadPath(data.coverImageUrl)) {
    errors.coverImageUrl = isAr ? "رابط صورة الغلاف غير صحيح." : "Invalid cover image URL.";
  }

  if (!isValidUrlOrUploadPath(data.brochureUrl)) {
    errors.brochureUrl = isAr ? "رابط البروشور غير صحيح." : "Invalid brochure URL.";
  }

  // 6. Translations
  (["ar", "en", "tr"] as TabLang[]).forEach((lang) => {
    const t = data.translations[lang];
    const hasAnyContent =
      t.name.trim() !== "" ||
      t.slug.trim() !== "" ||
      (t.shortDescription?.trim() || "") !== "" ||
      (t.description?.trim() || "") !== "";

    if (lang === "ar" || hasAnyContent) {
      if (!t.name.trim()) {
        errors[`translations.${lang}.name`] =
          lang === "ar"
            ? isAr
              ? "اسم المعرض بالعربية مطلوب."
              : "Arabic exhibition name is required."
            : isAr
            ? `اسم المعرض (${lang.toUpperCase()}) مطلوب عند ملء هذه اللغة.`
            : `Name (${lang.toUpperCase()}) is required when filling this locale.`;
        tabErrors[lang] = true;
      } else if (t.name.trim().length > 250) {
        errors[`translations.${lang}.name`] = isAr
          ? "الاسم يجب ألا يتجاوز 250 حرفاً."
          : "Name must not exceed 250 characters.";
        tabErrors[lang] = true;
      }

      if (!t.slug.trim()) {
        errors[`translations.${lang}.slug`] =
          lang === "ar"
            ? isAr
              ? "الرابط الدائم (Slug) بالعربية مطلوب."
              : "Arabic slug is required."
            : isAr
            ? `الرابط الدائم Slug (${lang.toUpperCase()}) مطلوب.`
            : `Slug (${lang.toUpperCase()}) is required.`;
        tabErrors[lang] = true;
      } else if (t.slug.trim().length > 250) {
        errors[`translations.${lang}.slug`] = isAr
          ? "الرابط الدائم يجب ألا يتجاوز 250 حرفاً."
          : "Slug must not exceed 250 characters.";
        tabErrors[lang] = true;
      } else if (!SLUG_REGEX.test(t.slug.trim())) {
        errors[`translations.${lang}.slug`] = isAr
          ? "الـ Slug يقبل حروفاً صغيرة أو عربية وأرقام وشرطة (-) فقط بدون مسافات."
          : "Slug can only contain lowercase letters, Arabic characters, numbers, hyphens (-), or underscores (_).";
        tabErrors[lang] = true;
      }

      if (t.shortDescription && t.shortDescription.length > 160) {
        errors[`translations.${lang}.shortDescription`] = isAr
          ? "الوصف المختصر يجب ألا يتجاوز 160 حرفاً."
          : "Short description must not exceed 160 characters.";
        tabErrors[lang] = true;
      }

      if (t.seoTitle && t.seoTitle.length > 100) {
        errors[`translations.${lang}.seoTitle`] = isAr
          ? "عنوان SEO يجب ألا يتجاوز 100 حرف."
          : "SEO title must not exceed 100 characters.";
        tabErrors[lang] = true;
      }

      if (t.seoDescription && t.seoDescription.length > 200) {
        errors[`translations.${lang}.seoDescription`] = isAr
          ? "وصف SEO يجب ألا يتجاوز 200 حرف."
          : "SEO description must not exceed 200 characters.";
        tabErrors[lang] = true;
      }
    }
  });

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
    tabErrors,
  };
}

export function mapBackendFieldErrors(
  backendErrors?: Record<string, string[]>
): Record<string, string> {
  if (!backendErrors) return {};
  const mapped: Record<string, string> = {};
  Object.entries(backendErrors).forEach(([key, messages]) => {
    if (messages && messages.length > 0) {
      // Normalize PascalCase from .NET (e.g. StartDate -> startDate)
      const normalizedKey = key.charAt(0).toLowerCase() + key.slice(1);
      mapped[normalizedKey] = messages[0];
    }
  });
  return mapped;
}
