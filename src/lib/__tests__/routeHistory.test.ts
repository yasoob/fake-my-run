import { describe, expect, test } from "bun:test";
import {
  EMPTY_ROUTE,
  MAX_ROUTE_HISTORY,
  clearRoute,
  commitRoute,
  createRouteHistory,
  undoRoute,
  type ConfirmedSnapAnchor,
  type RouteSnapshot,
} from "../routeHistory";

const pt = (lng: number, lat: number): [number, number] => [lng, lat];

describe("routeHistory", () => {
  test("reverts manual additions and batch transforms step-by-step back to empty", () => {
    const p1 = pt(-74.02, 40.69);
    const p2 = pt(-74.01, 40.7);
    const s1: RouteSnapshot = { waypoints: [p1], snappedTrack: null, elevations: [10], confirmedSnap: null };
    const s2: RouteSnapshot = { waypoints: [p1, p2], snappedTrack: null, elevations: [10, 20], confirmedSnap: null };
    const outAndBack: RouteSnapshot = {
      waypoints: [p1, p2, p1],
      snappedTrack: null,
      elevations: [10, 20, 10],
      confirmedSnap: null,
    };
    const aligned: RouteSnapshot = {
      waypoints: outAndBack.waypoints,
      snappedTrack: [p1, pt(-74.015, 40.695), p2, pt(-74.015, 40.695), p1],
      elevations: [10, 15, 20, 15, 10],
      confirmedSnap: null,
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
      confirmedSnap: null,
    };
    const rawShape: RouteSnapshot = {
      waypoints: [pt(-74.03, 40.68), pt(-74.02, 40.69), pt(-74.01, 40.68)],
      snappedTrack: null,
      elevations: [8, 10, 9],
      confirmedSnap: null,
    };
    const alignedShape: RouteSnapshot = {
      waypoints: rawShape.waypoints,
      snappedTrack: [pt(-74.03, 40.68), pt(-74.025, 40.686), pt(-74.01, 40.68)],
      elevations: [8, 9, 9],
      confirmedSnap: null,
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
      confirmedSnap: null,
    };

    const cleared = clearRoute(commitRoute(empty, populated));
    expect(cleared.current).toEqual(EMPTY_ROUTE);
    expect(clearRoute(cleared)).toBe(cleared);
    expect(undoRoute(cleared).current).toEqual(populated);
  });

  test("preserves confirmedSnap across provisional commits and restores exact prior anchor on undo", () => {
    const p1 = pt(-74.02, 40.69);
    const p2 = pt(-74.01, 40.7);
    const p3 = pt(-74.0, 40.71);
    const p4 = pt(-73.99, 40.72);

    const importedAnchor: ConfirmedSnapAnchor = {
      waypointCount: 2,
      snappedTrack: [p1, pt(-74.015, 40.695), p2],
      elevations: [10, 14, 18],
    };
    const imported: RouteSnapshot = {
      waypoints: [p1, p2],
      snappedTrack: importedAnchor.snappedTrack,
      elevations: importedAnchor.elevations,
      confirmedSnap: importedAnchor,
    };

    const provisionalWithP3: RouteSnapshot = {
      waypoints: [p1, p2, p3],
      snappedTrack: [...importedAnchor.snappedTrack, p3],
      elevations: [...importedAnchor.elevations, 20],
      confirmedSnap: importedAnchor,
    };

    const snappedAnchor3: ConfirmedSnapAnchor = {
      waypointCount: 3,
      snappedTrack: [...importedAnchor.snappedTrack, pt(-74.005, 40.705), p3],
      elevations: [...importedAnchor.elevations, 19, 20],
    };
    const snappedWithP3: RouteSnapshot = {
      waypoints: [p1, p2, p3],
      snappedTrack: snappedAnchor3.snappedTrack,
      elevations: snappedAnchor3.elevations,
      confirmedSnap: snappedAnchor3,
    };

    const provisionalWithP4: RouteSnapshot = {
      waypoints: [p1, p2, p3, p4],
      snappedTrack: [...snappedAnchor3.snappedTrack, p4],
      elevations: [...snappedAnchor3.elevations, 22],
      confirmedSnap: snappedAnchor3,
    };

    let h = createRouteHistory();
    h = commitRoute(h, imported);
    expect(h.current.confirmedSnap).toEqual(importedAnchor);

    // Provisional append keeps confirmedSnap pinned to importedAnchor
    h = commitRoute(h, provisionalWithP3);
    expect(h.current.confirmedSnap).toEqual(importedAnchor);

    // Updating confirmedSnap on same waypoints/snappedTrack is not deduplicated away
    const promoted = commitRoute(h, { ...provisionalWithP3, confirmedSnap: snappedAnchor3 });
    expect(promoted).not.toBe(h);
    expect(promoted.current.confirmedSnap).toEqual(snappedAnchor3);

    // In-place auto-snap updates confirmedSnap to snappedAnchor3
    h = commitRoute(h, snappedWithP3, false);
    expect(h.current.confirmedSnap).toEqual(snappedAnchor3);

    // Appending p4 preserves snappedAnchor3; undoing p4 restores snappedWithP3 with snappedAnchor3
    h = commitRoute(h, provisionalWithP4);
    expect(h.current.confirmedSnap).toEqual(snappedAnchor3);

    h = undoRoute(h);
    expect(h.current).toEqual(snappedWithP3);
    expect(h.current.confirmedSnap).toEqual(snappedAnchor3);

    // Undoing p3 restores imported with importedAnchor
    h = undoRoute(h);
    expect(h.current).toEqual(imported);
    expect(h.current.confirmedSnap).toEqual(importedAnchor);

    // Clearing resets confirmedSnap to null; undoing restores importedAnchor
    h = clearRoute(h);
    expect(h.current.confirmedSnap).toBeNull();
    h = undoRoute(h);
    expect(h.current.confirmedSnap).toEqual(importedAnchor);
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
