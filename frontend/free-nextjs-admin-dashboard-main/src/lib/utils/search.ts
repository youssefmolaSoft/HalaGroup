const MAX_QUERY_LENGTH = 100;
const MAX_TOKENS = 6;
const FORMAT_CHARACTER = /\p{Cf}/u;
const COMBINING_MARK = /\p{M}/u;
const LETTER = /\p{L}/u;
const SEARCHABLE_CHARACTER = /[\p{L}\p{Nd}%_[\]\\]/u;
const LATIN_RANGE = /^[\u0041-\u007a\u00c0-\u024f\u0250-\u02af\u1d00-\u1dbf\u1e00-\u1eff\u2c60-\u2c7f\ua720-\ua7ff\uab30-\uab6f\u{10780}-\u{107bf}\u{1df00}-\u{1dfff}]$/u;

const FOLDS: Record<string, string> = {
  أ: "ا", إ: "ا", آ: "ا", ٱ: "ا",
  ى: "ي", ئ: "ي", ی: "ي", ة: "ه", ؤ: "و", ک: "ك",
  İ: "i", I: "i", ı: "i",
};

export function normalizeSearchText(value: string): string {
  const folded: string[] = [];
  for (const char of value.normalize("NFKC")) {
    const code = char.codePointAt(0)!;
    if (
      FORMAT_CHARACTER.test(char) || char === "ء" || code === 0x0640 ||
      (code >= 0x064b && code <= 0x065f) || code === 0x0670 ||
      (code >= 0x06d6 && code <= 0x06ed)
    ) continue;

    if (code >= 0x0660 && code <= 0x0669) folded.push(String(code - 0x0660));
    else if (code >= 0x06f0 && code <= 0x06f9) folded.push(String(code - 0x06f0));
    else folded.push(FOLDS[char] ?? char);
  }

  const normalized: string[] = [];
  let previousLatin = false;
  let separatorPending = false;
  for (const char of folded.join("").normalize("NFD")) {
    if (COMBINING_MARK.test(char)) {
      if (!previousLatin && !separatorPending) normalized.push(char);
      continue;
    }

    previousLatin = LETTER.test(char) && LATIN_RANGE.test(char);
    if (!SEARCHABLE_CHARACTER.test(char)) {
      separatorPending = normalized.length > 0;
      continue;
    }

    if (separatorPending) normalized.push(" ");
    separatorPending = false;
    normalized.push(char.toLowerCase());
  }

  return normalized.join("").normalize("NFC");
}

export function searchTokens(query: string): string[] {
  const endsWithHighSurrogate = /[\ud800-\udbff]/u.test(query[MAX_QUERY_LENGTH - 1] ?? "");
  const length = query.length > MAX_QUERY_LENGTH && endsWithHighSurrogate ? MAX_QUERY_LENGTH - 1 : MAX_QUERY_LENGTH;
  return normalizeSearchText(query.slice(0, length)).split(" ", MAX_TOKENS).filter(Boolean);
}

export function matchesSearch(tokens: readonly string[], ...fields: (string | null | undefined)[]): boolean {
  if (!tokens.length) return false;
  const text = normalizeSearchText(fields.join(" "));
  return tokens.every((token) => text.includes(token));
}

export function serverSearchQuery(query: string): string {
  return query.trim().length >= 2 ? query : "";
}
