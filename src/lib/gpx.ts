import {
  SPORT_CONFIGS,
  calculateTotalDistance,
  type SportType,
} from "./activity";
import type { SimulatedTrackPoint } from "./trackSimulation";

export interface ActivityDetails {
  name: string;
  date: Date;
  time: string;
  description: string;
}

export interface ParsedGpxActivity {
  name?: string;
  description?: string;
  sport: SportType;
  coordinates: [number, number][];
  elevations: number[];
  timestamps: Date[];
  startDate?: Date;
  inferredPaceMinPerKm?: number;
}

export function combineDateAndTime(date: Date, time: string): Date {
  const parts = time.split(":").map((p) => Number.parseInt(p, 10));
  const hours = Number.isFinite(parts[0]) ? parts[0] : 0;
  const minutes = Number.isFinite(parts[1]) ? parts[1] : 0;
  const seconds = Number.isFinite(parts[2]) ? parts[2] : 0;

  const combined = new Date(date.getTime());
  combined.setHours(hours, minutes, seconds, 0);
  return combined;
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function unescapeXml(value: string): string {
  const stripped = value.replace(/^<!\[CDATA\[([\s\S]*)\]\]>$/, "$1");
  return stripped
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) =>
      String.fromCharCode(Number.parseInt(hex, 16))
    )
    .replace(/&#(\d+);/g, (_, dec) =>
      String.fromCharCode(Number.parseInt(dec, 10))
    )
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&");
}

export function buildActivityGpx(
  points: SimulatedTrackPoint[],
  details: ActivityDetails,
  sport: SportType
): string {
  const config = SPORT_CONFIGS[sport];
  const activityName = details.name.trim() || config.defaultName;
  const startTime =
    points[0]?.time ?? combineDateAndTime(details.date, details.time);
  const escapedName = escapeXml(activityName);
  const escapedDesc = details.description.trim()
    ? escapeXml(details.description.trim())
    : "";

  const lines: string[] = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<gpx version="1.1" creator="Fake My Run" xmlns="http://www.topografix.com/GPX/1/1" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xmlns:gpxtpx="http://www.garmin.com/xmlschemas/TrackPointExtension/v1" xsi:schemaLocation="http://www.topografix.com/GPX/1/1 http://www.topografix.com/GPX/1/1/gpx.xsd http://www.garmin.com/xmlschemas/TrackPointExtension/v1 http://www.garmin.com/xmlschemas/TrackPointExtensionv1.xsd">',
    "  <metadata>",
    `    <name>${escapedName}</name>`,
  ];

  if (escapedDesc) {
    lines.push(`    <desc>${escapedDesc}</desc>`);
  }

  lines.push(`    <time>${startTime.toISOString()}</time>`);
  lines.push("  </metadata>");
  lines.push("  <trk>");
  lines.push(`    <name>${escapedName}</name>`);

  if (escapedDesc) {
    lines.push(`    <desc>${escapedDesc}</desc>`);
  }

  lines.push(`    <type>${config.gpxType}</type>`);
  lines.push("    <trkseg>");

  for (const pt of points) {
    const safeLat = Math.min(90, Math.max(-90, pt.lat)).toFixed(7);
    let wrappedLng = ((((pt.lng + 180) % 360) + 360) % 360) - 180;
    let safeLon = wrappedLng.toFixed(7);
    if (Number(safeLon) >= 180) {
      wrappedLng = -180;
      safeLon = wrappedLng.toFixed(7);
    }
    lines.push(
      `      <trkpt lat="${safeLat}" lon="${safeLon}">`
    );
    lines.push(`        <ele>${pt.ele.toFixed(1)}</ele>`);
    lines.push(`        <time>${pt.time.toISOString()}</time>`);

    if (pt.hr !== undefined || pt.cad !== undefined) {
      lines.push("        <extensions>");
      lines.push("          <gpxtpx:TrackPointExtension>");
      if (pt.hr !== undefined) {
        lines.push(`            <gpxtpx:hr>${Math.round(pt.hr)}</gpxtpx:hr>`);
      }
      if (pt.cad !== undefined) {
        lines.push(
          `            <gpxtpx:cad>${Math.round(pt.cad)}</gpxtpx:cad>`
        );
      }
      lines.push("          </gpxtpx:TrackPointExtension>");
      lines.push("        </extensions>");
    }

    lines.push("      </trkpt>");
  }

  lines.push("    </trkseg>");
  lines.push("  </trk>");
  lines.push("</gpx>");

  return lines.join("\n");
}

