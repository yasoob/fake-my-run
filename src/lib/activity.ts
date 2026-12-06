import { haversineDistance } from "./utils";

export type SportType = "running" | "cycling" | "walking" | "hiking";
export type UnitSystem = "metric" | "imperial";
export type DrawMode = "manual" | "circle" | "heart" | "star";

export interface RealismSettings {
  paceVariability: number;
  elevationAdjustedPace: boolean;
  gpsJitterMeters: number;
  includeHeartRate: boolean;
  avgHeartRate: number;
  includeCadence: boolean;
  avgCadence: number;
}

export interface SportConfig {
  id: SportType;
  label: string;
  gpxType: string;
  mapboxProfile: "walking" | "cycling";
  metricKind: "pace" | "speed";
  defaultPaceMinPerKm: number;
  minPaceMinPerKm: number;
  maxPaceMinPerKm: number;
  defaultName: string;
  defaultHeartRate: number;
  hrRange: [number, number];
  defaultCadence: number;
  cadenceUnit: "spm" | "rpm";
  cadenceRange: [number, number];
}

export const SPORT_CONFIGS: Record<SportType, SportConfig> = {
  running: {
    id: "running",
    label: "Run",
    gpxType: "running",
    mapboxProfile: "walking",
    metricKind: "pace",
    defaultPaceMinPerKm: 5.5,
    minPaceMinPerKm: 2.5,
    maxPaceMinPerKm: 12.0,
    defaultName: "Morning Run",
    defaultHeartRate: 152,
    hrRange: [110, 195],
    defaultCadence: 170,
    cadenceUnit: "spm",
    cadenceRange: [140, 200],
  },
  cycling: {
    id: "cycling",
    label: "Ride",
    gpxType: "cycling",
    mapboxProfile: "cycling",
    metricKind: "speed",
    defaultPaceMinPerKm: 2.4,
    minPaceMinPerKm: 1.0,
    maxPaceMinPerKm: 6.0,
    defaultName: "Morning Ride",
    defaultHeartRate: 142,
    hrRange: [100, 190],
    defaultCadence: 85,
    cadenceUnit: "rpm",
    cadenceRange: [50, 120],
  },
  walking: {
    id: "walking",
    label: "Walk",
    gpxType: "walking",
    mapboxProfile: "walking",
    metricKind: "pace",
    defaultPaceMinPerKm: 10.5,
    minPaceMinPerKm: 6.0,
    maxPaceMinPerKm: 20.0,
    defaultName: "Morning Walk",
    defaultHeartRate: 108,
    hrRange: [80, 150],
    defaultCadence: 115,
    cadenceUnit: "spm",
    cadenceRange: [80, 145],
  },
  hiking: {
    id: "hiking",
    label: "Hike",
    gpxType: "hiking",
    mapboxProfile: "walking",
    metricKind: "pace",
    defaultPaceMinPerKm: 14.0,
    minPaceMinPerKm: 7.0,
    maxPaceMinPerKm: 30.0,
    defaultName: "Morning Hike",
    defaultHeartRate: 125,
    hrRange: [90, 170],
    defaultCadence: 110,
    cadenceUnit: "spm",
    cadenceRange: [75, 140],
  },
};

export const DEFAULT_REALISM: RealismSettings = {
  paceVariability: 10,
  elevationAdjustedPace: true,
  gpsJitterMeters: 1.5,
  includeHeartRate: true,
  avgHeartRate: 152,
  includeCadence: true,
  avgCadence: 170,
};

export const KM_PER_MILE = 1.609344;
export const FEET_PER_METER = 3.28084;

const IMPERIAL_LOCALES = new Set(["en-us", "en-lr", "en-mm"]);

export function detectDefaultUnits(locale?: string): UnitSystem {
  const resolved =
    locale ?? (typeof navigator !== "undefined" ? navigator.language : "");
  const normalized = resolved.trim().replace("_", "-").toLowerCase();
  return IMPERIAL_LOCALES.has(normalized) ? "imperial" : "metric";
}

