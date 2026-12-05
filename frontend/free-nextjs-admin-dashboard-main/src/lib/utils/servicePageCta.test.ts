import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { buildServiceCtaHref } from "./servicePageCta";

describe("buildServiceCtaHref", () => {
  it("builds WhatsApp URL with encoded i18n message", () => {
    const res = buildServiceCtaHref({
      mode: "WhatsApp",
      href: "https://wa.me/905559876543",
      serviceTitle: "معارض الـ B2B",
      whatsappTemplate: "مرحباً، أود الاستفسار عن خدمة: {serviceTitle}",
    });

    assert.ok(res);
    assert.equal(res.isExternal, true);
    assert.equal(res.isWhatsApp, true);
    assert.ok(res.href.startsWith("https://wa.me/905559876543?text="));
    assert.ok(res.href.includes(encodeURIComponent("معارض الـ B2B")));
  });

  it("rejects non-https custom URLs", () => {
    const httpRes = buildServiceCtaHref({
      mode: "Custom",
      href: "http://example.com",
      serviceTitle: "B2B",
      whatsappTemplate: "{serviceTitle}",
    });
    assert.equal(httpRes, null);

    const httpsRes = buildServiceCtaHref({
      mode: "Custom",
      href: "https://example.com/contact",
      serviceTitle: "B2B",
      whatsappTemplate: "{serviceTitle}",
    });
    assert.deepEqual(httpsRes, {
      href: "https://example.com/contact",
      isExternal: true,
      isWhatsApp: false,
    });
  });

  it("resolves Contact mode to internal link and returns null when href is missing", () => {
    const contactRes = buildServiceCtaHref({
      mode: "Contact",
      href: "/#newsletter",
      serviceTitle: "B2B",
      whatsappTemplate: "{serviceTitle}",
    });
    assert.deepEqual(contactRes, {
      href: "/#newsletter",
      isExternal: false,
      isWhatsApp: false,
    });

    const missingRes = buildServiceCtaHref({
      mode: "WhatsApp",
      href: null,
      serviceTitle: "B2B",
      whatsappTemplate: "{serviceTitle}",
    });
    assert.equal(missingRes, null);
  });
});
