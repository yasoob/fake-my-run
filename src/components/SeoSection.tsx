import { ArrowLeft } from "lucide-react";
import { FAQ } from "./FAQ";
import {
  HOME_PAGE,
  LOCALE_PAGES,
  TOOL_PAGES,
  getPagePath,
  type SeoPageConfig,
} from "../seo/pages";

export interface SeoContextBannerProps {
  page: SeoPageConfig;
  onPrimaryAction?: () => void;
}

export function SeoContextBanner({
  page,
  onPrimaryAction,
}: SeoContextBannerProps) {
  return (
    <section className="w-full bg-gray-50 border-b border-gray-200">
      <div className="max-w-7xl mx-auto px-4 py-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="min-w-0">
          {page.slug !== "" && (
            <a
              href="/"
              className="inline-flex items-center gap-1 text-xs font-medium text-red-600 hover:text-red-700 mb-1"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              All Tools
            </a>
          )}
          <h1 className="text-xl sm:text-2xl font-bold text-gray-900">
            {page.h1}
          </h1>
          <p className="text-sm text-gray-600 mt-0.5">{page.subtitle}</p>
        </div>

        {page.ctaLabel && onPrimaryAction && (
          <button
            type="button"
            onClick={onPrimaryAction}
            className="bg-red-500 hover:bg-red-600 text-white text-sm font-semibold px-4 py-2 rounded shrink-0 transition-colors hover:cursor-pointer self-start sm:self-center"
          >
            {page.ctaLabel}
          </button>
        )}
      </div>
    </section>
  );
}

export interface SeoSectionProps {
  page: SeoPageConfig;
}

function stripLeadingStepNumber(title: string): string {
  return title.replace(/^\d+\.\s*/, "");
}

export function SeoSection({ page }: SeoSectionProps) {
  const toolLinks = [HOME_PAGE, ...TOOL_PAGES];
  const localeLinks = [HOME_PAGE, ...LOCALE_PAGES];
  const gridColsClass =
    page.guideSteps.length >= 4
      ? "grid-cols-1 sm:grid-cols-2 lg:grid-cols-4"
      : "grid-cols-1 md:grid-cols-3";

  return (
    <>
      <section className="w-full bg-gray-50 border-t border-gray-200 py-14 px-4">
        <div className="max-w-6xl mx-auto">
          <div className="max-w-3xl mb-8">
            <h2 className="text-2xl sm:text-3xl font-bold text-gray-900">
              {page.guideHeading}
            </h2>
            <p className="text-gray-600 mt-2">{page.guideIntro}</p>
          </div>

          <ol className={`grid ${gridColsClass} gap-5`}>
            {page.guideSteps.map((step, index) => (
              <li
                key={step.title}
                className="bg-white border border-gray-200 rounded-lg p-5 shadow-sm flex flex-col gap-3"
              >
                <div className="flex items-center gap-3">
                  <span
                    aria-hidden="true"
                    className="w-7 h-7 rounded-full bg-red-500 text-white text-sm font-bold flex items-center justify-center shrink-0"
                  >
                    {index + 1}
                  </span>
                  <h3 className="text-base font-semibold text-gray-900 leading-snug">
                    {stripLeadingStepNumber(step.title)}
                  </h3>
                </div>
                <p className="text-sm text-gray-600 leading-relaxed">
                  {step.body}
                </p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <FAQ items={page.faqs} />

      <footer className="w-full bg-gray-50 border-t border-gray-200 py-10 px-4">
        <div className="max-w-6xl mx-auto space-y-6">
          <nav aria-label="Tools and Guides" className="space-y-2.5">
            <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">
              Tools &amp; Guides
            </p>
            <div className="flex flex-wrap gap-2">
              {toolLinks.map((target) => {
                const isCurrent = target.id === page.id;
                return (
                  <a
                    key={target.id}
                    href={getPagePath(target)}
                    aria-current={isCurrent ? "page" : undefined}
                    className={`text-sm px-3 py-1.5 rounded-md border transition-colors ${
                      isCurrent
                        ? "bg-red-500 text-white border-red-500 font-semibold"
                        : "bg-white text-gray-700 border-gray-200 hover:border-red-300 hover:text-red-600"
                    }`}
                  >
                    {target.navLabel}
                  </a>
                );
              })}
            </div>
          </nav>

          <nav aria-label="Languages" className="space-y-2.5">
            <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">
              Languages
            </p>
            <div className="flex flex-wrap gap-2">
              {localeLinks.map((target) => {
                const isCurrent = target.id === page.id;
                return (
                  <a
                    key={target.id}
                    href={getPagePath(target)}
                    hrefLang={target.lang}
                    aria-current={isCurrent ? "page" : undefined}
                    className={`text-sm px-3 py-1.5 rounded-md border transition-colors ${
                      isCurrent
                        ? "bg-red-500 text-white border-red-500 font-semibold"
                        : "bg-white text-gray-700 border-gray-200 hover:border-red-300 hover:text-red-600"
                    }`}
                  >
                    {target.langLabel}
                  </a>
                );
              })}
            </div>
          </nav>

          <div className="pt-4 border-t border-gray-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs text-gray-500">
            <p>
              Fake My Run — 100% free browser-based GPX, FIT &amp; Strava stats
              overlay generator.
            </p>
            <a
              href="https://github.com/yasoob/fake-my-run"
              target="_blank"
              rel="noopener noreferrer"
              className="text-gray-600 hover:text-red-600 font-medium"
            >
              Open Source on GitHub
            </a>
          </div>
        </div>
      </footer>
    </>
  );
}
