import { describe, expect, test } from "bun:test";
import {
  computeFitCrc,
  encodeFitActivity,
  type FitActivityInput,
  type FitTrackPoint,
} from "../fit";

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

      for (const f of def.fields) {
        const baseNum = f.baseType & 0x1f;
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
    expect(fileId.fields[2]).toBe(3869); // Forerunner 255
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
