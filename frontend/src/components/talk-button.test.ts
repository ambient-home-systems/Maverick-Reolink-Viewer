import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { forgetTalk } from "../live/talk";
import type { HomeAssistant, LiveCamera } from "../types";
import type { RvTalk } from "./talk-button";
import "./talk-button";

const encoding = { codec: "h264", frame_rate: 15, bit_rate: 512 };

function camera(id: string, entityId: string): LiveCamera {
  return {
    id,
    name: id,
    model: null,
    records: true,
    connections: [
      {
        connection_id: `${id}-direct`,
        via: "direct",
        entry_title: id,
        is_battery: false,
        streams: { sub: { encoding, entity_id: entityId } },
      },
    ],
  };
}

const settle = async (el: RvTalk) => {
  for (let i = 0; i < 3; i += 1) await new Promise((resolve) => setTimeout(resolve, 0));
  await el.updateComplete;
};

async function mount(talks: string[], cam: LiveCamera) {
  const callWS = vi.fn((message: Record<string, unknown>) =>
    Promise.resolve({
      frontend_stream_types: ["web_rtc"],
      two_way_audio: talks.includes(String(message.entity_id)),
    }),
  );
  const el = document.createElement("rv-talk");
  el.hass = { callWS } as unknown as HomeAssistant;
  el.camera = cam;
  el.cameraName = "Front Door";
  document.body.appendChild(el);
  await settle(el);
  return {
    el,
    callWS,
    button: () => el.shadowRoot?.querySelector<HTMLButtonElement>("button.talk"),
  };
}

beforeEach(() => {
  forgetTalk();
});

afterEach(() => {
  document.body.innerHTML = "";
});

describe("rv-talk", () => {
  it("opens Home Assistant's dialog of a camera it talks through", async () => {
    const { button } = await mount(["camera.door_fluent"], camera("door", "camera.door_fluent"));
    expect(button()?.getAttribute("aria-label")).toBe("Talk through Front Door");
    expect(button()?.textContent).toContain("Talk");
    const opened = vi.fn();
    document.addEventListener(
      "hass-more-info",
      (e) => {
        opened((e as CustomEvent<unknown>).detail);
      },
      { once: true },
    );
    button()?.click();
    expect(opened).toHaveBeenCalledWith({ entityId: "camera.door_fluent" });
  });

  it("shows nothing for a camera Home Assistant does not talk through", async () => {
    const { button } = await mount([], camera("garage", "camera.garage_fluent"));
    expect(button()).toBeNull();
  });

  it("asks again for another camera", async () => {
    const { el, callWS, button } = await mount([], camera("garage", "camera.garage_fluent"));
    el.camera = camera("door", "camera.door_fluent");
    // The answer for the door: it talks.
    callWS.mockImplementation(() =>
      Promise.resolve({
        frontend_stream_types: ["web_rtc"],
        two_way_audio: true,
      }),
    );
    await settle(el);
    expect(button()).not.toBeNull();
    expect(callWS).toHaveBeenCalledTimes(2);
  });
});
