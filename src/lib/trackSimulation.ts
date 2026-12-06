import {
  SPORT_CONFIGS,
  type RealismSettings,
  type SportType,
} from "./activity";
import { haversineDistance } from "./utils";

export interface SimulatedTrackPoint {
  lat: number;
  lng: number;
  ele: number;
  time: Date;
  paceMinPerKm: number;
  cumulativeDistanceMeters: number;
  hr?: number;
  cad?: number;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function deterministicUnit(seed: number): number {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

// Sum of 3 centered uniforms gives a deterministic bell-shaped value in [-1, 1]
function deterministicGaussianApprox(seed: number): number {
  const u1 = deterministicUnit(seed);
  const u2 = deterministicUnit(seed + 17.31);
  const u3 = deterministicUnit(seed + 53.79);
  return ((u1 + u2 + u3) / 3) * 2 - 1;
}

export function simulateTrackPoints(
  coords: [number, number][],
  elevations: number[],
  startDateTime: Date,
  paceMinPerKm: number,
  sport: SportType,
  realism: RealismSettings
): SimulatedTrackPoint[] {
  const n = coords.length;
  if (n === 0) return [];

  const config = SPORT_CONFIGS[sport];
  const minPace = Math.max(0.5, config.minPaceMinPerKm * 0.5);
  const maxPace = config.maxPaceMinPerKm * 1.5;
  const variabilityFrac = Math.max(0, realism.paceVariability) / 100;
  const jitterMeters = Math.max(0, realism.gpsJitterMeters);

  const points: SimulatedTrackPoint[] = new Array(n);
  let cumulativeDistanceMeters = 0;
  let cumulativeSeconds = 0;

  for (let i = 0; i < n; i++) {
    const [rawLng, rawLat] = coords[i];
    const ele = elevations[i] ?? 0;
    const prevEle = i > 0 ? (elevations[i - 1] ?? ele) : ele;

    const segDistance =
      i > 0 ? haversineDistance(coords[i - 1], coords[i]) : 0;
    cumulativeDistanceMeters += segDistance;

    const grade =
      i > 0 && segDistance > 0.5
        ? clamp((ele - prevEle) / segDistance, -0.25, 0.25)
        : 0;

    const phase = i * 0.15;
    const paceWave =
      Math.sin(phase) * 0.6 + Math.sin(phase * 0.43 + 1.1) * 0.4;
    let pointPace = paceMinPerKm * (1 + paceWave * variabilityFrac);

    if (realism.elevationAdjustedPace && grade !== 0) {
      const gradeMultiplier =
        grade > 0
          ? 1 + grade * 3.0
          : 1 + Math.max(grade, -0.1) * 1.2;
      pointPace *= gradeMultiplier;
    }

    pointPace = clamp(pointPace, minPace, maxPace);

    if (i > 0) {
      const segSeconds = (segDistance / 1000) * pointPace * 60;
      cumulativeSeconds += segSeconds > 0 ? segSeconds : 1;
    }

    let lat = rawLat;
    let lng = rawLng;
    const isInterior = i > 0 && i < n - 1;
    if (isInterior && jitterMeters > 0) {
      const dyMeters = deterministicGaussianApprox(i * 3.17 + 1) * jitterMeters;
      const dxMeters = deterministicGaussianApprox(i * 7.13 + 2) * jitterMeters;
      const cosLat = Math.max(0.2, Math.cos((rawLat * Math.PI) / 180));
      lat += dyMeters / 111320;
      lng += dxMeters / (111320 * cosLat);
    }

    const point: SimulatedTrackPoint = {
      lat,
      lng,
      ele,
      time: new Date(startDateTime.getTime() + cumulativeSeconds * 1000),
      paceMinPerKm: pointPace,
      cumulativeDistanceMeters,
    };

    const progress = n > 1 ? i / (n - 1) : 1;

    if (realism.includeHeartRate) {
      const [minHr, maxHr] = config.hrRange;
      const warmupOffset =
        progress < 0.1
          ? -0.05 * realism.avgHeartRate * (1 - progress / 0.1)
          : 0;
      const climbOffset =
        grade > 0
          ? Math.min(18, grade * 120)
          : Math.max(-8, grade * 50);
      const hrWave =
        Math.sin(i * 0.21 + 0.5) * 3 + Math.cos(i * 0.09) * 2;
      point.hr = Math.round(
        clamp(
          realism.avgHeartRate + warmupOffset + climbOffset + hrWave,
          minHr,
          maxHr
        )
      );
    }

    if (realism.includeCadence) {
      const [minCad, maxCad] = config.cadenceRange;
      const cadWave =
        Math.sin(i * 0.27 + 1.3) * 2.5 + Math.cos(i * 0.11) * 1.5;
      const paceEffect =
        paceMinPerKm > 0
          ? ((paceMinPerKm - pointPace) / paceMinPerKm) * 6
          : 0;
      point.cad = Math.round(
        clamp(realism.avgCadence + paceEffect + cadWave, minCad, maxCad)
      );
    }

    points[i] = point;
  }

  return points;
}
