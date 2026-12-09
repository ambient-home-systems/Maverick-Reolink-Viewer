import { describe, expect, it, vi } from "vitest";

import { INTEGRITY_FLV_REPORT, INTEGRITY_REPORT } from "../test-fixtures";
import type { HomeAssistant } from "../types";
import {
  INTEGRITY_SETUP,
  IntegrityRun,
  canCompareFlv,
  integrityText,
  saveIntegrityReport,
  streamProtocol,
} from "./integrity";

const REPORT = INTEGRITY_REPORT;

/** A hass whose integrity subscription sends the events given. */
function integrityHass(events: unknown[], refuse?: string) {
  const unsubscribe = vi.fn(() => Promise.resolve());
  const subscribeMessage = vi.fn<
    (callback: (event: unknown) => void, message: Record<string, unknown>) => Promise<() => Promise<void>>
  >((callback) => {
    if (refuse) {
      // eslint-disable-next-line @typescript-eslint/prefer-promise-reject-errors -- as Home Assistant does
      return Promise.reject({ code: "unauthorized", message: refuse });
    }
    setTimeout(() => {
      for (const event of events) callback(event);
    }, 0);
    return Promise.resolve(unsubscribe);
  });
  const callWS = vi.fn(() => Promise.resolve(null));
  const hass = { callWS, connection: { subscribeMessage } } as unknown as HomeAssistant;
  return { hass, subscribeMessage, unsubscribe, callWS };
}

describe("the picture integrity check", () => {
  it("says how each stream is read", () => {
    expect(streamProtocol("sub")).toBe("RTSP");
    expect(streamProtocol("main")).toBe("RTSP");
    expect(streamProtocol("ext")).toBe("HTTP-FLV");
    expect(canCompareFlv("sub")).toBe(true);
    expect(canCompareFlv("ext")).toBe(false);
  });

  it("writes the report as text, without the pictures", () => {
    expect(integrityText(REPORT)).toBe(
      [
        "Picture integrity · Duo 3 · sub (RTSP) via nvr · 3 min · 2026-12-07T17:40:00+00:00",
        "Verdict: decoder errors live, none in the recording: live corruption suspected",
        "Live: 3 decoder errors in 2 of 18 10-second windows (1800 frames, 180 s); 12.3 MB, 10.0 fps; errors at 17:40:10, 17:41:30 UTC",
        "  [hevc] Could not find ref with POC 12",
        "Recording (sub): 0 decoder errors in 0 of 18 10-second windows (1800 frames, 180 s); 11.9 MB",
        "Frames: 1 compared (live above the recording); 1 not taken (a frame took too long)",
      ].join("\n"),
    );
    const alone = integrityText({
      ...REPORT,
      live: { ...REPORT.live, error: "the stream ended" },
      reference: {
        stream: "main",
        bytes: 0,
        why_none: "the camera records nowhere",
        decoded: null,
        error_at: [],
        capture: null,
      },
      strips: [{ at: REPORT.started, image: "x", with_reference: false }],
    });
    expect(alone).toContain("; ended early: the stream ended");
    expect(alone).toContain("Recording (main): none (the camera records nowhere)");
    expect(alone).toContain("Frames: 1 compared (live only)");
  });

  it("writes a check against HTTP-FLV as RTSP and HTTP-FLV", () => {
    expect(integrityText(INTEGRITY_FLV_REPORT)).toBe(
      [
        "Picture integrity · Duo 3 · sub (RTSP) against HTTP-FLV via nvr · 3 min · 2026-12-07T17:40:00+00:00",
        "Verdict: decoder errors over RTSP, none over HTTP-FLV: reading this stream over RTSP breaks it; HTTP-FLV would not",
        "RTSP: 3 decoder errors in 2 of 18 10-second windows (1800 frames, 180 s); 12.3 MB, 10.0 fps; errors at 17:40:10, 17:41:30 UTC",
        "  [hevc] Could not find ref with POC 12",
        "HTTP-FLV (sub): 0 decoder errors in 0 of 18 10-second windows (1800 frames, 180 s); 12.2 MB, 10.0 fps",
        "Frames: 1 compared (RTSP above HTTP-FLV); 1 not taken (a frame took too long)",
      ].join("\n"),
    );
    const many = Array.from({ length: 10 }, (_, i) => `2026-12-07T17:4${String(i)}:00+00:00`);
    const unread = integrityText({
      ...INTEGRITY_FLV_REPORT,
      live: { ...INTEGRITY_FLV_REPORT.live, error_at: many },
      reference: {
        ...INTEGRITY_FLV_REPORT.reference,
        why_none: "no frame came (every stream slot of this host is in use)",
        decoded: null,
        capture: { bytes: 0, frames: 0, seconds: 0, fps: null, error: "every stream slot of this host is in use" },
      },
      strips: [{ at: REPORT.started, image: "x", with_reference: false }],
    });
    expect(unread).toContain("; errors at 17:40:00, 17:41:00, 17:42:00, 17:43:00, 17:44:00, 17:45:00, 17:46:00, 17:47:00, … UTC");
    expect(unread).toContain("HTTP-FLV (sub): none (no frame came (every stream slot of this host is in use))");
    expect(unread).toContain("Frames: 1 compared (RTSP only)");
  });

  it("runs on the server and resolves with its report", async () => {
    const fake = integrityHass([
      { type: "progress", message: "recording 3 min of the live picture (RTSP)" },
      { type: "result", report: REPORT },
    ]);
    const progress: string[] = [];
    const report = await new IntegrityRun(fake.hass, (m) => progress.push(m)).run("nvr1", "sub", 3);
    expect(report).toBe(REPORT);
    expect(progress).toEqual(["recording 3 min of the live picture (RTSP)"]);
    expect(fake.subscribeMessage.mock.calls[0]?.[1]).toEqual({
      type: "reolink_viewer/live/integrity",
      connection_id: "nvr1",
      stream: "sub",
      minutes: 3,
      against: "recording",
    });
    expect(fake.unsubscribe).toHaveBeenCalled();
    const flv = integrityHass([{ type: "result", report: INTEGRITY_FLV_REPORT }]);
    await new IntegrityRun(flv.hass, () => undefined).run("nvr1", "main", 10, "flv");
    expect(flv.subscribeMessage.mock.calls[0]?.[1]).toMatchObject({ stream: "main", minutes: 10, against: "flv" });
  });

  it("says why it failed", async () => {
    const failed = integrityHass([{ type: "error", message: "the live picture sent no frame" }]);
    await expect(new IntegrityRun(failed.hass, () => undefined).run("nvr1", "sub", 3)).rejects.toThrow(
      "the live picture sent no frame",
    );
    const refused = integrityHass([], "Unauthorized");
    await expect(new IntegrityRun(refused.hass, () => undefined).run("nvr1", "sub", 3)).rejects.toThrow("Unauthorized");
  });

  it("is saved with the live check's reports", async () => {
    const fake = integrityHass([]);
    await saveIntegrityReport(fake.hass, REPORT);
    expect(fake.callWS).toHaveBeenCalledWith({
      type: "reolink_viewer/playback/check_report",
      report_id: "integrity-20261207174000",
      setup: INTEGRITY_SETUP,
      text: integrityText(REPORT),
      done: true,
    });
    expect(INTEGRITY_SETUP).toBe("Live check · Picture integrity");
  });
});
