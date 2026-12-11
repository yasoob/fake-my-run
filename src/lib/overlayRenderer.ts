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
  routeProgress?: number;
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

export const MIN_PHOTO_DIM = 0.35;
export const MAX_PHOTO_DIM = 0.75;
export const DEFAULT_PHOTO_DIM = 0.45;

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

export function sliceProjectedRoute(
  points: ProjectedPoint[],
  progress: number
): ProjectedPoint[] {
  if (points.length === 0) {
    return [];
  }
  if (!Number.isFinite(progress) || progress >= 1 || points.length === 1) {
    return points.slice();
  }
  if (progress <= 0) {
    return [points[0]];
  }

  const segmentLengths: number[] = [];
  let totalLength = 0;
  for (let i = 1; i < points.length; i += 1) {
    const dx = points[i].x - points[i - 1].x;
    const dy = points[i].y - points[i - 1].y;
    const segLen = Math.hypot(dx, dy);
    segmentLengths.push(segLen);
    totalLength += segLen;
  }

  if (totalLength <= 0) {
    return [points[0]];
  }

  const targetLen = totalLength * Math.min(1, Math.max(0, progress));
  const result: ProjectedPoint[] = [points[0]];
  let accumulated = 0;

  for (let i = 0; i < segmentLengths.length; i += 1) {
    const segLen = segmentLengths[i];
    if (segLen <= 0) {
      continue;
    }

    if (accumulated + segLen < targetLen) {
      accumulated += segLen;
      result.push(points[i + 1]);
    } else {
      const remaining = targetLen - accumulated;
      const t = remaining / segLen;
      const start = points[i];
      const end = points[i + 1];
      result.push({
        x: start.x + (end.x - start.x) * t,
        y: start.y + (end.y - start.y) * t,
      });
      break;
    }
  }

  return result;
}

function normalizeHex(color: string): string {
  return color.trim().toLowerCase();
}

export function resolveVisibleAccent(
  theme: OverlayTheme,
  accent: string
): string {
  const normalized = normalizeHex(accent);
  if (theme === "light" && normalized === WHITE_HEX) {
    return "#111827";
  }
  if ((theme === "dark" || theme === "photo") && normalized === INK_HEX) {
    return "#FC4C02";
  }
  return accent;
}

function resolveKickerColor(
  theme: OverlayTheme,
  accent: string,
  palette: ThemePalette
): string {
  if (theme === "transparent" || theme === "photo") {
    return palette.metaText;
  }
  const normalized = normalizeHex(accent);
  if (
    (theme === "light" && normalized === WHITE_HEX) ||
    (theme === "dark" && normalized === INK_HEX)
  ) {
    return palette.metaText;
  }
  return resolveVisibleAccent(theme, accent);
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
  const normalizedAccent = normalizeHex(resolveVisibleAccent(theme, accent));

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
    return {
      primaryText: "#FFFFFF",
      labelText: "rgba(255, 255, 255, 0.95)",
      metaText: "rgba(255, 255, 255, 0.96)",
      dividerColor: "rgba(255, 255, 255, 0.32)",
      shadowColor: "rgba(0, 0, 0, 0.55)",
      shadowBlur: 18,
      shadowOffsetY: 3,
      routeShadowColor: "rgba(0, 0, 0, 0.6)",
      routeShadowBlur: 14,
      routeShadowOffsetY: 3,
      markerContrast: "#111827",
    };
  }

  if (theme === "dark") {
    return {
      primaryText: "#FFFFFF",
      labelText: "#9CA3AF",
      metaText: "#D1D5DB",
      dividerColor: "rgba(255, 255, 255, 0.12)",
      shadowColor: "transparent",
      shadowBlur: 0,
      shadowOffsetY: 0,
      routeShadowColor: "rgba(0, 0, 0, 0.35)",
      routeShadowBlur: 12,
      routeShadowOffsetY: 4,
      markerContrast: "#09090B",
    };
  }

  // Light theme
  return {
    primaryText: "#111827",
    labelText: "#6B7280",
    metaText: "#4B5563",
    dividerColor: "#E5E7EB",
    shadowColor: "transparent",
    shadowBlur: 0,
    shadowOffsetY: 0,
    routeShadowColor: "rgba(17, 24, 39, 0.12)",
    routeShadowBlur: 8,
    routeShadowOffsetY: 2,
    markerContrast: "#FFFFFF",
  };
}

