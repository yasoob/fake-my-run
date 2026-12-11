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

function wrapLongitude(lng: number): number {
  const wrapped = ((((lng + 180) % 360) + 360) % 360) - 180;
  return wrapped >= 180 || Object.is(wrapped, -0) ? (wrapped >= 180 ? -180 : 0) : wrapped;
}

function interpolateGreatCircle(
  from: [number, number],
  to: [number, number],
  t: number
): [number, number] {
  const toRad = Math.PI / 180;
  const lon0 = from[0] * toRad;
  const lat0 = from[1] * toRad;
  const lon1 = to[0] * toRad;
  const lat1 = to[1] * toRad;

  const x0 = Math.cos(lat0) * Math.cos(lon0);
  const y0 = Math.cos(lat0) * Math.sin(lon0);
  const z0 = Math.sin(lat0);

  const x1 = Math.cos(lat1) * Math.cos(lon1);
  const y1 = Math.cos(lat1) * Math.sin(lon1);
  const z1 = Math.sin(lat1);

  const chord = Math.hypot(x1 - x0, y1 - y0, z1 - z0);
  const omega = 2 * Math.asin(clamp(chord / 2, 0, 1));

  let x: number;
  let y: number;
  let z: number;

  if (omega < 1e-6) {
    // Normalized 3D chord lerp preserves the exact great-circle arc near poles and tiny spans
    x = (1 - t) * x0 + t * x1;
    y = (1 - t) * y0 + t * y1;
    z = (1 - t) * z0 + t * z1;
    const len = Math.hypot(x, y, z);
    if (len > 0) {
      x /= len;
      y /= len;
      z /= len;
    } else {
      x = x0;
      y = y0;
      z = z0;
    }
  } else if (omega > Math.PI - 1e-6) {
    // Derive in-plane tangent from v0 x v1 when endpoints define a unique great circle;
    // only choose a deterministic orthogonal axis when truly antipodal.
    const cx = y0 * z1 - z0 * y1;
    const cy = z0 * x1 - x0 * z1;
    const cz = x0 * y1 - y0 * x1;
    const cLen = Math.hypot(cx, cy, cz);

    let ux: number;
    let uy: number;
    let uz: number;
    if (cLen > 1e-15) {
      const nx = cx / cLen;
      const ny = cy / cLen;
      const nz = cz / cLen;
      ux = ny * z0 - nz * y0;
      uy = nz * x0 - nx * z0;
      uz = nx * y0 - ny * x0;
    } else {
      const refX = Math.abs(z0) < 0.9 ? 0 : 1;
      const refY = 0;
      const refZ = Math.abs(z0) < 0.9 ? 1 : 0;
      ux = y0 * refZ - z0 * refY;
      uy = z0 * refX - x0 * refZ;
      uz = x0 * refY - y0 * refX;
    }
    const uLen = Math.hypot(ux, uy, uz) || 1;
    ux /= uLen;
    uy /= uLen;
    uz /= uLen;

    const angle = t * omega;
    const c = Math.cos(angle);
    const s = Math.sin(angle);
    x = c * x0 + s * ux;
    y = c * y0 + s * uy;
    z = c * z0 + s * uz;
  } else {
    const sinOmega = Math.sin(omega);
    const w0 = Math.sin((1 - t) * omega) / sinOmega;
    const w1 = Math.sin(t * omega) / sinOmega;
    x = w0 * x0 + w1 * x1;
    y = w0 * y0 + w1 * y1;
    z = w0 * z0 + w1 * z1;
  }

  const lat = clamp(Math.atan2(z, Math.hypot(x, y)) / toRad, -90, 90);
  const lng = wrapLongitude(Math.atan2(y, x) / toRad);
  return [lng, lat];
}

