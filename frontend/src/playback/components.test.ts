import { afterEach, describe, expect, it, vi } from "vitest";

import { fakePip } from "../test-fixtures";
import { ZOOM_VAR } from "../zoom";
import type { TimelineDay, TimelineEvent } from "../types";
import "./calendar";
import "./event-list";
import { PAGE, type RvEventList } from "./event-list";
import { render } from "lit";
import "./player";
import { CHROME_IDLE_MS, noteLines, type RvPlayer } from "./player";
import "./timeline";
import { HOVER_DEBOUNCE_MS, KEY_SEEK_MS, keyStep, type RvTimeline } from "./timeline";
import { formatClock } from "./time";
import { DAY, HOUR, MINUTE } from "./timeline-math";

const T0 = Date.UTC(2026, 9, 17, 4, 0);

afterEach(() => {
  document.body.innerHTML = "";
  vi.useRealTimers();
});

async function mount<K extends keyof HTMLElementTagNameMap>(tag: K): Promise<HTMLElementTagNameMap[K]> {
  const el = document.createElement(tag);
  document.body.appendChild(el);
  await (el as unknown as { updateComplete: Promise<unknown> }).updateComplete;
  return el;
}

function collect(el: HTMLElement, name: string): unknown[] {
  const seen: unknown[] = [];
  el.addEventListener(name, (e) => seen.push((e as CustomEvent).detail));
  return seen;
}