function makeFont(weight: number, sizePx: number): string {
  return `${weight} ${sizePx}px ${FONT_FAMILY}`;
}

export function fitFontSize(
  ctx: CanvasRenderingContext2D,
  text: string,
  weight: number,
  maxSize: number,
  minSize: number,
  maxWidth: number
): number {
  if (typeof ctx.measureText !== "function" || maxWidth <= 0) {
    return maxSize;
  }
  ctx.save();
  let size = maxSize;
  while (size > minSize) {
    ctx.font = makeFont(weight, size);
    if ((ctx.measureText(text)?.width ?? 0) <= maxWidth) {
      break;
    }
    size = Math.max(minSize, size - 2);
  }
  ctx.restore();
  return size;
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

function drawRoundedBox(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
  fillStyle?: string,
  strokeStyle?: string,
  lineWidth = 2
): void {
  ctx.save();
  drawRoundedRectPath(ctx, x, y, width, height, radius);
  if (fillStyle) {
    ctx.fillStyle = fillStyle;
    ctx.fill();
  }
  if (strokeStyle) {
    ctx.strokeStyle = strokeStyle;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }
  ctx.restore();
}

function drawDividerLine(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  color: string,
  lineWidth = 1.5
): void {
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;
  ctx.stroke();
  ctx.restore();
}

function fillVerticalGradient(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  topColor: string,
  bottomColor: string
): void {
  if (typeof ctx.createLinearGradient === "function") {
    const grad = ctx.createLinearGradient(0, y, 0, y + height);
    grad.addColorStop(0, topColor);
    grad.addColorStop(1, bottomColor);
    ctx.fillStyle = grad;
  } else {
    ctx.fillStyle = topColor;
  }
  ctx.fillRect(x, y, width, height);
}

function clampPhotoDim(photoDim: number | undefined): number {
  if (typeof photoDim !== "number" || !Number.isFinite(photoDim)) {
    return DEFAULT_PHOTO_DIM;
  }
  return Math.min(MAX_PHOTO_DIM, Math.max(MIN_PHOTO_DIM, photoDim));
}

function drawBackground(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  config: OverlayRenderConfig
): void {
  const { theme, accent, layout, backgroundImage } = config;
  if (theme === "transparent") return;

  const visibleAccent = resolveVisibleAccent(theme, accent);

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
        const midY = height * 0.5;
        fillVerticalGradient(
          ctx,
          0,
          0,
          width,
          midY,
          "rgba(0, 0, 0, 0.48)",
          "rgba(0, 0, 0, 0.36)"
        );
        fillVerticalGradient(
          ctx,
          0,
          midY,
          width,
          height - midY,
          "rgba(0, 0, 0, 0.36)",
          "rgba(0, 0, 0, 0.56)"
        );
      }
    } else {
      fillVerticalGradient(ctx, 0, 0, width, height, "#1f2937", "#0f172a");
    }
    ctx.restore();
    return;
  }

  const isDark = theme === "dark";
  fillVerticalGradient(
    ctx,
    0,
    0,
    width,
    height,
    isDark ? "#111827" : layout === "card" ? "#F3F4F6" : "#FFFFFF",
    isDark ? "#09090B" : layout === "card" ? "#E5E7EB" : "#F9FAFB"
  );

  if (layout !== "card") {
    const inset = 32;
    drawRoundedBox(
      ctx,
      inset,
      inset,
      width - inset * 2,
      height - inset * 2,
      40,
      undefined,
      isDark ? hexToRgba(visibleAccent, 0.35) : "#E5E7EB",
      3
    );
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
  strokeWidth: number,
  underlayColor?: string,
  routeProgress?: number,
  theme?: OverlayTheme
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

  const tracePoints = (pts: ProjectedPoint[]) => {
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i += 1) {
      ctx.lineTo(pts[i].x, pts[i].y);
    }
  };

  const isPartial =
    routeProgress !== undefined &&
    Number.isFinite(routeProgress) &&
    routeProgress < 1;

  if (!isPartial) {
    if (underlayColor) {
      ctx.lineWidth = strokeWidth + 6;
      ctx.strokeStyle = underlayColor;
      ctx.shadowColor = "transparent";
      ctx.shadowBlur = 0;
      tracePoints(points);
      ctx.stroke();
    }

    ctx.lineWidth = strokeWidth;
    ctx.strokeStyle = accent;
    ctx.shadowColor = palette.routeShadowColor;
    ctx.shadowBlur = palette.routeShadowBlur;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = palette.routeShadowOffsetY;

    tracePoints(points);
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
    return;
  }

  // Subtle full-route ghost guide underneath so the viewer sees the shape filling in
  ctx.lineWidth = strokeWidth;
  ctx.strokeStyle =
    theme === "light"
      ? "rgba(17, 24, 39, 0.14)"
      : "rgba(255, 255, 255, 0.18)";
  ctx.shadowColor = "transparent";
  ctx.shadowBlur = 0;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 0;
  tracePoints(points);
  ctx.stroke();

  const activePoints = sliceProjectedRoute(points, Math.max(0, routeProgress));

  if (activePoints.length >= 2) {
    if (underlayColor) {
      ctx.lineWidth = strokeWidth + 6;
      ctx.strokeStyle = underlayColor;
      ctx.shadowColor = "transparent";
      ctx.shadowBlur = 0;
      ctx.shadowOffsetX = 0;
      ctx.shadowOffsetY = 0;
      tracePoints(activePoints);
      ctx.stroke();
    }

    ctx.lineWidth = strokeWidth;
    ctx.strokeStyle = accent;
    ctx.shadowColor = palette.routeShadowColor;
    ctx.shadowBlur = palette.routeShadowBlur;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = palette.routeShadowOffsetY;
    tracePoints(activePoints);
    ctx.stroke();
  }

  // Start dot
  const start = points[0];
  ctx.shadowColor = "transparent";
  ctx.shadowBlur = 0;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 0;
  ctx.beginPath();
  ctx.arc(start.x, start.y, markerRadius, 0, Math.PI * 2);
  ctx.fillStyle = accent;
  ctx.fill();

  // Moving runner beacon at the active tip
  const tip = activePoints[activePoints.length - 1];
  ctx.beginPath();
  ctx.arc(tip.x, tip.y, markerRadius * 1.8, 0, Math.PI * 2);
  ctx.fillStyle = hexToRgba(accent, 0.3);
  ctx.fill();

  ctx.beginPath();
  ctx.arc(tip.x, tip.y, markerRadius * 1.15, 0, Math.PI * 2);
  ctx.fillStyle = palette.markerContrast;
  ctx.fill();

  ctx.beginPath();
  ctx.arc(tip.x, tip.y, markerRadius * 0.8, 0, Math.PI * 2);
  ctx.fillStyle = accent;
  ctx.fill();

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

