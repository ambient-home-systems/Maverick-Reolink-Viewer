import { beforeEach, describe, expect, it, vi } from "vitest";

import type { HomeAssistant, LiveCamera } from "../types";
import { forgetTalk, openCameraDialog, talkEntity, talksThrough } from "./talk";

const encoding = { codec: "h264", frame_rate: 15, bit_rate: 512 };

/** A hass whose cameras offer talk as given (an error for those listed as failing). */
function talkHass(talks: Record<string, boolean | "fail" | "old">) {
  const callWS = vi.fn((message: Record<string, unknown>) => {
    const answer = talks[String(message.entity_id)];
    if (answer === "fail") return Promise.reject(new Error("Camera not found"));
    // Before 2026.11, Home Assistant's answer has no two_way_audio.
    if (answer === "old") return Promise.resolve({ frontend_stream_types: ["hls"] });
    return Promise.resolve({
      frontend_stream_types: ["hls", "web_rtc"],
      two_way_audio: answer,
    });
  });
  return { hass: { callWS } as unknown as HomeAssistant, callWS };
}

const DOORBELL: LiveCamera = {
  id: "cam2",
  name: "Doorbell",
  model: "Video Doorbell",
  records: true,
  connections: [
    {
      connection_id: "nvr2",
      via: "nvr",
      entry_title: "RLN36",
      is_battery: false,
      streams: { sub: { encoding, entity_id: "camera.nvr_doorbell_fluent" } },
    },
    {
      connection_id: "bell",
      via: "direct",
      entry_title: "Doorbell",
      is_battery: false,
      streams: {
        main: { encoding, entity_id: "camera.doorbell_clear" },
        sub: { encoding, entity_id: "camera.doorbell_fluent" },
      },
    },
  ],
};

beforeEach(() => {
  forgetTalk();
});

describe("talk through Home Assistant", () => {
  it("asks Home Assistant whether it offers talk on a camera, once", async () => {
    const { hass, callWS } = talkHass({ "camera.doorbell_fluent": true });
    expect(await talksThrough(hass, "camera.doorbell_fluent")).toBe(true);
    expect(await talksThrough(hass, "camera.doorbell_fluent")).toBe(true);
    expect(callWS).toHaveBeenCalledOnce();
    expect(callWS).toHaveBeenCalledWith({
      type: "camera/capabilities",
      entity_id: "camera.doorbell_fluent",
    });
  });

  it("offers no talk where Home Assistant does not, is older, or cannot say", async () => {
    const { hass } = talkHass({
      "camera.a": false,
      "camera.b": "old",
      "camera.c": "fail",
    });
    expect(await talksThrough(hass, "camera.a")).toBe(false);
    expect(await talksThrough(hass, "camera.b")).toBe(false);
    expect(await talksThrough(hass, "camera.c")).toBe(false);
  });

  it("finds the camera's entity to talk through: its own connection's first, the sub stream's first", async () => {
    const { hass, callWS } = talkHass({
      "camera.doorbell_fluent": true,
      "camera.doorbell_clear": true,
      "camera.nvr_doorbell_fluent": true,
    });
    expect(await talkEntity(hass, DOORBELL)).toBe("camera.doorbell_fluent");
    expect(callWS).toHaveBeenCalledOnce();
    // Its own connection's entities do not: the NVR's.
    forgetTalk();
    const nvrOnly = talkHass({ "camera.nvr_doorbell_fluent": true });
    expect(await talkEntity(nvrOnly.hass, DOORBELL)).toBe("camera.nvr_doorbell_fluent");
    // None does: no talk.
    forgetTalk();
    expect(await talkEntity(talkHass({}).hass, DOORBELL)).toBeUndefined();
  });

  it("opens Home Assistant's dialog of the camera", () => {
    const opened = vi.fn();
    document.addEventListener(
      "hass-more-info",
      (e) => {
        opened((e as CustomEvent<unknown>).detail);
      },
      { once: true },
    );
    const from = document.createElement("div");
    document.body.appendChild(from);
    openCameraDialog(from, "camera.doorbell_fluent");
    expect(opened).toHaveBeenCalledWith({ entityId: "camera.doorbell_fluent" });
    from.remove();
  });
});