export function calculateTotalDistance(coords: [number, number][]): number {
  if (coords.length < 2) return 0;
  let total = 0;
  for (let i = 1; i < coords.length; i++) {
    total += haversineDistance(coords[i - 1], coords[i]);
  }
  return total;
}

export function calculateDurationSeconds(
  distanceMeters: number,
  paceMinPerKm: number
): number {
  if (
    !Number.isFinite(distanceMeters) ||
    !Number.isFinite(paceMinPerKm) ||
    distanceMeters <= 0 ||
    paceMinPerKm <= 0
  ) {
    return 0;
  }
  return (distanceMeters / 1000) * paceMinPerKm * 60;
}

export function calculateElevationGain(elevations: number[]): number {
  if (elevations.length < 2) return 0;
  let gain = 0;
  for (let i = 1; i < elevations.length; i++) {
    const diff = elevations[i] - elevations[i - 1];
    if (diff > 0) gain += diff;
  }
  return gain;
}

export function formatDuration(totalSeconds: number): string {
  if (!Number.isFinite(totalSeconds) || totalSeconds <= 0) {
    return "0:00";
  }
  const rounded = Math.round(totalSeconds);
  const hours = Math.floor(rounded / 3600);
  const minutes = Math.floor((rounded % 3600) / 60);
  const seconds = rounded % 60;

  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, "0")}:${String(
      seconds
    ).padStart(2, "0")}`;
  }
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

export function formatDistance(meters: number, units: UnitSystem): string {
  const safeMeters = Number.isFinite(meters) && meters > 0 ? meters : 0;
  if (units === "imperial") {
    const miles = safeMeters / 1000 / KM_PER_MILE;
    return `${miles.toFixed(2)} mi`;
  }
  return `${(safeMeters / 1000).toFixed(2)} km`;
}

export function formatElevation(meters: number, units: UnitSystem): string {
  const safeMeters = Number.isFinite(meters) ? meters : 0;
  if (units === "imperial") {
    return `${Math.round(safeMeters * FEET_PER_METER)} ft`;
  }
  return `${Math.round(safeMeters)} m`;
}

export function paceToSpeedKmh(paceMinPerKm: number): number {
  if (!Number.isFinite(paceMinPerKm) || paceMinPerKm <= 0) return 0;
  return 60 / paceMinPerKm;
}

export function speedKmhToPace(speedKmh: number): number {
  if (!Number.isFinite(speedKmh) || speedKmh <= 0) return 0;
  return 60 / speedKmh;
}

export function formatPaceMinPerKm(
  paceMinPerKm: number,
  units: UnitSystem
): string {
  const safePace =
    Number.isFinite(paceMinPerKm) && paceMinPerKm > 0 ? paceMinPerKm : 0;
  const pacePerUnit =
    units === "imperial" ? safePace * KM_PER_MILE : safePace;
  const totalSeconds = Math.round(pacePerUnit * 60);
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  const suffix = units === "imperial" ? "/mi" : "/km";
  return `${mins}:${String(secs).padStart(2, "0")} ${suffix}`;
}

export function formatSpeedFromPace(
  paceMinPerKm: number,
  units: UnitSystem
): string {
  const speedKmh = paceToSpeedKmh(paceMinPerKm);
  if (units === "imperial") {
    return `${(speedKmh / KM_PER_MILE).toFixed(1)} mph`;
  }
  return `${speedKmh.toFixed(1)} km/h`;
}

export function formatPaceOrSpeed(
  paceMinPerKm: number,
  sport: SportType,
  units: UnitSystem
): string {
  if (SPORT_CONFIGS[sport].metricKind === "speed") {
    return formatSpeedFromPace(paceMinPerKm, units);
  }
  return formatPaceMinPerKm(paceMinPerKm, units);
}
