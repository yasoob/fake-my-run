import { describe, expect, test } from "bun:test";
import { DEFAULT_REALISM, FIT_DEVICES, type FitDeviceId } from "../activity";
import {
  computeFitCrc,
  encodeFitActivity,
  type FitActivityInput,
  type FitTrackPoint,
} from "../fit";
import { simulateTrackPoints } from "../trackSimulation";

interface ParsedFieldDef {
  num: number;
  size: number;
  baseType: number;
}

interface ParsedDefinition {
  localMsgType: number;
  architecture: number;
  globalMsgNum: number;
  fields: ParsedFieldDef[];
}

interface ParsedMessage {
  localMsgType: number;
  globalMsgNum: number;
  fields: Record<number, number>;
  stringFields: Record<number, string>;
}

interface ParsedFitFile {
  headerSize: number;
  protocolVersion: number;
  profileVersion: number;
  dataSize: number;
  magic: string;
  headerCrc: number;
  computedHeaderCrc: number;
  fileCrc: number;
  computedDataCrc: number;
  computedFullCrc: number;
  definitions: ParsedDefinition[];
  messages: ParsedMessage[];
}

const FIT_EPOCH_MS = Date.UTC(1989, 11, 31, 0, 0, 0);
const DEGREES_PER_SEMICIRCLE = 180 / 2 ** 31;

function parseFitBinary(bytes: Uint8Array): ParsedFitFile {
  if (bytes.length < 16) {
    throw new Error(`FIT binary too short: ${bytes.length} bytes`);
  }

  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const headerSize = view.getUint8(0);
  const protocolVersion = view.getUint8(1);
  const profileVersion = view.getUint16(2, true);
  const dataSize = view.getUint32(4, true);
  const magic = String.fromCharCode(bytes[8], bytes[9], bytes[10], bytes[11]);
  const headerCrc = view.getUint16(12, true);
  const computedHeaderCrc = computeFitCrc(bytes, 0, 12);

  const dataEnd = headerSize + dataSize;
  if (bytes.length !== dataEnd + 2) {
    throw new Error(
      `Length mismatch: expected ${dataEnd + 2} bytes (header ${headerSize} + data ${dataSize} + 2 CRC), got ${bytes.length}`,
    );
  }

  const fileCrc = view.getUint16(dataEnd, true);
  const computedDataCrc = computeFitCrc(bytes, headerSize, dataEnd);
  const computedFullCrc = computeFitCrc(bytes, 0, dataEnd);

  const definitions: ParsedDefinition[] = [];
  const activeDefs = new Map<number, ParsedDefinition>();
  const messages: ParsedMessage[] = [];

  let offset = headerSize;
  while (offset < dataEnd) {
    const header = view.getUint8(offset++);
    const isCompressedTimestamp = (header & 0x80) !== 0;
    if (isCompressedTimestamp) {
      throw new Error("Unexpected compressed timestamp header");
    }

    const isDefinition = (header & 0x40) !== 0;
    const hasDevFields = (header & 0x20) !== 0;
    const localMsgType = header & 0x0f;

    if (isDefinition) {
      offset += 1; // reserved
      const architecture = view.getUint8(offset++);
      const littleEndian = architecture === 0;
      const globalMsgNum = view.getUint16(offset, littleEndian);
      offset += 2;
      const numFields = view.getUint8(offset++);
      const fields: ParsedFieldDef[] = [];
      for (let i = 0; i < numFields; i++) {
        const num = view.getUint8(offset++);
        const size = view.getUint8(offset++);
        const baseType = view.getUint8(offset++);
        fields.push({ num, size, baseType });
      }
      if (hasDevFields) {
        const numDevFields = view.getUint8(offset++);
        offset += numDevFields * 3;
      }
      const def: ParsedDefinition = {
        localMsgType,
        architecture,
        globalMsgNum,
        fields,
      };
      definitions.push(def);
      activeDefs.set(localMsgType, def);
    } else {
      const def = activeDefs.get(localMsgType);
      if (!def) {
        throw new Error(`Data message for undefined local type ${localMsgType}`);
      }
      const littleEndian = def.architecture === 0;
      const parsedFields: Record<number, number> = {};
      const parsedStringFields: Record<number, string> = {};

      for (const f of def.fields) {
        const baseNum = f.baseType & 0x1f;
        if (baseNum === 7) {
          const raw = bytes.subarray(offset, offset + f.size);
          if (raw.length === 0 || raw[raw.length - 1] !== 0) {
            throw new Error(
              `String field ${f.num} is not null-terminated (size ${f.size})`,
            );
          }
          const nulIdx = raw.indexOf(0);
          parsedStringFields[f.num] = new TextDecoder().decode(
            raw.subarray(0, nulIdx === -1 ? raw.length : nulIdx),
          );
          offset += f.size;
          continue;
        }
        let value: number;
        if (f.size === 1) {
          value = baseNum === 1 ? view.getInt8(offset) : view.getUint8(offset);
        } else if (f.size === 2) {
          value =
            baseNum === 3
              ? view.getInt16(offset, littleEndian)
              : view.getUint16(offset, littleEndian);
        } else if (f.size === 4) {
          value =
            baseNum === 5
              ? view.getInt32(offset, littleEndian)
              : view.getUint32(offset, littleEndian);
        } else {
          throw new Error(`Unsupported field size ${f.size}`);
        }
        parsedFields[f.num] = value;
        offset += f.size;
      }

      messages.push({
        localMsgType,
        globalMsgNum: def.globalMsgNum,
        fields: parsedFields,
        stringFields: parsedStringFields,
      });
    }
  }

  if (offset !== dataEnd) {
    throw new Error(`Parser ended at ${offset}, expected ${dataEnd}`);
  }

  return {
    headerSize,
    protocolVersion,
    profileVersion,
    dataSize,
    magic,
    headerCrc,
    computedHeaderCrc,
    fileCrc,
    computedDataCrc,
    computedFullCrc,
    definitions,
    messages,
  };
}

