import { readFileSync } from "node:fs";
import { describe, expect, test } from "bun:test";
import {
  HOME_PAGE,
  LOCALE_PAGES,
  SEO_PAGES,
  SITE_ORIGIN,
  getCanonicalUrl,
  getHreflangLinks,
  getPagePath,
  resolveSeoPage,
} from "../pages";
import {
  buildPageJsonLd,
  escapeHtml,
  generateLlmsTxt,
  generateSitemapXml,
  injectPageIntoTemplate,
} from "../prerenderHtml";

describe("SEO_PAGES registry", () => {
  test("contains 12 localized routes with unique metadata", () => {
    expect(SEO_PAGES).toHaveLength(12);
    expect(HOME_PAGE).toBe(SEO_PAGES[0]);
    expect(HOME_PAGE.slug).toBe("");
    expect(HOME_PAGE.faqs).toHaveLength(18);
    expect(LOCALE_PAGES).toHaveLength(11);

    const ids = new Set(SEO_PAGES.map((p) => p.id));
    const slugs = new Set(SEO_PAGES.map((p) => p.slug));
    const titles = new Set(SEO_PAGES.map((p) => p.title));
    const descriptions = new Set(SEO_PAGES.map((p) => p.description));
    const h1s = new Set(SEO_PAGES.map((p) => p.h1));

    expect(ids.size).toBe(12);
    expect(slugs.size).toBe(12);
    expect(titles.size).toBe(12);
    expect(descriptions.size).toBe(12);
    expect(h1s.size).toBe(12);

    for (const page of SEO_PAGES) {
      expect(page.guideSteps.length).toBeGreaterThanOrEqual(3);
      expect(page.faqs.length).toBeGreaterThanOrEqual(5);
      for (const step of page.guideSteps) {
        expect(step.title.trim().length).toBeGreaterThan(0);
        expect(step.body.trim().length).toBeGreaterThan(0);
      }
      for (const faq of page.faqs) {
        expect(faq.question.trim().length).toBeGreaterThan(0);
        expect(faq.answer.trim().length).toBeGreaterThan(0);
      }
    }
  });

  test("enforces bidirectional hreflang reciprocity for all 12 locales and x-default", () => {
    const expectedLangs = [
      "en",
      "id",
      "vi",
      "pt",
      "es",
      "fr",
      "de",
      "it",
      "pl",
      "nl",
      "th",
      "tr",
    ];
    for (const page of SEO_PAGES) {
      const links = getHreflangLinks(page);
      expect(links).toHaveLength(13);
      expect(links.map((l) => l.hreflang)).toEqual([
        ...expectedLangs,
        "x-default",
      ]);
      expect(links.find((l) => l.hreflang === "x-default")?.href).toBe(
        `${SITE_ORIGIN}/`
      );

      for (const target of SEO_PAGES) {
        const forwardLink = links.find((l) => l.hreflang === target.lang);
        expect(forwardLink?.href).toBe(getCanonicalUrl(target));

        const reverseLinks = getHreflangLinks(target);
        const reverseLink = reverseLinks.find((l) => l.hreflang === page.lang);
        expect(reverseLink?.href).toBe(getCanonicalUrl(page));
      }
    }
  });

  test("resolves paths cleanly with or without trailing slashes and .html suffixes", () => {
    expect(resolveSeoPage("/").id).toBe("home");
    expect(resolveSeoPage("/index.html").id).toBe("home");
    expect(resolveSeoPage("/id/").id).toBe("locale-id");
    expect(resolveSeoPage("/id").id).toBe("locale-id");
    expect(resolveSeoPage("/vi/index.html").id).toBe("locale-vi");
    expect(resolveSeoPage("/de.html").id).toBe("locale-de");
    expect(resolveSeoPage("/it/").id).toBe("locale-it");
    expect(resolveSeoPage("/pl").id).toBe("locale-pl");
    expect(resolveSeoPage("/nl/").id).toBe("locale-nl");
    expect(resolveSeoPage("/th").id).toBe("locale-th");
    expect(resolveSeoPage("/tr/index.html").id).toBe("locale-tr");
    expect(resolveSeoPage("/does-not-exist/").id).toBe("home");

    expect(getPagePath(HOME_PAGE)).toBe("/");
    expect(getCanonicalUrl(HOME_PAGE)).toBe(`${SITE_ORIGIN}/`);
    const idPage = resolveSeoPage("/id");
    expect(getPagePath(idPage)).toBe("/id/");
    expect(getCanonicalUrl(idPage)).toBe(`${SITE_ORIGIN}/id/`);
    const thPage = resolveSeoPage("/th");
    expect(getPagePath(thPage)).toBe("/th/");
    expect(getCanonicalUrl(thPage)).toBe(`${SITE_ORIGIN}/th/`);
  });
});

