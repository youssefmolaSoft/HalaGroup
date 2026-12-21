#!/usr/bin/env node

/**
 * Home SEO & Locale Routing Verification Script (`npm run seo:check`)
 * Usage: SEO_CHECK_BASE_URL=http://localhost:3000 node scripts/seo-check.mjs
 */

const BASE_URL = (process.env.SEO_CHECK_BASE_URL || "http://localhost:3000").replace(/\/+$/, "");
const API_URL = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:5239").replace(/\/+$/, "");
const SITE_ORIGIN = (process.env.NEXT_PUBLIC_SITE_URL || "https://halagroup.com.tr").replace(/\/+$/, "");

const failures = [];
const warnings = [];
const passes = [];

const ONLINE_BOOKING_PATTERNS = [
  /book\s+online/i,
  /online\s+booking/i,
  /instant\s+booking/i,
  /book\s+now/i,
  /حجز\s*أونلاين/i,
  /حجز\s*فوري/i,
  /احجز\s*الآن/i,
  /hemen\s+rezervasyon/i,
  /online\s+rezervasyon/i,
];

function fail(route, msg) {
  failures.push(`[FAIL] ${route}: ${msg}`);
}

function warn(route, msg) {
  warnings.push(`[WARN] ${route}: ${msg}`);
}

function pass(route, msg) {
  passes.push(`[PASS] ${route}: ${msg}`);
}

function extractTags(headHtml, regex) {
  const matches = [];
  let m;
  while ((m = regex.exec(headHtml)) !== null) {
    matches.push(m);
  }
  return matches;
}

function getAttr(tagHtml, attrName) {
  const re = new RegExp(`\\b${attrName}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`, "i");
  const m = tagHtml.match(re);
  return m ? (m[1] ?? m[2] ?? "") : null;
}