function buildSampleInput(
  overrides: Partial<FitActivityInput> = {},
): FitActivityInput {
  const start = new Date("2025-06-15T07:30:00Z");
  const points: FitTrackPoint[] = [
    {
      lat: 37.7749,
      lng: -122.4194,
      ele: 15.2,
      time: new Date(start.getTime()),
      hr: 142,
      cad: 170,
      cumulativeDistanceMeters: 0,
    },
    {
      lat: 37.7758,
      lng: -122.4184,
      ele: 18.4,
      time: new Date(start.getTime() + 30_000),
      hr: 154,
      cad: 174,
      cumulativeDistanceMeters: 132.5,
    },
    {
      lat: 37.7767,
      lng: -122.4174,
      ele: 22.0,
      time: new Date(start.getTime() + 60_000),
      hr: 162,
      cad: 178,
      cumulativeDistanceMeters: 265.0,
    },
    {
      lat: 37.7776,
      lng: -122.4164,
      ele: 20.6,
      time: new Date(start.getTime() + 90_000),
      hr: 158,
      cad: 174,
      cumulativeDistanceMeters: 397.5,
    },
  ];

  return {
    name: "Morning Embarcadero Run",
    sport: "running",
    startTime: start,
    points,
    totalDistanceMeters: 397.5,
    totalAscentMeters: 6.8,
    ...overrides,
  };
}

