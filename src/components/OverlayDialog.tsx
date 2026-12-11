import React, { useEffect, useMemo, useRef, useState } from "react";
import { format } from "date-fns";
import { Download, Film, ImagePlus, X } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Slider } from "@/components/ui/slider";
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
  DEFAULT_PHOTO_DIM,
  MAX_PHOTO_DIM,
  MIN_PHOTO_DIM,
  OVERLAY_ACCENTS,
  exportOverlayPngBlob,
  renderStatsOverlay,
  type OverlayBackgroundImage,
  type OverlayLayout,
  type OverlayRenderConfig,
  type OverlayTheme,
} from "../lib/overlayRenderer";
import {
  exportOverlayVideoBlob,
  isOverlayVideoSupported,
} from "../lib/overlayVideo";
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
  { id: "card", label: "Feed Card" },
];

const THEME_OPTIONS: { id: OverlayTheme; label: string }[] = [
  { id: "transparent", label: "Transparent" },
  { id: "dark", label: "Dark" },
  { id: "light", label: "Light" },
  { id: "photo", label: "Photo" },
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

const MAX_PHOTO_EDGE = 2160;
const PHOTO_LOAD_ERROR =
  "Could not load that image. Try a JPG, PNG, or WebP photo.";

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
  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const photoUrlRef = useRef<string | null>(null);
  const pendingPhotoUrlRef = useRef<string | null>(null);
  const photoLoadIdRef = useRef<number>(0);
  const [photoImage, setPhotoImage] = useState<OverlayBackgroundImage | null>(
    null
  );
  const [photoName, setPhotoName] = useState<string | null>(null);
  const [isLoadingPhoto, setIsLoadingPhoto] = useState(false);
  const [photoDim, setPhotoDim] = useState<number>(() =>
    Math.round(DEFAULT_PHOTO_DIM * 100)
  );
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [isExportingVideo, setIsExportingVideo] = useState(false);
  const [videoProgress, setVideoProgress] = useState(0);
  const [exportError, setExportError] = useState<string | null>(null);
  const videoAbortRef = useRef<AbortController | null>(null);
  const videoSupported = useMemo(() => isOverlayVideoSupported(), []);

  const revokeUrl = (ref: React.MutableRefObject<string | null>) => {
    if (ref.current) {
      URL.revokeObjectURL(ref.current);
      ref.current = null;
    }
  };

  useEffect(() => {
    return () => {
      videoAbortRef.current?.abort();
      photoLoadIdRef.current += 1;
      revokeUrl(pendingPhotoUrlRef);
      revokeUrl(photoUrlRef);
    };
  }, []);

  useEffect(() => {
    if (!open) {
      videoAbortRef.current?.abort();
    }
  }, [open]);

  useEffect(() => {
    setCustomDistanceInput(units === "imperial" ? "3.1" : "5.0");
  }, [units]);

  const handlePhotoSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    if (file.type && !file.type.startsWith("image/")) {
      setPhotoError(PHOTO_LOAD_ERROR);
      return;
    }

    setPhotoError(null);
    setIsLoadingPhoto(true);
    revokeUrl(pendingPhotoUrlRef);

    const objectUrl = URL.createObjectURL(file);
    pendingPhotoUrlRef.current = objectUrl;
    const loadId = ++photoLoadIdRef.current;

    const img = new Image();
    img.onload = () => {
      if (photoLoadIdRef.current !== loadId) {
        URL.revokeObjectURL(objectUrl);
        return;
      }
      pendingPhotoUrlRef.current = null;

      try {
        const naturalWidth = img.naturalWidth || img.width;
        const naturalHeight = img.naturalHeight || img.height;
        if (naturalWidth <= 0 || naturalHeight <= 0) {
          URL.revokeObjectURL(objectUrl);
          setPhotoError(PHOTO_LOAD_ERROR);
          return;
        }

        const maxEdge = Math.max(naturalWidth, naturalHeight);
        const scale = maxEdge > MAX_PHOTO_EDGE ? MAX_PHOTO_EDGE / maxEdge : 1;
        const targetWidth = Math.max(1, Math.round(naturalWidth * scale));
        const targetHeight = Math.max(1, Math.round(naturalHeight * scale));

        let nextSource: CanvasImageSource = img;
        let shouldRevokeNow = false;
        const offscreen = document.createElement("canvas");
        offscreen.width = targetWidth;
        offscreen.height = targetHeight;
        const offscreenCtx = offscreen.getContext("2d");
        if (offscreenCtx) {
          offscreenCtx.drawImage(img, 0, 0, targetWidth, targetHeight);
          nextSource = offscreen;
          shouldRevokeNow = true;
        }

        revokeUrl(photoUrlRef);
        if (shouldRevokeNow) {
          URL.revokeObjectURL(objectUrl);
        } else {
          photoUrlRef.current = objectUrl;
        }

        setPhotoImage({
          source: nextSource,
          width: targetWidth,
          height: targetHeight,
        });
        setPhotoName(file.name);
      } catch {
        URL.revokeObjectURL(objectUrl);
        setPhotoError(PHOTO_LOAD_ERROR);
      } finally {
        if (photoLoadIdRef.current === loadId) {
          setIsLoadingPhoto(false);
        }
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      if (photoLoadIdRef.current !== loadId) {
        return;
      }
      pendingPhotoUrlRef.current = null;
      setIsLoadingPhoto(false);
      setPhotoError(PHOTO_LOAD_ERROR);
    };
    img.src = objectUrl;
  };

  const handleRemovePhoto = () => {
    photoLoadIdRef.current += 1;
    revokeUrl(pendingPhotoUrlRef);
    revokeUrl(photoUrlRef);
    setIsLoadingPhoto(false);
    setPhotoImage(null);
    setPhotoName(null);
    setPhotoError(null);
  };

  const handleSelectTheme = (nextTheme: OverlayTheme) => {
    setTheme(nextTheme);
    if (nextTheme === "photo" && !photoImage) {
      photoInputRef.current?.click();
    }
  };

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
      backgroundImage: theme === "photo" ? photoImage : null,
      photoDim: photoDim / 100,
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
    photoImage,
    photoDim,
  ]);

  useEffect(() => {
    if (!open || !canvasEl) return;
    renderStatsOverlay(canvasEl, renderConfig);
  }, [open, canvasEl, renderConfig]);

  const isDownloadDisabled =
    isExporting ||
    isExportingVideo ||
    isLoadingPhoto ||
    (theme === "photo" && !photoImage);

  const isVideoDisabled = isDownloadDisabled || !effectiveShowRoute;

  const downloadButtonLabel = isExporting
    ? "Exporting…"
    : isLoadingPhoto
      ? "Loading photo…"
      : theme === "photo" && !photoImage
        ? "Choose a photo to download"
        : "Download PNG";

  const handleDownloadPng = async () => {
    if (!canvasEl || isDownloadDisabled) return;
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
        has_photo: theme === "photo" && Boolean(photoImage),
      });
    } catch (err) {
      setExportError(
        err instanceof Error ? err.message : "Failed to export PNG."
      );
    } finally {
      setIsExporting(false);
    }
  };

  const handleDownloadVideo = async () => {
    if (isVideoDisabled || !videoSupported) return;

    const controller = new AbortController();
    videoAbortRef.current = controller;
    setIsExportingVideo(true);
    setVideoProgress(0);
    setExportError(null);

    const snapshotConfig = renderConfig;
    const snapshotDistance = effectiveDistanceMeters;
    const snapshotDuration = effectiveDurationSeconds;
    const snapshotTitle = title.trim() || sportConfig.defaultName;

    try {
      const { blob, extension } = await exportOverlayVideoBlob({
        baseConfig: snapshotConfig,
        totalDistanceMeters: snapshotDistance,
        totalDurationSeconds: snapshotDuration,
        units,
        onProgress: setVideoProgress,
        signal: controller.signal,
      });

      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      const safeName = snapshotTitle
        .replace(/[^a-z0-9]/gi, "_")
        .toLowerCase();
      a.href = url;
      a.download = `${safeName}-replay.${extension}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 1000);

      trackEvent("download_overlay_video", {
        layout: snapshotConfig.layout,
        theme: snapshotConfig.theme,
        accent: snapshotConfig.accent,
        sport,
        extension,
        has_photo:
          snapshotConfig.theme === "photo" &&
          Boolean(snapshotConfig.backgroundImage),
      });
    } catch (err) {
      if (
        typeof err === "object" &&
        err !== null &&
        "name" in err &&
        err.name === "AbortError"
      ) {
        return;
      }
      setExportError(
        err instanceof Error ? err.message : "Failed to export replay video."
      );
    } finally {
      if (videoAbortRef.current === controller) {
        videoAbortRef.current = null;
      }
      setIsExportingVideo(false);
      setVideoProgress(0);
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
            <p className="text-xs text-gray-600 text-center">
              {theme === "transparent"
                ? "Checkerboard shows transparent PNG background"
                : theme === "photo"
                  ? photoImage
                    ? "100% local — your photo never leaves your browser"
                    : "Choose a local photo — processed 100% in your browser"
                  : "Solid background preview"}
            </p>
          </div>

          {/* Studio controls */}
          <div className="space-y-4">
            <input
              ref={photoInputRef}
              type="file"
              accept="image/*"
              onChange={handlePhotoSelect}
              className="hidden"
            />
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
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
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
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                {THEME_OPTIONS.map((option) => {
                  const active = theme === option.id;
                  return (
                    <button
                      key={option.id}
                      type="button"
                      onClick={() => handleSelectTheme(option.id)}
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

              {theme === "photo" && (
                <div className="mt-2 bg-gray-100 border border-gray-200 rounded-lg p-2.5 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <ImagePlus className="w-3.5 h-3.5 text-gray-500 shrink-0" />
                      <span className="text-xs text-gray-700 truncate">
                        {photoName ?? "No photo selected"}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => photoInputRef.current?.click()}
                        className="px-2 py-1 rounded text-xs font-semibold border border-gray-300 bg-white text-gray-700 hover:border-red-400 hover:text-red-600 transition-colors hover:cursor-pointer"
                      >
                        {photoImage ? "Change" : "Choose photo"}
                      </button>
                      {photoImage && (
                        <button
                          type="button"
                          onClick={handleRemovePhoto}
                          aria-label="Remove photo"
                          title="Remove photo"
                          className="min-h-7 min-w-7 inline-flex items-center justify-center p-1 rounded border border-gray-300 bg-white text-gray-600 hover:border-red-400 hover:text-red-600 transition-colors hover:cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  {photoImage && (
                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-xs text-gray-600">
                        <span>Photo Dim</span>
                        <span className="font-medium tabular-nums">
                          {photoDim}%
                        </span>
                      </div>
                      <Slider
                        value={[photoDim]}
                        min={Math.round(MIN_PHOTO_DIM * 100)}
                        max={Math.round(MAX_PHOTO_DIM * 100)}
                        step={5}
                        onValueChange={(values) => {
                          if (typeof values[0] === "number") {
                            setPhotoDim(values[0]);
                          }
                        }}
                        aria-label="Photo Dim"
                        className="w-full"
                      />
                    </div>
                  )}

                  {photoError && (
                    <p className="text-xs text-red-600">{photoError}</p>
                  )}
                </div>
              )}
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

            <div className="space-y-2">
              <button
                type="button"
                onClick={handleDownloadPng}
                disabled={isDownloadDisabled}
                className="w-full inline-flex items-center justify-center gap-2 bg-red-600 hover:bg-red-700 text-white font-bold py-2.5 px-4 rounded transition-colors hover:cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed disabled:hover:bg-red-600"
              >
                <Download className="w-4 h-4" />
                {downloadButtonLabel}
              </button>

              {(effectiveShowRoute || isExportingVideo) && videoSupported && (
                isExportingVideo ? (
                  <div className="rounded-lg border border-gray-200 bg-gray-50 p-2.5 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-gray-700 tabular-nums">
                        Rendering video… {videoProgress}%
                      </span>
                      <button
                        type="button"
                        onClick={() => videoAbortRef.current?.abort()}
                        className="min-h-7 px-2.5 py-1 rounded text-xs font-semibold border border-gray-300 bg-white text-gray-700 hover:border-red-400 hover:text-red-600 transition-colors hover:cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                    <div
                      className="h-1.5 w-full overflow-hidden rounded-full bg-gray-200"
                      role="progressbar"
                      aria-valuenow={videoProgress}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-label="Video export progress"
                    >
                      <div
                        className="h-full bg-red-600 transition-[width] duration-100"
                        style={{ width: `${videoProgress}%` }}
                      />
                    </div>
                    {theme === "transparent" && (
                      <p className="text-xs text-gray-500">
                        Transparent overlays render on a solid backdrop for video
                        playback.
                      </p>
                    )}
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={handleDownloadVideo}
                    disabled={isVideoDisabled}
                    className="w-full inline-flex items-center justify-center gap-2 bg-white border border-gray-300 text-gray-800 hover:border-red-400 hover:text-red-600 text-sm font-semibold py-2 px-4 rounded transition-colors hover:cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed disabled:hover:border-gray-300 disabled:hover:text-gray-800"
                  >
                    <Film className="w-4 h-4" />
                    Export 5s Video
                  </button>
                )
              )}
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default OverlayDialog;
