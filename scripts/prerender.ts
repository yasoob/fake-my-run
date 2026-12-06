import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { SEO_PAGES } from "../src/seo/pages";
import {
  generateLlmsTxt,
  generateSitemapXml,
  injectPageIntoTemplate,
} from "../src/seo/prerenderHtml";

const distDir = fileURLToPath(new URL("../dist", import.meta.url));
const indexHtmlPath = path.join(distDir, "index.html");
const templateHtml = readFileSync(indexHtmlPath, "utf8");
const lastmod = new Date().toISOString().slice(0, 10);

for (const page of SEO_PAGES) {
  const renderedHtml = injectPageIntoTemplate(templateHtml, page);
  if (page.slug === "") {
    writeFileSync(indexHtmlPath, renderedHtml, "utf8");
  } else {
    const pageDir = path.join(distDir, page.slug);
    mkdirSync(pageDir, { recursive: true });
    writeFileSync(path.join(pageDir, "index.html"), renderedHtml, "utf8");
  }
}

writeFileSync(
  path.join(distDir, "sitemap.xml"),
  generateSitemapXml(SEO_PAGES, lastmod),
  "utf8"
);

writeFileSync(
  path.join(distDir, "llms.txt"),
  generateLlmsTxt(SEO_PAGES),
  "utf8"
);

console.log(
  `Prerendered ${SEO_PAGES.length} routes + sitemap.xml + llms.txt into dist/`
);
