import {
  Suspense,
  lazy,
  useRef,
  useEffect,
  useReducer,
  useCallback,
  useMemo,
  useState,
} from "react";
import type {
  GeoJSONSource,
  Map as MapboxMap,
  MapMouseEvent,
} from "mapbox-gl";
import "mapbox-gl/dist/mapbox-gl.css";
import { Undo2, Repeat, ArrowLeftRight, Upload, X } from "lucide-react";
import { LocationSearch } from "./components/LocationSearch";
import RunDetailsPanel from "./components/RunDetailsPanel";
import DrawTool from "./components/DrawTool";
import "./App.css";
import {
  LanguageSwitcher,
  SeoContextBanner,
  SeoSection,
} from "./components/SeoSection";
import keyIcon from "./assets/key.svg";
import githubIcon from "./assets/github.svg";
import TokenDialog from "./components/TokenDialog";
import MapErrorBoundary from "./components/MapErrorBoundary";
import {
  chunkWaypoints,
  closeLoop,
  downsampleWaypoints,
  haversineDistance,
  makeOutAndBack,
  generateCircleCoordinates,
  generateHeartCoordinates,
  generateStarCoordinates,
} from "./lib/utils";
import {
  DEFAULT_REALISM,
  FIT_DEVICES,
  SPORT_CONFIGS,
  calculateDurationSeconds,
  calculateElevationGain,
  calculateTotalDistance,
  detectDefaultUnits,
  formatDistance,
  type DrawMode,
  type RealismSettings,
  type SportType,
  type UnitSystem,
} from "./lib/activity";
import { simulateTrackPoints } from "./lib/trackSimulation";
import {
  buildActivityGpx,
  combineDateAndTime,
  parseGpxFile,
  type ActivityDetails,
} from "./lib/gpx";
import { encodeFitActivity } from "./lib/fit";
import { trackEvent } from "./lib/gtag";
import {
  clearRoute,
  commitRoute,
  createRouteHistory,
  undoRoute,
  type ConfirmedSnapAnchor,
  type RouteHistoryState,
  type RouteSnapshot,
} from "./lib/routeHistory";
import { resolveSeoPage } from "./seo/pages";

const ProfileCharts = lazy(() => import("./components/ProfileCharts"));
const OverlayDialog = lazy(() => import("./components/OverlayDialog"));

const INITIAL_CENTER: [number, number] = [-74.0242, 40.6941];
const INITIAL_ZOOM = 13;
const DEFAULT_ACCESS_TOKEN =
  "pk.eyJ1IjoieWFzb29iIiwiYSI6ImNtZHBtMGl3djBlZ2oyaW43ZDZ1MzE5M2YifQ.PLBwTXqAkzkX2EW5Kp67uw";

const DEFAULT_ACTIVITY_NAMES = new Set(
  Object.values(SPORT_CONFIGS).map((config) => config.defaultName)
);

type AlignErrorReason =
  | "unauthorized"
  | "http_error"
  | "empty_route"
  | "network_error";

class AlignRouteError extends Error {
  reason: AlignErrorReason;
  constructor(reason: AlignErrorReason, message: string) {
    super(message);
    this.reason = reason;
  }
}

interface AppState {
  route: RouteHistoryState;
  isLoadingRoute: boolean;
  sport: SportType;
  units: UnitSystem;
  pace: number;
  realism: RealismSettings;
  drawMode: DrawMode;
  showMarkers: boolean;
  autoSnapToRoads: boolean;
}

type AppAction =
  | {
      type: "COMMIT_ROUTE";
      payload: RouteSnapshot;
      recordHistory?: boolean;
    }
  | {
      type: "IMPORT_ROUTE";
      payload: {
        sport: SportType;
        pace: number;
        route: RouteSnapshot;
      };
    }
  | { type: "UNDO_ROUTE" }
  | { type: "SET_LOADING_ROUTE"; payload: boolean }
  | { type: "SET_SPORT"; payload: SportType }
  | { type: "SET_UNITS"; payload: UnitSystem }
  | { type: "SET_PACE"; payload: number }
  | { type: "SET_REALISM"; payload: Partial<RealismSettings> }
  | { type: "SET_DRAW_MODE"; payload: DrawMode }
  | { type: "SET_SHOW_MARKERS"; payload: boolean }
  | { type: "SET_AUTO_SNAP_TO_ROADS"; payload: boolean }
  | { type: "CLEAR_ALL" };

function createInitialState(): AppState {
  const sportConfig = SPORT_CONFIGS.running;
  return {
    route: createRouteHistory(),
    isLoadingRoute: false,
    sport: "running",
    units: detectDefaultUnits(),
    pace: sportConfig.defaultPaceMinPerKm,
    realism: {
      ...DEFAULT_REALISM,
      avgHeartRate: sportConfig.defaultHeartRate,
      avgCadence: sportConfig.defaultCadence,
      fitDevice: sportConfig.defaultFitDevice,
    },
    drawMode: "manual",
    showMarkers: true,
    autoSnapToRoads: false,
  };
}

