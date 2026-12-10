import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { matchesSearch, normalizeSearchText, searchTokens } from "./search";

const vectors: {
  normalization: { values: string[]; expected: string }[];
  matching: { query: string; text: string; expected: boolean }[];
} = JSON.parse(readFileSync(new URL("../../../../../shared/search-vectors.json", import.meta.url), "utf8"));

for (const { values, expected } of vectors.normalization) {
  test("normalizes " + values.join(" / "), () => {
    for (const value of values) assert.equal(normalizeSearchText(value), expected);
  });
}

for (const { query, text, expected } of vectors.matching) {
  test("match " + JSON.stringify(query) + " in " + JSON.stringify(text), () => {
    assert.equal(matchesSearch(searchTokens(query), text), expected);
  });
}
