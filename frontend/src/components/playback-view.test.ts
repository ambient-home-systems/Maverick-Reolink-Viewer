import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { makeCamera, makeDevice, makeHass, okDevices, type FakeHass } from "../test-fixtures";
import { defaultCamera, pickerCameras, rememberCamera, rememberedCamera, shownPlayback } from "../playback/source";
import type { CameraNode, DeviceResponse } from "../types";
import type { BoardCamera } from "./live-grid";
import { DAY_EVENT, NAVIGATE_EVENT, REPLACE_EVENT, type Route } from "./navigation";
import "./playback-view";
import { fitPicker, type RvPlaybackView } from "./playback-view";

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

const playable = { where: "playable", storage: "ready" } as const;
const CAMERAS: CameraNode[] = [
  makeCamera({ id: "door", name: "Doorbell", recordings: { where: "elsewhere", storage: "ready" } }),
  makeCamera({ id: "yard", name: "Front Yard", recordings: playable }),
  makeCamera({ id: "zoom", name: "E1 Zoom", recordings: { where: "none", storage: null } }),
  makeCamera({ id: "attic", name: "Attic", recordings: playable }),
];
// The board numbers cameras its own way (tall first); the attic is not on it.
const BOARD: BoardCamera[] = [
  { id: "yard", name: "Front Yard", number: 2 },
  { id: "door", name: "Doorbell", number: 1 },
  { id: "zoom", name: "E1 Zoom", number: 3 },
];

function deviceOf(node: CameraNode, overrides: Partial<DeviceResponse> = {}): DeviceResponse {
  return makeDevice({ node, ...overrides });
}

async function mount(hass: FakeHass, cameraId?: string, at?: number): Promise<RvPlaybackView> {
  const el = document.createElement("rv-playback-view");
  el.hass = hass;
  el.cameras = BOARD;
  el.devices = okDevices(undefined, CAMERAS);
  el.cameraId = cameraId;
  el.at = at;
  document.body.appendChild(el);
  await flush();
  await flush();
  await el.updateComplete;
  return el;
}

const chips = (el: RvPlaybackView) => [...(el.shadowRoot?.querySelectorAll<HTMLButtonElement>('[role="radio"]') ?? [])];

