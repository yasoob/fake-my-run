import { describe, expect, test } from "bun:test";
import {
  DEFAULT_PHOTO_DIM,
  MAX_PHOTO_DIM,
  MIN_PHOTO_DIM,
  OVERLAY_ACCENTS,
  computeCoverCrop,
  exportOverlayPngBlob,
  fitFontSize,
  getOverlayDimensions,
  projectRouteToBox,
  renderStatsOverlay,
  resolveVisibleAccent,
  sliceProjectedRoute,
  type OverlayRenderConfig,
} from "../overlayRenderer";

interface RecordedCall {
  method: string;
  args: unknown[];
  fillStyle?: unknown;
  strokeStyle?: unknown;
  shadowColor?: string;
  font?: string;
}

interface MockCanvasSetup {
  canvas: HTMLCanvasElement;
  calls: RecordedCall[];
  gradientStops: Array<[number, string]>;
}

function createMockCanvas(): MockCanvasSetup {
  const calls: RecordedCall[] = [];
  const gradientStops: Array<[number, string]> = [];

  const ctx = {
    fillStyle: "" as unknown,
    strokeStyle: "" as unknown,
    lineWidth: 1,
    lineCap: "butt",
    lineJoin: "miter",
    font: "",
    textAlign: "start",
    textBaseline: "alphabetic",
    shadowColor: "transparent",
    shadowBlur: 0,
    shadowOffsetX: 0,
    shadowOffsetY: 0,
    globalAlpha: 1,
    save() {
      calls.push({ method: "save", args: [] });
    },
    restore() {
      calls.push({ method: "restore", args: [] });
    },
    clearRect(...args: unknown[]) {
      calls.push({ method: "clearRect", args });
    },
    fillRect(...args: unknown[]) {
      calls.push({ method: "fillRect", args, fillStyle: this.fillStyle });
    },
    drawImage(...args: unknown[]) {
      calls.push({ method: "drawImage", args });
    },
    clip() {
      calls.push({ method: "clip", args: [] });
    },
    createLinearGradient(...args: unknown[]) {
      calls.push({ method: "createLinearGradient", args });
      return {
        addColorStop(offset: number, color: string) {
          gradientStops.push([offset, color]);
        },
      };
    },
    beginPath() {
      calls.push({ method: "beginPath", args: [] });
    },
    closePath() {
      calls.push({ method: "closePath", args: [] });
    },
    moveTo(...args: unknown[]) {
      calls.push({ method: "moveTo", args });
    },
    lineTo(...args: unknown[]) {
      calls.push({ method: "lineTo", args });
    },
    quadraticCurveTo(...args: unknown[]) {
      calls.push({ method: "quadraticCurveTo", args });
    },
    arc(...args: unknown[]) {
      calls.push({ method: "arc", args });
    },
    stroke() {
      calls.push({
        method: "stroke",
        args: [],
        strokeStyle: this.strokeStyle,
        shadowColor: this.shadowColor,
      });
    },
    fill() {
      calls.push({
        method: "fill",
        args: [],
        fillStyle: this.fillStyle,
      });
    },
    fillText(...args: unknown[]) {
      calls.push({
        method: "fillText",
        args,
        fillStyle: this.fillStyle,
        shadowColor: this.shadowColor,
        font: this.font,
      });
    },
    measureText(text: string) {
      const sizeMatch = /(\d+(?:\.\d+)?)px/.exec(this.font);
      const fontSize = sizeMatch ? Number.parseFloat(sizeMatch[1]) : 24;
      return { width: text.length * fontSize * 0.58 };
    },
  };

  const canvas = {
    width: 0,
    height: 0,
    getContext(type: string) {
      return type === "2d" ? ctx : null;
    },
    toBlob(callback: (blob: Blob | null) => void, type?: string) {
      callback(new Blob(["mock-png"], { type: type ?? "image/png" }));
    },
  } as unknown as HTMLCanvasElement;

  return { canvas, calls, gradientStops };
}

