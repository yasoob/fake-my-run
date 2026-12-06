import { describe, expect, test } from "bun:test";
import {
  DEFAULT_REALISM,
  SPORT_CONFIGS,
  calculateDurationSeconds,
  calculateElevationGain,
  calculateTotalDistance,
  detectDefaultUnits,
  formatDistance,
  formatDuration,
  formatElevation,
  formatPaceMinPerKm,
  formatPaceOrSpeed,
  formatSpeedFromPace,
  paceToSpeedKmh,
  speedKmhToPace,
} from "../activity";
import {
  chunkWaypoints,
  closeLoop,
  downsampleWaypoints,
  generateCircleCoordinates,
  generateHeartCoordinates,
  generateStarCoordinates,
  makeOutAndBack,
} from "../utils";
import { simulateTrackPoints } from "../trackSimulation";
import {
  buildActivityGpx,
  combineDateAndTime,
  parseGpxFile,
} from "../gpx";

describe("activity metrics & formatting", () => {
  test("calculateDurationSeconds computes exact duration and slower pace takes longer", () => {
    const fiveKmAt530 = calculateDurationSeconds(5000, 5.5);
    expect(fiveKmAt530).toBe(1650);
    expect(formatDuration(fiveKmAt530)).toBe("27:30");

    const faster = calculateDurationSeconds(5000, 4.5);
    const slower = calculateDurationSeconds(5000, 6.5);
    expect(slower).toBeGreaterThan(faster);

    expect(calculateDurationSeconds(0, 5.5)).toBe(0);
    expect(calculateDurationSeconds(5000, 0)).toBe(0);
    expect(calculateDurationSeconds(-100, 5.5)).toBe(0);
  });

  test("formatDuration handles zero, sub-hour, and multi-hour durations", () => {
    expect(formatDuration(0)).toBe("0:00");
    expect(formatDuration(1650)).toBe("27:30");
    expect(formatDuration(3665)).toBe("1:01:05");
  });

  test("formats metric and imperial distance, elevation, pace, and speed for Run and Ride", () => {
    expect(formatDistance(5000, "metric")).toBe("5.00 km");
    expect(formatDistance(5000, "imperial")).toBe("3.11 mi");

    expect(formatElevation(120, "metric")).toBe("120 m");
    expect(formatElevation(120, "imperial")).toBe("394 ft");

    expect(formatPaceMinPerKm(5.5, "metric")).toBe("5:30 /km");
    expect(formatPaceMinPerKm(5.5, "imperial")).toBe("8:51 /mi");

    expect(formatSpeedFromPace(2.4, "metric")).toBe("25.0 km/h");
    expect(formatSpeedFromPace(2.4, "imperial")).toBe("15.5 mph");

    expect(formatPaceOrSpeed(5.5, "running", "metric")).toBe("5:30 /km");
    expect(formatPaceOrSpeed(5.5, "running", "imperial")).toBe("8:51 /mi");
    expect(formatPaceOrSpeed(2.4, "cycling", "metric")).toBe("25.0 km/h");
    expect(formatPaceOrSpeed(2.4, "cycling", "imperial")).toBe("15.5 mph");

    expect(paceToSpeedKmh(2.4)).toBeCloseTo(25, 6);
    expect(speedKmhToPace(25)).toBeCloseTo(2.4, 6);
  });

  test("detectDefaultUnits maps imperial locales and defaults to metric", () => {
    expect(detectDefaultUnits("en-US")).toBe("imperial");
    expect(detectDefaultUnits("en-LR")).toBe("imperial");
    expect(detectDefaultUnits("en-MM")).toBe("imperial");
    expect(detectDefaultUnits("en-GB")).toBe("metric");
    expect(detectDefaultUnits("de-DE")).toBe("metric");
  });

  test("calculateElevationGain sums only positive elevation changes", () => {
    expect(calculateElevationGain([100, 120, 110, 145, 140])).toBe(55);
    expect(calculateElevationGain([100])).toBe(0);
  });
});