function appReducer(state: AppState, action: AppAction): AppState {
  switch (action.type) {
    case "COMMIT_ROUTE":
      return {
        ...state,
        route: commitRoute(state.route, action.payload, action.recordHistory),
      };
    case "IMPORT_ROUTE": {
      const prevConfig = SPORT_CONFIGS[state.sport];
      const config = SPORT_CONFIGS[action.payload.sport];
      const nextFitDevice =
        state.realism.fitDevice === prevConfig.defaultFitDevice
          ? config.defaultFitDevice
          : state.realism.fitDevice;
      const rawRoute = action.payload.route;
      const importedRoute: RouteSnapshot = {
        ...rawRoute,
        confirmedSnap:
          rawRoute.confirmedSnap !== undefined
            ? rawRoute.confirmedSnap
            : rawRoute.snappedTrack && rawRoute.snappedTrack.length >= 2
              ? {
                  waypointCount: rawRoute.waypoints.length,
                  snappedTrack: rawRoute.snappedTrack,
                  elevations: rawRoute.elevations,
                }
              : null,
      };
      return {
        ...state,
        sport: action.payload.sport,
        pace: action.payload.pace,
        route: commitRoute(state.route, importedRoute),
        realism: {
          ...state.realism,
          avgHeartRate: config.defaultHeartRate,
          avgCadence: config.defaultCadence,
          fitDevice: nextFitDevice,
        },
      };
    }
    case "UNDO_ROUTE":
      return {
        ...state,
        route: undoRoute(state.route),
      };
    case "SET_LOADING_ROUTE":
      return { ...state, isLoadingRoute: action.payload };
    case "SET_SPORT": {
      const prevConfig = SPORT_CONFIGS[state.sport];
      const config = SPORT_CONFIGS[action.payload];
      const nextFitDevice =
        state.realism.fitDevice === prevConfig.defaultFitDevice
          ? config.defaultFitDevice
          : state.realism.fitDevice;
      return {
        ...state,
        sport: action.payload,
        pace: config.defaultPaceMinPerKm,
        realism: {
          ...state.realism,
          avgHeartRate: config.defaultHeartRate,
          avgCadence: config.defaultCadence,
          fitDevice: nextFitDevice,
        },
      };
    }
    case "SET_UNITS":
      return { ...state, units: action.payload };
    case "SET_PACE":
      return { ...state, pace: action.payload };
    case "SET_REALISM":
      return {
        ...state,
        realism: { ...state.realism, ...action.payload },
      };
    case "SET_DRAW_MODE":
      return { ...state, drawMode: action.payload };
    case "SET_SHOW_MARKERS":
      return { ...state, showMarkers: action.payload };
    case "SET_AUTO_SNAP_TO_ROADS":
      return { ...state, autoSnapToRoads: action.payload };
    case "CLEAR_ALL":
      return {
        ...state,
        route: clearRoute(state.route),
      };
    default:
      return state;
  }
}

