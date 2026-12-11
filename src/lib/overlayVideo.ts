import {
  formatDistance,
  formatDuration,
  type UnitSystem,
} from "./activity";
import {
  renderStatsOverlay,
  type OverlayLayout,
  type OverlayRenderConfig,
  type OverlayTheme,
} from "./overlayRenderer";

export const OVERLAY_VIDEO_DURATION_MS = 5000;
export const OVERLAY_VIDEO_FPS = 30;
export const OVERLAY_VIDEO_INTRO_MS = 400;
export const OVERLAY_VIDEO_TRACE_MS = 3800;

export type OverlayVideoExtension = "mp4" | "webm";

export interface SupportedVideoFormat {
  mimeType: string;
  extension: OverlayVideoExtension;
}

export interface ExportOverlayVideoOptions {
  baseConfig: OverlayRenderConfig;
  totalDistanceMeters: number;
  totalDurationSeconds: number;
  units: UnitSystem;
  onProgress?: (percent: number) => void;
  signal?: AbortSignal;
}

export interface ExportOverlayVideoResult {
  blob: Blob;
  mimeType: string;
  extension: OverlayVideoExtension;
}

const VIDEO_MIME_CANDIDATES: readonly SupportedVideoFormat[] = [
  { mimeType: "video/mp4;codecs=avc1.42E01E", extension: "mp4" },
  { mimeType: "video/mp4", extension: "mp4" },
  { mimeType: "video/webm;codecs=vp9", extension: "webm" },
  { mimeType: "video/webm;codecs=vp8", extension: "webm" },
  { mimeType: "video/webm", extension: "webm" },
];

const INK_HEX = "#111827";
const VIDEO_BITRATE_BPS = 4_000_000;
const MAX_FRAME_GAP_MS = 750;
export const TAB_INTERRUPTED_ERROR =
  "Video export was interrupted because the tab became inactive. Keep this tab visible and try again.";

const EBML_ID_HEADER = 0x1a45dfa3;
const EBML_ID_SEGMENT = 0x18538067;
const EBML_ID_SEEKHEAD = 0x114d9b74;
const EBML_ID_INFO = 0x1549a966;
const EBML_ID_TRACKS = 0x1654ae6b;
const EBML_ID_CHAPTERS = 0x1043a770;
const EBML_ID_TAGS = 0x1254c367;
const EBML_ID_ATTACHMENTS = 0x1941a469;
const EBML_ID_TIMECODE_SCALE = 0x2ad7b1;
const EBML_ID_DURATION = 0x4489;
const EBML_ID_CUES = 0x1c53bb6b;
const EBML_ID_CLUSTER = 0x1f43b675;
const EBML_ID_TIMESTAMP = 0xe7;
const EBML_ID_SIMPLE_BLOCK = 0xa3;
const EBML_ID_BLOCK_GROUP = 0xa0;
const EBML_ID_BLOCK = 0xa1;
const EBML_ID_BLOCK_DURATION = 0x9b;
const DEFAULT_WEBM_TIMECODE_SCALE_NS = 1_000_000;

function isSegmentLevelElementId(id: number): boolean {
  return (
    id === EBML_ID_SEEKHEAD ||
    id === EBML_ID_INFO ||
    id === EBML_ID_TRACKS ||
    id === EBML_ID_CLUSTER ||
    id === EBML_ID_CUES ||
    id === EBML_ID_CHAPTERS ||
    id === EBML_ID_TAGS ||
    id === EBML_ID_ATTACHMENTS
  );
}

function advanceUnknownSizeCluster(
  bytes: Uint8Array,
  dataStart: number,
  segmentEnd: number
): number {
  let pos = dataStart;
  while (pos < segmentEnd) {
    const childId = readElementId(bytes, pos);
    if (!childId) return segmentEnd;
    if (isSegmentLevelElementId(childId.id)) {
      return pos;
    }
    const szPos = pos + childId.length;
    const sz = readVintSize(bytes, szPos);
    if (!sz || sz.unknownSize) return segmentEnd;
    const nextPos = szPos + sz.length + sz.value;
    if (nextPos <= pos) return segmentEnd;
    pos = Math.min(segmentEnd, nextPos);
  }
  return segmentEnd;
}

