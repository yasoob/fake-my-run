import {
  HOME_PAGE,
  LOCALE_PAGES,
  SITE_ORIGIN,
  TOOL_PAGES,
  getCanonicalUrl,
  getHreflangLinks,
  getPagePath,
  type SeoPageConfig,
} from "./pages";

const WEB_APP_FEATURE_LIST = [
  "Export GPX 1.1 and Garmin FIT 2.0 activity files",
  "Transparent Strava-style stats overlay PNG studio (Sticker, 9:16 Story, 1:1 Square)",
  "Multi-sport support for running, cycling, walking, and hiking",
  "Configurable heart rate, cadence, GPS drift, and elevation-adjusted pace",
  "Road snapping and terrain elevation profiles",
  "Shape route templates with target distance presets",
  "Import and edit existing GPX files",
];

export function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function serializeJsonLd(payload: unknown): string {
  // Escape closing tag sequences so embedded JSON-LD cannot break out of <script>
  return JSON.stringify(payload, null, 2).replace(/<\//g, "<\\/");
}

export function buildPageJsonLd(page: SeoPageConfig): {
  webAppJson: string;
  faqJson: string;
} {
  const webApp = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: page.slug === "" ? "Fake My Run" : page.h1,
    url: getCanonicalUrl(page),
    inLanguage: page.lang,
    description: page.description,
    applicationCategory: "UtilityApplication",
    operatingSystem: "Any",
    featureList: WEB_APP_FEATURE_LIST,
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "USD",
    },
  };

  const faq = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: page.faqs.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.answer,
      },
    })),
  };

  return {
    webAppJson: serializeJsonLd(webApp),
    faqJson: serializeJsonLd(faq),
  };
}

export function renderStaticPageShell(page: SeoPageConfig): string {
  const toolLinks = [HOME_PAGE, ...TOOL_PAGES]
    .map(
      (target) =>
        `<li><a href="${escapeHtml(getPagePath(target))}">${escapeHtml(target.navLabel)}</a></li>`
    )
    .join("");

  const localeLinks = [HOME_PAGE, ...LOCALE_PAGES]
    .map(
      (target) =>
        `<li><a href="${escapeHtml(getPagePath(target))}" hreflang="${escapeHtml(target.lang)}">${escapeHtml(target.langLabel)}</a></li>`
    )
    .join("");

  const stepsHtml = page.guideSteps
    .map(
      (step) =>
        `<li><h3>${escapeHtml(step.title)}</h3><p>${escapeHtml(step.body)}</p></li>`
    )
    .join("");

  const faqsHtml = page.faqs
    .map(
      (faq) =>
        `<details open><summary><h3>${escapeHtml(faq.question)}</h3></summary><p>${escapeHtml(faq.answer)}</p></details>`
    )
    .join("");

  return [
    `<header><a href="/">Fake My Run</a></header>`,
    `<main>`,
    `<h1>${escapeHtml(page.h1)}</h1>`,
    `<p>${escapeHtml(page.subtitle)}</p>`,
    `<section><h2>${escapeHtml(page.guideHeading)}</h2><p>${escapeHtml(page.guideIntro)}</p><ol>${stepsHtml}</ol></section>`,
    `<section><h2>Frequently Asked Questions</h2>${faqsHtml}</section>`,
    `</main>`,
    `<footer>`,
    `<nav aria-label="Tools and Guides"><ul>${toolLinks}</ul></nav>`,
    `<nav aria-label="Languages"><ul>${localeLinks}</ul></nav>`,
    `</footer>`,
  ].join("");
}

function replaceRequired(
  html: string,
  pattern: RegExp,
  replacement: string,
  label: string
): string {
  if (!pattern.test(html)) {
    throw new Error(`Prerender template is missing expected ${label}`);
  }
  return html.replace(pattern, () => replacement);
}