function createSampleConfig(
  overrides: Partial<OverlayRenderConfig> = {}
): OverlayRenderConfig {
  return {
    coords: [
      [-0.1278, 51.5074],
      [-0.1228, 51.5114],
      [-0.1178, 51.5094],
      [-0.1128, 51.5154],
    ],
    title: "Morning Thames Loop",
    sportLabel: "Run",
    distanceText: "10.02 km",
    durationText: "48:15",
    paceLabel: "Pace",
    paceText: "4:49 /km",
    elevationText: "124 m",
    dateText: "Oct 12, 2026",
    layout: "sticker",
    theme: "transparent",
    accent: OVERLAY_ACCENTS[0].color,
    showRoute: true,
    showTitle: true,
    showElevation: true,
    showDate: true,
    ...overrides,
  };
}

describe("getOverlayDimensions", () => {
  test("returns expected canvas dimensions for all layouts", () => {
    expect(getOverlayDimensions("sticker")).toEqual({ width: 1080, height: 1080 });
    expect(getOverlayDimensions("story")).toEqual({ width: 1080, height: 1920 });
    expect(getOverlayDimensions("square")).toEqual({ width: 1080, height: 1080 });
    expect(getOverlayDimensions("card")).toEqual({ width: 1080, height: 1080 });
  });
});

describe("computeCoverCrop", () => {
  test("center-crops landscape photo to square canvas", () => {
    expect(computeCoverCrop(2000, 1000, 1080, 1080)).toEqual({
      sx: 500,
      sy: 0,
      sw: 1000,
      sh: 1000,
    });
  });

  test("center-crops portrait photo to square canvas", () => {
    expect(computeCoverCrop(1000, 2000, 1080, 1080)).toEqual({
      sx: 0,
      sy: 500,
      sw: 1000,
      sh: 1000,
    });
  });

  test("center-crops square photo to 9:16 story canvas", () => {
    const crop = computeCoverCrop(1000, 1000, 1080, 1920);
    expect(crop.sx).toBeCloseTo(218.75, 5);
    expect(crop.sy).toBe(0);
    expect(crop.sw).toBeCloseTo(562.5, 5);
    expect(crop.sh).toBe(1000);
  });

  test("returns zero crop safely for invalid or zero dimensions", () => {
    expect(computeCoverCrop(0, 1000, 1080, 1080)).toEqual({
      sx: 0,
      sy: 0,
      sw: 0,
      sh: 0,
    });
    expect(computeCoverCrop(1000, -50, 1080, 1080)).toEqual({
      sx: 0,
      sy: 0,
      sw: 0,
      sh: 0,
    });
    expect(computeCoverCrop(1000, 1000, 0, 1080)).toEqual({
      sx: 0,
      sy: 0,
      sw: 0,
      sh: 0,
    });
    expect(computeCoverCrop(Number.NaN, 1000, 1080, 1080)).toEqual({
      sx: 0,
      sy: 0,
      sw: 0,
      sh: 0,
    });
  });
});