interface EbmlVint {
  value: number;
  length: number;
  unknownSize: boolean;
}

function readElementId(
  bytes: Uint8Array,
  offset: number
): { id: number; length: number } | null {
  if (offset >= bytes.length) return null;
  const first = bytes[offset];
  if (first === 0) return null;

  let length = 1;
  let mask = 0x80;
  while (length <= 4 && (first & mask) === 0) {
    mask >>= 1;
    length += 1;
  }
  if (length > 4 || offset + length > bytes.length) return null;

  let id = 0;
  for (let i = 0; i < length; i++) {
    id = id * 256 + bytes[offset + i];
  }
  return { id, length };
}

function readVintSize(bytes: Uint8Array, offset: number): EbmlVint | null {
  if (offset >= bytes.length) return null;
  const first = bytes[offset];
  if (first === 0) return null;

  let length = 1;
  let mask = 0x80;
  while (length <= 8 && (first & mask) === 0) {
    mask >>= 1;
    length += 1;
  }
  if (length > 8 || offset + length > bytes.length) return null;

  let val = BigInt(first & (mask - 1));
  for (let i = 1; i < length; i++) {
    val = (val << 8n) | BigInt(bytes[offset + i]);
  }

  const allOnes = (1n << BigInt(7 * length)) - 1n;
  if (val === allOnes) {
    return { value: -1, length, unknownSize: true };
  }
  if (val > BigInt(Number.MAX_SAFE_INTEGER)) {
    return null;
  }
  return { value: Number(val), length, unknownSize: false };
}

function encodeVintSize(value: number, minLength = 1): Uint8Array | null {
  if (!Number.isFinite(value) || value < 0) return null;
  const bigVal = BigInt(Math.trunc(value));
  for (let len = Math.max(1, minLength); len <= 8; len++) {
    const maxVal = (1n << BigInt(7 * len)) - 2n; // reserve all-ones for unknown size
    if (bigVal <= maxVal) {
      const out = new Uint8Array(len);
      let rem = bigVal;
      for (let i = len - 1; i >= 0; i--) {
        out[i] = Number(rem & 0xffn);
        rem >>= 8n;
      }
      out[0] |= 1 << (8 - len);
      return out;
    }
  }
  return null;
}

function readUintBigEndian(
  bytes: Uint8Array,
  offset: number,
  length: number
): number | null {
  if (length <= 0 || length > 8 || offset + length > bytes.length) return null;
  let val = 0n;
  for (let i = 0; i < length; i++) {
    val = (val << 8n) | BigInt(bytes[offset + i]);
  }
  if (val > BigInt(Number.MAX_SAFE_INTEGER)) return null;
  return Number(val);
}

function readBlockRelativeTimestamp(
  bytes: Uint8Array,
  payloadStart: number,
  payloadEnd: number
): number | null {
  const trackVint = readVintSize(bytes, payloadStart);
  if (!trackVint) return null;
  const tsOffset = payloadStart + trackVint.length;
  if (tsOffset + 2 > payloadEnd) return null;
  const raw = (bytes[tsOffset] << 8) | bytes[tsOffset + 1];
  return raw >= 0x8000 ? raw - 0x10000 : raw;
}

