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
import { Undo2, Repeat, ArrowLeftRight } from "lucide-react";
import { LocationSearch } from "./components/LocationSearch";
import RunDetailsPanel from "./components/RunDetailsPanel";
import DrawTool from "./components/DrawTool";
import "./App.css";
import { FAQ } from "./components/FAQ";
import keyIcon from "./assets/key.svg";
import githubIcon from "./assets/github.svg";
import TokenDialog from "./components/TokenDialog";
import MapErrorBoundary from "./components/MapErrorBoundary";
import {
  chunkWaypoints,
  closeLoop,
  makeOutAndBack,
  generateCircleCoordinates,
  generateHeartCoordinates,
  generateStarCoordinates,
} from "./lib/utils";
import {
  DEFAULT_REALISM,
  SPORT_CONFIGS,
  calculateDurationSeconds,
  calculateElevationGain,
  calculateTotalDistance,
  detectDefaultUnits,
  type DrawMode,
  type RealismSettings,
  type SportType,
  type UnitSystem,
} from "./lib/activity";
import { simulateTrackPoints } from "./lib/trackSimulation";
import {
  buildActivityGpx,
  combineDateAndTime,
  type ActivityDetails,
} from "./lib/gpx";
import { trackEvent } from "./lib/gtag";

const ProfileCharts = lazy(() => import("./components/ProfileCharts"));

const INITIAL_CENTER: [number, number] = [-74.0242, 40.6941];
const INITIAL_ZOOM = 13;
const DEFAULT_ACCESS_TOKEN =
  "pk.eyJ1IjoieWFzb29iIiwiYSI6ImNtZHBtMGl3djBlZ2oyaW43ZDZ1MzE5M2YifQ.PLBwTXqAkzkX2EW5Kp67uw";

interface AppState {
  waypoints: [number, number][];
  snappedTrack: [number, number][] | null;
  elevations: number[];
  isLoadingRoute: boolean;
  sport: SportType;
  units: UnitSystem;
  pace: number;
  realism: RealismSettings;
  drawMode: DrawMode;
  showMarkers: boolean;
}

type AppAction =
  | { type: "ADD_WAYPOINT"; payload: [number, number] }
  | { type: "SET_WAYPOINTS"; payload: [number, number][] }
  | { type: "UNDO_WAYPOINT" }
  | {
      type: "SET_SNAPPED_ROUTE";
      payload: {
        waypoints: [number, number][];
        snappedTrack: [number, number][];
        elevations: number[];
      };
    }
  | { type: "SET_LOADING_ROUTE"; payload: boolean }
  | { type: "SET_SPORT"; payload: SportType }
  | { type: "SET_UNITS"; payload: UnitSystem }
  | { type: "SET_PACE"; payload: number }
  | { type: "SET_PACE_VARIABILITY"; payload: number }
  | { type: "SET_ELEVATIONS"; payload: number[] }
  | { type: "SET_DRAW_MODE"; payload: DrawMode }
  | { type: "SET_SHOW_MARKERS"; payload: boolean }
  | { type: "CLEAR_ALL" };

function createInitialState(): AppState {
  return {
    waypoints: [],
    snappedTrack: null,
    elevations: [],
    isLoadingRoute: false,
    sport: "running",
    units: detectDefaultUnits(),
    pace: SPORT_CONFIGS.running.defaultPaceMinPerKm,
    realism: { ...DEFAULT_REALISM },
    drawMode: "manual",
    showMarkers: true,
  };
}

function appReducer(state: AppState, action: AppAction): AppState {
  switch (action.type) {
    case "ADD_WAYPOINT":
      return {
        ...state,
        waypoints: [...state.waypoints, action.payload],
        snappedTrack: null,
      };
    case "SET_WAYPOINTS":
      return {
        ...state,
        waypoints: action.payload,
        snappedTrack: null,
      };
    case "UNDO_WAYPOINT": {
      if (state.waypoints.length === 0) return state;
      const nextWaypoints = state.waypoints.slice(0, -1);
      return {
        ...state,
        waypoints: nextWaypoints,
        snappedTrack: null,
        elevations:
          nextWaypoints.length < 2
            ? []
            : state.elevations.slice(0, nextWaypoints.length),
      };
    }
    case "SET_SNAPPED_ROUTE":
      return {
        ...state,
        waypoints: action.payload.waypoints,
        snappedTrack: action.payload.snappedTrack,
        elevations: action.payload.elevations,
      };
    case "SET_LOADING_ROUTE":
      return { ...state, isLoadingRoute: action.payload };
    case "SET_SPORT": {
      const config = SPORT_CONFIGS[action.payload];
      return {
        ...state,
        sport: action.payload,
        pace: config.defaultPaceMinPerKm,
        realism: {
          ...state.realism,
          avgHeartRate: config.defaultHeartRate,
          avgCadence: config.defaultCadence,
        },
      };
    }
    case "SET_UNITS":
      return { ...state, units: action.payload };
    case "SET_PACE":
      return { ...state, pace: action.payload };
    case "SET_PACE_VARIABILITY":
      return {
        ...state,
        realism: { ...state.realism, paceVariability: action.payload },
      };
    case "SET_ELEVATIONS":
      return { ...state, elevations: action.payload };
    case "SET_DRAW_MODE":
      return { ...state, drawMode: action.payload };
    case "SET_SHOW_MARKERS":
      return { ...state, showMarkers: action.payload };
    case "CLEAR_ALL":
      return {
        ...state,
        waypoints: [],
        snappedTrack: null,
        elevations: [],
      };
    default:
      return state;
  }
}