describe("rv-playback-view", () => {
  beforeEach(() => {
    localStorage.clear();
  });
  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("lists the cameras in the board's order, numbered, the chosen one marked", async () => {
    const hass = makeHass(okDevices());
    hass.responses["reolink_viewer/device"] = deviceOf(CAMERAS[1]);
    const el = await mount(hass, "yard");
    const group = el.shadowRoot?.querySelector('[role="radiogroup"]');
    expect(group?.getAttribute("aria-label")).toBe("Camera");
    expect(chips(el).map((c) => c.getAttribute("aria-label"))).toEqual(["1 Doorbell", "2 Front Yard", "3 E1 Zoom", "Attic"]);
    expect(chips(el).map((c) => c.getAttribute("aria-checked"))).toEqual(["false", "true", "false", "false"]);
    // One Tab stop: the chosen camera.
    expect(chips(el).map((c) => c.tabIndex)).toEqual([-1, 0, -1, -1]);
    // Nothing to play here: dimmed, still in order and still chosen with a press.
    expect(chips(el).map((c) => c.classList.contains("quiet"))).toEqual([true, false, true, false]);
    expect(chips(el).every((c) => c.title.length > 0)).toBe(true);
    // The chosen camera's recordings.
    await customElements.whenDefined("rv-playback");
    const playback = el.shadowRoot?.querySelector("rv-playback");
    expect(playback?.deviceId).toBe("yard");
    expect(playback?.cameraName).toBe("Front Yard");
    expect(playback?.recorder).toBe("nvr");
    // The picker heads the player's board.
    expect(group?.parentElement).toBe(playback);
    expect(group?.getAttribute("slot")).toBe("picker");
    expect(hass.sent).toContainEqual({ type: "reolink_viewer/device", device_id: "yard" });
    // Remembered as the camera this browser last played.
    expect(rememberedCamera()).toBe("yard");
  });

  it("chooses a camera with a press or the keyboard, as a new address on the day on show", async () => {
    const hass = makeHass(okDevices());
    hass.responses["reolink_viewer/device"] = deviceOf(CAMERAS[1]);
    const el = await mount(hass, "yard");
    const routes: Route[] = [];
    el.addEventListener(NAVIGATE_EVENT, (e) => routes.push((e as CustomEvent<Route>).detail));
    chips(el)[0]?.click();
    expect(routes).toEqual([{ view: "playback", id: "door" }]);
    // The chosen one again: nothing.
    chips(el)[1]?.click();
    expect(routes).toHaveLength(1);

    const key = (k: string) =>
      el.shadowRoot?.activeElement?.dispatchEvent(new KeyboardEvent("keydown", { key: k, bubbles: true, cancelable: true }));
    const focused = () => (el.shadowRoot?.activeElement as HTMLElement | null)?.getAttribute("aria-label");
    chips(el)[1]?.focus();
    key("ArrowRight");
    expect(focused()).toBe("3 E1 Zoom");
    key("End");
    expect(focused()).toBe("Attic");
    key("ArrowRight");
    expect(focused()).toBe("1 Doorbell");
    key("ArrowLeft");
    expect(focused()).toBe("Attic");
    key("Home");
    expect(focused()).toBe("1 Doorbell");

    // The day on show goes with the next camera.
    el.shadowRoot?.querySelector("rv-playback")?.dispatchEvent(
      new CustomEvent(DAY_EVENT, { detail: { date: "2026-12-01" }, bubbles: true, composed: true }),
    );
    hass.responses["reolink_viewer/device"] = deviceOf(CAMERAS[3]);
    el.cameraId = "attic";
    await flush();
    await el.updateComplete;
    const next = el.shadowRoot?.querySelector("rv-playback");
    expect(next?.deviceId).toBe("attic");
    expect(next?.date).toBe("2026-12-01");
  });

  it("puts the keyboard on the camera chosen, and hears its digits with the focus on the page's body", async () => {
    const hass = makeHass(okDevices());
    hass.responses["reolink_viewer/device"] = deviceOf(CAMERAS[1]);
    const el = await mount(hass, "yard");
    const routes: Route[] = [];
    el.addEventListener(NAVIGATE_EVENT, (e) => {
      const route = (e as CustomEvent<Route>).detail;
      routes.push(route);
      if (route.view === "playback") el.cameraId = route.id;
    });
    // Nothing focused: a digit still chooses.
    (document.activeElement as HTMLElement | null)?.blur();
    document.body.dispatchEvent(new KeyboardEvent("keydown", { key: "1", bubbles: true, cancelable: true }));
    expect(routes).toEqual([{ view: "playback", id: "door" }]);
    hass.responses["reolink_viewer/device"] = deviceOf(CAMERAS[0]);
    await flush();
    await flush();
    await el.updateComplete;
    const focused = () => (el.shadowRoot?.activeElement as HTMLElement | null)?.getAttribute("aria-label");
    expect(focused()).toBe("1 Doorbell");
  });

  it("chooses a camera by its number on the board, from the keyboard", async () => {
    const hass = makeHass(okDevices());
    hass.responses["reolink_viewer/device"] = deviceOf(CAMERAS[1]);
    const el = await mount(hass, "yard");
    const routes: Route[] = [];
    el.addEventListener(NAVIGATE_EVENT, (e) => routes.push((e as CustomEvent<Route>).detail));
    const key = (target: Element | null | undefined, k: string, init: KeyboardEventInit = {}) =>
      target?.dispatchEvent(new KeyboardEvent("keydown", { key: k, bubbles: true, composed: true, cancelable: true, ...init }));
    const inside = el.shadowRoot?.querySelector("rv-playback") ?? el.shadowRoot?.firstElementChild;
    key(inside, "3");
    expect(routes).toEqual([{ view: "playback", id: "zoom" }]);
    // No camera 9; a modifier is the browser's; a field keeps its digits.
    key(inside, "9");
    key(inside, "1", { ctrlKey: true });
    const field = document.createElement("input");
    inside?.appendChild(field);
    key(field, "1");
    expect(routes).toHaveLength(1);
  });

  it("leaves the cameras' numbers alone while the picture fills the screen", async () => {
    const hass = makeHass(okDevices());
    hass.responses["reolink_viewer/device"] = deviceOf(CAMERAS[1]);
    const el = await mount(hass, "yard");
    await customElements.whenDefined("rv-playback");
    const routes: Route[] = [];
    el.addEventListener(NAVIGATE_EVENT, (e) => routes.push((e as CustomEvent<Route>).detail));
    const page = el.shadowRoot?.querySelector("rv-playback");
    expect(page).not.toBeNull();
    Object.defineProperty(page, "fullScreen", { value: true, configurable: true });
    document.body.dispatchEvent(new KeyboardEvent("keydown", { key: "1", bubbles: true, cancelable: true }));
    expect(routes).toEqual([]);
    Object.defineProperty(page, "fullScreen", { value: false, configurable: true });
    document.body.dispatchEvent(new KeyboardEvent("keydown", { key: "1", bubbles: true, cancelable: true }));
    expect(routes).toEqual([{ view: "playback", id: "door" }]);
  });

  it("keeps the keyboard in the picker while the next camera loads and shows", async () => {
    const hass = makeHass(okDevices());
    hass.responses["reolink_viewer/device"] = deviceOf(CAMERAS[1]);
    const el = await mount(hass, "yard");
    await customElements.whenDefined("rv-playback");
    chips(el)[3]?.focus();
    hass.responses["reolink_viewer/device"] = deviceOf(CAMERAS[3]);
    el.cameraId = "attic";
    await el.updateComplete;
    // Loading: the picker on its own board, with the place the picture comes.
    expect(el.shadowRoot?.querySelector(".board .frame")?.textContent).toContain("Loading…");
    const focused = () => (el.shadowRoot?.activeElement as HTMLElement | null)?.getAttribute("aria-label");
    expect(focused()).toBe("Attic");
    await flush();
    await el.updateComplete;
    expect(el.shadowRoot?.querySelector("rv-playback .picker")).not.toBeNull();
    expect(focused()).toBe("Attic");
  });

  it("opens the camera last played, else the first with recordings, and puts it in the address", async () => {
    const hass = makeHass(okDevices());
    const replaced: Route[] = [];
    document.addEventListener(REPLACE_EVENT, (e) => replaced.push((e as CustomEvent<Route>).detail));
    await mount(hass);
    expect(replaced.at(-1)).toEqual({ view: "playback", id: "yard" });
    rememberCamera("attic");
    await mount(hass);
    expect(replaced.at(-1)).toEqual({ view: "playback", id: "attic" });
    // One no longer there: the first with recordings again.
    rememberCamera("gone");
    await mount(hass);
    expect(replaced.at(-1)).toEqual({ view: "playback", id: "yard" });
  });

  it("says on the board when the camera in the address is no longer in Home Assistant", async () => {
    const hass = makeHass(okDevices());
    hass.responses["reolink_viewer/device"] = undefined;
    const el = await mount(hass, "gone");
    // The board as Playback's, the picker over it, saying so where the picture would be.
    const say = el.shadowRoot?.querySelector(".page.full .picture .say");
    expect(say?.querySelector("h2")?.textContent).toBe("This camera is no longer in Home Assistant.");
    expect(say?.querySelector(".small")?.textContent).toBe("Pick a camera above.");
    expect(el.shadowRoot?.querySelector(".board-head .picker")).not.toBeNull();
    expect(el.shadowRoot?.querySelector(".banner")).toBeNull();
    expect(chips(el).some((c) => c.getAttribute("aria-checked") === "true")).toBe(false);
    expect(chips(el)[0]?.tabIndex).toBe(0);
  });

  it("says why a camera has nothing to play, or shows the pictures of its events", async () => {
    const hass = makeHass(okDevices());
    const zoom = CAMERAS[2];
    hass.responses["reolink_viewer/device"] = deviceOf({
      ...zoom,
      snapshot_entity_id: null,
      connections: zoom.connections.map((c) => ({ ...c, playback_source: false })),
    });
    const el = await mount(hass, "zoom");
    const why = () => (el.shadowRoot?.querySelector(".empty-tab") ? el.shadowRoot.textContent : "");
    expect(el.shadowRoot?.querySelector("rv-playback")).toBeNull();
    expect(why()).toContain("No recordings to play");
    expect(why()).toContain("E1 Zoom keeps no recordings: it has no SD card, and it is not on a Reolink NVR");
    expect(why()).toContain("put a microSD card in it");
    // On the board, over its latest snapshot (Home Assistant's own picture URL) when it has one.
    expect(el.shadowRoot?.querySelector(".picture .empty-tab .say")?.getAttribute("role")).toBe("status");
    expect(el.shadowRoot?.querySelector(".picture .empty-tab img")).toBeNull();
    hass.responses["reolink_viewer/device"] = deviceOf({
      ...zoom,
      connections: zoom.connections.map((c) => ({ ...c, playback_source: false })),
    });
    el.cameraId = undefined;
    await el.updateComplete;
    el.cameraId = "zoom";
    for (let i = 0; i < 4; i += 1) await flush();
    await el.updateComplete;
    expect(el.shadowRoot?.querySelector(".picture .empty-tab img")?.getAttribute("src")).toBe(
      "/api/camera_proxy/camera.front_yard_fluent?token=abc",
    );
    expect(el.shadowRoot?.querySelector(".picture .empty-tab img")?.getAttribute("alt")).toBe("Latest snapshot of E1 Zoom");

    // Kept where they cannot be played here (the battery Doorbell's SD card):
    // its events, with pictures, opened at the time asked.
    const door = CAMERAS[0];
    const elsewhere = deviceOf({ ...door, connections: door.connections.map((c) => ({ ...c, via: "direct", playback_source: false })) });
    hass.responses["reolink_viewer/device"] = elsewhere;
    el.at = 1_792_000_000_000;
    el.cameraId = "door";
    await flush();
    await el.updateComplete;
    await customElements.whenDefined("rv-event-pictures");
    const pictures = el.shadowRoot?.querySelector("rv-event-pictures");
    expect(pictures?.deviceId).toBe("door");
    expect(pictures?.at).toBe(1_792_000_000_000);
    expect(el.shadowRoot?.querySelector(".empty-tab")).toBeNull();

    // Degraded mode: why the recordings cannot be played, in both cases.
    const degraded = { ...elsewhere, degraded: true };
    expect(shownPlayback(degraded)).toBe("no-recordings");
    hass.responses["reolink_viewer/device"] = degraded;
    await el.reload();
    await el.updateComplete;
    expect(why()).toContain("Recordings cannot be played right now");
    expect(why()).toContain("Home Assistant's Reolink integration is not running, so Doorbell's recordings cannot be read.");
    hass.responses["reolink_viewer/device"] = {
      ...degraded,
      compat: { ok: false, errors: ["Reolink runtime_data has no 'host'"], reolink_aio_version: "0.19.0" },
    };
    await el.reload();
    await el.updateComplete;
    expect(why()).toContain("Reolink Viewer needs an update to read Doorbell's recordings since Home Assistant's last update.");
  });
});