describe("rv-player", () => {
  const item = (id: string) => ({
    key: `/api/vod/${id}`,
    recording: `sub:${id}:0`,
    url: `/api/vod/${id}`,
    segmentId: id,
    start: T0,
    end: T0 + MINUTE,
  });
  const videos = (el: RvPlayer) =>
    [...el.renderRoot.querySelectorAll("video")] as [HTMLVideoElement, HTMLVideoElement];

  it("plays, preloads the next file and swaps to it at the end", async () => {
    const el = await mount("rv-player");
    const first = collect(el, "rv-first-frame");
    const advanced = collect(el, "rv-advanced");
    // Nothing asked for yet: the board with a hint; never the browser's controls.
    expect(el.renderRoot.querySelector(".empty")?.textContent).toContain("Pick an event");
    expect(videos(el)[0].controls).toBe(false);
    await el.play(item("a"), 0, performance.now() - 100);
    await el.updateComplete;
    expect(el.renderRoot.querySelector(".empty")).toBeNull();
    const [a, b] = videos(el);
    expect(a.controls).toBe(false);
    expect(a.getAttribute("src")).toBe("/api/vod/a");
    a.dispatchEvent(new Event("playing"));
    await el.updateComplete;
    // Its first frame: the video fades in; playing needs no label.
    expect(a.classList.contains("shown")).toBe(true);
    expect(el.renderRoot.querySelector(".state")?.textContent).toBe("");
    expect(first).toHaveLength(1);
    expect((first[0] as { ms: number }).ms).toBeGreaterThanOrEqual(100);
    expect(el.paused).toBe(false);

    await el.preload(item("b"));
    expect(b.getAttribute("src")).toBe("/api/vod/b");
    expect(el.preloaded?.segmentId).toBe("b");
    // Preloading the same file again does nothing.
    await el.preload(item("b"));

    a.dispatchEvent(new Event("ended"));
    await el.updateComplete;
    expect(el.current?.segmentId).toBe("b");
    expect(b.classList.contains("active")).toBe(true);
    b.dispatchEvent(new Event("playing"));
    expect(advanced).toHaveLength(1);
    expect((advanced[0] as { segmentId: string }).segmentId).toBe("b");
  });

  it("zooms into the picture until Reset", async () => {
    const el = await mount("rv-player");
    const frame = () => el.renderRoot.querySelector<HTMLElement>(".frame");
    // Nothing playing: no zoom.
    frame()?.dispatchEvent(new KeyboardEvent("keydown", { key: "+", bubbles: true }));
    await el.updateComplete;
    expect(el.zoomed).toBe(false);
    await el.play(item("a"), 0);
    await el.updateComplete;
    const [a] = videos(el);
    frame()?.focus();
    frame()?.dispatchEvent(new KeyboardEvent("keydown", { key: "+", bubbles: true, composed: true }));
    await el.updateComplete;
    expect(el.zoomed).toBe(true);
    // The transform is on the layer holding both videos. A drag's picture is over the layer, not
    // in it: it takes the transform from ZOOM_VAR for its picture, and its time stays its size.
    const transform = el.renderRoot.querySelector<HTMLElement>(".zoom")?.style.transform;
    expect(transform).toContain("scale(1.2500)");
    expect(frame()?.style.getPropertyValue(ZOOM_VAR)).toBe(transform);
    expect(el.renderRoot.querySelector('.zoom slot[name="over"]')).toBeNull();
    expect(el.renderRoot.querySelector('.frame > slot[name="over"]')).not.toBeNull();
    const pill = el.renderRoot.querySelector(".zoom-pill");
    expect(pill?.textContent).toContain("1.3×");
    const reset = el.renderRoot.querySelector<HTMLButtonElement>(".zoom-pill button");
    expect(reset?.title).toBe("Reset zoom");
    reset?.focus();
    reset?.click();
    await el.updateComplete;
    await el.updateComplete;
    expect(el.zoomed).toBe(false);
    expect(frame()?.style.getPropertyValue(ZOOM_VAR)).toBe("none");
    expect(el.renderRoot.querySelector(".zoom-pill")).toBeNull();
    // Stopping forgets the zoom.
    a.dispatchEvent(new KeyboardEvent("keydown", { key: "+", bubbles: true, composed: true }));
    await el.updateComplete;
    el.stop();
    await el.updateComplete;
    expect(el.zoomed).toBe(false);
  });

  it("draws its own chrome: number, name, state, Sound and Full screen", async () => {
    const el = await mount("rv-player");
    el.cameraName = "Front Yard";
    el.number = 2;
    el.poster = { url: "/thumb/1", caption: "20:58 Person · 1:25" };
    await el.updateComplete;
    const requests = collect(el, "rv-play-request");
    // Idle: the chosen event's picture, what it is, and one Play.
    expect(el.renderRoot.querySelector<HTMLImageElement>("img.poster")?.getAttribute("src")).toBe("/thumb/1");
    expect(el.renderRoot.querySelector(".caption")?.textContent).toBe("20:58 Person · 1:25");
    expect(el.renderRoot.querySelector(".empty")).toBeNull();
    el.renderRoot.querySelector<HTMLButtonElement>(".big-play")?.click();
    expect(requests).toHaveLength(1);
    expect(el.renderRoot.querySelector(".board-num")?.textContent).toBe("2");
    expect(el.renderRoot.querySelector(".name")?.textContent).toBe("Front Yard");
    // A start on its way (the page fetches the recording): "Starting" at once, the picture kept.
    el.starting = true;
    await el.updateComplete;
    expect(el.renderRoot.querySelector(".state")?.textContent).toBe("Starting");
    expect(el.renderRoot.querySelector(".big-play")).toBeNull();
    expect(el.renderRoot.querySelector("img.poster")).not.toBeNull();

    const button = (label: string) => el.renderRoot.querySelector<HTMLButtonElement>(`button[aria-label="${label}"]`);
    // Every button says what it does.
    for (const b of el.renderRoot.querySelectorAll<HTMLButtonElement>(".buttons button")) expect(b.title).not.toBe("");
    expect(el.muted).toBe(true);
    button("Sound on")?.click();
    await el.updateComplete;
    expect(el.muted).toBe(false);
    expect(button("Sound off")?.getAttribute("aria-pressed")).toBe("true");
    button("Sound off")?.click();
    expect(el.muted).toBe(true);
    // Full screen: the window from the top layer where the browser has none (happy-dom).
    button("Full screen")?.click();
    await el.updateComplete;
    expect(el.full).toBe(true);
    expect(button("Exit full screen")).not.toBeNull();
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    await el.updateComplete;
    expect(el.full).toBe(false);
  });

  it("plays and pauses with a press on the picture, and goes full screen with a double click", async () => {
    const el = await mount("rv-player");
    const frame = el.renderRoot.querySelector<HTMLElement>(".frame");
    const requests = collect(el, "rv-play-request");
    // Nothing loaded: a press asks the page to start.
    frame?.click();
    expect(requests).toHaveLength(1);
    await el.play(item("a"), 0);
    const [a] = videos(el);
    a.dispatchEvent(new Event("playing"));
    await el.updateComplete;
    const pause = vi.spyOn(a, "pause");
    frame?.click();
    expect(pause).toHaveBeenCalled();
    // A press on one of its buttons is the button's.
    pause.mockClear();
    el.renderRoot.querySelector<HTMLButtonElement>('button[aria-label="Sound on"]')?.click();
    expect(pause).not.toHaveBeenCalled();
    frame?.dispatchEvent(new MouseEvent("dblclick", { bubbles: true, composed: true }));
    await el.updateComplete;
    expect(el.full).toBe(true);
    el.exitFull();
  });

  it("fades its chrome while playing untouched, and brings it back on a move", async () => {
    vi.useFakeTimers();
    const el = await mount("rv-player");
    await el.play(item("a"), 0);
    const [a] = videos(el);
    a.dispatchEvent(new Event("playing"));
    await el.updateComplete;
    const frame = () => el.renderRoot.querySelector<HTMLElement>(".frame");
    expect(frame()?.classList.contains("quiet")).toBe(false);
    vi.advanceTimersByTime(CHROME_IDLE_MS + 10);
    await el.updateComplete;
    expect(frame()?.classList.contains("quiet")).toBe(true);
    frame()?.dispatchEvent(new PointerEvent("pointermove", { bubbles: true }));
    await el.updateComplete;
    expect(frame()?.classList.contains("quiet")).toBe(false);
    // Paused: it stays.
    a.dispatchEvent(new Event("pause"));
    await el.updateComplete;
    vi.advanceTimersByTime(CHROME_IDLE_MS + 10);
    await el.updateComplete;
    expect(frame()?.classList.contains("quiet")).toBe(false);
    expect(el.renderRoot.querySelector(".state")?.textContent).toBe("Paused");
  });

  it("says a note over the picture in two lines", () => {
    const host = document.createElement("div");
    render(noteLines("Fetching the recording from the doorbell: 12 of 40 s"), host);
    expect(host.querySelector(".what")?.textContent).toBe("Fetching the recording from the doorbell");
    expect(host.querySelector(".small")?.textContent).toBe("12 of 40 s");
    render(noteLines("Waiting"), host);
    expect(host.querySelector(".small")).toBeNull();
  });

  it("keeps a play() the browser refused, and tries again when asked", async () => {
    const el = await mount("rv-player");
    const play = vi.spyOn(HTMLMediaElement.prototype, "play");
    try {
      // Safari can refuse play() when a drag is let go; a dropped refusal leaves nothing shown.
      play.mockRejectedValueOnce(new DOMException("The request is not allowed", "NotAllowedError"));
      await el.play(item("a"));
      await Promise.resolve();
      await Promise.resolve();
      expect(el.lastRefusal?.name).toBe("NotAllowedError");
      expect(el.lastRefusal?.text).toBe("NotAllowedError: The request is not allowed");
      expect(el.paused).toBe(true);
      // Pressed again: it plays; refused again; or no answer while it waits for video.
      play.mockResolvedValueOnce(undefined);
      expect(await el.tryPlay(50)).toBeUndefined();
      play.mockRejectedValueOnce(new DOMException("interrupted", "AbortError"));
      expect(await el.tryPlay(50)).toBe("AbortError: interrupted");
      expect(el.lastRefusal?.name).toBe("AbortError");
      play.mockReturnValueOnce(new Promise<void>(() => undefined));
      expect(await el.tryPlay(20)).toBe("no answer");
    } finally {
      play.mockRestore();
    }
  });

  it("keeps picture-in-picture across the swap to the next file", async () => {
    const pip = fakePip();
    try {
      const el = await mount("rv-player");
      const changes = collect(el, "rv-pip");
      await el.play(item("a"));
      const [a, b] = videos(el);
      await el.togglePip();
      expect(pip.element()).toBe(a);
      expect(el.pip).toBe(true);
      expect(changes).toEqual([{ pip: true }]);
      // The end of the file: the window moves to the next one.
      await el.preload(item("b"));
      a.dispatchEvent(new Event("ended"));
      await el.updateComplete;
      expect(pip.element()).toBe(b);
      expect(el.pip).toBe(true);
      // Playing the preloaded file swaps back: the window follows.
      await el.preload(item("c"));
      await el.play(item("c"));
      expect(pip.element()).toBe(a);
      // A browser that will not move it closes it rather than show nothing.
      pip.refuse(true);
      await el.preload(item("d"));
      a.dispatchEvent(new Event("ended"));
      await el.updateComplete;
      await Promise.resolve();
      expect(pip.element()).toBeNull();
      expect(el.pip).toBe(false);
      // Out, and in again; gone, the window closes.
      pip.refuse(false);
      await el.togglePip();
      expect(pip.element()).toBe(b);
      await el.togglePip();
      expect(pip.element()).toBeNull();
      await el.togglePip();
      el.remove();
      expect(pip.element()).toBeNull();
    } finally {
      pip.restore();
    }
  });

  it("reports the end when nothing is preloaded, time while playing, and errors", async () => {
    const el = await mount("rv-player");
    const ended = collect(el, "rv-ended");
    const times = collect(el, "rv-time");
    const errors = collect(el, "rv-player-error");
    await el.play(item("a"), 30_000);
    const [a, b] = videos(el);
    a.dispatchEvent(new Event("loadedmetadata"));
    expect(a.currentTime).toBe(30);
    a.dispatchEvent(new Event("timeupdate"));
    expect((times[0] as { time: number }).time).toBe(T0 + 30_000);
    a.dispatchEvent(new Event("ended"));
    expect(ended).toEqual([{ segmentId: "a" }]);

    // A failing preload is forgotten quietly; a failing current file is reported.
    await el.preload(item("b"));
    b.dispatchEvent(new Event("error"));
    expect(el.preloaded).toBeUndefined();
    a.dispatchEvent(new Event("error"));
    expect(errors).toHaveLength(1);

    // Playing the preloaded file swaps instead of reloading.
    await el.preload(item("c"));
    await el.play(item("c"));
    expect(el.current?.segmentId).toBe("c");

    el.seek(5000);
    el.pause();
    el.resume();
    el.stop();
    expect(el.current).toBeUndefined();
    expect(el.time).toBeUndefined();
  });

  it("releases each recording once it holds it no more", async () => {
    const el = await mount("rv-player");
    const released: string[] = [];
    const held = (id: string) => ({ ...item(id), release: () => released.push(id) });
    await el.play(held("a"));
    await el.preload(held("b"));
    // A second source for the recording already preloaded is not needed.
    await el.preload(held("b"));
    expect(released).toEqual(["b"]);
    // Moving on to the preloaded one keeps both: the old one is still there.
    await el.play(held("b"));
    expect(released).toEqual(["b"]);
    // A new preload replaces the old recording; a new start replaces the current.
    await el.preload(held("c"));
    expect(released).toEqual(["b", "a"]);
    await el.play(held("d"));
    expect(released).toEqual(["b", "a", "b"]);
    const [a, b] = videos(el);
    // At the end the finished recording goes; stop lets go of the rest.
    (a.classList.contains("active") ? a : b).dispatchEvent(new Event("ended"));
    expect(released).toEqual(["b", "a", "b", "d"]);
    el.stop();
    expect(released).toEqual(["b", "a", "b", "d", "c"]);
  });
});