function extractTagValue(xml: string, tagName: string): string | undefined {
  const regex = new RegExp(
    `<${tagName}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${tagName}>`,
    "i"
  );
  const match = xml.match(regex);
  if (!match) return undefined;
  const trimmed = unescapeXml(match[1].trim());
  return trimmed.length > 0 ? trimmed : undefined;
}

function inferSportFromType(rawType?: string): SportType {
  if (!rawType) return "running";
  const normalized = rawType.trim().toLowerCase();
  if (
    normalized.includes("cycl") ||
    normalized.includes("ride") ||
    normalized.includes("bik") ||
    normalized.includes("mtb") ||
    normalized.includes("gravel")
  ) {
    return "cycling";
  }
  if (normalized.includes("hik")) {
    return "hiking";
  }
  if (normalized.includes("walk")) {
    return "walking";
  }
  return "running";
}

function extractPointsByTag(
  xml: string,
  tagName: "trkpt" | "rtept"
): {
  coordinates: [number, number][];
  elevations: number[];
  timestamps: Date[];
} {
  const coordinates: [number, number][] = [];
  const elevations: number[] = [];
  const timestamps: Date[] = [];

  const pointRegex = new RegExp(
    `<${tagName}\\b([^>]*?)(?:>([\\s\\S]*?)<\\/${tagName}>|\\/>)`,
    "gi"
  );

  let match: RegExpExecArray | null;
  while ((match = pointRegex.exec(xml)) !== null) {
    const attrs = match[1];
    const body = match[2] ?? "";

    const latMatch = attrs.match(/\blat\s*=\s*["']([^"']+)["']/i);
    const lonMatch = attrs.match(/\blon\s*=\s*["']([^"']+)["']/i);
    if (!latMatch || !lonMatch) continue;

    const lat = Number.parseFloat(latMatch[1]);
    const lon = Number.parseFloat(lonMatch[1]);
    if (
      !Number.isFinite(lat) ||
      !Number.isFinite(lon) ||
      lat < -90 ||
      lat > 90 ||
      lon < -180 ||
      lon > 180
    ) {
      continue;
    }

    coordinates.push([lon, lat]);

    const eleRaw = extractTagValue(body, "ele");
    const ele = eleRaw !== undefined ? Number.parseFloat(eleRaw) : 0;
    elevations.push(Number.isFinite(ele) ? ele : 0);

    const timeRaw = extractTagValue(body, "time");
    if (timeRaw) {
      const parsedDate = new Date(timeRaw);
      if (!Number.isNaN(parsedDate.getTime())) {
        timestamps.push(parsedDate);
      }
    }
  }

  return { coordinates, elevations, timestamps };
}

export function parseGpxFile(xmlText: string): ParsedGpxActivity {
  if (!xmlText || typeof xmlText !== "string") {
    throw new Error("GPX file must contain at least 2 valid track points.");
  }

  const trkBlock = xmlText.match(/<trk\b[^>]*>([\s\S]*?)<\/trk>/i)?.[1] ?? "";
  const trkHeader = trkBlock.replace(/<trkseg\b[^>]*>[\s\S]*?<\/trkseg>/gi, "");
  const metadataBlock =
    xmlText.match(/<metadata\b[^>]*>([\s\S]*?)<\/metadata>/i)?.[1] ?? "";

  const name =
    extractTagValue(trkHeader, "name") ??
    extractTagValue(metadataBlock, "name") ??
    extractTagValue(xmlText, "name");
  const description =
    extractTagValue(trkHeader, "desc") ??
    extractTagValue(metadataBlock, "desc") ??
    extractTagValue(xmlText, "desc");
  const rawType =
    extractTagValue(trkHeader, "type") ?? extractTagValue(xmlText, "type");

  let parsed = extractPointsByTag(xmlText, "trkpt");
  if (parsed.coordinates.length < 2) {
    parsed = extractPointsByTag(xmlText, "rtept");
  }

  if (parsed.coordinates.length < 2) {
    throw new Error("GPX file must contain at least 2 valid track points.");
  }

  const sport = inferSportFromType(rawType);
  const startDate = parsed.timestamps[0];

  let inferredPaceMinPerKm: number | undefined;
  if (parsed.timestamps.length >= 2) {
    const elapsedMs =
      parsed.timestamps[parsed.timestamps.length - 1].getTime() -
      parsed.timestamps[0].getTime();
    const distanceKm = calculateTotalDistance(parsed.coordinates) / 1000;
    if (elapsedMs > 0 && distanceKm > 0) {
      inferredPaceMinPerKm = elapsedMs / 60000 / distanceKm;
    }
  }

  return {
    name,
    description,
    sport,
    coordinates: parsed.coordinates,
    elevations: parsed.elevations,
    timestamps: parsed.timestamps,
    startDate,
    inferredPaceMinPerKm,
  };
}