describe("projectRouteToBox", () => {
  test("preserves aspect ratio with cos(lat) scaling at high latitudes (London 51.5°N)", () => {
    const londonLat = 51.5;
    const delta = 0.02;
    const coords: [number, number][] = [
      [-0.1, londonLat],
      [-0.1 + delta, londonLat],
      [-0.1 + delta, londonLat + delta],
      [-0.1, londonLat + delta],
    ];

    const box = { x: 100, y: 200, width: 600, height: 600, padding: 20 };
    const projected = projectRouteToBox(coords, box);

    const xs = projected.map((p) => p.x);
    const ys = projected.map((p) => p.y);
    const projectedWidth = Math.max(...xs) - Math.min(...xs);
    const projectedHeight = Math.max(...ys) - Math.min(...ys);
    const expectedRatio = Math.cos(((londonLat + delta / 2) * Math.PI) / 180);

    expect(projectedWidth / projectedHeight).toBeCloseTo(expectedRatio, 3);
    // North (higher latitude) projects above south (smaller canvas y)
    expect(projected[2].y).toBeLessThan(projected[0].y);
    // East (higher longitude) projects to the right of west (larger canvas x)
    expect(projected[1].x).toBeGreaterThan(projected[0].x);
  });

  test("keeps all projected points within padded box bounds", () => {
    const coords: [number, number][] = [
      [-122.45, 37.76],
      [-122.43, 37.78],
      [-122.41, 37.77],
      [-122.39, 37.81],
    ];
    const box = { x: 50, y: 120, width: 500, height: 320, padding: 24 };
    const projected = projectRouteToBox(coords, box);

    expect(projected).toHaveLength(coords.length);
    for (const point of projected) {
      expect(Number.isFinite(point.x)).toBe(true);
      expect(Number.isFinite(point.y)).toBe(true);
      expect(point.x).toBeGreaterThanOrEqual(box.x + box.padding - 1e-9);
      expect(point.x).toBeLessThanOrEqual(box.x + box.width - box.padding + 1e-9);
      expect(point.y).toBeGreaterThanOrEqual(box.y + box.padding - 1e-9);
      expect(point.y).toBeLessThanOrEqual(box.y + box.height - box.padding + 1e-9);
    }
  });

  test("handles empty, single-point, identical, and collinear inputs without NaN or Infinity", () => {
    const box = { x: 10, y: 20, width: 400, height: 300, padding: 15 };

    expect(projectRouteToBox([], box)).toEqual([]);

    const single = projectRouteToBox([[-0.12, 51.5]], box);
    expect(single).toEqual([{ x: 210, y: 170 }]);

    const identical = projectRouteToBox(
      [
        [-0.12, 51.5],
        [-0.12, 51.5],
        [-0.12, 51.5],
      ],
      box
    );
    expect(identical).toEqual([
      { x: 210, y: 170 },
      { x: 210, y: 170 },
      { x: 210, y: 170 },
    ]);

    const vertical = projectRouteToBox(
      [
        [-0.12, 51.5],
        [-0.12, 51.52],
      ],
      box
    );
    for (const p of vertical) {
      expect(Number.isFinite(p.x)).toBe(true);
      expect(Number.isFinite(p.y)).toBe(true);
      expect(p.x).toBeCloseTo(210, 5);
    }

    const horizontal = projectRouteToBox(
      [
        [-0.12, 51.5],
        [-0.1, 51.5],
      ],
      box
    );
    for (const p of horizontal) {
      expect(Number.isFinite(p.x)).toBe(true);
      expect(Number.isFinite(p.y)).toBe(true);
      expect(p.y).toBeCloseTo(170, 5);
    }
  });
});

