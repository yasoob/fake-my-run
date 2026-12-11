import { afterEach, describe, expect, test } from "bun:test";
import { OVERLAY_ACCENTS, type OverlayRenderConfig } from "../overlayRenderer";
import {
  OVERLAY_VIDEO_DURATION_MS,
  OVERLAY_VIDEO_INTRO_MS,
  OVERLAY_VIDEO_TRACE_MS,
  TAB_INTERRUPTED_ERROR,
  computeReplayProgress,
  exportOverlayVideoBlob,
  getVideoDimensions,
  injectWebmDuration,
  isOverlayVideoSupported,
  pickSupportedVideoMimeType,
  resolveVideoTheme,
} from "../overlayVideo";

function createSampleConfig(
  overrides: Partial<OverlayRenderConfig> = {}
): OverlayRenderConfig {
  return {
    coords: [
      [-0.1278, 51.5074],
      [-0.1228, 51.5114],
      [-0.1178, 51.5094],
      [-0.1128, 51.5154],
    ],
    title: "Morning Thames Loop",
    sportLabel: "Run",
    distanceText: "10.00 km",
    durationText: "50:00",
    paceLabel: "Avg Pace",
    paceText: "5:00 /km",
    elevationText: "124 m",
    dateText: "Oct 12, 2026",
    layout: "sticker",
    theme: "transparent",
    accent: OVERLAY_ACCENTS[0].color,
    showRoute: true,
    showTitle: true,
    showElevation: true,
    showDate: true,
    ...overrides,
  };
}

describe("computeReplayProgress", () => {
  test("holds at 0 during intro and 1 during outro", () => {
    expect(computeReplayProgress(-100)).toBe(0);
    expect(computeReplayProgress(Number.NaN)).toBe(0);
    expect(computeReplayProgress(0)).toBe(0);
    expect(computeReplayProgress(OVERLAY_VIDEO_INTRO_MS)).toBe(0);

    const traceEnd = OVERLAY_VIDEO_INTRO_MS + OVERLAY_VIDEO_TRACE_MS;
    expect(computeReplayProgress(traceEnd)).toBe(1);
    expect(computeReplayProgress(OVERLAY_VIDEO_DURATION_MS)).toBe(1);
    expect(computeReplayProgress(99999)).toBe(1);
  });

  test("eases monotonically with cubic ease-in-out hitting 0.5 at midpoint", () => {
    const midpoint = OVERLAY_VIDEO_INTRO_MS + OVERLAY_VIDEO_TRACE_MS / 2;
    expect(computeReplayProgress(midpoint)).toBeCloseTo(0.5, 6);

    const quarter = OVERLAY_VIDEO_INTRO_MS + OVERLAY_VIDEO_TRACE_MS * 0.25;
    const threeQuarter = OVERLAY_VIDEO_INTRO_MS + OVERLAY_VIDEO_TRACE_MS * 0.75;
    expect(computeReplayProgress(quarter)).toBeCloseTo(0.0625, 6);
    expect(computeReplayProgress(threeQuarter)).toBeCloseTo(0.9375, 6);

    let prev = 0;
    for (let t = OVERLAY_VIDEO_INTRO_MS; t <= OVERLAY_VIDEO_DURATION_MS; t += 100) {
      const current = computeReplayProgress(t);
      expect(current).toBeGreaterThanOrEqual(prev);
      expect(current).toBeLessThanOrEqual(1);
      prev = current;
    }
  });
});

describe("resolveVideoTheme", () => {
  test("maps transparent theme to solid light for ink accent and solid dark otherwise", () => {
    expect(resolveVideoTheme("transparent", "#111827")).toBe("light");
    expect(resolveVideoTheme("transparent", " #111827 ")).toBe("light");
    expect(resolveVideoTheme("transparent", "#FC4C02")).toBe("dark");
    expect(resolveVideoTheme("transparent", "#FFFFFF")).toBe("dark");
    expect(resolveVideoTheme("transparent", "#FB2C36")).toBe("dark");
  });

  test("preserves non-transparent themes unchanged", () => {
    expect(resolveVideoTheme("dark", "#111827")).toBe("dark");
    expect(resolveVideoTheme("light", "#FC4C02")).toBe("light");
    expect(resolveVideoTheme("photo", "#FFFFFF")).toBe("photo");
  });
});