export function injectPageIntoTemplate(
  templateHtml: string,
  page: SeoPageConfig
): string {
  const canonicalUrl = getCanonicalUrl(page);
  const hreflangLinks = getHreflangLinks(page);
  const hreflangMarkup = hreflangLinks
    .map(
      (link) =>
        `\n    <link rel="alternate" hreflang="${escapeHtml(link.hreflang)}" href="${escapeHtml(link.href)}" />`
    )
    .join("");

  let html = templateHtml;

  html = replaceRequired(
    html,
    /<html\s+lang="[^"]*"/i,
    `<html lang="${escapeHtml(page.lang)}"`,
    "<html lang>"
  );

  html = replaceRequired(
    html,
    /<title>[\s\S]*?<\/title>/i,
    `<title>${escapeHtml(page.title)}</title>`,
    "<title>"
  );

  html = replaceRequired(
    html,
    /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="description" content="${escapeHtml(page.description)}" />`,
    'meta[name="description"]'
  );

  html = replaceRequired(
    html,
    /<meta\s+name="keywords"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="keywords" content="${escapeHtml(page.keywords)}" />`,
    'meta[name="keywords"]'
  );

  html = replaceRequired(
    html,
    /<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/i,
    `<link rel="canonical" href="${escapeHtml(canonicalUrl)}" />${hreflangMarkup}`,
    'link[rel="canonical"]'
  );

  html = replaceRequired(
    html,
    /<meta\s+property="og:url"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:url" content="${escapeHtml(canonicalUrl)}" />`,
    'meta[property="og:url"]'
  );

  html = replaceRequired(
    html,
    /<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:title" content="${escapeHtml(page.title)}" />`,
    'meta[property="og:title"]'
  );

  html = replaceRequired(
    html,
    /<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:description" content="${escapeHtml(page.description)}" />`,
    'meta[property="og:description"]'
  );

  html = replaceRequired(
    html,
    /<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="twitter:title" content="${escapeHtml(page.title)}" />`,
    'meta[name="twitter:title"]'
  );

  html = replaceRequired(
    html,
    /<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="twitter:description" content="${escapeHtml(page.description)}" />`,
    'meta[name="twitter:description"]'
  );

  const { webAppJson, faqJson } = buildPageJsonLd(page);
  const jsonLdPattern =
    /<script\s+type="application\/ld\+json">[\s\S]*?<\/script>/gi;
  const jsonLdMatches = html.match(jsonLdPattern);
  if (!jsonLdMatches || jsonLdMatches.length < 2) {
    throw new Error(
      `Prerender template must contain at least 2 application/ld+json blocks (found ${jsonLdMatches?.length ?? 0})`
    );
  }

  let jsonLdIndex = 0;
  html = html.replace(jsonLdPattern, (match) => {
    const idx = jsonLdIndex++;
    if (idx === 0) {
      return `<script type="application/ld+json">\n${webAppJson}\n    </script>`;
    }
    if (idx === 1) {
      return `<script type="application/ld+json">\n${faqJson}\n    </script>`;
    }
    return match;
  });

  const shellHtml = renderStaticPageShell(page);
  html = replaceRequired(
    html,
    /<div\s+id="root">\s*<\/div>/i,
    `<div id="root">${shellHtml}</div>`,
    '<div id="root"></div>'
  );

  return html;
}

export function generateSitemapXml(
  pages: SeoPageConfig[],
  lastmod: string
): string {
  const urlEntries = pages
    .map((page) => {
      const hreflangLines = getHreflangLinks(page)
        .map(
          (link) =>
            `    <xhtml:link rel="alternate" hreflang="${escapeHtml(link.hreflang)}" href="${escapeHtml(link.href)}" />`
        )
        .join("\n");

      return [
        "  <url>",
        `    <loc>${escapeHtml(getCanonicalUrl(page))}</loc>`,
        `    <lastmod>${escapeHtml(lastmod)}</lastmod>`,
        "    <changefreq>monthly</changefreq>",
        `    <priority>${escapeHtml(page.priority)}</priority>`,
        ...(hreflangLines ? [hreflangLines] : []),
        "  </url>",
      ].join("\n");
    })
    .join("\n");

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">',
    urlEntries,
    "</urlset>",
    "",
  ].join("\n");
}

export function generateLlmsTxt(pages: SeoPageConfig[]): string {
  const home = pages.find((page) => page.slug === "") ?? HOME_PAGE;
  const toolPages = pages.filter(
    (page) => page.slug !== "" && page.lang === "en"
  );
  const localePages = pages.filter((page) => page.lang !== "en");

  const toolLines = [home, ...toolPages].map(
    (page) =>
      `- [${page.navLabel}](${getCanonicalUrl(page)}): ${page.description}`
  );

  const localeLines = localePages.map(
    (page) =>
      `- [${page.langLabel} (${page.lang})](${getCanonicalUrl(page)}): ${page.description}`
  );

  return [
    "# Fake My Run",
    "",
    `> 100% free, browser-based GPX 1.1, Garmin FIT 2.0, and transparent Strava stats overlay PNG generator. No account, no watermark, and no usage limits. Site: ${SITE_ORIGIN}/`,
    "",
    "## Key Features",
    "",
    ...WEB_APP_FEATURE_LIST.map((feature) => `- ${feature}`),
    "",
    "## Tools & Guides",
    "",
    ...toolLines,
    "",
    "## Localized Pages",
    "",
    ...localeLines,
    "",
  ].join("\n");
}