interface HeaderOptions {
  kicker: string;
  title: string;
  x: number;
  y: number;
  maxWidth: number;
  align: CanvasTextAlign;
  kickerSize: number;
  titleSize: number;
  titleWeight?: number;
  gap: number;
  kickerColor: string;
  palette: ThemePalette;
  dotColor?: string;
  dotRadius?: number;
}

function measureHeaderHeight(
  kicker: string,
  title: string,
  kickerSize: number,
  titleSize: number,
  gap: number
): number {
  let total = 0;
  if (kicker) total += kickerSize;
  if (kicker && title) total += gap;
  if (title) total += titleSize;
  return total;
}

function drawHeader(
  ctx: CanvasRenderingContext2D,
  opts: HeaderOptions
): number {
  let cursorY = opts.y;

  if (opts.kicker) {
    let kickerX = opts.x;
    let kickerMaxWidth = opts.maxWidth;

    if (opts.dotColor && opts.dotRadius && opts.align === "left") {
      ctx.save();
      ctx.beginPath();
      ctx.arc(
        opts.x + opts.dotRadius,
        cursorY + opts.kickerSize / 2,
        opts.dotRadius,
        0,
        Math.PI * 2
      );
      ctx.fillStyle = opts.dotColor;
      ctx.fill();
      ctx.restore();

      const dotOffset = opts.dotRadius * 2 + 12;
      kickerX += dotOffset;
      kickerMaxWidth = Math.max(0, kickerMaxWidth - dotOffset);
    }

    drawTextLine(ctx, opts.kicker, kickerX, cursorY, {
      font: makeFont(700, opts.kickerSize),
      color: opts.kickerColor,
      align: opts.align,
      palette: opts.palette,
      maxWidth: kickerMaxWidth,
    });
    cursorY += opts.kickerSize + (opts.title ? opts.gap : 0);
  }

  if (opts.title) {
    drawTextLine(ctx, opts.title, opts.x, cursorY, {
      font: makeFont(opts.titleWeight ?? 700, opts.titleSize),
      color: opts.palette.primaryText,
      align: opts.align,
      palette: opts.palette,
      maxWidth: opts.maxWidth,
    });
    cursorY += opts.titleSize;
  }

  return cursorY;
}

