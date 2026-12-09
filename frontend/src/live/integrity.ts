// The picture integrity check (Phase 13 step 1): one camera stream's live
// picture, as Reolink Viewer plays it, against the recorder's recording of the
// same minutes, or against the same stream read over HTTP-FLV at the same time.
// The server records, cuts, decodes and takes the frames (live/integrity.py);
// the panel runs it and shows its report.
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
  /** A JPEG data URL: the live frame above the reference's (or alone). */
  image?: string;
  with_reference?: boolean;
  error?: string;
}

/** What the live picture is compared with. */
export type IntegrityAgainst = "recording" | "flv";

interface CaptureCounts {
  bytes: number;
  frames: number;
  seconds: number;
  fps: number | null;
  error: string | null;
}

export interface IntegrityReport {
  camera: string;
  via: string;
  stream: string;
  protocol: string;
  against: IntegrityAgainst;
  minutes: number;
  window_s: number;
  started: string;
  live: CaptureCounts & {
    decoded: Decoded;
    /** When each window with errors began (UTC ISO). */
    error_at: string[];
  };
  reference: {
    stream: string;
    bytes: number;
    why_none: string | null;
    decoded: Decoded | null;
    error_at: string[];
    /** Read over HTTP-FLV: how that went. */
    capture: CaptureCounts | null;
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

/** Whether a stream can be compared with itself over HTTP-FLV (ext is read so already). */
export function canCompareFlv(stream: string): boolean {
  return stream !== "ext";
}

/** The error times listed in the text, at most. */
const ERROR_TIMES = 8;

function counts(decoded: Decoded, windowS: number): string {
  if (decoded.failed) return `not decoded (${decoded.failed})`;
  return `${String(decoded.errors)} decoder error${decoded.errors === 1 ? "" : "s"} in ${String(decoded.windows_with_errors)} of ${String(decoded.windows)} ${String(windowS)}-second windows (${String(decoded.frames)} frames, ${decoded.seconds.toFixed(0)} s)`;
}

function capture(counts: CaptureCounts): string {
  return `${(counts.bytes / 1_000_000).toFixed(1)} MB, ${counts.fps === null ? "?" : counts.fps.toFixed(1)} fps${counts.error ? `; ended early: ${counts.error}` : ""}`;
}

/** "; errors at 21:03:10, 21:05:40 UTC" (the windows' starts), or nothing. */
function errorTimes(at: string[]): string {
  if (!at.length) return "";
  const times = at.slice(0, ERROR_TIMES).map((iso) => iso.slice(11, 19));
  return `; errors at ${times.join(", ")}${at.length > ERROR_TIMES ? ", …" : ""} UTC`;
}

/** The report as text, for support and the saved reports (no pictures). */
export function integrityText(report: IntegrityReport): string {
  const flv = report.against === "flv";
  const live = report.live;
  const lines = [
    `Picture integrity · ${report.camera} · ${report.stream} (${report.protocol.toUpperCase()})${flv ? " against HTTP-FLV" : ""} via ${report.via} · ${String(report.minutes)} min · ${report.started}`,
    `Verdict: ${report.verdict}`,
    `${flv ? "RTSP" : "Live"}: ${counts(live.decoded, report.window_s)}; ${capture(live)}${errorTimes(live.error_at)}`,
    ...live.decoded.lines.map((line) => `  ${line}`),
  ];
  const ref = report.reference;
  const name = `${flv ? "HTTP-FLV" : "Recording"} (${ref.stream})`;
  if (ref.decoded) {
    const size = ref.capture ? capture(ref.capture) : `${(ref.bytes / 1_000_000).toFixed(1)} MB`;
    lines.push(`${name}: ${counts(ref.decoded, report.window_s)}; ${size}${errorTimes(ref.error_at)}`);
    lines.push(...ref.decoded.lines.map((line) => `  ${line}`));
  } else {
    lines.push(`${name}: none (${ref.why_none ?? "?"})`);
  }
  const shown = report.strips.filter((s) => s.image).length;
  const failed = report.strips.filter((s) => s.error);
  const stacked = report.strips.some((s) => s.with_reference);
  lines.push(
    `Frames: ${String(shown)} compared${stacked ? (flv ? " (RTSP above HTTP-FLV)" : " (live above the recording)") : flv ? " (RTSP only)" : " (live only)"}${failed.length ? `; ${String(failed.length)} not taken (${failed[0]?.error ?? ""})` : ""}`,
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

  run(
    connectionId: string,
    stream: string,
    minutes: number,
    against: IntegrityAgainst = "recording",
  ): Promise<IntegrityReport> {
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
          { type: "reolink_viewer/live/integrity", connection_id: connectionId, stream, minutes, against },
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