describe("route geometry helpers", () => {
  test("chunkWaypoints preserves 1-point overlap across 25-point Mapbox limit", () => {
    const pts25: [number, number][] = Array.from({ length: 25 }, (_, i) => [
      -74 + i * 0.001,
      40.7,
    ]);
    expect(chunkWaypoints(pts25, 25)).toHaveLength(1);

    const pts26: [number, number][] = Array.from({ length: 26 }, (_, i) => [
      -74 + i * 0.001,
      40.7,
    ]);
    const chunks26 = chunkWaypoints(pts26, 25);
    expect(chunks26).toHaveLength(2);
    expect(chunks26[0]).toHaveLength(25);
    expect(chunks26[1]).toHaveLength(2);
    expect(chunks26[0][24]).toEqual(chunks26[1][0]);

    const pts50: [number, number][] = Array.from({ length: 50 }, (_, i) => [
      -74 + i * 0.001,
      40.7,
    ]);
    const chunks50 = chunkWaypoints(pts50, 25);
    expect(chunks50).toHaveLength(3);
    expect(chunks50[0][24]).toEqual(chunks50[1][0]);
    expect(chunks50[1][24]).toEqual(chunks50[2][0]);
  });

  test("closeLoop closes open routes and avoids duplicate closing point", () => {
    const open: [number, number][] = [
      [-74.02, 40.69],
      [-74.01, 40.69],
      [-74.01, 40.7],
    ];
    const closed = closeLoop(open);
    expect(closed).toHaveLength(4);
    expect(closed[3]).toEqual(open[0]);

    const alreadyClosed = closeLoop(closed);
    expect(alreadyClosed).toHaveLength(4);
  });

  test("makeOutAndBack mirrors route back to start without duplicating turnaround", () => {
    const route: [number, number][] = [
      [-74.02, 40.69],
      [-74.01, 40.69],
      [-74.0, 40.69],
    ];
    const mirrored = makeOutAndBack(route);
    expect(mirrored).toEqual([
      [-74.02, 40.69],
      [-74.01, 40.69],
      [-74.0, 40.69],
      [-74.01, 40.69],
      [-74.02, 40.69],
    ]);
  });

  test("downsampleWaypoints caps large tracks at maxPoints while preserving start and end", () => {
    const shortTrack: [number, number][] = Array.from({ length: 12 }, (_, i) => [
      -74.02 + i * 0.001,
      40.69,
    ]);
    expect(downsampleWaypoints(shortTrack, 30)).toEqual(shortTrack);

    const longTrack: [number, number][] = Array.from({ length: 250 }, (_, i) => [
      -74.02 + i * 0.0005,
      40.69 + i * 0.0002,
    ]);
    const sampled = downsampleWaypoints(longTrack, 30);
    expect(sampled).toHaveLength(30);
    expect(sampled[0]).toEqual(longTrack[0]);
    expect(sampled[sampled.length - 1]).toEqual(longTrack[longTrack.length - 1]);
  });

  test("shape generators scale 5K circle, heart, and star within 2% tolerance", () => {
    const center: [number, number] = [-74.0242, 40.6941];
    const targetKm = 5;
    const shapes = [
      generateCircleCoordinates(center, 13, 1, targetKm),
      generateHeartCoordinates(center, 13, 0.01, targetKm),
      generateStarCoordinates(center, 13, targetKm),
    ];

    for (const coords of shapes) {
      expect(coords.length).toBeGreaterThanOrEqual(20);
      expect(coords.length).toBeLessThanOrEqual(24);
      const distMeters = calculateTotalDistance(coords);
      expect(Math.abs(distMeters - targetKm * 1000) / (targetKm * 1000)).toBeLessThan(
        0.02
      );
    }
  });
});

describe("track simulation", () => {
  const linearCoords: [number, number][] = Array.from({ length: 20 }, (_, i) => [
    -74.02 + i * 0.001,
    40.6941,
  ]);
  const start = new Date("2026-12-05T07:00:00.000Z");

  test("produces monotonic timestamps, clamped HR/cadence, and preserves endpoints under jitter", () => {
    const elevations = linearCoords.map((_, i) => 10 + i * 2);
    const points = simulateTrackPoints(
      linearCoords,
      elevations,
      start,
      5.5,
      "running",
      DEFAULT_REALISM
    );

    expect(points).toHaveLength(linearCoords.length);
    const [minHr, maxHr] = SPORT_CONFIGS.running.hrRange;
    const [minCad, maxCad] = SPORT_CONFIGS.running.cadenceRange;

    for (let i = 0; i < points.length; i++) {
      if (i > 0) {
        expect(points[i].time.getTime()).toBeGreaterThan(
          points[i - 1].time.getTime()
        );
        expect(points[i].cumulativeDistanceMeters).toBeGreaterThan(
          points[i - 1].cumulativeDistanceMeters
        );
      }
      expect(points[i].hr).toBeDefined();
      expect(points[i].hr!).toBeGreaterThanOrEqual(minHr);
      expect(points[i].hr!).toBeLessThanOrEqual(maxHr);
      expect(points[i].cad).toBeDefined();
      expect(points[i].cad!).toBeGreaterThanOrEqual(minCad);
      expect(points[i].cad!).toBeLessThanOrEqual(maxCad);
    }

    // Endpoints stay exact even when GPS jitter is enabled
    expect(points[0].lng).toBe(linearCoords[0][0]);
    expect(points[0].lat).toBe(linearCoords[0][1]);
    expect(points[points.length - 1].lng).toBe(
      linearCoords[linearCoords.length - 1][0]
    );
    expect(points[points.length - 1].lat).toBe(
      linearCoords[linearCoords.length - 1][1]
    );

    // At least some interior points are jittered
    const interiorMoved = points.some(
      (pt, i) =>
        i > 0 &&
        i < points.length - 1 &&
        (pt.lat !== linearCoords[i][1] || pt.lng !== linearCoords[i][0])
    );
    expect(interiorMoved).toBe(true);
  });

  test("elevation-adjusted pace slows uphill climbs relative to flat terrain", () => {
    const flatElevs = linearCoords.map(() => 50);
    const uphillElevs = linearCoords.map((_, i) => 50 + i * 10);
    const realism = {
      ...DEFAULT_REALISM,
      paceVariability: 0,
      elevationAdjustedPace: true,
      gpsJitterMeters: 0,
    };

    const flatPoints = simulateTrackPoints(
      linearCoords,
      flatElevs,
      start,
      5.5,
      "running",
      realism
    );
    const uphillPoints = simulateTrackPoints(
      linearCoords,
      uphillElevs,
      start,
      5.5,
      "running",
      realism
    );

    const flatEnd = flatPoints[flatPoints.length - 1].time.getTime();
    const uphillEnd = uphillPoints[uphillPoints.length - 1].time.getTime();
    expect(uphillEnd).toBeGreaterThan(flatEnd);
  });

  test("omits HR and cadence when disabled in realism settings", () => {
    const flatElevs = linearCoords.map(() => 10);
    const points = simulateTrackPoints(linearCoords, flatElevs, start, 5.5, "running", {
      ...DEFAULT_REALISM,
      includeHeartRate: false,
      includeCadence: false,
    });

    for (const pt of points) {
      expect(pt.hr).toBeUndefined();
      expect(pt.cad).toBeUndefined();
    }
  });
});