describe("getVideoDimensions", () => {
  test("returns even HD dimensions for all layouts", () => {
    expect(getVideoDimensions("story")).toEqual({ width: 720, height: 1280 });
    expect(getVideoDimensions("sticker")).toEqual({ width: 720, height: 720 });
    expect(getVideoDimensions("square")).toEqual({ width: 720, height: 720 });
    expect(getVideoDimensions("card")).toEqual({ width: 720, height: 720 });

    for (const layout of ["sticker", "story", "square", "card"] as const) {
      const dims = getVideoDimensions(layout);
      expect(dims.width % 2).toBe(0);
      expect(dims.height % 2).toBe(0);
    }
  });
});

describe("pickSupportedVideoMimeType", () => {
  test("follows mp4-first priority order and falls back through webm codecs", () => {
    expect(pickSupportedVideoMimeType(() => true)).toEqual({
      mimeType: "video/mp4;codecs=avc1.42E01E",
      extension: "mp4",
    });

    expect(
      pickSupportedVideoMimeType((mime) => mime === "video/mp4")
    ).toEqual({
      mimeType: "video/mp4",
      extension: "mp4",
    });

    expect(
      pickSupportedVideoMimeType(
        (mime) => mime === "video/webm;codecs=vp9" || mime === "video/webm;codecs=vp8"
      )
    ).toEqual({
      mimeType: "video/webm;codecs=vp9",
      extension: "webm",
    });

    expect(
      pickSupportedVideoMimeType((mime) => mime === "video/webm;codecs=vp8")
    ).toEqual({
      mimeType: "video/webm;codecs=vp8",
      extension: "webm",
    });

    expect(
      pickSupportedVideoMimeType((mime) => mime === "video/webm")
    ).toEqual({
      mimeType: "video/webm",
      extension: "webm",
    });
  });

  test("returns null when no MIME type is supported or checker throws", () => {
    expect(pickSupportedVideoMimeType(() => false)).toBeNull();
    expect(
      pickSupportedVideoMimeType(() => {
        throw new Error("unsupported");
      })
    ).toBeNull();
  });
});

describe("isOverlayVideoSupported", () => {
  test("returns false safely in non-browser environment", () => {
    expect(isOverlayVideoSupported()).toBe(false);
  });
});