describe("FIT binary encoder", () => {
  test("produces valid 14-byte header, CRCs, message sequence, and coordinates for running", () => {
    const input = buildSampleInput();
    const bytes = encodeFitActivity(input);
    const parsed = parseFitBinary(bytes);

    expect(parsed.headerSize).toBe(14);
    expect(parsed.protocolVersion).toBe(0x20);
    expect(parsed.profileVersion).toBe(2132);
    expect(parsed.magic).toBe(".FIT");
    expect(parsed.dataSize).toBe(bytes.length - 16);
    expect(parsed.headerCrc).toBe(parsed.computedHeaderCrc);
    expect(parsed.fileCrc).toBe(parsed.computedDataCrc);
    expect(parsed.fileCrc).toBe(parsed.computedFullCrc);

    // Local message definitions 0..5 in order
    expect(parsed.definitions.map((d) => d.localMsgType)).toEqual([0, 1, 2, 3, 4, 5]);
    expect(parsed.definitions.map((d) => d.globalMsgNum)).toEqual([0, 21, 20, 19, 18, 34]);

    // file_id (global 0)
    const fileId = parsed.messages.find((m) => m.globalMsgNum === 0)!;
    expect(fileId.fields[0]).toBe(4); // activity
    expect(fileId.fields[1]).toBe(1); // Garmin
    expect(fileId.fields[2]).toBe(4257); // Forerunner 265
    expect(fileId.fields[3]).toBeGreaterThan(0);
    expect(fileId.fields[4]).toBe(
      Math.round((input.startTime.getTime() - FIT_EPOCH_MS) / 1000),
    );

    // events (global 21): timer start + timer stop
    const events = parsed.messages.filter((m) => m.globalMsgNum === 21);
    expect(events).toHaveLength(2);
    expect(events[0].fields[0]).toBe(0);
    expect(events[0].fields[1]).toBe(0); // start
    expect(events[1].fields[0]).toBe(0);
    expect(events[1].fields[1]).toBe(4); // stop_all

    // records (global 20)
    const records = parsed.messages.filter((m) => m.globalMsgNum === 20);
    expect(records).toHaveLength(input.points.length);

    for (let i = 0; i < input.points.length; i++) {
      const pt = input.points[i];
      const rec = records[i];
      const decodedLat = rec.fields[0] * DEGREES_PER_SEMICIRCLE;
      const decodedLng = rec.fields[1] * DEGREES_PER_SEMICIRCLE;
      expect(Math.abs(decodedLat - pt.lat)).toBeLessThan(1e-5);
      expect(Math.abs(decodedLng - pt.lng)).toBeLessThan(1e-5);

      const decodedEle = rec.fields[2] / 5 - 500;
      expect(Math.abs(decodedEle - pt.ele)).toBeLessThan(0.25);

      expect(rec.fields[3]).toBe(pt.hr!);
      // Running uses half-cadence in FIT
      expect(rec.fields[4]).toBe(Math.round(pt.cad! / 2));
      expect(rec.fields[5]).toBe(Math.round(pt.cumulativeDistanceMeters! * 100));
    }

    // Speed on second record: 132.5 m / 30 s = 4.4167 m/s -> 4417 mm/s
    expect(records[1].fields[6]).toBe(Math.round((132.5 / 30) * 1000));

    // lap (global 19)
    const lap = parsed.messages.find((m) => m.globalMsgNum === 19)!;
    expect(lap.fields[7]).toBe(90_000); // total_elapsed_time ms
    expect(lap.fields[8]).toBe(90_000); // total_timer_time ms
    expect(lap.fields[9]).toBe(39750); // total_distance cm
    expect(lap.fields[15]).toBe(154); // avg_heart_rate = (142+154+162+158)/4
    expect(lap.fields[16]).toBe(162); // max_heart_rate
    expect(lap.fields[17]).toBe(87); // avg_cadence = half of 174
    expect(lap.fields[21]).toBe(7); // total_ascent rounded
    expect(lap.fields[25]).toBe(1); // running
    expect(lap.fields[39]).toBe(0); // sub_sport

    // session (global 18)
    const session = parsed.messages.find((m) => m.globalMsgNum === 18)!;
    expect(session.fields[0]).toBe(9); // event
    expect(session.fields[1]).toBe(1); // event_type
    expect(session.fields[5]).toBe(1); // running
    expect(session.fields[6]).toBe(0); // sub_sport
    expect(session.fields[7]).toBe(90_000);
    expect(session.fields[9]).toBe(39750);
    expect(session.fields[16]).toBe(154);
    expect(session.fields[17]).toBe(162);
    expect(session.fields[18]).toBe(87);
    expect(session.fields[22]).toBe(7);
    expect(session.fields[25]).toBe(0); // first_lap_index
    expect(session.fields[26]).toBe(1); // num_laps
    expect(session.fields[28]).toBe(0); // trigger

    // activity (global 34)
    const activity = parsed.messages.find((m) => m.globalMsgNum === 34)!;
    expect(activity.fields[0]).toBe(90_000);
    expect(activity.fields[1]).toBe(1); // num_sessions
    expect(activity.fields[2]).toBe(0); // type
    expect(activity.fields[3]).toBe(26); // event
    expect(activity.fields[4]).toBe(1); // event_type
  });

  test("encodes cycling with sport=2 and full cadence (rpm, not halved)", () => {
    const start = new Date("2025-07-01T09:00:00Z");
    const input = buildSampleInput({
      sport: "cycling",
      startTime: start,
      points: [
        {
          lat: 48.8566,
          lng: 2.3522,
          ele: 35,
          time: start,
          hr: 135,
          cad: 88,
          cumulativeDistanceMeters: 0,
        },
        {
          lat: 48.8606,
          lng: 2.3522,
          ele: 40,
          time: new Date(start.getTime() + 60_000),
          hr: 145,
          cad: 92,
          cumulativeDistanceMeters: 445,
        },
      ],
      totalDistanceMeters: 445,
      totalAscentMeters: 5,
    });

    const parsed = parseFitBinary(encodeFitActivity(input));
    const records = parsed.messages.filter((m) => m.globalMsgNum === 20);
    const lap = parsed.messages.find((m) => m.globalMsgNum === 19)!;
    const session = parsed.messages.find((m) => m.globalMsgNum === 18)!;

    expect(lap.fields[25]).toBe(2); // cycling
    expect(session.fields[5]).toBe(2); // cycling
    expect(records[0].fields[4]).toBe(88);
    expect(records[1].fields[4]).toBe(92);
    expect(lap.fields[17]).toBe(90);
    expect(session.fields[18]).toBe(90);
  });

  test("maps walking and hiking sport enums and halves cadence for both", () => {
    const walking = parseFitBinary(
      encodeFitActivity(buildSampleInput({ sport: "walking" })),
    );
    const hiking = parseFitBinary(
      encodeFitActivity(buildSampleInput({ sport: "hiking" })),
    );

    expect(walking.messages.find((m) => m.globalMsgNum === 18)!.fields[5]).toBe(11);
    expect(hiking.messages.find((m) => m.globalMsgNum === 18)!.fields[5]).toBe(17);
    expect(walking.messages.find((m) => m.globalMsgNum === 20)!.fields[4]).toBe(85);
    expect(hiking.messages.find((m) => m.globalMsgNum === 20)!.fields[4]).toBe(85);
  });

  test("writes 0xFF invalid sentinels when HR and cadence are omitted and computes fallback Haversine distance", () => {
    const start = new Date("2025-08-10T12:00:00Z");
    const input = buildSampleInput({
      startTime: start,
      points: [
        { lat: 0, lng: 0, ele: -85, time: start },
        { lat: 0, lng: 0.001, ele: 100, time: new Date(start.getTime() + 30_000) },
      ],
      totalDistanceMeters: 111.2,
      totalAscentMeters: 185,
    });

    const parsed = parseFitBinary(encodeFitActivity(input));
    const records = parsed.messages.filter((m) => m.globalMsgNum === 20);
    const lap = parsed.messages.find((m) => m.globalMsgNum === 19)!;
    const session = parsed.messages.find((m) => m.globalMsgNum === 18)!;

    expect(records[0].fields[3]).toBe(0xff);
    expect(records[0].fields[4]).toBe(0xff);
    expect(lap.fields[15]).toBe(0xff);
    expect(lap.fields[16]).toBe(0xff);
    expect(lap.fields[17]).toBe(0xff);
    expect(session.fields[16]).toBe(0xff);
    expect(session.fields[17]).toBe(0xff);
    expect(session.fields[18]).toBe(0xff);

    // Negative elevation (-85m) decodes properly via offset 500, scale 5
    expect(records[0].fields[2]).toBe((-85 + 500) * 5);

    // Fallback Haversine for 0.001 deg longitude at equator is ~111.2 m -> ~11120 cm
    expect(records[0].fields[5]).toBe(0);
    expect(records[1].fields[5]).toBeGreaterThan(11000);
    expect(records[1].fields[5]).toBeLessThan(11250);
  });

  test("produces deterministic bytes for identical inputs", () => {
    const input = buildSampleInput();
    const first = encodeFitActivity(input);
    const second = encodeFitActivity(input);
    expect(first).toEqual(second);
  });

  test("encodes verified manufacturerId, productId, and optional product_name (field 8) for all 7 FIT_DEVICES", () => {
    const expectedDevices: Record<
      FitDeviceId,
      { manufacturerId: number; productId: number; productName?: string }
    > = {
      "garmin-forerunner-265": { manufacturerId: 1, productId: 4257 },
      "garmin-fenix-7": { manufacturerId: 1, productId: 3906 },
      "garmin-edge-540": { manufacturerId: 1, productId: 4061 },
      "coros-pace-3": {
        manufacturerId: 294,
        productId: 804,
        productName: "COROS PACE 3",
      },
      "wahoo-elemnt-bolt": {
        manufacturerId: 32,
        productId: 31,
        productName: "Wahoo ELEMNT BOLT",
      },
      "polar-vantage-v3": {
        manufacturerId: 123,
        productId: 263,
        productName: "Polar Vantage V3",
      },
      "suunto-race": {
        manufacturerId: 23,
        productId: 60,
        productName: "Suunto Race",
      },
    };

    const deviceIds = Object.keys(FIT_DEVICES) as FitDeviceId[];
    expect(deviceIds).toHaveLength(7);

    for (const id of deviceIds) {
      const device = FIT_DEVICES[id];
      const expected = expectedDevices[id];
      expect(device.manufacturerId).toBe(expected.manufacturerId);
      expect(device.productId).toBe(expected.productId);
      expect(device.productName).toBe(expected.productName);

      const parsed = parseFitBinary(
        encodeFitActivity(
          buildSampleInput({
            manufacturerId: device.manufacturerId,
            productId: device.productId,
            productName: device.productName,
          }),
        ),
      );
      expect(parsed.headerCrc).toBe(parsed.computedHeaderCrc);
      expect(parsed.fileCrc).toBe(parsed.computedDataCrc);
      expect(parsed.fileCrc).toBe(parsed.computedFullCrc);

      const fileIdDef = parsed.definitions.find((d) => d.globalMsgNum === 0)!;
      const fileIdMsg = parsed.messages.find((m) => m.globalMsgNum === 0)!;
      expect(fileIdMsg.fields[1]).toBe(expected.manufacturerId);
      expect(fileIdMsg.fields[2]).toBe(expected.productId);

      if (expected.productName) {
        const productNameField = fileIdDef.fields.find((f) => f.num === 8);
        expect(productNameField).toBeDefined();
        expect(productNameField!.baseType).toBe(0x07);
        expect(fileIdMsg.stringFields[8]).toBe(expected.productName);
      } else {
        expect(fileIdDef.fields.map((f) => f.num)).toEqual([0, 1, 2, 3, 4]);
        expect(fileIdMsg.stringFields[8]).toBeUndefined();
      }
    }
  });

  test("truncates long UTF-8 product_name safely to 32 bytes with null termination and valid CRCs", () => {
    const longName = "Garmin fēnix 7 Pro Solar Sapphire Titanium Edition";
    const parsed = parseFitBinary(
      encodeFitActivity(
        buildSampleInput({
          manufacturerId: 1,
          productId: 3906,
          productName: longName,
        }),
      ),
    );
    const fileIdDef = parsed.definitions.find((d) => d.globalMsgNum === 0)!;
    const fileIdMsg = parsed.messages.find((m) => m.globalMsgNum === 0)!;
    const field8 = fileIdDef.fields.find((f) => f.num === 8)!;

    expect(field8.size).toBe(32);
    expect(field8.baseType).toBe(0x07);
    expect(new TextEncoder().encode(fileIdMsg.stringFields[8]).length).toBeLessThanOrEqual(31);
    expect(fileIdMsg.stringFields[8]).toStartWith("Garmin fēnix 7 Pro");
    expect(parsed.headerCrc).toBe(parsed.computedHeaderCrc);
    expect(parsed.fileCrc).toBe(parsed.computedDataCrc);
  });

  test("preserves negative split after FIT whole-second timestamp rounding on short rides", () => {
    const start = new Date("2026-12-05T07:00:00.000Z");
    const coords: [number, number][] = [
      [0, 0],
      [0.00339, 0],
    ];
    const points = simulateTrackPoints(coords, [0, 0], start, 2.1, "cycling", {
      ...DEFAULT_REALISM,
      paceVariability: 0,
      elevationAdjustedPace: false,
      gpsJitterMeters: 0,
      pacingStrategy: "negative",
    });

    const totalDistance = points[points.length - 1].cumulativeDistanceMeters;
    const parsed = parseFitBinary(
      encodeFitActivity({
        name: "Short Negative Ride",
        sport: "cycling",
        startTime: start,
        points,
        totalDistanceMeters: totalDistance,
        totalAscentMeters: 0,
      }),
    );

    const records = parsed.messages.filter((m) => m.globalMsgNum === 20);
    expect(records.length).toBe(3);
    const firstHalfSec = records[1].fields[253] - records[0].fields[253];
    const secondHalfSec = records[2].fields[253] - records[1].fields[253];
    expect(secondHalfSec).toBeLessThan(firstHalfSec);
    expect(secondHalfSec / firstHalfSec).toBeLessThanOrEqual(0.94);

    // 16.68m ultra-short ride (~2s total): never collapse either moving half to 0s
    const microCoords: [number, number][] = [
      [0, 0],
      [0.00015, 0],
    ];
    for (const pacingStrategy of ["negative", "positive"] as const) {
      const microPoints = simulateTrackPoints(microCoords, [0, 0], start, 2.1, "cycling", {
        ...DEFAULT_REALISM,
        paceVariability: 0,
        elevationAdjustedPace: false,
        gpsJitterMeters: 0,
        pacingStrategy,
      });
      const microParsed = parseFitBinary(
        encodeFitActivity({
          name: `Micro ${pacingStrategy}`,
          sport: "cycling",
          startTime: start,
          points: microPoints,
          totalDistanceMeters: microPoints[microPoints.length - 1].cumulativeDistanceMeters,
          totalAscentMeters: 0,
        }),
      );
      const microRecs = microParsed.messages.filter((m) => m.globalMsgNum === 20);
      expect(microRecs[1].fields[253] - microRecs[0].fields[253]).toBeGreaterThan(0);
      expect(microRecs[2].fields[253] - microRecs[1].fields[253]).toBeGreaterThan(0);
    }

    // 3.4 m Fade run with duplicate finish point: keep both FIT halves positive
    const dupCoords: [number, number][] = [
      [0, 0],
      [0.00003058, 0],
      [0.00003058, 0],
    ];
    const dupPoints = simulateTrackPoints(dupCoords, [0, 0, 0], start, 2.5, "running", {
      ...DEFAULT_REALISM,
      paceVariability: 0,
      elevationAdjustedPace: false,
      gpsJitterMeters: 0,
      pacingStrategy: "positive",
    });
    const dupParsed = parseFitBinary(
      encodeFitActivity({
        name: "Short Fade Dup Finish",
        sport: "running",
        startTime: start,
        points: dupPoints,
        totalDistanceMeters: dupPoints[dupPoints.length - 1].cumulativeDistanceMeters,
        totalAscentMeters: 0,
      }),
    );
    const dupRecs = dupParsed.messages.filter((m) => m.globalMsgNum === 20);
    const dupFirstHalf = dupRecs[1].fields[253] - dupRecs[0].fields[253];
    const dupSecondHalf = dupRecs[dupRecs.length - 1].fields[253] - dupRecs[1].fields[253];
    expect(dupFirstHalf).toBeGreaterThan(0);
    expect(dupSecondHalf).toBeGreaterThan(0);

    // 3 m Negative run with duplicate start: FIT halves must stay positive (1s / 1s, not 2s / 0s)
    const metersToDeg = (m: number) => m / 111194.92664455873;
    const dupStartCoords: [number, number][] = [
      [0, 0],
      [0, 0],
      [metersToDeg(3), 0],
    ];
    const dupStartPts = simulateTrackPoints(dupStartCoords, [0, 0, 0], start, 5.5, "running", {
      ...DEFAULT_REALISM,
      paceVariability: 0,
      elevationAdjustedPace: false,
      gpsJitterMeters: 0,
      pacingStrategy: "negative",
    });
    const dupStartParsed = parseFitBinary(
      encodeFitActivity({
        name: "Short Neg Dup Start",
        sport: "running",
        startTime: start,
        points: dupStartPts,
        totalDistanceMeters: dupStartPts[dupStartPts.length - 1].cumulativeDistanceMeters,
        totalAscentMeters: 0,
      }),
    );
    const dupStartRecs = dupStartParsed.messages.filter((m) => m.globalMsgNum === 20);
    const dupStartMidIdx = dupStartPts.findIndex(
      (pt) => pt.cumulativeDistanceMeters >= dupStartPts[dupStartPts.length - 1].cumulativeDistanceMeters / 2 - 1e-6,
    );
    const dsFirst = dupStartRecs[dupStartMidIdx].fields[253] - dupStartRecs[0].fields[253];
    const dsSecond = dupStartRecs[dupStartRecs.length - 1].fields[253] - dupStartRecs[dupStartMidIdx].fields[253];
    expect(dsFirst).toBeGreaterThan(0);
    expect(dsSecond).toBeGreaterThan(0);

    // Negative run with repeated start and finish points must never reverse FIT split (6s / 5s, not 5s / 6s)
    const repBothOffsets = [0, 0, 1, 8.34, 8.34, 8.34, 8.34, 8.34, 8.34];
    const repBothCoords: [number, number][] = repBothOffsets.map((m) => [metersToDeg(m), 0]);
    const repBothPts = simulateTrackPoints(
      repBothCoords,
      repBothOffsets.map(() => 0),
      start,
      5.5,
      "running",
      {
        ...DEFAULT_REALISM,
        paceVariability: 0,
        elevationAdjustedPace: false,
        gpsJitterMeters: 0,
        pacingStrategy: "negative",
      },
    );
    const repBothParsed = parseFitBinary(
      encodeFitActivity({
        name: "Neg Rep Start End",
        sport: "running",
        startTime: start,
        points: repBothPts,
        totalDistanceMeters: repBothPts[repBothPts.length - 1].cumulativeDistanceMeters,
        totalAscentMeters: 0,
      }),
    );
    const repBothRecs = repBothParsed.messages.filter((m) => m.globalMsgNum === 20);
    const repBothMidIdx = repBothPts.findIndex(
      (pt) => pt.cumulativeDistanceMeters >= repBothPts[repBothPts.length - 1].cumulativeDistanceMeters / 2 - 1e-6,
    );
    const rbFirst = repBothRecs[repBothMidIdx].fields[253] - repBothRecs[0].fields[253];
    const rbSecond = repBothRecs[repBothRecs.length - 1].fields[253] - repBothRecs[repBothMidIdx].fields[253];
    expect(rbFirst).toBeGreaterThan(0);
    expect(rbSecond).toBeGreaterThan(0);
    expect(rbSecond).toBeLessThanOrEqual(rbFirst);

    // 1.29 m Fade run with two repeated finish points must not drop first half to 0s (expect 1s / 2s)
    const tinyFadeCoords: [number, number][] = [
      [0, 0],
      [metersToDeg(1.29), 0],
      [metersToDeg(1.29), 0],
      [metersToDeg(1.29), 0],
    ];
    const tinyFadePts = simulateTrackPoints(tinyFadeCoords, [0, 0, 0, 0], start, 5.5, "running", {
      ...DEFAULT_REALISM,
      paceVariability: 0,
      elevationAdjustedPace: false,
      gpsJitterMeters: 0,
      pacingStrategy: "positive",
    });
    const tinyFadeParsed = parseFitBinary(
      encodeFitActivity({
        name: "Tiny Fade Rep Finish",
        sport: "running",
        startTime: start,
        points: tinyFadePts,
        totalDistanceMeters: tinyFadePts[tinyFadePts.length - 1].cumulativeDistanceMeters,
        totalAscentMeters: 0,
      }),
    );
    const tinyFadeRecs = tinyFadeParsed.messages.filter((m) => m.globalMsgNum === 20);
    const tinyFadeMidIdx = tinyFadePts.findIndex(
      (pt) => pt.cumulativeDistanceMeters >= tinyFadePts[tinyFadePts.length - 1].cumulativeDistanceMeters / 2 - 1e-6,
    );
    const tfFirst = tinyFadeRecs[tinyFadeMidIdx].fields[253] - tinyFadeRecs[0].fields[253];
    const tfSecond = tinyFadeRecs[tinyFadeRecs.length - 1].fields[253] - tinyFadeRecs[tinyFadeMidIdx].fields[253];
    expect(tfFirst).toBeGreaterThan(0);
    expect(tfSecond).toBeGreaterThan(tfFirst);

    // 10 km second-half climb Negative split stays near minimal target (~0.94), not overshooting to ~0.78
    const climb10k: [number, number][] = Array.from({ length: 401 }, (_, i) => [
      metersToDeg(i * 25),
      0,
    ]);
    const climb10kElevs = climb10k.map((_, i) => (i <= 200 ? 0 : (i - 200) * 2));
    const climb10kPts = simulateTrackPoints(climb10k, climb10kElevs, start, 5.5, "running", {
      ...DEFAULT_REALISM,
      paceVariability: 0,
      elevationAdjustedPace: true,
      gpsJitterMeters: 0,
      pacingStrategy: "negative",
    });
    const c10First = climb10kPts[200].time.getTime() - climb10kPts[0].time.getTime();
    const c10Second = climb10kPts[400].time.getTime() - climb10kPts[200].time.getTime();
    const c10Ratio = c10Second / c10First;
    expect(c10Ratio).toBeLessThanOrEqual(0.9401);
    expect(c10Ratio).toBeGreaterThan(0.93);

    // 0.75 m Fade run with 2 repeated start points: tight two-half bounds keep 2s / 1s (not 2s / 0s)
    const tinyFadeStartCoords: [number, number][] = [
      [0, 0],
      [0, 0],
      [0, 0],
      [metersToDeg(0.75), 0],
    ];
    const tinyFadeStartPts = simulateTrackPoints(
      tinyFadeStartCoords,
      [0, 0, 0, 0],
      start,
      5.5,
      "running",
      {
        ...DEFAULT_REALISM,
        paceVariability: 0,
        elevationAdjustedPace: false,
        gpsJitterMeters: 0,
        pacingStrategy: "positive",
      },
    );
    const tfsParsed = parseFitBinary(
      encodeFitActivity({
        name: "Tiny Fade Rep Start",
        sport: "running",
        startTime: start,
        points: tinyFadeStartPts,
        totalDistanceMeters: tinyFadeStartPts[tinyFadeStartPts.length - 1].cumulativeDistanceMeters,
        totalAscentMeters: 0,
      }),
    );
    const tfsRecs = tfsParsed.messages.filter((m) => m.globalMsgNum === 20);
    const tfsMidIdx = tinyFadeStartPts.findIndex(
      (pt) => pt.cumulativeDistanceMeters >= tinyFadeStartPts[tinyFadeStartPts.length - 1].cumulativeDistanceMeters / 2 - 1e-6,
    );
    expect(tfsRecs[tfsMidIdx].fields[253] - tfsRecs[0].fields[253]).toBeGreaterThan(0);
    expect(tfsRecs[tfsRecs.length - 1].fields[253] - tfsRecs[tfsMidIdx].fields[253]).toBeGreaterThan(0);

    // 12 m Negative run with 11 repeated starts and 17 repeated finishes must reach 17s / 17s (not 17s / 18s)
    const heavyRepCoords: [number, number][] = [
      ...Array.from({ length: 12 }, (): [number, number] => [0, 0]),
      ...Array.from({ length: 18 }, (): [number, number] => [metersToDeg(12), 0]),
    ];
    const heavyRepPts = simulateTrackPoints(
      heavyRepCoords,
      heavyRepCoords.map(() => 0),
      start,
      5.5,
      "running",
      {
        ...DEFAULT_REALISM,
        paceVariability: 0,
        elevationAdjustedPace: false,
        gpsJitterMeters: 0,
        pacingStrategy: "negative",
      },
    );
    const hrParsed = parseFitBinary(
      encodeFitActivity({
        name: "Heavy Rep Neg",
        sport: "running",
        startTime: start,
        points: heavyRepPts,
        totalDistanceMeters: heavyRepPts[heavyRepPts.length - 1].cumulativeDistanceMeters,
        totalAscentMeters: 0,
      }),
    );
    const hrRecs = hrParsed.messages.filter((m) => m.globalMsgNum === 20);
    const hrMidIdx = heavyRepPts.findIndex(
      (pt) => pt.cumulativeDistanceMeters >= heavyRepPts[heavyRepPts.length - 1].cumulativeDistanceMeters / 2 - 1e-6,
    );
    const hrFirst = hrRecs[hrMidIdx].fields[253] - hrRecs[0].fields[253];
    const hrSecond = hrRecs[hrRecs.length - 1].fields[253] - hrRecs[hrMidIdx].fields[253];
    expect(hrSecond).toBeLessThanOrEqual(hrFirst);
  });

  test("throws an error when fewer than 2 track points are provided", () => {
    const base = buildSampleInput();
    expect(() => encodeFitActivity({ ...base, points: [] })).toThrow(
      /At least 2 track points/,
    );
    expect(() =>
      encodeFitActivity({ ...base, points: [base.points[0]] }),
    ).toThrow(/At least 2 track points/);
  });
});