describe("GPX generation and parsing roundtrip", () => {
  test("roundtrips GPX 1.1 with XML escaping, sport type, HR/cadence extensions, and inferred pace", () => {
    const coords: [number, number][] = [
      [-74.02, 40.69],
      [-74.01, 40.69],
      [-74.0, 40.69],
      [-73.99, 40.69],
    ];
    const elevations = [12.3, 18.4, 24.0, 15.6];
    const date = new Date(2026, 11, 5);
    const startDateTime = combineDateAndTime(date, "07:30");

    const simulated = simulateTrackPoints(
      coords,
      elevations,
      startDateTime,
      2.4,
      "cycling",
      {
        ...DEFAULT_REALISM,
        paceVariability: 0,
        elevationAdjustedPace: false,
        gpsJitterMeters: 0,
        avgHeartRate: 142,
        avgCadence: 85,
      }
    );

    const details = {
      name: `Hills & Loops <5K> "Fast" 'AM'`,
      date,
      time: "07:30",
      description: `Testing & verifying <XML> escaping`,
    };

    const gpxXml = buildActivityGpx(simulated, details, "cycling");
    expect(gpxXml).toContain(
      'xmlns:gpxtpx="http://www.garmin.com/xmlschemas/TrackPointExtension/v1"'
    );
    expect(gpxXml).toContain("<gpxtpx:hr>");
    expect(gpxXml).toContain("<gpxtpx:cad>");
    expect(gpxXml).toContain("<type>cycling</type>");
    expect(gpxXml).toContain("&amp;");
    expect(gpxXml).toContain("&lt;5K&gt;");

    const parsed = parseGpxFile(gpxXml);
    expect(parsed.name).toBe(details.name);
    expect(parsed.description).toBe(details.description);
    expect(parsed.sport).toBe("cycling");
    expect(parsed.coordinates).toHaveLength(coords.length);
    expect(parsed.elevations[0]).toBeCloseTo(12.3, 1);
    expect(parsed.timestamps).toHaveLength(coords.length);
    expect(parsed.inferredPaceMinPerKm).toBeCloseTo(2.4, 2);
  });

  test("parseGpxFile supports rtept fallback and throws when fewer than 2 valid points", () => {
    const rteGpx = `<?xml version="1.0" encoding="UTF-8"?>
      <gpx version="1.1">
        <rte>
          <name>Walk Route</name>
          <type>walking</type>
          <rtept lat="40.69" lon="-74.02"><ele>10</ele></rtept>
          <rtept lat="40.70" lon="-74.01"><ele>20</ele></rtept>
        </rte>
      </gpx>`;

    const parsed = parseGpxFile(rteGpx);
    expect(parsed.name).toBe("Walk Route");
    expect(parsed.sport).toBe("walking");
    expect(parsed.coordinates).toEqual([
      [-74.02, 40.69],
      [-74.01, 40.7],
    ]);

    expect(() =>
      parseGpxFile(`<gpx><trk><trkseg><trkpt lat="40.69" lon="-74.02"/></trkseg></trk></gpx>`)
    ).toThrow(/at least 2/i);
  });
});
