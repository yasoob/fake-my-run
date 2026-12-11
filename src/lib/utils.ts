import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function haversineDistance(
  coord1: [number, number],
  coord2: [number, number]
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const [lon1, lat1] = coord1;
  const [lon2, lat2] = coord2;
  const R = 6371e3;
  const φ1 = toRad(lat1),
    φ2 = toRad(lat2);
  const Δφ = toRad(lat2 - lat1),
    Δλ = toRad(lon2 - lon1);

  const a = Math.min(
    1,
    Math.max(
      0,
      Math.sin(Δφ / 2) ** 2 + Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) ** 2
    )
  );
  return R * (2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

export function calculateVariablePace(
  coords: [number, number][],
  targetPace: number,
  variabilityPercent: number
): number[] {
  if (coords.length === 0) return [];

  const variablePaces = coords.map((_, i) => {
    // Create deterministic but varied pace based on position
    const seed = i * 0.1;
    const noise = Math.sin(seed) * Math.cos(seed * 1.7) * Math.sin(seed * 2.3);
    const variability = (variabilityPercent / 100) * targetPace;
    return targetPace + noise * variability;
  });

  return variablePaces;
}

export function chunkWaypoints(
  coords: [number, number][],
  maxPerRequest: number = 25
): [number, number][][] {
  if (coords.length === 0) return [];
  const limit = Math.max(2, maxPerRequest);
  if (coords.length <= limit) return [coords];

  const chunks: [number, number][][] = [];
  let start = 0;
  while (start < coords.length - 1) {
    const end = Math.min(start + limit, coords.length);
    chunks.push(coords.slice(start, end));
    if (end >= coords.length) break;
    start = end - 1;
  }
  return chunks;
}

export function closeLoop(coords: [number, number][]): [number, number][] {
  if (coords.length < 2) return [...coords];
  const dist = haversineDistance(coords[0], coords[coords.length - 1]);
  if (dist > 5) {
    return [...coords, coords[0]];
  }
  return [...coords];
}

export function makeOutAndBack(coords: [number, number][]): [number, number][] {
  if (coords.length < 2) return [...coords];
  return [...coords, ...coords.slice(0, -1).reverse()];
}

export function downsampleWaypoints(
  coords: [number, number][],
  maxPoints: number = 30
): [number, number][] {
  if (coords.length <= maxPoints) return [...coords];
  if (maxPoints <= 1) return [coords[0]];
  if (maxPoints === 2) return [coords[0], coords[coords.length - 1]];

  const sampled: [number, number][] = [];
  const lastIndex = coords.length - 1;
  for (let i = 0; i < maxPoints; i++) {
    const idx = Math.round((i * lastIndex) / (maxPoints - 1));
    sampled.push(coords[idx]);
  }
  return sampled;
}

function polylineDistanceMeters(coords: [number, number][]): number {
  let total = 0;
  for (let i = 1; i < coords.length; i++) {
    total += haversineDistance(coords[i - 1], coords[i]);
  }
  return total;
}

function scaleShapeToTargetDistance(
  center: [number, number],
  coords: [number, number][],
  targetDistanceKm?: number
): [number, number][] {
  if (!targetDistanceKm || targetDistanceKm <= 0 || coords.length < 2) {
    return coords;
  }

  const targetMeters = targetDistanceKm * 1000;
  let scaled = coords;

  // Two passes converge to <0.1% even at high latitudes
  for (let iter = 0; iter < 2; iter++) {
    const currentMeters = polylineDistanceMeters(scaled);
    if (currentMeters <= 0) return scaled;
    const ratio = targetMeters / currentMeters;
    scaled = scaled.map(([lng, lat]) => [
      center[0] + (lng - center[0]) * ratio,
      center[1] + (lat - center[1]) * ratio,
    ]);
  }

  return scaled;
}

export function generateCircleCoordinates(
  center: [number, number],
  zoom: number,
  baseRadiusKm: number = 1,
  targetDistanceKm?: number
): [number, number][] {
  const points = 20;
  const coordinates: [number, number][] = [];

  const zoomFactor = Math.pow(2, 13 - zoom);
  const radiusKm = baseRadiusKm * zoomFactor;

  const cosLat = Math.max(0.2, Math.cos((center[1] * Math.PI) / 180));
  const radiusLng = radiusKm / (111.32 * cosLat);
  const radiusLat = radiusKm / 110.54;

  for (let i = 0; i <= points; i++) {
    const angle = (i / points) * 2 * Math.PI;
    const lng = center[0] + radiusLng * Math.cos(angle);
    const lat = center[1] + radiusLat * Math.sin(angle);
    coordinates.push([lng, lat]);
  }

  return scaleShapeToTargetDistance(center, coordinates, targetDistanceKm);
}

export function generateHeartCoordinates(
  center: [number, number],
  zoom: number,
  baseSize: number = 0.01,
  targetDistanceKm?: number
): [number, number][] {
  const coordinates: [number, number][] = [];
  const points = 20;

  const zoomFactor = Math.pow(2, 13 - zoom);
  const size = baseSize * zoomFactor;
  const lngAspect = 1 / Math.max(0.2, Math.cos((center[1] * Math.PI) / 180));

  for (let i = 0; i <= points; i++) {
    const t = (i / points) * 2 * Math.PI;

    const x = 16 * Math.pow(Math.sin(t), 3);
    const y =
      13 * Math.cos(t) -
      5 * Math.cos(2 * t) -
      2 * Math.cos(3 * t) -
      Math.cos(4 * t);

    const lng = center[0] + ((x * size) / 16) * lngAspect;
    const lat = center[1] + (y * size) / 16;
    coordinates.push([lng, lat]);
  }

  return scaleShapeToTargetDistance(center, coordinates, targetDistanceKm);
}

export function generateStarCoordinates(
  center: [number, number],
  zoom: number,
  targetDistanceKm?: number
): [number, number][] {
  const spikes = 5;
  const zoomFactor = Math.pow(2, 13 - zoom);
  const outerRadiusKm = 1 * zoomFactor;
  const innerRadiusKm = outerRadiusKm * 0.42;

  const cosLat = Math.max(0.2, Math.cos((center[1] * Math.PI) / 180));
  const vertices: [number, number][] = [];

  for (let i = 0; i < spikes * 2; i++) {
    const r = i % 2 === 0 ? outerRadiusKm : innerRadiusKm;
    const angle = (i / (spikes * 2)) * 2 * Math.PI + Math.PI / 2;
    const lng = center[0] + (r / (111.32 * cosLat)) * Math.cos(angle);
    const lat = center[1] + (r / 110.54) * Math.sin(angle);
    vertices.push([lng, lat]);
  }

  // Subdivide each star edge once (21 points total) so road snapping preserves points
  const coordinates: [number, number][] = [];
  for (let i = 0; i < vertices.length; i++) {
    const curr = vertices[i];
    const next = vertices[(i + 1) % vertices.length];
    coordinates.push(curr);
    coordinates.push([(curr[0] + next[0]) / 2, (curr[1] + next[1]) / 2]);
  }
  coordinates.push(vertices[0]);

  return scaleShapeToTargetDistance(center, coordinates, targetDistanceKm);
}

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}
