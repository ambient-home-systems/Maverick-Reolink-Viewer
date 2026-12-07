// The picture integrity check (Phase 13 step 1): one camera stream's live
// picture, as Reolink Viewer plays it, against the recorder's recording of the
// same minutes. The server records, cuts, decodes and takes the frames
// (live/integrity.py); the panel runs it and shows its report.
import type { HomeAssistant, Unsubscribe } from "../types";
import { LIVE_REPORT_PREFIX } from "./check-util";

export interface Decoded {
  seconds: number;
  frames: number;
  errors: number;
  windows: number;
  windows_with_errors: number;
  lines: string[];
  failed: string | null;
}

export interface IntegrityStrip {
  /** The moment (UTC ISO). */
  at: string;
  /** A JPEG data URL: the live frame above the recording's (or alone). */
  image?: string;
  with_recording?: boolean;
  error?: string;
}

export interface IntegrityReport {
  camera: string;
  via: string;
  stream: string;
  protocol: string;
  minutes: number;
  window_s: number;
  started: string;
  live: {
    bytes: number;
    frames: number;
    seconds: number;
    fps: number | null;
    error: string | null;
    decoded: Decoded;
  };
  reference: {
    stream: string;
    bytes: number;
    why_none: string | null;
    decoded: Decoded | null;
  };
  strips: IntegrityStrip[];
  verdict: string;
}

type IntegrityEvent =
  | { type: "progress"; message: string }
  | { type: "result"; report: IntegrityReport }
  | { type: "error"; message: string };

/** The minutes a run may record. */
export const INTEGRITY_MINUTES = [1, 3, 5, 10] as const;
/** Where the report is saved (with the live check's). */
export const INTEGRITY_SETUP = `${LIVE_REPORT_PREFIX}Picture integrity`;

/** How a stream is read for live view (Reolink serves no ext over RTSP). */
export function streamProtocol(stream: string): string {
  return stream === "ext" ? "HTTP-FLV" : "RTSP";
}

function counts(decoded: Decoded, windowS: number): string {
  if (decoded.failed) return `not decoded (${decoded.failed})`;
  return `${String(decoded.errors)} decoder error${decoded.errors === 1 ? "" : "s"} in ${String(decoded.windows_with_errors)} of ${String(decoded.windows)} ${String(windowS)}-second windows (${String(decoded.frames)} frames, ${decoded.seconds.toFixed(0)} s)`;
}

/** The report as text, for support and the saved reports (no pictures). */
export function integrityText(report: IntegrityReport): string {
  const lines = [
    `Picture integrity · ${report.camera} · ${report.stream} (${report.protocol.toUpperCase()}) via ${report.via} · ${String(report.minutes)} min · ${report.started}`,
    `Verdict: ${report.verdict}`,
    `Live: ${counts(report.live.decoded, report.window_s)}; ${(report.live.bytes / 1_000_000).toFixed(1)} MB, ${report.live.fps === null ? "?" : report.live.fps.toFixed(1)} fps${report.live.error ? `; ended early: ${report.live.error}` : ""}`,
    ...report.live.decoded.lines.map((line) => `  ${line}`),
  ];
  const ref = report.reference;
  if (ref.decoded) {
    lines.push(
      `Recording (${ref.stream}): ${counts(ref.decoded, report.window_s)}; ${(ref.bytes / 1_000_000).toFixed(1)} MB`,
    );
    lines.push(...ref.decoded.lines.map((line) => `  ${line}`));
  } else {
    lines.push(`Recording (${ref.stream}): none (${ref.why_none ?? "?"})`);
  }
  const shown = report.strips.filter((s) => s.image).length;
  const failed = report.strips.filter((s) => s.error);
  lines.push(
    `Frames: ${String(shown)} compared${report.strips.some((s) => s.with_recording) ? " (live above the recording)" : " (live only)"}${failed.length ? `; ${String(failed.length)} not taken (${failed[0]?.error ?? ""})` : ""}`,
  );
  return lines.join("\n");
}

/**
 * Run the check of one camera connection's stream. ``progress`` gets the
 * server's steps; resolves with the report. ``stop`` (set once it runs) ends it.
 */
export class IntegrityRun {
  private _unsub: Unsubscribe | undefined;
  private _stopped = false;

  constructor(
    private readonly hass: HomeAssistant,
    private readonly progress: (message: string) => void,
  ) {}

  run(connectionId: string, stream: string, minutes: number): Promise<IntegrityReport> {
    return new Promise<IntegrityReport>((resolve, reject) => {
      const finish = () => {
        const unsub = this._unsub;
        this._unsub = undefined;
        if (unsub) void unsub().catch(() => undefined);
      };
      this.hass.connection
        .subscribeMessage<IntegrityEvent>(
          (event) => {
            if (event.type === "progress") {
              this.progress(event.message);
            } else if (event.type === "result") {
              finish();
              resolve(event.report);
            } else {
              finish();
              reject(new Error(event.message));
            }
          },
          { type: "reolink_viewer/live/integrity", connection_id: connectionId, stream, minutes },
        )
        .then(
          (unsub) => {
            this._unsub = unsub;
            if (this._stopped) finish();
          },
          (err: unknown) => {
            reject(err instanceof Error ? err : new Error(String((err as { message?: string }).message ?? err)));
          },
        );
    });
  }

  /** Stop the check (the server ends it and deletes its files). */
  stop(): void {
    this._stopped = true;
    const unsub = this._unsub;
    this._unsub = undefined;
    if (unsub) void unsub().catch(() => undefined);
  }
}

/** Save a report with the live check's (read later on any device). */
export function saveIntegrityReport(hass: HomeAssistant, report: IntegrityReport): Promise<unknown> {
  return hass.callWS({
    type: "reolink_viewer/playback/check_report",
    report_id: `integrity-${report.started.replace(/[^0-9]/g, "").slice(0, 14)}`,
    setup: INTEGRITY_SETUP,
    text: integrityText(report),
    done: true,
  });
}
