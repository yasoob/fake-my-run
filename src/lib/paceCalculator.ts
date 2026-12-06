import { KM_PER_MILE, formatDuration, paceToSpeedKmh } from "./activity";

export interface PaceDistancePreset {
  id: string;
  label: string;
  km: number;
}

export const PACE_DISTANCE_PRESETS: PaceDistancePreset[] = [
  { id: "5k", label: "5K", km: 5 },
  { id: "10k", label: "10K", km: 10 },
  { id: "half", label: "Half", km: 21.0975 },
  { id: "marathon", label: "Marathon", km: 42.195 },
];

export interface PaceSplitRow {
  label: string;
  distanceKm: number;
  cumulativeSeconds: number;
  formattedTime: string;
}

export interface PaceCalculationResult {
  distanceKm: number;
  totalSeconds: number;
  paceMinPerKm: number;
  paceMinPerMile: number;
  speedKmh: number;
  speedMph: number;
  splits: PaceSplitRow[];
}

const STANDARD_CHECKPOINTS: { label: string; distanceKm: number }[] = [
  { label: "1 km", distanceKm: 1 },
  { label: "5K", distanceKm: 5 },
  { label: "10K", distanceKm: 10 },
  { label: "15K", distanceKm: 15 },
  { label: "Half Marathon", distanceKm: 21.0975 },
  { label: "30K", distanceKm: 30 },
];

function clampNonNegative(value: number): number {
  return Number.isFinite(value) && value > 0 ? value : 0;
}

export function parseTimeToSeconds(
  hours: number,
  minutes: number,
  seconds: number
): number {
  return (
    clampNonNegative(hours) * 3600 +
    clampNonNegative(minutes) * 60 +
    clampNonNegative(seconds)
  );
}

export function secondsToHms(totalSeconds: number): {
  hours: number;
  minutes: number;
  seconds: number;
} {
  if (!Number.isFinite(totalSeconds) || totalSeconds <= 0) {
    return { hours: 0, minutes: 0, seconds: 0 };
  }
  const rounded = Math.round(totalSeconds);
  const hours = Math.floor(rounded / 3600);
  const minutes = Math.floor((rounded % 3600) / 60);
  const seconds = rounded % 60;
  return { hours, minutes, seconds };
}

export function buildStandardSplits(
  distanceKm: number,
  paceMinPerKm: number
): PaceSplitRow[] {
  if (
    !Number.isFinite(distanceKm) ||
    !Number.isFinite(paceMinPerKm) ||
    distanceKm <= 0 ||
    paceMinPerKm <= 0
  ) {
    return [];
  }

  const rows: PaceSplitRow[] = [];

  for (const checkpoint of STANDARD_CHECKPOINTS) {
    if (checkpoint.distanceKm < distanceKm - 1e-9) {
      const cumulativeSeconds = checkpoint.distanceKm * paceMinPerKm * 60;
      rows.push({
        label: checkpoint.label,
        distanceKm: checkpoint.distanceKm,
        cumulativeSeconds,
        formattedTime: formatDuration(cumulativeSeconds),
      });
    }
  }

  const finishSeconds = distanceKm * paceMinPerKm * 60;
  rows.push({
    label: "Finish",
    distanceKm,
    cumulativeSeconds: finishSeconds,
    formattedTime: formatDuration(finishSeconds),
  });

  return rows;
}

export function calculateFromDistanceAndTime(
  distanceKm: number,
  totalSeconds: number
): PaceCalculationResult | null {
  if (
    !Number.isFinite(distanceKm) ||
    !Number.isFinite(totalSeconds) ||
    distanceKm <= 0 ||
    totalSeconds <= 0
  ) {
    return null;
  }

  const paceMinPerKm = totalSeconds / 60 / distanceKm;
  const paceMinPerMile = paceMinPerKm * KM_PER_MILE;
  const speedKmh = paceToSpeedKmh(paceMinPerKm);
  const speedMph = speedKmh / KM_PER_MILE;

  return {
    distanceKm,
    totalSeconds,
    paceMinPerKm,
    paceMinPerMile,
    speedKmh,
    speedMph,
    splits: buildStandardSplits(distanceKm, paceMinPerKm),
  };
}

export function calculateFromDistanceAndPace(
  distanceKm: number,
  paceMinPerKm: number
): PaceCalculationResult | null {
  if (
    !Number.isFinite(distanceKm) ||
    !Number.isFinite(paceMinPerKm) ||
    distanceKm <= 0 ||
    paceMinPerKm <= 0
  ) {
    return null;
  }

  const totalSeconds = distanceKm * paceMinPerKm * 60;
  const paceMinPerMile = paceMinPerKm * KM_PER_MILE;
  const speedKmh = paceToSpeedKmh(paceMinPerKm);
  const speedMph = speedKmh / KM_PER_MILE;

  return {
    distanceKm,
    totalSeconds,
    paceMinPerKm,
    paceMinPerMile,
    speedKmh,
    speedMph,
    splits: buildStandardSplits(distanceKm, paceMinPerKm),
  };
}