interface MetricStackOptions {
  centerX: number;
  startY: number;
  maxWidth: number;
  labelSize: number;
  heroValueSize: number;
  valueSize: number;
  minValueSize?: number;
  labelGap: number;
  metricGap: number;
  palette: ThemePalette;
}

function measureMetricStackHeight(
  count: number,
  labelSize: number,
  heroValueSize: number,
  valueSize: number,
  labelGap: number,
  metricGap: number
): number {
  let total = 0;
  for (let i = 0; i < count; i += 1) {
    const valSize = i === 0 ? heroValueSize : valueSize;
    total += labelSize + labelGap + valSize + (i > 0 ? metricGap : 0);
  }
  return total;
}

function drawMetricStack(
  ctx: CanvasRenderingContext2D,
  metrics: MetricItem[],
  opts: MetricStackOptions
): number {
  const minVal = opts.minValueSize ?? 28;
  let cursorY = opts.startY;

  for (let i = 0; i < metrics.length; i += 1) {
    const metric = metrics[i];
    const targetValueSize = i === 0 ? opts.heroValueSize : opts.valueSize;
    const fittedValueSize = fitFontSize(
      ctx,
      metric.value,
      800,
      targetValueSize,
      minVal,
      opts.maxWidth
    );

    drawTextLine(ctx, metric.label, opts.centerX, cursorY, {
      font: makeFont(600, opts.labelSize),
      color: opts.palette.labelText,
      align: "center",
      palette: opts.palette,
      maxWidth: opts.maxWidth,
    });
    cursorY += opts.labelSize + opts.labelGap;

    drawTextLine(ctx, metric.value, opts.centerX, cursorY, {
      font: makeFont(800, fittedValueSize),
      color: opts.palette.primaryText,
      align: "center",
      palette: opts.palette,
    });
    cursorY += targetValueSize + opts.metricGap;
  }

  return cursorY;
}

interface MetricRowOptions {
  x: number;
  y: number;
  width: number;
  labelSize: number;
  valueSize: number;
  minValueSize?: number;
  labelGap: number;
  colGap: number;
  palette: ThemePalette;
  showDividers?: boolean;
  dividerInset?: number;
}