function computeHalfTimes(
  paces: Float64Array,
  segDistances: Float64Array,
  totalDistance: number,
  startMs: number
): {
  firstTime: number;
  secondTime: number;
  firstTimeMs: number;
  secondTimeMs: number;
  firstTimeFitSec: number;
  secondTimeFitSec: number;
  firstDist: number;
  secondDist: number;
  stationaryFirst: number;
  stationarySecond: number;
} {
  const halfDist = totalDistance / 2;
  let firstTime = 0;
  let secondTime = 0;
  let firstDist = 0;
  let secondDist = 0;
  let stationaryFirst = 0;
  let stationarySecond = 0;
  let dPrev = 0;
  let cumSeconds = 0;
  let foundHalfMs = false;
  let halfMs = startMs;
  const startSec = Math.round(startMs / 1000);
  let halfSec = startSec;

  for (let i = 1; i < paces.length; i++) {
    const d = segDistances[i];
    const prevCumSeconds = cumSeconds;

    if (d <= 0) {
      cumSeconds += 1;
      if (dPrev < halfDist) {
        firstTime += 1;
        stationaryFirst += 1;
      } else {
        secondTime += 1;
        stationarySecond += 1;
      }
      continue;
    }

    const dCurr = dPrev + d;
    const pace = paces[i];
    const segSeconds = (d / 1000) * pace * 60;
    cumSeconds += segSeconds;

    if (!foundHalfMs && dCurr >= halfDist) {
      const tPrev = Math.trunc(startMs + prevCumSeconds * 1000);
      const tCurr = Math.trunc(startMs + cumSeconds * 1000);
      const frac = (halfDist - dPrev) / d;
      halfMs = tPrev + frac * (tCurr - tPrev);
      const sPrev = Math.round(tPrev / 1000);
      const sCurr = Math.round(tCurr / 1000);
      halfSec = sPrev + frac * (sCurr - sPrev);
      foundHalfMs = true;
    }

    if (dCurr <= halfDist) {
      firstDist += d;
      firstTime += segSeconds;
    } else if (dPrev >= halfDist) {
      secondDist += d;
      secondTime += segSeconds;
    } else {
      const d1 = halfDist - dPrev;
      const d2 = dCurr - halfDist;
      firstDist += d1;
      secondDist += d2;
      firstTime += (d1 / 1000) * pace * 60;
      secondTime += (d2 / 1000) * pace * 60;
    }

    dPrev = dCurr;
  }

  const endMs = Math.trunc(startMs + cumSeconds * 1000);
  const endSec = Math.round(endMs / 1000);
  const firstTimeMs = foundHalfMs ? halfMs - startMs : endMs - startMs;
  const secondTimeMs = foundHalfMs ? endMs - halfMs : 0;
  const firstTimeFitSec = foundHalfMs ? halfSec - startSec : endSec - startSec;
  const secondTimeFitSec = foundHalfMs ? endSec - halfSec : 0;

  return {
    firstTime,
    secondTime,
    firstTimeMs,
    secondTimeMs,
    firstTimeFitSec,
    secondTimeFitSec,
    firstDist,
    secondDist,
    stationaryFirst,
    stationarySecond,
  };
}