describe("exportOverlayVideoBlob", () => {
  const originalDocument = globalThis.document;
  const originalMediaRecorder = globalThis.MediaRecorder;
  const originalRaf = globalThis.requestAnimationFrame;
  const originalCancelRaf = globalThis.cancelAnimationFrame;
  const originalPerfNow = performance.now.bind(performance);

  afterEach(() => {
    globalThis.document = originalDocument;
    globalThis.MediaRecorder = originalMediaRecorder;
    globalThis.requestAnimationFrame = originalRaf;
    globalThis.cancelAnimationFrame = originalCancelRaf;
    performance.now = originalPerfNow;
  });

  function installBrowserMocks(options?: {
    supportedMime?: string;
    emptyChunks?: boolean;
    clockStepMs?: number;
    hidden?: boolean;
  }) {
    const supportedMime = options?.supportedMime ?? "video/webm;codecs=vp9";
    const emptyChunks = options?.emptyChunks ?? false;
    const clockStepMs = options?.clockStepMs ?? 250;

    let fakeNow = 1000;
    let isHidden = options?.hidden ?? false;
    performance.now = () => fakeNow;

    const visibilityListeners = new Set<() => void>();
    const renderedTexts: string[] = [];
    const createdCanvases: Array<{ width: number; height: number; drawImageCount: number }> = [];
    const stoppedTracks: number[] = [];
    let recorderStoppedCount = 0;

    const makeMockContext = (recordTarget: { drawImageCount: number }) => ({
      fillStyle: "",
      strokeStyle: "",
      lineWidth: 1,
      lineCap: "butt",
      lineJoin: "miter",
      font: "",
      textAlign: "start",
      textBaseline: "alphabetic",
      shadowColor: "transparent",
      shadowBlur: 0,
      shadowOffsetX: 0,
      shadowOffsetY: 0,
      imageSmoothingEnabled: false,
      imageSmoothingQuality: "low",
      save() {},
      restore() {},
      clearRect() {},
      fillRect() {},
      drawImage() {
        recordTarget.drawImageCount += 1;
      },
      clip() {},
      createLinearGradient() {
        return { addColorStop() {} };
      },
      beginPath() {},
      closePath() {},
      moveTo() {},
      lineTo() {},
      quadraticCurveTo() {},
      arc() {},
      stroke() {},
      fill() {},
      fillText(text: string) {
        renderedTexts.push(text);
      },
      measureText(text: string) {
        return { width: text.length * 10 };
      },
    });

    globalThis.document = {
      get hidden() {
        return isHidden;
      },
      addEventListener(type: string, cb: () => void) {
        if (type === "visibilitychange") visibilityListeners.add(cb);
      },
      removeEventListener(type: string, cb: () => void) {
        if (type === "visibilitychange") visibilityListeners.delete(cb);
      },
      createElement(tag: string) {
        if (tag !== "canvas") {
          throw new Error(`Unexpected element: ${tag}`);
        }
        const entry = { width: 0, height: 0, drawImageCount: 0 };
        createdCanvases.push(entry);
        const ctx = makeMockContext(entry);
        return {
          get width() {
            return entry.width;
          },
          set width(v: number) {
            entry.width = v;
          },
          get height() {
            return entry.height;
          },
          set height(v: number) {
            entry.height = v;
          },
          getContext(type: string) {
            return type === "2d" ? ctx : null;
          },
          captureStream() {
            return {
              getTracks() {
                return [
                  {
                    stop() {
                      stoppedTracks.push(1);
                    },
                  },
                ];
              },
            };
          },
        };
      },
    } as unknown as Document;

    class MockMediaRecorder {
      static isTypeSupported(mime: string) {
        return mime === supportedMime;
      }

      state: RecordingState = "inactive";
      mimeType: string;
      ondataavailable: ((ev: BlobEvent) => void) | null = null;
      onerror: ((ev: Event) => void) | null = null;
      onstop: (() => void) | null = null;

      constructor(_stream: MediaStream, opts?: MediaRecorderOptions) {
        this.mimeType = opts?.mimeType ?? supportedMime;
      }

      start() {
        this.state = "recording";
      }

      stop() {
        if (this.state === "inactive") return;
        this.state = "inactive";
        recorderStoppedCount += 1;
        if (!emptyChunks) {
          this.ondataavailable?.({
            data: new Blob(["mock-video-bytes"], { type: this.mimeType }),
          } as BlobEvent);
        }
        this.onstop?.();
      }
    }

    globalThis.MediaRecorder = MockMediaRecorder as unknown as typeof MediaRecorder;

    let rafCounter = 0;
    const rafTimers = new Map<number, ReturnType<typeof setTimeout>>();
    globalThis.requestAnimationFrame = ((cb: FrameRequestCallback) => {
      rafCounter += 1;
      const id = rafCounter;
      const t = setTimeout(() => {
        rafTimers.delete(id);
        fakeNow += clockStepMs;
        cb(fakeNow);
      }, 2);
      rafTimers.set(id, t);
      return id;
    }) as typeof requestAnimationFrame;

    globalThis.cancelAnimationFrame = ((id: number) => {
      const t = rafTimers.get(id);
      if (t) {
        clearTimeout(t);
        rafTimers.delete(id);
      }
    }) as typeof cancelAnimationFrame;

    return {
      renderedTexts,
      createdCanvases,
      stoppedTracks,
      getRecorderStoppedCount: () => recorderStoppedCount,
      setHidden(next: boolean) {
        isHidden = next;
        for (const cb of [...visibilityListeners]) cb();
      },
      getVisibilityListenerCount: () => visibilityListeners.size,
    };
  }

  test("records progressive frames, reports progress 0..100, stops tracks, and resolves non-empty blob", async () => {
    const mocks = installBrowserMocks({
      supportedMime: "video/mp4;codecs=avc1.42E01E",
      clockStepMs: 250,
    });
    const progressUpdates: number[] = [];

    const result = await exportOverlayVideoBlob({
      baseConfig: createSampleConfig({ layout: "story", theme: "transparent" }),
      totalDistanceMeters: 10000,
      totalDurationSeconds: 3000,
      units: "metric",
      onProgress: (p) => progressUpdates.push(p),
    });

    expect(result.extension).toBe("mp4");
    expect(result.mimeType).toBe("video/mp4;codecs=avc1.42E01E");
    expect(result.blob).toBeInstanceOf(Blob);
    expect(result.blob.size).toBeGreaterThan(0);

    // Record canvas should use 720x1280 for story layout
    expect(mocks.createdCanvases[1]).toMatchObject({
      width: 720,
      height: 1280,
    });
    expect(mocks.createdCanvases[1].drawImageCount).toBeGreaterThanOrEqual(4);

    // Distance and duration count up from 0 to finish
    expect(mocks.renderedTexts).toContain("0.00 km");
    expect(mocks.renderedTexts).toContain("10.00 km");
    expect(mocks.renderedTexts).toContain("0:00");
    expect(mocks.renderedTexts).toContain("50:00");

    // Progress starts at 0 and finishes at 100
    expect(progressUpdates[0]).toBe(0);
    expect(progressUpdates[progressUpdates.length - 1]).toBe(100);

    // Stream tracks always cleaned up
    expect(mocks.stoppedTracks.length).toBeGreaterThanOrEqual(1);
    expect(mocks.getRecorderStoppedCount()).toBe(1);
  });

  test("rejects immediately when AbortSignal is already aborted", async () => {
    const controller = new AbortController();
    controller.abort();

    try {
      await exportOverlayVideoBlob({
        baseConfig: createSampleConfig(),
        totalDistanceMeters: 5000,
        totalDurationSeconds: 1500,
        units: "metric",
        signal: controller.signal,
      });
      throw new Error("Expected exportOverlayVideoBlob to reject");
    } catch (err) {
      expect((err as { name?: string }).name).toBe("AbortError");
    }
  });

  test("cancels mid-recording via AbortSignal and stops recorder + stream tracks", async () => {
    const mocks = installBrowserMocks({ clockStepMs: 500 });
    const controller = new AbortController();

    const promise = exportOverlayVideoBlob({
      baseConfig: createSampleConfig(),
      totalDistanceMeters: 5000,
      totalDurationSeconds: 1500,
      units: "metric",
      onProgress: (p) => {
        if (p >= 10) {
          controller.abort();
        }
      },
      signal: controller.signal,
    });

    try {
      await promise;
      throw new Error("Expected exportOverlayVideoBlob to abort");
    } catch (err) {
      expect((err as { name?: string }).name).toBe("AbortError");
    }

    expect(mocks.getRecorderStoppedCount()).toBe(1);
    expect(mocks.stoppedTracks.length).toBeGreaterThanOrEqual(1);
  });

  test("rejects cleanly if recorder produces an empty blob", async () => {
    installBrowserMocks({ emptyChunks: true, clockStepMs: 500 });

    await expect(
      exportOverlayVideoBlob({
        baseConfig: createSampleConfig(),
        totalDistanceMeters: 5000,
        totalDurationSeconds: 1500,
        units: "metric",
      })
    ).rejects.toThrow("Exported video was empty");
  });

  test("rejects immediately when tab becomes hidden mid-recording and cleans up listeners/tracks", async () => {
    const mocks = installBrowserMocks({ clockStepMs: 250 });

    const promise = exportOverlayVideoBlob({
      baseConfig: createSampleConfig(),
      totalDistanceMeters: 5000,
      totalDurationSeconds: 1500,
      units: "metric",
      onProgress: (p) => {
        if (p >= 10) {
          mocks.setHidden(true);
        }
      },
    });

    await expect(promise).rejects.toThrow(TAB_INTERRUPTED_ERROR);
    expect(mocks.getRecorderStoppedCount()).toBe(1);
    expect(mocks.stoppedTracks.length).toBeGreaterThanOrEqual(1);
    expect(mocks.getVisibilityListenerCount()).toBe(0);
  });

  test("rejects when a frozen tab causes a frame gap exceeding MAX_FRAME_GAP_MS", async () => {
    const mocks = installBrowserMocks({ clockStepMs: 1500 });

    await expect(
      exportOverlayVideoBlob({
        baseConfig: createSampleConfig(),
        totalDistanceMeters: 5000,
        totalDurationSeconds: 1500,
        units: "metric",
      })
    ).rejects.toThrow(TAB_INTERRUPTED_ERROR);
    expect(mocks.getRecorderStoppedCount()).toBe(1);
    expect(mocks.stoppedTracks.length).toBeGreaterThanOrEqual(1);
  });

  test("rejects if MediaRecorder stops prematurely before 5 seconds", async () => {
    installBrowserMocks({ clockStepMs: 250 });
    const OriginalMock = globalThis.MediaRecorder;
    let instance: { stop: () => void } | null = null;
    class PrematureStopRecorder extends OriginalMock {
      constructor(stream: MediaStream, opts?: MediaRecorderOptions) {
        super(stream, opts);
        instance = this as unknown as { stop: () => void };
      }
    }
    globalThis.MediaRecorder = PrematureStopRecorder as unknown as typeof MediaRecorder;

    const promise = exportOverlayVideoBlob({
      baseConfig: createSampleConfig(),
      totalDistanceMeters: 5000,
      totalDurationSeconds: 1500,
      units: "metric",
      onProgress: (p) => {
        if (p >= 10) {
          instance?.stop();
        }
      },
    });

    await expect(promise).rejects.toThrow("stopped unexpectedly");
  });

  test("does not discard a finished video if tab becomes hidden after recording stops", async () => {
    const mocks = installBrowserMocks({
      supportedMime: "video/webm;codecs=vp9",
      clockStepMs: 250,
    });
    const OriginalMock = globalThis.MediaRecorder;
    class DelayedStopRecorder extends OriginalMock {
      stop() {
        if (this.state === "inactive") return;
        this.state = "inactive";
        this.ondataavailable?.({
          data: new Blob(["mock-finished-webm"], { type: this.mimeType }),
        } as BlobEvent);
        setTimeout(() => {
          mocks.setHidden(true);
          this.onstop?.();
        }, 5);
      }
    }
    globalThis.MediaRecorder = DelayedStopRecorder as unknown as typeof MediaRecorder;

    const result = await exportOverlayVideoBlob({
      baseConfig: createSampleConfig(),
      totalDistanceMeters: 5000,
      totalDurationSeconds: 1500,
      units: "metric",
    });

    expect(result.blob.size).toBeGreaterThan(0);
    expect(mocks.getVisibilityListenerCount()).toBe(0);
  });
});