function extractRecordedDurationTicks(
  bytes: Uint8Array,
  segmentDataStart: number,
  segmentEnd: number,
  timecodeScaleNs: number
): number | null {
  let cursor = segmentDataStart;
  let minTs = Infinity;
  let maxNoDurTs = -Infinity;
  let maxExplicitEndTs = -Infinity;
  let maxTs = -Infinity;
  let secondMaxTs = -Infinity;
  let blockCount = 0;

  const recordBlock = (absTs: number, explicitDuration: number | null) => {
    if (absTs < minTs) minTs = absTs;
    if (absTs > maxTs) {
      secondMaxTs = maxTs;
      maxTs = absTs;
    } else if (absTs < maxTs && absTs > secondMaxTs) {
      secondMaxTs = absTs;
    }
    if (explicitDuration !== null && explicitDuration >= 0) {
      const endTs = absTs + explicitDuration;
      if (endTs > maxExplicitEndTs) maxExplicitEndTs = endTs;
    } else if (absTs > maxNoDurTs) {
      maxNoDurTs = absTs;
    }
    blockCount += 1;
  };

  while (cursor < segmentEnd) {
    const elId = readElementId(bytes, cursor);
    if (!elId) break;
    const sizePos = cursor + elId.length;
    const elSize = readVintSize(bytes, sizePos);
    if (!elSize) break;
    const dataStart = sizePos + elSize.length;

    if (elId.id === EBML_ID_CLUSTER) {
      const clusterEnd = elSize.unknownSize
        ? advanceUnknownSizeCluster(bytes, dataStart, segmentEnd)
        : Math.min(segmentEnd, dataStart + elSize.value);
      let clusterPos = dataStart;
      let clusterTs = 0;

      while (clusterPos < clusterEnd) {
        const childId = readElementId(bytes, clusterPos);
        if (!childId) break;
        const childSizePos = clusterPos + childId.length;
        const childSize = readVintSize(bytes, childSizePos);
        if (!childSize || childSize.unknownSize) break;
        const childDataStart = childSizePos + childSize.length;
        const childEnd = Math.min(clusterEnd, childDataStart + childSize.value);

        if (childId.id === EBML_ID_TIMESTAMP) {
          const parsedTs = readUintBigEndian(bytes, childDataStart, childSize.value);
          if (parsedTs !== null) {
            clusterTs = parsedTs;
          }
        } else if (childId.id === EBML_ID_SIMPLE_BLOCK) {
          const relTs = readBlockRelativeTimestamp(bytes, childDataStart, childEnd);
          if (relTs !== null) {
            recordBlock(clusterTs + relTs, null);
          }
        } else if (childId.id === EBML_ID_BLOCK_GROUP) {
          let bgPos = childDataStart;
          let bgRelTs: number | null = null;
          let bgDuration: number | null = null;
          while (bgPos < childEnd) {
            const bgId = readElementId(bytes, bgPos);
            if (!bgId) break;
            const bgSizePos = bgPos + bgId.length;
            const bgSize = readVintSize(bytes, bgSizePos);
            if (!bgSize || bgSize.unknownSize) break;
            const bgDataStart = bgSizePos + bgSize.length;
            const bgItemEnd = Math.min(childEnd, bgDataStart + bgSize.value);
            if (bgId.id === EBML_ID_BLOCK) {
              bgRelTs = readBlockRelativeTimestamp(bytes, bgDataStart, bgItemEnd);
            } else if (bgId.id === EBML_ID_BLOCK_DURATION) {
              bgDuration = readUintBigEndian(bytes, bgDataStart, bgSize.value);
            }
            bgPos = bgItemEnd;
          }
          if (bgRelTs !== null) {
            recordBlock(clusterTs + bgRelTs, bgDuration);
          }
        }

        clusterPos = childEnd;
      }

      if (clusterEnd <= cursor) break;
      cursor = clusterEnd;
      continue;
    }

    if (elSize.unknownSize) break;
    cursor = dataStart + elSize.value;
  }

  if (blockCount < 1 || !Number.isFinite(minTs)) {
    return null;
  }

  const defaultFrameTicks =
    (1000 / OVERLAY_VIDEO_FPS) * (1_000_000 / timecodeScaleNs);
  const lastStepTicks =
    Number.isFinite(secondMaxTs) && maxTs > secondMaxTs
      ? Math.min(maxTs - secondMaxTs, defaultFrameTicks * 4)
      : defaultFrameTicks;

  const estimatedNoDurEnd = Number.isFinite(maxNoDurTs)
    ? maxNoDurTs + lastStepTicks
    : -Infinity;
  const endTs = Math.max(maxExplicitEndTs, estimatedNoDurEnd);
  if (!Number.isFinite(endTs)) return null;
  if (blockCount < 2 && !Number.isFinite(maxExplicitEndTs)) return null;

  const spanTicks = endTs - Math.min(0, minTs);
  return spanTicks > 0 ? spanTicks : null;
}

