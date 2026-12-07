import { describe, expect, it, vi } from "vitest";

import { INTEGRITY_REPORT } from "../test-fixtures";
import type { HomeAssistant } from "../types";
import { INTEGRITY_SETUP, IntegrityRun, integrityText, saveIntegrityReport, streamProtocol } from "./integrity";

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
  });

  it("writes the report as text, without the pictures", () => {
    expect(integrityText(REPORT)).toBe(
      [
        "Picture integrity · Duo 3 · sub (RTSP) via nvr · 3 min · 2026-12-07T17:40:00+00:00",
        "Verdict: decoder errors live, none in the recording: live corruption suspected",
        "Live: 3 decoder errors in 2 of 18 10-second windows (1800 frames, 180 s); 12.3 MB, 10.0 fps",
        "  [hevc] Could not find ref with POC 12",
        "Recording (sub): 0 decoder errors in 0 of 18 10-second windows (1800 frames, 180 s); 11.9 MB",
        "Frames: 1 compared (live above the recording); 1 not taken (a frame took too long)",
      ].join("\n"),
    );
    const alone = integrityText({
      ...REPORT,
      live: { ...REPORT.live, error: "the stream ended" },
      reference: { stream: "main", bytes: 0, why_none: "the camera records nowhere", decoded: null },
      strips: [{ at: REPORT.started, image: "x", with_recording: false }],
    });
    expect(alone).toContain("; ended early: the stream ended");
    expect(alone).toContain("Recording (main): none (the camera records nowhere)");
    expect(alone).toContain("Frames: 1 compared (live only)");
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
    });
    expect(fake.unsubscribe).toHaveBeenCalled();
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