describe("rv-timeline", () => {
  const day: TimelineDay = {
    date: "2026-10-17",
    start: T0,
    end: T0 + DAY,
    now: T0 + 12 * HOUR,
    segments: [{ id: "1", start: T0 + HOUR, end: T0 + 2 * HOUR, triggers: [], ambiguous: false }],
    events: [],
    complete: false,
    events_error: null,
    hint_source: null,
    timing: {},
  };

  async function timeline(): Promise<RvTimeline> {
    const el = await mount("rv-timeline");
    el.style.display = "block";
    el.day = day;
    el.view = { start: T0, span: DAY };
    el.getBoundingClientRect = () => ({ width: 1000, left: 0 }) as DOMRect;
    const canvas = el.renderRoot.querySelector("canvas");
    if (canvas) canvas.getBoundingClientRect = () => ({ width: 1000, left: 0 }) as DOMRect;
    await el.updateComplete;
    return el;
  }

  // happy-dom ignores clientX/shiftKey in WheelEventInit: set them directly.
  const wheel = (init: WheelEventInit, clientX: number) => {
    const event = new WheelEvent("wheel", { ...init, bubbles: true, cancelable: true });
    Object.defineProperty(event, "clientX", { value: clientX });
    Object.defineProperty(event, "shiftKey", { value: init.shiftKey ?? false });
    Object.defineProperty(event, "ctrlKey", { value: init.ctrlKey ?? false });
    return event;
  };

  const pointer = (type: string, clientX: number, init: PointerEventInit = {}) =>
    new PointerEvent(type, { clientX, button: 0, pointerId: 1, pointerType: "mouse", bubbles: true, ...init });

  it("seeks on click and scrubs on drag", async () => {
    const el = await timeline();
    const canvas = el.renderRoot.querySelector("canvas");
    const seeks = collect(el, "rv-seek");
    const scrubs = collect(el, "rv-scrub");
    canvas?.dispatchEvent(pointer("pointerdown", 500));
    canvas?.dispatchEvent(pointer("pointerup", 501));
    expect(seeks).toEqual([{ time: T0 + 12 * HOUR + 86_400 }]);
    canvas?.dispatchEvent(pointer("pointerdown", 250));
    canvas?.dispatchEvent(pointer("pointermove", 260, { buttons: 1 }));
    canvas?.dispatchEvent(pointer("pointerup", 260));
    expect(scrubs).toHaveLength(1);
    expect((seeks[1] as { time: number }).time).toBe(T0 + 260 * 86_400);
  });

  it("zooms with the wheel and keys, pans with shift", async () => {
    const el = await timeline();
    const canvas = el.renderRoot.querySelector("canvas");
    const views = collect(el, "rv-view-change") as { view: { start: number; span: number } }[];
    canvas?.dispatchEvent(wheel({ deltaY: -100 }, 500));
    expect(views[0]?.view.span).toBe(6 * HOUR);
    el.view = views[0]?.view ?? el.view;
    await el.updateComplete;
    const before = el.view.start;
    canvas?.dispatchEvent(wheel({ deltaY: 100, shiftKey: true }, 500));
    expect(views[1]?.view.start).toBeGreaterThan(before);
    // Shown at once, before the parent passes the view back.
    expect(el.view).toEqual(views[1]?.view);
    canvas?.dispatchEvent(new KeyboardEvent("keydown", { key: "-", bubbles: true }));
    expect(views.at(-1)?.view.span).toBe(DAY);
    canvas?.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowLeft", bubbles: true }));
    canvas?.dispatchEvent(new KeyboardEvent("keydown", { key: "x", bubbles: true }));
    // At the widest level, zooming out changes nothing.
    el.view = { start: T0, span: DAY };
    const count = views.length;
    el.zoom(-1);
    expect(views).toHaveLength(count);
  });

  it("is a slider of the time for the keyboard: arrows move it, it plays once they rest", async () => {
    vi.useFakeTimers();
    const el = await timeline();
    el.cursor = T0 + HOUR + 30 * MINUTE;
    el.timeZone = "America/New_York";
    await el.updateComplete;
    const canvas = el.renderRoot.querySelector("canvas");
    const scrubs = collect(el, "rv-scrub") as { time: number }[];
    const seeks = collect(el, "rv-seek") as { time: number }[];
    const views = collect(el, "rv-view-change") as { view: { start: number; span: number } }[];
    const key = (k: string) => canvas?.dispatchEvent(new KeyboardEvent("keydown", { key: k, bubbles: true, cancelable: true }));
    // A whole day shown: half an hour a key.
    expect(keyStep(DAY)).toBe(30 * MINUTE);
    expect(keyStep(HOUR)).toBe(5 * MINUTE);
    key("ArrowRight");
    key("ArrowRight");
    expect(scrubs.map((s) => s.time)).toEqual([T0 + 2 * HOUR, T0 + 2 * HOUR + 30 * MINUTE]);
    expect(seeks).toHaveLength(0);
    vi.advanceTimersByTime(KEY_SEEK_MS);
    expect(seeks).toEqual([{ time: T0 + 2 * HOUR + 30 * MINUTE }]);
    // A screen reader hears the time and whether it was recorded.
    el.cursor = T0 + 90 * MINUTE;
    await el.updateComplete;
    expect(canvas?.getAttribute("aria-valuetext")).toBe("01:30, recorded");
    key("PageUp");
    await el.updateComplete;
    expect(canvas?.getAttribute("aria-valuetext")).toBe("04:30:00, nothing recorded");
    // Home and End: the day's start, and now (nothing is recorded after it).
    key("End");
    expect(scrubs.at(-1)?.time).toBe(T0 + 12 * HOUR);
    key("Home");
    expect(scrubs.at(-1)?.time).toBe(T0);
    key("ArrowLeft"); // not before the day
    expect(scrubs.at(-1)?.time).toBe(T0);
    // Enter plays at once.
    key("Enter");
    expect(seeks.at(-1)).toEqual({ time: T0 });
    // Zoomed in, the view follows the time out of it.
    el.view = { start: T0, span: HOUR };
    el.cursor = T0 + 55 * MINUTE;
    await el.updateComplete;
    key("ArrowRight");
    expect(views.at(-1)?.view).toEqual({ start: T0 + 30 * MINUTE, span: HOUR });
    vi.useRealTimers();
  });

  describe("centred (the play point in the middle, the strip dragged)", () => {
    /** An hour shown, the play time at 01:30: 3.6 s a pixel, 01:30 at x 500. */
    async function centred(): Promise<RvTimeline> {
      const el = await timeline();
      el.centred = true;
      el.view = { start: T0, span: HOUR };
      el.cursor = T0 + 90 * MINUTE;
      await el.updateComplete;
      return el;
    }

    it("keeps the play time in the middle as it plays", async () => {
      const el = await centred();
      expect(el.timeAt(500)).toBe(T0 + 90 * MINUTE);
      el.cursor = T0 + 100 * MINUTE;
      await el.updateComplete;
      expect(el.timeAt(500)).toBe(T0 + 100 * MINUTE);
      expect(el.timeAt(0)).toBe(T0 + 70 * MINUTE);
    });

    it("drags the strip: the time under the play point moves the other way, and plays on release", async () => {
      const el = await centred();
      const canvas = el.renderRoot.querySelector("canvas");
      const scrubs = collect(el, "rv-scrub") as { time: number }[];
      const seeks = collect(el, "rv-seek") as { time: number }[];
      const hovers = collect(el, "rv-hover") as { time: number; x: number }[];
      vi.useFakeTimers();
      // Pressed anywhere: the strip, not the time under the pointer.
      canvas?.dispatchEvent(pointer("pointerdown", 800));
      // 100 px left: the strip goes left, 6 minutes later come under the play point.
      canvas?.dispatchEvent(pointer("pointermove", 700, { buttons: 1 }));
      expect(scrubs.at(-1)?.time).toBe(T0 + 96 * MINUTE);
      await el.updateComplete;
      expect(el.timeAt(500)).toBe(T0 + 96 * MINUTE);
      // 200 px right of where it was pressed: 12 minutes earlier.
      canvas?.dispatchEvent(pointer("pointermove", 1000, { buttons: 1 }));
      expect(scrubs.at(-1)?.time).toBe(T0 + 78 * MINUTE);
      // The hover box sits over the play point.
      vi.advanceTimersByTime(HOVER_DEBOUNCE_MS);
      expect(hovers.at(-1)).toEqual({ time: T0 + 78 * MINUTE, x: 500 });
      vi.useRealTimers();
      canvas?.dispatchEvent(pointer("pointerup", 1000));
      expect(seeks).toEqual([{ time: T0 + 78 * MINUTE }]);
      // Let go: it stays in the middle until the play time gets there, not back at 01:30.
      await el.updateComplete;
      expect(el.timeAt(500)).toBe(T0 + 78 * MINUTE);
      el.cursor = T0 + 78 * MINUTE + 500;
      await el.updateComplete;
      expect(el.timeAt(500)).toBe(T0 + 78 * MINUTE + 500);
    });

    it("plays from a spot clicked, and keeps the time within the day and before now", async () => {
      const el = await centred();
      const canvas = el.renderRoot.querySelector("canvas");
      const seeks = collect(el, "rv-seek") as { time: number }[];
      const scrubs = collect(el, "rv-scrub") as { time: number }[];
      // A click on an event 100 px right of the middle: plays from there.
      canvas?.dispatchEvent(pointer("pointerdown", 600));
      canvas?.dispatchEvent(pointer("pointerup", 601));
      expect(seeks).toEqual([{ time: T0 + 96 * MINUTE + 3_600 }]);
      // Dragged far past the day's start: it stops at the start.
      el.cursor = T0 + 10 * MINUTE;
      await el.updateComplete;
      canvas?.dispatchEvent(pointer("pointerdown", 100));
      canvas?.dispatchEvent(pointer("pointermove", 900, { buttons: 1 }));
      expect(scrubs.at(-1)?.time).toBe(T0);
      canvas?.dispatchEvent(pointer("pointerup", 900));
      // And past now (12:00 on this day): it stops at now.
      el.cursor = T0 + 12 * HOUR - MINUTE;
      await el.updateComplete;
      canvas?.dispatchEvent(pointer("pointerdown", 900));
      canvas?.dispatchEvent(pointer("pointermove", 100, { buttons: 1 }));
      expect(scrubs.at(-1)?.time).toBe(T0 + 12 * HOUR);
      canvas?.dispatchEvent(pointer("pointerup", 100));
    });

    it("zooms around the middle, and moves the time with a sideways wheel", async () => {
      vi.useFakeTimers();
      const el = await centred();
      const canvas = el.renderRoot.querySelector("canvas");
      const views = collect(el, "rv-view-change") as { view: { start: number; span: number } }[];
      const scrubs = collect(el, "rv-scrub") as { time: number }[];
      const seeks = collect(el, "rv-seek") as { time: number }[];
      // Zoomed in with the wheel at the right edge: still 01:30 in the middle.
      canvas?.dispatchEvent(wheel({ deltaY: -100 }, 950));
      expect(views.at(-1)?.view).toEqual({ start: T0 + 90 * MINUTE - 7.5 * MINUTE, span: 15 * MINUTE });
      el.view = views.at(-1)?.view ?? el.view;
      await el.updateComplete;
      expect(el.timeAt(500)).toBe(T0 + 90 * MINUTE);
      // A trackpad's sideways swipe of 100 px: 1.5 minutes on, then it plays from there.
      canvas?.dispatchEvent(wheel({ deltaX: 100 }, 500));
      expect(scrubs.at(-1)?.time).toBe(T0 + 91.5 * MINUTE);
      vi.advanceTimersByTime(KEY_SEEK_MS);
      expect(seeks).toEqual([{ time: T0 + 91.5 * MINUTE }]);
      vi.useRealTimers();
    });

    it("zooms with two fingers around the middle", async () => {
      const el = await centred();
      const canvas = el.renderRoot.querySelector("canvas");
      const views = collect(el, "rv-view-change") as { view: { start: number; span: number } }[];
      const touch = (type: string, pointerId: number, x: number) =>
        canvas?.dispatchEvent(pointer(type, x, { pointerId, pointerType: "touch" }));
      touch("pointerdown", 1, 200);
      touch("pointerdown", 2, 300);
      touch("pointermove", 1, 100);
      touch("pointermove", 2, 500);
      // Four times closer in, wherever the fingers are: the middle stays.
      expect(views.at(-1)?.view).toEqual({ start: T0 + 90 * MINUTE - 7.5 * MINUTE, span: 15 * MINUTE });
      touch("pointerup", 1, 100);
      touch("pointerup", 2, 500);
    });
  });

  it("pinches to zoom and slides two fingers to pan; one finger still scrubs", async () => {
    const el = await timeline();
    const canvas = el.renderRoot.querySelector("canvas");
    const views = collect(el, "rv-view-change") as { view: { start: number; span: number } }[];
    const seeks = collect(el, "rv-seek");
    const touch = (type: string, pointerId: number, x: number) =>
      canvas?.dispatchEvent(pointer(type, x, { pointerId, pointerType: "touch" }));
    // Two fingers 100 px apart around 12:00 spread to 400 px: four times closer in.
    touch("pointerdown", 1, 450);
    touch("pointerdown", 2, 550);
    touch("pointermove", 1, 300);
    touch("pointermove", 2, 700);
    expect(views.at(-1)?.view).toEqual({ start: T0 + 9 * HOUR, span: 6 * HOUR });
    expect(el.timeAt(500)).toBe(T0 + 12 * HOUR); // still between the fingers
    // Both fingers 100 px right: the view follows them.
    touch("pointermove", 1, 400);
    touch("pointermove", 2, 800);
    expect(el.view.span).toBe(6 * HOUR);
    expect(el.timeAt(600)).toBeCloseTo(T0 + 12 * HOUR, -1);
    // Lifting ends it: no seek, and the finger left does not scrub.
    const scrubs = collect(el, "rv-scrub");
    touch("pointerup", 1, 400);
    touch("pointermove", 2, 900);
    touch("pointerup", 2, 900);
    expect(seeks).toEqual([]);
    expect(scrubs).toEqual([]);
    // No closer than 5 minutes, no wider than the day.
    touch("pointerdown", 1, 480);
    touch("pointerdown", 2, 520);
    touch("pointermove", 2, 5000);
    expect(el.view.span).toBe(5 * MINUTE);
    touch("pointerup", 1, 480);
    touch("pointerup", 2, 5000);
    // Fingers almost on top of each other only pan: their distance says too little.
    touch("pointerdown", 1, 495);
    touch("pointerdown", 2, 505);
    touch("pointermove", 2, 515);
    expect(el.view.span).toBe(5 * MINUTE);
    touch("pointerup", 1, 495);
    touch("pointerup", 2, 515);
    el.view = { start: T0 + 6 * HOUR, span: 6 * HOUR };
    touch("pointerdown", 1, 0);
    touch("pointerdown", 2, 1000);
    touch("pointermove", 2, 30);
    expect(el.view).toEqual({ start: T0, span: DAY });
    touch("pointerup", 1, 0);
    touch("pointerup", 2, 30);
    // One finger scrubs; a second finger ends the scrub where it was.
    touch("pointerdown", 3, 200);
    touch("pointermove", 3, 260);
    expect(scrubs).toHaveLength(1);
    touch("pointerdown", 4, 600);
    expect(seeks).toEqual([{ time: T0 + 260 * 86_400 }]);
    // The browser takes the gesture (a page scroll): all forgotten.
    canvas?.dispatchEvent(pointer("pointercancel", 600, { pointerId: 4, pointerType: "touch" }));
    canvas?.dispatchEvent(pointer("pointercancel", 260, { pointerId: 3, pointerType: "touch" }));
    touch("pointerdown", 5, 100);
    touch("pointerup", 5, 100);
    expect(seeks).toHaveLength(2);
    // A finger whose lift was never told of is forgotten when a new gesture starts.
    touch("pointerdown", 6, 300);
    canvas?.dispatchEvent(pointer("pointerdown", 400, { pointerId: 7, pointerType: "touch", isPrimary: true }));
    canvas?.dispatchEvent(pointer("pointerup", 400, { pointerId: 7, pointerType: "touch", isPrimary: true }));
    expect(seeks).toHaveLength(3); // a tap, not half of a pinch
  });

  it("keeps two fingers on the timeline from the page: no scroll or zoom takes the pinch", async () => {
    const el = await timeline();
    const canvas = el.renderRoot.querySelector("canvas");
    const send = (type: string, touches: number) => {
      const event = new Event(type, { bubbles: true, cancelable: true });
      if (touches) Object.defineProperty(event, "targetTouches", { value: { length: touches } });
      canvas?.dispatchEvent(event);
      return event.defaultPrevented;
    };
    // One finger: the page may still scroll up and down.
    expect(send("touchstart", 1)).toBe(false);
    expect(send("touchmove", 1)).toBe(false);
    // Two: the timeline's pinch, whichever way the fingers move.
    expect(send("touchstart", 2)).toBe(true);
    expect(send("touchmove", 2)).toBe(true);
    // WebKit's page zoom (no touch list): the timeline's too.
    expect(send("gesturestart", 0)).toBe(true);
  });

  it("zooms smoothly with a trackpad pinch, around the pointer", async () => {
    const el = await timeline();
    const canvas = el.renderRoot.querySelector("canvas");
    const views = collect(el, "rv-view-change") as { view: { start: number; span: number } }[];
    canvas?.dispatchEvent(wheel({ deltaY: -100, ctrlKey: true }, 250));
    expect(views[0]?.view.span).toBeCloseTo(DAY * Math.exp(-1));
    expect(el.timeAt(250)).toBeCloseTo(T0 + 6 * HOUR, -1);
    // Each step builds on the last (the view is shown before the parent passes it back).
    canvas?.dispatchEvent(wheel({ deltaY: -100, ctrlKey: true }, 250));
    expect(views[1]?.view.span).toBeCloseTo(DAY * Math.exp(-2));
    // The zoom buttons step from there to the next level.
    el.zoom(1);
    expect(views.at(-1)?.view.span).toBe(HOUR);
  });

  it("asks for a hover thumbnail after the pointer rests", async () => {
    vi.useFakeTimers();
    const el = await timeline();
    const canvas = el.renderRoot.querySelector("canvas");
    const hovers = collect(el, "rv-hover");
    const ends = collect(el, "rv-hover-end");
    canvas?.dispatchEvent(pointer("pointermove", 100));
    canvas?.dispatchEvent(pointer("pointermove", 120));
    vi.advanceTimersByTime(HOVER_DEBOUNCE_MS - 1);
    expect(hovers).toHaveLength(0);
    vi.advanceTimersByTime(1);
    expect(hovers).toEqual([{ time: T0 + 120 * 86_400, x: 120 }]);
    canvas?.dispatchEvent(pointer("pointerleave", 120));
    expect(ends).toHaveLength(1);
    expect(el.timeAt(0)).toBe(T0);
  });
});