describe("renderStatsOverlay", () => {
  test("transparent theme clears canvas with clearRect and never calls fillRect", () => {
    const { canvas, calls } = createMockCanvas();
    renderStatsOverlay(canvas, createSampleConfig({ theme: "transparent" }));

    expect(canvas.width).toBe(1080);
    expect(canvas.height).toBe(1080);

    const clearRectCalls = calls.filter((c) => c.method === "clearRect");
    const fillRectCalls = calls.filter((c) => c.method === "fillRect");
    expect(clearRectCalls).toHaveLength(1);
    expect(clearRectCalls[0].args).toEqual([0, 0, 1080, 1080]);
    expect(fillRectCalls).toHaveLength(0);

    const distanceCall = calls.find(
      (c) => c.method === "fillText" && c.args[0] === "10.02 km"
    );
    expect(distanceCall?.fillStyle).toBe("#FFFFFF");
    expect(distanceCall?.shadowColor).toBe("rgba(0, 0, 0, 0.45)");
  });

  test("transparent theme switches to dark ink typography when accent is #111827", () => {
    const { canvas, calls } = createMockCanvas();
    renderStatsOverlay(
      canvas,
      createSampleConfig({ theme: "transparent", accent: "#111827" })
    );

    const distanceCall = calls.find(
      (c) => c.method === "fillText" && c.args[0] === "10.02 km"
    );
    expect(distanceCall?.fillStyle).toBe("#111827");
    expect(distanceCall?.shadowColor).toContain("255, 255, 255");
  });

  test("dark and light themes render background fill via fillRect and linear gradient", () => {
    for (const theme of ["dark", "light"] as const) {
      const { canvas, calls, gradientStops } = createMockCanvas();
      renderStatsOverlay(canvas, createSampleConfig({ theme, layout: "story" }));

      expect(canvas.width).toBe(1080);
      expect(canvas.height).toBe(1920);

      const fillRectCalls = calls.filter((c) => c.method === "fillRect");
      expect(fillRectCalls.length).toBeGreaterThanOrEqual(1);
      expect(fillRectCalls[0].args).toEqual([0, 0, 1080, 1920]);
      expect(gradientStops.length).toBeGreaterThanOrEqual(2);
    }
  });

  test("draws route path when showRoute is true with >=2 points and skips when false", () => {
    const withRoute = createMockCanvas();
    renderStatsOverlay(
      withRoute.canvas,
      createSampleConfig({ theme: "transparent", showRoute: true })
    );
    expect(withRoute.calls.some((c) => c.method === "moveTo")).toBe(true);
    expect(withRoute.calls.some((c) => c.method === "lineTo")).toBe(true);
    expect(withRoute.calls.some((c) => c.method === "stroke")).toBe(true);

    const withoutRoute = createMockCanvas();
    renderStatsOverlay(
      withoutRoute.canvas,
      createSampleConfig({ theme: "transparent", showRoute: false })
    );
    expect(withoutRoute.calls.some((c) => c.method === "moveTo")).toBe(false);
    expect(withoutRoute.calls.some((c) => c.method === "lineTo")).toBe(false);
    expect(withoutRoute.calls.some((c) => c.method === "stroke")).toBe(false);

    const tooFewPoints = createMockCanvas();
    renderStatsOverlay(
      tooFewPoints.canvas,
      createSampleConfig({
        theme: "transparent",
        showRoute: true,
        coords: [[-0.1278, 51.5074]],
      })
    );
    expect(tooFewPoints.calls.some((c) => c.method === "moveTo")).toBe(false);
    expect(tooFewPoints.calls.some((c) => c.method === "lineTo")).toBe(false);
    expect(tooFewPoints.calls.some((c) => c.method === "stroke")).toBe(false);
  });

  test("renders all enabled stats via fillText and respects optional toggles across layouts", () => {
    for (const layout of ["sticker", "story", "square"] as const) {
      const enabled = createMockCanvas();
      const config = createSampleConfig({
        layout,
        showElevation: true,
        showTitle: true,
        showDate: true,
      });
      renderStatsOverlay(enabled.canvas, config);

      const renderedTexts = enabled.calls
        .filter((c) => c.method === "fillText")
        .map((c) => String(c.args[0]));

      expect(renderedTexts).toContain(config.distanceText);
      expect(renderedTexts).toContain(config.durationText);
      expect(renderedTexts).toContain(config.paceText);
      expect(renderedTexts).toContain(config.elevationText);
      expect(renderedTexts).toContain(config.title);
      expect(
        renderedTexts.some((t) => t.includes(config.dateText.toUpperCase()))
      ).toBe(true);

      const minimal = createMockCanvas();
      renderStatsOverlay(
        minimal.canvas,
        createSampleConfig({
          layout,
          showElevation: false,
          showTitle: false,
          showDate: false,
        })
      );

      const minimalTexts = minimal.calls
        .filter((c) => c.method === "fillText")
        .map((c) => String(c.args[0]));

      expect(minimalTexts).toContain(config.distanceText);
      expect(minimalTexts).toContain(config.durationText);
      expect(minimalTexts).toContain(config.paceText);
      expect(minimalTexts).not.toContain(config.elevationText);
      expect(minimalTexts).not.toContain(config.title);
      expect(
        minimalTexts.some((t) => t.includes(config.dateText.toUpperCase()))
      ).toBe(false);
    }
  });

  test("photo theme draws cover-cropped backgroundImage with clamped scrim and white text", () => {
    const { canvas, calls } = createMockCanvas();
    const mockImageSource = { tag: "mock-photo" } as unknown as CanvasImageSource;

    renderStatsOverlay(
      canvas,
      createSampleConfig({
        layout: "story",
        theme: "photo",
        accent: "#111827",
        backgroundImage: { source: mockImageSource, width: 2000, height: 1000 },
        photoDim: 0.9,
      })
    );

    const drawImageCall = calls.find((c) => c.method === "drawImage");
    expect(drawImageCall).toBeDefined();
    expect(drawImageCall?.args[0]).toBe(mockImageSource);
    const expectedCrop = computeCoverCrop(2000, 1000, 1080, 1920);
    expect(drawImageCall?.args.slice(1)).toEqual([
      expectedCrop.sx,
      expectedCrop.sy,
      expectedCrop.sw,
      expectedCrop.sh,
      0,
      0,
      1080,
      1920,
    ]);

    const scrimCall = calls.find(
      (c) => c.method === "fillRect" && c.fillStyle === "rgba(0, 0, 0, 0.75)"
    );
    expect(scrimCall?.args).toEqual([0, 0, 1080, 1920]);

    const distanceCall = calls.find(
      (c) => c.method === "fillText" && c.args[0] === "10.02 km"
    );
    expect(distanceCall?.fillStyle).toBe("#FFFFFF");
  });

  test("photo theme falls back to dark slate placeholder gradient without a backgroundImage", () => {
    const { canvas, calls, gradientStops } = createMockCanvas();
    renderStatsOverlay(
      canvas,
      createSampleConfig({
        layout: "sticker",
        theme: "photo",
        backgroundImage: null,
      })
    );

    expect(calls.some((c) => c.method === "drawImage")).toBe(false);
    expect(calls.some((c) => c.method === "fillRect")).toBe(true);
    expect(gradientStops).toContainEqual([0, "#1f2937"]);
    expect(gradientStops).toContainEqual([1, "#0f172a"]);
  });

  test("feed card layout renders all enabled stats and route silhouette on light and photo themes", () => {
    const mockImageSource = { tag: "card-photo" } as unknown as CanvasImageSource;

    for (const theme of ["light", "photo"] as const) {
      const { canvas, calls } = createMockCanvas();
      const config = createSampleConfig({
        layout: "card",
        theme,
        backgroundImage:
          theme === "photo"
            ? { source: mockImageSource, width: 1600, height: 1200 }
            : null,
        photoDim: 0.35,
      });
      renderStatsOverlay(canvas, config);

      expect(canvas.width).toBe(1080);
      expect(canvas.height).toBe(1080);

      const renderedTexts = calls
        .filter((c) => c.method === "fillText")
        .map((c) => String(c.args[0]));

      expect(renderedTexts).toContain(config.distanceText);
      expect(renderedTexts).toContain(config.durationText);
      expect(renderedTexts).toContain(config.paceText);
      expect(renderedTexts).toContain(config.elevationText);
      expect(renderedTexts).toContain(config.title);
      expect(
        renderedTexts.some((t) => t.includes(config.dateText.toUpperCase()))
      ).toBe(true);
      expect(calls.some((c) => c.method === "moveTo")).toBe(true);
      expect(calls.some((c) => c.method === "lineTo")).toBe(true);
      expect(calls.some((c) => c.method === "stroke")).toBe(true);

      if (theme === "photo") {
        expect(calls.some((c) => c.method === "drawImage")).toBe(true);
        expect(
          calls.some(
            (c) =>
              c.method === "fill" && c.fillStyle === "rgba(15, 23, 42, 0.78)"
          )
        ).toBe(true);
      }
    }
  });

  test("4-metric Feed Card shrinks font cleanly instead of truncating long values with ellipsis", () => {
    const mockImageSource = { tag: "card-photo" } as unknown as CanvasImageSource;
    const longValues = {
      distanceText: "100.00 km",
      paceLabel: "Avg Speed",
      paceText: "25.8 km/h",
      durationText: "12:00 /km",
      elevationText: "1,250 m",
    };

    for (const theme of ["light", "photo"] as const) {
      const { canvas, calls } = createMockCanvas();
      renderStatsOverlay(
        canvas,
        createSampleConfig({
          layout: "card",
          theme,
          ...longValues,
          backgroundImage:
            theme === "photo"
              ? { source: mockImageSource, width: 1600, height: 1200 }
              : null,
        })
      );

      const textCalls = calls.filter((c) => c.method === "fillText");
      const renderedTexts = textCalls.map((c) => String(c.args[0]));

      for (const expectedValue of [
        longValues.distanceText,
        longValues.paceText,
        longValues.durationText,
        longValues.elevationText,
      ]) {
        expect(renderedTexts).toContain(expectedValue);
        const call = textCalls.find((c) => c.args[0] === expectedValue);
        expect(call?.args[0]).not.toContain("…");
        const sizeMatch = /(\d+(?:\.\d+)?)px/.exec(call?.font ?? "");
        const renderedSize = sizeMatch ? Number.parseFloat(sizeMatch[1]) : 0;
        const maxSize = theme === "photo" ? 30 : 42;
        expect(renderedSize).toBeGreaterThanOrEqual(16);
        expect(renderedSize).toBeLessThan(maxSize);
      }
    }

    const { canvas } = createMockCanvas();
    const ctx = canvas.getContext("2d")!;
    expect(fitFontSize(ctx, "100.00 km", 800, 42, 16, 150)).toBeLessThan(42);
    expect(fitFontSize(ctx, "100.00 km", 800, 42, 16, 150)).toBeGreaterThanOrEqual(16);
  });

  test("resolves contrast-safe accents and kicker colors for Light+#FFFFFF, Dark+#111827, and Photo+#111827", () => {
    expect(resolveVisibleAccent("light", "#FFFFFF")).toBe("#111827");
    expect(resolveVisibleAccent("dark", "#111827")).toBe("#FC4C02");
    expect(resolveVisibleAccent("photo", "#111827")).toBe("#FC4C02");
    expect(resolveVisibleAccent("transparent", "#111827")).toBe("#111827");

    const mockImageSource = { tag: "photo" } as unknown as CanvasImageSource;
    const cases: Array<{
      theme: "light" | "dark" | "photo";
      accent: string;
      forbiddenColors: string[];
      expectedRouteStroke: string;
    }> = [
      {
        theme: "light",
        accent: "#FFFFFF",
        forbiddenColors: ["#ffffff", "#f3f4f6"],
        expectedRouteStroke: "#111827",
      },
      {
        theme: "dark",
        accent: "#111827",
        forbiddenColors: ["#111827", "#18181b", "#09090b"],
        expectedRouteStroke: "#FC4C02",
      },
      {
        theme: "photo",
        accent: "#111827",
        forbiddenColors: ["#111827"],
        expectedRouteStroke: "#FC4C02",
      },
    ];

    for (const c of cases) {
      for (const layout of ["sticker", "card"] as const) {
        const { canvas, calls } = createMockCanvas();
        renderStatsOverlay(
          canvas,
          createSampleConfig({
            layout,
            theme: c.theme,
            accent: c.accent,
            backgroundImage:
              c.theme === "photo"
                ? { source: mockImageSource, width: 1600, height: 1200 }
                : null,
          })
        );

        const kickerCall = calls.find(
          (call) =>
            call.method === "fillText" &&
            String(call.args[0]).includes("RUN")
        );
        expect(kickerCall).toBeDefined();
        expect(c.forbiddenColors).not.toContain(
          String(kickerCall?.fillStyle).toLowerCase()
        );

        const routeStrokes = calls
          .filter((call) => call.method === "stroke")
          .map((call) => String(call.strokeStyle));
        expect(routeStrokes).toContain(c.expectedRouteStroke);
        expect(
          routeStrokes.some((s) => c.forbiddenColors.includes(s.toLowerCase()))
        ).toBe(false);
      }
    }
  });

  test("photo theme clamps photoDim to [MIN_PHOTO_DIM, MAX_PHOTO_DIM] and draws dual top/bottom readability scrims", () => {
    const mockImageSource = { tag: "bright-photo" } as unknown as CanvasImageSource;

    expect(MIN_PHOTO_DIM).toBe(0.35);
    expect(MAX_PHOTO_DIM).toBe(0.75);
    expect(DEFAULT_PHOTO_DIM).toBe(0.45);

    const low = createMockCanvas();
    renderStatsOverlay(
      low.canvas,
      createSampleConfig({
        layout: "story",
        theme: "photo",
        backgroundImage: { source: mockImageSource, width: 1080, height: 1920 },
        photoDim: 0,
      })
    );
    expect(
      low.calls.some(
        (c) => c.method === "fillRect" && c.fillStyle === "rgba(0, 0, 0, 0.35)"
      )
    ).toBe(true);

    const gradients = low.calls.filter(
      (c) => c.method === "createLinearGradient"
    );
    expect(gradients).toHaveLength(2);
    expect(gradients[0].args).toEqual([0, 0, 0, 1920 * 0.5]);
    expect(gradients[1].args).toEqual([0, 1920 * 0.5, 0, 1920]);
    expect(low.gradientStops).toContainEqual([0, "rgba(0, 0, 0, 0.48)"]);
    expect(low.gradientStops).toContainEqual([1, "rgba(0, 0, 0, 0.56)"]);
    expect(
      low.calls.some(
        (c) =>
          c.method === "stroke" && c.strokeStyle === "rgba(0, 0, 0, 0.72)"
      )
    ).toBe(true);

    const high = createMockCanvas();
    renderStatsOverlay(
      high.canvas,
      createSampleConfig({
        layout: "story",
        theme: "photo",
        backgroundImage: { source: mockImageSource, width: 1080, height: 1920 },
        photoDim: 0.95,
      })
    );
    expect(
      high.calls.some(
        (c) => c.method === "fillRect" && c.fillStyle === "rgba(0, 0, 0, 0.75)"
      )
    ).toBe(true);

    const defaultDim = createMockCanvas();
    renderStatsOverlay(
      defaultDim.canvas,
      createSampleConfig({
        layout: "story",
        theme: "photo",
        backgroundImage: { source: mockImageSource, width: 1080, height: 1920 },
        photoDim: undefined,
      })
    );
    expect(
      defaultDim.calls.some(
        (c) => c.method === "fillRect" && c.fillStyle === "rgba(0, 0, 0, 0.45)"
      )
    ).toBe(true);
  });

  test("stats-only Feed Card (coords: []) renders each metric value exactly once without duplicate echo", () => {
    const mockImageSource = { tag: "card-photo" } as unknown as CanvasImageSource;

    for (const theme of ["light", "dark", "transparent", "photo"] as const) {
      const { canvas, calls } = createMockCanvas();
      const config = createSampleConfig({
        layout: "card",
        theme,
        coords: [],
        showRoute: true,
        backgroundImage:
          theme === "photo"
            ? { source: mockImageSource, width: 1600, height: 1200 }
            : null,
      });
      renderStatsOverlay(canvas, config);

      const renderedTexts = calls
        .filter((c) => c.method === "fillText")
        .map((c) => String(c.args[0]));

      for (const value of [
        config.distanceText,
        config.paceText,
        config.durationText,
        config.elevationText,
      ]) {
        const occurrences = renderedTexts.filter((t) => t === value);
        expect(occurrences).toHaveLength(1);
      }

      // No duplicate sport+pace subline echo
      expect(
        renderedTexts.some(
          (t) => t.includes(config.sportLabel) && t.includes(config.paceText)
        )
      ).toBe(false);
    }
  });
});