describe("injectWebmDuration", () => {
  function ebmlElement(idBytes: number[], payload: Uint8Array, unknownSize = false): Uint8Array {
    const sizeBytes = unknownSize
      ? new Uint8Array([0x01, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff])
      : new Uint8Array([0x80 | payload.length]);
    const out = new Uint8Array(idBytes.length + sizeBytes.length + payload.length);
    out.set(idBytes, 0);
    out.set(sizeBytes, idBytes.length);
    out.set(payload, idBytes.length + sizeBytes.length);
    return out;
  }

  function concat(...parts: Uint8Array[]): Uint8Array {
    const total = parts.reduce((sum, p) => sum + p.length, 0);
    const out = new Uint8Array(total);
    let pos = 0;
    for (const p of parts) {
      out.set(p, pos);
      pos += p.length;
    }
    return out;
  }

  function makeSimpleBlock(relTs: number): Uint8Array {
    const payload = new Uint8Array(5);
    payload[0] = 0x81; // track 1 VINT
    const view = new DataView(payload.buffer);
    view.setInt16(1, relTs, false);
    payload[3] = 0x80; // keyframe flag
    payload[4] = 0xaa; // frame byte
    return ebmlElement([0xa3], payload);
  }

  function makeCluster(clusterTsMs: number, relTimes: number[]): Uint8Array {
    const tsBytes =
      clusterTsMs <= 0xff
        ? new Uint8Array([clusterTsMs])
        : new Uint8Array([(clusterTsMs >> 8) & 0xff, clusterTsMs & 0xff]);
    const tsEl = ebmlElement([0xe7], tsBytes);
    const blocks = relTimes.map((r) => makeSimpleBlock(r));
    return ebmlElement([0x1f, 0x43, 0xb6, 0x75], concat(tsEl, ...blocks));
  }

  function readInjectedDuration(webm: Uint8Array): number | null {
    for (let i = 0; i < webm.length - 10; i++) {
      if (webm[i] === 0x44 && webm[i + 1] === 0x89 && webm[i + 2] === 0x88) {
        return new DataView(webm.buffer, webm.byteOffset + i + 3, 8).getFloat64(0, false);
      }
    }
    return null;
  }

  test("injects finite Duration derived from recorded Cluster timestamps into unknown-size MediaRecorder WebM", () => {
    const header = ebmlElement([0x1a, 0x45, 0xdf, 0xa3], new Uint8Array([0x42, 0x86, 0x81, 0x01]));
    const timecodeScale = ebmlElement([0x2a, 0xd7, 0xb1], new Uint8Array([0x0f, 0x42, 0x40])); // 1,000,000 ns
    const info = ebmlElement([0x15, 0x49, 0xa9, 0x66], timecodeScale);
    const tracks = ebmlElement([0x16, 0x54, 0xae, 0x6b], new Uint8Array([0xae, 0x81, 0x00]));
    const cluster1 = makeCluster(0, [0, 33]);
    const cluster2 = makeCluster(4900, [34, 67]);
    const segment = ebmlElement(
      [0x18, 0x53, 0x80, 0x67],
      concat(info, tracks, cluster1, cluster2),
      true
    );
    const rawWebm = concat(header, segment);

    expect(readInjectedDuration(rawWebm)).toBeNull();

    const patched = injectWebmDuration(rawWebm, 2500);
    // Cluster timestamps end at 4900 + 67 = 4967 with step 33 -> 5000 ms (not fallback 2500)
    expect(readInjectedDuration(patched)).toBeCloseTo(5000, 3);
    expect(patched.length).toBe(rawWebm.length + 11);

    // Idempotent: second call returns the buffer unchanged
    const repatched = injectWebmDuration(patched, 9999);
    expect(repatched).toBe(patched);
  });

  test("updates finite Segment size cleanly and skips shifting when SeekHead is present", () => {
    const header = ebmlElement([0x1a, 0x45, 0xdf, 0xa3], new Uint8Array([0x42, 0x86, 0x81, 0x01]));
    const timecodeScale = ebmlElement([0x2a, 0xd7, 0xb1], new Uint8Array([0x0f, 0x42, 0x40]));
    const info = ebmlElement([0x15, 0x49, 0xa9, 0x66], timecodeScale);
    const cluster = makeCluster(0, [0, 500]);
    const finiteSeg = ebmlElement([0x18, 0x53, 0x80, 0x67], concat(info, cluster), false);
    const finiteWebm = concat(header, finiteSeg);

    const patchedFinite = injectWebmDuration(finiteWebm, 5000);
    expect(readInjectedDuration(patchedFinite)).toBeCloseTo(500 + (1000 / 30) * 4, 2);

    const seekHead = ebmlElement([0x11, 0x4d, 0x9b, 0x74], new Uint8Array([0x4d, 0xbb, 0x81, 0x00]));
    const withSeekHead = concat(
      header,
      ebmlElement([0x18, 0x53, 0x80, 0x67], concat(seekHead, info, cluster), false)
    );
    expect(injectWebmDuration(withSeekHead, 5000)).toBe(withSeekHead);

    // Cues placed AFTER an unknown-size Cluster must still be detected so cue offsets aren't corrupted
    const unknownCluster = ebmlElement(
      [0x1f, 0x43, 0xb6, 0x75],
      concat(ebmlElement([0xe7], new Uint8Array([0])), makeSimpleBlock(0), makeSimpleBlock(100)),
      true
    );
    const cues = ebmlElement([0x1c, 0x53, 0xbb, 0x6b], new Uint8Array([0xbb, 0x81, 0x00]));
    const withTrailingCues = concat(
      header,
      ebmlElement([0x18, 0x53, 0x80, 0x67], concat(info, unknownCluster, cues), true)
    );
    expect(injectWebmDuration(withTrailingCues, 5000)).toBe(withTrailingCues);

    // BlockGroup with explicit BlockDuration (4467 ms + 533 ms = 5000 ms) must honor BlockDuration
    const blockPayload = new Uint8Array(5);
    blockPayload[0] = 0x81;
    new DataView(blockPayload.buffer).setInt16(1, 0, false);
    blockPayload[3] = 0x80;
    blockPayload[4] = 0xbb;
    const blockEl = ebmlElement([0xa1], blockPayload);
    const blockDurEl = ebmlElement([0x9b], new Uint8Array([0x02, 0x15])); // 533 ms
    const blockGroup = ebmlElement([0xa0], concat(blockEl, blockDurEl));
    const ts4467 = ebmlElement([0xe7], new Uint8Array([(4467 >> 8) & 0xff, 4467 & 0xff]));
    const bgCluster = ebmlElement([0x1f, 0x43, 0xb6, 0x75], concat(ts4467, blockGroup));
    const earlyCluster = makeCluster(0, [0, 33]);
    const bgWebm = concat(
      header,
      ebmlElement([0x18, 0x53, 0x80, 0x67], concat(info, earlyCluster, bgCluster), true)
    );
    const patchedBg = injectWebmDuration(bgWebm, 1000);
    expect(readInjectedDuration(patchedBg)).toBeCloseTo(5000, 3);
  });
});
