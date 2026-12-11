export type FitSportType = "running" | "cycling" | "walking" | "hiking";

export interface FitTrackPoint {
  lat: number;
  lng: number;
  ele: number;
  time: Date;
  hr?: number;
  cad?: number;
  cumulativeDistanceMeters?: number;
}

export interface FitActivityInput {
  name: string;
  sport: FitSportType;
  startTime: Date;
  points: FitTrackPoint[];
  totalDistanceMeters: number;
  totalAscentMeters: number;
  manufacturerId?: number;
  productId?: number;
  productName?: string;
}

const FIT_HEADER_SIZE = 14;
const FIT_PROTOCOL_VERSION = 0x20;
const FIT_PROFILE_VERSION = 2132;
const FIT_EPOCH_MS = Date.UTC(1989, 11, 31, 0, 0, 0);
const SEMICIRCLES_PER_DEGREE = 2 ** 31 / 180;
const EARTH_RADIUS_METERS = 6371000;

const FIT_UINT8_INVALID = 0xff;
const FIT_UINT16_MAX_VALID = 0xfffe;
const FIT_UINT32_MAX_VALID = 0xfffffffe;
const FIT_SINT32_MIN_VALID = -0x7fffffff;
const FIT_SINT32_MAX_VALID = 0x7ffffffe;

const BASE_TYPE = {
  ENUM: 0x00,
  UINT8: 0x02,
  STRING: 0x07,
  UINT16: 0x84,
  SINT32: 0x85,
  UINT32: 0x86,
  UINT32Z: 0x8c,
} as const;

const GLOBAL_MSG = {
  FILE_ID: 0,
  SESSION: 18,
  LAP: 19,
  RECORD: 20,
  EVENT: 21,
  ACTIVITY: 34,
} as const;

const SPORT_ENUM: Record<FitSportType, number> = {
  running: 1,
  cycling: 2,
  walking: 11,
  hiking: 17,
};

const CRC_TABLE = [
  0x0000, 0xcc01, 0xd801, 0x1400, 0xf001, 0x3c00, 0x2800, 0xe401,
  0xa001, 0x6c00, 0x7800, 0xb401, 0x5000, 0x9c01, 0x8801, 0x4400,
] as const;

interface FieldDef {
  num: number;
  size: number;
  baseType: number;
}

class FitWriter {
  private buf: Uint8Array;
  private view: DataView;
  private offset = 0;

  constructor(initialCapacity = 1024) {
    this.buf = new Uint8Array(initialCapacity);
    this.view = new DataView(this.buf.buffer);
  }

  private ensure(extraBytes: number): void {
    const needed = this.offset + extraBytes;
    if (needed <= this.buf.length) return;
    let nextLen = this.buf.length * 2;
    while (nextLen < needed) nextLen *= 2;
    const next = new Uint8Array(nextLen);
    next.set(this.buf.subarray(0, this.offset));
    this.buf = next;
    this.view = new DataView(this.buf.buffer);
  }

  writeUint8(value: number): void {
    this.ensure(1);
    this.view.setUint8(this.offset, value & 0xff);
    this.offset += 1;
  }

  writeUint16(value: number): void {
    this.ensure(2);
    this.view.setUint16(this.offset, value & 0xffff, true);
    this.offset += 2;
  }

  writeUint32(value: number): void {
    this.ensure(4);
    this.view.setUint32(this.offset, value >>> 0, true);
    this.offset += 4;
  }

  writeSint32(value: number): void {
    this.ensure(4);
    this.view.setInt32(this.offset, value | 0, true);
    this.offset += 4;
  }

  writeString(value: string, byteLength: number): void {
    if (byteLength <= 0) return;
    this.ensure(byteLength);
    const encoded = new TextEncoder().encode(value);
    let copyLen = Math.min(encoded.length, byteLength - 1);
    if (copyLen < encoded.length) {
      while (copyLen > 0 && (encoded[copyLen] & 0xc0) === 0x80) {
        copyLen -= 1;
      }
    }
    this.buf.set(encoded.subarray(0, copyLen), this.offset);
    this.buf.fill(0, this.offset + copyLen, this.offset + byteLength);
    this.offset += byteLength;
  }

