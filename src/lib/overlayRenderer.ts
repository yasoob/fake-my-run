export type OverlayLayout = "sticker" | "story" | "square" | "card";
export type OverlayTheme = "transparent" | "dark" | "light" | "photo";

export interface OverlayAccentPreset {
  id: string;
  label: string;
  color: string;
}

export interface OverlayBackgroundImage {
  source: CanvasImageSource;
  width: number;
  height: number;
}

export interface CoverCropRect {
  sx: number;
  sy: number;
  sw: number;
  sh: number;
}

export const OVERLAY_ACCENTS: OverlayAccentPreset[] = [
  { id: "strava-orange", label: "Strava Orange", color: "#FC4C02" },
  { id: "white", label: "Pure White", color: "#FFFFFF" },
  { id: "brand-red", label: "Run Red", color: "#FB2C36" },
  { id: "ink", label: "Ink Black", color: "#111827" },
];

export interface OverlayRenderConfig {
  coords: [number, number][];
  title: string;
  sportLabel: string;
  distanceText: string;
  durationText: string;
  paceLabel: string;
  paceText: string;
  elevationText: string;
  dateText: string;
  layout: OverlayLayout;
  theme: OverlayTheme;
  accent: string;
  showRoute: boolean;
  showTitle: boolean;
  showElevation: boolean;
  showDate: boolean;
  backgroundImage?: OverlayBackgroundImage | null;
  photoDim?: number;
}

export interface CanvasDimensions {
  width: number;
  height: number;
}

export interface ProjectedPoint {
  x: number;
  y: number;
}

export interface RouteBox {
  x: number;
  y: number;
  width: number;
  height: number;
  padding?: number;
}

interface ThemePalette {
  primaryText: string;
  labelText: string;
  metaText: string;
  dividerColor: string;
  shadowColor: string;
  shadowBlur: number;
  shadowOffsetY: number;
  routeShadowColor: string;
  routeShadowBlur: number;
  routeShadowOffsetY: number;
  markerContrast: string;
}

interface MetricItem {
  label: string;
  value: string;
}

const FONT_FAMILY =
  '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif';

const INK_HEX = "#111827";
const WHITE_HEX = "#ffffff";

const DEFAULT_PHOTO_DIM = 0.35;
const MAX_PHOTO_DIM = 0.75;

export function getOverlayDimensions(layout: OverlayLayout): CanvasDimensions {
  switch (layout) {
    case "story":
      return { width: 1080, height: 1920 };
    case "card":
    case "square":
      return { width: 1080, height: 1080 };
    case "sticker":
    default:
      return { width: 1080, height: 1080 };
  }
}

export function computeCoverCrop(
  srcWidth: number,
  srcHeight: number,
  dstWidth: number,
  dstHeight: number
): CoverCropRect {
  if (
    !Number.isFinite(srcWidth) ||
    !Number.isFinite(srcHeight) ||
    !Number.isFinite(dstWidth) ||
    !Number.isFinite(dstHeight) ||
    srcWidth <= 0 ||
    srcHeight <= 0 ||
    dstWidth <= 0 ||
    dstHeight <= 0
  ) {
    return { sx: 0, sy: 0, sw: 0, sh: 0 };
  }

  const srcAspect = srcWidth / srcHeight;
  const dstAspect = dstWidth / dstHeight;

  if (srcAspect > dstAspect) {
    const sw = srcHeight * dstAspect;
    return {
      sx: (srcWidth - sw) / 2,
      sy: 0,
      sw,
      sh: srcHeight,
    };
  }

  const sh = srcWidth / dstAspect;
  return {
    sx: 0,
    sy: (srcHeight - sh) / 2,
    sw: srcWidth,
    sh,
  };
}

export function projectRouteToBox(
  coords: [number, number][],
  box: RouteBox
): ProjectedPoint[] {
  if (coords.length === 0) {
    return [];
  }

  const padding = Math.max(0, box.padding ?? 0);
  const innerWidth = Math.max(0, box.width - padding * 2);
  const innerHeight = Math.max(0, box.height - padding * 2);
  const centerX = box.x + box.width / 2;
  const centerY = box.y + box.height / 2;

  if (coords.length === 1 || innerWidth === 0 || innerHeight === 0) {
    return coords.map(() => ({ x: centerX, y: centerY }));
  }

  let minLat = Infinity;
  let maxLat = -Infinity;
  for (const [, lat] of coords) {
    if (lat < minLat) minLat = lat;
    if (lat > maxLat) maxLat = lat;
  }

  const midLat = (minLat + maxLat) / 2;
  const cosLat = Math.max(Math.cos((midLat * Math.PI) / 180), 1e-6);

  let minPx = Infinity;
  let maxPx = -Infinity;
  let minPy = Infinity;
  let maxPy = -Infinity;

  const planar: ProjectedPoint[] = coords.map(([lng, lat]) => {
    const px = lng * cosLat;
    const py = -lat;
    if (px < minPx) minPx = px;
    if (px > maxPx) maxPx = px;
    if (py < minPy) minPy = py;
    if (py > maxPy) maxPy = py;
    return { x: px, y: py };
  });

  const spanX = maxPx - minPx;
  const spanY = maxPy - minPy;

  if (spanX === 0 && spanY === 0) {
    return coords.map(() => ({ x: centerX, y: centerY }));
  }

  let scale: number;
  if (spanX === 0) {
    scale = innerHeight / spanY;
  } else if (spanY === 0) {
    scale = innerWidth / spanX;
  } else {
    scale = Math.min(innerWidth / spanX, innerHeight / spanY);
  }

  const scaledWidth = spanX * scale;
  const scaledHeight = spanY * scale;
  const offsetX = box.x + padding + (innerWidth - scaledWidth) / 2;
  const offsetY = box.y + padding + (innerHeight - scaledHeight) / 2;

  return planar.map(({ x, y }) => ({
    x: offsetX + (x - minPx) * scale,
    y: offsetY + (y - minPy) * scale,
  }));
}