/**
 * Ensures a WebM buffer has a finite EBML Info.Duration element derived from
 * its recorded Cluster timestamps (falling back to fallbackDurationMs).
 * Leaves buffers with an existing finite Duration or SeekHead/Cues untouched.
 */
export function injectWebmDuration(
  bytes: Uint8Array,
  fallbackDurationMs: number
): Uint8Array {
  if (bytes.length < 12) return bytes;

  const ebmlId = readElementId(bytes, 0);
  if (!ebmlId || ebmlId.id !== EBML_ID_HEADER) return bytes;
  const ebmlSize = readVintSize(bytes, ebmlId.length);
  if (!ebmlSize || ebmlSize.unknownSize) return bytes;

  const segOffset = ebmlId.length + ebmlSize.length + ebmlSize.value;
  const segId = readElementId(bytes, segOffset);
  if (!segId || segId.id !== EBML_ID_SEGMENT) return bytes;
  const segSizeOffset = segOffset + segId.length;
  const segSize = readVintSize(bytes, segSizeOffset);
  if (!segSize) return bytes;

  const segDataStart = segSizeOffset + segSize.length;
  const segEnd = segSize.unknownSize
    ? bytes.length
    : Math.min(bytes.length, segDataStart + segSize.value);

  let infoSizeOffset = -1;
  let infoSize: EbmlVint | null = null;
  let infoDataStart = -1;
  let infoEnd = -1;
  let hasSeekOrCues = false;

  let cursor = segDataStart;
  while (cursor < segEnd) {
    const childId = readElementId(bytes, cursor);
    if (!childId) break;
    const childSizePos = cursor + childId.length;
    const childSize = readVintSize(bytes, childSizePos);
    if (!childSize) break;
    const childDataStart = childSizePos + childSize.length;

    if (childId.id === EBML_ID_SEEKHEAD || childId.id === EBML_ID_CUES) {
      hasSeekOrCues = true;
    } else if (childId.id === EBML_ID_INFO && !childSize.unknownSize) {
      infoSizeOffset = childSizePos;
      infoSize = childSize;
      infoDataStart = childDataStart;
      infoEnd = Math.min(segEnd, childDataStart + childSize.value);
    }

    if (childSize.unknownSize) {
      if (childId.id === EBML_ID_CLUSTER) {
        const nextCursor = advanceUnknownSizeCluster(bytes, childDataStart, segEnd);
        if (nextCursor <= cursor) break;
        cursor = nextCursor;
        continue;
      }
      break;
    }
    cursor = childDataStart + childSize.value;
  }

  if (!infoSize || infoSizeOffset < 0 || infoDataStart < 0 || infoEnd < infoDataStart) {
    return bytes;
  }

  // Inspect existing Info children for TimecodeScale and Duration
  let timecodeScaleNs = DEFAULT_WEBM_TIMECODE_SCALE_NS;
  let existingDurDataStart = -1;
  let existingDurSize = 0;

  let infoCursor = infoDataStart;
  while (infoCursor < infoEnd) {
    const id = readElementId(bytes, infoCursor);
    if (!id) break;
    const szPos = infoCursor + id.length;
    const sz = readVintSize(bytes, szPos);
    if (!sz || sz.unknownSize) break;
    const dataPos = szPos + sz.length;
    const itemEnd = Math.min(infoEnd, dataPos + sz.value);

    if (id.id === EBML_ID_TIMECODE_SCALE) {
      const parsedScale = readUintBigEndian(bytes, dataPos, sz.value);
      if (parsedScale && parsedScale > 0) {
        timecodeScaleNs = parsedScale;
      }
    } else if (id.id === EBML_ID_DURATION) {
      existingDurDataStart = dataPos;
      existingDurSize = sz.value;
    }

    infoCursor = itemEnd;
  }

  if (existingDurDataStart >= 0 && (existingDurSize === 4 || existingDurSize === 8)) {
    const view = new DataView(
      bytes.buffer,
      bytes.byteOffset + existingDurDataStart,
      existingDurSize
    );
    const currentDur =
      existingDurSize === 4 ? view.getFloat32(0, false) : view.getFloat64(0, false);
    if (Number.isFinite(currentDur) && currentDur > 0) {
      return bytes;
    }
  }

  const derivedTicks = extractRecordedDurationTicks(
    bytes,
    segDataStart,
    segEnd,
    timecodeScaleNs
  );
  const safeFallbackMs =
    Number.isFinite(fallbackDurationMs) && fallbackDurationMs > 0
      ? fallbackDurationMs
      : OVERLAY_VIDEO_DURATION_MS;
  const durationTicks =
    derivedTicks ?? (safeFallbackMs * 1_000_000) / timecodeScaleNs;

  // Overwrite an existing zero/non-finite Duration in place without shifting bytes
  if (existingDurDataStart >= 0 && (existingDurSize === 4 || existingDurSize === 8)) {
    const copy = bytes.slice();
    const view = new DataView(
      copy.buffer,
      copy.byteOffset + existingDurDataStart,
      existingDurSize
    );
    if (existingDurSize === 4) {
      view.setFloat32(0, durationTicks, false);
    } else {
      view.setFloat64(0, durationTicks, false);
    }
    return copy;
  }

  // Avoid shifting byte offsets when SeekHead or Cues index absolute Segment positions
  if (hasSeekOrCues) {
    return bytes;
  }

  // Append 11-byte Duration element (ID 0x4489, VINT size 8 = 0x88, float64 BE)
  const durationElement = new Uint8Array(11);
  durationElement[0] = 0x44;
  durationElement[1] = 0x89;
  durationElement[2] = 0x88;
  new DataView(durationElement.buffer).setFloat64(3, durationTicks, false);

  const newInfoPayloadSize = infoSize.value + durationElement.length;
  const newInfoSizeBytes = encodeVintSize(newInfoPayloadSize, infoSize.length);
  if (!newInfoSizeBytes) return bytes;

  const byteDelta =
    newInfoSizeBytes.length - infoSize.length + durationElement.length;

  let newSegSizeBytes: Uint8Array;
  if (segSize.unknownSize) {
    newSegSizeBytes = bytes.subarray(segSizeOffset, segDataStart);
  } else {
    const encodedSeg = encodeVintSize(segSize.value + byteDelta, segSize.length);
    if (!encodedSeg) return bytes;
    newSegSizeBytes = encodedSeg;
  }

  const totalLen =
    bytes.length +
    (newSegSizeBytes.length - segSize.length) +
    (newInfoSizeBytes.length - infoSize.length) +
    durationElement.length;

  const out = new Uint8Array(totalLen);
  let pos = 0;

  // Before Segment size VINT
  out.set(bytes.subarray(0, segSizeOffset), pos);
  pos += segSizeOffset;

  // Segment size VINT
  out.set(newSegSizeBytes, pos);
  pos += newSegSizeBytes.length;

  // Segment data before Info size VINT
  out.set(bytes.subarray(segDataStart, infoSizeOffset), pos);
  pos += infoSizeOffset - segDataStart;

  // Info size VINT
  out.set(newInfoSizeBytes, pos);
  pos += newInfoSizeBytes.length;

  // Existing Info payload + new Duration element
  out.set(bytes.subarray(infoDataStart, infoEnd), pos);
  pos += infoEnd - infoDataStart;
  out.set(durationElement, pos);
  pos += durationElement.length;

  // Remainder of file (Tracks, Clusters, etc.)
  out.set(bytes.subarray(infoEnd), pos);

  return out;
}