function App() {
  const mapRef = useRef<MapboxMap | null>(null);
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const [isMapReady, setIsMapReady] = useState(false);
  const [showTokenDialog, setShowTokenDialog] = useState(false);
  const [mapError, setMapError] = useState<string | null>(null);
  const [accessToken, setAccessToken] = useState(() => {
    const saved = localStorage.getItem("mapboxAccessToken")?.trim();
    return saved || DEFAULT_ACCESS_TOKEN;
  });

  const [state, dispatch] = useReducer(
    appReducer,
    undefined,
    createInitialState
  );

  const activeCoords = useMemo(
    () => state.snappedTrack ?? state.waypoints,
    [state.snappedTrack, state.waypoints]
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
    () => calculateElevationGain(state.elevations),
    [state.elevations]
  );

  const queryElevations = useCallback((coords: [number, number][]): number[] => {
    const map = mapRef.current;
    if (!map || coords.length === 0) return [];
    return coords.map((c) => map.queryTerrainElevation(c) ?? 0);
  }, []);

  const updateElevationGain = useCallback(
    (coords: [number, number][]) => {
      if (coords.length === 0) {
        dispatch({ type: "SET_ELEVATIONS", payload: [] });
        return;
      }
      dispatch({ type: "SET_ELEVATIONS", payload: queryElevations(coords) });
    },
    [queryElevations]
  );

  function downloadGpx(runDetails: ActivityDetails) {
    if (activeCoords.length < 2) return;

    trackEvent("download_gpx", {
      sport: state.sport,
      units: state.units,
      draw_mode: state.drawMode,
      distance_km: Number((distance / 1000).toFixed(2)),
      point_count: activeCoords.length,
      is_aligned: Boolean(state.snappedTrack),
      pace_variability: state.realism.paceVariability,
    });

    const startDateTime = combineDateAndTime(runDetails.date, runDetails.time);
    const simulatedPoints = simulateTrackPoints(
      activeCoords,
      state.elevations,
      startDateTime,
      state.pace,
      state.sport,
      state.realism
    );
    const xmlString = buildActivityGpx(
      simulatedPoints,
      runDetails,
      state.sport
    );

    const blob = new Blob([xmlString], { type: "application/gpx+xml" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const safeFileName = (
      runDetails.name.trim() || SPORT_CONFIGS[state.sport].defaultName
    )
      .replace(/[^a-z0-9]/gi, "_")
      .toLowerCase();
    a.href = url;
    a.download = `${safeFileName}.gpx`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  const handleRetrieve = (coords: [number, number]) => {
    mapRef.current?.flyTo({
      center: coords,
      essential: true,
    });
  };

  // Initialize map lazily with dynamic mapbox-gl import
  useEffect(() => {
    let cancelled = false;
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
          if (e.error?.message?.includes("Unauthorized")) {
            setMapError(
              "Invalid access token. Please update your Mapbox access token."
            );
            setShowTokenDialog(true);
          } else {
            setMapError(
              "Failed to load map resources. Please check your internet connection."
            );
          }
        });

        map.on("load", () => {
          if (cancelled) return;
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
  }, [accessToken]);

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
      features: state.waypoints.map((coord) => ({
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
  }, [isMapReady, activeCoords, state.waypoints, state.showMarkers]);

  const alignPathToRoad = useCallback(
    async (explicitWaypoints?: [number, number][]) => {
      const targetWaypoints = explicitWaypoints ?? state.waypoints;
      if (!Array.isArray(targetWaypoints) || targetWaypoints.length < 2) return;

      const chunks = chunkWaypoints(targetWaypoints, 25);
      const profile = SPORT_CONFIGS[state.sport].mapboxProfile;

      trackEvent("align_path_to_road", {
        points: targetWaypoints.length,
        chunks: chunks.length,
        profile,
      });

      dispatch({ type: "SET_LOADING_ROUTE", payload: true });
      try {
        const stitchedCoords: [number, number][] = [];

        for (let i = 0; i < chunks.length; i++) {
          const chunk = chunks[i];
          const coordsStr = chunk.map((c) => `${c[0]},${c[1]}`).join(";");
          const url = `https://api.mapbox.com/directions/v5/mapbox/${profile}/${coordsStr}?geometries=geojson&access_token=${accessToken}`;

          const res = await fetch(url);
          if (!res.ok) {
            if (res.status === 401) {
              setMapError("Invalid access token for routing API.");
              setShowTokenDialog(true);
              return;
            }
            throw new Error(`Routing API error: ${res.status}`);
          }

          const data = (await res.json()) as {
            routes?: Array<{ geometry?: { coordinates?: [number, number][] } }>;
          };
          const chunkCoords = data.routes?.[0]?.geometry?.coordinates;
          if (!chunkCoords || chunkCoords.length === 0) {
            throw new Error("Invalid route response from Mapbox API");
          }

          // Avoid duplicating the shared seam point between overlapping chunks
          if (i === 0) {
            stitchedCoords.push(...chunkCoords);
          } else {
            stitchedCoords.push(...chunkCoords.slice(1));
          }
        }

        const cleanElevs = queryElevations(stitchedCoords);

        dispatch({
          type: "SET_SNAPPED_ROUTE",
          payload: {
            waypoints: targetWaypoints,
            snappedTrack: stitchedCoords,
            elevations: cleanElevs,
          },
        });
      } catch (err) {
        console.error("Failed to align path:", err);
        setMapError("Failed to connect to routing service. Please try again.");
      } finally {
        dispatch({ type: "SET_LOADING_ROUTE", payload: false });
      }
    },
    [state.waypoints, state.sport, accessToken, queryElevations]
  );

  const handleMapClick = useCallback(
    async (e: MapMouseEvent) => {
      const lngLat: [number, number] = [e.lngLat.lng, e.lngLat.lat];
      const map = mapRef.current;
      if (!map) return;
      const currentZoom = map.getZoom();

      if (state.drawMode === "manual") {
        const nextWaypoints = [...state.waypoints, lngLat];
        dispatch({ type: "ADD_WAYPOINT", payload: lngLat });
        updateElevationGain(nextWaypoints);
      } else if (state.drawMode === "circle") {
        const circleCoords = generateCircleCoordinates(lngLat, currentZoom, 1);
        dispatch({ type: "SET_WAYPOINTS", payload: circleCoords });
        updateElevationGain(circleCoords);
        await alignPathToRoad(circleCoords);
      } else if (state.drawMode === "heart") {
        const heartCoords = generateHeartCoordinates(lngLat, currentZoom, 0.01);
        dispatch({ type: "SET_WAYPOINTS", payload: heartCoords });
        updateElevationGain(heartCoords);
        await alignPathToRoad(heartCoords);
      } else if (state.drawMode === "star") {
        const starCoords = generateStarCoordinates(lngLat, currentZoom);
        dispatch({ type: "SET_WAYPOINTS", payload: starCoords });
        updateElevationGain(starCoords);
        await alignPathToRoad(starCoords);
      }
    },
    [state.waypoints, state.drawMode, alignPathToRoad, updateElevationGain]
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
  };

  const handleUndo = () => {
    if (state.waypoints.length === 0) return;
    trackEvent("undo_waypoint");
    const nextWaypoints = state.waypoints.slice(0, -1);
    dispatch({ type: "UNDO_WAYPOINT" });
    updateElevationGain(nextWaypoints);
  };

  const handleCloseLoop = () => {
    if (state.waypoints.length < 2) return;
    const looped = closeLoop(state.waypoints);
    if (looped.length === state.waypoints.length) return;
    trackEvent("close_loop", { points: looped.length });
    dispatch({ type: "SET_WAYPOINTS", payload: looped });
    updateElevationGain(looped);
  };

  const handleOutAndBack = () => {
    if (state.waypoints.length < 2) return;
    const outAndBack = makeOutAndBack(state.waypoints);
    trackEvent("out_and_back", { points: outAndBack.length });
    dispatch({ type: "SET_WAYPOINTS", payload: outAndBack });
    updateElevationGain(outAndBack);
  };

  const clearMarkers = () => {
    trackEvent("clear_markers");
    dispatch({ type: "CLEAR_ALL" });
  };

  return (
    <>
      <div className="w-full flex items-center justify-between px-4 py-3 bg-red-500 text-white shadow-md gap-3">
        <div className="flex items-center gap-2.5">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
            Fake My Run
          </h1>
          <span className="hidden sm:inline-flex items-center rounded-full bg-white/15 border border-white/25 px-2.5 py-0.5 text-xs font-medium text-white">
            100% Free
          </span>
        </div>

        <div className="flex items-center gap-2">
          <div
            role="group"
            aria-label="Distance units"
            className="inline-flex items-center rounded-full bg-red-600/80 p-0.5 border border-white/20 text-xs font-semibold"
          >
            <button
              type="button"
              onClick={() => handleUnitsToggle("metric")}
              className={`px-2.5 py-1 rounded-full transition-colors hover:cursor-pointer ${
                state.units === "metric"
                  ? "bg-white text-red-600 shadow-sm"
                  : "text-white/90 hover:text-white"
              }`}
            >
              km
            </button>
            <button
              type="button"
              onClick={() => handleUnitsToggle("imperial")}
              className={`px-2.5 py-1 rounded-full transition-colors hover:cursor-pointer ${
                state.units === "imperial"
                  ? "bg-white text-red-600 shadow-sm"
                  : "text-white/90 hover:text-white"
              }`}
            >
              mi
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowTokenDialog(true)}
            className="p-2 hover:bg-red-600 rounded-full transition-colors hover:cursor-pointer"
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
            className="p-2 hover:bg-red-600 rounded-full transition-colors hover:cursor-pointer"
            title="View on GitHub"
          >
            <img
              src={githubIcon}
              alt="View on GitHub"
              className="w-5 h-5 filter brightness-0 invert"
            />
          </a>
        </div>
      </div>

      <TokenDialog
        isOpen={showTokenDialog}
        currentToken={accessToken}
        onClose={() => setShowTokenDialog(false)}
        onSave={handleSaveToken}
        onReset={handleResetToken}
      />

      <div className="grid grid-cols-12 min-h-screen">
        <div className="col-span-12 md:col-span-8 relative">
          <div className="h-[400px] md:h-[800px] w-full relative">
            <div className="absolute top-2 left-2 z-10 w-[calc(100%-1rem-39px)] flex gap-2">
              <div className="flex-1">
                <LocationSearch
                  onSelect={handleRetrieve}
                  placeholder="Search location"
                />
              </div>
              <button
                type="button"
                onClick={clearMarkers}
                className="bg-red-500 text-white px-3 rounded hover:bg-red-600 hover:cursor-pointer"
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
                    <div className="text-center p-4 text-base">
                      <p className="text-red-600 mb-4">{mapError}</p>
                      <button
                        type="button"
                        onClick={() => setShowTokenDialog(true)}
                        className="bg-red-500 text-white px-4 py-2 rounded hover:bg-red-600 hover:cursor-pointer"
                      >
                        Update Access Token
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </MapErrorBoundary>

            {state.waypoints.length >= 1 && (
              <div className="absolute bottom-4 left-4 right-14 z-10 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleUndo}
                  className="inline-flex items-center gap-1.5 bg-white text-gray-800 border border-gray-300 px-3 py-2 rounded shadow-md text-sm font-medium hover:bg-gray-50 hover:cursor-pointer"
                  title="Remove last waypoint"
                >
                  <Undo2 className="w-4 h-4" />
                  Undo
                </button>
                {state.waypoints.length >= 2 && (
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
                      className="bg-red-500 text-white px-4 py-2 rounded shadow-md text-sm font-medium hover:bg-red-600 hover:cursor-pointer disabled:opacity-60"
                    >
                      {state.isLoadingRoute
                        ? "Aligning…"
                        : "✨ Align Path to Road"}
                    </button>
                  </>
                )}
              </div>
            )}
          </div>

          <Suspense
            fallback={
              <div className="w-full p-6 text-center text-sm text-gray-500 bg-white">
                Loading elevation &amp; pace charts…
              </div>
            }
          >
            <ProfileCharts
              coords={activeCoords}
              pace={state.pace}
              paceVariability={state.realism.paceVariability}
              distanceTotal={distance}
              elevations={state.elevations}
              units={state.units}
              sport={state.sport}
            />
          </Suspense>
        </div>
        <div className="col-span-12 md:col-span-4 bg-white p-6 space-y-4 md:sticky md:top-0 md:self-start md:max-h-screen md:overflow-y-auto">
          <DrawTool
            selectedMode={state.drawMode}
            onModeChange={(mode) =>
              dispatch({ type: "SET_DRAW_MODE", payload: mode })
            }
            showMarkers={state.showMarkers}
            onShowMarkersChange={(show) =>
              dispatch({ type: "SET_SHOW_MARKERS", payload: show })
            }
          />
          <RunDetailsPanel
            sport={state.sport}
            units={state.units}
            pointCount={activeCoords.length}
            pace={state.pace}
            setPace={(pace) => dispatch({ type: "SET_PACE", payload: pace })}
            paceVariability={state.realism.paceVariability}
            setPaceVariability={(variability) =>
              dispatch({ type: "SET_PACE_VARIABILITY", payload: variability })
            }
            distance={distance}
            duration={duration}
            elevation={elevation}
            onDownload={downloadGpx}
          />
        </div>
      </div>

      <FAQ />
    </>
  );
}

export default App;