describe("sliceProjectedRoute", () => {
  test("handles empty, single-point, and boundary progress values", () => {
    expect(sliceProjectedRoute([], 0.5)).toEqual([]);

    const single = [{ x: 10, y: 20 }];
    expect(sliceProjectedRoute(single, 0)).toEqual(single);
    expect(sliceProjectedRoute(single, 0.5)).toEqual(single);
    expect(sliceProjectedRoute(single, 1)).toEqual(single);

    const line = [
      { x: 0, y: 0 },
      { x: 100, y: 0 },
    ];
    expect(sliceProjectedRoute(line, 0)).toEqual([{ x: 0, y: 0 }]);
    expect(sliceProjectedRoute(line, -0.5)).toEqual([{ x: 0, y: 0 }]);

    const full = sliceProjectedRoute(line, 1);
    expect(full).toEqual(line);
    expect(full).not.toBe(line);
    expect(sliceProjectedRoute(line, 1.5)).toEqual(line);
  });

  test("interpolates exact vertices and partial tips along multi-segment routes", () => {
    // 2 segments of length 100 each (total length = 200)
    const route = [
      { x: 0, y: 0 },
      { x: 100, y: 0 },
      { x: 100, y: 100 },
    ];

    expect(sliceProjectedRoute(route, 0.25)).toEqual([
      { x: 0, y: 0 },
      { x: 50, y: 0 },
    ]);

    expect(sliceProjectedRoute(route, 0.5)).toEqual([
      { x: 0, y: 0 },
      { x: 100, y: 0 },
    ]);

    expect(sliceProjectedRoute(route, 0.75)).toEqual([
      { x: 0, y: 0 },
      { x: 100, y: 0 },
      { x: 100, y: 50 },
    ]);
  });

  test("handles degenerate zero-length routes and duplicate vertices safely", () => {
    const collapsed = [
      { x: 42, y: 42 },
      { x: 42, y: 42 },
      { x: 42, y: 42 },
    ];
    expect(sliceProjectedRoute(collapsed, 0.5)).toEqual([{ x: 42, y: 42 }]);

    const withDuplicate = [
      { x: 0, y: 0 },
      { x: 0, y: 0 },
      { x: 100, y: 0 },
    ];
    expect(sliceProjectedRoute(withDuplicate, 0.5)).toEqual([
      { x: 0, y: 0 },
      { x: 50, y: 0 },
    ]);
  });
});

