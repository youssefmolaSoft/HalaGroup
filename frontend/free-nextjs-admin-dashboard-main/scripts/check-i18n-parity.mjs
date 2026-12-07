import fs from "node:fs";
import path from "node:path";

const messagesDir = path.resolve(process.cwd(), "messages");
const primaryFile = path.join(messagesDir, "ar.json");
const secondaryLocales = ["en", "tr"];

function flattenKeys(obj, prefix = "") {
  const keys = [];
  for (const [key, value] of Object.entries(obj)) {
    const fullKey = prefix ? `${prefix}.${key}` : key;
    if (value && typeof value === "object" && !Array.isArray(value)) {
      keys.push(...flattenKeys(value, fullKey));
    } else {
      keys.push(fullKey);
    }
  }
  return keys;
}

const arData = JSON.parse(fs.readFileSync(primaryFile, "utf8"));
const arKeys = flattenKeys(arData);

let hasFailures = false;

for (const locale of secondaryLocales) {
  const filePath = path.join(messagesDir, `${locale}.json`);
  const data = JSON.parse(fs.readFileSync(filePath, "utf8"));
  const localeKeySet = new Set(flattenKeys(data));
  const missing = arKeys.filter((k) => !localeKeySet.has(k));

  if (missing.length > 0) {
    hasFailures = true;
    console.error(`[i18n parity] ${locale}.json is missing ${missing.length} key(s) present in ar.json:`);
    for (const k of missing) {
      console.error(`  - ${k}`);
    }
  } else {
    console.log(`[i18n parity] ${locale}.json: OK (${arKeys.length} keys matched)`);
  }
}

if (hasFailures) {
  process.exit(1);
}