  writeDefinition(
    localMsgType: number,
    globalMsgNum: number,
    fields: readonly FieldDef[],
  ): void {
    this.writeUint8(0x40 | (localMsgType & 0x0f));
    this.writeUint8(0x00); // reserved
    this.writeUint8(0x00); // architecture: little-endian
    this.writeUint16(globalMsgNum);
    this.writeUint8(fields.length);
    for (const f of fields) {
      this.writeUint8(f.num);
      this.writeUint8(f.size);
      this.writeUint8(f.baseType);
    }
  }

  writeDataHeader(localMsgType: number): void {
    this.writeUint8(localMsgType & 0x0f);
  }

  toUint8Array(): Uint8Array {
    return this.buf.subarray(0, this.offset);
  }
}

export function computeFitCrc(
  bytes: Uint8Array,
  start = 0,
  end = bytes.length,
): number {
  let crc = 0;
  for (let i = start; i < end; i++) {
    const byte = bytes[i];
    let tmp = CRC_TABLE[crc & 0x0f];
    crc = (crc >> 4) & 0x0fff;
    crc = crc ^ tmp ^ CRC_TABLE[byte & 0x0f];

    tmp = CRC_TABLE[crc & 0x0f];
    crc = (crc >> 4) & 0x0fff;
    crc = crc ^ tmp ^ CRC_TABLE[(byte >> 4) & 0x0f];
  }
  return crc & 0xffff;
}

function clamp(value: number, min: number, max: number): number {
  if (value < min) return min;
  if (value > max) return max;
  return value;
}

function toFitTimestamp(date: Date): number {
  const sec = Math.round((date.getTime() - FIT_EPOCH_MS) / 1000);
  return clamp(sec, 0, FIT_UINT32_MAX_VALID);
}

function toSemicircles(degrees: number): number {
  const raw = Math.round(degrees * SEMICIRCLES_PER_DEGREE);
  return clamp(raw, FIT_SINT32_MIN_VALID, FIT_SINT32_MAX_VALID);
}

function encodeAltitude(elevationMeters: number): number {
  return clamp(Math.round((elevationMeters + 500) * 5), 0, FIT_UINT16_MAX_VALID);
}

function encodeDistance(meters: number): number {
  return clamp(Math.round(meters * 100), 0, FIT_UINT32_MAX_VALID);
}

function encodeSpeed(metersPerSec: number): number {
  return clamp(Math.round(metersPerSec * 1000), 0, FIT_UINT16_MAX_VALID);
}

function encodeHeartRate(hr?: number): number {
  if (hr === undefined || !Number.isFinite(hr)) return FIT_UINT8_INVALID;
  return clamp(Math.round(hr), 0, 254);
}

function encodeCadence(cad: number | undefined, sport: FitSportType): number {
  if (cad === undefined || !Number.isFinite(cad)) return FIT_UINT8_INVALID;
  // FIT spec stores half-cadence (strides/min) for foot sports so Strava/Garmin doubles it to spm, while cycling uses direct rpm.
  const scaled = sport === "cycling" ? cad : cad / 2;
  return clamp(Math.round(scaled), 0, 254);
}

function haversineMeters(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number,
): number {
  const toRad = Math.PI / 180;
  const dLat = (lat2 - lat1) * toRad;
  const dLng = (lng2 - lng1) * toRad;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1 * toRad) * Math.cos(lat2 * toRad) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_METERS * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function computeSerialNumber(seed: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < seed.length; i++) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0) || 1;
}

const FILE_ID_FIELDS: readonly FieldDef[] = [
  { num: 0, size: 1, baseType: BASE_TYPE.ENUM }, // type
  { num: 1, size: 2, baseType: BASE_TYPE.UINT16 }, // manufacturer
  { num: 2, size: 2, baseType: BASE_TYPE.UINT16 }, // product
  { num: 3, size: 4, baseType: BASE_TYPE.UINT32Z }, // serial_number
  { num: 4, size: 4, baseType: BASE_TYPE.UINT32 }, // time_created
];

const EVENT_FIELDS: readonly FieldDef[] = [
  { num: 253, size: 4, baseType: BASE_TYPE.UINT32 }, // timestamp
  { num: 0, size: 1, baseType: BASE_TYPE.ENUM }, // event
  { num: 1, size: 1, baseType: BASE_TYPE.ENUM }, // event_type
];