function App() {
  const seoPage = useMemo(() => resolveSeoPage(window.location.pathname), []);
  const mapRef = useRef<MapboxMap | null>(null);
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const gpxInputRef = useRef<HTMLInputElement>(null);
  const alignRef = useRef<{
    controller: AbortController;
    source: "manual" | "auto" | "shape";
    recordHistory: boolean;
    sport: SportType;
  } | null>(null);
  const [isMapReady, setIsMapReady] = useState(false);
  const [showTokenDialog, setShowTokenDialog] = useState(false);
  const [showOverlayDialog, setShowOverlayDialog] = useState(false);
  const [mapError, setMapError] = useState<string | null>(null);
  const [targetDistanceKm, setTargetDistanceKm] = useState<number | null>(null);
  const [importFeedback, setImportFeedback] = useState<{
    kind: "success" | "error";
    message: string;
  } | null>(null);
  const [activityDetails, setActivityDetails] = useState<ActivityDetails>(
    () => ({
      name: SPORT_CONFIGS.running.defaultName,
      date: new Date(),
      time: "07:00",
      description: "",
    })
  );
  const [accessToken, setAccessToken] = useState(() => {
    const saved = localStorage.getItem("mapboxAccessToken")?.trim();
    return saved || DEFAULT_ACCESS_TOKEN;
  });

  const [state, dispatch] = useReducer(
    appReducer,
    undefined,
    createInitialState
  );

  const routeStateRef = useRef<RouteSnapshot>(state.route.current);
  routeStateRef.current = state.route.current;
  const autoSnapToRoadsRef = useRef<boolean>(state.autoSnapToRoads);
  autoSnapToRoadsRef.current = state.autoSnapToRoads;

  const { waypoints, snappedTrack, elevations } = state.route.current;
  const canUndo = state.route.past.length > 0;

  useEffect(() => {
    document.title = seoPage.title;
    document.documentElement.lang = seoPage.lang;
  }, [seoPage]);

  useEffect(() => {
    return () => {
      alignRef.current?.controller.abort();
    };
  }, []);

  const cancelPendingAlign = useCallback(() => {
    if (alignRef.current) {
      alignRef.current.controller.abort();
      alignRef.current = null;
      dispatch({ type: "SET_LOADING_ROUTE", payload: false });
    }
  }, []);

  const activeCoords = useMemo(
    () => snappedTrack ?? waypoints,
    [snappedTrack, waypoints]
  );

  const distance = useMemo(
    () => calculateTotalDistance(activeCoords),
    [activeCoords]
  );

  const duration = useMemo(
    () => calculateDurationSeconds(distance, state.pace),
    [distance, state.pace]
  );

  const elevation = useMemo(
    () => calculateElevationGain(elevations),
    [elevations]
  );

  const queryElevations = useCallback((coords: [number, number][]): number[] => {
    const map = mapRef.current;
    if (!map || coords.length === 0) return [];
    return coords.map((c) => map.queryTerrainElevation(c) ?? 0);
  }, []);

  const commitWaypoints = useCallback(
    (nextWaypoints: [number, number][]) => {
      dispatch({
        type: "COMMIT_ROUTE",
        payload: {
          waypoints: nextWaypoints,
          snappedTrack: null,
          elevations: queryElevations(nextWaypoints),
          confirmedSnap: null,
        },
      });
    },
    [queryElevations]
  );

  function getSafeFileName() {
    return (
      activityDetails.name.trim() || SPORT_CONFIGS[state.sport].defaultName
    )
      .replace(/[^a-z0-9]/gi, "_")
      .toLowerCase();
  }

  function triggerBlobDownload(blob: Blob, filename: string) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  function downloadGpx() {
    if (activeCoords.length < 2) return;

    trackEvent("download_gpx", {
      sport: state.sport,
      units: state.units,
      draw_mode: state.drawMode,
      distance_km: Number((distance / 1000).toFixed(2)),
      point_count: activeCoords.length,
      is_aligned: Boolean(snappedTrack),
      pace_variability: state.realism.paceVariability,
      pacing: state.realism.pacingStrategy,
    });

    const startDateTime = combineDateAndTime(
      activityDetails.date,
      activityDetails.time
    );
    const simulatedPoints = simulateTrackPoints(
      activeCoords,
      elevations,
      startDateTime,
      state.pace,
      state.sport,
      state.realism
    );
    const xmlString = buildActivityGpx(
      simulatedPoints,
      activityDetails,
      state.sport
    );

    const blob = new Blob([xmlString], { type: "application/gpx+xml" });
    triggerBlobDownload(blob, `${getSafeFileName()}.gpx`);
  }

  function downloadFit() {
    if (activeCoords.length < 2) return;

    const startDateTime = combineDateAndTime(
      activityDetails.date,
      activityDetails.time
    );
    const simulatedPoints = simulateTrackPoints(
      activeCoords,
      elevations,
      startDateTime,
      state.pace,
      state.sport,
      state.realism
    );
    const activityName =
      activityDetails.name.trim() || SPORT_CONFIGS[state.sport].defaultName;
    const fitDevice =
      FIT_DEVICES[state.realism.fitDevice] ??
      FIT_DEVICES["garmin-forerunner-265"];
    const fitBytes = encodeFitActivity({
      name: activityName,
      sport: state.sport,
      startTime: startDateTime,
      points: simulatedPoints,
      totalDistanceMeters: distance,
      totalAscentMeters: elevation,
      manufacturerId: fitDevice.manufacturerId,
      productId: fitDevice.productId,
      productName: fitDevice.productName,
    });

    trackEvent("download_fit", {
      sport: state.sport,
      units: state.units,
      draw_mode: state.drawMode,
      distance_km: Number((distance / 1000).toFixed(2)),
      point_count: activeCoords.length,
      is_aligned: Boolean(snappedTrack),
      include_hr: state.realism.includeHeartRate,
      include_cadence: state.realism.includeCadence,
      device: state.realism.fitDevice,
      pacing: state.realism.pacingStrategy,
    });

    const blob = new Blob([new Uint8Array(fitBytes)], {
      type: "application/octet-stream",
    });
    triggerBlobDownload(blob, `${getSafeFileName()}.fit`);
  }

  const handleOpenOverlay = () => {
    trackEvent("open_overlay_modal", {
      sport: state.sport,
      has_route: activeCoords.length >= 2,
    });
    setShowOverlayDialog(true);
  };

  const handleGpxFileChange = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    try {
      const xml = await file.text();
      const parsed = parseGpxFile(xml);
      const sportConfig = SPORT_CONFIGS[parsed.sport];
      const importedWaypoints = downsampleWaypoints(parsed.coordinates, 30);

      const hasElevations = parsed.elevations.some((ele) => ele !== 0);
      const importedElevations = hasElevations
        ? parsed.elevations
        : queryElevations(parsed.coordinates);

      const rawPace =
        parsed.inferredPaceMinPerKm ?? sportConfig.defaultPaceMinPerKm;
      const clampedPace = Math.min(
        sportConfig.maxPaceMinPerKm,
        Math.max(sportConfig.minPaceMinPerKm, rawPace)
      );

      cancelPendingAlign();
      dispatch({
        type: "IMPORT_ROUTE",
        payload: {
          sport: parsed.sport,
          pace: clampedPace,
          route: {
            waypoints: importedWaypoints,
            snappedTrack: parsed.coordinates,
            elevations: importedElevations,
            confirmedSnap:
              parsed.coordinates.length >= 2
                ? {
                    waypointCount: importedWaypoints.length,
                    snappedTrack: parsed.coordinates,
                    elevations: importedElevations,
                  }
                : null,
          },
        },
      });

      const resolvedName = parsed.name?.trim() || sportConfig.defaultName;
      setActivityDetails((prev) => {
        let nextDate = prev.date;
        let nextTime = prev.time;
        if (parsed.startDate) {
          nextDate = parsed.startDate;
          nextTime = `${String(parsed.startDate.getHours()).padStart(2, "0")}:${String(
            parsed.startDate.getMinutes()
          ).padStart(2, "0")}`;
        }
        return {
          name: resolvedName,
          description: parsed.description ?? "",
          date: nextDate,
          time: nextTime,
        };
      });

      const map = mapRef.current;
      if (map && parsed.coordinates.length >= 2) {
        let minLng = Infinity;
        let maxLng = -Infinity;
        let minLat = Infinity;
        let maxLat = -Infinity;
        for (const [lng, lat] of parsed.coordinates) {
          if (lng < minLng) minLng = lng;
          if (lng > maxLng) maxLng = lng;
          if (lat < minLat) minLat = lat;
          if (lat > maxLat) maxLat = lat;
        }
        map.fitBounds(
          [
            [minLng, minLat],
            [maxLng, maxLat],
          ],
          { padding: 60, maxZoom: 15, duration: 800 }
        );
      }

      const importedDistance = calculateTotalDistance(parsed.coordinates);
      setImportFeedback({
        kind: "success",
        message: `Imported '${resolvedName}' (${formatDistance(importedDistance, state.units)})`,
      });

      trackEvent("import_gpx", {
        sport: parsed.sport,
        point_count: parsed.coordinates.length,
      });
    } catch (err) {
      setImportFeedback({
        kind: "error",
        message:
          err instanceof Error
            ? err.message
            : "Could not import GPX file. Please select a valid .gpx file.",
      });
    }
  };

  const handleRetrieve = (coords: [number, number]) => {
    mapRef.current?.flyTo({
      center: coords,
      essential: true,
    });
  };

  // Initialize map lazily with dynamic mapbox-gl import
  const [mapRetryCount, setMapRetryCount] = useState(0);

  useEffect(() => {
    let cancelled = false;
    let mapLoaded = false;
    let mapInstance: MapboxMap | null = null;

    async function initializeMap() {
      if (!mapContainerRef.current) return;

      try {
        setMapError(null);
        setIsMapReady(false);

        const mapboxgl = (await import("mapbox-gl")).default;
        if (cancelled || !mapContainerRef.current) return;

        mapboxgl.accessToken = accessToken;

        const map = new mapboxgl.Map({
          container: mapContainerRef.current,
          style: "mapbox://styles/mapbox/streets-v12",
          center: INITIAL_CENTER,
          zoom: INITIAL_ZOOM,
        });

        mapInstance = map;
        mapRef.current = map;

        map.on("error", (e) => {
          console.error("Mapbox error:", e);
          const msg = e.error?.message ?? "";
          if (msg.includes("Unauthorized") || msg.includes("401")) {
            setMapError(
              "Invalid access token. Please update your Mapbox access token."
            );
            setShowTokenDialog(true);
          } else if (!mapLoaded) {
            setMapError(
              "Failed to load map resources. Please check your internet connection."
            );
          }
        });

        map.on("load", () => {
          if (cancelled) return;
          mapLoaded = true;
          try {
            map.addSource("mapbox-dem", {
              type: "raster-dem",
              url: "mapbox://mapbox.terrain-rgb",
              tileSize: 512,
              maxzoom: 14,
            });
            map.setTerrain({ source: "mapbox-dem", exaggeration: 1.5 });
          } catch (error) {
            console.error("Failed to add terrain:", error);
          }
          setIsMapReady(true);
        });

        try {
          map.addControl(
            new mapboxgl.GeolocateControl({
              positionOptions: {
                enableHighAccuracy: false,
              },
              trackUserLocation: false,
              showUserHeading: false,
              showAccuracyCircle: false,
              showUserLocation: false,
            })
          );
        } catch (error) {
          console.error("Failed to add geolocate control:", error);
        }
      } catch (error) {
        if (cancelled) return;
        console.error("Failed to initialize map:", error);
        setMapError(
          "Failed to initialize the map. Please check your access token."
        );
        setShowTokenDialog(true);
      }
    }

    initializeMap();

    return () => {
      cancelled = true;
      setIsMapReady(false);
      if (mapInstance) {
        mapInstance.remove();
      }
      if (mapRef.current === mapInstance) {
        mapRef.current = null;
      }
    };
  }, [accessToken, mapRetryCount]);

  // Sync route line and waypoint circle layer declaratively (zero DOM markers)
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !isMapReady) return;

    const lineData = {
      type: "Feature" as const,
      geometry: {
        type: "LineString" as const,
        coordinates: activeCoords,
      },
      properties: {},
    };

    if (map.getSource("line")) {
      (map.getSource("line") as GeoJSONSource).setData(lineData);
    } else {
      map.addSource("line", { type: "geojson", data: lineData });
      map.addLayer({
        id: "line",
        type: "line",
        source: "line",
        layout: { "line-join": "round", "line-cap": "round" },
        paint: { "line-color": "#ff0000", "line-width": 3 },
      });
    }

    const markerData = {
      type: "FeatureCollection" as const,
      features: waypoints.map((coord) => ({
        type: "Feature" as const,
        geometry: {
          type: "Point" as const,
          coordinates: coord,
        },
        properties: {},
      })),
    };

    if (map.getSource("markers")) {
      (map.getSource("markers") as GeoJSONSource).setData(markerData);
    } else {
      map.addSource("markers", { type: "geojson", data: markerData });
      map.addLayer({
        id: "markers",
        type: "circle",
        source: "markers",
        paint: {
          "circle-radius": 6,
          "circle-color": "#fb2c36",
          "circle-stroke-color": "#ffffff",
          "circle-stroke-width": 2,
        },
      });
    }

    if (map.getLayer("markers")) {
      map.setLayoutProperty(
        "markers",
        "visibility",
        state.showMarkers ? "visible" : "none"
      );
    }
  }, [isMapReady, activeCoords, waypoints, state.showMarkers]);

  const alignPathToRoad = useCallback(
    async (
      explicitWaypoints?: [number, number][],
      options?: {
        source?: "manual" | "auto" | "shape";
        recordHistory?: boolean;
        silentError?: boolean;
        anchor?: ConfirmedSnapAnchor;
        allWaypoints?: [number, number][];
        sport?: SportType;
        mapboxProfile?: "walking" | "cycling";
      }
    ) => {
      const targetWaypoints = explicitWaypoints ?? routeStateRef.current.waypoints;
      if (!Array.isArray(targetWaypoints) || targetWaypoints.length < 2) return;

      const source = options?.source ?? "manual";
      const recordHistory = options?.recordHistory ?? true;
      const silentError = options?.silentError ?? false;
      const anchor = options?.anchor;
      const committedWaypoints = options?.allWaypoints ?? targetWaypoints;
      const alignSport = options?.sport ?? state.sport;
      const profile =
        options?.mapboxProfile ?? SPORT_CONFIGS[alignSport].mapboxProfile;

      alignRef.current?.controller.abort();
      const controller = new AbortController();
      const activeAlign = {
        controller,
        source,
        recordHistory,
        sport: alignSport,
      };
      alignRef.current = activeAlign;

      const chunks = chunkWaypoints(targetWaypoints, 25);

      trackEvent("align_path_to_road", {
        points: targetWaypoints.length,
        chunks: chunks.length,
        profile,
      });

      dispatch({ type: "SET_LOADING_ROUTE", payload: true });
      try {
        const snappedCoords: [number, number][] = [];

        for (let i = 0; i < chunks.length; i++) {
          const chunk = chunks[i];
          const coordsStr = chunk.map((c) => `${c[0]},${c[1]}`).join(";");
          const url = `https://api.mapbox.com/directions/v5/mapbox/${profile}/${coordsStr}?geometries=geojson&access_token=${accessToken}`;

          const res = await fetch(url, { signal: controller.signal });
          if (controller.signal.aborted) return;
          if (!res.ok) {
            if (res.status === 401) {
              trackEvent("align_path_error", { error_reason: "unauthorized" });
              setMapError("Invalid access token for routing API.");
              setShowTokenDialog(true);
              return;
            }
            throw new AlignRouteError(
              "http_error",
              `Routing API error: ${res.status}`
            );
          }

          const data = (await res.json()) as {
            routes?: Array<{ geometry?: { coordinates?: [number, number][] } }>;
          };
          if (controller.signal.aborted) return;
          const chunkCoords = data.routes?.[0]?.geometry?.coordinates;
          if (!chunkCoords || chunkCoords.length === 0) {
            throw new AlignRouteError(
              "empty_route",
              "Invalid route response from Mapbox API"
            );
          }

          if (snappedCoords.length === 0) {
            snappedCoords.push(...chunkCoords);
          } else {
            const chunkSeamDist = haversineDistance(
              snappedCoords[snappedCoords.length - 1],
              chunkCoords[0]
            );
            snappedCoords.push(
              ...(chunkSeamDist < 1 ? chunkCoords.slice(1) : chunkCoords)
            );
          }
        }

        if (controller.signal.aborted) return;

        let finalTrack: [number, number][];
        let finalElevations: number[];

        if (anchor) {
          const suffixElevs = queryElevations(snappedCoords);
          const seamDist = haversineDistance(
            anchor.snappedTrack[anchor.snappedTrack.length - 1],
            snappedCoords[0]
          );
          const dropSeam = seamDist < 1;
          const stitchedSuffixCoords = dropSeam
            ? snappedCoords.slice(1)
            : snappedCoords;
          const stitchedSuffixElevs = dropSeam
            ? suffixElevs.slice(1)
            : suffixElevs;

          finalTrack = [...anchor.snappedTrack, ...stitchedSuffixCoords];
          if (
            anchor.elevations.length === anchor.snappedTrack.length &&
            suffixElevs.length === snappedCoords.length
          ) {
            finalElevations = [...anchor.elevations, ...stitchedSuffixElevs];
          } else {
            finalElevations = queryElevations(finalTrack);
          }
        } else {
          finalTrack = snappedCoords;
          finalElevations = queryElevations(finalTrack);
        }

        const confirmedSnap: ConfirmedSnapAnchor = {
          waypointCount: committedWaypoints.length,
          snappedTrack: finalTrack,
          elevations: finalElevations,
        };

        dispatch({
          type: "COMMIT_ROUTE",
          payload: {
            waypoints: committedWaypoints,
            snappedTrack: finalTrack,
            elevations: finalElevations,
            confirmedSnap,
          },
          recordHistory,
        });
      } catch (err) {
        if (controller.signal.aborted) return;
        console.error("Failed to align path:", err);
        const errorReason: AlignErrorReason =
          err instanceof AlignRouteError ? err.reason : "network_error";
        trackEvent("align_path_error", { error_reason: errorReason });
        if (!silentError) {
          setMapError(
            "Failed to connect to routing service. Please try again."
          );
        }
      } finally {
        if (alignRef.current === activeAlign) {
          alignRef.current = null;
          dispatch({ type: "SET_LOADING_ROUTE", payload: false });
        }
      }
    },
    [state.sport, accessToken, queryElevations]
  );

  const handleMapClick = useCallback(
    async (e: MapMouseEvent) => {
      const lngLat: [number, number] = [e.lngLat.lng, e.lngLat.lat];
      const map = mapRef.current;
      if (!map) return;
      const currentZoom = map.getZoom();
      const targetKm = targetDistanceKm ?? undefined;

      cancelPendingAlign();

      if (state.drawMode === "manual") {
        const current = routeStateRef.current;
        const nextWaypoints: [number, number][] = [...current.waypoints, lngLat];
        const anchor: ConfirmedSnapAnchor | null =
          current.confirmedSnap ??
          (current.snappedTrack && current.snappedTrack.length >= 2
            ? {
                waypointCount: current.waypoints.length,
                snappedTrack: current.snappedTrack,
                elevations: current.elevations,
              }
            : null);

        if (
          anchor &&
          anchor.waypointCount >= 1 &&
          anchor.waypointCount < nextWaypoints.length
        ) {
          const unsnappedTail = nextWaypoints.slice(anchor.waypointCount);
          const tailElevs = queryElevations(unsnappedTail);
          const resolvedTailElevs =
            tailElevs.length === unsnappedTail.length
              ? tailElevs
              : new Array<number>(unsnappedTail.length).fill(0);
          const provisionalTrack = [...anchor.snappedTrack, ...unsnappedTail];
          const provisionalElevs =
            anchor.elevations.length === anchor.snappedTrack.length
              ? [...anchor.elevations, ...resolvedTailElevs]
              : queryElevations(provisionalTrack);

          dispatch({
            type: "COMMIT_ROUTE",
            payload: {
              waypoints: nextWaypoints,
              snappedTrack: provisionalTrack,
              elevations: provisionalElevs,
              confirmedSnap: anchor,
            },
          });

          if (autoSnapToRoadsRef.current && nextWaypoints.length >= 2) {
            const suffixWaypoints: [number, number][] = [
              anchor.snappedTrack[anchor.snappedTrack.length - 1],
              ...unsnappedTail,
            ];
            await alignPathToRoad(suffixWaypoints, {
              source: "auto",
              recordHistory: false,
              silentError: true,
              anchor,
              allWaypoints: nextWaypoints,
            });
          }
        } else {
          commitWaypoints(nextWaypoints);
          if (autoSnapToRoadsRef.current && nextWaypoints.length >= 2) {
            await alignPathToRoad(nextWaypoints, {
              source: "auto",
              recordHistory: false,
              silentError: true,
            });
          }
        }
      } else {
        let shapeCoords: [number, number][];
        if (state.drawMode === "circle") {
          shapeCoords = generateCircleCoordinates(
            lngLat,
            currentZoom,
            1,
            targetKm
          );
        } else if (state.drawMode === "heart") {
          shapeCoords = generateHeartCoordinates(
            lngLat,
            currentZoom,
            0.01,
            targetKm
          );
        } else {
          shapeCoords = generateStarCoordinates(lngLat, currentZoom, targetKm);
        }

        commitWaypoints(shapeCoords);
        await alignPathToRoad(shapeCoords, {
          source: "shape",
          recordHistory: false,
        });
      }
    },
    [
      state.drawMode,
      targetDistanceKm,
      alignPathToRoad,
      commitWaypoints,
      cancelPendingAlign,
      queryElevations,
    ]
  );

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !isMapReady) return;

    const clickHandler = (e: MapMouseEvent) => {
      void handleMapClick(e);
    };

    map.on("click", clickHandler);
    return () => {
      map.off("click", clickHandler);
    };
  }, [isMapReady, handleMapClick]);

  const handleSaveToken = (newToken: string) => {
    const trimmed = newToken.trim();
    if (!trimmed) {
      handleResetToken();
      return;
    }
    setAccessToken(trimmed);
    localStorage.setItem("mapboxAccessToken", trimmed);
  };

  const handleResetToken = () => {
    localStorage.removeItem("mapboxAccessToken");
    setAccessToken(DEFAULT_ACCESS_TOKEN);
  };

  const handleUnitsToggle = (nextUnits: UnitSystem) => {
    if (nextUnits === state.units) return;
    trackEvent("change_units", { units: nextUnits });
    dispatch({ type: "SET_UNITS", payload: nextUnits });
    setTargetDistanceKm(null);
  };

  const handleSportChange = (nextSport: SportType) => {
    const nextProfile = SPORT_CONFIGS[nextSport].mapboxProfile;
    const profileChanged =
      nextProfile !== SPORT_CONFIGS[state.sport].mapboxProfile;

    dispatch({ type: "SET_SPORT", payload: nextSport });
    setActivityDetails((prev) => {
      const trimmed = prev.name.trim();
      if (!trimmed || DEFAULT_ACTIVITY_NAMES.has(trimmed)) {
        return { ...prev, name: SPORT_CONFIGS[nextSport].defaultName };
      }
      return prev;
    });

    const pending = alignRef.current;
    if (
      pending &&
      (profileChanged ||
        nextProfile !== SPORT_CONFIGS[pending.sport].mapboxProfile)
    ) {
      cancelPendingAlign();

      const current = routeStateRef.current;
      if (current.waypoints.length >= 2) {
        if (pending.source === "auto") {
          if (autoSnapToRoadsRef.current) {
            const anchor = current.confirmedSnap;
            if (
              anchor &&
              anchor.waypointCount >= 1 &&
              anchor.waypointCount < current.waypoints.length
            ) {
              const suffixWaypoints: [number, number][] = [
                anchor.snappedTrack[anchor.snappedTrack.length - 1],
                ...current.waypoints.slice(anchor.waypointCount),
              ];
              void alignPathToRoad(suffixWaypoints, {
                source: "auto",
                recordHistory: pending.recordHistory,
                silentError: !pending.recordHistory,
                anchor,
                allWaypoints: current.waypoints,
                sport: nextSport,
                mapboxProfile: nextProfile,
              });
            } else {
              void alignPathToRoad(current.waypoints, {
                source: "auto",
                recordHistory: pending.recordHistory,
                silentError: !pending.recordHistory,
                sport: nextSport,
                mapboxProfile: nextProfile,
              });
            }
          }
        } else {
          void alignPathToRoad(current.waypoints, {
            source: pending.source,
            recordHistory: pending.recordHistory,
            sport: nextSport,
            mapboxProfile: nextProfile,
          });
        }
      }
    }
  };

  const handleUndo = () => {
    if (alignRef.current) {
      const wasStandaloneAlign = alignRef.current.recordHistory;
      cancelPendingAlign();
      if (wasStandaloneAlign) {
        return;
      }
    }
    if (!canUndo) return;
    trackEvent("undo_waypoint");
    dispatch({ type: "UNDO_ROUTE" });
  };

  const handleCloseLoop = () => {
    if (waypoints.length < 2) return;
    const looped = closeLoop(waypoints);
    if (looped.length === waypoints.length) return;
    cancelPendingAlign();
    trackEvent("close_loop", { points: looped.length });
    commitWaypoints(looped);
  };

  const handleOutAndBack = () => {
    if (waypoints.length < 2) return;
    cancelPendingAlign();
    const outAndBack = makeOutAndBack(waypoints);
    trackEvent("out_and_back", { points: outAndBack.length });
    commitWaypoints(outAndBack);
  };

  const clearMarkers = () => {
    cancelPendingAlign();
    trackEvent("clear_markers");
    dispatch({ type: "CLEAR_ALL" });
  };

  const handleAutoSnapToRoadsChange = (enabled: boolean) => {
    autoSnapToRoadsRef.current = enabled;
    dispatch({ type: "SET_AUTO_SNAP_TO_ROADS", payload: enabled });
    if (!enabled) {
      if (alignRef.current?.source === "auto") {
        cancelPendingAlign();
      }
      return;
    }
    if (alignRef.current !== null) {
      return;
    }
    const current = routeStateRef.current;
    if (current.waypoints.length >= 2) {
      const anchor = current.confirmedSnap;
      if (
        anchor &&
        anchor.waypointCount >= 1 &&
        anchor.waypointCount < current.waypoints.length
      ) {
        const suffixWaypoints: [number, number][] = [
          anchor.snappedTrack[anchor.snappedTrack.length - 1],
          ...current.waypoints.slice(anchor.waypointCount),
        ];
        void alignPathToRoad(suffixWaypoints, {
          source: "auto",
          recordHistory: true,
          anchor,
          allWaypoints: current.waypoints,
        });
      } else if (!current.snappedTrack) {
        void alignPathToRoad(current.waypoints, {
          source: "auto",
          recordHistory: true,
        });
      }
    }
  };

  return (
    <>
      <header className="w-full flex items-center justify-between px-4 py-3 bg-red-600 text-white shadow-md gap-3">
        <div className="flex items-center gap-2.5">
          {seoPage.slug === "" ? (
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
              Fake My Run
            </h1>
          ) : (
            <a
              href="/"
              className="text-2xl sm:text-3xl font-bold tracking-tight hover:opacity-95"
            >
              Fake My Run
            </a>
          )}
          <span className="hidden sm:inline-flex items-center rounded-full bg-red-700 border border-white/25 px-2.5 py-0.5 text-xs font-medium text-white">
            100% Free
          </span>
        </div>

        <div className="flex items-center gap-2">
          <LanguageSwitcher currentPage={seoPage} />

          <div
            role="group"
            aria-label="Distance units"
            className="inline-flex items-center rounded-full bg-red-700 p-0.5 border border-white/25 text-xs font-semibold"
          >
            <button
              type="button"
              onClick={() => handleUnitsToggle("metric")}
              className={`min-h-7 min-w-7 px-2.5 py-1 rounded-full transition-colors hover:cursor-pointer ${
                state.units === "metric"
                  ? "bg-white text-red-700 shadow-sm"
                  : "text-white hover:bg-red-800/60"
              }`}
            >
              km
            </button>
            <button
              type="button"
              onClick={() => handleUnitsToggle("imperial")}
              className={`min-h-7 min-w-7 px-2.5 py-1 rounded-full transition-colors hover:cursor-pointer ${
                state.units === "imperial"
                  ? "bg-white text-red-700 shadow-sm"
                  : "text-white hover:bg-red-800/60"
              }`}
            >
              mi
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowTokenDialog(true)}
            className="p-2 hover:bg-red-700 rounded-full transition-colors hover:cursor-pointer"
            title="Set Mapbox Access Token"
            aria-label="Set Mapbox Access Token"
          >
            <img
              src={keyIcon}
              alt="Set Access Token"
              className="w-5 h-5 filter brightness-0 invert"
            />
          </button>
          <a
            href="https://github.com/yasoob/fake-my-run"
            target="_blank"
            rel="noopener noreferrer"
            className="p-2 hover:bg-red-700 rounded-full transition-colors hover:cursor-pointer"
            title="View on GitHub"
          >
            <img
              src={githubIcon}
              alt="View on GitHub"
              className="w-5 h-5 filter brightness-0 invert"
            />
          </a>
        </div>
      </header>

      <TokenDialog
        isOpen={showTokenDialog}
        currentToken={accessToken}
        onClose={() => setShowTokenDialog(false)}
        onSave={handleSaveToken}
        onReset={handleResetToken}
      />

      {seoPage.slug !== "" && <SeoContextBanner page={seoPage} />}

      <main className="grid grid-cols-12 min-h-screen">
        <div className="col-span-12 md:col-span-8 md:col-start-1 md:row-start-1 relative">
          <div className="h-[400px] md:h-[800px] w-full relative">
            <div className="absolute top-2 left-2 z-30 w-[calc(100%-1rem-39px)] flex gap-2">
              <div className="flex-1">
                <LocationSearch
                  onSelect={handleRetrieve}
                  placeholder="Search location"
                />
              </div>
              <button
                type="button"
                onClick={clearMarkers}
                className="bg-red-600 text-white px-3 rounded hover:bg-red-700 hover:cursor-pointer font-medium"
              >
                Clear
              </button>
            </div>

            <MapErrorBoundary onTokenError={() => setShowTokenDialog(true)}>
              <div
                id="map-container"
                className="w-full h-full"
                ref={mapContainerRef}
              >
                {mapError && (
                  <div className="absolute inset-0 flex items-center justify-center bg-gray-100 z-20">
                    <div className="text-center p-4 text-base space-y-3">
                      <p className="text-red-600">{mapError}</p>
                      <div className="flex items-center justify-center gap-2">
                        <button
                          type="button"
                          onClick={() => setMapRetryCount((c) => c + 1)}
                          className="bg-white text-gray-800 border border-gray-300 px-4 py-2 rounded hover:bg-gray-50 hover:cursor-pointer"
                        >
                          Retry
                        </button>
                        <button
                          type="button"
                          onClick={() => setShowTokenDialog(true)}
                          className="bg-red-600 text-white px-4 py-2 rounded hover:bg-red-700 hover:cursor-pointer"
                        >
                          Update Access Token
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </MapErrorBoundary>

            {importFeedback && (
              <div
                role="status"
                className={`absolute top-14 left-1/2 -translate-x-1/2 z-30 flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-medium shadow-md max-w-[calc(100%-2rem)] ${
                  importFeedback.kind === "success"
                    ? "bg-white border-gray-200 text-gray-800"
                    : "bg-red-50 border-red-200 text-red-700"
                }`}
              >
                <span className="truncate">{importFeedback.message}</span>
                <button
                  type="button"
                  onClick={() => setImportFeedback(null)}
                  aria-label="Dismiss message"
                  className="min-h-7 min-w-7 inline-flex items-center justify-center rounded-full text-gray-600 hover:text-gray-900 hover:bg-gray-100 hover:cursor-pointer shrink-0"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {(canUndo || waypoints.length >= 2) && (
              <div className="absolute bottom-4 left-4 right-36 z-30 flex flex-wrap items-center gap-2">
                {canUndo && (
                  <button
                    type="button"
                    onClick={handleUndo}
                    className="inline-flex items-center gap-1.5 bg-white text-gray-800 border border-gray-300 px-3 py-2 rounded shadow-md text-sm font-medium hover:bg-gray-50 hover:cursor-pointer"
                    title="Undo last route change"
                  >
                    <Undo2 className="w-4 h-4" />
                    Undo
                  </button>
                )}
                {waypoints.length >= 2 && (
                  <>
                    <button
                      type="button"
                      onClick={handleCloseLoop}
                      className="inline-flex items-center gap-1.5 bg-white text-gray-800 border border-gray-300 px-3 py-2 rounded shadow-md text-sm font-medium hover:bg-gray-50 hover:cursor-pointer"
                      title="Close route back to start"
                    >
                      <Repeat className="w-4 h-4" />
                      Loop
                    </button>
                    <button
                      type="button"
                      onClick={handleOutAndBack}
                      className="inline-flex items-center gap-1.5 bg-white text-gray-800 border border-gray-300 px-3 py-2 rounded shadow-md text-sm font-medium hover:bg-gray-50 hover:cursor-pointer"
                      title="Mirror route back to start"
                    >
                      <ArrowLeftRight className="w-4 h-4" />
                      Out &amp; Back
                    </button>
                    <button
                      type="button"
                      onClick={() => alignPathToRoad()}
                      disabled={state.isLoadingRoute}
                      className="bg-red-600 text-white px-4 py-2 rounded shadow-md text-sm font-medium hover:bg-red-700 hover:cursor-pointer disabled:opacity-60"
                    >
                      {state.isLoadingRoute
                        ? "Aligning…"
                        : "✨ Align Path to Road"}
                    </button>
                  </>
                )}
              </div>
            )}

            <div className="absolute bottom-8 right-3 z-30">
              <input
                ref={gpxInputRef}
                type="file"
                aria-label="Import GPX file"
                accept=".gpx,application/gpx+xml,text/xml"
                className="hidden"
                onChange={handleGpxFileChange}
              />
              <button
                type="button"
                onClick={() => gpxInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-full bg-white text-gray-800 border border-gray-300 px-3.5 py-2 shadow-md text-sm font-medium hover:bg-gray-50 hover:cursor-pointer"
                title="Import an existing GPX file to edit"
              >
                <Upload className="w-4 h-4 text-red-600" />
                Import GPX
              </button>
            </div>
          </div>
        </div>

        <div className="col-span-12 md:col-span-4 md:col-start-9 md:row-start-1 md:row-span-2 bg-white p-6 space-y-4 md:sticky md:top-0 md:self-start md:max-h-screen md:overflow-y-auto">
          <DrawTool
            sport={state.sport}
            onSportChange={handleSportChange}
            units={state.units}
            selectedMode={state.drawMode}
            onModeChange={(mode) =>
              dispatch({ type: "SET_DRAW_MODE", payload: mode })
            }
            targetDistanceKm={targetDistanceKm}
            onTargetDistanceChange={setTargetDistanceKm}
            showMarkers={state.showMarkers}
            onShowMarkersChange={(show) =>
              dispatch({ type: "SET_SHOW_MARKERS", payload: show })
            }
            autoSnapToRoads={state.autoSnapToRoads}
            onAutoSnapToRoadsChange={handleAutoSnapToRoadsChange}
          />
          <RunDetailsPanel
            sport={state.sport}
            units={state.units}
            pointCount={activeCoords.length}
            pace={state.pace}
            setPace={(pace) => dispatch({ type: "SET_PACE", payload: pace })}
            realism={state.realism}
            onRealismChange={(patch) =>
              dispatch({ type: "SET_REALISM", payload: patch })
            }
            details={activityDetails}
            onDetailsChange={setActivityDetails}
            distance={distance}
            duration={duration}
            elevation={elevation}
            onDownloadGpx={downloadGpx}
            onDownloadFit={downloadFit}
            onOpenOverlay={handleOpenOverlay}
          />
        </div>

        <div className="col-span-12 md:col-span-8 md:col-start-1 md:row-start-2">
          {activeCoords.length < 2 ? (
            <div className="bg-white border-t border-gray-100 p-6 text-center text-sm text-gray-600">
              Tap at least 2 points on the map (or import a GPX) to view live
              pace and elevation charts.
            </div>
          ) : (
            <Suspense
              fallback={
                <div className="w-full p-6 text-center text-sm text-gray-600 bg-white">
                  Loading elevation &amp; pace charts…
                </div>
              }
            >
              <ProfileCharts
                coords={activeCoords}
                pace={state.pace}
                realism={state.realism}
                distanceTotal={distance}
                elevations={elevations}
                units={state.units}
                sport={state.sport}
              />
            </Suspense>
          )}
        </div>
      </main>

      {showOverlayDialog && (
        <Suspense fallback={null}>
          <OverlayDialog
            open={showOverlayDialog}
            onOpenChange={setShowOverlayDialog}
            coords={activeCoords}
            title={activityDetails.name}
            sport={state.sport}
            units={state.units}
            distanceMeters={distance}
            durationSeconds={duration}
            paceMinPerKm={state.pace}
            elevationMeters={elevation}
            date={activityDetails.date}
          />
        </Suspense>
      )}

      <SeoSection page={seoPage} />
    </>
  );
}

export default App;
