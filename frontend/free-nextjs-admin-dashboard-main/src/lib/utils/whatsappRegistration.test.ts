import test from "node:test";
import assert from "node:assert/strict";
import {
  buildServiceInquiryWhatsAppUrl,
  buildWhatsAppRegistrationUrl,
  isValidInternationalVisitorPhone,
  MAX_WHATSAPP_URL_LENGTH,
  normalizeInternationalPhone,
  sanitizeMessageField,
  validateRegistrationForm,
} from "./whatsappRegistration";

test("normalizeInternationalPhone and isValidInternationalVisitorPhone handle international formats", () => {
  assert.equal(normalizeInternationalPhone("0090 (555) 123-45 67"), "+905551234567");
  assert.equal(isValidInternationalVisitorPhone("+90 555 123 45 67"), true);
  assert.equal(isValidInternationalVisitorPhone("00966 50 123 4567"), true);
  assert.equal(isValidInternationalVisitorPhone("05551234567"), false);
  assert.equal(isValidInternationalVisitorPhone("12345"), false);
});

test("validateRegistrationForm enforces exhibitor company requirement", () => {
  const visitorMissingCompany = validateRegistrationForm(
    {
      type: "visitor",
      fullName: "Omar Ali",
      phone: "+905551234567",
      company: "",
      consent: true,
    },
    "en"
  );
  assert.equal(Object.keys(visitorMissingCompany).length, 0);

  const exhibitorMissingCompany = validateRegistrationForm(
    {
      type: "exhibitor",
      fullName: "Omar Ali",
      phone: "+905551234567",
      company: "",
      consent: true,
    },
    "en"
  );
  assert.ok(exhibitorMissingCompany.company);

  const missingConsent = validateRegistrationForm(
    {
      type: "visitor",
      fullName: "Omar Ali",
      phone: "+905551234567",
      consent: false,
    },
    "ar"
  );
  assert.ok(missingConsent.consent);
});

test("buildWhatsAppRegistrationUrl builds localized message, omits empty fields, and strips control chars", () => {
  const result = buildWhatsAppRegistrationUrl(
    "+90 555 000 11 22",
    { exhibitionName: "Istanbul Expo\u0007", dateRange: "10 – 14 May 2027" },
    {
      type: "visitor",
      fullName: "Jane\u0000 Doe",
      phone: "0090 555 999 88 77",
      email: "",
      company: "",
      country: "Turkey",
      notes: "",
    },
    "en"
  );

  assert.equal(result.url.startsWith("https://wa.me/905550001122?text="), true);
  assert.equal(result.message.includes("Istanbul Expo"), true);
  assert.equal(result.message.includes("\u0007"), false);
  assert.equal(result.message.includes("\u0000"), false);
  assert.equal(result.message.includes("Jane  Doe") || result.message.includes("Jane Doe"), true);
  assert.equal(result.message.includes("Phone: +905559998877"), true);
  assert.equal(result.message.includes("Email:"), false);
  assert.equal(result.message.includes("Company:"), false);
  assert.equal(result.message.includes("Country: Turkey"), true);
  assert.equal(result.message.includes("Notes:"), false);
  assert.equal(result.wasNotesTrimmed, false);
});

test("buildWhatsAppRegistrationUrl supports ar and tr locales cleanly", () => {
  const ar = buildWhatsAppRegistrationUrl(
    "905551234567",
    { exhibitionName: "معرض إسطنبول" },
    { type: "exhibitor", fullName: "خالد", phone: "+966501234567", company: "شركة النور" },
    "ar"
  );
  assert.equal(ar.message.includes("نوع التسجيل: عارض"), true);
  assert.equal(ar.message.includes("الشركة: شركة النور"), true);

  const tr = buildWhatsAppRegistrationUrl(
    "905551234567",
    { exhibitionName: "İstanbul Fuarı" },
    { type: "visitor", fullName: "Mehmet", phone: "+905551234567" },
    "tr"
  );
  assert.equal(tr.message.includes("Kayıt Türü: Ziyaretçi"), true);
});

test("buildWhatsAppRegistrationUrl caps URL around MAX_WHATSAPP_URL_LENGTH by trimming notes first", () => {
  const longNotes = "معرض ".repeat(250);
  const res = buildWhatsAppRegistrationUrl(
    "905551234567",
    { exhibitionName: "Hala Expo 2027", dateRange: "2027-05-10" },
    {
      type: "exhibitor",
      fullName: "Ahmad Hassan",
      phone: "+905551234567",
      company: "Atlas Trade",
      notes: longNotes,
    },
    "ar"
  );

  assert.equal(res.wasNotesTrimmed, true);
  assert.equal(res.url.length <= MAX_WHATSAPP_URL_LENGTH, true);
  assert.equal(res.message.includes("Atlas Trade"), true);
});

test("sanitizeMessageField strips control characters while preserving multiline notes", () => {
  assert.equal(sanitizeMessageField("Line1\nLine2\u0008", false), "Line1 Line2");
  assert.equal(sanitizeMessageField("Line1\nLine2\u0008", true), "Line1\nLine2");
});

test("buildServiceInquiryWhatsAppUrl builds encoded WhatsApp link or returns null without number", () => {
  assert.equal(buildServiceInquiryWhatsAppUrl(null, "B2B Exhibitions", "en"), null);
  const url = buildServiceInquiryWhatsAppUrl("+90 555 123 45 67", "معارض الـ B2B", "ar");
  assert.ok(url && url.startsWith("https://wa.me/905551234567?text="));
  assert.equal(decodeURIComponent(url).includes("معارض الـ B2B"), true);
});

test("buildWhatsAppRegistrationUrl adapts header and label for Conferences across ar/en/tr", () => {
  const baseValues = {
    type: "visitor" as const,
    fullName: "Test User",
    phone: "+905551234567",
  };
  const info = { exhibitionName: "Global Summit 2027", dateRange: "2027-06-01" };

  const arConf = buildWhatsAppRegistrationUrl("+905550001122", info, baseValues, "ar", 2);
  assert.equal(arConf.message.includes("المؤتمر التالي"), true);
  assert.equal(arConf.message.includes("المؤتمر: Global Summit 2027"), true);

  const enConf = buildWhatsAppRegistrationUrl("+905550001122", info, baseValues, "en", 2);
  assert.equal(enConf.message.includes("following conference"), true);
  assert.equal(enConf.message.includes("Conference: Global Summit 2027"), true);

  const trConf = buildWhatsAppRegistrationUrl("+905550001122", info, baseValues, "tr", 2);
  assert.equal(trConf.message.includes("konferansa"), true);
  assert.equal(trConf.message.includes("Konferans: Global Summit 2027"), true);
});