const RECORD_FIELDS: readonly FieldDef[] = [
  { num: 253, size: 4, baseType: BASE_TYPE.UINT32 }, // timestamp
  { num: 0, size: 4, baseType: BASE_TYPE.SINT32 }, // position_lat
  { num: 1, size: 4, baseType: BASE_TYPE.SINT32 }, // position_long
  { num: 2, size: 2, baseType: BASE_TYPE.UINT16 }, // altitude
  { num: 3, size: 1, baseType: BASE_TYPE.UINT8 }, // heart_rate
  { num: 4, size: 1, baseType: BASE_TYPE.UINT8 }, // cadence
  { num: 5, size: 4, baseType: BASE_TYPE.UINT32 }, // distance
  { num: 6, size: 2, baseType: BASE_TYPE.UINT16 }, // speed
];

const LAP_FIELDS: readonly FieldDef[] = [
  { num: 253, size: 4, baseType: BASE_TYPE.UINT32 }, // timestamp
  { num: 0, size: 1, baseType: BASE_TYPE.ENUM }, // event
  { num: 1, size: 1, baseType: BASE_TYPE.ENUM }, // event_type
  { num: 2, size: 4, baseType: BASE_TYPE.UINT32 }, // start_time
  { num: 7, size: 4, baseType: BASE_TYPE.UINT32 }, // total_elapsed_time
  { num: 8, size: 4, baseType: BASE_TYPE.UINT32 }, // total_timer_time
  { num: 9, size: 4, baseType: BASE_TYPE.UINT32 }, // total_distance
  { num: 13, size: 2, baseType: BASE_TYPE.UINT16 }, // avg_speed
  { num: 15, size: 1, baseType: BASE_TYPE.UINT8 }, // avg_heart_rate
  { num: 16, size: 1, baseType: BASE_TYPE.UINT8 }, // max_heart_rate
  { num: 17, size: 1, baseType: BASE_TYPE.UINT8 }, // avg_cadence
  { num: 21, size: 2, baseType: BASE_TYPE.UINT16 }, // total_ascent
  { num: 25, size: 1, baseType: BASE_TYPE.ENUM }, // sport
  { num: 39, size: 1, baseType: BASE_TYPE.ENUM }, // sub_sport
];

const SESSION_FIELDS: readonly FieldDef[] = [
  { num: 253, size: 4, baseType: BASE_TYPE.UINT32 }, // timestamp
  { num: 0, size: 1, baseType: BASE_TYPE.ENUM }, // event
  { num: 1, size: 1, baseType: BASE_TYPE.ENUM }, // event_type
  { num: 2, size: 4, baseType: BASE_TYPE.UINT32 }, // start_time
  { num: 5, size: 1, baseType: BASE_TYPE.ENUM }, // sport
  { num: 6, size: 1, baseType: BASE_TYPE.ENUM }, // sub_sport
  { num: 7, size: 4, baseType: BASE_TYPE.UINT32 }, // total_elapsed_time
  { num: 8, size: 4, baseType: BASE_TYPE.UINT32 }, // total_timer_time
  { num: 9, size: 4, baseType: BASE_TYPE.UINT32 }, // total_distance
  { num: 14, size: 2, baseType: BASE_TYPE.UINT16 }, // avg_speed
  { num: 16, size: 1, baseType: BASE_TYPE.UINT8 }, // avg_heart_rate
  { num: 17, size: 1, baseType: BASE_TYPE.UINT8 }, // max_heart_rate
  { num: 18, size: 1, baseType: BASE_TYPE.UINT8 }, // avg_cadence
  { num: 22, size: 2, baseType: BASE_TYPE.UINT16 }, // total_ascent
  { num: 25, size: 2, baseType: BASE_TYPE.UINT16 }, // first_lap_index
  { num: 26, size: 2, baseType: BASE_TYPE.UINT16 }, // num_laps
  { num: 28, size: 1, baseType: BASE_TYPE.ENUM }, // trigger
];

const ACTIVITY_FIELDS: readonly FieldDef[] = [
  { num: 253, size: 4, baseType: BASE_TYPE.UINT32 }, // timestamp
  { num: 0, size: 4, baseType: BASE_TYPE.UINT32 }, // total_timer_time
  { num: 1, size: 2, baseType: BASE_TYPE.UINT16 }, // num_sessions
  { num: 2, size: 1, baseType: BASE_TYPE.ENUM }, // type
  { num: 3, size: 1, baseType: BASE_TYPE.ENUM }, // event
  { num: 4, size: 1, baseType: BASE_TYPE.ENUM }, // event_type
  { num: 5, size: 4, baseType: BASE_TYPE.UINT32 }, // local_timestamp
];

