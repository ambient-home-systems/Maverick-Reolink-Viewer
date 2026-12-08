import { afterEach, describe, expect, it, vi } from "vitest";

import { INTEGRITY_FLV_REPORT, INTEGRITY_REPORT as REPORT } from "../test-fixtures";
import type { HomeAssistant, LiveCamera } from "../types";
import { integrityChoices, type RvIntegrityCheck } from "./integrity-check";
import "./integrity-check";

const encoding = { codec: "h264", frame_rate: 15, bit_rate: 512 };

const CAMERAS: LiveCamera[] = [
  {
    id: "duo",
    name: "Duo 3",
    model: "Duo 3 PoE",
    records: true,
    connections: [
      {
        connection_id: "nvr1",
        via: "nvr",
        entry_title: "RLN36",
        is_battery: false,
        streams: {
          sub: { encoding, entity_id: null },
          main: { encoding, entity_id: null },
          ext: { encoding, entity_id: null },
        },
      },
      {
        connection_id: "duo-direct",
        via: "direct",
        entry_title: "Duo 3",
        is_battery: false,
        streams: { sub: { encoding, entity_id: null } },
      },
    ],
  },
  {
    id: "garage",
    name: "Garage",
    model: null,
    records: true,
    connections: [
      {
        connection_id: "g",
        via: "nvr",
        entry_title: "RLN36",
        is_battery: false,
        streams: { sub: { encoding, entity_id: null } },
      },
    ],
  },
];

const settle = async (el: RvIntegrityCheck) => {
  for (let i = 0; i < 3; i += 1) await new Promise((resolve) => setTimeout(resolve, 0));
  await el.updateComplete;
};

function mount(events: unknown[]) {
  const subscribeMessage = vi.fn<
    (callback: (event: unknown) => void, message: Record<string, unknown>) => Promise<() => Promise<void>>
  >((callback) => {
    setTimeout(() => {
      for (const event of events) callback(event);
    }, 0);
    return Promise.resolve(() => Promise.resolve());
  });
  const callWS = vi.fn(() => Promise.resolve(null));
  const el = document.createElement("rv-integrity-check");
  el.hass = { callWS, connection: { subscribeMessage }, config: { time_zone: "UTC" } } as unknown as HomeAssistant;
  el.cameras = CAMERAS;
  document.body.appendChild(el);
  return { el, subscribeMessage, callWS };
}

afterEach(() => {
  document.body.innerHTML = "";
});

describe("rv-integrity-check", () => {
  it("offers each camera connection with its streams", () => {
    expect(integrityChoices(CAMERAS)).toEqual([
      { connectionId: "nvr1", label: "Duo 3 (through the NVR)", streams: ["sub", "ext", "main"], flv: true },
      { connectionId: "duo-direct", label: "Duo 3 (direct)", streams: ["sub"], flv: false },
      { connectionId: "g", label: "Garage", streams: ["sub"], flv: false },
    ]);
  });

  it("runs the chosen stream's check, shows the frames and saves the report", async () => {
    const { el, subscribeMessage, callWS } = mount([
      { type: "progress", message: "cutting the recording's same minutes (sub)" },
      { type: "result", report: REPORT },
    ]);
    await el.updateComplete;
    const select = (label: string) =>
      el.shadowRoot?.querySelector<HTMLSelectElement>(`select[aria-labelledby="${label}"]`);
    expect(select("integrity-stream")?.options.length).toBe(3);
    expect(select("integrity-stream")?.options[1]?.textContent).toContain("Medium (ext, HTTP-FLV)");
    // HTTP-FLV first; the recording asked for here.
    const against = select("integrity-against");
    expect([...(against?.options ?? [])].map((o) => o.value)).toEqual(["flv", "recording"]);
    if (against) {
      against.value = "recording";
      against.dispatchEvent(new Event("change"));
    }
    const saved = vi.fn();
    el.addEventListener("rv-integrity-saved", saved);
    const report = await el.run();
    await settle(el);
    expect(report).toBe(REPORT);
    expect(subscribeMessage.mock.calls[0]?.[1]).toEqual({
      type: "reolink_viewer/live/integrity",
      connection_id: "nvr1",
      stream: "sub",
      minutes: 3,
      against: "recording",
    });
    expect(el.shadowRoot?.querySelector(".verdict")?.textContent).toContain("live corruption suspected");
    const images = el.shadowRoot?.querySelectorAll("figure img");
    expect(images?.length).toBe(1);
    expect(images?.[0]?.getAttribute("alt")).toContain("live above, recording below");
    expect(el.shadowRoot?.querySelector("figure p")?.textContent).toContain("a frame took too long");
    expect(callWS).toHaveBeenCalledWith(expect.objectContaining({ type: "reolink_viewer/playback/check_report" }));
    expect(saved).toHaveBeenCalled();
  });

  it("compares with HTTP-FLV where the connection serves it", async () => {
    const { el, subscribeMessage } = mount([{ type: "result", report: INTEGRITY_FLV_REPORT }]);
    await el.updateComplete;
    await el.run();
    await settle(el);
    expect(subscribeMessage.mock.calls[0]?.[1]).toMatchObject({ connection_id: "nvr1", stream: "sub", against: "flv" });
    expect(el.shadowRoot?.querySelector("figure img")?.getAttribute("alt")).toContain("RTSP above, HTTP-FLV below");
    expect(el.shadowRoot?.querySelector("figcaption")?.textContent).toContain("RTSP (top), HTTP-FLV (bottom)");
    // ext is read over HTTP-FLV already; a connection without it has only the recording.
    const select = (label: string) =>
      el.shadowRoot?.querySelector<HTMLSelectElement>(`select[aria-labelledby="${label}"]`);
    const stream = select("integrity-stream");
    if (stream) {
      stream.value = "ext";
      stream.dispatchEvent(new Event("change"));
    }
    await el.updateComplete;
    expect([...(select("integrity-against")?.options ?? [])].map((o) => o.value)).toEqual(["recording"]);
    const camera = select("integrity-camera");
    if (camera) {
      camera.value = "duo-direct";
      camera.dispatchEvent(new Event("change"));
    }
    await el.updateComplete;
    expect([...(select("integrity-against")?.options ?? [])].map((o) => o.value)).toEqual(["recording"]);
    await el.run();
    expect(subscribeMessage.mock.calls[1]?.[1]).toMatchObject({ connection_id: "duo-direct", against: "recording" });
  });

  it("says why the check failed", async () => {
    const { el } = mount([{ type: "error", message: "the live picture sent no frame (no frame within 20 s)" }]);
    await el.updateComplete;
    expect(await el.run()).toBeUndefined();
    await settle(el);
    expect(el.shadowRoot?.querySelector('[role="alert"]')?.textContent).toContain("sent no frame");
  });
});
