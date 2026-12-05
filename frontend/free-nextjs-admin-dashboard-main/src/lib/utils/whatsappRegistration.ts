import arMessages from "../../../messages/ar.json";
import enMessages from "../../../messages/en.json";
import trMessages from "../../../messages/tr.json";

export type RegistrationLocale = "ar" | "en" | "tr";
export type RegistrationType = "visitor" | "exhibitor";

export const MAX_NOTES_LENGTH = 300;
export const MAX_WHATSAPP_URL_LENGTH = 2000;

export type RegistrationMessages = typeof arMessages.registration;

const LOCALE_MESSAGES: Record<RegistrationLocale, RegistrationMessages> = {
  ar: arMessages.registration,
  en: enMessages.registration,
  tr: trMessages.registration,
};

export function resolveRegistrationLocale(locale?: string): RegistrationLocale {
  const normalized = (locale || "ar").toLowerCase();
  if (normalized === "en" || normalized === "tr") return normalized;
  return "ar";
}

export function getRegistrationMessages(
  locale?: string,
  eventType?: number
): RegistrationMessages {
  const base = LOCALE_MESSAGES[resolveRegistrationLocale(locale)];
  if (eventType !== 2) {
    return base;
  }

  return {
    ...base,
    cta: base.ctaConference || base.cta,
    modalTitle: base.modalTitleConference || base.modalTitle,
    consentPrefix: base.consentPrefixConference || base.consentPrefix,
    messageTemplate: {
      ...base.messageTemplate,
      header: base.messageTemplate.headerConference || base.messageTemplate.header,
      exhibitionLabel: base.messageTemplate.conferenceLabel || base.messageTemplate.exhibitionLabel,
    },
  };
}

export type ServicesSectionMessages = typeof arMessages.servicesSection;

const SERVICES_MESSAGES: Record<RegistrationLocale, ServicesSectionMessages> = {
  ar: arMessages.servicesSection,
  en: enMessages.servicesSection,
  tr: trMessages.servicesSection,
};

export function getServicesSectionMessages(locale?: string): ServicesSectionMessages {
  return SERVICES_MESSAGES[resolveRegistrationLocale(locale)];
}