describe("rv-calendar", () => {
  it("shows recording days, picks days and moves months", async () => {
    const el = await mount("rv-calendar");
    el.year = 2026;
    el.month = 10;
    el.days = new Set([1, 17]);
    el.today = "2026-10-17";
    el.selected = "2026-10-17";
    el.firstDay = 0;
    await el.updateComplete;
    const days = [...el.renderRoot.querySelectorAll<HTMLButtonElement>("button.day")];
    expect(days).toHaveLength(31);
    expect(days.filter((d) => d.querySelector(".dot"))).toHaveLength(2);
    expect(days[17]?.disabled).toBe(true); // the 18th is in the future
    const picked = collect(el, "rv-day");
    days[0]?.click();
    expect(picked).toEqual([{ date: "2026-10-01" }]);
    const months = collect(el, "rv-month");
    el.renderRoot.querySelector<HTMLButtonElement>('[aria-label="Previous month"]')?.click();
    expect(months).toEqual([{ year: 2026, month: 9 }]);
    const next = el.renderRoot.querySelector<HTMLButtonElement>('[aria-label="Next month"]');
    expect(next?.disabled).toBe(true);
    el.loading = true;
    await el.updateComplete;
    expect(el.renderRoot.textContent).toContain("…");
  });

  it("is one keyboard stop: arrows move by day and week, Page keys by month", async () => {
    const el = await mount("rv-calendar");
    el.year = 2026;
    el.month = 10;
    el.days = new Set([17]);
    el.today = "2026-10-17";
    el.selected = "2026-10-14";
    el.firstDay = 0;
    await el.updateComplete;
    const stops = () =>
      [...el.renderRoot.querySelectorAll<HTMLButtonElement>("button.day")].filter((d) => d.tabIndex === 0).map((d) => d.dataset.day);
    const focused = () => (el.renderRoot as ShadowRoot).activeElement?.getAttribute("data-day");
    const key = (k: string) => {
      ((el.renderRoot as ShadowRoot).activeElement ?? el.renderRoot.querySelector('button[tabindex="0"]'))?.dispatchEvent(
        new KeyboardEvent("keydown", { key: k, bubbles: true, cancelable: true }),
      );
      return el.updateComplete;
    };
    // The chosen day is the one stop, named in words, rows of weeks around it.
    expect(stops()).toEqual(["14"]);
    const day = (n: number) => el.renderRoot.querySelector(`button[data-day="${String(n)}"]`);
    expect(day(14)?.getAttribute("aria-selected")).toBe("true");
    expect(day(17)?.getAttribute("aria-label")).toBe("Saturday, October 17, has recordings");
    expect(day(17)?.getAttribute("aria-current")).toBe("date");
    expect(el.renderRoot.querySelectorAll('[role="row"]')).toHaveLength(6); // the names, then 5 weeks
    await key("ArrowRight");
    expect(focused()).toBe("15");
    expect(stops()).toEqual(["15"]);
    await key("ArrowUp");
    expect(focused()).toBe("8");
    await key("Home");
    expect(focused()).toBe("4"); // Sunday
    await key("End");
    expect(focused()).toBe("10");
    await key("ArrowDown");
    await key("ArrowDown");
    expect(focused()).toBe("17");
    await key("ArrowRight"); // tomorrow: nothing recorded yet
    expect(focused()).toBe("17");
    // Page Up: the same day of the month before, once it shows.
    const months = collect(el, "rv-month");
    await key("PageUp");
    expect(months).toEqual([{ year: 2026, month: 9 }]);
    el.month = 9;
    await el.updateComplete;
    expect(focused()).toBe("17");
    // Before the 1st: the month before that.
    await key("Home"); // Sunday the 13th
    await key("ArrowUp");
    await key("ArrowUp");
    await key("ArrowLeft");
    expect(months.at(-1)).toEqual({ year: 2026, month: 8 });
  });
});