export function encodeFitActivity(input: FitActivityInput): Uint8Array {
  const { points, sport, startTime, name, totalDistanceMeters, totalAscentMeters } = input;
  if (points.length < 2) {
    throw new Error("At least 2 track points are required to encode a FIT activity.");
  }

  const endTime = points[points.length - 1].time;
  const startFitTs = toFitTimestamp(startTime);
  const endFitTs = toFitTimestamp(endTime);
  const localEndFitTs = clamp(
    endFitTs - endTime.getTimezoneOffset() * 60,
    0,
    FIT_UINT32_MAX_VALID,
  );
  const elapsedMs = clamp(
    Math.round(Math.max(0, endTime.getTime() - startTime.getTime())),
    0,
    FIT_UINT32_MAX_VALID,
  );
  const sportCode = SPORT_ENUM[sport];
  const serialNumber = computeSerialNumber(`${name}|${sport}|${startTime.toISOString()}`);

  const cumulativeDistances = new Float64Array(points.length);
  let runningDist = 0;
  for (let i = 0; i < points.length; i++) {
    const pt = points[i];
    if (pt.cumulativeDistanceMeters !== undefined && Number.isFinite(pt.cumulativeDistanceMeters)) {
      runningDist = Math.max(0, pt.cumulativeDistanceMeters);
    } else if (i > 0) {
      const prev = points[i - 1];
      runningDist += haversineMeters(prev.lat, prev.lng, pt.lat, pt.lng);
    }
    cumulativeDistances[i] = runningDist;
  }

  let hrSum = 0;
  let hrCount = 0;
  let hrMax = 0;
  let cadSum = 0;
  let cadCount = 0;

  for (const pt of points) {
    if (pt.hr !== undefined && Number.isFinite(pt.hr)) {
      hrSum += pt.hr;
      hrCount += 1;
      if (pt.hr > hrMax) hrMax = pt.hr;
    }
    if (pt.cad !== undefined && Number.isFinite(pt.cad)) {
      cadSum += pt.cad;
      cadCount += 1;
    }
  }

  const avgHr = hrCount > 0 ? encodeHeartRate(hrSum / hrCount) : FIT_UINT8_INVALID;
  const maxHr = hrCount > 0 ? encodeHeartRate(hrMax) : FIT_UINT8_INVALID;
  const avgCad = cadCount > 0 ? encodeCadence(cadSum / cadCount, sport) : FIT_UINT8_INVALID;
  const avgSpeed = encodeSpeed(elapsedMs > 0 ? totalDistanceMeters / (elapsedMs / 1000) : 0);
  const encodedTotalDist = encodeDistance(totalDistanceMeters);
  const encodedTotalAscent = clamp(Math.round(totalAscentMeters), 0, FIT_UINT16_MAX_VALID);

  const writer = new FitWriter(256 + points.length * 24);

  const productName = input.productName?.trim() || undefined;
  const productNameByteLen = productName
    ? Math.min(32, new TextEncoder().encode(productName).length + 1)
    : 0;
  const fileIdFields: readonly FieldDef[] =
    productNameByteLen > 0
      ? [
          ...FILE_ID_FIELDS,
          { num: 8, size: productNameByteLen, baseType: BASE_TYPE.STRING },
        ]
      : FILE_ID_FIELDS;

  // Local 0: file_id (global 0)
  writer.writeDefinition(0, GLOBAL_MSG.FILE_ID, fileIdFields);
  writer.writeDataHeader(0);
  writer.writeUint8(4); // type = activity
  writer.writeUint16(input.manufacturerId ?? 1);
  writer.writeUint16(input.productId ?? 4257);
  writer.writeUint32(serialNumber);
  writer.writeUint32(startFitTs);
  if (productName && productNameByteLen > 0) {
    writer.writeString(productName, productNameByteLen);
  }

  // Local 1: event (global 21) - timer start
  writer.writeDefinition(1, GLOBAL_MSG.EVENT, EVENT_FIELDS);
  writer.writeDataHeader(1);
  writer.writeUint32(startFitTs);
  writer.writeUint8(0); // event = timer
  writer.writeUint8(0); // event_type = start

  // Local 2: record (global 20)
  writer.writeDefinition(2, GLOBAL_MSG.RECORD, RECORD_FIELDS);
  for (let i = 0; i < points.length; i++) {
    const pt = points[i];
    let speedMps = 0;
    if (i > 0) {
      const dtSec = (pt.time.getTime() - points[i - 1].time.getTime()) / 1000;
      if (dtSec > 0) {
        speedMps = Math.max(0, (cumulativeDistances[i] - cumulativeDistances[i - 1]) / dtSec);
      }
    }

    writer.writeDataHeader(2);
    writer.writeUint32(toFitTimestamp(pt.time));
    writer.writeSint32(toSemicircles(pt.lat));
    writer.writeSint32(toSemicircles(pt.lng));
    writer.writeUint16(encodeAltitude(pt.ele));
    writer.writeUint8(encodeHeartRate(pt.hr));
    writer.writeUint8(encodeCadence(pt.cad, sport));
    writer.writeUint32(encodeDistance(cumulativeDistances[i]));
    writer.writeUint16(encodeSpeed(speedMps));
  }

  // Local 1: event (global 21) - timer stop
  writer.writeDataHeader(1);
  writer.writeUint32(endFitTs);
  writer.writeUint8(0); // event = timer
  writer.writeUint8(4); // event_type = stop_all

  // Local 3: lap (global 19)
  writer.writeDefinition(3, GLOBAL_MSG.LAP, LAP_FIELDS);
  writer.writeDataHeader(3);
  writer.writeUint32(endFitTs);
  writer.writeUint8(9); // event = lap
  writer.writeUint8(1); // event_type = stop
  writer.writeUint32(startFitTs);
  writer.writeUint32(elapsedMs);
  writer.writeUint32(elapsedMs);
  writer.writeUint32(encodedTotalDist);
  writer.writeUint16(avgSpeed);
  writer.writeUint8(avgHr);
  writer.writeUint8(maxHr);
  writer.writeUint8(avgCad);
  writer.writeUint16(encodedTotalAscent);
  writer.writeUint8(sportCode);
  writer.writeUint8(0); // sub_sport = generic

  // Local 4: session (global 18)
  writer.writeDefinition(4, GLOBAL_MSG.SESSION, SESSION_FIELDS);
  writer.writeDataHeader(4);
  writer.writeUint32(endFitTs);
  writer.writeUint8(9); // event = lap
  writer.writeUint8(1); // event_type = stop
  writer.writeUint32(startFitTs);
  writer.writeUint8(sportCode);
  writer.writeUint8(0); // sub_sport = generic
  writer.writeUint32(elapsedMs);
  writer.writeUint32(elapsedMs);
  writer.writeUint32(encodedTotalDist);
  writer.writeUint16(avgSpeed);
  writer.writeUint8(avgHr);
  writer.writeUint8(maxHr);
  writer.writeUint8(avgCad);
  writer.writeUint16(encodedTotalAscent);
  writer.writeUint16(0); // first_lap_index
  writer.writeUint16(1); // num_laps
  writer.writeUint8(0); // trigger = activity_end

  // Local 5: activity (global 34)
  writer.writeDefinition(5, GLOBAL_MSG.ACTIVITY, ACTIVITY_FIELDS);
  writer.writeDataHeader(5);
  writer.writeUint32(endFitTs);
  writer.writeUint32(elapsedMs);
  writer.writeUint16(1); // num_sessions
  writer.writeUint8(0); // type = manual
  writer.writeUint8(26); // event = activity
  writer.writeUint8(1); // event_type = stop
  writer.writeUint32(localEndFitTs);

  const data = writer.toUint8Array();
  const dataSize = data.length;
  const output = new Uint8Array(FIT_HEADER_SIZE + dataSize + 2);
  const outView = new DataView(output.buffer);

  outView.setUint8(0, FIT_HEADER_SIZE);
  outView.setUint8(1, FIT_PROTOCOL_VERSION);
  outView.setUint16(2, FIT_PROFILE_VERSION, true);
  outView.setUint32(4, dataSize, true);
  output[8] = 0x2e; // '.'
  output[9] = 0x46; // 'F'
  output[10] = 0x49; // 'I'
  output[11] = 0x54; // 'T'

  const headerCrc = computeFitCrc(output, 0, 12);
  outView.setUint16(12, headerCrc, true);

  output.set(data, FIT_HEADER_SIZE);

  const fileCrc = computeFitCrc(output, FIT_HEADER_SIZE, FIT_HEADER_SIZE + dataSize);
  outView.setUint16(FIT_HEADER_SIZE + dataSize, fileCrc, true);

  return output;
}