export function buildServiceInquiryWhatsAppUrl(
  targetWhatsAppDigits: string | null | undefined,
  serviceTitle: string,
  locale?: string
): string | null {
  const digits = (targetWhatsAppDigits || "").replace(/\D/g, "");
  if (!digits) return null;

  const sMsg = getServicesSectionMessages(locale);
  const cleanTitle = sanitizeMessageField(serviceTitle);
  const message = `${sMsg.whatsappPromptPrefix} ${cleanTitle}`;
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export interface WhatsAppRegistrationFormValues {
  type: RegistrationType;
  fullName: string;
  phone: string;
  email?: string;
  company?: string;
  country?: string;
  notes?: string;
  consent: boolean;
}

export interface WhatsAppRegistrationExhibitionInfo {
  exhibitionName: string;
  dateRange?: string;
}

/**
 * Strips ASCII control characters to keep generated WhatsApp messages clean and safe.
 */
export function sanitizeMessageField(value?: string, allowMultiline: boolean = false): string {
  if (!value) return "";
  // Remove C0 control chars except \n when multiline is explicitly permitted
  const stripped = allowMultiline
    ? value.replace(/[\u0000-\u0009\u000B-\u001F\u007F]/g, "")
    : value.replace(/[\u0000-\u001F\u007F]/g, " ");
  return stripped.trim();
}

export function normalizeInternationalPhone(raw?: string): string {
  if (!raw) return "";
  let cleaned = raw.trim().replace(/[\s\-().]/g, "");
  if (cleaned.startsWith("00")) {
    cleaned = "+" + cleaned.slice(2);
  }
  return cleaned;
}

export function isValidInternationalVisitorPhone(raw?: string): boolean {
  const normalized = normalizeInternationalPhone(raw);
  return /^\+[1-9]\d{6,14}$/.test(normalized) && normalized.length <= 20;
}

export function isValidOptionalEmail(raw?: string): boolean {
  if (!raw || !raw.trim()) return true;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(raw.trim());
}

export function validateRegistrationForm(
  values: WhatsAppRegistrationFormValues,
  locale?: string
): Partial<Record<keyof WhatsAppRegistrationFormValues, string>> {
  const t = getRegistrationMessages(locale);
  const errors: Partial<Record<keyof WhatsAppRegistrationFormValues, string>> = {};

  if (!sanitizeMessageField(values.fullName)) {
    errors.fullName = t.errors.fullNameRequired;
  }

  if (!values.phone || !values.phone.trim()) {
    errors.phone = t.errors.phoneRequired;
  } else if (!isValidInternationalVisitorPhone(values.phone)) {
    errors.phone = t.errors.phoneInvalid;
  }

  if (!isValidOptionalEmail(values.email)) {
    errors.email = t.errors.emailInvalid;
  }

  if (values.type === "exhibitor" && !sanitizeMessageField(values.company)) {
    errors.company = t.errors.companyRequired;
  }

  if (values.notes && values.notes.trim().length > MAX_NOTES_LENGTH) {
    errors.notes = t.errors.notesMax.replace("{max}", String(MAX_NOTES_LENGTH));
  }

  if (!values.consent) {
    errors.consent = t.errors.consentRequired;
  }

  return errors;
}

export interface WhatsAppUrlResult {
  url: string;
  message: string;
  wasNotesTrimmed: boolean;
}

/**
 * Formats the i18n WhatsApp message and constructs the wa.me URL, keeping total URL length
 * within MAX_WHATSAPP_URL_LENGTH by trimming notes first if needed.
 */
export function buildWhatsAppRegistrationUrl(
  targetWhatsAppDigits: string,
  exhibition: WhatsAppRegistrationExhibitionInfo,
  values: Omit<WhatsAppRegistrationFormValues, "consent">,
  locale?: string,
  eventType?: number
): WhatsAppUrlResult {
  const digits = targetWhatsAppDigits.replace(/\D/g, "");
  const t = getRegistrationMessages(locale, eventType);
  const tpl = t.messageTemplate;

  const expoName = sanitizeMessageField(exhibition.exhibitionName);
  const dateRange = sanitizeMessageField(exhibition.dateRange);
  const typeLabel = values.type === "exhibitor" ? t.types.exhibitor : t.types.visitor;
  const fullName = sanitizeMessageField(values.fullName);
  const phone = normalizeInternationalPhone(values.phone) || sanitizeMessageField(values.phone);
  const email = sanitizeMessageField(values.email);
  const company = sanitizeMessageField(values.company);
  const country = sanitizeMessageField(values.country);
  let notes = sanitizeMessageField(values.notes, true);

  const buildLines = (currentNotes: string): string => {
    const lines: string[] = [
      tpl.header,
      `${tpl.exhibitionLabel}: ${expoName}`,
    ];
    if (dateRange) {
      lines.push(`${tpl.datesLabel}: ${dateRange}`);
    }
    lines.push(`${tpl.typeLabel}: ${typeLabel}`);
    lines.push(`${tpl.fullNameLabel}: ${fullName}`);
    lines.push(`${tpl.phoneLabel}: ${phone}`);
    if (email) {
      lines.push(`${tpl.emailLabel}: ${email}`);
    }
    if (company) {
      lines.push(`${tpl.companyLabel}: ${company}`);
    }
    if (country) {
      lines.push(`${tpl.countryLabel}: ${country}`);
    }
    if (currentNotes) {
      lines.push(`${tpl.notesLabel}: ${currentNotes}`);
    }
    return lines.join("\n");
  };

  const baseUrlPrefix = `https://wa.me/${digits}?text=`;
  let message = buildLines(notes);
  let url = `${baseUrlPrefix}${encodeURIComponent(message)}`;
  let wasNotesTrimmed = false;

  if (url.length > MAX_WHATSAPP_URL_LENGTH && notes.length > 0) {
    // Binary search for longest prefix of notes that keeps encoded URL <= MAX_WHATSAPP_URL_LENGTH
    let low = 0;
    let high = notes.length;
    let best = 0;

    while (low <= high) {
      const mid = Math.floor((low + high) / 2);
      const candidateNotes = mid > 3 ? `${notes.slice(0, mid - 3)}...` : notes.slice(0, mid);
      const candidateUrl = `${baseUrlPrefix}${encodeURIComponent(buildLines(candidateNotes))}`;
      if (candidateUrl.length <= MAX_WHATSAPP_URL_LENGTH) {
        best = mid;
        low = mid + 1;
      } else {
        high = mid - 1;
      }
    }

    notes = best > 3 ? `${notes.slice(0, best - 3)}...` : notes.slice(0, best);
    message = buildLines(notes);
    url = `${baseUrlPrefix}${encodeURIComponent(message)}`;
    wasNotesTrimmed = true;
  }

  return { url, message, wasNotesTrimmed };
}