function createAbortError(message = "Video export cancelled"): Error {
  if (typeof DOMException !== "undefined") {
    return new DOMException(message, "AbortError");
  }
  const err = new Error(message);
  err.name = "AbortError";
  return err;
}

function nowMs(): number {
  if (typeof performance !== "undefined" && typeof performance.now === "function") {
    return performance.now();
  }
  return Date.now();
}

export function computeReplayProgress(elapsedMs: number): number {
  if (!Number.isFinite(elapsedMs) || elapsedMs <= OVERLAY_VIDEO_INTRO_MS) {
    return 0;
  }
  if (elapsedMs >= OVERLAY_VIDEO_INTRO_MS + OVERLAY_VIDEO_TRACE_MS) {
    return 1;
  }
  const t = (elapsedMs - OVERLAY_VIDEO_INTRO_MS) / OVERLAY_VIDEO_TRACE_MS;
  return t < 0.5
    ? 4 * t * t * t
    : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

export function resolveVideoTheme(
  theme: OverlayTheme,
  accent: string
): Exclude<OverlayTheme, "transparent"> {
  if (theme !== "transparent") {
    return theme;
  }
  return accent.trim().toLowerCase() === INK_HEX ? "light" : "dark";
}

export function getVideoDimensions(layout: OverlayLayout): {
  width: number;
  height: number;
} {
  if (layout === "story") {
    return { width: 720, height: 1280 };
  }
  return { width: 720, height: 720 };
}

export function pickSupportedVideoMimeType(
  isTypeSupported?: (mime: string) => boolean
): SupportedVideoFormat | null {
  const checker =
    isTypeSupported ??
    (typeof MediaRecorder !== "undefined" &&
    typeof MediaRecorder.isTypeSupported === "function"
      ? (mime: string) => MediaRecorder.isTypeSupported(mime)
      : null);

  if (!checker) {
    return null;
  }

  for (const candidate of VIDEO_MIME_CANDIDATES) {
    try {
      if (checker(candidate.mimeType)) {
        return candidate;
      }
    } catch {
      // Ignore browser-specific isTypeSupported exceptions and try next candidate
    }
  }

  return null;
}

export function isOverlayVideoSupported(): boolean {
  if (
    typeof window === "undefined" ||
    typeof document === "undefined" ||
    typeof MediaRecorder === "undefined" ||
    typeof HTMLCanvasElement === "undefined" ||
    typeof HTMLCanvasElement.prototype.captureStream !== "function"
  ) {
    return false;
  }
  return pickSupportedVideoMimeType() !== null;
}

export function exportOverlayVideoBlob(
  options: ExportOverlayVideoOptions
): Promise<ExportOverlayVideoResult> {
  const {
    baseConfig,
    totalDistanceMeters,
    totalDurationSeconds,
    units,
    onProgress,
    signal,
  } = options;

  if (signal?.aborted) {
    return Promise.reject(createAbortError());
  }

  const format = pickSupportedVideoMimeType();
  if (!format) {
    return Promise.reject(
      new Error("Video export is not supported in this browser.")
    );
  }

  if (typeof document === "undefined" || typeof MediaRecorder === "undefined") {
    return Promise.reject(
      new Error("Video export requires a browser environment.")
    );
  }

  if (document.hidden) {
    return Promise.reject(new Error(TAB_INTERRUPTED_ERROR));
  }

  const { width: recW, height: recH } = getVideoDimensions(baseConfig.layout);
  const sourceCanvas = document.createElement("canvas");
  const recordCanvas = document.createElement("canvas");
  recordCanvas.width = recW;
  recordCanvas.height = recH;

  if (typeof recordCanvas.captureStream !== "function") {
    return Promise.reject(
      new Error("Canvas video capture is not supported in this browser.")
    );
  }

  const recordCtx = recordCanvas.getContext("2d");
  if (!recordCtx) {
    return Promise.reject(
      new Error("Unable to initialize 2D canvas context for video export.")
    );
  }

  recordCtx.imageSmoothingEnabled = true;
  recordCtx.imageSmoothingQuality = "high";

  const videoTheme = resolveVideoTheme(baseConfig.theme, baseConfig.accent);

  const drawFrame = (progress: number) => {
    const clamped = Math.min(1, Math.max(0, progress));
    renderStatsOverlay(sourceCanvas, {
      ...baseConfig,
      theme: videoTheme,
      routeProgress: clamped,
      distanceText: formatDistance(totalDistanceMeters * clamped, units),
      durationText: formatDuration(totalDurationSeconds * clamped),
    });
    recordCtx.clearRect(0, 0, recW, recH);
    recordCtx.drawImage(sourceCanvas, 0, 0, recW, recH);
  };

  // Draw initial frame before captureStream so frame 0 is never blank
  drawFrame(0);

  const stream = recordCanvas.captureStream(OVERLAY_VIDEO_FPS);

  const stopStreamTracks = () => {
    try {
      for (const track of stream.getTracks()) {
        track.stop();
      }
    } catch {
      // Ignore track stop errors during cleanup
    }
  };

  let recorder: MediaRecorder;
  try {
    recorder = new MediaRecorder(stream, {
      mimeType: format.mimeType,
      videoBitsPerSecond: VIDEO_BITRATE_BPS,
    });
  } catch {
    try {
      recorder = new MediaRecorder(stream, { mimeType: format.mimeType });
    } catch (err) {
      stopStreamTracks();
      return Promise.reject(
        err instanceof Error
          ? err
          : new Error("Failed to initialize MediaRecorder.")
      );
    }
  }

  return new Promise<ExportOverlayVideoResult>((resolve, reject) => {
    const frameIntervalMs = Math.max(16, Math.round(1000 / OVERLAY_VIDEO_FPS));
    const chunks: Blob[] = [];
    let settled = false;
    let aborted = false;
    let interrupted = false;
    let stopping = false;
    let rafId: number | null = null;
    let timerId: ReturnType<typeof setTimeout> | null = null;
    let lastReportedPercent = -1;
    let actualElapsedMs = OVERLAY_VIDEO_DURATION_MS;

    const clearScheduledFrames = () => {
      if (rafId !== null && typeof cancelAnimationFrame === "function") {
        cancelAnimationFrame(rafId);
      }
      rafId = null;
      if (timerId !== null) {
        clearTimeout(timerId);
      }
      timerId = null;
    };

    const detachVisibilityListener = () => {
      if (typeof document.removeEventListener === "function") {
        document.removeEventListener("visibilitychange", handleVisibilityChange);
      }
    };

    const handleVisibilityChange = () => {
      if (document.hidden && !stopping) {
        interruptRecording();
      }
    };

    const cleanup = () => {
      clearScheduledFrames();
      if (signal) {
        signal.removeEventListener("abort", handleAbort);
      }
      detachVisibilityListener();
      stopStreamTracks();
    };

    const finishResolve = (result: ExportOverlayVideoResult) => {
      if (settled) return;
      settled = true;
      cleanup();
      resolve(result);
    };

    const finishReject = (err: unknown) => {
      if (settled) return;
      settled = true;
      cleanup();
      reject(err instanceof Error ? err : new Error(String(err)));
    };

    const reportProgress = (percent: number) => {
      const clamped = Math.min(100, Math.max(0, Math.round(percent)));
      if (clamped !== lastReportedPercent) {
        lastReportedPercent = clamped;
        onProgress?.(clamped);
      }
    };

    const stopRecorderSafely = () => {
      try {
        if (recorder.state !== "inactive") {
          recorder.stop();
        }
      } catch {
        // Ignore stop errors if recorder already stopped
      }
    };

    const interruptRecording = () => {
      if (settled || aborted || interrupted || stopping) return;
      interrupted = true;
      clearScheduledFrames();
      stopRecorderSafely();
      finishReject(new Error(TAB_INTERRUPTED_ERROR));
    };

    const handleAbort = () => {
      if (settled || aborted) return;
      aborted = true;
      clearScheduledFrames();
      stopRecorderSafely();
      finishReject(createAbortError());
    };

    recorder.ondataavailable = (event: BlobEvent) => {
      if (event.data && event.data.size > 0) {
        chunks.push(event.data);
      }
    };

    recorder.onerror = () => {
      if (aborted) {
        finishReject(createAbortError());
        return;
      }
      if (interrupted) {
        finishReject(new Error(TAB_INTERRUPTED_ERROR));
        return;
      }
      finishReject(new Error("Video recording failed in this browser."));
    };

    recorder.onstop = () => {
      if (aborted) {
        finishReject(createAbortError());
        return;
      }
      if (interrupted) {
        finishReject(new Error(TAB_INTERRUPTED_ERROR));
        return;
      }
      if (!stopping) {
        finishReject(
          new Error("Video recording stopped unexpectedly before completion.")
        );
        return;
      }
      detachVisibilityListener();
      const outputType = recorder.mimeType || format.mimeType;
      const rawBlob = new Blob(chunks, { type: outputType });
      if (rawBlob.size === 0) {
        finishReject(new Error("Exported video was empty. Please try again."));
        return;
      }

      const isWebm =
        format.extension === "webm" || outputType.toLowerCase().includes("webm");

      if (isWebm && typeof rawBlob.arrayBuffer === "function") {
        void rawBlob
          .arrayBuffer()
          .then((buf) => {
            if (aborted) {
              finishReject(createAbortError());
              return;
            }
            if (interrupted) {
              finishReject(new Error(TAB_INTERRUPTED_ERROR));
              return;
            }
            const rawBytes = new Uint8Array(buf);
            const patched = injectWebmDuration(rawBytes, actualElapsedMs);
            const finalBytes = new Uint8Array(patched.byteLength);
            finalBytes.set(patched);
            const finalBlob = new Blob([finalBytes], { type: outputType });
            finishResolve({
              blob: finalBlob,
              mimeType: outputType,
              extension: format.extension,
            });
          })
          .catch(() => {
            finishResolve({
              blob: rawBlob,
              mimeType: outputType,
              extension: format.extension,
            });
          });
        return;
      }

      finishResolve({
        blob: rawBlob,
        mimeType: outputType,
        extension: format.extension,
      });
    };

    const startedAt = nowMs();
    let lastTickAt = startedAt;

    const scheduleNextFrame = () => {
      if (settled || aborted || interrupted || stopping) return;
      if (typeof requestAnimationFrame === "function") {
        rafId = requestAnimationFrame(tick);
        timerId = setTimeout(tick, Math.max(100, frameIntervalMs * 3));
      } else {
        timerId = setTimeout(tick, frameIntervalMs);
      }
    };

    const tick = () => {
      clearScheduledFrames();
      if (settled || aborted || interrupted || stopping) {
        return;
      }

      if (document.hidden) {
        interruptRecording();
        return;
      }

      const currentNow = nowMs();
      const frameGap = currentNow - lastTickAt;
      lastTickAt = currentNow;
      if (frameGap > MAX_FRAME_GAP_MS) {
        interruptRecording();
        return;
      }

      const elapsed = Math.max(0, currentNow - startedAt);
      if (elapsed >= OVERLAY_VIDEO_DURATION_MS) {
        stopping = true;
        detachVisibilityListener();
        actualElapsedMs = elapsed;
        try {
          drawFrame(1);
          reportProgress(100);
          if (recorder.state !== "inactive") {
            recorder.stop();
          } else {
            finishReject(new Error("Video recorder stopped unexpectedly."));
          }
        } catch (err) {
          finishReject(err);
        }
        return;
      }

      try {
        const progress = computeReplayProgress(elapsed);
        drawFrame(progress);
        reportProgress((elapsed / OVERLAY_VIDEO_DURATION_MS) * 100);
      } catch (err) {
        stopRecorderSafely();
        finishReject(err);
        return;
      }

      scheduleNextFrame();
    };

    if (signal) {
      signal.addEventListener("abort", handleAbort, { once: true });
    }
    if (typeof document.addEventListener === "function") {
      document.addEventListener("visibilitychange", handleVisibilityChange);
    }

    reportProgress(0);

    try {
      recorder.start(250);
    } catch {
      try {
        recorder.start();
      } catch (err) {
        finishReject(err);
        return;
      }
    }

    scheduleNextFrame();
  });
}
