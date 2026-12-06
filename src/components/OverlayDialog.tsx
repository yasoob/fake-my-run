import React, { useEffect, useMemo, useState } from "react";
import { format } from "date-fns";
import { Download } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  KM_PER_MILE,
  SPORT_CONFIGS,
  calculateDurationSeconds,
  formatDistance,
  formatDuration,
  formatElevation,
  formatPaceOrSpeed,
  type SportType,
  type UnitSystem,
} from "../lib/activity";
import {
  OVERLAY_ACCENTS,
  exportOverlayPngBlob,
  renderStatsOverlay,
  type OverlayLayout,
  type OverlayRenderConfig,
  type OverlayTheme,
} from "../lib/overlayRenderer";
import { trackEvent } from "../lib/gtag";

export interface OverlayDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  coords: [number, number][];
  title: string;
  sport: SportType;
  units: UnitSystem;
  distanceMeters: number;
  durationSeconds: number;
  paceMinPerKm: number;
  elevationMeters: number;
  date: Date;
}

const LAYOUT_OPTIONS: { id: OverlayLayout; label: string }[] = [
  { id: "sticker", label: "Sticker" },
  { id: "story", label: "Story 9:16" },
  { id: "square", label: "Square 1:1" },
];

const THEME_OPTIONS: { id: OverlayTheme; label: string }[] = [
  { id: "transparent", label: "Transparent" },
  { id: "dark", label: "Dark" },
  { id: "light", label: "Light" },
];

const LIGHT_CHECKERBOARD_STYLE: React.CSSProperties = {
  backgroundImage:
    "repeating-conic-gradient(#e5e7eb 0% 25%, #f9fafb 0% 50%)",
  backgroundSize: "16px 16px",
};

const DARK_CHECKERBOARD_STYLE: React.CSSProperties = {
  backgroundImage:
    "repeating-conic-gradient(#334155 0% 25%, #475569 0% 50%)",
  backgroundSize: "16px 16px",
};

