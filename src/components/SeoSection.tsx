import { Check, ChevronDown, Globe } from "lucide-react";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { FAQ } from "./FAQ";
import {
  SEO_PAGES,
  getPagePath,
  type SeoPageConfig,
} from "../seo/pages";
import { trackEvent } from "../lib/gtag";

export interface LanguageSwitcherProps {
  currentPage: SeoPageConfig;
}

export function LanguageSwitcher({ currentPage }: LanguageSwitcherProps) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={`${currentPage.lang.toUpperCase()} — Change language (${currentPage.langLabel})`}
          className="inline-flex items-center gap-1 min-h-7 rounded-full bg-red-700 hover:bg-red-800 px-2.5 py-1.5 border border-white/25 text-xs font-semibold text-white transition-colors hover:cursor-pointer"
        >
          <Globe className="w-3.5 h-3.5" />
          <span className="uppercase">{currentPage.lang}</span>
          <ChevronDown className="w-3 h-3 opacity-80" />
        </button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        className="w-80 max-h-[min(22rem,var(--radix-popover-content-available-height))] overflow-y-auto p-1.5 bg-white"
      >
        <nav aria-label="Language selector" className="grid grid-cols-2 gap-0.5">
          {SEO_PAGES.map((target) => {
            const isCurrent = target.id === currentPage.id;
            return (
              <a
                key={target.id}
                href={getPagePath(target)}
                hrefLang={target.lang}
                aria-current={isCurrent ? "page" : undefined}
                onClick={() => {
                  if (!isCurrent) {
                    trackEvent("select_language", { lang: target.lang });
                  }
                }}
                className={`flex items-center justify-between gap-1 rounded px-2 py-1.5 text-sm transition-colors ${
                  isCurrent
                    ? "bg-red-50 text-red-600 font-semibold"
                    : "text-gray-700 hover:bg-gray-100"
                }`}
              >
                <span className="truncate">{target.langLabel}</span>
                {isCurrent && (
                  <Check className="w-3.5 h-3.5 shrink-0 text-red-500" />
                )}
              </a>
            );
          })}
        </nav>
      </PopoverContent>
    </Popover>
  );
}

export interface SeoContextBannerProps {
  page: SeoPageConfig;
}

export function SeoContextBanner({ page }: SeoContextBannerProps) {
  return (
    <section className="w-full bg-gray-50 border-b border-gray-200">
      <div className="max-w-7xl mx-auto px-4 py-3">
        <h1 className="text-xl sm:text-2xl font-bold text-gray-900">
          {page.h1}
        </h1>
        <p className="text-sm text-gray-600 mt-0.5">{page.subtitle}</p>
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

          <ol className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {page.guideSteps.map((step, index) => (
              <li
                key={step.title}
                className="bg-white border border-gray-200 rounded-lg p-5 shadow-sm flex flex-col gap-3"
              >
                <div className="flex items-center gap-3">
                  <span
                    aria-hidden="true"
                    className="w-7 h-7 rounded-full bg-red-600 text-white text-sm font-bold flex items-center justify-center shrink-0"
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

      <footer className="w-full bg-gray-50 border-t border-gray-200 py-6 px-4">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs text-gray-600">
          <p>
            Fake My Run — 100% free browser-based GPX, FIT &amp; Strava stats
            overlay generator.
          </p>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <a
              href="https://printmapstudio.com/gpx-map-maker/?utm_source=fakemyrun&utm_medium=referral&utm_campaign=footer_link"
              target="_blank"
              rel="noopener noreferrer"
              onClick={() =>
                trackEvent("click_printmaps_promo", { placement: "footer" })
              }
              className="inline-flex items-center min-h-7 text-gray-700 hover:text-red-600 font-medium"
            >
              Print Map Studio
            </a>
            <a
              href="https://github.com/yasoob/fake-my-run"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center min-h-7 text-gray-700 hover:text-red-600 font-medium"
            >
              Open Source on GitHub
            </a>
          </div>
        </div>
      </footer>
    </>
  );
}
