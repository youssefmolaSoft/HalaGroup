export interface ServiceCtaInput {
  mode?: string | null;
  href?: string | null;
  serviceTitle: string;
  whatsappTemplate: string;
}

export interface ResolvedServiceCtaLink {
  href: string;
  isExternal: boolean;
  isWhatsApp: boolean;
}

export function buildServiceCtaHref(input: ServiceCtaInput): ResolvedServiceCtaLink | null {
  const rawHref = input.href?.trim();
  if (!rawHref) return null;

  const mode = (input.mode || "").toLowerCase();

  if (mode === "whatsapp") {
    if (!rawHref.startsWith("https://wa.me/")) return null;
    const message = input.whatsappTemplate.replace("{serviceTitle}", input.serviceTitle.trim());
    const separator = rawHref.includes("?") ? "&" : "?";
    return {
      href: `${rawHref}${separator}text=${encodeURIComponent(message)}`,
      isExternal: true,
      isWhatsApp: true,
    };
  }

  if (mode === "custom") {
    try {
      const parsed = new URL(rawHref);
      if (parsed.protocol !== "https:") return null;
      return {
        href: parsed.toString(),
        isExternal: true,
        isWhatsApp: false,
      };
    } catch {
      return null;
    }
  }

  if (mode === "contact") {
    return {
      href: rawHref.startsWith("/") ? rawHref : "/#newsletter",
      isExternal: false,
      isWhatsApp: false,
    };
  }

  return null;
}