describe("renderStatsOverlay routeProgress", () => {
  test("produces identical canvas calls when routeProgress is omitted vs 1", () => {
    for (const layout of ["sticker", "story", "square", "card"] as const) {
      const omitted = createMockCanvas();
      const full = createMockCanvas();

      renderStatsOverlay(
        omitted.canvas,
        createSampleConfig({ layout, theme: "dark" })
      );
      renderStatsOverlay(
        full.canvas,
        createSampleConfig({ layout, theme: "dark", routeProgress: 1 })
      );

      const normalizeCalls = (calls: typeof omitted.calls) =>
        calls.map(({ fillStyle, ...rest }) => ({
          ...rest,
          fillStyle:
            typeof fillStyle === "object" && fillStyle !== null
              ? "[gradient]"
              : fillStyle,
        }));

      expect(normalizeCalls(full.calls)).toEqual(normalizeCalls(omitted.calls));
      expect(full.gradientStops).toEqual(omitted.gradientStops);
    }
  });

  test("renders ghost guide, active trace, and moving runner beacon for partial routeProgress", () => {
    const darkPartial = createMockCanvas();
    renderStatsOverlay(
      darkPartial.canvas,
      createSampleConfig({
        layout: "sticker",
        theme: "dark",
        accent: "#FC4C02",
        routeProgress: 0.5,
      })
    );

    const darkStrokes = darkPartial.calls.filter((c) => c.method === "stroke");
    expect(
      darkStrokes.some((c) => c.strokeStyle === "rgba(255, 255, 255, 0.18)")
    ).toBe(true);
    expect(darkStrokes.some((c) => c.strokeStyle === "#FC4C02")).toBe(true);

    const darkFills = darkPartial.calls.filter((c) => c.method === "fill");
    expect(
      darkFills.some((c) => c.fillStyle === "rgba(252, 76, 2, 0.3)")
    ).toBe(true);
    // Start dot + 3 beacon circles (outer halo, contrast ring, core dot)
    const darkArcs = darkPartial.calls.filter((c) => c.method === "arc");
    expect(darkArcs).toHaveLength(4);

    const lightPartial = createMockCanvas();
    renderStatsOverlay(
      lightPartial.canvas,
      createSampleConfig({
        layout: "card",
        theme: "light",
        accent: "#FC4C02",
        routeProgress: 0.5,
      })
    );
    expect(
      lightPartial.calls.some(
        (c) =>
          c.method === "stroke" && c.strokeStyle === "rgba(17, 24, 39, 0.14)"
      )
    ).toBe(true);
  });

  test("handles routeProgress: 0 with ghost guide and beacon at start across all layouts", () => {
    for (const layout of ["sticker", "story", "square", "card"] as const) {
      const setup = createMockCanvas();
      renderStatsOverlay(
        setup.canvas,
        createSampleConfig({
          layout,
          theme: "dark",
          accent: "#FC4C02",
          routeProgress: 0,
        })
      );

      expect(
        setup.calls.some(
          (c) =>
            c.method === "stroke" &&
            c.strokeStyle === "rgba(255, 255, 255, 0.18)"
        )
      ).toBe(true);
      expect(
        setup.calls.some(
          (c) => c.method === "fill" && c.fillStyle === "rgba(252, 76, 2, 0.3)"
        )
      ).toBe(true);
    }
  });
});

describe("exportOverlayPngBlob", () => {
  test("resolves with PNG blob from canvas.toBlob", async () => {
    const { canvas } = createMockCanvas();
    const blob = await exportOverlayPngBlob(canvas);
    expect(blob).toBeInstanceOf(Blob);
    expect(blob.type).toBe("image/png");
  });

  test("rejects when canvas.toBlob returns null", async () => {
    const nullCanvas = {
      toBlob(cb: (blob: Blob | null) => void) {
        cb(null);
      },
    } as unknown as HTMLCanvasElement;

    await expect(exportOverlayPngBlob(nullCanvas)).rejects.toThrow(
      "Failed to export overlay PNG blob."
    );
  });
});
