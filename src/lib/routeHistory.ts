export interface RouteSnapshot {
  waypoints: [number, number][];
  snappedTrack: [number, number][] | null;
  elevations: number[];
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

export function createRouteHistory(): RouteHistoryState {
  return { current: EMPTY_ROUTE, past: [] };
}

export function commitRoute(
  history: RouteHistoryState,
  next: RouteSnapshot,
  recordHistory: boolean = true
): RouteHistoryState {
  if (!recordHistory) {
    return { current: next, past: history.past };
  }

  if (
    coordsEqual(history.current.waypoints, next.waypoints) &&
    coordsEqual(history.current.snappedTrack, next.snappedTrack)
  ) {
    return history;
  }

  const nextPast = [...history.past, history.current];
  return {
    current: next,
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