export function simulateTrackPoints(
  coords: [number, number][],
  elevations: number[],
  startDateTime: Date,
  paceMinPerKm: number,
  sport: SportType,
  realism: RealismSettings
): SimulatedTrackPoint[] {
  if (coords.length === 0) return [];

  const config = SPORT_CONFIGS[sport];
  const minPace = Math.max(0.5, config.minPaceMinPerKm * 0.5);
  const maxPace = config.maxPaceMinPerKm * 1.5;
  const variabilityFrac = Math.max(0, realism.paceVariability) / 100;
  const pacingStrategy = realism.pacingStrategy ?? "even";
  const jitterMeters = Math.max(0, realism.gpsJitterMeters);

  let simCoords = coords;
  let simElevations = elevations;

  // Insert one midpoint on a segment that strictly crosses totalDist / 2 so
  // non-even pacing strategies always have distinct first- and second-half segments.
  if (pacingStrategy !== "even" && coords.length >= 2) {
    const rawSegDistances = new Float64Array(coords.length);
    let rawTotalDist = 0;
    for (let i = 1; i < coords.length; i++) {
      const d = haversineDistance(coords[i - 1], coords[i]);
      rawSegDistances[i] = d;
      rawTotalDist += d;
    }

    if (rawTotalDist > 0) {
      const halfDist = rawTotalDist / 2;
      let dPrev = 0;
      for (let i = 1; i < coords.length; i++) {
        const segDist = rawSegDistances[i];
        const dCurr = dPrev + segDist;
        if (segDist > 0 && dPrev < halfDist - 1e-6 && dCurr > halfDist + 1e-6) {
          const t = (halfDist - dPrev) / segDist;
          const midCoord = interpolateGreatCircle(coords[i - 1], coords[i], t);
          const ele0 = elevations[i - 1] ?? 0;
          const ele1 = elevations[i] ?? ele0;
          const midEle = ele0 + (ele1 - ele0) * t;

          simCoords = [...coords.slice(0, i), midCoord, ...coords.slice(i)];
          const nextElevs = new Array<number>(simCoords.length);
          for (let k = 0; k < i; k++) {
            nextElevs[k] = elevations[k] ?? 0;
          }
          nextElevs[i] = midEle;
          for (let k = i; k < coords.length; k++) {
            nextElevs[k + 1] = elevations[k] ?? 0;
          }
          simElevations = nextElevs;
          break;
        }
        dPrev = dCurr;
      }
    }
  }

  const n = simCoords.length;
  const segDistances = new Float64Array(n);
  const cumDistances = new Float64Array(n);
  const grades = new Float64Array(n);
  const midProgresses = new Float64Array(n);
  const pointPaces = new Float64Array(n);

  let totalDistance = 0;
  for (let i = 1; i < n; i++) {
    const d = haversineDistance(simCoords[i - 1], simCoords[i]);
    segDistances[i] = d;
    totalDistance += d;
    cumDistances[i] = totalDistance;
  }

  for (let i = 0; i < n; i++) {
    const ele = simElevations[i] ?? 0;
    const prevEle = i > 0 ? (simElevations[i - 1] ?? ele) : ele;
    const segDistance = segDistances[i];

    const grade =
      i > 0 && segDistance > 0.5
        ? clamp((ele - prevEle) / segDistance, -0.25, 0.25)
        : 0;
    grades[i] = grade;

    const midProgress =
      totalDistance > 0
        ? i === 0
          ? 0
          : clamp((cumDistances[i] - segDistance / 2) / totalDistance, 0, 1)
        : n > 1
          ? i / (n - 1)
          : 1;
    midProgresses[i] = midProgress;

    const phase = i * 0.15;
    const paceWave =
      Math.sin(phase) * 0.6 + Math.sin(phase * 0.43 + 1.1) * 0.4;
    let pointPace = paceMinPerKm * (1 + paceWave * variabilityFrac);

    if (pacingStrategy === "negative") {
      pointPace *= 1 + 0.06 * (1 - 2 * midProgress);
    } else if (pacingStrategy === "positive") {
      pointPace *= 1 - 0.06 * (1 - 2 * midProgress);
    }

    if (realism.elevationAdjustedPace && grade !== 0) {
      const gradeMultiplier =
        grade > 0
          ? 1 + grade * 3.0
          : 1 + Math.max(grade, -0.1) * 1.2;
      pointPace *= gradeMultiplier;
    }

    pointPaces[i] = clamp(pointPace, minPace, maxPace);
  }

  const startMs = startDateTime.getTime();

  // Enforce explicit negative/positive split against exact distance-interpolated halves
  if (
    n >= 3 &&
    totalDistance > 0 &&
    (pacingStrategy === "negative" || pacingStrategy === "positive")
  ) {
    const initialHalves = computeHalfTimes(
      pointPaces,
      segDistances,
      totalDistance,
      startMs
    );

    if (
      initialHalves.firstDist > 0 &&
      initialHalves.secondDist > 0 &&
      initialHalves.firstTime > 0
    ) {
      const isNegative = pacingStrategy === "negative";
      const targetRatio = isNegative ? 0.94 : 1.06;
      const fitHalvesValid = (h: {
        firstTimeFitSec: number;
        secondTimeFitSec: number;
      }) =>
        h.firstTimeFitSec + h.secondTimeFitSec < 2 ||
        (h.firstTimeFitSec > 0 && h.secondTimeFitSec > 0);

      const meetsTarget = (h: {
        firstTime: number;
        secondTime: number;
        firstTimeMs: number;
        secondTimeMs: number;
        firstTimeFitSec: number;
        secondTimeFitSec: number;
      }) => {
        if (h.firstTime <= 0 || h.firstTimeMs <= 0) return false;
        const r = h.secondTime / h.firstTime;
        const rMs = h.secondTimeMs / h.firstTimeMs;
        const baseOk = isNegative
          ? r <= targetRatio && rMs <= targetRatio
          : r >= targetRatio && rMs >= targetRatio;
        if (!baseOk) return false;
        const totalFitSec = h.firstTimeFitSec + h.secondTimeFitSec;
        if (totalFitSec >= 2) {
          if (h.firstTimeFitSec <= 0 || h.secondTimeFitSec <= 0) return false;
          if (totalFitSec >= 3) {
            const rFit = h.secondTimeFitSec / h.firstTimeFitSec;
            return isNegative ? rFit <= targetRatio : rFit >= targetRatio;
          }
        }
        return true;
      };
      const initialRatio = initialHalves.secondTime / initialHalves.firstTime;
      const needsAdjustment = !meetsTarget(initialHalves);

      if (needsAdjustment) {
        const basePaces = Float64Array.from(pointPaces);
        const shifted = new Float64Array(n);
        const candidate = new Float64Array(n);
        const sign = isNegative ? 1 : -1;
        const targetTotalTime =
          initialHalves.firstTime + initialHalves.secondTime;

        const halfDistKm = totalDistance / 2000;
        const minMovingHalf = halfDistKm * minPace * 60;
        const maxMovingHalf = halfDistKm * maxPace * 60;
        const minHalf1 = minMovingHalf + initialHalves.stationaryFirst;
        const maxHalf1 = maxMovingHalf + initialHalves.stationaryFirst;
        const minHalf2 = minMovingHalf + initialHalves.stationarySecond;
        const maxHalf2 = maxMovingHalf + initialHalves.stationarySecond;
        const minFeasibleTotal = isNegative
          ? minHalf2 + Math.max(minHalf1, minHalf2 / targetRatio)
          : minHalf1 + Math.max(minHalf2, minHalf1 * targetRatio);
        const maxFeasibleTotal = isNegative
          ? maxHalf1 + Math.min(maxHalf2, maxHalf1 * targetRatio)
          : maxHalf2 + Math.min(maxHalf1, maxHalf2 / targetRatio);
        const desiredTotalTime =
          minFeasibleTotal <= maxFeasibleTotal
            ? clamp(targetTotalTime, minFeasibleTotal, maxFeasibleTotal)
            : targetTotalTime;

        const applyScale = (scaleK: number) => {
          for (let i = 0; i < n; i++) {
            candidate[i] = clamp(shifted[i] * scaleK, minPace, maxPace);
          }
          return computeHalfTimes(candidate, segDistances, totalDistance, startMs);
        };

        const evaluateAlpha = (alpha: number, preserveTotal: boolean) => {
          for (let i = 0; i < n; i++) {
            const exponent = clamp(
              sign * alpha * (1 - 2 * midProgresses[i]),
              -30,
              30
            );
            shifted[i] = basePaces[i] * Math.exp(exponent);
          }

          if (!preserveTotal) {
            return applyScale(1);
          }

          const atUnit = applyScale(1);
          if (
            Math.abs(atUnit.firstTime + atUnit.secondTime - desiredTotalTime) <=
            desiredTotalTime * 1e-4
          ) {
            return atUnit;
          }

          let logKLo = -(alpha + 4);
          let logKHi = alpha + 4;
          for (let iter = 0; iter < 18; iter++) {
            const logKMid = (logKLo + logKHi) / 2;
            const h = applyScale(Math.exp(logKMid));
            if (h.firstTime + h.secondTime < desiredTotalTime) {
              logKLo = logKMid;
            } else {
              logKHi = logKMid;
            }
          }
          return applyScale(Math.exp((logKLo + logKHi) / 2));
        };

        const bestPaces = Float64Array.from(basePaces);
        let bestHalves = initialHalves;

        const scoreCandidate = (h: typeof initialHalves) => {
          const targetHit = meetsTarget(h) ? 1 : 0;
          const validFit = fitHalvesValid(h) ? 1 : 0;
          const totalFit = h.firstTimeFitSec + h.secondTimeFitSec;
          const fitDir =
            totalFit < 2 || h.firstTimeFitSec <= 0
              ? 0
              : isNegative
                ? h.secondTimeFitSec < h.firstTimeFitSec
                  ? 2
                  : h.secondTimeFitSec === h.firstTimeFitSec
                    ? 1
                    : 0
                : h.secondTimeFitSec > h.firstTimeFitSec
                  ? 2
                  : h.secondTimeFitSec === h.firstTimeFitSec
                    ? 1
                    : 0;
          const ratio = h.firstTime > 0 ? h.secondTime / h.firstTime : initialRatio;
          // Once target is met, prefer minimal distortion closest to targetRatio;
          // before target is met, prefer moving furthest toward the requested split.
          const ratioScore = targetHit
            ? -Math.abs(ratio - targetRatio)
            : isNegative
              ? -ratio
              : ratio;
          return { targetHit, validFit, fitDir, ratioScore };
        };

        const isBetter = (
          next: typeof initialHalves,
          curr: typeof initialHalves
        ): boolean => {
          const a = scoreCandidate(next);
          const b = scoreCandidate(curr);
          if (a.targetHit !== b.targetHit) return a.targetHit > b.targetHit;
          if (a.validFit !== b.validFit) return a.validFit > b.validFit;
          if (a.fitDir !== b.fitDir) return a.fitDir > b.fitDir;
          return a.ratioScore > b.ratioScore;
        };

        const recordIfBetter = (paces: Float64Array, h: typeof initialHalves) => {
          if (isBetter(h, bestHalves)) {
            bestPaces.set(paces);
            bestHalves = h;
          }
        };

        const ALPHA_PROBES = [0.02, 0.05, 0.1, 0.2, 0.4, 0.8, 1.6, 3.2, 6.4, 12];
        const solve = (preserveTotal: boolean): boolean => {
          let lo = 0;
          let hi = -1;
          for (const probe of ALPHA_PROBES) {
            const h = evaluateAlpha(probe, preserveTotal);
            if (meetsTarget(h)) {
              hi = probe;
              break;
            }
            recordIfBetter(candidate, h);
            lo = probe;
          }
          if (hi < 0) return false;

          for (let iter = 0; iter < 24; iter++) {
            const mid = (lo + hi) / 2;
            const h = evaluateAlpha(mid, preserveTotal);
            if (meetsTarget(h)) {
              hi = mid;
            } else {
              lo = mid;
            }
          }
          const finalH = evaluateAlpha(hi, preserveTotal);
          recordIfBetter(candidate, finalH);
          return true;
        };

        const solveFitBuckets = (): boolean => {
          const halfDist = totalDistance / 2;
          const movingFirst = Math.max(
            0,
            initialHalves.firstTime - initialHalves.stationaryFirst
          );
          const movingSecond = Math.max(
            0,
            initialHalves.secondTime - initialHalves.stationarySecond
          );
          if (movingFirst <= 0 || movingSecond <= 0) return false;

          const startOffsetSec = startMs / 1000 - Math.round(startMs / 1000);
          const eps = 0.01;
          const baseTotalFit = Math.max(2, Math.round(targetTotalTime));
          const trialPaces = new Float64Array(n);

          const evaluatePair = (t1: number, t2: number): boolean => {
            const k1 = (t1 - initialHalves.stationaryFirst) / movingFirst;
            const k2 = (t2 - initialHalves.stationarySecond) / movingSecond;
            let dPrev = 0;
            trialPaces[0] = clamp(basePaces[0] * k1, minPace, maxPace);
            for (let i = 1; i < n; i++) {
              const d = segDistances[i];
              const dCurr = dPrev + d;
              const scale = dCurr <= halfDist + 1e-6 ? k1 : k2;
              trialPaces[i] = clamp(basePaces[i] * scale, minPace, maxPace);
              dPrev = dCurr;
            }
            const h = computeHalfTimes(trialPaces, segDistances, totalDistance, startMs);
            recordIfBetter(trialPaces, h);
            return meetsTarget(h);
          };

          const minTotalFit = Math.max(2, Math.floor(minHalf1 + minHalf2));
          const maxTotalFit = Math.max(minTotalFit, Math.ceil(maxHalf1 + maxHalf2));
          const totalsToTry: number[] = [];
          for (let delta = 0; delta <= 2; delta++) {
            for (const cand of delta === 0 ? [baseTotalFit] : [baseTotalFit + delta, baseTotalFit - delta]) {
              if (cand >= minTotalFit && cand <= maxTotalFit && !totalsToTry.includes(cand)) {
                totalsToTry.push(cand);
              }
            }
          }

          const tol = 1e-9;
          for (const totalS of totalsToTry) {
            const feasibleT1Min = Math.max(
              minHalf1,
              totalS - 0.5 - startOffsetSec + eps - maxHalf2
            );
            const feasibleT1Max = Math.min(
              maxHalf1,
              totalS + 0.5 - startOffsetSec - eps - minHalf2
            );
            if (feasibleT1Min > feasibleT1Max + tol) continue;

            const minS1 = Math.max(
              1,
              Math.ceil(feasibleT1Min - 0.5 + startOffsetSec + eps - tol)
            );
            const maxS1 = Math.min(
              totalS - 1,
              Math.floor(feasibleT1Max + 0.5 + startOffsetSec - eps + tol)
            );
            if (minS1 > maxS1) continue;

            // Check at most 3 representative feasible integer buckets per totalS (O(1) bounded)
            const idealS1 = clamp(
              Math.round(totalS / (1 + targetRatio)),
              minS1,
              maxS1
            );
            const nudgedS1 = clamp(
              isNegative ? idealS1 + 1 : idealS1 - 1,
              minS1,
              maxS1
            );
            const extremeS1 = isNegative ? maxS1 : minS1;
            const s1List: number[] = [];
            for (const s1 of [idealS1, nudgedS1, extremeS1]) {
              if (!s1List.includes(s1)) s1List.push(s1);
            }

            for (const s1 of s1List) {
              const t1Lo = Math.max(minHalf1, s1 - 0.5 - startOffsetSec + eps);
              const t1Hi = Math.min(maxHalf1, s1 + 0.5 - startOffsetSec - eps);
              if (t1Lo > t1Hi + tol) continue;
              const safeT1Hi = Math.max(t1Lo, t1Hi);

              const totalLo = Math.max(
                t1Lo + minHalf2,
                totalS - 0.5 - startOffsetSec + eps
              );
              const totalHi = Math.min(
                safeT1Hi + maxHalf2,
                totalS + 0.5 - startOffsetSec - eps
              );
              if (totalLo > totalHi + tol) continue;
              const safeTotalHi = Math.max(totalLo, totalHi);

              const chosenTotal = clamp(targetTotalTime, totalLo, safeTotalHi);
              const t1MinForTotal = Math.max(t1Lo, chosenTotal - maxHalf2);
              const t1MaxForTotal = Math.min(safeT1Hi, chosenTotal - minHalf2);
              if (t1MinForTotal > t1MaxForTotal + tol) continue;
              const safeT1MaxForTotal = Math.max(t1MinForTotal, t1MaxForTotal);

              const idealT1 = chosenTotal / (1 + targetRatio);
              const chosenT1 = clamp(idealT1, t1MinForTotal, safeT1MaxForTotal);
              const chosenT2 = chosenTotal - chosenT1;
              if (evaluatePair(chosenT1, chosenT2)) return true;

              const extremeT1 = isNegative ? safeT1MaxForTotal : t1MinForTotal;
              if (Math.abs(extremeT1 - chosenT1) > 1e-4) {
                if (evaluatePair(extremeT1, chosenTotal - extremeT1)) return true;
              }
            }
          }
          return false;
        };

        if (!solve(true) && !solve(false)) {
          solveFitBuckets();
        }

        for (let i = 0; i < n; i++) {
          pointPaces[i] = bestPaces[i];
        }
      }
    }
  }

  const points: SimulatedTrackPoint[] = new Array(n);
  let cumulativeSeconds = 0;

  for (let i = 0; i < n; i++) {
    const [rawLng, rawLat] = simCoords[i];
    const ele = simElevations[i] ?? 0;
    const segDistance = segDistances[i];
    const grade = grades[i];
    const pointPace = pointPaces[i];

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
      lat = clamp(lat + dyMeters / 111320, -90, 90);
      lng = wrapLongitude(lng + dxMeters / (111320 * cosLat));
    }

    const point: SimulatedTrackPoint = {
      lat,
      lng,
      ele,
      time: new Date(startDateTime.getTime() + cumulativeSeconds * 1000),
      paceMinPerKm: pointPace,
      cumulativeDistanceMeters: cumDistances[i],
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