function drawMetricRow(
  ctx: CanvasRenderingContext2D,
  metrics: MetricItem[],
  opts: MetricRowOptions
): number {
  if (metrics.length === 0) {
    return 0;
  }

  const colWidth = opts.width / metrics.length;
  const cellMaxWidth = Math.max(40, colWidth - opts.colGap);
  const minValueSize = opts.minValueSize ?? 16;

  const fittedValueSize = metrics.reduce(
    (size, metric) =>
      Math.min(
        size,
        fitFontSize(ctx, metric.value, 800, size, minValueSize, cellMaxWidth)
      ),
    opts.valueSize
  );
  const fittedLabelSize = metrics.reduce(
    (size, metric) =>
      Math.min(
        size,
        fitFontSize(ctx, metric.label, 600, size, 12, cellMaxWidth)
      ),
    opts.labelSize
  );

  const rowHeight = opts.labelSize + opts.labelGap + opts.valueSize;
  const dividerInset = opts.dividerInset ?? 14;

  metrics.forEach((metric, index) => {
    const cellX = opts.x + index * colWidth;

    if (opts.showDividers && index > 0) {
      drawDividerLine(
        ctx,
        cellX - dividerInset,
        opts.y + 4,
        cellX - dividerInset,
        opts.y + rowHeight - 4,
        opts.palette.dividerColor
      );
    }

    drawTextLine(ctx, metric.label, cellX, opts.y, {
      font: makeFont(600, fittedLabelSize),
      color: opts.palette.labelText,
      align: "left",
      palette: opts.palette,
    });
    drawTextLine(ctx, metric.value, cellX, opts.y + opts.labelSize + opts.labelGap, {
      font: makeFont(800, fittedValueSize),
      color: opts.palette.primaryText,
      align: "left",
      palette: opts.palette,
    });
  });

  return rowHeight;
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

  const headerHeight = measureHeaderHeight(kicker, titleText, kickerSize, titleSize, 12);
  const metricsHeight = measureMetricStackHeight(
    metrics.length,
    labelSize,
    heroValueSize,
    valueSize,
    labelGap,
    metricGap
  );

  const headerBottomGap = headerHeight > 0 ? 36 : 0;
  const contentHeight = headerHeight + headerBottomGap + metricsHeight;

  let cursorY = hasRoute
    ? 60
    : Math.max(60, Math.round((height - contentHeight) / 2));

  cursorY = drawHeader(ctx, {
    kicker,
    title: titleText,
    x: centerX,
    y: cursorY,
    maxWidth: maxTextWidth,
    align: "center",
    kickerSize,
    titleSize,
    gap: 12,
    kickerColor: resolveKickerColor(config.theme, config.accent, palette),
    palette,
  });

  if (headerHeight > 0) {
    cursorY += headerBottomGap;
  }

  cursorY = drawMetricStack(ctx, metrics, {
    centerX,
    startY: cursorY,
    maxWidth: maxTextWidth,
    labelSize,
    heroValueSize,
    valueSize,
    labelGap,
    metricGap,
    palette,
  });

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
      resolveVisibleAccent(config.theme, config.accent),
      palette,
      strokeWidth,
      config.theme === "photo" ? "rgba(0, 0, 0, 0.72)" : undefined,
      config.routeProgress,
      config.theme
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

  const headerHeight = measureHeaderHeight(kicker, titleText, kickerSize, titleSize, 16);
  const metricsHeight = measureMetricStackHeight(
    metrics.length,
    labelSize,
    heroValueSize,
    valueSize,
    labelGap,
    metricGap
  );

  const safeTop = 180;
  const safeBottom = 180;
  const safeHeight = height - safeTop - safeBottom;
  const headerGap = headerHeight > 0 ? (hasRoute ? 48 : 56) : 0;

  const startY = hasRoute
    ? safeTop
    : safeTop +
      Math.max(0, Math.round((safeHeight - (headerHeight + headerGap + metricsHeight)) / 2));

  const afterHeaderY = drawHeader(ctx, {
    kicker,
    title: titleText,
    x: centerX,
    y: startY,
    maxWidth: maxTextWidth,
    align: "center",
    kickerSize,
    titleSize,
    gap: 16,
    kickerColor: resolveKickerColor(config.theme, config.accent, palette),
    palette,
  });

  const metricsStartY = hasRoute
    ? height - safeBottom - metricsHeight
    : afterHeaderY + headerGap;

  if (hasRoute) {
    const routeTop = afterHeaderY + headerGap;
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
      resolveVisibleAccent(config.theme, config.accent),
      palette,
      strokeWidth,
      config.theme === "photo" ? "rgba(0, 0, 0, 0.72)" : undefined,
      config.routeProgress,
      config.theme
    );
  }

  drawMetricStack(ctx, metrics, {
    centerX,
    startY: metricsStartY,
    maxWidth: maxTextWidth,
    labelSize,
    heroValueSize,
    valueSize,
    labelGap,
    metricGap,
    palette,
  });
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
  const headerHeight = measureHeaderHeight(kicker, titleText, kickerSize, titleSize, 12);

  const startY = hasRoute
    ? padY
    : Math.max(
        padY,
        Math.round(
          (height - (headerHeight + (headerHeight > 0 ? 52 : 0) + metricsBlockHeight)) / 2
        )
      );

  const afterHeaderY = drawHeader(ctx, {
    kicker,
    title: titleText,
    x: padX,
    y: startY,
    maxWidth: contentWidth,
    align: "left",
    kickerSize,
    titleSize,
    titleWeight: 800,
    gap: 12,
    kickerColor: resolveKickerColor(config.theme, config.accent, palette),
    palette,
  });

  const metricsTopY = hasRoute
    ? height - padY - metricsBlockHeight
    : afterHeaderY + (headerHeight > 0 ? 52 : 0);

  if (hasRoute) {
    const routeTop = afterHeaderY + (headerHeight > 0 ? 32 : 0);
    const routeBottom = metricsTopY - 40;
    const routeHeight = Math.max(180, routeBottom - routeTop);

    drawRouteSilhouette(
      ctx,
      config.coords,
      { x: padX, y: routeTop, width: contentWidth, height: routeHeight, padding: 18 },
      resolveVisibleAccent(config.theme, config.accent),
      palette,
      Math.max(8, Math.round(width * 0.011)),
      config.theme === "photo" ? "rgba(0, 0, 0, 0.72)" : undefined,
      config.routeProgress,
      config.theme
    );
    drawDividerLine(ctx, padX, metricsTopY - 24, width - padX, metricsTopY - 24, palette.dividerColor, 2);
  }

  const rowOpts = {
    x: padX,
    width: contentWidth,
    labelSize,
    valueSize,
    minValueSize: 24,
    labelGap,
    colGap: isGrid2x2 ? 24 : 20,
    palette,
  };
  if (isGrid2x2) {
    drawMetricRow(ctx, metrics.slice(0, 2), { ...rowOpts, y: metricsTopY });
    drawMetricRow(ctx, metrics.slice(2, 4), { ...rowOpts, y: metricsTopY + rowHeight + rowGap });
  } else {
    drawMetricRow(ctx, metrics, { ...rowOpts, y: metricsTopY });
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

  for (let i = 1; i < 6; i += 1) {
    const gx = x + (width * i) / 6;
    ctx.beginPath();
    ctx.moveTo(gx, y + inset);
    ctx.lineTo(gx, y + height - inset);
    ctx.stroke();
  }
  for (let j = 1; j < 4; j += 1) {
    const gy = y + (height * j) / 4;
    ctx.beginPath();
    ctx.moveTo(x + inset, gy);
    ctx.lineTo(x + width - inset, gy);
    ctx.stroke();
  }

  ctx.strokeStyle = topoColor;
  ctx.lineWidth = 2;
  [0.22, 0.52, 0.78].forEach((offset, i) => {
    const baseY = y + height * offset;
    const lift = (i % 2 === 0 ? -1 : 1) * height * 0.14;
    ctx.beginPath();
    ctx.moveTo(x + inset, baseY);
    ctx.quadraticCurveTo(x + width * 0.5, baseY + lift, x + width - inset, baseY - lift * 0.45);
    ctx.stroke();
  });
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
  const visibleAccent = resolveVisibleAccent(config.theme, config.accent);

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
  const headerHeight = measureHeaderHeight(kicker, titleText, kickerSize, titleSize, 12);
  const statsHeight = labelSize + 10 + valueSize;
  const headerStatsGap = hasHeader ? 42 : 0;
  const stripHeight = Math.max(
    hasRoute ? 240 : 180,
    padY * 2 + headerHeight + headerStatsGap + statsHeight
  );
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

  drawRoundedBox(
    ctx,
    stripX,
    stripY,
    stripWidth,
    stripHeight,
    28,
    "rgba(15, 23, 42, 0.78)",
    "rgba(255, 255, 255, 0.16)",
    2
  );

  const routeBoxWidth = hasRoute ? 224 : 0;
  const leftX = stripX + padX;
  const leftWidth = stripWidth - padX * 2 - (hasRoute ? routeBoxWidth + 28 : 0);

  const afterHeaderY = drawHeader(ctx, {
    kicker,
    title: titleText,
    x: leftX,
    y: stripY + padY,
    maxWidth: leftWidth,
    align: "left",
    kickerSize,
    titleSize,
    titleWeight: 800,
    gap: 12,
    kickerColor: stripPalette.metaText,
    palette: stripPalette,
    dotColor: visibleAccent,
    dotRadius: 6,
  });

  const statsTopY = stripY + stripHeight - padY - (labelSize + 10 + valueSize);

  if (hasHeader) {
    const dividerY = Math.round((afterHeaderY + statsTopY) / 2);
    drawDividerLine(ctx, leftX, dividerY, leftX + leftWidth, dividerY, stripPalette.dividerColor);
  }

  drawMetricRow(ctx, metrics, {
    x: leftX,
    y: statsTopY,
    width: leftWidth,
    labelSize,
    valueSize,
    minValueSize: 16,
    labelGap: 10,
    colGap: 14,
    palette: stripPalette,
  });

  if (hasRoute) {
    const routeBoxX = stripX + stripWidth - padX - routeBoxWidth;
    const routeBoxY = stripY + padY;
    const routeBoxHeight = stripHeight - padY * 2;

    drawRoundedBox(
      ctx,
      routeBoxX,
      routeBoxY,
      routeBoxWidth,
      routeBoxHeight,
      18,
      "rgba(255, 255, 255, 0.06)",
      "rgba(255, 255, 255, 0.14)",
      1.5
    );
    drawRouteSilhouette(
      ctx,
      config.coords,
      { x: routeBoxX, y: routeBoxY, width: routeBoxWidth, height: routeBoxHeight, padding: 16 },
      visibleAccent,
      stripPalette,
      7,
      undefined,
      config.routeProgress,
      config.theme
    );
  }
}

