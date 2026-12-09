import { describe, expect, test } from "bun:test";
import {
  EMPTY_ROUTE,
  MAX_ROUTE_HISTORY,
  clearRoute,
  commitRoute,
  createRouteHistory,
  undoRoute,
  type RouteSnapshot,
} from "../routeHistory";

const pt = (lng: number, lat: number): [number, number] => [lng, lat];

describe("routeHistory", () => {
  test("reverts manual additions and batch transforms step-by-step back to empty", () => {
    const p1 = pt(-74.02, 40.69);
    const p2 = pt(-74.01, 40.7);
    const s1: RouteSnapshot = { waypoints: [p1], snappedTrack: null, elevations: [10] };
    const s2: RouteSnapshot = { waypoints: [p1, p2], snappedTrack: null, elevations: [10, 20] };
    const outAndBack: RouteSnapshot = {
      waypoints: [p1, p2, p1],
      snappedTrack: null,
      elevations: [10, 20, 10],
    };
    const aligned: RouteSnapshot = {
      waypoints: outAndBack.waypoints,
      snappedTrack: [p1, pt(-74.015, 40.695), p2, pt(-74.015, 40.695), p1],
      elevations: [10, 15, 20, 15, 10],
    };

    let h = createRouteHistory();
    h = commitRoute(h, s1);
    h = commitRoute(h, s2);
    h = commitRoute(h, outAndBack);
    h = commitRoute(h, aligned);

    // Identical re-align must not push a duplicate history entry
    expect(commitRoute(h, { ...aligned, waypoints: [...aligned.waypoints], snappedTrack: [...aligned.snappedTrack!] })).toBe(h);

    h = undoRoute(h);
    expect(h.current).toEqual(outAndBack);

    h = undoRoute(h);
    expect(h.current).toEqual(s2);

    h = undoRoute(h);
    expect(h.current).toEqual(s1);

    h = undoRoute(h);
    expect(h.current).toEqual(EMPTY_ROUTE);
    expect(undoRoute(h)).toBe(h);
  });

  test("shape placement plus in-place auto-align reverts to pre-shape state in one undo", () => {
    const preShape: RouteSnapshot = {
      waypoints: [pt(-74.02, 40.69), pt(-74.01, 40.7)],
      snappedTrack: null,
      elevations: [10, 15],
    };
    const rawShape: RouteSnapshot = {
      waypoints: [pt(-74.03, 40.68), pt(-74.02, 40.69), pt(-74.01, 40.68)],
      snappedTrack: null,
      elevations: [8, 10, 9],
    };
    const alignedShape: RouteSnapshot = {
      waypoints: rawShape.waypoints,
      snappedTrack: [pt(-74.03, 40.68), pt(-74.025, 40.686), pt(-74.01, 40.68)],
      elevations: [8, 9, 9],
    };

    let h = commitRoute(createRouteHistory(), preShape);
    h = commitRoute(h, rawShape);
    h = commitRoute(h, alignedShape, false);

    expect(h.past).toHaveLength(2);
    expect(h.current).toEqual(alignedShape);
    expect(undoRoute(h).current).toEqual(preShape);
  });

  test("clearRoute is 1-click undoable and a no-op when already empty", () => {
    const empty = createRouteHistory();
    expect(clearRoute(empty)).toBe(empty);

    const populated: RouteSnapshot = {
      waypoints: [pt(-74.02, 40.69), pt(-74.01, 40.7)],
      snappedTrack: [pt(-74.02, 40.69), pt(-74.015, 40.695), pt(-74.01, 40.7)],
      elevations: [10, 14, 18],
    };

    const cleared = clearRoute(commitRoute(empty, populated));
    expect(cleared.current).toEqual(EMPTY_ROUTE);
    expect(clearRoute(cleared)).toBe(cleared);
    expect(undoRoute(cleared).current).toEqual(populated);
  });

  test("caps history at MAX_ROUTE_HISTORY retaining the most recent snapshots", () => {
    let h = createRouteHistory();
    for (let i = 1; i <= 60; i++) {
      h = commitRoute(h, {
        waypoints: [pt(i, i)],
        snappedTrack: null,
        elevations: [i],
      });
    }

    expect(h.past).toHaveLength(MAX_ROUTE_HISTORY);
    expect(h.past[0].elevations).toEqual([60 - MAX_ROUTE_HISTORY]);
    expect(h.past[h.past.length - 1].elevations).toEqual([59]);
    expect(h.current.elevations).toEqual([60]);
  });
});
