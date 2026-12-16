import { afterEach, describe, expect, it, vi } from "vitest";

import { fakePip } from "../test-fixtures";
import { ZOOM_VAR } from "../zoom";
import type { TimelineEvent } from "../types";
import "./calendar";
import "./event-list";
import { PAGE, type RvEventList } from "./event-list";
import { render } from "lit";
import "./player";
import { CHROME_IDLE_MS, noteLines, type RvPlayer } from "./player";
import { formatClock } from "./time";
import { MINUTE } from "./timeline-math";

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

  it("draws its own chrome: number, state, Sound and Full screen; the name in full screen", async () => {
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
    // Nor its number: the picker over the picture says it, and a camera writes its date in that corner.
    expect(el.renderRoot.querySelector(".board-num")).toBeNull();
    // The name is the page's (under the picker), not the picture's.
    expect(el.renderRoot.querySelector(".name")).toBeNull();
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
    // The tooltip names the key; the accessible name stays what the button does.
    expect(button("Sound on")?.title).toBe("Unmute (M)");
    expect(button("Sound on")?.getAttribute("aria-keyshortcuts")).toBe("m");
    expect(button("Full screen")?.title).toBe("Full screen (F)");
    button("Sound on")?.click();
    await el.updateComplete;
    expect(el.muted).toBe(false);
    expect(button("Sound off")?.title).toBe("Mute (M)");
    expect(button("Sound off")?.getAttribute("aria-pressed")).toBe("true");
    button("Sound off")?.click();
    expect(el.muted).toBe(true);
    // Full screen: the window from the top layer where the browser has none (happy-dom).
    button("Full screen")?.click();
    await el.updateComplete;
    expect(el.full).toBe(true);
    expect(button("Exit full screen")).not.toBeNull();
    // Full screen: the rail at the foot, with the page's controls and the camera's name.
    expect(el.renderRoot.querySelector('.rail slot[name="rail"]')).not.toBeNull();
    expect(el.renderRoot.querySelector(".rail .name")?.textContent).toBe("Front Yard");
    expect(el.renderRoot.querySelector(".board-num")?.textContent).toBe("2");
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    await el.updateComplete;
    expect(el.full).toBe(false);
    expect(el.renderRoot.querySelector(".rail")).toBeNull();
  });

  it("takes the camera's shape: the board's, else the first picture's, kept once a recording shows", async () => {
    const el = await mount("rv-player");
    const ratio = () => el.style.getPropertyValue("--ratio");
    expect(ratio()).toBe(String(16 / 9));
    // Nothing to show: no shade and no buttons, the number only.
    expect(el.renderRoot.querySelector(".frame")?.classList.contains("bare")).toBe(true);
    el.poster = { url: "/thumb/1", caption: "20:58 Person · 1:25" };
    await el.updateComplete;
    expect(el.renderRoot.querySelector(".frame")?.classList.contains("bare")).toBe(false);
    // The poster's size, when the board does not know the camera's.
    const poster = el.renderRoot.querySelector<HTMLImageElement>("img.poster");
    Object.defineProperty(poster, "naturalWidth", { value: 800 });
    Object.defineProperty(poster, "naturalHeight", { value: 600 });
    poster?.dispatchEvent(new Event("load"));
    await el.updateComplete;
    expect(ratio()).toBe(String(4 / 3));
    // The board's shape comes first.
    el.ratio = 1;
    await el.updateComplete;
    expect(ratio()).toBe("1");
    // Once a recording shows, the frame keeps its shape.
    await el.play(item("a"), 0, performance.now());
    videos(el)[0].dispatchEvent(new Event("playing"));
    await el.updateComplete;
    el.ratio = 16 / 9;
    await el.updateComplete;
    expect(el.shape).toBe(1);
    expect(ratio()).toBe("1");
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

  it("fades its chrome after a press on the picture (the frame focused by a pointer)", async () => {
    vi.useFakeTimers();
    const el = await mount("rv-player");
    await el.play(item("a"), 0);
    const [a] = videos(el);
    a.dispatchEvent(new Event("playing"));
    await el.updateComplete;
    const frame = () => el.renderRoot.querySelector<HTMLElement>(".frame");
    // A press focuses the frame: not a reason to keep the chrome.
    frame()?.focus();
    frame()?.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
    vi.advanceTimersByTime(CHROME_IDLE_MS + 10);
    await el.updateComplete;
    expect(frame()?.classList.contains("quiet")).toBe(true);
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
    // A timetable row: the time (hh:mm, as the Timetable's), what was seen and how long.
    expect(cards[0]?.querySelector(".t")?.textContent).toMatch(/^\d\d:\d\d$/);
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
    // Paused: said so, as the player says it.
    el.paused = true;
    await el.updateComplete;
    expect(el.renderRoot.querySelector("button.row.active")?.textContent).toContain("Paused");
    el.starting = true;
    await el.updateComplete;
    expect(el.renderRoot.querySelector("button.row.active")?.textContent).toContain("Starting");
    el.starting = false;
    el.paused = false;
    expect(el.renderRoot.textContent).toContain("time ±1 h");
    el.events = [];
    await el.updateComplete;
    expect(el.renderRoot.textContent).toContain("No events on this day.");
    // The filters chose none of the day's: say so, and offer them all.
    el.filtered = true;
    await el.updateComplete;
    expect(el.renderRoot.textContent).toContain("No events for the chosen kinds.");
    const all = collect(el, "rv-show-all");
    el.renderRoot.querySelector<HTMLButtonElement>(".empty button")?.click();
    expect(all).toHaveLength(1);
  });

  it("folds a run of motion into one line, opens it, and marks it while the playhead is in it", async () => {
    const el: RvEventList = await mount("rv-event-list");
    const needed = collect(el, "rv-thumbs-needed") as { times: number[] }[];
    const of = (i: number, ...types: string[]): TimelineEvent => ({
      start: T0 + i * MINUTE, end: T0 + i * MINUTE + 20_000, types, segment: null, ambiguous: false, new: i === 2,
    });
    el.events = [of(0, "PERSON"), of(1, "MOTION"), of(2, "MOTION"), of(3, "VEHICLE"), of(4, "MOTION")];
    el.timeZone = "UTC";
    await el.updateComplete;
    const run = () => el.renderRoot.querySelector<HTMLButtonElement>("button.run");
    expect(run()?.textContent).toContain("2 events");
    expect(run()?.textContent).toContain("1 new");
    expect(run()?.getAttribute("aria-expanded")).toBe("false");
    // One alone: a low line, without a picture. Pictures are asked for the rows on show only.
    expect(el.renderRoot.querySelectorAll("button.row")).toHaveLength(3);
    expect(el.renderRoot.querySelector(".row.quiet .thumb")).toBeNull();
    expect(needed.at(-1)?.times).toEqual([T0 + 3 * MINUTE, T0]);
    el.current = T0 + MINUTE + 5_000;
    await el.updateComplete;
    expect(run()?.classList.contains("active")).toBe(true);
    expect(run()?.textContent).toContain("Selected");
    run()?.click();
    await el.updateComplete;
    expect(run()?.classList.contains("active")).toBe(false);
    expect(el.renderRoot.querySelector(".fold .row.active")).not.toBeNull();
    expect(needed.at(-1)?.times).toHaveLength(4);
  });

  it("marks what this user has not opened, and rules the time now over today's rows", async () => {
    const el: RvEventList = await mount("rv-event-list");
    el.events = [{ ...events[0], new: true }, events[1]];
    el.timeZone = "UTC";
    await el.updateComplete;
    const rows = [...el.renderRoot.querySelectorAll<HTMLButtonElement>("button.row")];
    expect(rows[1]?.classList.contains("new")).toBe(true);
    expect(rows[1]?.querySelector(".new-tag")?.textContent).toBe("New");
    expect(rows[0]?.querySelector(".new-tag")).toBeNull();
    expect(el.renderRoot.querySelector(".now")).toBeNull();
    el.now = T0 + 12 * 60 * MINUTE + 30 * MINUTE;
    await el.updateComplete;
    expect(el.renderRoot.querySelector(".now")?.textContent).toBe("16:30 now");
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