describe("prerenderHtml", () => {
  const templateHtml = readFileSync(
    new URL("../../../index.html", import.meta.url),
    "utf8"
  );

  test("injects unique metadata, valid JSON-LD, static root HTML, and hreflang for all 12 pages", () => {
    const renderedTitles = new Set<string>();

    for (const page of SEO_PAGES) {
      const html = injectPageIntoTemplate(templateHtml, page);
      const canonical = getCanonicalUrl(page);

      expect(html).toContain(`<html lang="${escapeHtml(page.lang)}"`);

      const titleMatch = html.match(/<title>([\s\S]*?)<\/title>/);
      expect(titleMatch?.[1]).toBe(escapeHtml(page.title));
      renderedTitles.add(titleMatch?.[1] ?? "");

      expect(html).toContain(
        `<link rel="canonical" href="${escapeHtml(canonical)}" />`
      );
      expect(html).toContain(
        `<meta property="og:url" content="${escapeHtml(canonical)}" />`
      );

      const jsonLdMatches = [
        ...html.matchAll(
          /<script\s+type="application\/ld\+json">([\s\S]*?)<\/script>/g
        ),
      ];
      expect(jsonLdMatches).toHaveLength(2);

      const webApp = JSON.parse(jsonLdMatches[0][1]) as Record<string, unknown>;
      expect(webApp["@type"]).toBe("WebApplication");
      expect(webApp.url).toBe(canonical);
      expect(webApp.inLanguage).toBe(page.lang);

      const faqLd = JSON.parse(jsonLdMatches[1][1]) as {
        "@type": string;
        mainEntity: Array<{ name: string; acceptedAnswer: { text: string } }>;
      };
      expect(faqLd["@type"]).toBe("FAQPage");
      expect(faqLd.mainEntity).toHaveLength(page.faqs.length);
      expect(faqLd.mainEntity[0].name).toBe(page.faqs[0].question);

      const rootMatch = html.match(
        /<div\s+id="root">([\s\S]*?)<\/div>\s*<script/
      );
      expect(rootMatch).not.toBeNull();
      const rootContent = rootMatch?.[1] ?? "";
      expect(rootContent.length).toBeGreaterThan(200);
      expect(rootContent).toContain(`<h1>${escapeHtml(page.h1)}</h1>`);
      expect(rootContent).toContain(escapeHtml(page.faqs[0].question));

      const expectedHreflang = getHreflangLinks(page);
      const hreflangMatches = [
        ...html.matchAll(/<link\s+rel="alternate"\s+hreflang="([^"]+)"\s+href="([^"]+)"\s*\/>/g),
      ];
      expect(hreflangMatches).toHaveLength(expectedHreflang.length);
      for (const link of expectedHreflang) {
        expect(html).toContain(
          `<link rel="alternate" hreflang="${link.hreflang}" href="${link.href}" />`
        );
      }
    }

    expect(renderedTitles.size).toBe(SEO_PAGES.length);
  });

  test("escapes </ sequences inside JSON-LD and throws on broken templates", () => {
    const hostilePage = {
      ...HOME_PAGE,
      description: "Test </script><script>alert(1)</script>",
    };
    const { webAppJson } = buildPageJsonLd(hostilePage);
    expect(webAppJson).not.toContain("</script>");
    expect(JSON.parse(webAppJson).description).toBe(hostilePage.description);

    expect(() =>
      injectPageIntoTemplate("<html><head></head><body></body></html>", HOME_PAGE)
    ).toThrow();
  });

  test("generateSitemapXml emits all 12 localized routes and xhtml:link hreflang alternates", () => {
    const xml = generateSitemapXml(SEO_PAGES, "2026-12-06");

    expect(xml).toContain('xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"');
    expect(xml).toContain('xmlns:xhtml="http://www.w3.org/1999/xhtml"');

    for (const page of SEO_PAGES) {
      expect(xml).toContain(`<loc>${getCanonicalUrl(page)}</loc>`);
    }

    const locMatches = xml.match(/<loc>/g) ?? [];
    expect(locMatches).toHaveLength(12);

    const xhtmlMatches = xml.match(/<xhtml:link\s+rel="alternate"/g) ?? [];
    expect(xhtmlMatches).toHaveLength(156);
  });

  test("generateLlmsTxt includes home and all 11 localized URLs", () => {
    const llms = generateLlmsTxt(SEO_PAGES);

    expect(llms).toContain("# Fake My Run");
    expect(llms).toContain(getCanonicalUrl(HOME_PAGE));

    for (const page of LOCALE_PAGES) {
      expect(llms).toContain(getCanonicalUrl(page));
      expect(llms).toContain(page.langLabel);
    }
  });
});