function decodeHtml(str) {
  return str
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

function readImageDimensions(buf) {
  // PNG: bytes 16..24
  if (buf.length >= 24 && buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) {
    return {
      width: buf.readUInt32BE(16),
      height: buf.readUInt32BE(20),
    };
  }
  // JPEG: scan SOF0/SOF2
  if (buf.length >= 4 && buf[0] === 0xff && buf[1] === 0xd8) {
    let i = 2;
    while (i + 9 < buf.length) {
      if (buf[i] !== 0xff) break;
      const marker = buf[i + 1];
      const len = buf.readUInt16BE(i + 2);
      if (marker === 0xc0 || marker === 0xc2) {
        return {
          height: buf.readUInt16BE(i + 5),
          width: buf.readUInt16BE(i + 7),
        };
      }
      i += 2 + len;
    }
  }
  return null;
}

async function checkRedirect308(fromPath, expectedToPath) {
  const res = await fetch(`${BASE_URL}${fromPath}`, { redirect: "manual" });
  if (res.status !== 308) {
    fail(fromPath, `Expected HTTP 308 redirect to '${expectedToPath}', got ${res.status}`);
    return;
  }
  const loc = res.headers.get("location") || "";
  const normalizedLoc = loc.startsWith("http") ? new URL(loc).pathname : loc;
  if (normalizedLoc !== expectedToPath) {
    fail(fromPath, `Expected Location '${expectedToPath}', got '${loc}'`);
    return;
  }
  pass(fromPath, `308 -> ${normalizedLoc}`);
}

async function checkRoute({ path, locale, dir, expectedCanonical, expectedOgLocale }) {
  const res = await fetch(`${BASE_URL}${path}`, { redirect: "manual" });
  if (res.status !== 200) {
    fail(path, `Expected HTTP 200, got ${res.status}`);
    return;
  }

  const xRobots = (res.headers.get("x-robots-tag") || "").toLowerCase();
  if (xRobots.includes("noindex")) {
    fail(path, `X-Robots-Tag header contains noindex (${xRobots})`);
  }

  const html = await res.text();
  const htmlTagMatch = html.match(/<html\b[^>]*>/i);
  if (!htmlTagMatch) {
    fail(path, "Missing <html> tag");
    return;
  }
  const htmlLang = getAttr(htmlTagMatch[0], "lang");
  const htmlDir = getAttr(htmlTagMatch[0], "dir");
  if (htmlLang !== locale) fail(path, `Expected <html lang="${locale}">, got "${htmlLang}"`);
  if (htmlDir !== dir) fail(path, `Expected <html dir="${dir}">, got "${htmlDir}"`);

  const headMatch = html.match(/<head\b[^>]*>([\s\S]*?)<\/head>/i);
  if (!headMatch) {
    fail(path, "Missing <head> section");
    return;
  }
  const head = headMatch[1];

  if (/\[TODO/i.test(head)) {
    fail(path, "Found [TODO marker inside <head>");
  }

  // Title (hard max 60 chars + no online-booking claims)
  const titles = extractTags(head, /<title\b[^>]*>([\s\S]*?)<\/title>/gi);
  if (titles.length !== 1) {
    fail(path, `Expected exactly 1 <title>, found ${titles.length}`);
  } else {
    const titleText = decodeHtml(titles[0][1]).trim();
    if (!titleText) fail(path, "<title> is empty");
    if (/\bBooths\b/i.test(titleText)) fail(path, `<title> contains legacy brand "Booths": "${titleText}"`);
    if (titleText.length > 60) fail(path, `<title> length ${titleText.length} exceeds 60 chars`);
    for (const pat of ONLINE_BOOKING_PATTERNS) {
      if (pat.test(titleText)) fail(path, `<title> contains online-booking claim matching ${pat}`);
    }
  }

  // Meta description & robots
  const metaTags = extractTags(head, /<meta\b[^>]*>/gi).map((m) => m[0]);
  const descriptions = metaTags.filter((t) => (getAttr(t, "name") || "").toLowerCase() === "description");
  if (descriptions.length !== 1) {
    fail(path, `Expected exactly 1 <meta name="description">, found ${descriptions.length}`);
  } else {
    const desc = decodeHtml(getAttr(descriptions[0], "content") || "").trim();
    if (!desc) fail(path, "Meta description is empty");
    if (desc.length > 170) fail(path, `Meta description length ${desc.length} exceeds hard max 170`);
    for (const pat of ONLINE_BOOKING_PATTERNS) {
      if (pat.test(desc)) fail(path, `Meta description contains online-booking claim matching ${pat}`);
    }
  }

  const robotsMeta = metaTags.filter((t) => (getAttr(t, "name") || "").toLowerCase() === "robots");
  for (const r of robotsMeta) {
    if ((getAttr(r, "content") || "").toLowerCase().includes("noindex")) {
      fail(path, "Found noindex in <meta name=\"robots\">");
    }
  }

  // Canonical
  const linkTags = extractTags(head, /<link\b[^>]*>/gi).map((m) => m[0]);
  const canonicals = linkTags.filter((t) => (getAttr(t, "rel") || "").toLowerCase() === "canonical");
  if (canonicals.length !== 1) {
    fail(path, `Expected exactly 1 canonical link, found ${canonicals.length}`);
  } else {
    const href = getAttr(canonicals[0], "href");
    if (href !== expectedCanonical) {
      fail(path, `Expected canonical "${expectedCanonical}", got "${href}"`);
    }
  }

  // Reciprocal hreflang (Arabic root strictly with trailing slash, others without)
  const expectedAlternates = {
    ar: `${SITE_ORIGIN}/`,
    en: `${SITE_ORIGIN}/en`,
    tr: `${SITE_ORIGIN}/tr`,
    "x-default": `${SITE_ORIGIN}/`,
  };
  const alternates = linkTags.filter((t) => (getAttr(t, "rel") || "").toLowerCase() === "alternate" && getAttr(t, "hreflang"));
  for (const [hl, expectedHref] of Object.entries(expectedAlternates)) {
    const found = alternates.find((t) => (getAttr(t, "hreflang") || "").toLowerCase() === hl);
    if (!found) {
      fail(path, `Missing hreflang="${hl}" link`);
    } else if (getAttr(found, "href") !== expectedHref) {
      fail(path, `hreflang="${hl}" expected "${expectedHref}", got "${getAttr(found, "href")}"`);
    }
  }

  // OG & Twitter tags
  const getMetaProp = (prop) => {
    const tag = metaTags.find((t) => (getAttr(t, "property") || "").toLowerCase() === prop);
    return tag ? decodeHtml(getAttr(tag, "content") || "").trim() : null;
  };
  const getMetaName = (name) => {
    const tag = metaTags.find((t) => (getAttr(t, "name") || "").toLowerCase() === name);
    return tag ? decodeHtml(getAttr(tag, "content") || "").trim() : null;
  };

  for (const prop of ["og:title", "og:description", "og:url", "og:site_name", "og:type", "og:locale", "og:image"]) {
    if (!getMetaProp(prop)) fail(path, `Missing OpenGraph tag ${prop}`);
  }
  if (getMetaProp("og:url") !== expectedCanonical) {
    fail(path, `og:url expected "${expectedCanonical}", got "${getMetaProp("og:url")}"`);
  }
  if (getMetaProp("og:locale") !== expectedOgLocale) {
    fail(path, `og:locale expected "${expectedOgLocale}", got "${getMetaProp("og:locale")}"`);
  }
  for (const name of ["twitter:card", "twitter:title", "twitter:description", "twitter:image"]) {
    if (!getMetaName(name)) fail(path, `Missing Twitter tag ${name}`);
  }

  const ogImg = getMetaProp("og:image");
  const declaredW = Number(getMetaProp("og:image:width") || "0");
  const declaredH = Number(getMetaProp("og:image:height") || "0");
  if (!ogImg || !ogImg.startsWith("https://")) {
    fail(path, `og:image must be an absolute HTTPS URL, got "${ogImg}"`);
  } else {
    const fetchUrl = ogImg.startsWith(SITE_ORIGIN)
      ? `${BASE_URL}${ogImg.slice(SITE_ORIGIN.length)}`
      : ogImg;
    const imgRes = await fetch(fetchUrl);
    if (imgRes.status !== 200) {
      fail(path, `og:image "${fetchUrl}" returned HTTP ${imgRes.status}`);
    } else {
      const buf = Buffer.from(await imgRes.arrayBuffer());
      const realDims = readImageDimensions(buf);
      if (realDims && (realDims.width !== declaredW || realDims.height !== declaredH)) {
        fail(
          path,
          `og:image dimensions mismatch: declared ${declaredW}x${declaredH}, actual file is ${realDims.width}x${realDims.height}`
        );
      }
    }
  }

  // JSON-LD
  const jsonLdScripts = extractTags(
    html,
    /<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi
  );
  if (jsonLdScripts.length === 0) {
    fail(path, "Missing JSON-LD <script type=\"application/ld+json\">");
  } else {
    let foundOrg = false;
    let foundWebSite = false;
    for (const s of jsonLdScripts) {
      const raw = s[1].trim();
      if (/\[TODO/i.test(raw)) fail(path, "Found [TODO inside JSON-LD");
      let parsed;
      try {
        parsed = JSON.parse(raw);
      } catch (err) {
        fail(path, `Invalid JSON-LD: ${err.message}`);
        continue;
      }
      const nodes = Array.isArray(parsed["@graph"]) ? parsed["@graph"] : [parsed];
      for (const n of nodes) {
        if (n["@type"] === "Organization") {
          foundOrg = true;
          if (!n.name || !n.url || !n.logo) fail(path, "Organization JSON-LD missing required fields (name/url/logo)");
          if (n.url !== `${SITE_ORIGIN}/`) fail(path, `Organization.url must be "${SITE_ORIGIN}/", got "${n.url}"`);
        }
        if (n["@type"] === "WebSite") {
          foundWebSite = true;
          if (!n.name || !n.url) fail(path, "WebSite JSON-LD missing name or url");
          if (n.url !== expectedCanonical) fail(path, `WebSite.url must be "${expectedCanonical}", got "${n.url}"`);
          if (n.potentialAction || JSON.stringify(n).includes("SearchAction")) {
            fail(path, "WebSite JSON-LD must NOT include SearchAction");
          }
        }
      }
    }
    if (!foundOrg) fail(path, "Missing Organization node in JSON-LD");
    if (!foundWebSite) fail(path, "Missing WebSite node in JSON-LD");
  }

  // Headings: single H1 and no skipped levels
  const bodyMatch = html.match(/<body\b[^>]*>([\s\S]*?)<\/body>/i);
  const body = bodyMatch ? bodyMatch[1] : html;
  const headings = extractTags(body, /<(h[1-6])\b[^>]*>/gi).map((m) => Number(m[1].slice(1)));
  const h1Count = headings.filter((lvl) => lvl === 1).length;
  if (h1Count !== 1) {
    fail(path, `Expected exactly 1 <h1>, found ${h1Count}`);
  }
  for (let i = 1; i < headings.length; i++) {
    if (headings[i] - headings[i - 1] > 1) {
      fail(path, `Skipped heading level in DOM: h${headings[i - 1]} -> h${headings[i]}`);
      break;
    }
  }

  // Unprefixed Arabic internal link check
  if (locale === "ar") {
    const anchors = extractTags(body, /<a\b[^>]*>/gi).map((m) => getAttr(m[0], "href") || "");
    const badArLinks = anchors.filter((h) => h === "/ar" || h.startsWith("/ar/"));
    if (badArLinks.length > 0) {
      fail(path, `Found internal Arabic links with /ar prefix: ${badArLinks.join(", ")}`);
    }
  }

  pass(path, `Verified metadata, canonical, hreflang, OG/Twitter, JSON-LD, headings, and links`);
}

await checkRedirect308("/ar", "/");
await checkRedirect308("/ar/exhibitions", "/exhibitions");

await checkRoute({
  path: "/",
  locale: "ar",
  dir: "rtl",
  expectedCanonical: `${SITE_ORIGIN}/`,
  expectedOgLocale: "ar_AR",
});
await checkRoute({
  path: "/en",
  locale: "en",
  dir: "ltr",
  expectedCanonical: `${SITE_ORIGIN}/en`,
  expectedOgLocale: "en_US",
});
await checkRoute({
  path: "/tr",
  locale: "tr",
  dir: "ltr",
  expectedCanonical: `${SITE_ORIGIN}/tr`,
  expectedOgLocale: "tr_TR",
});

// Verify manifest & sitemap root URL consistency
const manifestRes = await fetch(`${BASE_URL}/manifest.webmanifest`);
if (manifestRes.status !== 200) {
  fail("/manifest.webmanifest", `Expected 200, got ${manifestRes.status}`);
} else {
  const m = await manifestRes.json();
  if (m.start_url !== `${SITE_ORIGIN}/`) {
    fail("/manifest.webmanifest", `Expected start_url "${SITE_ORIGIN}/", got "${m.start_url}"`);
  }
  pass("/manifest.webmanifest", `start_url=${m.start_url}`);
}

const sitemapRes = await fetch(`${BASE_URL}/sitemap.xml`);
if (sitemapRes.status !== 200) {
  fail("/sitemap.xml", `Expected 200, got ${sitemapRes.status}`);
} else {
  const xml = await sitemapRes.text();
  if (/<changefreq>|<priority>/i.test(xml)) {
    fail("/sitemap.xml", "Found disallowed <changefreq> or <priority> tags");
  }
  if (!xml.includes(`<loc>${SITE_ORIGIN}/</loc>`)) {
    fail("/sitemap.xml", `Missing root <loc>${SITE_ORIGIN}/</loc>`);
  }
  if (!/<lastmod>\d{4}-\d{2}-\d{2}T/i.test(xml)) {
    fail("/sitemap.xml", "Missing ISO <lastmod> timestamp");
  }
  pass("/sitemap.xml", "Verified <loc> root trailing slash, <lastmod>, and no changefreq/priority");

  // Listing pages SEO checks (/exhibitions & /conferences across all 3 locales)
  const listingRoutes = [
    { path: "/exhibitions", base: "/exhibitions", locale: "ar", dir: "rtl", ogLocale: "ar_AR" },
    { path: "/en/exhibitions", base: "/exhibitions", locale: "en", dir: "ltr", ogLocale: "en_US" },
    { path: "/tr/exhibitions", base: "/exhibitions", locale: "tr", dir: "ltr", ogLocale: "tr_TR" },
    { path: "/conferences", base: "/conferences", locale: "ar", dir: "rtl", ogLocale: "ar_AR" },
    { path: "/en/conferences", base: "/conferences", locale: "en", dir: "ltr", ogLocale: "en_US" },
    { path: "/tr/conferences", base: "/conferences", locale: "tr", dir: "ltr", ogLocale: "tr_TR" },
  ];

  for (const lr of listingRoutes) {
    const expectedCanonical = `${SITE_ORIGIN}${lr.path}`;
    const res = await fetch(`${BASE_URL}${lr.path}`, { redirect: "manual" });
    if (res.status !== 200) {
      fail(lr.path, `Expected HTTP 200, got ${res.status}`);
      continue;
    }
    const html = await res.text();
    const headMatch = html.match(/<head\b[^>]*>([\s\S]*?)<\/head>/i);
    if (!headMatch) {
      fail(lr.path, "Missing <head>");
      continue;
    }
    const head = headMatch[1];

    const titles = extractTags(head, /<title\b[^>]*>([\s\S]*?)<\/title>/gi);
    if (titles.length !== 1) {
      fail(lr.path, `Expected 1 <title>, found ${titles.length}`);
    } else {
      const titleText = decodeHtml(titles[0][1]).trim();
      if (/\bBooths\b/i.test(titleText)) fail(lr.path, `<title> contains legacy brand "Booths": "${titleText}"`);
      if (titleText.length > 60) warn(lr.path, `<title> length ${titleText.length} > 60 chars`);
    }

    const metaTags = extractTags(head, /<meta\b[^>]*>/gi).map((m) => m[0]);
    const getMetaProp = (prop) => {
      const tag = metaTags.find((t) => (getAttr(t, "property") || "").toLowerCase() === prop);
      return tag ? decodeHtml(getAttr(tag, "content") || "").trim() : null;
    };
    const getMetaName = (name) => {
      const tag = metaTags.find((t) => (getAttr(t, "name") || "").toLowerCase() === name);
      return tag ? decodeHtml(getAttr(tag, "content") || "").trim() : null;
    };

    const descText = getMetaName("description") || "";
    if (!descText) {
      fail(lr.path, "Missing <meta name=\"description\">");
    } else if (descText.length < 70 || descText.length > 160) {
      warn(lr.path, `Description length ${descText.length} outside 70-160 chars`);
    }

    const linkTags = extractTags(head, /<link\b[^>]*>/gi).map((m) => m[0]);
    const canonicals = linkTags.filter((t) => (getAttr(t, "rel") || "").toLowerCase() === "canonical");
    if (canonicals.length !== 1 || getAttr(canonicals[0], "href") !== expectedCanonical) {
      fail(lr.path, `Canonical mismatch: expected ${expectedCanonical}, got ${canonicals.map((c) => getAttr(c, "href")).join(",")}`);
    }

    const alternates = linkTags.filter((t) => (getAttr(t, "rel") || "").toLowerCase() === "alternate" && getAttr(t, "hreflang"));
    const expectedListingAlternates = {
      ar: `${SITE_ORIGIN}${lr.base}`,
      en: `${SITE_ORIGIN}/en${lr.base}`,
      tr: `${SITE_ORIGIN}/tr${lr.base}`,
      "x-default": `${SITE_ORIGIN}${lr.base}`,
    };
    for (const [hl, href] of Object.entries(expectedListingAlternates)) {
      const found = alternates.find((t) => (getAttr(t, "hreflang") || "").toLowerCase() === hl);
      if (!found || getAttr(found, "href") !== href) {
        fail(lr.path, `hreflang="${hl}" expected "${href}", got "${found ? getAttr(found, "href") : "missing"}"`);
      }
    }

    for (const prop of ["og:title", "og:description", "og:url", "og:site_name", "og:type", "og:locale", "og:image"]) {
      if (!getMetaProp(prop)) fail(lr.path, `Missing OpenGraph tag ${prop}`);
    }
    if (getMetaProp("og:locale") !== lr.ogLocale) {
      fail(lr.path, `og:locale expected "${lr.ogLocale}", got "${getMetaProp("og:locale")}"`);
    }
    for (const name of ["twitter:card", "twitter:title", "twitter:description", "twitter:image"]) {
      if (!getMetaName(name)) fail(lr.path, `Missing Twitter tag ${name}`);
    }

    const body = html.match(/<body\b[^>]*>([\s\S]*?)<\/body>/i)?.[1] || "";
    const jsonLdScripts = extractTags(head + body, /<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi);
    let foundCollection = false;
    let foundBreadcrumb = false;
    for (const s of jsonLdScripts) {
      try {
        const parsed = JSON.parse(s[1].trim());
        const nodes = Array.isArray(parsed["@graph"]) ? parsed["@graph"] : [parsed];
        for (const n of nodes) {
          if (n["@type"] === "CollectionPage") foundCollection = true;
          if (n["@type"] === "BreadcrumbList") foundBreadcrumb = true;
        }
      } catch (e) {
        fail(lr.path, `Invalid JSON-LD: ${e.message}`);
      }
    }
    if (!foundCollection) fail(lr.path, "Missing CollectionPage JSON-LD");
    if (!foundBreadcrumb) fail(lr.path, "Missing BreadcrumbList JSON-LD");

    const h1s = extractTags(body, /<h1\b[^>]*>/gi);
    if (h1s.length !== 1) fail(lr.path, `Expected 1 <h1>, found ${h1s.length}`);

    if (!xml.includes(`<loc>${expectedCanonical}</loc>`)) {
      fail(lr.path, `Sitemap missing <loc>${expectedCanonical}</loc>`);
    }

    pass(lr.path, "Listing SEO checks passed");
  }

  // Verify filtered listing URL emits noindex,follow
  const filteredRes = await fetch(`${BASE_URL}/exhibitions?search=test`, { redirect: "manual" });
  if (filteredRes.status === 200) {
    const fHtml = await filteredRes.text();
    const fHead = fHtml.match(/<head\b[^>]*>([\s\S]*?)<\/head>/i)?.[1] || "";
    const fRobots = extractTags(fHead, /<meta\b[^>]*>/gi)
      .map((m) => m[0])
      .filter((t) => (getAttr(t, "name") || "").toLowerCase() === "robots")
      .map((t) => (getAttr(t, "content") || "").toLowerCase())
      .join(",");
    if (!fRobots.includes("noindex")) {
      fail("/exhibitions?search=test", `Expected robots noindex on filtered listing URL, got "${fRobots}"`);
    } else {
      pass("/exhibitions?search=test", `robots="${fRobots}"`);
    }
  }

  // Exhibition & Conference detail SEO checks (at least 3 exhibitions x 3 locales + 1 conference)
  try {
    const smRes = await fetch(`${API_URL}/api/v1/exhibitions/sitemap`);
    if (smRes.ok) {
      const sitemapItems = await smRes.json();
      const exhibitions = sitemapItems.filter((i) => i.type === 1).slice(0, 3);
      const conferences = sitemapItems.filter((i) => i.type === 2).slice(0, 1);
      const selected = [...exhibitions, ...conferences];

      const seenTitlesByLocale = { ar: new Map(), en: new Map(), tr: new Map() };
      const seenDescsByLocale = { ar: new Map(), en: new Map(), tr: new Map() };

      for (const item of selected) {
        const basePath = item.type === 2 ? "/conferences" : "/exhibitions";
        const expectedHreflangs = new Map();
        for (const alt of item.alternates || []) {
          const p = alt.locale === "ar" ? `${basePath}/${alt.slug}` : `/${alt.locale}${basePath}/${alt.slug}`;
          expectedHreflangs.set(alt.locale, `${SITE_ORIGIN}${p}`);
        }
        const arAlt = (item.alternates || []).find((a) => a.locale === "ar") || (item.alternates || [])[0];
        if (arAlt) {
          const xp = arAlt.locale === "ar" ? `${basePath}/${arAlt.slug}` : `/${arAlt.locale}${basePath}/${arAlt.slug}`;
          expectedHreflangs.set("x-default", `${SITE_ORIGIN}${xp}`);
        }

        for (const alt of item.alternates || []) {
          const routePath = alt.locale === "ar" ? `${basePath}/${alt.slug}` : `/${alt.locale}${basePath}/${alt.slug}`;
          const expectedCanonical = `${SITE_ORIGIN}${routePath}`;
          const res = await fetch(`${BASE_URL}${routePath}`, { redirect: "manual" });
          if (res.status !== 200) {
            fail(routePath, `Expected HTTP 200, got ${res.status}`);
            continue;
          }
          const html = await res.text();
          const headMatch = html.match(/<head\b[^>]*>([\s\S]*?)<\/head>/i);
          if (!headMatch) {
            fail(routePath, "Missing <head>");
            continue;
          }
          const head = headMatch[1];

          // Title check
          const titles = extractTags(head, /<title\b[^>]*>([\s\S]*?)<\/title>/gi);
          if (titles.length !== 1) {
            fail(routePath, `Expected 1 <title>, found ${titles.length}`);
          } else {
            const titleText = decodeHtml(titles[0][1]).trim();
            if (/\bBooths\b/i.test(titleText)) {
              fail(routePath, `<title> contains legacy brand "Booths": "${titleText}"`);
            }
            if (titleText.length > 60) {
              warn(routePath, `<title> length ${titleText.length} > 60 chars: "${titleText}"`);
            }
            const tMap = seenTitlesByLocale[alt.locale];
            if (tMap) {
              if (tMap.has(titleText)) {
                fail(routePath, `Duplicate title "${titleText}" also used on ${tMap.get(titleText)}`);
              } else {
                tMap.set(titleText, routePath);
              }
            }
          }

          // Description check
          const metaTags = extractTags(head, /<meta\b[^>]*>/gi).map((m) => m[0]);
          const descTag = metaTags.find((t) => (getAttr(t, "name") || "").toLowerCase() === "description");
          const descText = descTag ? decodeHtml(getAttr(descTag, "content") || "").trim() : "";
          if (!descText) {
            fail(routePath, "Missing <meta name=\"description\">");
          } else {
            if (descText.length < 70 || descText.length > 160) {
              warn(routePath, `Description length ${descText.length} outside 70-160 chars ("${alt.slug}", locale=${alt.locale})`);
            }
            const dMap = seenDescsByLocale[alt.locale];
            if (dMap) {
              if (dMap.has(descText)) {
                fail(routePath, `Duplicate description also used on ${dMap.get(descText)}`);
              } else {
                dMap.set(descText, routePath);
              }
            }
          }

          // Canonical check
          const linkTags = extractTags(head, /<link\b[^>]*>/gi).map((m) => m[0]);
          const canonicals = linkTags.filter((t) => (getAttr(t, "rel") || "").toLowerCase() === "canonical");
          if (canonicals.length !== 1 || getAttr(canonicals[0], "href") !== expectedCanonical) {
            fail(routePath, `Canonical mismatch: expected ${expectedCanonical}, got ${canonicals.map((c) => getAttr(c, "href")).join(",")}`);
          }

          // Hreflang check
          const alternates = linkTags.filter((t) => (getAttr(t, "rel") || "").toLowerCase() === "alternate" && getAttr(t, "hreflang"));
          const altMap = new Map(alternates.map((a) => [getAttr(a, "hreflang"), getAttr(a, "href")]));
          for (const [hl, href] of expectedHreflangs.entries()) {
            if (altMap.get(hl) !== href) {
              fail(routePath, `hreflang="${hl}" expected ${href}, got ${altMap.get(hl)}`);
            }
          }

          // OG image check
          const ogImgTag = metaTags.find((t) => getAttr(t, "property") === "og:image");
          const ogImgUrl = ogImgTag ? decodeHtml(getAttr(ogImgTag, "content") || "") : "";
          if (!ogImgUrl || !ogImgUrl.startsWith("http")) {
            fail(routePath, `Missing or relative og:image: ${ogImgUrl}`);
          } else {
            const fetchUrl = ogImgUrl.startsWith(SITE_ORIGIN) ? `${BASE_URL}${ogImgUrl.slice(SITE_ORIGIN.length)}` : ogImgUrl;
            const imgRes = await fetch(fetchUrl);
            const ct = (imgRes.headers.get("content-type") || "").toLowerCase();
            if (!imgRes.ok || !ct.startsWith("image/") || ct.includes("webp")) {
              fail(routePath, `Invalid og:image response (${imgRes.status}, ${ct}) for ${ogImgUrl}`);
            } else {
              const buf = Buffer.from(await imgRes.arrayBuffer());
              const dims = readImageDimensions(buf);
              pass(routePath, `og:image ${ct} ${dims ? `${dims.width}x${dims.height}` : "(unknown dims)"}`);
            }
          }

          // JSON-LD Event + BreadcrumbList check
          const jsonLdScripts = extractTags(head + (html.match(/<body\b[^>]*>([\s\S]*?)<\/body>/i)?.[1] || ""), /<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi);
          let foundEvent = false;
          let foundBreadcrumb = false;
          for (const s of jsonLdScripts) {
            try {
              const parsed = JSON.parse(s[1].trim());
              const nodes = Array.isArray(parsed["@graph"]) ? parsed["@graph"] : [parsed];
              for (const n of nodes) {
                if (n["@type"] === "Event") {
                  foundEvent = true;
                  if (!n.name || !n.startDate || !n.location?.name || !n.location?.address || !n.image) {
                    fail(routePath, "Event JSON-LD missing required fields (name/startDate/location/image)");
                  }
                  if (n.endDate && n.startDate > n.endDate) {
                    fail(routePath, `Event JSON-LD startDate (${n.startDate}) > endDate (${n.endDate})`);
                  }
                  if (n.offers || n.aggregateRating) {
                    fail(routePath, "Event JSON-LD must NOT contain offers or aggregateRating");
                  }
                  if (n.location?.geo && (typeof n.location.geo.latitude !== "number" || typeof n.location.geo.longitude !== "number")) {
                    fail(routePath, "Event JSON-LD geo coordinates must be numeric");
                  }
                }
                if (n["@type"] === "BreadcrumbList") {
                  foundBreadcrumb = true;
                }
              }
            } catch (e) {
              fail(routePath, `Invalid JSON-LD: ${e.message}`);
            }
          }
          if (!foundEvent) fail(routePath, "Missing Event JSON-LD");
          if (!foundBreadcrumb) fail(routePath, "Missing BreadcrumbList JSON-LD");

          // Single H1
          const body = html.match(/<body\b[^>]*>([\s\S]*?)<\/body>/i)?.[1] || "";
          const h1s = extractTags(body, /<h1\b[^>]*>/gi);
          if (h1s.length !== 1) fail(routePath, `Expected 1 <h1>, found ${h1s.length}`);

          // Sitemap inclusion
          if (!xml.includes(`<loc>${expectedCanonical}</loc>`)) {
            fail(routePath, `Sitemap missing <loc>${expectedCanonical}</loc>`);
          }

          pass(routePath, "Event SEO checks passed");
        }
      }
    }
  } catch (err) {
    warn("events-sitemap", `Could not fetch ${API_URL}/api/v1/exhibitions/sitemap: ${err.message}`);
  }
}

for (const p of passes) console.log(p);
for (const w of warnings) console.warn(w);
if (failures.length > 0) {
  for (const f of failures) console.error(f);
  process.exit(1);
}
console.log(`\n[seo:check] All ${passes.length} checks passed (${warnings.length} warnings).`);
