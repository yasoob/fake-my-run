export type OverlayLayout = "sticker" | "story" | "square";
export type OverlayTheme = "transparent" | "dark" | "light";

export interface OverlayAccentPreset {
  id: string;
  label: string;
  color: string;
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

export function getOverlayDimensions(layout: OverlayLayout): CanvasDimensions {
  switch (layout) {
    case "story":
      return { width: 1080, height: 1920 };
    case "square":
      return { width: 1080, height: 1080 };
    case "sticker":
    default:
      return { width: 1080, height: 1080 };
  }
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

function drawBackground(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  theme: OverlayTheme,
  accent: string
): void {
  if (theme === "transparent") {
    return;
  }

  ctx.save();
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
  } else {
    if (typeof ctx.createLinearGradient === "function") {
      const grad = ctx.createLinearGradient(0, 0, 0, height);
      grad.addColorStop(0, "#FFFFFF");
      grad.addColorStop(1, "#F9FAFB");
      ctx.fillStyle = grad;
    } else {
      ctx.fillStyle = "#FFFFFF";
    }
    ctx.fillRect(0, 0, width, height);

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
      color: config.theme === "transparent" ? palette.metaText : config.accent,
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
        color: config.theme === "transparent" ? palette.metaText : config.accent,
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
      color: config.theme === "transparent" ? palette.metaText : config.accent,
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
      color: config.theme === "transparent" ? palette.metaText : config.accent,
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
  drawBackground(ctx, width, height, config.theme, config.accent);

  switch (config.layout) {
    case "story":
      renderStoryLayout(ctx, width, height, config, palette);
      break;
    case "square":
      renderSquareLayout(ctx, width, height, config, palette);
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
