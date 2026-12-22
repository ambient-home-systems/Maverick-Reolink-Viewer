import { readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { PlayerOptions, PlayerState } from "../live/player";
import type { HomeAssistant, LiveCamera, LiveImagesEvent } from "../types";

// Players that record what the card's tile asks of them.
const players = vi.hoisted(
  () =>
    [] as {
      ref: { connectionId: string; stream: string };
      options: PlayerOptions;
      running: boolean;
      starts: number;
      setState(state: PlayerState): void;
    }[],
);

vi.mock("../live/player", async () => {
  const actual = await vi.importActual<typeof import("../live/player")>("../live/player");
  class FakePlayer {
    running = false;
    starts = 0;
    events: { at: number; text: string }[] = [];
    constructor(
      _hass: unknown,
      _video: HTMLVideoElement,
      readonly ref: { connectionId: string; stream: string },
      readonly options: PlayerOptions,
      private readonly _onState: (state: PlayerState) => void,
    ) {
      players.push(this);
    }
    start(): void {
      this.running = true;
      this.starts += 1;
      this.setState({ kind: "starting", transport: this.options.warm ? "MSE" : "WebRTC" });
    }
    stop(): void {
      this.running = false;
      this.setState({ kind: "idle" });
    }
    retryNow(): void {
      return undefined;
    }
    setState(state: PlayerState): void {
      this._onState(state);
    }
  }
  return { ...actual, LivePlayer: FakePlayer };
});

const { ReolinkViewerCameraCard } = await import("./index");
const { CARD_DOCS, cardConfig, cardSize, rememberRatio, storedConfig, GRID_OPTIONS } = await import("./config");
const { PANEL_PATH, pictureRatio } = await import("./camera-card");
await import("./editor");
const { tablet } = await import("./tablet");
const { forgetTalk } = await import("../live/talk");
const { fakePip } = await import("../test-fixtures");

type Card = InstanceType<typeof ReolinkViewerCameraCard>;
type Tile = HTMLElementTagNameMap["rv-live-tile"];

const sd = { codec: "h264", frame_rate: 15, bit_rate: 512, width: 640, height: 360 };
const hd = { codec: "h264", frame_rate: 15, bit_rate: 4096, width: 2560, height: 1440 };
const CAMERAS: LiveCamera[] = [
  {
    id: "cam1",
    name: "Front Yard",
    model: "CX810",
    records: true,
    connections: [
      {
        connection_id: "nvr1",
        via: "nvr",
        entry_title: "RLN36",
        is_battery: false,
        streams: { sub: { encoding: sd, entity_id: null, warm: false }, main: { encoding: hd, entity_id: null } },
      },
    ],
    keep_warm_entity: "switch.front_yard_keep_live_view_warm",
    controls: { siren: "siren.front_yard_siren" },
  },
  {
    id: "cam2",
    name: "Doorbell",
    model: "Video Doorbell",
    records: true,
    connections: [
      {
        connection_id: "bell",
        via: "direct",
        entry_title: "Doorbell",
        is_battery: true,
        streams: { sub: { encoding: { ...sd, width: 480, height: 640 }, entity_id: null } },
      },
    ],
    visitor_entity: "binary_sensor.doorbell_visitor",
  },
];

/** A camera with every control, its Talk offered by Home Assistant (as the Laundry Room's E1 Zoom). */
const LAUNDRY: LiveCamera = {
  id: "cam3",
  name: "Laundry Room",
  model: "E1 Zoom",
  records: true,
  connections: [
    {
      connection_id: "laundry",
      via: "direct",
      entry_title: "Laundry Room",
      is_battery: false,
      streams: { sub: { encoding: sd, entity_id: "camera.laundry_room_fluent", warm: false } },
    },
  ],
  controls: {
    floodlight: "light.laundry_room_floodlight",
    siren: "siren.laundry_room_siren",
    preset: "select.laundry_room_ptz_preset",
    zoom: "number.laundry_room_zoom",
    focus: "number.laundry_room_focus",
    ptz: {
      left: "button.laundry_room_ptz_left",
      right: "button.laundry_room_ptz_right",
      up: "button.laundry_room_ptz_up",
      down: "button.laundry_room_ptz_down",
      stop: "button.laundry_room_ptz_stop",
    },
  },
};
const LAUNDRY_STATES = {
  "light.laundry_room_floodlight": { state: "off", attributes: {} },
  "siren.laundry_room_siren": { state: "off", attributes: {} },
  "select.laundry_room_ptz_preset": { state: "Door", attributes: { options: ["Door", "Dryer"] } },
  "number.laundry_room_zoom": { state: "1", attributes: { min: 0, max: 33 } },
  "number.laundry_room_focus": { state: "100", attributes: { min: 0, max: 223 } },
  ...Object.fromEntries(
    ["left", "right", "up", "down", "stop"].map((move) => [`button.laundry_room_ptz_${move}`, { state: "unknown" }]),
  ),
};

/** Home Assistant's next state: the same, with the Doorbell's visitor sensor as given. */
function withVisitor(hass: HomeAssistant, state: string, at: string): HomeAssistant {
  return {
    ...hass,
    states: { ...hass.states, "binary_sensor.doorbell_visitor": { state, last_changed: at } },
  } as unknown as HomeAssistant;
}

function fakeHass({ fail = false, warm = "off" }: { fail?: boolean; warm?: string } = {}) {
  const cameras = [...CAMERAS, LAUNDRY];
  const sent: Record<string, unknown>[] = [];
  const services: unknown[][] = [];
  let failing = fail;
  const unsubscribed: Record<string, unknown>[] = [];
  const hass = {
    user: { is_admin: false },
    states: { "switch.front_yard_keep_live_view_warm": { state: warm }, ...LAUNDRY_STATES },
    themes: { darkMode: false },
    callService: vi.fn((...args: unknown[]) => {
      services.push(args);
      return Promise.resolve(undefined);
    }),
    callWS: vi.fn((message: Record<string, unknown>) => {
      sent.push(message);
      if (message.type === "reolink_viewer/live/cameras") {
        return failing ? Promise.reject(new Error("not loaded")) : Promise.resolve({ cameras });
      }
      // Home Assistant offers talk on the Laundry Room's camera entity.
      if (message.type === "camera/capabilities") {
        return Promise.resolve({ two_way_audio: message.entity_id === "camera.laundry_room_fluent" });
      }
      if (message.type === "web_rtc/ice_servers") return Promise.resolve([{ urls: ["stun:s"] }]);
      return Promise.resolve(null);
    }),
    connection: {
      subscribeMessage: vi.fn((callback: (event: LiveImagesEvent) => void, message: Record<string, unknown>) => {
        sent.push(message);
        const ids = (message.camera_ids as string[] | undefined) ?? CAMERAS.map((c) => c.id);
        setTimeout(() => {
          callback({
            images: Object.fromEntries(ids.map((id) => [id, { url: `/api/reolink_viewer/live/image/${id}?authSig=x`, taken: 1 }])),
          });
        }, 0);
        return Promise.resolve(() => {
          unsubscribed.push(message);
          return Promise.resolve();
        });
      }),
    },
  } as unknown as HomeAssistant;
  return {
    hass,
    sent,
    services,
    unsubscribed,
    recover: () => {
      failing = false;
    },
  };
}

const flush = async () => {
  for (let i = 0; i < 6; i += 1) await new Promise((resolve) => setTimeout(resolve, 0));
};

/** The tile sees itself on screen (happy-dom's observer never calls back). */
class FakeObserver {
  constructor(readonly callback: (entries: { isIntersecting: boolean }[]) => void) {}
  observe(): void {
    setTimeout(() => {
      this.callback([{ isIntersecting: true }]);
    }, 0);
  }
  disconnect(): void {
    return undefined;
  }
}

async function mount(hass: HomeAssistant, config: Record<string, unknown>) {
  const card = document.createElement("reolink-viewer-camera");
  card.setConfig({ type: "custom:reolink-viewer-camera", ...config });
  card.hass = hass;
  document.body.appendChild(card);
  const body = () => card.shadowRoot?.querySelector("rv-camera-card");
  const tile = () => body()?.shadowRoot?.querySelector<Tile>("rv-live-tile") ?? null;
  const settle = async () => {
    for (let i = 0; i < 3; i += 1) {
      await flush();
      await card.updateComplete;
      await body()?.updateComplete;
      await tile()?.updateComplete;
    }
  };
  await settle();
  const text = () => (body()?.shadowRoot?.textContent ?? "").replace(/\s+/g, " ");
  return { card, body, tile, settle, text };
}

beforeEach(() => {
  players.length = 0;
  vi.stubGlobal("IntersectionObserver", FakeObserver);
});

afterEach(() => {
  document.body.innerHTML = "";
  vi.unstubAllGlobals();
});

describe("the card's settings", () => {
  it("has plain defaults, and says what is wrong", () => {
    expect(cardConfig({ type: "custom:reolink-viewer-camera", camera: "cam1" })).toEqual({
      type: "custom:reolink-viewer-camera",
      camera: "cam1",
      quality: "sd",
      tap_action: "full_screen",
      show_name: true,
      show_state: true,
      fit: "cover",
      ring_full_screen: 0,
      controls_mode: "auto",
      show_controls: true,
      show_hd: true,
      show_pip: true,
      show_hint: true,
    });
    expect(cardConfig({ type: "x" }).camera).toBeUndefined();
    expect(() => cardConfig({ quality: "4k" })).toThrow("quality: one of sd, hd.");
    expect(() => cardConfig({ tap_action: "more-info" })).toThrow("tap_action: one of full_screen, open_panel, none.");
    expect(() => cardConfig({ show_name: "yes" })).toThrow("show_name: true or false.");
    expect(() => cardConfig({ camera: 3 })).toThrow("camera: the camera's id");
    expect(cardConfig({ ring_full_screen: 45 }).ring_full_screen).toBe(45);
    expect(cardConfig({ ring_full_screen: 0 }).ring_full_screen).toBe(0);
    for (const ring of [3, 601, 12.5, "30"]) {
      expect(() => cardConfig({ ring_full_screen: ring })).toThrow("ring_full_screen: seconds, 5 to 600 (0: not).");
    }
    expect(() => cardConfig(null)).toThrow("The card needs its settings.");
  });

  it("keeps only what differs from the defaults, and what it does not know", () => {
    const raw = { type: "custom:reolink-viewer-camera", camera: "cam1", grid_options: { rows: 4 } };
    expect(storedConfig(raw, { quality: "hd", show_name: true })).toEqual({ ...raw, quality: "hd" });
    expect(storedConfig({ ...raw, quality: "hd" }, { quality: "sd", camera: "" })).toEqual({
      type: "custom:reolink-viewer-camera",
      grid_options: { rows: 4 },
    });
  });

  it("sizes the card from its camera's picture", () => {
    expect(cardSize(undefined)).toBe(4); // 16:9 until the camera is known
    rememberRatio("square", 1);
    expect(cardSize("square")).toBe(8);
    expect(GRID_OPTIONS).toEqual({ columns: 12, rows: "auto", min_columns: 3, min_rows: 2 });
    const connection = CAMERAS[0]?.connections[0];
    expect(pictureRatio(connection, "sub")).toBeCloseTo(16 / 9);
    expect(pictureRatio(connection, "ext")).toBeCloseTo(16 / 9); // no size of its own: the sub stream's
    expect(pictureRatio(undefined, "sub")).toBeUndefined();
  });

  it("is in the card picker, with the user guide's section", () => {
    expect(window.customCards).toContainEqual(
      expect.objectContaining({ type: "reolink-viewer-camera", name: "Reolink camera", preview: false }),
    );
    const guide = readFileSync(join(__dirname, "..", "..", "..", "docs", "user-guide.md"), "utf8");
    const anchor = CARD_DOCS.split("#")[1];
    const headings = [...guide.matchAll(/^#{1,6} (.+)$/gm)].map((m) =>
      m[1]
        .trim()
        .toLowerCase()
        .replace(/[^\p{L}\p{N}\s_-]/gu, "")
        .replace(/\s/g, "-"),
    );
    expect(headings).toContain(anchor);
  });

  it("starts a new card on the first camera", async () => {
    const { hass } = fakeHass();
    expect(await ReolinkViewerCameraCard.getStubConfig(hass)).toEqual({ camera: "cam1" });
    const failing = fakeHass({ fail: true });
    expect(await ReolinkViewerCameraCard.getStubConfig(failing.hass)).toEqual({});
    const editor = await ReolinkViewerCameraCard.getConfigElement();
    expect(editor.tagName.toLowerCase()).toBe("reolink-viewer-camera-editor");
  });
});

describe("custom:reolink-viewer-camera", () => {
  it("plays its camera's sub stream, and watches only its picture", async () => {
    const { hass, sent } = fakeHass();
    const { card, body, tile } = await mount(hass, { camera: "cam1" });
    expect(card.getCardSize()).toBe(4);
    expect(card.getGridOptions()).toBe(GRID_OPTIONS);
    // Only this camera's picture is kept fresh for the card.
    expect(sent.filter((m) => m.type === "reolink_viewer/live/images")).toEqual([
      { type: "reolink_viewer/live/images", camera_ids: ["cam1"] },
    ]);
    const shown = tile();
    expect(shown?.camera?.id).toBe("cam1");
    expect(shown?.image?.url).toContain("/live/image/cam1");
    expect(shown?.hasAttribute("fill")).toBe(true);
    expect(shown?.fit).toBe("cover");
    expect(players.map((p) => [p.ref.connectionId, p.ref.stream, p.running])).toEqual([["nvr1", "sub", true]]);
    // As tall as the picture.
    const frame = body()?.shadowRoot?.querySelector<HTMLElement>(".frame");
    expect(frame?.getAttribute("style")).toBe(`--ratio: ${(16 / 9).toFixed(4)}`);
    // Compact: its controls only in full screen.
    expect(shown?.shadowRoot?.querySelector("rv-live-controls")).toBeNull();
    expect(shown?.shadowRoot?.querySelector(".corner-button.pip")).toBeNull();
    expect(shown?.shadowRoot?.querySelector(".name")?.textContent).toBe("Front Yard");
    expect(shown?.hasAttribute("hide-state")).toBe(false);
  });

  it("starts at once on a camera kept warm", async () => {
    const { hass } = fakeHass({ warm: "on" });
    const { tile } = await mount(hass, { camera: "cam1" });
    expect(tile()?.warm).toBe(true);
    expect(players[0]?.options.warm).toBe(true);
  });

  it("goes full screen on a tap, with its controls, and stops the other cards", async () => {
    const { hass } = fakeHass();
    const front = await mount(hass, { camera: "cam1" });
    const other = await mount(hass, { camera: "cam1", tap_action: "none" });
    const open = front.tile()?.shadowRoot?.querySelector<HTMLButtonElement>("button.open");
    expect(open?.getAttribute("aria-label")).toBe("Front Yard full screen");
    // The other card's tap does nothing: no button.
    expect(other.tile()?.shadowRoot?.querySelector("button.open")).toBeNull();
    expect(players.filter((p) => p.running)).toHaveLength(2);

    open?.click();
    await front.settle();
    await other.settle();
    expect(front.tile()?.full).toBe(true);
    expect(front.tile()?.shadowRoot?.querySelector("rv-live-controls")).not.toBeNull();
    // The other card is behind it: stopped until it is back.
    expect(other.tile()?.suspended).toBe(true);
    const otherPlayer = players.find((p) => p.ref.stream === "sub" && p !== players[0]);
    expect(otherPlayer?.running).toBe(false);

    front.tile()?.exitFull();
    await front.settle();
    await other.settle();
    expect(other.tile()?.suspended).toBe(false);
    expect(otherPlayer?.running).toBe(true);
  });

  it("opens the camera in the panel on a tap", async () => {
    const { hass } = fakeHass();
    const { tile } = await mount(hass, { camera: "cam1", tap_action: "open_panel" });
    const moved = vi.fn();
    window.addEventListener("location-changed", moved);
    const open = tile()?.shadowRoot?.querySelector<HTMLButtonElement>("button.open");
    expect(open?.getAttribute("aria-label")).toBe("Open Front Yard in Reolink");
    open?.click();
    expect(window.location.pathname + window.location.hash).toBe(`${PANEL_PATH}#device/cam1/live`);
    expect(moved).toHaveBeenCalledTimes(1);
    expect(tile()?.full).toBe(false);
    window.removeEventListener("location-changed", moved);
    history.replaceState(null, "", "/");
  });

  it("plays HD on the card itself, and shows that one larger in full screen", async () => {
    const { hass } = fakeHass();
    const { tile, settle, body } = await mount(hass, { camera: "cam1", quality: "hd" });
    expect(players.map((p) => [p.ref.stream, p.running])).toEqual([["main", true]]);
    expect(tile()?.warm).toBeUndefined();
    const frame = body()?.shadowRoot?.querySelector<HTMLElement>(".frame");
    expect(frame?.getAttribute("style")).toBe(`--ratio: ${(16 / 9).toFixed(4)}`);
    tile()?.enterFull();
    await settle();
    // No second HD player: the card's stream is HD already.
    expect(players).toHaveLength(1);
    expect(tile()?.shadowRoot?.querySelector(".hd-status")?.textContent.trim()).toBe("HD");
  });

  it("hides the name and state when asked, and still says them", async () => {
    const { hass } = fakeHass();
    const { tile } = await mount(hass, { camera: "cam1", show_name: false, show_state: false });
    expect(tile()?.shadowRoot?.querySelector(".name")).toBeNull();
    expect(tile()?.hasAttribute("hide-state")).toBe(true);
    expect(tile()?.shadowRoot?.querySelector(".state")?.textContent).toContain("Starting");
    expect(tile()?.shadowRoot?.querySelector("video")?.getAttribute("aria-label")).toBe("Front Yard live");
  });

  it("waits for a tap on a battery camera, its picture shaped as it is", async () => {
    const { hass } = fakeHass();
    const { tile, card, settle } = await mount(hass, { camera: "cam2", fit: "contain" });
    expect(players.every((p) => !p.running)).toBe(true);
    expect(tile()?.fit).toBe("contain");
    expect(card.getCardSize()).toBe(10); // 3:4, from what the card saw
    tile()?.shadowRoot?.querySelector<HTMLButtonElement>("button.open")?.click();
    await settle();
    expect(players.find((p) => p.ref.connectionId === "bell")?.running).toBe(true);
  });

  it("watches another camera when its settings change", async () => {
    const { hass, sent, unsubscribed } = fakeHass();
    const { card, settle, tile } = await mount(hass, { camera: "cam1" });
    card.setConfig({ type: "custom:reolink-viewer-camera", camera: "cam2" });
    await settle();
    expect(unsubscribed).toEqual([{ type: "reolink_viewer/live/images", camera_ids: ["cam1"] }]);
    expect(sent.filter((m) => m.type === "reolink_viewer/live/images").at(-1)).toEqual({
      type: "reolink_viewer/live/images",
      camera_ids: ["cam2"],
    });
    expect(tile()?.camera?.id).toBe("cam2");
  });

  it("says what to do when it has no camera, or cannot show it", async () => {
    const { hass } = fakeHass();
    const none = await mount(hass, {});
    expect(none.text()).toContain("Choose a camera in this card's settings.");
    const gone = await mount(hass, { camera: "removed" });
    expect(gone.text()).toContain("This camera cannot be watched live. Choose another in this card's settings.");
  });

  it("shows a load error, and loads again on Try again", async () => {
    const failing = fakeHass({ fail: true });
    const { body, text, settle, tile } = await mount(failing.hass, { camera: "cam1" });
    expect(text()).toContain("Could not load live view: not loaded");
    failing.recover();
    body()?.shadowRoot?.querySelector<HTMLButtonElement>(".banner button")?.click();
    await settle();
    expect(tile()?.camera?.id).toBe("cam1");
  });

  it("stops and lets go of its picture when it goes away", async () => {
    const { hass, unsubscribed } = fakeHass();
    const { card } = await mount(hass, { camera: "cam1" });
    card.remove();
    await flush();
    expect(players.every((p) => !p.running)).toBe(true);
    expect(unsubscribed).toHaveLength(1);
  });

  it("goes full screen when the doorbell rings, for its seconds, waking Fully Kiosk's screen", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    // The top layer, which happy-dom lacks: a ring's full screen fills the window from it.
    const shown: Element[] = [];
    const hidden: Element[] = [];
    Object.assign(HTMLElement.prototype, {
      showPopover(this: HTMLElement) {
        shown.push(this);
      },
      hidePopover(this: HTMLElement) {
        hidden.push(this);
      },
    });
    try {
      const wake = vi.spyOn(tablet, "wake");
      const { hass } = fakeHass();
      const quiet = withVisitor(hass, "off", "2026-11-03T03:00:00Z");
      const { card, tile, settle } = await mount(quiet, { camera: "cam2", ring_full_screen: 5 });
      // A ring before the card was shown is not one.
      const ringing = await mount(withVisitor(hass, "on", "2026-11-03T02:59:00Z"), { camera: "cam2", ring_full_screen: 5 });
      expect(ringing.tile()?.full).toBe(false);
      ringing.card.remove();
      expect(tile()?.full).toBe(false);

      card.hass = withVisitor(hass, "on", "2026-11-03T03:01:00Z");
      await settle();
      expect(tile()?.full).toBe(true);
      // Without a tap the browser refuses its own full screen: the top layer
      // fills the window, out of the dashboard's layout.
      expect(shown).toEqual([tile()]);
      expect(tile()?.getAttribute("popover")).toBe("manual");
      // A card says SD over the picture, and why only in its title.
      const status = tile()?.shadowRoot?.querySelector(".hd-status");
      expect(status?.textContent.trim()).toBe("SD");
      expect(status?.getAttribute("title")).toMatch(/^SD only: /);
      expect(wake).toHaveBeenCalledTimes(1);
      // The battery doorbell plays: someone asked for it.
      expect(players.find((p) => p.ref.connectionId === "bell")?.running).toBe(true);
      // Its state stays on a while: still the same ring.
      card.hass = withVisitor(hass, "on", "2026-11-03T03:01:00Z");
      await settle();
      expect(wake).toHaveBeenCalledTimes(1);
      await vi.advanceTimersByTimeAsync(5000);
      await settle();
      expect(tile()?.full).toBe(false);
      expect(hidden).toEqual([tile()]);
      expect(tile()?.hasAttribute("popover")).toBe(false);

      // Full screen by hand before a ring: it stays when the ring's time is up.
      tile()?.enterFull();
      card.hass = withVisitor(hass, "off", "2026-11-03T03:02:00Z");
      await settle();
      card.hass = withVisitor(hass, "on", "2026-11-03T03:03:00Z");
      await settle();
      await vi.advanceTimersByTimeAsync(5000);
      await settle();
      expect(tile()?.full).toBe(true);
      tile()?.exitFull();

      // Without the setting, a ring does nothing.
      const plain = await mount(quiet, { camera: "cam2" });
      plain.card.hass = withVisitor(hass, "on", "2026-11-03T03:04:00Z");
      await plain.settle();
      expect(plain.tile()?.full).toBe(false);
    } finally {
      vi.useRealTimers();
      vi.restoreAllMocks();
      Reflect.deleteProperty(HTMLElement.prototype, "showPopover");
      Reflect.deleteProperty(HTMLElement.prototype, "hidePopover");
    }
  });

  it("sleeps while Fully Kiosk's screensaver shows, and plays again after", async () => {
    const fullyEvent = (event: string) => {
      (tablet as unknown as { _fullyEvent(event: string): void })._fullyEvent(event);
    };
    const { hass } = fakeHass();
    const { tile, settle } = await mount(hass, { camera: "cam1" });
    const player = players.find((p) => p.ref.connectionId === "nvr1");
    expect(player?.running).toBe(true);
    fullyEvent("onScreensaverStart");
    await settle();
    expect(tile()?.suspended).toBe(true);
    expect(player?.running).toBe(false);
    fullyEvent("onScreensaverStop");
    await settle();
    expect(tile()?.suspended).toBe(false);
    expect(player?.running).toBe(true);
  });

  it("refuses wrong settings, which Home Assistant shows", () => {
    const card: Card = document.createElement("reolink-viewer-camera");
    expect(() => {
      card.setConfig({ type: "custom:reolink-viewer-camera", fit: "stretch" });
    }).toThrow("fit: one of cover, contain.");
  });
});

describe("the card's editor", () => {
  async function mountEditor(hass: HomeAssistant, config: Record<string, unknown>) {
    const editor = document.createElement("reolink-viewer-camera-editor");
    editor.setConfig({ type: "custom:reolink-viewer-camera", ...config });
    editor.hass = hass;
    document.body.appendChild(editor);
    const changes: Record<string, unknown>[] = [];
    editor.addEventListener("config-changed", (e) => {
      changes.push((e as CustomEvent<{ config: Record<string, unknown> }>).detail.config);
    });
    await flush();
    await editor.updateComplete;
    const root = () => editor.shadowRoot;
    const text = () => (root()?.textContent ?? "").replace(/\s+/g, " ");
    return { editor, root, text, changes };
  }

  it("chooses the camera, and keeps what differs from the defaults", async () => {
    const { hass } = fakeHass();
    const { root, changes, editor } = await mountEditor(hass, {});
    const select = root()?.querySelector("select");
    expect([...(select?.options ?? [])].map((o) => o.textContent)).toEqual([
      "Choose a camera",
      "Front Yard",
      "Doorbell",
      "Laundry Room",
    ]);
    if (!select) throw new Error("no select");
    select.value = "cam2";
    select.dispatchEvent(new Event("change"));
    expect(changes.at(-1)).toEqual({ type: "custom:reolink-viewer-camera", camera: "cam2" });
    await editor.updateComplete;
    const hdRadio = [...(root()?.querySelectorAll<HTMLInputElement>('input[name="quality"]') ?? [])].at(1);
    hdRadio?.click();
    expect(changes.at(-1)).toEqual({ type: "custom:reolink-viewer-camera", camera: "cam2", quality: "hd" });
    const showName = [...(root()?.querySelectorAll<HTMLLabelElement>("fieldset label.check") ?? [])]
      .find((label) => label.textContent.includes("The camera's name"))
      ?.querySelector("input");
    showName?.click();
    expect(changes.at(-1)).toMatchObject({ show_name: false });
    const tap = root()?.querySelectorAll("select")[1];
    if (!tap) throw new Error("no tap select");
    tap.value = "none";
    tap.dispatchEvent(new Event("change"));
    expect(changes.at(-1)).toMatchObject({ tap_action: "none" });
  });

  it("warns when the camera is not kept warm, with its switch", async () => {
    const { hass, services } = fakeHass();
    const { text, root } = await mountEditor(hass, { camera: "cam1" });
    expect(text()).toContain("Not kept warm: its video takes a few seconds to start. Keep it warm to start at once.");
    const keepWarm = root()?.querySelector<HTMLInputElement>(".warm input");
    expect(keepWarm?.checked).toBe(false);
    keepWarm?.click();
    expect(services).toEqual([["switch", "turn_on", { entity_id: "switch.front_yard_keep_live_view_warm" }]]);
    const warm = await mountEditor(fakeHass({ warm: "on" }).hass, { camera: "cam1" });
    expect(warm.text()).not.toContain("Not kept warm");
  });

  it("says a battery camera is never kept warm", async () => {
    const { hass } = fakeHass();
    const { text } = await mountEditor(hass, { camera: "cam2" });
    expect(text()).toContain("A battery camera is never kept warm");
    expect(text()).not.toContain("Not kept warm");
  });

  it("offers a doorbell's card full screen when it rings, for a number of seconds", async () => {
    const { hass } = fakeHass();
    const front = await mountEditor(hass, { camera: "cam1" });
    expect(front.text()).not.toContain("When it rings");
    const { root, changes, text, editor } = await mountEditor(hass, { camera: "cam2" });
    expect(text()).toContain("When it rings");
    const ring = root()?.querySelector<HTMLInputElement>("fieldset input[type=checkbox]");
    ring?.click();
    expect(changes.at(-1)).toEqual({ type: "custom:reolink-viewer-camera", camera: "cam2", ring_full_screen: 30 });
    await editor.updateComplete;
    const seconds = root()?.querySelector<HTMLInputElement>("input[type=number]");
    if (!seconds) throw new Error("no seconds");
    seconds.value = "2";
    seconds.dispatchEvent(new Event("change"));
    expect(changes.at(-1)).toMatchObject({ ring_full_screen: 5 });
    seconds.value = "45";
    seconds.dispatchEvent(new Event("change"));
    expect(changes.at(-1)).toMatchObject({ ring_full_screen: 45 });
  });

  it("groups the controls and overlays, each switch following All of them until set", async () => {
    const { hass } = fakeHass();
    const { root, changes, editor } = await mountEditor(hass, { camera: "cam3" });
    const legends = [...(root()?.querySelectorAll("legend") ?? [])].map((l) => l.textContent.trim());
    expect(legends).toEqual(expect.arrayContaining(["Controls", "Overlays"]));
    const box = (words: string) =>
      [...(root()?.querySelectorAll<HTMLLabelElement>("label.check") ?? [])]
        .find((label) => label.textContent.includes(words))
        ?.querySelector("input");
    const overlays = [...(root()?.querySelectorAll("fieldset") ?? [])].find((f) => f.textContent.includes("Overlays"));
    expect(overlays?.textContent).toContain("The camera's name");
    expect(overlays?.textContent).toContain("The HD button");
    expect(overlays?.textContent).toContain("picture-in-picture button");
    expect(overlays?.textContent).toContain("Tap to watch live");
    // A camera card has no detection overlay: the Wall's alone.
    expect(overlays?.textContent).not.toContain("detects now");

    box("Floodlight")?.click();
    expect(changes.at(-1)).toEqual({ type: "custom:reolink-viewer-camera", camera: "cam3", show_light: false });
    await editor.updateComplete;
    expect(box("All of them")?.indeterminate).toBe(true);
    // All of them off: every switch follows it again.
    const all = box("All of them");
    if (!all) throw new Error("no All of them");
    all.checked = false;
    all.dispatchEvent(new Event("change"));
    expect(changes.at(-1)).toEqual({ type: "custom:reolink-viewer-camera", camera: "cam3", show_controls: false });
    await editor.updateComplete;
    expect(box("Pan and tilt")?.checked).toBe(false);
    box("Pan and tilt")?.click();
    expect(changes.at(-1)).toEqual({
      type: "custom:reolink-viewer-camera",
      camera: "cam3",
      show_controls: false,
      show_ptz: true,
    });
    await editor.updateComplete;
    box("The HD button")?.click();
    expect(changes.at(-1)).toMatchObject({ show_hd: false });

    const mode = [...(root()?.querySelectorAll("select") ?? [])].find((s) => s.textContent.includes("Only in full screen"));
    if (!mode) throw new Error("no controls_mode");
    expect([...mode.options].map((o) => o.value)).toEqual(["auto", "full_screen", "always", "never"]);
    expect(mode.options[0].textContent).toBe("Automatic: in full screen");
    mode.value = "never";
    mode.dispatchEvent(new Event("change"));
    expect(changes.at(-1)).toMatchObject({ controls_mode: "never" });
    await editor.updateComplete;
    expect(box("Pan and tilt")?.disabled).toBe(true);
  });

  it("leaves settings it cannot show to the YAML", async () => {
    const { hass } = fakeHass();
    const { text } = await mountEditor(hass, { quality: "4k" });
    expect(text()).toContain("These settings can only be changed in the card's YAML.");
  });
});

describe("the card's controls and overlays", () => {
  beforeEach(() => {
    forgetTalk();
  });

  type Mounted = Awaited<ReturnType<typeof mount>>;

  /** What the tile shows over its picture, once its control bar and Talk have drawn. */
  async function shown({ tile, settle }: Mounted) {
    await settle();
    const root = tile()?.shadowRoot;
    const bar = root?.querySelector("rv-live-controls");
    const talk = root?.querySelector("rv-talk");
    await bar?.updateComplete;
    await flush();
    await talk?.updateComplete;
    const inBar = bar?.shadowRoot;
    const toggles = [...(inBar?.querySelectorAll("button.toggle") ?? [])].map((b) => b.textContent.trim());
    return {
      bar: bar !== null && bar !== undefined,
      talk: talk !== null && talk !== undefined,
      talkButton: Boolean(talk?.shadowRoot?.querySelector("button.talk")),
      presets: Boolean(inBar?.querySelector("select")),
      light: toggles.includes("Light"),
      siren: toggles.includes("Siren"),
      ptz: Boolean(inBar?.querySelector(".pad")),
      zoom: Boolean(inBar?.querySelector(".zoom")),
      /** The entities the bar was given: the only ones it reads. */
      entities: bar?.controls ? Object.keys(bar.controls) : [],
    };
  }

  const EVERYTHING = {
    bar: true,
    talk: true,
    talkButton: true,
    presets: true,
    light: true,
    siren: true,
    ptz: true,
    zoom: true,
    entities: ["floodlight", "siren", "preset", "zoom", "focus", "ptz"],
  };
  const NOTHING = {
    bar: false,
    talk: false,
    talkButton: false,
    presets: false,
    light: false,
    siren: false,
    ptz: false,
    zoom: false,
    entities: [],
  };
  const asked = (sent: Record<string, unknown>[]) => sent.filter((m) => m.type === "camera/capabilities");

  it("has every option on, so a card without them is as it was", () => {
    expect(cardConfig({ camera: "cam3" })).toMatchObject({
      controls_mode: "auto",
      show_controls: true,
      show_hd: true,
      show_pip: true,
      show_hint: true,
    });
    // Each control's own switch is unset: it follows show_controls.
    expect(Object.keys(cardConfig({}))).not.toContain("show_light");
    // The defaults are not written to the dashboard.
    const raw = { type: "custom:reolink-viewer-camera", camera: "cam3" };
    expect(
      storedConfig(raw, { controls_mode: "auto", show_controls: true, show_light: true, show_hd: true, show_hint: true }),
    ).toEqual(raw);
  });

  it("shows every control as before by default: in full screen, on a card that opens nothing too", async () => {
    for (const tap of ["full_screen", "none"]) {
      document.body.innerHTML = "";
      const card = await mount(fakeHass().hass, { camera: "cam3", tap_action: tap });
      expect(await shown(card)).toEqual(NOTHING);
      card.tile()?.enterFull();
      expect(await shown(card)).toEqual(EVERYTHING);
      card.tile()?.exitFull();
      expect(await shown(card)).toEqual(NOTHING);
    }
  });

  it("shows neither the control bar nor Talk with show_controls: false, and asks nothing of them", async () => {
    const { hass, sent } = fakeHass();
    const card = await mount(hass, { camera: "cam3", show_controls: false });
    card.tile()?.enterFull();
    expect(await shown(card)).toEqual(NOTHING);
    expect(asked(sent)).toEqual([]);
    // Shown always, still nothing.
    document.body.innerHTML = "";
    const always = await mount(hass, { camera: "cam3", show_controls: false, controls_mode: "always" });
    expect(await shown(always)).toEqual(NOTHING);
    expect(asked(sent)).toEqual([]);
  });

  it("lets a control's own switch override show_controls, either way", async () => {
    const { hass, sent } = fakeHass();
    const only = await mount(hass, { camera: "cam3", show_controls: false, show_ptz: true, show_presets: true });
    only.tile()?.enterFull();
    expect(await shown(only)).toEqual({ ...NOTHING, bar: true, presets: true, ptz: true, entities: ["preset", "ptz"] });
    expect(asked(sent)).toEqual([]);

    // The phone dashboard's card: no light, siren or Talk; the pad, presets, zoom and focus stay.
    document.body.innerHTML = "";
    const phone = await mount(hass, {
      camera: "cam3",
      quality: "sd",
      tap_action: "full_screen",
      fit: "contain",
      show_name: false,
      show_state: true,
      show_light: false,
      show_siren: false,
      show_talk: false,
    });
    phone.tile()?.enterFull();
    expect(await shown(phone)).toEqual({
      ...EVERYTHING,
      talk: false,
      talkButton: false,
      light: false,
      siren: false,
      entities: ["preset", "zoom", "focus", "ptz"],
    });
    expect(asked(sent)).toEqual([]);
  });

  it("never shows them with controls_mode: never, and only in full screen with full_screen", async () => {
    const { hass } = fakeHass();
    const never = await mount(hass, { camera: "cam3", controls_mode: "never", tap_action: "none" });
    expect(await shown(never)).toEqual(NOTHING);
    never.tile()?.enterFull();
    expect(await shown(never)).toEqual(NOTHING);

    document.body.innerHTML = "";
    const full = await mount(hass, { camera: "cam3", controls_mode: "full_screen", tap_action: "none", show_zoom: false });
    expect(await shown(full)).toEqual(NOTHING);
    full.tile()?.enterFull();
    expect(await shown(full)).toEqual({ ...EVERYTHING, zoom: false, entities: ["floodlight", "siren", "preset", "ptz"] });

    // always: over the card's own picture as well.
    document.body.innerHTML = "";
    const always = await mount(hass, { camera: "cam3", controls_mode: "always" });
    expect(await shown(always)).toEqual(EVERYTHING);
  });

  it("leaves out the HD button, picture-in-picture and the tap hint when asked", async () => {
    const pip = fakePip();
    try {
      const { hass } = fakeHass();
      const corner = (card: Mounted, which: string) => card.tile()?.shadowRoot?.querySelector(which) ?? null;
      const shownAll = await mount(hass, { camera: "cam1", controls_mode: "always" });
      shownAll.tile()?.enterFull();
      await shownAll.settle();
      players[0]?.setState({ kind: "playing", transport: "MSE", result: { ok: true, steps: {} } });
      await shownAll.settle();
      expect(corner(shownAll, ".hd-status")).not.toBeNull();
      expect(corner(shownAll, ".corner-button.pip")).not.toBeNull();

      document.body.innerHTML = "";
      players.length = 0;
      const bare = await mount(hass, { camera: "cam1", show_hd: false, show_pip: false });
      bare.tile()?.enterFull();
      await bare.settle();
      players[0]?.setState({ kind: "playing", transport: "MSE", result: { ok: true, steps: {} } });
      await bare.settle();
      expect(bare.tile()?.full).toBe(true);
      expect(corner(bare, ".hd-status")).toBeNull();
      expect(corner(bare, ".corner-button.pip")).toBeNull();
      // Full screen's own button stays.
      expect(corner(bare, ".corner-button.full")).not.toBeNull();

      // A battery camera waits for a tap: without its hint, the tile is still the button that says so.
      document.body.innerHTML = "";
      const hinted = await mount(hass, { camera: "cam2" });
      expect(corner(hinted, ".hint")?.textContent.trim()).toBe("Tap to wake it and watch");
      document.body.innerHTML = "";
      const quiet = await mount(hass, { camera: "cam2", show_hint: false });
      expect(corner(quiet, ".hint")).toBeNull();
      expect(corner(quiet, "button.open")?.getAttribute("aria-label")).toBe("Watch Doorbell");
    } finally {
      pip.restore();
    }
  });

  it("refuses a wrong display option, in plain words", () => {
    expect(() => cardConfig({ controls_mode: "sometimes" })).toThrow(
      "controls_mode: one of auto, full_screen, always, never.",
    );
    expect(() => cardConfig({ show_controls: "no" })).toThrow("show_controls: true or false.");
    expect(() => cardConfig({ show_talk: 0 })).toThrow("show_talk: true or false.");
    expect(() => cardConfig({ show_pip: "off" })).toThrow("show_pip: true or false.");
  });
});