function normalizeHex(color: string): string {
  return color.trim().toLowerCase();
}

function hexToRgba(hex: string, alpha: number): string {
  const cleaned = hex.trim().replace(/^#/, "");
  if (cleaned.length !== 6) {
    return `rgba(252, 76, 2, ${alpha})`;
  }
  const r = Number.parseInt(cleaned.slice(0, 2), 16);
  const g = Number.parseInt(cleaned.slice(2, 4), 16);
  const b = Number.parseInt(cleaned.slice(4, 6), 16);
  if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) {
    return `rgba(252, 76, 2, ${alpha})`;
  }
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function resolvePalette(theme: OverlayTheme, accent: string): ThemePalette {
  const normalizedAccent = normalizeHex(accent);

  if (theme === "transparent") {
    if (normalizedAccent === INK_HEX) {
      return {
        primaryText: "#111827",
        labelText: "rgba(17, 24, 39, 0.72)",
        metaText: "rgba(17, 24, 39, 0.8)",
        dividerColor: "rgba(17, 24, 39, 0.22)",
        shadowColor: "rgba(255, 255, 255, 0.7)",
        shadowBlur: 14,
        shadowOffsetY: 2,
        routeShadowColor: "rgba(255, 255, 255, 0.7)",
        routeShadowBlur: 12,
        routeShadowOffsetY: 2,
        markerContrast: "#FFFFFF",
      };
    }

    return {
      primaryText: "#FFFFFF",
      labelText: "rgba(255, 255, 255, 0.78)",
      metaText: "rgba(255, 255, 255, 0.88)",
      dividerColor: "rgba(255, 255, 255, 0.28)",
      shadowColor: "rgba(0, 0, 0, 0.45)",
      shadowBlur: 16,
      shadowOffsetY: 3,
      routeShadowColor: "rgba(0, 0, 0, 0.45)",
      routeShadowBlur: 14,
      routeShadowOffsetY: 3,
      markerContrast: "#111827",
    };
  }

  if (theme === "photo") {
    const darkAccent = normalizedAccent === INK_HEX;
    return {
      primaryText: "#FFFFFF",
      labelText: "rgba(255, 255, 255, 0.8)",
      metaText: "rgba(255, 255, 255, 0.9)",
      dividerColor: "rgba(255, 255, 255, 0.28)",
      shadowColor: "rgba(0, 0, 0, 0.55)",
      shadowBlur: 18,
      shadowOffsetY: 3,
      routeShadowColor: darkAccent
        ? "rgba(255, 255, 255, 0.4)"
        : "rgba(0, 0, 0, 0.5)",
      routeShadowBlur: darkAccent ? 12 : 14,
      routeShadowOffsetY: darkAccent ? 0 : 3,
      markerContrast: "#111827",
    };
  }

  if (theme === "dark") {
    const darkAccent = normalizedAccent === INK_HEX;
    return {
      primaryText: "#FFFFFF",
      labelText: "#9CA3AF",
      metaText: "#D1D5DB",
      dividerColor: "rgba(255, 255, 255, 0.12)",
      shadowColor: "transparent",
      shadowBlur: 0,
      shadowOffsetY: 0,
      routeShadowColor: darkAccent
        ? "rgba(255, 255, 255, 0.35)"
        : "rgba(0, 0, 0, 0.35)",
      routeShadowBlur: darkAccent ? 10 : 12,
      routeShadowOffsetY: darkAccent ? 0 : 4,
      markerContrast: "#09090B",
    };
  }

  // Light theme
  const lightAccent = normalizedAccent === WHITE_HEX;
  return {
    primaryText: "#111827",
    labelText: "#6B7280",
    metaText: "#4B5563",
    dividerColor: "#E5E7EB",
    shadowColor: "transparent",
    shadowBlur: 0,
    shadowOffsetY: 0,
    routeShadowColor: lightAccent
      ? "rgba(17, 24, 39, 0.45)"
      : "rgba(17, 24, 39, 0.12)",
    routeShadowBlur: lightAccent ? 10 : 8,
    routeShadowOffsetY: 2,
    markerContrast: "#FFFFFF",
  };
}

function makeFont(weight: number, sizePx: number): string {
  return `${weight} ${sizePx}px ${FONT_FAMILY}`;
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number
): void {
  const r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + width - r, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + r);
  ctx.lineTo(x + width, y + height - r);
  ctx.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  ctx.lineTo(x + r, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function clampPhotoDim(photoDim: number | undefined): number {
  if (typeof photoDim !== "number" || !Number.isFinite(photoDim)) {
    return DEFAULT_PHOTO_DIM;
  }
  return Math.min(MAX_PHOTO_DIM, Math.max(0, photoDim));
}

function drawBackground(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  config: OverlayRenderConfig
): void {
  const { theme, accent, layout, backgroundImage } = config;
  if (theme === "transparent") {
    return;
  }

  ctx.save();
  if (theme === "photo") {
    if (
      backgroundImage &&
      Number.isFinite(backgroundImage.width) &&
      Number.isFinite(backgroundImage.height) &&
      backgroundImage.width > 0 &&
      backgroundImage.height > 0
    ) {
      const { sx, sy, sw, sh } = computeCoverCrop(
        backgroundImage.width,
        backgroundImage.height,
        width,
        height
      );
      if (sw > 0 && sh > 0 && typeof ctx.drawImage === "function") {
        ctx.drawImage(backgroundImage.source, sx, sy, sw, sh, 0, 0, width, height);
      }

      const dim = clampPhotoDim(config.photoDim);
      ctx.fillStyle = `rgba(0, 0, 0, ${dim})`;
      ctx.fillRect(0, 0, width, height);

      if (typeof ctx.createLinearGradient === "function") {
        const vignette = ctx.createLinearGradient(0, height * 0.45, 0, height);
        vignette.addColorStop(0, "rgba(0, 0, 0, 0)");
        vignette.addColorStop(1, "rgba(0, 0, 0, 0.42)");
        ctx.fillStyle = vignette;
        ctx.fillRect(0, height * 0.45, width, height * 0.55);
      }
    } else {
      if (typeof ctx.createLinearGradient === "function") {
        const grad = ctx.createLinearGradient(0, 0, 0, height);
        grad.addColorStop(0, "#1f2937");
        grad.addColorStop(1, "#0f172a");
        ctx.fillStyle = grad;
      } else {
        ctx.fillStyle = "#1f2937";
      }
      ctx.fillRect(0, 0, width, height);
    }
    ctx.restore();
    return;
  }

  if (theme === "dark") {
    if (typeof ctx.createLinearGradient === "function") {
      const grad = ctx.createLinearGradient(0, 0, 0, height);
      grad.addColorStop(0, "#111827");
      grad.addColorStop(1, "#09090B");
      ctx.fillStyle = grad;
    } else {
      ctx.fillStyle = "#111827";
    }
    ctx.fillRect(0, 0, width, height);

    if (layout !== "card") {
      const inset = 32;
      drawRoundedRectPath(
        ctx,
        inset,
        inset,
        width - inset * 2,
        height - inset * 2,
        40
      );
      ctx.strokeStyle = hexToRgba(accent, 0.35);
      ctx.lineWidth = 3;
      ctx.stroke();
    }
  } else {
    if (typeof ctx.createLinearGradient === "function") {
      const grad = ctx.createLinearGradient(0, 0, 0, height);
      grad.addColorStop(0, layout === "card" ? "#F3F4F6" : "#FFFFFF");
      grad.addColorStop(1, layout === "card" ? "#E5E7EB" : "#F9FAFB");
      ctx.fillStyle = grad;
    } else {
      ctx.fillStyle = layout === "card" ? "#F3F4F6" : "#FFFFFF";
    }
    ctx.fillRect(0, 0, width, height);

    if (layout !== "card") {
      const inset = 32;
      drawRoundedRectPath(
        ctx,
        inset,
        inset,
        width - inset * 2,
        height - inset * 2,
        40
      );
      ctx.strokeStyle = "#E5E7EB";
      ctx.lineWidth = 3;
      ctx.stroke();
    }
  }
  ctx.restore();
}

function truncateText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string {
  if (typeof ctx.measureText !== "function") {
    return text;
  }
  const fullWidth = ctx.measureText(text)?.width ?? 0;
  if (fullWidth <= maxWidth || fullWidth === 0) {
    return text;
  }

  let end = text.length;
  while (end > 1) {
    end -= 1;
    const candidate = `${text.slice(0, end).trimEnd()}…`;
    if ((ctx.measureText(candidate)?.width ?? 0) <= maxWidth) {
      return candidate;
    }
  }
  return `${text.slice(0, 1)}…`;
}

function applyTextShadow(
  ctx: CanvasRenderingContext2D,
  palette: ThemePalette
): void {
  ctx.shadowColor = palette.shadowColor;
  ctx.shadowBlur = palette.shadowBlur;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = palette.shadowOffsetY;
}

function drawTextLine(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  options: {
    font: string;
    color: string;
    align: CanvasTextAlign;
    palette: ThemePalette;
    maxWidth?: number;
  }
): void {
  ctx.save();
  ctx.font = options.font;
  ctx.fillStyle = options.color;
  ctx.textAlign = options.align;
  ctx.textBaseline = "top";
  applyTextShadow(ctx, options.palette);
  const finalText = options.maxWidth
    ? truncateText(ctx, text, options.maxWidth)
    : text;
  ctx.fillText(finalText, x, y);
  ctx.restore();
}

function drawRouteSilhouette(
  ctx: CanvasRenderingContext2D,
  coords: [number, number][],
  box: RouteBox,
  accent: string,
  palette: ThemePalette,
  strokeWidth: number
): void {
  if (coords.length < 2) {
    return;
  }

  const markerRadius = Math.max(7, Math.round(strokeWidth * 0.9));
  const paddedBox: RouteBox = {
    ...box,
    padding: (box.padding ?? 0) + markerRadius + strokeWidth,
  };
  const points = projectRouteToBox(coords, paddedBox);
  if (points.length < 2) {
    return;
  }

  ctx.save();
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.lineWidth = strokeWidth;
  ctx.strokeStyle = accent;
  ctx.shadowColor = palette.routeShadowColor;
  ctx.shadowBlur = palette.routeShadowBlur;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = palette.routeShadowOffsetY;

  ctx.beginPath();
  ctx.moveTo(points[0].x, points[0].y);
  for (let i = 1; i < points.length; i += 1) {
    ctx.lineTo(points[i].x, points[i].y);
  }
  ctx.stroke();

  // Start dot
  const start = points[0];
  ctx.beginPath();
  ctx.arc(start.x, start.y, markerRadius, 0, Math.PI * 2);
  ctx.fillStyle = accent;
  ctx.fill();

  // Finish ring
  const end = points[points.length - 1];
  const finishRadius = Math.round(markerRadius * 1.15);
  ctx.beginPath();
  ctx.arc(end.x, end.y, finishRadius, 0, Math.PI * 2);
  ctx.fillStyle = palette.markerContrast;
  ctx.fill();
  ctx.lineWidth = Math.max(4, Math.round(strokeWidth * 0.45));
  ctx.strokeStyle = accent;
  ctx.stroke();

  ctx.restore();
}

function buildMetrics(config: OverlayRenderConfig): MetricItem[] {
  const metrics: MetricItem[] = [
    { label: "DISTANCE", value: config.distanceText },
    {
      label: (config.paceLabel || "PACE").trim().toUpperCase(),
      value: config.paceText,
    },
    { label: "TIME", value: config.durationText },
  ];

  if (config.showElevation && config.elevationText.trim().length > 0) {
    metrics.push({ label: "ELEVATION", value: config.elevationText });
  }

  return metrics;
}

function buildKicker(config: OverlayRenderConfig): string {
  const parts: string[] = [];
  if (config.sportLabel.trim().length > 0) {
    parts.push(config.sportLabel.trim().toUpperCase());
  }
  if (config.showDate && config.dateText.trim().length > 0) {
    parts.push(config.dateText.trim().toUpperCase());
  }
  return parts.join("  •  ");
}

function resolveKickerColor(
  config: OverlayRenderConfig,
  palette: ThemePalette
): string {
  if (
    config.theme === "transparent" ||
    (config.theme === "photo" && normalizeHex(config.accent) === INK_HEX)
  ) {
    return palette.metaText;
  }
  return config.accent;
}

function renderStickerLayout(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  config: OverlayRenderConfig,
  palette: ThemePalette
): void {
  const centerX = width / 2;
  const maxTextWidth = width - 160;
  const hasRoute = config.showRoute && config.coords.length >= 2;
  const kicker = buildKicker(config);
  const titleText = config.showTitle ? config.title.trim() : "";
  const metrics = buildMetrics(config);
  const hasFourMetrics = metrics.length >= 4;

  const kickerSize = 24;
  const titleSize = 44;
  const labelSize = hasFourMetrics ? 22 : 24;
  const heroValueSize = hasFourMetrics ? 84 : 96;
  const valueSize = hasFourMetrics ? 74 : 84;
  const labelGap = 8;
  const metricGap = hasFourMetrics ? 24 : 34;

  let headerHeight = 0;
  if (kicker) headerHeight += kickerSize;
  if (kicker && titleText) headerHeight += 12;
  if (titleText) headerHeight += titleSize;

  const metricsHeight = metrics.reduce((acc, _metric, index) => {
    const valSize = index === 0 ? heroValueSize : valueSize;
    return acc + labelSize + labelGap + valSize + (index > 0 ? metricGap : 0);
  }, 0);

  const headerBottomGap = headerHeight > 0 ? 36 : 0;
  const contentHeight = headerHeight + headerBottomGap + metricsHeight;

  let cursorY = hasRoute
    ? 60
    : Math.max(60, Math.round((height - contentHeight) / 2));

  if (kicker) {
    drawTextLine(ctx, kicker, centerX, cursorY, {
      font: makeFont(700, kickerSize),
      color: resolveKickerColor(config, palette),
      align: "center",
      palette,
      maxWidth: maxTextWidth,
    });
    cursorY += kickerSize + (titleText ? 12 : 0);
  }

  if (titleText) {
    drawTextLine(ctx, titleText, centerX, cursorY, {
      font: makeFont(700, titleSize),
      color: palette.primaryText,
      align: "center",
      palette,
      maxWidth: maxTextWidth,
    });
    cursorY += titleSize;
  }

  if (headerHeight > 0) {
    cursorY += headerBottomGap;
  }

  for (let i = 0; i < metrics.length; i += 1) {
    const metric = metrics[i];
    const currentValueSize = i === 0 ? heroValueSize : valueSize;

    drawTextLine(ctx, metric.label, centerX, cursorY, {
      font: makeFont(600, labelSize),
      color: palette.labelText,
      align: "center",
      palette,
      maxWidth: maxTextWidth,
    });
    cursorY += labelSize + labelGap;

    drawTextLine(ctx, metric.value, centerX, cursorY, {
      font: makeFont(800, currentValueSize),
      color: palette.primaryText,
      align: "center",
      palette,
      maxWidth: maxTextWidth,
    });
    cursorY += currentValueSize + metricGap;
  }

  if (hasRoute) {
    const routeTop = cursorY + 8;
    const bottomMargin = 64;
    const routeHeight = Math.max(160, height - routeTop - bottomMargin);
    const strokeWidth = Math.max(8, Math.round(width * 0.011));
    drawRouteSilhouette(
      ctx,
      config.coords,
      {
        x: 110,
        y: routeTop,
        width: width - 220,
        height: routeHeight,
        padding: 16,
      },
      config.accent,
      palette,
      strokeWidth
    );
  }
}

function renderStoryLayout(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  config: OverlayRenderConfig,
  palette: ThemePalette
): void {
  const centerX = width / 2;
  const maxTextWidth = width - 160;
  const hasRoute = config.showRoute && config.coords.length >= 2;
  const kicker = buildKicker(config);
  const titleText = config.showTitle ? config.title.trim() : "";
  const metrics = buildMetrics(config);

  const kickerSize = 26;
  const titleSize = 52;
  const labelSize = 26;
  const heroValueSize = 104;
  const valueSize = 88;
  const labelGap = 10;
  const metricGap = 40;

  let headerHeight = 0;
  if (kicker) headerHeight += kickerSize;
  if (kicker && titleText) headerHeight += 16;
  if (titleText) headerHeight += titleSize;

  const metricsHeight = metrics.reduce((acc, _metric, index) => {
    const valSize = index === 0 ? heroValueSize : valueSize;
    return acc + labelSize + labelGap + valSize + (index > 0 ? metricGap : 0);
  }, 0);

  const safeTop = 180;
  const safeBottom = 180;
  const safeHeight = height - safeTop - safeBottom;

  if (!hasRoute) {
    const headerGap = headerHeight > 0 ? 56 : 0;
    const totalHeight = headerHeight + headerGap + metricsHeight;
    let cursorY = safeTop + Math.max(0, Math.round((safeHeight - totalHeight) / 2));

    if (kicker) {
      drawTextLine(ctx, kicker, centerX, cursorY, {
        font: makeFont(700, kickerSize),
        color: resolveKickerColor(config, palette),
        align: "center",
        palette,
        maxWidth: maxTextWidth,
      });
      cursorY += kickerSize + (titleText ? 16 : 0);
    }
    if (titleText) {
      drawTextLine(ctx, titleText, centerX, cursorY, {
        font: makeFont(700, titleSize),
        color: palette.primaryText,
        align: "center",
        palette,
        maxWidth: maxTextWidth,
      });
      cursorY += titleSize;
    }
    if (headerHeight > 0) {
      cursorY += headerGap;
    }

    for (let i = 0; i < metrics.length; i += 1) {
      const metric = metrics[i];
      const currentValueSize = i === 0 ? heroValueSize : valueSize;
      drawTextLine(ctx, metric.label, centerX, cursorY, {
        font: makeFont(600, labelSize),
        color: palette.labelText,
        align: "center",
        palette,
        maxWidth: maxTextWidth,
      });
      cursorY += labelSize + labelGap;

      drawTextLine(ctx, metric.value, centerX, cursorY, {
        font: makeFont(800, currentValueSize),
        color: palette.primaryText,
        align: "center",
        palette,
        maxWidth: maxTextWidth,
      });
      cursorY += currentValueSize + metricGap;
    }
    return;
  }

  let cursorY = safeTop;
  if (kicker) {
    drawTextLine(ctx, kicker, centerX, cursorY, {
      font: makeFont(700, kickerSize),
      color: resolveKickerColor(config, palette),
      align: "center",
      palette,
      maxWidth: maxTextWidth,
    });
    cursorY += kickerSize + (titleText ? 16 : 0);
  }
  if (titleText) {
    drawTextLine(ctx, titleText, centerX, cursorY, {
      font: makeFont(700, titleSize),
      color: palette.primaryText,
      align: "center",
      palette,
      maxWidth: maxTextWidth,
    });
    cursorY += titleSize;
  }

  const routeTop = cursorY + (headerHeight > 0 ? 48 : 0);
  const metricsStartY = height - safeBottom - metricsHeight;
  const routeHeight = Math.max(240, metricsStartY - routeTop - 56);
  const strokeWidth = Math.max(10, Math.round(width * 0.012));

  drawRouteSilhouette(
    ctx,
    config.coords,
    {
      x: 100,
      y: routeTop,
      width: width - 200,
      height: routeHeight,
      padding: 20,
    },
    config.accent,
    palette,
    strokeWidth
  );

  let statY = metricsStartY;
  for (let i = 0; i < metrics.length; i += 1) {
    const metric = metrics[i];
    const currentValueSize = i === 0 ? heroValueSize : valueSize;

    drawTextLine(ctx, metric.label, centerX, statY, {
      font: makeFont(600, labelSize),
      color: palette.labelText,
      align: "center",
      palette,
      maxWidth: maxTextWidth,
    });
    statY += labelSize + labelGap;

    drawTextLine(ctx, metric.value, centerX, statY, {
      font: makeFont(800, currentValueSize),
      color: palette.primaryText,
      align: "center",
      palette,
      maxWidth: maxTextWidth,
    });
    statY += currentValueSize + metricGap;
  }
}

function renderSquareLayout(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  config: OverlayRenderConfig,
  palette: ThemePalette
): void {
  const padX = 84;
  const padY = 84;
  const contentWidth = width - padX * 2;
  const hasRoute = config.showRoute && config.coords.length >= 2;
  const kicker = buildKicker(config);
  const titleText = config.showTitle ? config.title.trim() : "";
  const metrics = buildMetrics(config);

  const kickerSize = 24;
  const titleSize = 48;
  const labelSize = 22;
  const valueSize = metrics.length >= 4 ? 62 : 66;
  const labelGap = 10;

  const isGrid2x2 = metrics.length >= 4;
  const rowHeight = labelSize + labelGap + valueSize;
  const rowGap = 36;
  const metricsBlockHeight = isGrid2x2 ? rowHeight * 2 + rowGap : rowHeight;

  let headerHeight = 0;
  if (kicker) headerHeight += kickerSize;
  if (kicker && titleText) headerHeight += 12;
  if (titleText) headerHeight += titleSize;

  let cursorY = hasRoute
    ? padY
    : Math.max(
        padY,
        Math.round(
          (height - (headerHeight + (headerHeight > 0 ? 52 : 0) + metricsBlockHeight)) / 2
        )
      );

  if (kicker) {
    drawTextLine(ctx, kicker, padX, cursorY, {
      font: makeFont(700, kickerSize),
      color: resolveKickerColor(config, palette),
      align: "left",
      palette,
      maxWidth: contentWidth,
    });
    cursorY += kickerSize + (titleText ? 12 : 0);
  }

  if (titleText) {
    drawTextLine(ctx, titleText, padX, cursorY, {
      font: makeFont(800, titleSize),
      color: palette.primaryText,
      align: "left",
      palette,
      maxWidth: contentWidth,
    });
    cursorY += titleSize;
  }

  const metricsTopY = hasRoute
    ? height - padY - metricsBlockHeight
    : cursorY + (headerHeight > 0 ? 52 : 0);

  if (hasRoute) {
    const routeTop = cursorY + (headerHeight > 0 ? 32 : 0);
    const routeBottom = metricsTopY - 40;
    const routeHeight = Math.max(180, routeBottom - routeTop);
    const strokeWidth = Math.max(8, Math.round(width * 0.011));

    drawRouteSilhouette(
      ctx,
      config.coords,
      {
        x: padX,
        y: routeTop,
        width: contentWidth,
        height: routeHeight,
        padding: 18,
      },
      config.accent,
      palette,
      strokeWidth
    );

    // Subtle divider above metrics
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(padX, metricsTopY - 24);
    ctx.lineTo(width - padX, metricsTopY - 24);
    ctx.strokeStyle = palette.dividerColor;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }

  if (isGrid2x2) {
    const colWidth = contentWidth / 2;
    metrics.slice(0, 4).forEach((metric, index) => {
      const col = index % 2;
      const row = Math.floor(index / 2);
      const cellX = padX + col * colWidth;
      const cellY = metricsTopY + row * (rowHeight + rowGap);

      drawTextLine(ctx, metric.label, cellX, cellY, {
        font: makeFont(600, labelSize),
        color: palette.labelText,
        align: "left",
        palette,
        maxWidth: colWidth - 24,
      });
      drawTextLine(ctx, metric.value, cellX, cellY + labelSize + labelGap, {
        font: makeFont(800, valueSize),
        color: palette.primaryText,
        align: "left",
        palette,
        maxWidth: colWidth - 24,
      });
    });
  } else {
    const colWidth = contentWidth / metrics.length;
    metrics.forEach((metric, index) => {
      const cellX = padX + index * colWidth;

      drawTextLine(ctx, metric.label, cellX, metricsTopY, {
        font: makeFont(600, labelSize),
        color: palette.labelText,
        align: "left",
        palette,
        maxWidth: colWidth - 20,
      });
      drawTextLine(ctx, metric.value, cellX, metricsTopY + labelSize + labelGap, {
        font: makeFont(800, valueSize),
        color: palette.primaryText,
        align: "left",
        palette,
        maxWidth: colWidth - 20,
      });
    });
  }
}

function drawDecorativeMapBackdrop(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
  gridColor: string,
  topoColor: string
): void {
  ctx.save();
  drawRoundedRectPath(ctx, x, y, width, height, radius);
  if (typeof ctx.clip === "function") {
    ctx.clip();
  }

  const inset = Math.min(radius, 20);
  ctx.strokeStyle = gridColor;
  ctx.lineWidth = 1.5;

  const cols = 6;
  const rows = 4;
  for (let i = 1; i < cols; i += 1) {
    const gx = x + (width * i) / cols;
    ctx.beginPath();
    ctx.moveTo(gx, y + inset);
    ctx.lineTo(gx, y + height - inset);
    ctx.stroke();
  }
  for (let j = 1; j < rows; j += 1) {
    const gy = y + (height * j) / rows;
    ctx.beginPath();
    ctx.moveTo(x + inset, gy);
    ctx.lineTo(x + width - inset, gy);
    ctx.stroke();
  }

  ctx.strokeStyle = topoColor;
  ctx.lineWidth = 2;
  const contourOffsets = [0.22, 0.52, 0.78];
  for (let i = 0; i < contourOffsets.length; i += 1) {
    const baseY = y + height * contourOffsets[i];
    const lift = (i % 2 === 0 ? -1 : 1) * height * 0.14;
    ctx.beginPath();
    ctx.moveTo(x + inset, baseY);
    ctx.quadraticCurveTo(
      x + width * 0.5,
      baseY + lift,
      x + width - inset,
      baseY - lift * 0.45
    );
    ctx.stroke();
  }

  ctx.restore();
}

function renderPhotoFeedCardStrip(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  config: OverlayRenderConfig,
  palette: ThemePalette
): void {
  const margin = 44;
  const padX = 36;
  const padY = 30;
  const hasRoute = config.showRoute && config.coords.length >= 2;
  const kicker = buildKicker(config);
  const titleText = config.showTitle ? config.title.trim() : "";
  const metrics = buildMetrics(config);

  const kickerSize = 20;
  const titleSize = 38;
  const labelSize = 18;
  const valueSize =
    hasRoute && metrics.length >= 4
      ? 30
      : metrics.length >= 4
        ? 38
        : hasRoute
          ? 36
          : 44;

  const hasHeader = Boolean(kicker || titleText);
  const stripHeight = hasHeader ? 332 : 256;
  const stripX = margin;
  const stripY = height - margin - stripHeight;
  const stripWidth = width - margin * 2;

  const stripPalette: ThemePalette = {
    ...palette,
    primaryText: "#FFFFFF",
    labelText: "rgba(255, 255, 255, 0.72)",
    metaText: "rgba(255, 255, 255, 0.86)",
    dividerColor: "rgba(255, 255, 255, 0.16)",
    shadowColor: "transparent",
    shadowBlur: 0,
    shadowOffsetY: 0,
  };

  ctx.save();
  drawRoundedRectPath(ctx, stripX, stripY, stripWidth, stripHeight, 28);
  ctx.fillStyle = "rgba(15, 23, 42, 0.78)";
  ctx.fill();
  ctx.strokeStyle = "rgba(255, 255, 255, 0.16)";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();

  const routeBoxWidth = hasRoute ? 224 : 0;
  const routeGap = hasRoute ? 28 : 0;
  const leftX = stripX + padX;
  const leftWidth = stripWidth - padX * 2 - routeBoxWidth - routeGap;

  let cursorY = stripY + padY;

  if (kicker) {
    const dotColor =
      normalizeHex(config.accent) === INK_HEX ? "#FC4C02" : config.accent;
    ctx.save();
    ctx.beginPath();
    ctx.arc(leftX + 7, cursorY + kickerSize / 2, 6, 0, Math.PI * 2);
    ctx.fillStyle = dotColor;
    ctx.fill();
    ctx.restore();

    drawTextLine(ctx, kicker, leftX + 22, cursorY, {
      font: makeFont(700, kickerSize),
      color: stripPalette.metaText,
      align: "left",
      palette: stripPalette,
      maxWidth: leftWidth - 22,
    });
    cursorY += kickerSize + (titleText ? 12 : 0);
  }

  if (titleText) {
    drawTextLine(ctx, titleText, leftX, cursorY, {
      font: makeFont(800, titleSize),
      color: stripPalette.primaryText,
      align: "left",
      palette: stripPalette,
      maxWidth: leftWidth,
    });
    cursorY += titleSize;
  }

  const statsRowHeight = labelSize + 10 + valueSize;
  const statsTopY = stripY + stripHeight - padY - statsRowHeight;

  if (hasHeader) {
    const dividerY = Math.round((cursorY + statsTopY) / 2);
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(leftX, dividerY);
    ctx.lineTo(leftX + leftWidth, dividerY);
    ctx.strokeStyle = stripPalette.dividerColor;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();
  }

  const colWidth = leftWidth / metrics.length;
  metrics.forEach((metric, index) => {
    const cellX = leftX + index * colWidth;
    drawTextLine(ctx, metric.label, cellX, statsTopY, {
      font: makeFont(600, labelSize),
      color: stripPalette.labelText,
      align: "left",
      palette: stripPalette,
      maxWidth: colWidth - 14,
    });
    drawTextLine(ctx, metric.value, cellX, statsTopY + labelSize + 10, {
      font: makeFont(800, valueSize),
      color: stripPalette.primaryText,
      align: "left",
      palette: stripPalette,
      maxWidth: colWidth - 14,
    });
  });

  if (hasRoute) {
    const routeBoxX = stripX + stripWidth - padX - routeBoxWidth;
    const routeBoxY = stripY + padY;
    const routeBoxHeight = stripHeight - padY * 2;

    ctx.save();
    drawRoundedRectPath(
      ctx,
      routeBoxX,
      routeBoxY,
      routeBoxWidth,
      routeBoxHeight,
      18
    );
    ctx.fillStyle = "rgba(255, 255, 255, 0.06)";
    ctx.fill();
    ctx.strokeStyle = "rgba(255, 255, 255, 0.14)";
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();

    drawRouteSilhouette(
      ctx,
      config.coords,
      {
        x: routeBoxX,
        y: routeBoxY,
        width: routeBoxWidth,
        height: routeBoxHeight,
        padding: 16,
      },
      config.accent,
      stripPalette,
      7
    );
  }
}

function renderFeedCardLayout(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  config: OverlayRenderConfig,
  palette: ThemePalette
): void {
  if (config.theme === "photo") {
    renderPhotoFeedCardStrip(ctx, width, height, config, palette);
    return;
  }

  const inset = 48;
  const cardX = inset;
  const cardY = inset;
  const cardW = width - inset * 2;
  const cardH = height - inset * 2;
  const cardRadius = 32;
  const innerPad = 48;
  const innerX = cardX + innerPad;
  const innerW = cardW - innerPad * 2;

  const isInkTransparent =
    config.theme === "transparent" && normalizeHex(config.accent) === INK_HEX;

  const surface =
    config.theme === "light"
      ? {
          cardBg: "#FFFFFF",
          cardBorder: "#E5E7EB",
          mapBg: "#F3F4F6",
          mapBorder: "#E5E7EB",
          gridColor: "rgba(17, 24, 39, 0.055)",
          topoColor: "rgba(17, 24, 39, 0.045)",
        }
      : config.theme === "dark"
        ? {
            cardBg: "#18181B",
            cardBorder: "rgba(255, 255, 255, 0.12)",
            mapBg: "#0F172A",
            mapBorder: "rgba(255, 255, 255, 0.1)",
            gridColor: "rgba(255, 255, 255, 0.055)",
            topoColor: "rgba(255, 255, 255, 0.045)",
          }
        : isInkTransparent
          ? {
              cardBg: "rgba(255, 255, 255, 0.92)",
              cardBorder: "rgba(17, 24, 39, 0.14)",
              mapBg: "rgba(17, 24, 39, 0.05)",
              mapBorder: "rgba(17, 24, 39, 0.1)",
              gridColor: "rgba(17, 24, 39, 0.06)",
              topoColor: "rgba(17, 24, 39, 0.045)",
            }
          : {
              cardBg: "rgba(15, 23, 42, 0.82)",
              cardBorder: "rgba(255, 255, 255, 0.18)",
              mapBg: "rgba(255, 255, 255, 0.06)",
              mapBorder: "rgba(255, 255, 255, 0.12)",
              gridColor: "rgba(255, 255, 255, 0.06)",
              topoColor: "rgba(255, 255, 255, 0.05)",
            };

  const cardPalette: ThemePalette = {
    ...palette,
    shadowColor: "transparent",
    shadowBlur: 0,
    shadowOffsetY: 0,
  };

  ctx.save();
  drawRoundedRectPath(ctx, cardX, cardY, cardW, cardH, cardRadius);
  ctx.fillStyle = surface.cardBg;
  ctx.fill();
  ctx.strokeStyle = surface.cardBorder;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.restore();

  const hasRoute = config.showRoute && config.coords.length >= 2;
  const kicker = buildKicker(config);
  const titleText = config.showTitle ? config.title.trim() : "";
  const metrics = buildMetrics(config);

  const kickerSize = 22;
  const titleSize = 46;
  const labelSize = 20;
  const valueSize = metrics.length >= 4 ? 42 : 50;

  let cursorY = cardY + innerPad;

  if (kicker) {
    const dotRadius = 7;
    const isLightSurface = config.theme === "light" || isInkTransparent;
    const dotFill =
      isLightSurface && normalizeHex(config.accent) === WHITE_HEX
        ? "#111827"
        : !isLightSurface && normalizeHex(config.accent) === INK_HEX
          ? "#FC4C02"
          : config.accent;

    ctx.save();
    ctx.beginPath();
    ctx.arc(innerX + dotRadius, cursorY + kickerSize / 2, dotRadius, 0, Math.PI * 2);
    ctx.fillStyle = dotFill;
    ctx.fill();
    ctx.restore();

    drawTextLine(ctx, kicker, innerX + dotRadius * 2 + 12, cursorY, {
      font: makeFont(700, kickerSize),
      color: cardPalette.metaText,
      align: "left",
      palette: cardPalette,
      maxWidth: innerW - (dotRadius * 2 + 12),
    });
    cursorY += kickerSize + (titleText ? 14 : 0);
  }

  if (titleText) {
    drawTextLine(ctx, titleText, innerX, cursorY, {
      font: makeFont(800, titleSize),
      color: cardPalette.primaryText,
      align: "left",
      palette: cardPalette,
      maxWidth: innerW,
    });
    cursorY += titleSize;
  }

  if (kicker || titleText) {
    cursorY += 32;
  }

  const colWidth = innerW / metrics.length;
  const statsRowHeight = labelSize + 10 + valueSize;

  metrics.forEach((metric, index) => {
    const cellX = innerX + index * colWidth;
    if (index > 0) {
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(cellX - 14, cursorY + 4);
      ctx.lineTo(cellX - 14, cursorY + statsRowHeight - 4);
      ctx.strokeStyle = cardPalette.dividerColor;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.restore();
    }

    drawTextLine(ctx, metric.label, cellX, cursorY, {
      font: makeFont(600, labelSize),
      color: cardPalette.labelText,
      align: "left",
      palette: cardPalette,
      maxWidth: colWidth - 26,
    });
    drawTextLine(ctx, metric.value, cellX, cursorY + labelSize + 10, {
      font: makeFont(800, valueSize),
      color: cardPalette.primaryText,
      align: "left",
      palette: cardPalette,
      maxWidth: colWidth - 26,
    });
  });

  cursorY += statsRowHeight + 36;

  const mapX = innerX;
  const mapY = cursorY;
  const mapW = innerW;
  const mapH = Math.max(240, cardY + cardH - innerPad - mapY);
  const mapRadius = 22;

  ctx.save();
  drawRoundedRectPath(ctx, mapX, mapY, mapW, mapH, mapRadius);
  ctx.fillStyle = surface.mapBg;
  ctx.fill();
  ctx.strokeStyle = surface.mapBorder;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();

  drawDecorativeMapBackdrop(
    ctx,
    mapX,
    mapY,
    mapW,
    mapH,
    mapRadius,
    surface.gridColor,
    surface.topoColor
  );

  if (hasRoute) {
    drawRouteSilhouette(
      ctx,
      config.coords,
      {
        x: mapX,
        y: mapY,
        width: mapW,
        height: mapH,
        padding: 36,
      },
      config.accent,
      cardPalette,
      Math.max(9, Math.round(width * 0.011))
    );
  } else {
    const centerX = mapX + mapW / 2;
    const centerY = mapY + mapH / 2;
    const accentBarW = 64;
    const accentBarH = 6;

    ctx.save();
    drawRoundedRectPath(
      ctx,
      centerX - accentBarW / 2,
      centerY - 94,
      accentBarW,
      accentBarH,
      3
    );
    ctx.fillStyle = config.accent;
    ctx.fill();
    ctx.restore();

    drawTextLine(ctx, config.distanceText, centerX, centerY - 64, {
      font: makeFont(800, 104),
      color: cardPalette.primaryText,
      align: "center",
      palette: cardPalette,
      maxWidth: mapW - 64,
    });

    const subline = [config.sportLabel.trim(), config.paceText.trim()]
      .filter((part) => part.length > 0)
      .join("  •  ");
    if (subline) {
      drawTextLine(ctx, subline, centerX, centerY + 58, {
        font: makeFont(600, 28),
        color: cardPalette.labelText,
        align: "center",
        palette: cardPalette,
        maxWidth: mapW - 64,
      });
    }
  }
}

export function renderStatsOverlay(
  canvas: HTMLCanvasElement,
  config: OverlayRenderConfig
): void {
  const { width, height } = getOverlayDimensions(config.layout);
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext("2d");
  if (!ctx) {
    return;
  }

  ctx.clearRect(0, 0, width, height);

  const palette = resolvePalette(config.theme, config.accent);
  drawBackground(ctx, width, height, config);

  switch (config.layout) {
    case "story":
      renderStoryLayout(ctx, width, height, config, palette);
      break;
    case "square":
      renderSquareLayout(ctx, width, height, config, palette);
      break;
    case "card":
      renderFeedCardLayout(ctx, width, height, config, palette);
      break;
    case "sticker":
    default:
      renderStickerLayout(ctx, width, height, config, palette);
      break;
  }
}

export function exportOverlayPngBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    if (typeof canvas.toBlob !== "function") {
      reject(new Error("Canvas PNG export is not supported in this environment."));
      return;
    }

    canvas.toBlob((blob) => {
      if (!blob) {
        reject(new Error("Failed to export overlay PNG blob."));
        return;
      }
      resolve(blob);
    }, "image/png");
  });
}
