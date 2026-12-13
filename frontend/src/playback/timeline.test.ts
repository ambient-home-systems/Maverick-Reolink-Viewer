import { afterEach, describe, expect, it, vi } from "vitest";

import type { TimelineDay } from "../types";
import "./timeline";
import {
  GLIDE_MS,
  HOVER_DEBOUNCE_MS,
  KEY_SEEK_MS,
  ZOOM_ANIMATION_MS,
  eventReadout,
  pictogramX,
  flagX,
  isDark,
  keyStep,
  nowLabelAt,
  type RvTimeline,
} from "./timeline";
import { DAY, HOUR, MINUTE, ZOOM_LEVELS, centreOn, clampView, follow, timeToX } from "./timeline-math";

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

  /** A day gone by: zoomed, its view may reach the day's end (today's stops a little past now). */
  const past: TimelineDay = { ...day, now: T0 + DAY + HOUR };

  async function timeline(shown: TimelineDay = day): Promise<RvTimeline> {
    const el = await mount("rv-timeline");
    el.style.display = "block";
    el.day = shown;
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
    Object.defineProperty(event, "metaKey", { value: init.metaKey ?? false });
    return event;
  };

  const pointer = (type: string, clientX: number, init: PointerEventInit = {}) =>
    new PointerEvent(type, { clientX, button: 0, pointerId: 1, pointerType: "mouse", bubbles: true, ...init });

  it("seeks on click and scrubs on drag", async () => {
    const el = await timeline();
    const canvas = el.renderRoot.querySelector("canvas");
    const seeks = collect(el, "rv-seek");
    const scrubs = collect(el, "rv-scrub") as { time: number }[];
    canvas?.dispatchEvent(pointer("pointerdown", 400));
    canvas?.dispatchEvent(pointer("pointerup", 401));
    expect(seeks).toEqual([{ time: T0 + 401 * 86_400 }]);
    canvas?.dispatchEvent(pointer("pointerdown", 250));
    canvas?.dispatchEvent(pointer("pointermove", 260, { buttons: 1 }));
    canvas?.dispatchEvent(pointer("pointerup", 260));
    expect(scrubs).toHaveLength(1);
    expect((seeks[1] as { time: number }).time).toBe(T0 + 260 * 86_400);
    // Dragged past now (12:00): the scrub stops at now.
    canvas?.dispatchEvent(pointer("pointerdown", 450));
    canvas?.dispatchEvent(pointer("pointermove", 800, { buttons: 1 }));
    expect(scrubs.at(-1)?.time).toBe(T0 + 12 * HOUR);
    canvas?.dispatchEvent(pointer("pointerup", 800));
    expect(seeks.at(-1)).toEqual({ time: T0 + 12 * HOUR });
  });

  it("does nothing after now: no seek, no readout, the default pointer", async () => {
    const el = await timeline();
    const canvas = el.renderRoot.querySelector("canvas");
    const seeks = collect(el, "rv-seek");
    const scrubs = collect(el, "rv-scrub");
    const readout = el.renderRoot.querySelector<HTMLElement>(".readout");
    const guide = el.renderRoot.querySelector<HTMLElement>(".guide");
    el.timeZone = "UTC";
    // Before now: the time in the label row, and a line in the lanes.
    canvas?.dispatchEvent(pointer("pointermove", 75));
    expect(readout?.hidden).toBe(false);
    expect(readout?.textContent).toBe("05:48:00");
    expect(guide?.hidden).toBe(false);
    expect(guide?.style.transform).toBe("translateX(75px)");
    expect(canvas?.style.cursor).toBe("");
    canvas?.dispatchEvent(pointer("pointermove", 150));
    expect(readout?.textContent).toBe("07:36:00 · no recording");
    // After now: none of it.
    canvas?.dispatchEvent(pointer("pointermove", 700));
    expect(readout?.hidden).toBe(true);
    expect(guide?.hidden).toBe(true);
    expect(canvas?.style.cursor).toBe("default");
    canvas?.dispatchEvent(pointer("pointerdown", 700));
    canvas?.dispatchEvent(pointer("pointermove", 720, { buttons: 1 }));
    canvas?.dispatchEvent(pointer("pointerup", 720));
    expect(seeks).toEqual([]);
    expect(scrubs).toEqual([]);
    // Leaving the strip takes the readout away.
    canvas?.dispatchEvent(pointer("pointermove", 75));
    canvas?.dispatchEvent(pointer("pointerleave", 75));
    expect(readout?.hidden).toBe(true);
  });

  it("keeps the readout inside the strip", async () => {
    const el = await timeline();
    el.timeZone = "UTC";
    el.view = { start: T0, span: HOUR };
    await el.updateComplete;
    const canvas = el.renderRoot.querySelector("canvas");
    const readout = el.renderRoot.querySelector<HTMLElement>(".readout");
    const left = () => Number(/translateX\((-?\d+)px\)/.exec(readout?.style.transform ?? "")?.[1]);
    canvas?.dispatchEvent(pointer("pointermove", 1));
    expect(left()).toBe(0);
    canvas?.dispatchEvent(pointer("pointermove", 999));
    // Its width is measured on the canvas (here a guess: 7 px a character); the zoom is the page's.
    const width = (readout?.textContent.length ?? 0) * 7 + 16;
    expect(left()).toBe(Math.round(1000 - width));
  });

  it("draws nothing to read before the day has loaded", async () => {
    const el = await timeline();
    el.day = undefined;
    el.cursor = T0;
    await el.updateComplete;
    const canvas = el.renderRoot.querySelector("canvas");
    const seeks = collect(el, "rv-seek");
    canvas?.dispatchEvent(pointer("pointermove", 100));
    expect(el.renderRoot.querySelector<HTMLElement>(".readout")?.hidden).toBe(true);
    canvas?.dispatchEvent(pointer("pointerdown", 100));
    canvas?.dispatchEvent(pointer("pointerup", 100));
    expect(seeks).toEqual([]);
  });

  it("eases a zoom step over 120 ms, so the eye keeps its place; at once with reduced motion", async () => {
    const el = await timeline();
    let now = 1_000;
    vi.spyOn(performance, "now").mockImplementation(() => now);
    // From the whole day to 6 hours around 06:00 (a quarter of the way along).
    el.zoom(1, T0 + 6 * HOUR);
    expect(el.view).toEqual({ start: T0 + 4.5 * HOUR, span: 6 * HOUR });
    expect(el.timeAt(1000)).toBe(T0 + DAY); // drawn from where it was
    now += ZOOM_ANIMATION_MS / 2;
    expect(el.timeAt(1000)).toBeLessThan(T0 + DAY);
    expect(el.timeAt(1000)).toBeGreaterThan(T0 + 10.5 * HOUR);
    expect(el.timeAt(250)).toBeCloseTo(T0 + 6 * HOUR, -1); // the anchor stays put
    now += ZOOM_ANIMATION_MS;
    expect(el.timeAt(1000)).toBe(T0 + 10.5 * HOUR);
    vi.spyOn(window, "matchMedia").mockReturnValue({ matches: true } as MediaQueryList);
    el.zoom(-1, T0 + 6 * HOUR);
    expect(el.timeAt(1000)).toBe(T0 + DAY);
    vi.restoreAllMocks();
  });

  it("tells a dark ground from a light one", () => {
    expect(isDark("#0e1530")).toBe(true);
    expect(isDark("#f4f4f1")).toBe(false);
    expect(isDark("rgb(14, 21, 48)")).toBe(true);
    expect(isDark("")).toBe(false);
  });

  it("zooms with its buttons and keys, pans with shift, and leaves a plain wheel to the page", async () => {
    const el = await timeline();
    const canvas = el.renderRoot.querySelector("canvas");
    const views = collect(el, "rv-view-change") as { view: { start: number; span: number } }[];
    // A plain wheel up or down scrolls the page past the strip.
    const plain = wheel({ deltaY: -100 }, 500);
    canvas?.dispatchEvent(plain);
    expect(plain.defaultPrevented).toBe(false);
    expect(views).toHaveLength(0);
    const button = (label: string) => el.renderRoot.querySelector<HTMLButtonElement>(`.zoom button[aria-label="${label}"]`);
    // The widest level: nothing wider.
    expect(button("Zoom out")?.disabled).toBe(true);
    expect(el.renderRoot.querySelector(".zoom .span")?.textContent).toBe("24 h");
    expect(el.renderRoot.querySelector(".zoom .span")?.getAttribute("title")).toBe("Showing 24 hours");
    el.cursor = T0 + 6 * HOUR;
    button("Zoom in")?.click();
    expect(views[0]?.view).toEqual({ start: T0 + 6 * HOUR - 1.5 * HOUR, span: 6 * HOUR });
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
    // Today, at now: neither an arrow nor a page goes past it.
    key("End");
    key("ArrowRight");
    expect(scrubs.at(-1)?.time).toBe(T0 + 12 * HOUR);
    key("ArrowUp");
    expect(scrubs.at(-1)?.time).toBe(T0 + 12 * HOUR);
    key("PageUp");
    expect(scrubs.at(-1)?.time).toBe(T0 + 12 * HOUR);
    key("Home");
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
      // Near the day's start the view stays within the day (00:00 to 01:00),
      // the playhead off the middle: a drag moves the playhead itself.
      el.cursor = T0 + 10 * MINUTE;
      await el.updateComplete;
      expect(el.timeAt(0)).toBe(T0);
      canvas?.dispatchEvent(pointer("pointerdown", 100));
      canvas?.dispatchEvent(pointer("pointermove", 900, { buttons: 1 }));
      expect(scrubs.at(-1)?.time).toBe(T0 + 54 * MINUTE);
      canvas?.dispatchEvent(pointer("pointerup", 900));
      // In the middle, the strip: dragged far right, it stops at the day's start.
      el.cursor = T0 + 3 * HOUR;
      await el.updateComplete;
      canvas?.dispatchEvent(pointer("pointerdown", 100));
      canvas?.dispatchEvent(pointer("pointermove", 900, { buttons: 1 }));
      canvas?.dispatchEvent(pointer("pointermove", 1000, { buttons: 1 }));
      expect(scrubs.at(-1)?.time).toBe(T0 + 3 * HOUR - 54 * MINUTE);
      canvas?.dispatchEvent(pointer("pointerup", 1000));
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
      // Zoomed in: still 01:30 in the middle.
      el.zoom(1, T0 + 2 * HOUR);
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
    const el = await timeline(past);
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

  it("zooms smoothly with a trackpad pinch or Ctrl or ⌘ and the wheel, around the pointer", async () => {
    const el = await timeline(past);
    const canvas = el.renderRoot.querySelector("canvas");
    const views = collect(el, "rv-view-change") as { view: { start: number; span: number } }[];
    const pinch = wheel({ deltaY: -40, ctrlKey: true }, 250);
    canvas?.dispatchEvent(pinch);
    expect(pinch.defaultPrevented).toBe(true);
    expect(views[0]?.view.span).toBeCloseTo(DAY * Math.exp(-0.4));
    expect(el.timeAt(250)).toBeCloseTo(T0 + 6 * HOUR, -1);
    // Each step builds on the last (the view is shown before the parent passes it back);
    // a mouse wheel's notch with ⌘ goes no further than 50 of a pinch.
    canvas?.dispatchEvent(wheel({ deltaY: -120, metaKey: true }, 250));
    expect(views[1]?.view.span).toBeCloseTo(DAY * Math.exp(-0.9));
    // The zoom buttons step from there to the next level.
    el.zoom(1);
    expect(views.at(-1)?.view.span).toBe(6 * HOUR);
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

  it("names the event under the pointer, and says the event the time is in", async () => {
    const el = await timeline();
    // T0 is this day's midnight there.
    el.timeZone = "America/New_York";
    el.events = [{ start: T0 + 2 * HOUR, end: T0 + 2 * HOUR + 30_000, types: ["PERSON"], new: false, segment: null, ambiguous: false }];
    await el.updateComplete;
    const canvas = el.renderRoot.querySelector("canvas");
    const readout = el.renderRoot.querySelector<HTMLElement>(".readout");
    // Over its mark in the event lane (x 83 is 02:00 on a 1000 px day).
    canvas?.dispatchEvent(pointer("pointermove", 84, { clientY: 80 }));
    expect(readout?.textContent).toBe("02:00 · Person · 0:30");
    // Above it, in the recording lane: the time.
    canvas?.dispatchEvent(pointer("pointermove", 84, { clientY: 40 }));
    expect(readout?.textContent).toContain("02:00:57");
    // The slider says the kind of event the time is in.
    el.cursor = T0 + 2 * HOUR + 10_000;
    await el.updateComplete;
    expect(canvas?.getAttribute("aria-valuetext")).toBe("02:00, nothing recorded, Person");
    el.cursor = T0 + 90 * MINUTE;
    await el.updateComplete;
    expect(canvas?.getAttribute("aria-valuetext")).toBe("01:30, recorded");
  });

  it("zooms in with the playhead within the middle 60%", async () => {
    const el = await timeline(past);
    const views = collect(el, "rv-view-change") as { view: { start: number; span: number } }[];
    el.cursor = T0 + 9 * HOUR + 50 * MINUTE;
    await el.updateComplete;
    // At 41% of the day: kept where it is on the strip.
    el.zoom(1);
    expect(views.at(-1)?.view.start).toBeCloseTo(T0 + 9 * HOUR + 50 * MINUTE - 0.4097 * 6 * HOUR, -4);
    // At 83% of the view: turned to 20%.
    el.view = { start: T0 + 6 * HOUR, span: 6 * HOUR };
    el.cursor = T0 + 11 * HOUR;
    await el.updateComplete;
    el.zoom(1);
    expect(views.at(-1)?.view).toEqual({ start: T0 + 11 * HOUR - 12 * MINUTE, span: HOUR });
  });

  it("zoomed on today, ends a little past now, not on the hours to come", async () => {
    const el = await timeline();
    const views = collect(el, "rv-view-change") as { view: { start: number; span: number } }[];
    // 6 hours around 11:00, now 12:00: it would run to 14:00; it ends at 12:18 (now and a twentieth of 6 hours).
    el.cursor = T0 + 11 * HOUR;
    await el.updateComplete;
    el.zoom(1);
    const shown = views.at(-1)?.view;
    expect(shown?.span).toBe(6 * HOUR);
    expect((shown?.start ?? 0) + 6 * HOUR).toBe(T0 + 12 * HOUR + 18 * MINUTE);
    // Panned on: it stays there.
    el.pan(1);
    expect((views.at(-1)?.view.start ?? 0) + 6 * HOUR).toBe(T0 + 12 * HOUR + 18 * MINUTE);
    // The whole day is still the whole day.
    el.zoom(-1);
    expect(views.at(-1)?.view).toEqual({ start: T0, span: DAY });
  });

  it("opens centred on the whole day, and stays within the day zoomed in", async () => {
    const el = await timeline();
    el.centred = true;
    el.cursor = T0 + 22 * HOUR;
    await el.updateComplete;
    // 24 hours: always the whole day, the playhead where its time is.
    expect(el.timeAt(0)).toBe(T0);
    expect(el.timeAt(1000)).toBe(T0 + DAY);
    // Zoomed in near the day's end: the view ends with the day.
    el.view = { start: T0, span: 6 * HOUR };
    await el.updateComplete;
    expect(el.timeAt(1000)).toBe(T0 + DAY);
    expect(el.timeAt(0)).toBe(T0 + 18 * HOUR);
  });

  it("eases to an event picked when centred, at once with reduced motion", async () => {
    vi.useFakeTimers();
    const el = await timeline();
    el.centred = true;
    el.view = { start: T0, span: HOUR };
    el.cursor = T0 + 3 * HOUR;
    await el.updateComplete;
    el.glide();
    el.cursor = T0 + 6 * HOUR;
    await el.updateComplete;
    // On its way: the middle not there yet.
    expect(el.timeAt(500)).toBeLessThan(T0 + 6 * HOUR);
    vi.advanceTimersByTime(GLIDE_MS + 50);
    expect(el.timeAt(500)).toBe(T0 + 6 * HOUR);
    // Reduced motion: no ease.
    const media = vi.spyOn(window, "matchMedia").mockReturnValue({ matches: true } as MediaQueryList);
    el.glide();
    el.cursor = T0 + 8 * HOUR;
    await el.updateComplete;
    expect(el.timeAt(500)).toBe(T0 + 8 * HOUR);
    media.mockRestore();
  });
});

describe("the label row", () => {
  const WIDTH = 1000;
  const LABEL_END = WIDTH - 4;
  const W = 62; // "21:24 now" in condensed 13 px
  const DAY_BOUNDS = { start: 0, end: DAY };
  const NOW = 21 * HOUR + 24 * MINUTE;

  it("never puts the now label under the playhead's flag, at every zoom, in either style", () => {
    for (const span of ZOOM_LEVELS) {
      for (const play of [NOW, NOW - 5_000, NOW - span / 20, NOW - span / 4, NOW - 3 * HOUR]) {
        // Moving: the play time kept in view; centred: in the middle, within the day.
        const moving = follow(clampView({ start: NOW - span / 2, span }, DAY_BOUNDS), play, DAY_BOUNDS);
        const centred = centreOn({ start: 0, span }, play, DAY_BOUNDS);
        for (const view of [moving, centred]) {
          const nowX = timeToX(NOW, view, WIDTH);
          if (nowX < 0 || nowX > WIDTH) continue;
          const flag = flagX(Math.round(timeToX(play, view, WIDTH)), WIDTH);
          const left = nowLabelAt(Math.round(nowX), W, flag, LABEL_END);
          if (left === undefined) continue;
          expect(left >= flag + 9 || left + W <= flag - 9, `${String(span)} ${String(NOW - play)}`).toBe(true);
          expect(left).toBeGreaterThanOrEqual(0);
          expect(left + W).toBeLessThanOrEqual(LABEL_END);
        }
      }
    }
  });

  it("says the time now beside its line when the flag is clear of it, and beside the flag when not", () => {
    // Well before now: left of the now line.
    expect(nowLabelAt(900, W, 300, LABEL_END)).toBe(900 - 5 - W);
    // The play point at now: right of the flag.
    expect(nowLabelAt(900, W, 900, LABEL_END)).toBe(900 + 13);
    // At now at the strip's right end: left of the flag.
    expect(nowLabelAt(990, W, flagX(990, WIDTH), LABEL_END)).toBe(flagX(990, WIDTH) - 13 - W);
  });

  it("keeps the playhead's flag inside the strip at both ends", () => {
    expect(flagX(0, WIDTH)).toBe(9);
    expect(flagX(500, WIDTH)).toBe(500);
    expect(flagX(WIDTH, WIDTH)).toBe(WIDTH - 9);
  });

  it("names an event: its time, its kind and its length", () => {
    const event = { start: Date.UTC(2026, 9, 17, 19, 40), end: Date.UTC(2026, 9, 17, 19, 40, 30), types: ["PERSON"], new: false, segment: null, ambiguous: false };
    expect(eventReadout(event, "UTC")).toBe("19:40 · Person · 0:30");
  });
});

describe("an event mark's pictogram", () => {
  it("sits 6 px in, or beside the playhead's line where the line would cross it", () => {
    // A 100 px mark from x 100: 6 px in, the playhead elsewhere or at its start.
    expect(pictogramX(100, 200, undefined)).toBe(106);
    expect(pictogramX(100, 200, 100)).toBe(106);
    expect(pictogramX(100, 200, 300)).toBe(106);
    // The playhead over it: after the line (2 px keyline and 4 px of air).
    expect(pictogramX(100, 200, 112)).toBe(118);
    // Near the mark's end: before the line instead.
    expect(pictogramX(100, 140, 125)).toBe(103);
    // A 30 px mark with the line in its middle: no room either side, no pictogram.
    expect(pictogramX(100, 130, 115)).toBeUndefined();
  });
});