describe("the Playback tab's cameras", () => {
  it("are in the board's order, with any not on the board last and unnumbered", () => {
    expect(pickerCameras(CAMERAS, BOARD)).toEqual([
      { id: "door", name: "Doorbell", number: 1, playable: false },
      { id: "yard", name: "Front Yard", number: 2, playable: true },
      { id: "zoom", name: "E1 Zoom", number: 3, playable: false },
      { id: "attic", name: "Attic", playable: true },
    ]);
    // Before the board is known: the devices' order.
    expect(pickerCameras(CAMERAS, []).map((c) => c.id)).toEqual(["door", "yard", "zoom", "attic"]);
  });

  it("open on the one last played, else the first with recordings, else the first", () => {
    const cameras = pickerCameras(CAMERAS, BOARD);
    expect(defaultCamera(cameras, "attic")).toBe("attic");
    expect(defaultCamera(cameras, undefined)).toBe("yard");
    expect(defaultCamera(cameras, "gone")).toBe("yard");
    expect(defaultCamera(cameras.filter((c) => !c.playable), undefined)).toBe("door");
    expect(defaultCamera([], undefined)).toBeUndefined();
  });
});

describe("fitPicker", () => {
  const row = (scroll: (collapsed: boolean) => number, width: () => number) => {
    const picker = document.createElement("div");
    Object.defineProperty(picker, "clientWidth", { get: width });
    Object.defineProperty(picker, "scrollWidth", { get: () => scroll(picker.classList.contains("collapse")) });
    return picker;
  };

  it("keeps the names while they fit in one row", () => {
    const picker = row(() => 600, () => 800);
    fitPicker(picker);
    expect(picker.classList.contains("collapse")).toBe(false);
  });

  it("makes the cameras not chosen their numbers when the names do not fit, and gives them back when they do", () => {
    let width = 500;
    const picker = row((collapsed) => (collapsed ? 300 : 900), () => width);
    fitPicker(picker);
    expect(picker.classList.contains("collapse")).toBe(true);
    // Measured with the names each time: a wider row has them again.
    width = 1000;
    fitPicker(picker);
    expect(picker.classList.contains("collapse")).toBe(false);
  });

  it("gives the names a second row where the window has the height, and no third", () => {
    const given: boolean[] = [];
    const chips = (rows: number) => {
      const picker = row((collapsed) => (collapsed ? 300 : 900), () => 500);
      for (let i = 0; i < rows; i += 1) {
        const chip = document.createElement("button");
        Object.defineProperty(chip, "offsetTop", { get: () => i * 42 });
        picker.append(chip);
      }
      fitPicker(picker, true, (two) => given.push(two));
      return [...picker.classList];
    };
    expect(chips(2)).toEqual(["two"]);
    expect(given.at(-1)).toBe(true);
    expect(chips(3)).toEqual(["collapse"]);
    expect(given.at(-1)).toBe(false);
  });
});