describe("rv-event-list", () => {
  const events: TimelineEvent[] = Array.from({ length: PAGE + 5 }, (_, i) => ({
    start: T0 + i * MINUTE,
    end: T0 + i * MINUTE + 20_000,
    types: i % 2 ? ["PERSON", "MOTION"] : ["ANIMAL"],
    segment: null,
    ambiguous: i === 0,
  }));

  it("lists newest first, asks for thumbnails, picks and pages", async () => {
    const el: RvEventList = await mount("rv-event-list");
    const needed = collect(el, "rv-thumbs-needed") as { times: number[] }[];
    el.events = events;
    el.thumbs = new Map([[events[PAGE + 4]?.start ?? 0, "/thumb/x"]]);
    await el.updateComplete;
    const cards = [...el.renderRoot.querySelectorAll<HTMLButtonElement>("button.row")];
    expect(cards).toHaveLength(PAGE);
    expect(cards[0]?.querySelector("img")?.getAttribute("src")).toBe("/thumb/x");
    // A timetable row: the time (seconds smaller), what was seen and how long.
    expect(cards[0]?.querySelector(".t")?.textContent).toMatch(/^\d\d:\d\d:\d\d$/);
    expect(cards[0]?.querySelector(".label")?.textContent).toBe("Animal");
    expect(cards[1]?.querySelector(".label")?.textContent).toBe("Person");
    expect(cards[0]?.querySelector(".meta")?.textContent.trim()).toBe("0:20");
    expect(needed.at(-1)?.times).toHaveLength(PAGE - 1);
    const picks = collect(el, "rv-pick") as { event: TimelineEvent }[];
    cards[0]?.click();
    expect(picks[0]?.event.start).toBe(events[PAGE + 4]?.start);
    el.renderRoot.querySelector<HTMLButtonElement>("button.more")?.click();
    await el.updateComplete;
    expect(el.renderRoot.querySelectorAll("button.row")).toHaveLength(PAGE + 5);
    // The event playing is marked.
    el.current = (events[0]?.start ?? 0) + 5_000;
    await el.updateComplete;
    const playing = el.renderRoot.querySelector<HTMLButtonElement>("button.row.active");
    expect(playing?.getAttribute("aria-current")).toBe("true");
    // Selected until a recording is loaded there.
    expect(playing?.textContent).toContain("Selected");
    el.playing = true;
    await el.updateComplete;
    expect(el.renderRoot.querySelector("button.row.active")?.textContent).toContain("Playing");
    expect(el.renderRoot.textContent).toContain("time ±1 h");
    el.events = [];
    await el.updateComplete;
    expect(el.renderRoot.textContent).toContain("No events");
  });

  it("renders again on a cursor move only when the marked event changes", async () => {
    const el: RvEventList = await mount("rv-event-list");
    el.events = events;
    el.current = (events[PAGE + 3]?.start ?? 0) + 1_000;
    await el.updateComplete;
    const render = vi.spyOn(el as unknown as { render: () => unknown }, "render");
    // Dragging within the event marks nothing new.
    el.current = (events[PAGE + 3]?.start ?? 0) + 9_000;
    await el.updateComplete;
    el.current = (events[PAGE + 3]?.start ?? 0) + 15_000;
    await el.updateComplete;
    expect(render).not.toHaveBeenCalled();
    // Past its end (none marked), then along the gap: once.
    el.current = (events[PAGE + 3]?.start ?? 0) + 30_000;
    await el.updateComplete;
    el.current = (events[PAGE + 3]?.start ?? 0) + 40_000;
    await el.updateComplete;
    expect(render).toHaveBeenCalledTimes(1);
    el.current = (events[PAGE + 4]?.start ?? 0) + 1_000;
    await el.updateComplete;
    expect(render).toHaveBeenCalledTimes(2);
    expect(el.renderRoot.querySelector("button.row.active")?.textContent).toContain(
      formatClock(events[PAGE + 4]?.start ?? 0, undefined, true).slice(0, -3),
    );
  });
});