function resolveCardSurface(theme: OverlayTheme, accent: string) {
  if (theme === "light") {
    return {
      cardBg: "#FFFFFF",
      cardBorder: "#E5E7EB",
      mapBg: "#F3F4F6",
      mapBorder: "#E5E7EB",
      gridColor: "rgba(17, 24, 39, 0.055)",
      topoColor: "rgba(17, 24, 39, 0.045)",
    };
  }
  if (theme === "dark") {
    return {
      cardBg: "#18181B",
      cardBorder: "rgba(255, 255, 255, 0.12)",
      mapBg: "#0F172A",
      mapBorder: "rgba(255, 255, 255, 0.1)",
      gridColor: "rgba(255, 255, 255, 0.055)",
      topoColor: "rgba(255, 255, 255, 0.045)",
    };
  }
  if (normalizeHex(accent) === INK_HEX) {
    return {
      cardBg: "rgba(255, 255, 255, 0.92)",
      cardBorder: "rgba(17, 24, 39, 0.14)",
      mapBg: "rgba(17, 24, 39, 0.05)",
      mapBorder: "rgba(17, 24, 39, 0.1)",
      gridColor: "rgba(17, 24, 39, 0.06)",
      topoColor: "rgba(17, 24, 39, 0.045)",
    };
  }
  return {
    cardBg: "rgba(15, 23, 42, 0.82)",
    cardBorder: "rgba(255, 255, 255, 0.18)",
    mapBg: "rgba(255, 255, 255, 0.06)",
    mapBorder: "rgba(255, 255, 255, 0.12)",
    gridColor: "rgba(255, 255, 255, 0.06)",
    topoColor: "rgba(255, 255, 255, 0.05)",
  };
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
  const cardW = width - inset * 2;
  const hasRoute = config.showRoute && config.coords.length >= 2;
  const kicker = buildKicker(config);
  const titleText = config.showTitle ? config.title.trim() : "";
  const metrics = buildMetrics(config);
  const visibleAccent = resolveVisibleAccent(config.theme, config.accent);
  const surface = resolveCardSurface(config.theme, config.accent);
  const cardPalette: ThemePalette = {
    ...palette,
    shadowColor: "transparent",
    shadowBlur: 0,
    shadowOffsetY: 0,
  };

  const innerPad = hasRoute ? 48 : 56;
  const innerX = cardX + innerPad;
  const innerW = cardW - innerPad * 2;
  const kickerSize = hasRoute ? 22 : 24;
  const titleSize = hasRoute ? 46 : 52;
  const isStatsOnlyGrid = !hasRoute && metrics.length >= 4;
  const labelSize = hasRoute ? 20 : 22;
  const valueSize = hasRoute
    ? metrics.length >= 4
      ? 42
      : 50
    : isStatsOnlyGrid
      ? 66
      : 56;
  const labelGap = 10;
  const rowHeight = labelSize + labelGap + valueSize;
  const rowGap = 40;
  const headerHeight = measureHeaderHeight(kicker, titleText, kickerSize, titleSize, 14);

  const cardH = hasRoute
    ? height - inset * 2
    : innerPad * 2 +
      headerHeight +
      (headerHeight > 0 ? 28 : 0) +
      50 +
      (isStatsOnlyGrid ? rowHeight * 2 + rowGap : rowHeight);
  const cardY = hasRoute ? inset : Math.max(inset, Math.round((height - cardH) / 2));

  drawRoundedBox(ctx, cardX, cardY, cardW, cardH, 32, surface.cardBg, surface.cardBorder, 2.5);

  let cursorY = drawHeader(ctx, {
    kicker,
    title: titleText,
    x: innerX,
    y: cardY + innerPad,
    maxWidth: innerW,
    align: "left",
    kickerSize,
    titleSize,
    titleWeight: 800,
    gap: 14,
    kickerColor: cardPalette.metaText,
    palette: cardPalette,
    dotColor: visibleAccent,
    dotRadius: 7,
  });

  if (!hasRoute) {
    if (headerHeight > 0) cursorY += 28;
    drawRoundedBox(ctx, innerX, cursorY, 72, 6, 3, visibleAccent);
    cursorY += 50;

    const rowOpts = {
      x: innerX,
      width: innerW,
      labelSize,
      valueSize,
      minValueSize: isStatsOnlyGrid ? 22 : 20,
      labelGap,
      colGap: 28,
      palette: cardPalette,
      showDividers: true,
      dividerInset: 16,
    };
    if (isStatsOnlyGrid) {
      drawMetricRow(ctx, metrics.slice(0, 2), { ...rowOpts, y: cursorY });
      const midY = cursorY + rowHeight + Math.round(rowGap / 2);
      drawDividerLine(ctx, innerX, midY, innerX + innerW, midY, cardPalette.dividerColor);
      drawMetricRow(ctx, metrics.slice(2, 4), { ...rowOpts, y: cursorY + rowHeight + rowGap });
    } else {
      drawMetricRow(ctx, metrics, { ...rowOpts, y: cursorY });
    }
    return;
  }

  if (headerHeight > 0) cursorY += 32;

  cursorY +=
    drawMetricRow(ctx, metrics, {
      x: innerX,
      y: cursorY,
      width: innerW,
      labelSize,
      valueSize,
      minValueSize: 18,
      labelGap,
      colGap: 26,
      palette: cardPalette,
      showDividers: true,
      dividerInset: 14,
    }) + 36;

  const mapH = Math.max(240, cardY + cardH - innerPad - cursorY);
  drawRoundedBox(ctx, innerX, cursorY, innerW, mapH, 22, surface.mapBg, surface.mapBorder, 2);
  drawDecorativeMapBackdrop(
    ctx,
    innerX,
    cursorY,
    innerW,
    mapH,
    22,
    surface.gridColor,
    surface.topoColor
  );
  drawRouteSilhouette(
    ctx,
    config.coords,
    { x: innerX, y: cursorY, width: innerW, height: mapH, padding: 36 },
    visibleAccent,
    cardPalette,
    Math.max(9, Math.round(width * 0.011)),
    undefined,
    config.routeProgress,
    config.theme
  );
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
