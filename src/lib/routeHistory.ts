export interface ConfirmedSnapAnchor {
  waypointCount: number;
  snappedTrack: [number, number][];
  elevations: number[];
}

export interface RouteSnapshot {
  waypoints: [number, number][];
  snappedTrack: [number, number][] | null;
  elevations: number[];
  confirmedSnap?: ConfirmedSnapAnchor | null;
}

export interface RouteHistoryState {
  current: RouteSnapshot;
  past: RouteSnapshot[];
}

export const MAX_ROUTE_HISTORY = 50;

export const EMPTY_ROUTE: RouteSnapshot = {
  waypoints: [],
  snappedTrack: null,
  elevations: [],
  confirmedSnap: null,
};

function coordsEqual(
  a: [number, number][] | null,
  b: [number, number][] | null
): boolean {
  if (a === b) return true;
  if (!a || !b || a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (a[i][0] !== b[i][0] || a[i][1] !== b[i][1]) return false;
  }
  return true;
}

function numbersEqual(a: number[], b: number[]): boolean {
  if (a === b) return true;
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) return false;
  }
  return true;
}

function confirmedSnapEqual(
  a: ConfirmedSnapAnchor | null | undefined,
  b: ConfirmedSnapAnchor | null | undefined
): boolean {
  const normA = a ?? null;
  const normB = b ?? null;
  if (normA === normB) return true;
  if (!normA || !normB) return false;
  return (
    normA.waypointCount === normB.waypointCount &&
    coordsEqual(normA.snappedTrack, normB.snappedTrack) &&
    numbersEqual(normA.elevations, normB.elevations)
  );
}

function normalizeSnapshot(snapshot: RouteSnapshot): RouteSnapshot {
  return {
    waypoints: snapshot.waypoints,
    snappedTrack: snapshot.snappedTrack,
    elevations: snapshot.elevations,
    confirmedSnap: snapshot.confirmedSnap ?? null,
  };
}

function snapshotsEqual(a: RouteSnapshot, b: RouteSnapshot): boolean {
  return (
    coordsEqual(a.waypoints, b.waypoints) &&
    coordsEqual(a.snappedTrack, b.snappedTrack) &&
    confirmedSnapEqual(a.confirmedSnap, b.confirmedSnap)
  );
}

export function createRouteHistory(): RouteHistoryState {
  return { current: EMPTY_ROUTE, past: [] };
}

export function commitRoute(
  history: RouteHistoryState,
  next: RouteSnapshot,
  recordHistory: boolean = true
): RouteHistoryState {
  const normalized = normalizeSnapshot(next);

  if (!recordHistory) {
    return { current: normalized, past: history.past };
  }

  if (snapshotsEqual(history.current, normalized)) {
    return history;
  }

  const nextPast = [...history.past, history.current];
  return {
    current: normalized,
    past:
      nextPast.length > MAX_ROUTE_HISTORY
        ? nextPast.slice(nextPast.length - MAX_ROUTE_HISTORY)
        : nextPast,
  };
}

export function undoRoute(history: RouteHistoryState): RouteHistoryState {
  if (history.past.length === 0) return history;
  return {
    current: history.past[history.past.length - 1],
    past: history.past.slice(0, -1),
  };
}

export function clearRoute(history: RouteHistoryState): RouteHistoryState {
  return commitRoute(history, EMPTY_ROUTE);
}
