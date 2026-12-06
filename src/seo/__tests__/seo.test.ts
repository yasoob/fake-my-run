import { describe, expect, test } from "bun:test";
import {
  HOME_PAGE,
  LOCALE_PAGES,
  SEO_PAGES,
  SITE_ORIGIN,
  TOOL_PAGES,
  getCanonicalUrl,
  getHreflangLinks,
  getPagePath,
  resolveSeoPage,
} from "../pages";
import {
  PACE_DISTANCE_PRESETS,
  buildStandardSplits,
  calculateFromDistanceAndPace,
  calculateFromDistanceAndTime,
  parseTimeToSeconds,
  secondsToHms,
} from "../../lib/paceCalculator";

describe("SEO_PAGES registry", () => {
  test("contains all 13 routes with expected groupings and unique metadata", () => {
    expect(SEO_PAGES).toHaveLength(13);
    expect(HOME_PAGE).toBe(SEO_PAGES[0]);
    expect(HOME_PAGE.slug).toBe("");
    expect(HOME_PAGE.faqs).toHaveLength(18);
    expect(TOOL_PAGES).toHaveLength(6);
    expect(LOCALE_PAGES).toHaveLength(6);

    const ids = new Set(SEO_PAGES.map((p) => p.id));
    const slugs = new Set(SEO_PAGES.map((p) => p.slug));
    const titles = new Set(SEO_PAGES.map((p) => p.title));
    const descriptions = new Set(SEO_PAGES.map((p) => p.description));
    const h1s = new Set(SEO_PAGES.map((p) => p.h1));

    expect(ids.size).toBe(13);
    expect(slugs.size).toBe(13);
    expect(titles.size).toBe(13);
    expect(descriptions.size).toBe(13);
    expect(h1s.size).toBe(13);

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

  test("enforces bidirectional hreflang reciprocity for home-i18n and x-default", () => {
    const i18nPages = SEO_PAGES.filter((p) => p.hreflangGroup === "home-i18n");
    expect(i18nPages).toHaveLength(7);

    const expectedLangs = ["en", "id", "vi", "pt", "es", "fr", "de"];
    for (const page of i18nPages) {
      const links = getHreflangLinks(page);
      expect(links).toHaveLength(8);
      expect(links.map((l) => l.hreflang)).toEqual([
        ...expectedLangs,
        "x-default",
      ]);
      expect(links.find((l) => l.hreflang === "x-default")?.href).toBe(
        `${SITE_ORIGIN}/`
      );

      for (const target of i18nPages) {
        const forwardLink = links.find((l) => l.hreflang === target.lang);
        expect(forwardLink?.href).toBe(getCanonicalUrl(target));

        const reverseLinks = getHreflangLinks(target);
        const reverseLink = reverseLinks.find((l) => l.hreflang === page.lang);
        expect(reverseLink?.href).toBe(getCanonicalUrl(page));
      }
    }

    for (const toolPage of TOOL_PAGES) {
      expect(getHreflangLinks(toolPage)).toEqual([]);
    }
  });

  test("resolves paths cleanly with or without trailing slashes and .html suffixes", () => {
    expect(resolveSeoPage("/").id).toBe("home");
    expect(resolveSeoPage("/index.html").id).toBe("home");
    expect(resolveSeoPage("/fake-strava-bike").id).toBe("fake-strava-bike");
    expect(resolveSeoPage("/fake-strava-bike/").id).toBe("fake-strava-bike");
    expect(resolveSeoPage("/fake-strava-bike.html").id).toBe(
      "fake-strava-bike"
    );
    expect(resolveSeoPage("/fake-strava-bike/index.html").id).toBe(
      "fake-strava-bike"
    );
    expect(resolveSeoPage("/id/").id).toBe("locale-id");
    expect(resolveSeoPage("/vi").id).toBe("locale-vi");
    expect(resolveSeoPage("/does-not-exist/").id).toBe("home");

    expect(getPagePath(HOME_PAGE)).toBe("/");
    expect(getCanonicalUrl(HOME_PAGE)).toBe(`${SITE_ORIGIN}/`);
    const bikePage = resolveSeoPage("/fake-strava-bike");
    expect(getPagePath(bikePage)).toBe("/fake-strava-bike/");
    expect(getCanonicalUrl(bikePage)).toBe(
      `${SITE_ORIGIN}/fake-strava-bike/`
    );
  });
});

describe("paceCalculator", () => {
  test("exports expected standard race distance presets", () => {
    expect(PACE_DISTANCE_PRESETS.map((p) => [p.label, p.km])).toEqual([
      ["5K", 5],
      ["10K", 10],
      ["Half", 21.0975],
      ["Marathon", 42.195],
    ]);
  });

  test("parses and converts HMS values while clamping negatives to 0", () => {
    expect(parseTimeToSeconds(1, 2, 3)).toBe(3723);
    expect(parseTimeToSeconds(-2, 25, -10)).toBe(1500);
    expect(secondsToHms(3723)).toEqual({ hours: 1, minutes: 2, seconds: 3 });
    expect(secondsToHms(-50)).toEqual({ hours: 0, minutes: 0, seconds: 0 });
  });

  test("calculates 5K in 25:00 with exact pace, speed, and Finish split", () => {
    const result = calculateFromDistanceAndTime(5, 25 * 60);
    expect(result).not.toBeNull();
    if (!result) return;

    expect(result.distanceKm).toBe(5);
    expect(result.totalSeconds).toBe(1500);
    expect(result.paceMinPerKm).toBeCloseTo(5.0, 6);
    expect(result.speedKmh).toBeCloseTo(12.0, 6);
    expect(result.paceMinPerMile).toBeCloseTo(8.04672, 3);
    expect(result.speedMph).toBeCloseTo(7.45645, 3);

    expect(result.splits).toHaveLength(2);
    expect(result.splits[0]).toEqual({
      label: "1 km",
      distanceKm: 1,
      cumulativeSeconds: 300,
      formattedTime: "5:00",
    });
    expect(result.splits[result.splits.length - 1]).toEqual({
      label: "Finish",
      distanceKm: 5,
      cumulativeSeconds: 1500,
      formattedTime: "25:00",
    });
  });

  test("roundtrips calculateFromDistanceAndPace and builds full marathon splits", () => {
    const fromPace = calculateFromDistanceAndPace(42.195, 5.0);
    expect(fromPace).not.toBeNull();
    if (!fromPace) return;

    const roundtrip = calculateFromDistanceAndTime(
      fromPace.distanceKm,
      fromPace.totalSeconds
    );
    expect(roundtrip).not.toBeNull();
    expect(roundtrip?.paceMinPerKm).toBeCloseTo(5.0, 6);
    expect(roundtrip?.totalSeconds).toBeCloseTo(fromPace.totalSeconds, 6);

    const marathonSplits = buildStandardSplits(42.195, 5.0);
    expect(marathonSplits.map((s) => s.label)).toEqual([
      "1 km",
      "5K",
      "10K",
      "15K",
      "Half Marathon",
      "30K",
      "Finish",
    ]);
    expect(marathonSplits[marathonSplits.length - 1].distanceKm).toBe(42.195);
  });

  test("returns null for zero, negative, or non-finite inputs", () => {
    expect(calculateFromDistanceAndTime(0, 1500)).toBeNull();
    expect(calculateFromDistanceAndTime(-5, 1500)).toBeNull();
    expect(calculateFromDistanceAndTime(5, 0)).toBeNull();
    expect(calculateFromDistanceAndTime(5, -60)).toBeNull();
    expect(calculateFromDistanceAndTime(Number.NaN, 1500)).toBeNull();

    expect(calculateFromDistanceAndPace(0, 5)).toBeNull();
    expect(calculateFromDistanceAndPace(5, 0)).toBeNull();
    expect(calculateFromDistanceAndPace(5, -4)).toBeNull();
    expect(calculateFromDistanceAndPace(Number.POSITIVE_INFINITY, 5)).toBeNull();

    expect(buildStandardSplits(0, 5)).toEqual([]);
    expect(buildStandardSplits(5, 0)).toEqual([]);
  });
});