const OverlayDialog: React.FC<OverlayDialogProps> = ({
  open,
  onOpenChange,
  coords,
  title,
  sport,
  units,
  distanceMeters,
  durationSeconds,
  paceMinPerKm,
  elevationMeters,
  date,
}) => {
  const sportConfig = SPORT_CONFIGS[sport];
  const hasRouteCoords = coords.length >= 2;

  const [canvasEl, setCanvasEl] = useState<HTMLCanvasElement | null>(null);
  const [layout, setLayout] = useState<OverlayLayout>("sticker");
  const [theme, setTheme] = useState<OverlayTheme>("transparent");
  const [accent, setAccent] = useState<string>(OVERLAY_ACCENTS[0].color);
  const [showRoute, setShowRoute] = useState<boolean>(true);
  const [showTitle, setShowTitle] = useState<boolean>(true);
  const [showElevation, setShowElevation] = useState<boolean>(true);
  const [showDate, setShowDate] = useState<boolean>(true);
  const [customDistanceInput, setCustomDistanceInput] = useState<string>(() =>
    units === "imperial" ? "3.1" : "5.0"
  );
  const [isExporting, setIsExporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);

  useEffect(() => {
    setCustomDistanceInput(units === "imperial" ? "3.1" : "5.0");
  }, [units]);

  const effectiveDistanceMeters = useMemo(() => {
    if (hasRouteCoords) return distanceMeters;
    const parsed = Number.parseFloat(customDistanceInput);
    if (!Number.isFinite(parsed) || parsed <= 0) return 0;
    return units === "imperial" ? parsed * KM_PER_MILE * 1000 : parsed * 1000;
  }, [hasRouteCoords, distanceMeters, customDistanceInput, units]);

  const effectiveDurationSeconds = useMemo(() => {
    if (hasRouteCoords) return durationSeconds;
    return calculateDurationSeconds(effectiveDistanceMeters, paceMinPerKm);
  }, [hasRouteCoords, durationSeconds, effectiveDistanceMeters, paceMinPerKm]);

  const effectiveShowRoute = hasRouteCoords && showRoute;

  const renderConfig = useMemo<OverlayRenderConfig>(() => {
    const resolvedTitle = title.trim() || sportConfig.defaultName;
    return {
      coords,
      title: resolvedTitle,
      sportLabel: sportConfig.label,
      distanceText: formatDistance(effectiveDistanceMeters, units),
      durationText: formatDuration(effectiveDurationSeconds),
      paceLabel: sportConfig.metricKind === "speed" ? "Avg Speed" : "Avg Pace",
      paceText: formatPaceOrSpeed(paceMinPerKm, sport, units),
      elevationText: formatElevation(elevationMeters, units),
      dateText: format(date, "MMM d, yyyy"),
      layout,
      theme,
      accent,
      showRoute: effectiveShowRoute,
      showTitle,
      showElevation,
      showDate,
    };
  }, [
    coords,
    title,
    sportConfig.defaultName,
    sportConfig.label,
    sportConfig.metricKind,
    effectiveDistanceMeters,
    units,
    effectiveDurationSeconds,
    paceMinPerKm,
    sport,
    elevationMeters,
    date,
    layout,
    theme,
    accent,
    effectiveShowRoute,
    showTitle,
    showElevation,
    showDate,
  ]);

  useEffect(() => {
    if (!open || !canvasEl) return;
    renderStatsOverlay(canvasEl, renderConfig);
  }, [open, canvasEl, renderConfig]);

  const handleDownloadPng = async () => {
    if (!canvasEl || isExporting) return;
    setIsExporting(true);
    setExportError(null);

    try {
      renderStatsOverlay(canvasEl, renderConfig);
      const blob = await exportOverlayPngBlob(canvasEl);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      const safeName = (title.trim() || sportConfig.defaultName)
        .replace(/[^a-z0-9]/gi, "_")
        .toLowerCase();
      a.href = url;
      a.download = `${safeName}-overlay.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      trackEvent("download_overlay_png", {
        layout,
        theme,
        accent,
        sport,
        has_route: effectiveShowRoute,
      });
    } catch (err) {
      setExportError(
        err instanceof Error ? err.message : "Failed to export PNG."
      );
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-3xl max-h-[90vh] overflow-y-auto bg-white">
        <DialogHeader>
          <DialogTitle>Stats Overlay PNG Studio</DialogTitle>
          <DialogDescription>
            Export a transparent Strava-style stats sticker or story graphic for
            Instagram, TikTok, or photo overlays.
          </DialogDescription>
        </DialogHeader>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
          {/* Live preview with transparency checkerboard */}
          <div className="flex flex-col gap-2">
            <div
              className="rounded-lg border border-gray-200 p-4 flex items-center justify-center min-h-[260px]"
              style={
                theme === "transparent" && accent.toLowerCase() !== "#111827"
                  ? DARK_CHECKERBOARD_STYLE
                  : LIGHT_CHECKERBOARD_STYLE
              }
            >
              <canvas
                ref={setCanvasEl}
                className="max-h-[340px] max-w-full w-auto h-auto mx-auto rounded border border-gray-200 block"
                aria-label="Stats overlay preview"
              />
            </div>
            <p className="text-xs text-gray-500 text-center">
              {theme === "transparent"
                ? "Checkerboard shows transparent PNG background"
                : "Solid background preview"}
            </p>
          </div>

          {/* Studio controls */}
          <div className="space-y-4">
            {!hasRouteCoords && (
              <div className="rounded-lg bg-gray-100 border border-gray-200 p-3 space-y-2">
                <div className="flex items-center justify-between gap-3">
                  <label
                    htmlFor="overlay-custom-distance"
                    className="text-sm font-medium text-gray-800"
                  >
                    Custom Distance ({units === "imperial" ? "mi" : "km"})
                  </label>
                  <input
                    id="overlay-custom-distance"
                    type="number"
                    min="0.1"
                    step="0.1"
                    value={customDistanceInput}
                    onChange={(e) => setCustomDistanceInput(e.target.value)}
                    className="w-24 rounded border border-gray-300 bg-white px-2.5 py-1 text-sm text-right font-medium text-gray-900 focus:border-red-500 focus:outline-none"
                  />
                </div>
                <p className="text-xs text-gray-500">
                  No route drawn yet — generating a stats-only overlay using
                  your current pace.
                </p>
              </div>
            )}

            <div>
              <span className="block text-sm font-medium text-gray-800 mb-1.5">
                Layout
              </span>
              <div className="grid grid-cols-3 gap-1.5">
                {LAYOUT_OPTIONS.map((option) => {
                  const active = layout === option.id;
                  return (
                    <button
                      key={option.id}
                      type="button"
                      onClick={() => setLayout(option.id)}
                      className={`px-2.5 py-1.5 rounded text-xs font-semibold border transition-colors hover:cursor-pointer ${
                        active
                          ? "border-red-500 bg-red-50 text-red-600"
                          : "border-gray-200 bg-gray-100 text-gray-700 hover:border-red-300"
                      }`}
                    >
                      {option.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <span className="block text-sm font-medium text-gray-800 mb-1.5">
                Theme
              </span>
              <div className="grid grid-cols-3 gap-1.5">
                {THEME_OPTIONS.map((option) => {
                  const active = theme === option.id;
                  return (
                    <button
                      key={option.id}
                      type="button"
                      onClick={() => setTheme(option.id)}
                      className={`px-2.5 py-1.5 rounded text-xs font-semibold border transition-colors hover:cursor-pointer ${
                        active
                          ? "border-red-500 bg-red-50 text-red-600"
                          : "border-gray-200 bg-gray-100 text-gray-700 hover:border-red-300"
                      }`}
                    >
                      {option.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <span className="block text-sm font-medium text-gray-800 mb-2">
                Accent
              </span>
              <div className="flex items-center gap-3">
                {OVERLAY_ACCENTS.map((preset) => {
                  const selected = accent === preset.color;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => setAccent(preset.color)}
                      title={preset.label}
                      aria-label={preset.label}
                      aria-pressed={selected}
                      className={`w-7 h-7 rounded-full border border-gray-300 transition-transform hover:scale-105 hover:cursor-pointer ${
                        selected ? "ring-2 ring-offset-2 ring-red-500" : ""
                      }`}
                      style={{ backgroundColor: preset.color }}
                    />
                  );
                })}
              </div>
            </div>

            <div>
              <span className="block text-sm font-medium text-gray-800 mb-1.5">
                Elements
              </span>
              <div className="grid grid-cols-2 gap-2">
                <label
                  className={`flex items-center gap-2 rounded border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                    !hasRouteCoords
                      ? "border-gray-200 bg-gray-100 text-gray-400 cursor-not-allowed"
                      : effectiveShowRoute
                        ? "border-red-500 bg-red-50 text-red-700 cursor-pointer"
                        : "border-gray-200 bg-white text-gray-700 hover:border-red-300 cursor-pointer"
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={effectiveShowRoute}
                    disabled={!hasRouteCoords}
                    onChange={(e) => setShowRoute(e.target.checked)}
                    className="accent-red-500"
                  />
                  <span>Route trace</span>
                </label>

                <label
                  className={`flex items-center gap-2 rounded border px-2.5 py-1.5 text-xs font-medium cursor-pointer transition-colors ${
                    showTitle
                      ? "border-red-500 bg-red-50 text-red-700"
                      : "border-gray-200 bg-white text-gray-700 hover:border-red-300"
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={showTitle}
                    onChange={(e) => setShowTitle(e.target.checked)}
                    className="accent-red-500"
                  />
                  <span>Activity title</span>
                </label>

                <label
                  className={`flex items-center gap-2 rounded border px-2.5 py-1.5 text-xs font-medium cursor-pointer transition-colors ${
                    showElevation
                      ? "border-red-500 bg-red-50 text-red-700"
                      : "border-gray-200 bg-white text-gray-700 hover:border-red-300"
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={showElevation}
                    onChange={(e) => setShowElevation(e.target.checked)}
                    className="accent-red-500"
                  />
                  <span>Elevation</span>
                </label>

                <label
                  className={`flex items-center gap-2 rounded border px-2.5 py-1.5 text-xs font-medium cursor-pointer transition-colors ${
                    showDate
                      ? "border-red-500 bg-red-50 text-red-700"
                      : "border-gray-200 bg-white text-gray-700 hover:border-red-300"
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={showDate}
                    onChange={(e) => setShowDate(e.target.checked)}
                    className="accent-red-500"
                  />
                  <span>Date</span>
                </label>
              </div>
              {!hasRouteCoords && (
                <p className="text-xs text-gray-500 mt-1.5">
                  Draw a route on the map to include route trace
                </p>
              )}
            </div>

            {exportError && (
              <p className="text-xs text-red-600">{exportError}</p>
            )}

            <button
              type="button"
              onClick={handleDownloadPng}
              disabled={isExporting}
              className="w-full inline-flex items-center justify-center gap-2 bg-red-500 hover:bg-red-600 text-white font-bold py-2.5 px-4 rounded transition-colors hover:cursor-pointer disabled:opacity-60"
            >
              <Download className="w-4 h-4" />
              {isExporting ? "Exporting PNG…" : "Download PNG"}
            </button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default OverlayDialog;
