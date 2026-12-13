import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { fakePip, makeHass, okDevices, type FakeHass } from "../test-fixtures";
import type { PlaybackUrl, TimelineDay, TimelineEvent } from "../types";
import { playsProgressive } from "../playback/codec";
import { PlaybackCheck, type CheckTarget } from "../playback/check";
import { FILTERS_KEY, loadFilters } from "../playback/event-filters";
import type { ScrubPicture, SocketLike } from "../playback/scrub-client";
import type { KeyFramePainter } from "../playback/scrub-paint";
import { ThumbLoader } from "../playback/thumb-loader";
import "./playback";
import { TOAST_EVENT } from "./navigation";
import {
  EVENTS_RETRIES,
  EVENTS_RETRY_MS,
  STALE_TODAY_S,
  SCRUB_HOLD_MS,
  SHORTCUT_STEP_MS,
  rateLabel,
  clipSize,
  deliveryOf,
  describeCache,
  describeScrub,
  doorbellNote,
  fadeCut,
  videoCodec,
  type RvPlayback,
} from "./playback";

const T0 = Date.UTC(2026, 9, 17, 4, 0); // midnight EDT, 17 Oct 2026
const MIN = 60_000;
const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

function makeDay(overrides: Partial<TimelineDay> = {}): TimelineDay {
  return {
    date: "2026-10-17",
    start: T0,
    end: T0 + 24 * 60 * MIN,
    now: T0 + 12 * 60 * MIN,
    segments: [
      { id: "s1", start: T0 + 60 * MIN, end: T0 + 62 * MIN, triggers: ["PERSON"], ambiguous: false },
      { id: "s2", start: T0 + 62 * MIN, end: T0 + 64 * MIN, triggers: ["MOTION"], ambiguous: false },
    ],
    events: [
      { start: T0 + 60 * MIN + 10_000, end: T0 + 61 * MIN, types: ["MOTION", "PERSON"], segment: "s1", ambiguous: false },
      { start: T0 + 63 * MIN, end: T0 + 63 * MIN + 20_000, types: ["ANIMAL"], segment: "s2", ambiguous: false },
    ],
    complete: false,
    events_error: null,
    hint_source: null,
    timing: { cache: "fresh", search_ms: 900 },
    ...overrides,
  };
}

function playbackUrl(segmentId: string, start: number): PlaybackUrl {
  return {
    url: `/api/reolink_viewer/vod/${segmentId}?authSig=x`,
    clip_url: `/api/reolink_viewer/clip/${segmentId}?authSig=y`,
    stream: "sub",
    segment_id: segmentId,
    start,
    end: start + 2 * MIN,
    media: { codec: "avc1.640033", width: 640, height: 360, audio: "mp4a.40.2" },
    cache: { complete: false, bytes: 1000, error: null },
    expires_in: 1800,
    timing: { total_ms: 40 },
  };
}

function playbackHass(day: TimelineDay = makeDay()): FakeHass {
  const hass = makeHass(okDevices());
  hass.config = { time_zone: "America/New_York" };
  const answers: Partial<Record<string, (msg: Record<string, unknown>) => unknown>> = {
    "reolink_viewer/timeline/day": () => day,
    "reolink_viewer/timeline/days": () => ({ days: [16, 17], timing: {} }),
    "reolink_viewer/playback/media_info": () => ({
      main: { codec: "hvc1.1.6.L153.B0", width: 7680, height: 2160, audio: null },
      sub: null,
    }),
    "reolink_viewer/playback/url": (msg) => {
      const seg = day.segments.find((s) => s.id === msg.segment_id);
      return playbackUrl(String(msg.segment_id), seg?.start ?? 0);
    },
    "reolink_viewer/playback/prefetch": () => ({ cache: { complete: false } }),
    "reolink_viewer/thumbnail/urls": (msg) => ({
      urls: (msg.times as number[]).map((t) => ({ time: t, bucket: t, url: `/thumb/${t}` })),
    }),
  };
  hass.callWS = <T,>(message: Record<string, unknown>) => {
    hass.sent.push(message);
    const answer = answers[String(message.type)];
    return Promise.resolve((answer ? answer(message) : hass.responses[String(message.type)]) as T);
  };
  return hass;
}

/** happy-dom never loads images: these load as soon as they get a URL. */
const instantImage = () => {
  const image = {
    onload: null as (() => void) | null,
    onerror: null as (() => void) | null,
    set src(value: string) {
      if (value) queueMicrotask(() => image.onload?.());
    },
  };
  return image;
};

async function mount(hass: FakeHass, at?: number): Promise<RvPlayback> {
  const el = document.createElement("rv-playback");
  el.thumbLoader = new ThumbLoader(2, instantImage);
  el.at = at;
  el.hass = hass;
  el.deviceId = "dev-cam";
  el.cameraName = "Front Yard";
  document.body.appendChild(el);
  for (let i = 0; i < 4; i += 1) await flush();
  await el.updateComplete;
  return el;
}

const sentOf = (hass: FakeHass, type: string) => hass.sent.filter((m) => m.type === type);

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(T0 + 12 * 60 * MIN));
});

afterEach(() => {
  document.body.innerHTML = "";
  vi.useRealTimers();
  vi.restoreAllMocks();
  // Each camera's filters are kept between visits: not between tests.
  window.localStorage.removeItem(FILTERS_KEY);
});

describe("rv-playback", () => {
  it("loads today's timeline, the month and HD capability", async () => {
    const hass = playbackHass();
    const el = await mount(hass);
    expect(sentOf(hass, "reolink_viewer/timeline/day")[0]).toMatchObject({ device_id: "dev-cam", date: "2026-10-17" });
    expect(sentOf(hass, "reolink_viewer/timeline/days")[0]).toMatchObject({ year: 2026, month: 10 });
    expect(el._day?.segments).toHaveLength(2);
    // The cursor starts on the latest event.
    expect(el._cursor).toBe(T0 + 63 * MIN);
    expect(el._metrics.timelineMs).toBeGreaterThanOrEqual(0);
    expect(el._metrics.timelineServer?.cache).toBe("fresh");
    // happy-dom has no MediaCapabilities: HD stays off, with the reason shown.
    expect(el._hd.main).toBe(false);
    const hd = [...el.renderRoot.querySelectorAll<HTMLButtonElement>("button")].find((b) => b.textContent.trim() === "HD");
    expect(hd?.disabled).toBe(true);
    expect(hd?.title).toMatch(/cannot report/);
    // The calendar is closed until the day is pressed; it marks the days with recordings.
    expect(el.renderRoot.querySelector("rv-calendar")).toBeNull();
    const pick = el.renderRoot.querySelector<HTMLButtonElement>(".day-nav .pick");
    expect(pick?.textContent).toContain("Today");
    pick?.click();
    await el.updateComplete;
    expect(pick?.getAttribute("aria-expanded")).toBe("true");
    expect(el.renderRoot.querySelector("rv-calendar")?.days.has(17)).toBe(true);
    expect(el.renderRoot.querySelector(".events-head h2")?.textContent).toBe("Today");
    expect(el.renderRoot.textContent).toContain("Details and playback check");
  });

  it("makes the page behind the full-screen picture inert, and lifts it as the picture comes back", async () => {
    const el = await mount(playbackHass());
    const player = el.renderRoot.querySelector("rv-player");
    const full = (on: boolean): void => {
      player?.dispatchEvent(new CustomEvent("rv-full", { detail: { full: on }, bubbles: true, composed: true }));
    };
    full(true);
    const behind = [...el.renderRoot.querySelectorAll(".page > *")];
    expect(behind.filter((part) => part.hasAttribute("inert")).map((part) => part.className)).toEqual(behind.filter((part) => !part.classList.contains("picture")).map((part) => part.className));
    expect(el.renderRoot.querySelector(".picture")?.hasAttribute("inert")).toBe(false);
    // At once, not at the next render: the keyboard goes back to the deck straight after.
    full(false);
    expect(el.renderRoot.querySelectorAll(".page [inert]:not(.transport)")).toHaveLength(0);
  });

  it("shows Details and the playback check to administrators only", async () => {
    const hass = playbackHass();
    hass.user = { is_admin: false };
    const el = await mount(hass);
    expect(el.renderRoot.textContent).not.toContain("Details and playback check");
    expect(el.renderRoot.querySelector(".debug-toggle")).toBeNull();
    expect(el.renderRoot.querySelector(".foot")).toBeNull();
  });

  it("in HD, keeps the timeline's recordings though HD copies start apart from them", async () => {
    const day = makeDay();
    day.segments.push({ id: "s3", start: T0 + 64 * MIN, end: T0 + 66 * MIN, triggers: ["MOTION"], ambiguous: false });
    const hass = playbackHass(day);
    const base = hass.callWS.bind(hass);
    hass.callWS = <T,>(message: Record<string, unknown>) => {
      if (message.type === "reolink_viewer/playback/url" && message.stream === "main") {
        hass.sent.push(message);
        // The server names the HD copy by its own start, 1.5 s after the SD one.
        const seg = day.segments.find((s) => s.id === message.segment_id);
        const start = (seg?.start ?? 0) + 1500;
        return Promise.resolve({ ...playbackUrl(String(start), start), stream: "main" } as T);
      }
      return base<T>(message);
    };
    const el = await mount(hass);
    el._stream = "main";
    await el.playAt(T0 + 60 * MIN + 10_000);
    await flush();
    const player = el.renderRoot.querySelector("rv-player");
    expect(player?.current?.segmentId).toBe("s1");
    expect(player?.preloaded?.segmentId).toBe("s2");
    // It moves on to s2, then preloads s3: it still knows where it is.
    const videos = player?.renderRoot.querySelectorAll("video");
    videos?.[0]?.dispatchEvent(new Event("playing"));
    videos?.[0]?.dispatchEvent(new Event("ended"));
    videos?.[1]?.dispatchEvent(new Event("playing"));
    for (let i = 0; i < 4; i += 1) await flush();
    expect(el._cursor).toBe(T0 + 62 * MIN);
    const urls = sentOf(hass, "reolink_viewer/playback/url").map((m) => m.segment_id);
    expect(urls).toEqual(["s1", "s2", "s3"]);
  });

  it("opens on the day of a time it is given, and plays from it (an event from the timetable)", async () => {
    const hass = playbackHass();
    const at = T0 + 63 * MIN;
    const el = await mount(hass, at);
    for (let i = 0; i < 4; i += 1) await flush();
    expect(el._cursor).toBe(at);
    expect(sentOf(hass, "reolink_viewer/playback/url")[0]).toMatchObject({ segment_id: "s2", at });
    // Given another day: that day is loaded.
    el.at = T0 - 12 * 60 * MIN;
    await el.updateComplete;
    await flush();
    expect(sentOf(hass, "reolink_viewer/timeline/day").at(-1)).toMatchObject({ date: "2026-10-16" });
    expect(el._date).toBe("2026-10-16");
  });

  it("plays an event, preloads the next recording and moves on", async () => {
    const hass = playbackHass();
    const el = await mount(hass);
    const event = el._day?.events[0];
    if (!event) throw new Error("no event");
    await el.playAt(event.start);
    await flush();
    const urls = sentOf(hass, "reolink_viewer/playback/url");
    expect(urls[0]).toMatchObject({
      segment_id: "s1",
      stream: "sub",
      progressive: playsProgressive(),
      date: "2026-10-17",
    });
    // Where it starts goes along (a copy of a growing recording may not reach it).
    expect(urls[0]?.at).toBe(event.start);
    // The next recording is preloaded, from its start, said to be ahead of
    // need (a doorbell sends it after what is asked for).
    expect(urls[0]?.preload).toBeUndefined();
    expect(urls[1]).toMatchObject({ segment_id: "s2", at: T0 + 62 * MIN, preload: true });
    const player = el.renderRoot.querySelector("rv-player");
    expect(player?.current?.segmentId).toBe("s1");
    expect(player?.preloaded?.segmentId).toBe("s2");
    const videos = player?.renderRoot.querySelectorAll("video");
    expect(videos?.[0]?.getAttribute("src")).toContain("/vod/s1");
    expect(el._metrics.urlMs).toBeGreaterThanOrEqual(0);
    const clip = el.renderRoot.querySelector<HTMLAnchorElement>("a[download]");
    expect(clip?.getAttribute("href")).toContain("/clip/s1");
    // No picture-in-picture in this browser: no button for it.
    expect(el.renderRoot.querySelector("button.pip")).toBeNull();

    // First frame on screen, then the end of the file: swap to s2.
    videos?.[0]?.dispatchEvent(new Event("playing"));
    expect(el._metrics.firstFrameMs).toBeGreaterThanOrEqual(0);
    videos?.[0]?.dispatchEvent(new Event("ended"));
    videos?.[1]?.dispatchEvent(new Event("playing"));
    await flush();
    expect(el._metrics.gapMs).toBeGreaterThanOrEqual(0);
    expect(el._cursor).toBe(T0 + 62 * MIN);
    // s2 is the last recording: nothing more to preload.
    expect(sentOf(hass, "reolink_viewer/playback/url")).toHaveLength(2);
  });

  it("says a saved clip's size as a person reads it", () => {
    expect(clipSize(2_400_000)).toBe("2.4 MB");
    expect(clipSize(830_000)).toBe("830 KB");
    expect(clipSize(12)).toBe("1 KB");
  });

  describe("filters that start useful", () => {
    /** A camera recording all the time: an hour's recording, mostly motion. */
    function continuousDay(): TimelineDay {
      const at = (minutes: number) => T0 + 60 * MIN + minutes * MIN;
      const motion = (minutes: number) => ({
        start: at(minutes),
        end: at(minutes) + 20_000,
        types: ["MOTION"],
        segment: "h1",
        ambiguous: false,
      });
      return makeDay({
        segments: [{ id: "h1", start: T0 + 60 * MIN, end: T0 + 120 * MIN, triggers: ["MOTION", "PERSON"], ambiguous: false }],
        events: [
          motion(1),
          motion(5),
          { start: at(10), end: at(11), types: ["MOTION", "PERSON"], segment: "h1", ambiguous: false },
          motion(20),
          motion(40),
          motion(55),
        ],
      });
    }
    // The filters, and "Show every event" in the events head.
    const chip = (el: RvPlayback, text: string) =>
      [...el.renderRoot.querySelectorAll<HTMLButtonElement>(".filters button, .events-head button")].find((b) =>
        b.textContent.replace(/\s+/g, " ").includes(text),
      );
    const heading = (el: RvPlayback) =>
      el.renderRoot.querySelector(".events-head .muted")?.textContent.replace(/\s+/g, " ").trim();

    it("hide motion-only events at a continuously recording camera's first visit, until the chip brings them back", async () => {
      const el = await mount(playbackHass(continuousDay()));
      expect(el._hideMotion).toBe(true);
      expect(el.renderRoot.querySelector("rv-event-list")?.events.map((e) => e.types)).toEqual([["MOTION", "PERSON"]]);
      expect(el.renderRoot.querySelector("rv-timeline")?.events).toHaveLength(1);
      expect(heading(el)).toBe("1 of 6 events");
      // The play point starts on the latest event shown, not a hidden one.
      expect(el._cursor).toBe(T0 + 70 * MIN);
      // Motion has no chip of its own while hidden: "Hide motion only" is pressed, and brings them back.
      expect(chip(el, "Hide motion only 5")?.getAttribute("aria-pressed")).toBe("true");
      expect(el.renderRoot.querySelector(".filters .label")?.textContent).toBe("Detected");
      expect([...el.renderRoot.querySelectorAll(".filters button.chip:not(.plain)")].map((b) => b.textContent.trim().split(/\s+/)[0])).toEqual(["Person"]);
      expect(chip(el, "Show every event")).toBeDefined();
      // Kept: the next visit starts so too.
      expect(loadFilters("dev-cam")).toEqual({ only: [], hideMotion: true });

      chip(el, "Hide motion only")?.click();
      await el.updateComplete;
      expect(el.renderRoot.querySelector("rv-event-list")?.events).toHaveLength(6);
      expect(heading(el)).toBe("6 events");
      expect(chip(el, "Hide motion only")?.getAttribute("aria-pressed")).toBe("false");
      expect(chip(el, "Motion 5")).toBeDefined();
      expect(chip(el, "Show every event")).toBeUndefined();
      expect(loadFilters("dev-cam")).toEqual({ only: [], hideMotion: false });
      // And hidden again.
      chip(el, "Hide motion only")?.click();
      await el.updateComplete;
      expect(el.renderRoot.querySelector("rv-event-list")?.events).toHaveLength(1);
      expect(loadFilters("dev-cam")?.hideMotion).toBe(true);
    });

    it("remembers each camera's filters, and leaves them as left", async () => {
      const first = await mount(playbackHass(continuousDay()));
      chip(first, "Hide motion only")?.click();
      await first.updateComplete;
      chip(first, "Person")?.click();
      await first.updateComplete;
      expect(loadFilters("dev-cam")).toEqual({ only: ["PERSON"], hideMotion: false });
      first.remove();

      // The next visit: as left, not decided again.
      const again = await mount(playbackHass(continuousDay()));
      expect(again._hideMotion).toBe(false);
      expect(chip(again, "Person")?.getAttribute("aria-pressed")).toBe("true");
      expect(heading(again)).toBe("1 of 6 events");
      chip(again, "Show every event")?.click();
      await again.updateComplete;
      expect(heading(again)).toBe("6 events");
      expect(loadFilters("dev-cam")).toEqual({ only: [], hideMotion: false });
    });

    it("shows every event at the first visit of a camera that records events only", async () => {
      const el = await mount(playbackHass());
      expect(el._hideMotion).toBe(false);
      expect(heading(el)).toBe("2 events");
      expect(chip(el, "Hide motion only")).toBeUndefined();
      expect(loadFilters("dev-cam")).toEqual({ only: [], hideMotion: false });
    });

    it("decides nothing on a day without recordings", async () => {
      const el = await mount(playbackHass(makeDay({ segments: [], events: [] })));
      expect(el._hideMotion).toBe(false);
      expect(loadFilters("dev-cam")).toBeUndefined();
    });
  });

  it("saves the event playing as an MP4, and keeps its link", async () => {
    const hass = playbackHass();
    let answer: (clip: unknown) => void = () => undefined;
    let fail: (err: unknown) => void = () => undefined;
    const base = hass.callWS.bind(hass);
    hass.callWS = <T,>(message: Record<string, unknown>) => {
      if (message.type !== "reolink_viewer/playback/save_event") return base<T>(message);
      hass.sent.push(message);
      return new Promise<T>((resolve, reject) => {
        answer = resolve as (clip: unknown) => void;
        fail = reject;
      });
    };
    const el = await mount(hass);
    const toasts: string[] = [];
    el.addEventListener(TOAST_EVENT, (e) => toasts.push((e as CustomEvent<{ message: string }>).detail.message));
    const event = el._day?.events[0];
    if (!event) throw new Error("no event");
    const save = () => el.renderRoot.querySelector<HTMLButtonElement>("button.save");
    // Nothing playing: nothing to save, and nothing to download, but both in their places.
    expect(save()?.disabled).toBe(true);
    expect(el.renderRoot.querySelector<HTMLButtonElement>('button[aria-label="Download recording"]')?.disabled).toBe(true);
    await el.playAt(event.start + 5_000);
    await el.updateComplete;
    expect(save()?.textContent.trim()).toBe("Save event");
    expect(save()?.disabled).toBe(false);
    // The whole recording is still there, named for what it is.
    const recording = el.renderRoot.querySelector<HTMLAnchorElement>('a[aria-label="Download recording"]');
    expect(recording?.textContent.trim()).toBe("Download recording");
    expect(recording?.getAttribute("href")).toContain("/clip/s1");

    save()?.click();
    await el.updateComplete;
    expect(sentOf(hass, "reolink_viewer/playback/save_event")[0]).toEqual({
      type: "reolink_viewer/playback/save_event",
      device_id: "dev-cam",
      date: "2026-10-17",
      segment_id: "s1",
      stream: "sub",
      start: event.start,
      end: event.end,
      label: "Person",
    });
    expect(save()?.textContent.trim()).toBe("Saving event…");
    expect(save()?.disabled).toBe(true);

    // Made: downloaded at once, and its link stays for another go.
    const clicks = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => undefined);
    answer({
      url: "/api/reolink_viewer/event_clip/tok?authSig=z",
      name: "front-yard-20261017-010010-person.mp4",
      size: 2_400_000,
      start: event.start - 10_000,
      end: event.end + 10_000,
      plain: true,
      expires_in: 900,
    });
    await flush();
    await el.updateComplete;
    expect(clicks).toHaveBeenCalledTimes(1);
    expect(clicks.mock.contexts[0]).toMatchObject({
      href: expect.stringContaining("/event_clip/tok") as unknown,
      download: "front-yard-20261017-010010-person.mp4",
    });
    expect(el.renderRoot.querySelectorAll("a[hidden]")).toHaveLength(0);
    const saved = el.renderRoot.querySelector<HTMLAnchorElement>("a.saved");
    expect(saved?.textContent.trim()).toBe("Event saved (2.4 MB)");
    expect(saved?.getAttribute("download")).toBe("front-yard-20261017-010010-person.mp4");
    // The link says it (to a screen reader as well), not a toast over the button just pressed.
    expect(saved?.parentElement?.getAttribute("role")).toBe("status");
    expect(toasts.filter((t) => t.startsWith("Saved"))).toHaveLength(0);
    expect(save()).toBeNull();

    // Another event: its own button, free to save.
    const other = el._day?.events[1];
    if (!other) throw new Error("no second event");
    await el.playAt(other.start);
    await el.updateComplete;
    expect(el.renderRoot.querySelector("a.saved")).toBeNull();
    expect(save()?.disabled).toBe(false);
    save()?.click();
    fail(new Error("the recording took too long to download"));
    await flush();
    await el.updateComplete;
    expect(toasts.at(-1)).toBe("Could not save the event: the recording took too long to download");
    expect(save()?.textContent.trim()).toBe("Save event");
    expect(save()?.disabled).toBe(false);
  });

  it("preloads the next recording only once the start shows its first frame", async () => {
    // The video starts when the test says (happy-dom would start it at once).
    vi.spyOn(HTMLMediaElement.prototype, "play").mockImplementation(() => new Promise<void>(() => undefined));
    const hass = playbackHass();
    const el = await mount(hass);
    // A minute before s1's end: what comes after it is wanted soon.
    await el.playAt(T0 + 61 * MIN);
    for (let i = 0; i < 3; i += 1) await flush();
    const player = el.renderRoot.querySelector("rv-player");
    const asked = () => sentOf(hass, "reolink_viewer/playback/url").map((m) => m.segment_id);
    // Nothing of s2 shares the connection with the start.
    expect(asked()).toEqual(["s1"]);
    expect(player?.preloaded).toBeUndefined();
    player?.renderRoot.querySelector("video")?.dispatchEvent(new Event("playing"));
    for (let i = 0; i < 3; i += 1) await flush();
    expect(asked()).toEqual(["s1", "s2"]);
    expect(player?.preloaded?.segmentId).toBe("s2");
  });

  it("offers picture-in-picture where the browser has it, and shows when it is on", async () => {
    const pip = fakePip();
    try {
      const hass = playbackHass();
      const el = await mount(hass);
      const pipButton = () => el.renderRoot.querySelector<HTMLButtonElement>('.secondary button[aria-pressed]');
      expect(pipButton()?.disabled).toBe(true); // nothing playing yet, but in its place
      const event = el._day?.events[0];
      if (!event) throw new Error("no event");
      await el.playAt(event.start);
      await flush();
      await el.updateComplete;
      const button = pipButton();
      expect(button?.disabled).toBe(false);
      expect(button?.textContent).toContain("Picture in picture");
      expect(button?.getAttribute("aria-pressed")).toBe("false");
      button?.click();
      await flush();
      await el.updateComplete;
      expect(pip.element()).not.toBeNull();
      expect(button?.getAttribute("aria-pressed")).toBe("true");
    } finally {
      pip.restore();
    }
  });

  it("steps between events, disabled at either end, and filters types", async () => {
    const hass = playbackHass();
    const el = await mount(hass);
    const toasts: string[] = [];
    el.addEventListener(TOAST_EVENT, (e) => toasts.push((e as CustomEvent<{ message: string }>).detail.message));
    const button = (label: string) =>
      el.renderRoot.querySelector<HTMLButtonElement>(`button[aria-label="${label}"]`);
    // On the newest event: nothing later.
    expect(button("Next event")?.disabled).toBe(true);
    expect(button("Previous event")?.disabled).toBe(false);
    button("Previous event")?.click();
    await flush();
    await el.updateComplete;
    expect(el._cursor).toBe(T0 + 60 * MIN + 10_000);
    // On the oldest: nothing earlier, and no toast over the transport.
    expect(button("Previous event")?.disabled).toBe(true);
    expect(button("Next event")?.disabled).toBe(false);
    button("Next event")?.click();
    await flush();
    expect(el._cursor).toBe(T0 + 63 * MIN);
    expect(toasts).toEqual([]);

    const chips = [...el.renderRoot.querySelectorAll<HTMLButtonElement>("button.chip")];
    // What was seen, motion only when nothing more is known; none chosen shows all.
    expect(chips.map((c) => c.textContent.replace(/\s+/g, " ").trim())).toEqual(["Person 1", "Animal 1"]);
    chips[1]?.click();
    await el.updateComplete;
    expect(el._only).toEqual(new Set(["ANIMAL"]));
    expect(chips[1]?.getAttribute("aria-pressed")).toBe("true");
    expect(el.renderRoot.querySelector("rv-event-list")?.events.map((e) => e.types)).toEqual([["ANIMAL"]]);
    expect(el.renderRoot.querySelector(".events-head")?.textContent.replace(/\s+/g, " ")).toContain("1 of 2 events");
    [...el.renderRoot.querySelectorAll<HTMLButtonElement>("button")].find((b) => b.textContent.trim() === "Show every event")?.click();
    expect(el._only.size).toBe(0);

    await el.playAt(T0 + 20 * 60 * MIN);
    expect(toasts).toContain("No recording after this time on this day");
  });

  it("warms long recordings, changes days and asks for thumbnails", async () => {
    const long = makeDay({
      segments: [{ id: "h", start: T0 + 60 * MIN, end: T0 + 120 * MIN, triggers: [], ambiguous: false }],
      events: [],
    });
    const hass = playbackHass(long);
    const el = await mount(hass);
    expect(sentOf(hass, "reolink_viewer/playback/prefetch")[0]).toMatchObject({ segment_id: "h" });
    expect(el.renderRoot.querySelector<HTMLButtonElement>('button[aria-label="The day after"]')?.disabled).toBe(true);

    el.renderRoot.querySelector<HTMLButtonElement>('button[aria-label="The day before"]')?.click();
    await flush();
    expect(sentOf(hass, "reolink_viewer/timeline/day").at(-1)).toMatchObject({ date: "2026-10-16" });

    const timeline = el.renderRoot.querySelector("rv-timeline");
    timeline?.dispatchEvent(
      new CustomEvent("rv-hover", { detail: { time: T0 + 90 * MIN, x: 300 }, bubbles: true, composed: true }),
    );
    await flush();
    expect(sentOf(hass, "reolink_viewer/thumbnail/urls").at(-1)).toMatchObject({ bucket: 300 });
    expect(el._hover?.url).toBe(`/thumb/${T0 + 90 * MIN}`);
    // On ink at the picture's bottom left (its time is in the timeline's label row).
    await el.updateComplete;
    const thumb = el.renderRoot.querySelector("rv-player > .hover-thumb");
    expect(thumb?.getAttribute("slot")).toBe("over");
    expect(thumb?.querySelector("img")?.getAttribute("src")).toBe(`/thumb/${T0 + 90 * MIN}`);
    timeline?.dispatchEvent(new CustomEvent("rv-hover-end", { bubbles: true, composed: true }));
    expect(el._hover).toBeUndefined();
    // Over a gap: no picture, and no thumbnail request.
    const asked = sentOf(hass, "reolink_viewer/thumbnail/urls").length;
    timeline?.dispatchEvent(
      new CustomEvent("rv-hover", { detail: { time: T0 + 300 * MIN, x: 300 }, bubbles: true, composed: true }),
    );
    await el.updateComplete;
    expect(el._hover?.gap).toBe(true);
    expect(el.renderRoot.querySelector(".hover-thumb")).toBeNull();
    expect(sentOf(hass, "reolink_viewer/thumbnail/urls")).toHaveLength(asked);

    const list = el.renderRoot.querySelector("rv-event-list");
    list?.dispatchEvent(
      new CustomEvent("rv-thumbs-needed", { detail: { times: [1, 2] }, bubbles: true, composed: true }),
    );
    await flush();
    expect(sentOf(hass, "reolink_viewer/thumbnail/urls").at(-1)).toMatchObject({ times: [1, 2], bucket: 10 });
    await flush();
    expect(el._thumbs.get(2)).toBe("/thumb/2");

    expect(el.renderRoot.querySelector(".events-head h2")?.textContent).toBe("Yesterday");
    el.renderRoot.querySelector<HTMLButtonElement>(".day-nav .pick")?.click();
    await el.updateComplete;
    const calendar = el.renderRoot.querySelector("rv-calendar");
    calendar?.dispatchEvent(
      new CustomEvent("rv-day", { detail: { date: "2026-09-30" }, bubbles: true, composed: true }),
    );
    await flush();
    expect(sentOf(hass, "reolink_viewer/timeline/days").at(-1)).toMatchObject({ month: 9 });
    // Picking a day closes the calendar.
    expect(el.renderRoot.querySelector("rv-calendar")).toBeNull();
  });

  it("marks an event opened from the list as seen, once, as the Timetable does", async () => {
    const base = makeDay();
    const day = makeDay({ events: base.events.map((e, i) => ({ ...e, new: i === 1 })) });
    const hass = playbackHass(day);
    const el = await mount(hass);
    const list = el.renderRoot.querySelector("rv-event-list");
    const pick = (event: TimelineEvent) =>
      list?.dispatchEvent(new CustomEvent("rv-pick", { detail: { event }, bubbles: true, composed: true }));
    const [old, fresh] = day.events as [TimelineEvent, TimelineEvent];
    pick(old);
    expect(sentOf(hass, "reolink_viewer/events/seen")).toHaveLength(0);
    pick(fresh);
    expect(sentOf(hass, "reolink_viewer/events/seen")).toEqual([
      expect.objectContaining({ camera_id: el.deviceId, start: fresh.start }),
    ]);
    expect(el._day?.events[1]?.new).toBe(false);
    pick(el._day?.events[1] as TimelineEvent);
    expect(sentOf(hass, "reolink_viewer/events/seen")).toHaveLength(1);
  });

  it("marks an event seen however its playback starts: Play, the timeline, a key", async () => {
    const day = makeDay({ events: makeDay().events.map((e) => ({ ...e, new: true })) });
    const hass = playbackHass(day);
    const el = await mount(hass);
    const [first, last] = day.events as [TimelineEvent, TimelineEvent];
    // The transport's Play, on the newest event (where the day opens).
    el.renderRoot.querySelector<HTMLButtonElement>(".toolbar .play")?.click();
    expect(el._day?.events.find((e) => e.start === last.start)?.new).toBe(false);
    // The timeline's seek into the other.
    el.renderRoot
      .querySelector("rv-timeline")
      ?.dispatchEvent(new CustomEvent("rv-seek", { detail: { time: first.start + 1000 }, bubbles: true, composed: true }));
    expect(el._day?.events.every((e) => !e.new)).toBe(true);
    expect(sentOf(hass, "reolink_viewer/events/seen")).toHaveLength(2);
  });

  it("disables Play on a day with nothing recorded", async () => {
    const hass = playbackHass(makeDay({ segments: [], events: [] }));
    const el = await mount(hass);
    expect(el.renderRoot.querySelector<HTMLButtonElement>(".toolbar .play")?.disabled).toBe(true);
  });

  it("says a start is on its way from the pick to the first frame, over the event's picture", async () => {
    const hass = playbackHass();
    const el = await mount(hass);
    const player = el.renderRoot.querySelector("rv-player");
    const list = el.renderRoot.querySelector("rv-event-list");
    // Idle: the chosen (newest) event's caption over the board, and its number and name.
    expect(player?.poster?.caption).toMatch(/^\d\d:\d\d .+ · \d+:\d\d$/);
    expect(player?.cameraName).toBe(el.cameraName);
    const event = el._day?.events[0];
    if (!event || !list) throw new Error("no event");
    list.dispatchEvent(new CustomEvent("rv-pick", { detail: { event }, bubbles: true, composed: true }));
    await el.updateComplete;
    expect(player?.starting).toBe(true);
    expect(list.starting).toBe(true);
    expect(el.renderRoot.querySelector(".toolbar .play")?.getAttribute("aria-busy")).toBe("true");
    player?.dispatchEvent(new CustomEvent("rv-first-frame", { detail: { segmentId: "x", ms: 5 }, bubbles: true, composed: true }));
    await el.updateComplete;
    expect(player?.starting).toBe(false);
    expect(list.starting).toBe(false);
    // The picture asks for a start (a press on it, or its Play).
    const played = vi.spyOn(el, "playAt");
    player?.dispatchEvent(new CustomEvent("rv-play-request", { bubbles: true, composed: true }));
    expect(played).toHaveBeenCalledWith(el._cursor);
  });

  it("answers the page's keys, but not those of a field, the timeline or a focused button", async () => {
    const hass = playbackHass();
    const el = await mount(hass);
    const player = el.renderRoot.querySelector("rv-player");
    const frame = player?.shadowRoot?.querySelector<HTMLElement>(".frame");
    const key = (target: Element | null | undefined, k: string) => {
      const e = new KeyboardEvent("keydown", { key: k, bubbles: true, composed: true, cancelable: true });
      target?.dispatchEvent(e);
      return e.defaultPrevented;
    };
    const played = vi.spyOn(el, "playAt").mockImplementation(() => Promise.resolve());
    const cursor = el._cursor ?? 0;
    // Idle: the arrows move the play point 10 s.
    expect(key(frame, "ArrowRight")).toBe(true);
    expect(el._cursor).toBe(cursor + SHORTCUT_STEP_MS);
    key(frame, "ArrowLeft");
    expect(el._cursor).toBe(cursor);
    // K, or Space on the picture: play from there.
    key(frame, "k");
    expect(played).toHaveBeenLastCalledWith(cursor);
    played.mockClear();
    key(frame, " ");
    expect(played).toHaveBeenCalledTimes(1);
    // Space on a button is the button's press.
    played.mockClear();
    expect(key(el.renderRoot.querySelector('button[aria-label="Next event"]'), " ")).toBe(false);
    expect(played).not.toHaveBeenCalled();
    // "," and "." the events either side.
    const events = el._day?.events ?? [];
    key(frame, ",");
    expect(played).toHaveBeenLastCalledWith(events[0]?.start);
    // F full screen, M sound.
    key(frame, "f");
    expect(player?.full).toBe(true);
    key(frame, "F");
    expect(player?.full).toBe(false);
    expect(player?.muted).toBe(true);
    key(frame, "m");
    expect(player?.muted).toBe(false);
    // The timeline keeps the keys it uses (the arrows); K and the rest still work there.
    played.mockClear();
    const timeline = el.renderRoot.querySelector("rv-timeline");
    const canvas = timeline?.shadowRoot?.querySelector("canvas");
    const before = el._cursor;
    key(canvas, "k");
    expect(played).toHaveBeenCalledTimes(1);
    played.mockClear();
    key(canvas, "ArrowRight");
    expect(played).not.toHaveBeenCalled();
    expect(key(frame, "ArrowRight") && el._cursor !== before).toBe(true);
    // A field keeps every key.
    const field = document.createElement("input");
    document.body.appendChild(field);
    expect(key(field, "k")).toBe(false);
    // With the focus on the page's body (first load, a camera chosen), the keys still work.
    played.mockClear();
    expect(key(document.body, "k")).toBe(true);
    expect(played).toHaveBeenCalledTimes(1);
    const ctrl = new KeyboardEvent("keydown", { key: "k", ctrlKey: true, bubbles: true, composed: true, cancelable: true });
    frame?.dispatchEvent(ctrl);
    expect(ctrl.defaultPrevented).toBe(false);
  });

  it("falls back from HD to SD when the main stream fails", async () => {
    const hass = playbackHass();
    const el = await mount(hass);
    el._stream = "main";
    el._cursor = T0 + 61 * MIN;
    const toasts: string[] = [];
    el.addEventListener(TOAST_EVENT, (e) => toasts.push((e as CustomEvent<{ message: string }>).detail.message));
    el.renderRoot
      .querySelector("rv-player")
      ?.dispatchEvent(
        new CustomEvent("rv-player-error", { detail: { message: "decode" }, bubbles: true, composed: true }),
      );
    await flush();
    expect(el._stream).toBe("sub");
    expect(toasts).toContain("HD could not play: This browser cannot play this recording. Back to SD.");
    // Replayed on the sub stream (then the next recording is preloaded).
    expect(sentOf(hass, "reolink_viewer/playback/url")[0]).toMatchObject({ stream: "sub", segment_id: "s1" });
  });

  it("keeps a sub stream failure on screen until the next play", async () => {
    const hass = playbackHass();
    const el = await mount(hass);
    const toasts: string[] = [];
    el.addEventListener(TOAST_EVENT, (e) => toasts.push((e as CustomEvent<{ message: string }>).detail.message));
    el.renderRoot
      .querySelector("rv-player")
      ?.dispatchEvent(
        new CustomEvent("rv-player-error", { detail: { message: "no supported streams" }, bubbles: true, composed: true }),
      );
    await el.updateComplete;
    // Plain words first; the player's own words under Details, for support.
    const banner = el.renderRoot.querySelector(".problem");
    expect(banner?.querySelector("strong")?.textContent).toBe("This browser cannot play this recording.");
    expect(banner?.textContent).toContain("Try Chrome or Safari, or play it in SD.");
    expect(banner?.querySelector("details")?.textContent).toContain("Playback failed: no supported streams");
    // Said once in the notices (first in the deck, or at the head of the events column); the board's short title; no toast over the controls.
    expect(el.renderRoot.querySelector(".notices > .problem")).toBe(banner);
    expect(el.renderRoot.querySelector("rv-player")?.message?.text).toBe("Could not start this recording");
    expect(toasts).toEqual([]);
    await el.playAt(T0 + 61 * MIN);
    await el.updateComplete;
    expect(el._playFailure).toBeUndefined();
  });

  it("says on the board that a day is being read: empty lanes, the transport at rest, ruled rows", async () => {
    const hass = playbackHass();
    const answer = hass.callWS.bind(hass);
    let release: (day: TimelineDay) => void = () => undefined;
    hass.callWS = <T,>(message: Record<string, unknown>): Promise<T> => {
      if (message.type !== "reolink_viewer/timeline/day") return answer<T>(message);
      hass.sent.push(message);
      return new Promise<T>((resolve) => {
        release = (day) => {
          resolve(day as T);
        };
      });
    };
    const el = await mount(hass);
    const player = el.renderRoot.querySelector("rv-player");
    expect(player?.message).toEqual({ text: "Reading today's recordings…" });
    expect(player?.renderRoot.querySelector(".message.on")?.getAttribute("role")).toBe("status");
    expect(el.renderRoot.querySelector("rv-timeline")?.day).toBeUndefined();
    expect(el.renderRoot.querySelector(".transport")?.hasAttribute("inert")).toBe(true);
    expect(el.renderRoot.querySelectorAll(".placeholder li")).toHaveLength(5);
    release(makeDay());
    for (let i = 0; i < 4; i += 1) await flush();
    await el.updateComplete;
    expect(player?.message).toBeUndefined();
    expect(el.renderRoot.querySelector(".transport")?.hasAttribute("inert")).toBe(false);
    expect(el.renderRoot.querySelector(".placeholder")).toBeNull();
  });

  it("puts a day it could not read in the notices, with Try again, its strip at rest", async () => {
    const hass = playbackHass();
    const answer = hass.callWS.bind(hass);
    let failing = true;
    hass.callWS = <T,>(message: Record<string, unknown>): Promise<T> => {
      if (failing && message.type === "reolink_viewer/timeline/day") {
        hass.sent.push(message);
        return Promise.reject(new Error("search failed"));
      }
      return answer<T>(message);
    };
    const el = await mount(hass);
    const notices = el.renderRoot.querySelector(".notices");
    expect(notices?.firstElementChild?.classList.contains("problem")).toBe(true);
    expect(el.renderRoot.querySelector(".deck .problem")).toBeNull();
    // The deck keeps its height: its strip empty, its transport at rest.
    expect(el.renderRoot.querySelector("rv-timeline")?.day).toBeUndefined();
    expect(el.renderRoot.querySelector<HTMLElement>(".transport.resting")?.inert).toBe(true);
    // Why is the banner's; the board's short title.
    expect(el.renderRoot.querySelector("rv-player")?.message).toEqual({ text: "Could not read this day" });
    failing = false;
    const again = [...(notices?.querySelectorAll<HTMLButtonElement>(".problem button") ?? [])].find(
      (b) => b.textContent.trim() === "Try again",
    );
    again?.click();
    for (let i = 0; i < 4; i += 1) await flush();
    await el.updateComplete;
    expect(el.renderRoot.querySelector(".problem")).toBeNull();
    expect(el.renderRoot.querySelector("rv-timeline")?.day).toBeDefined();
  });

  it("says a day with nothing recorded on the board, and in the list", async () => {
    const el = await mount(playbackHass(makeDay({ segments: [], events: [] })));
    // In the day control's words: "today", "yesterday", else the date.
    expect(el.renderRoot.querySelector("rv-player")?.message?.text).toBe("Nothing was recorded today.");
    const list = el.renderRoot.querySelector("rv-event-list");
    await list?.updateComplete;
    expect(list?.renderRoot.textContent).toContain("No events on this day.");
    // Nothing to centre on: the strip shows the whole day.
    const day = makeDay({ segments: [], events: [] });
    expect(el.renderRoot.querySelector("rv-timeline")?.view).toEqual({ start: day.start, span: day.end - day.start });
  });

  it("shows a recent copy of today at once, then refreshes it", async () => {
    const hass = playbackHass(makeDay({ timing: { cache: "stale", age_s: 300 } }));
    const el = await mount(hass);
    const days = sentOf(hass, "reolink_viewer/timeline/day");
    expect(days[0]).toMatchObject({ date: "2026-10-17", max_age: STALE_TODAY_S });
    // The refresh asks for the current copy (no max_age).
    expect(days).toHaveLength(2);
    expect(days[1]).not.toHaveProperty("max_age");
    expect(el._metrics.timelineServer?.cache).toBe("stale");
    expect(el._loading).toBe(false);
  });

  it("starts where asked even if the playing video moves the cursor meanwhile", async () => {
    const hass = playbackHass();
    const base = hass.callWS.bind(hass);
    let release: () => void = () => undefined;
    hass.callWS = <T,>(message: Record<string, unknown>) =>
      message.type === "reolink_viewer/playback/url" && message.segment_id === "s2"
        ? new Promise<T>((resolve) => {
            release = () => {
              resolve(base<T>(message));
            };
          })
        : base<T>(message);
    const el = await mount(hass);
    const player = el.renderRoot.querySelector("rv-player");
    if (!player) throw new Error("no player");
    await el.playAt(T0 + 60 * MIN + 30_000);
    const play = vi.spyOn(player, "play");
    const wanted = T0 + 63 * MIN;
    const playing = el.playAt(wanted);
    await flush();
    // The video still on screen reports its time while the URL is on its way.
    player.dispatchEvent(new CustomEvent("rv-time", { detail: { time: T0 + 60 * MIN + 31_000 }, bubbles: true, composed: true }));
    release();
    await playing;
    expect(play).toHaveBeenCalledTimes(1);
    expect(play.mock.calls[0]?.[1]).toBe(wanted - (T0 + 62 * MIN));
    expect(el._cursor).toBe(wanted);
  });

  it("asks for the next hour's URL near the end, warming its cache at once", async () => {
    const long = (id: string, start: number) => ({ id, start, end: start + 60 * MIN, triggers: [], ambiguous: false });
    const day = makeDay({ segments: [long("h1", T0 + 60 * MIN), long("h2", T0 + 120 * MIN)], events: [] });
    const hass = playbackHass(day);
    const el = await mount(hass);
    await el.playAt(T0 + 70 * MIN);
    await flush();
    const urls = () => sentOf(hass, "reolink_viewer/playback/url").map((m) => m.segment_id);
    expect(urls()).toEqual(["h1"]);
    expect(sentOf(hass, "reolink_viewer/playback/prefetch").map((m) => m.segment_id)).toContain("h2");
    const player = el.renderRoot.querySelector("rv-player");
    expect(player?.preloaded).toBeUndefined();
    const time = (t: number) => {
      vi.setSystemTime(Date.now() + 1000); // past the cursor's repaint throttle
      vi.spyOn(performance, "now").mockReturnValue(Date.now());
      player?.dispatchEvent(new CustomEvent("rv-time", { detail: { time: t }, bubbles: true, composed: true }));
    };
    time(T0 + 100 * MIN);
    await flush();
    expect(urls()).toEqual(["h1"]);
    time(T0 + 118 * MIN);
    await flush();
    expect(urls()).toEqual(["h1", "h2"]);
    await flush();
    expect(player?.preloaded?.segmentId).toBe("h2");
  });

  it("reloads a recording that fails mid-way where it was, once a minute", async () => {
    const hass = playbackHass();
    const el = await mount(hass);
    await el.playAt(T0 + 60 * MIN + 30_000);
    await flush();
    const player = el.renderRoot.querySelector("rv-player");
    if (!player) throw new Error("no player");
    const video = player.renderRoot.querySelector<HTMLVideoElement>("video.active");
    if (!video) throw new Error("no video");
    Object.defineProperty(video, "currentTime", { value: 50, configurable: true });
    const fail = () => {
      player.dispatchEvent(
        new CustomEvent("rv-player-error", {
          detail: { message: "PIPELINE_ERROR_READ", segmentId: "s1", played: true },
          bubbles: true,
          composed: true,
        }),
      );
    };
    const before = sentOf(hass, "reolink_viewer/playback/url").length;
    fail();
    await flush();
    await flush();
    const after = sentOf(hass, "reolink_viewer/playback/url");
    // The recording again; its successor stays preloaded.
    expect(after).toHaveLength(before + 1);
    expect(after[before]).toMatchObject({ segment_id: "s1", progressive: false });
    expect(el._cursor).toBe(T0 + 60 * MIN + 50_000);
    expect(el._metrics.recoveries).toBe(1);
    expect(el._playFailure).toBeUndefined();
    // A second failure right after is shown, not retried.
    fail();
    await flush();
    expect(el._playFailure).toBe("PIPELINE_ERROR_READ");
    await el.updateComplete;
    expect(el.renderRoot.textContent).toContain("1× (last: PIPELINE_ERROR_READ)");
  });

  it("asks for the whole file to start deep inside a recording", async () => {
    const hass = playbackHass();
    const el = await mount(hass);
    // A browser that plays while downloading (happy-dom reports WebKit).
    Object.defineProperty(el, "_progressive", { value: true });
    await el.playAt(T0 + 60 * MIN + 1_000);
    await el.playAt(T0 + 60 * MIN + 10_000);
    const urls = sentOf(hass, "reolink_viewer/playback/url").filter((m) => m.segment_id === "s1");
    // Near the start: progressive. Ten seconds in: the whole file, to seek.
    expect(urls.map((m) => m.progressive)).toEqual([true, false]);
    expect(el._metrics.delivery).toBe("whole file first (to seek)");
    expect(deliveryOf(true, true, false)).toBe("progressive");
    expect(deliveryOf(false, false, false)).toBe("whole file first (WebKit)");
    expect(deliveryOf(false, true, true)).toBe("cached file (Range)");
  });

  it("holds back thumbnails while a recording starts", async () => {
    const hass = playbackHass();
    const el = await mount(hass);
    const loader = el.thumbLoader;
    const pause = vi.spyOn(loader, "pause");
    const resume = vi.spyOn(loader, "resume");
    // happy-dom refuses video.play(), which counts as a failed start (resume).
    vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue(undefined);
    await el.playAt(T0 + 60 * MIN + 1_000);
    expect(pause).toHaveBeenCalled();
    expect(resume).not.toHaveBeenCalled();
    const video = el.renderRoot.querySelector("rv-player")?.renderRoot.querySelector("video");
    video?.dispatchEvent(new Event("playing"));
    expect(resume).toHaveBeenCalledTimes(1);
    // A day change drops the thumbnails still queued.
    const clear = vi.spyOn(loader, "clear");
    el.renderRoot.querySelector<HTMLButtonElement>('button[aria-label="The day before"]')?.click();
    expect(clear).toHaveBeenCalled();
  });

  it("asks again soon when the event search failed", async () => {
    vi.useFakeTimers({ toFake: ["Date", "setTimeout", "clearTimeout"] });
    vi.setSystemTime(new Date(T0 + 12 * 60 * MIN));
    const hass = playbackHass(makeDay({ events: [], events_error: "ApiError -12" }));
    const el = document.createElement("rv-playback");
    el.thumbLoader = new ThumbLoader(2, instantImage);
    el.hass = hass;
    el.deviceId = "dev-cam";
    document.body.appendChild(el);
    await vi.advanceTimersByTimeAsync(0);
    expect(sentOf(hass, "reolink_viewer/timeline/day")).toHaveLength(1);
    await vi.advanceTimersByTimeAsync(EVENTS_RETRY_MS);
    const days = sentOf(hass, "reolink_viewer/timeline/day");
    expect(days).toHaveLength(2);
    expect(days[1]).not.toHaveProperty("max_age");
    // While it keeps failing: a few quick tries, then the normal refresh.
    await vi.advanceTimersByTimeAsync(EVENTS_RETRY_MS * 5);
    expect(sentOf(hass, "reolink_viewer/timeline/day")).toHaveLength(1 + EVENTS_RETRIES);
  });

  it("describes the cache state", () => {
    expect(describeCache({ complete: true, bytes: 12_345_678, error: null })).toBe("cached (12.3 MB)");
    expect(describeCache({ complete: false, bytes: 500_000, error: null })).toBe("filling (0.5 MB so far)");
    expect(describeCache({ complete: false, bytes: 0, error: "HTTP 500" })).toBe("failed: HTTP 500");
    // The download stopped where the cut begins.
    expect(describeCache({ complete: false, bytes: 240_000_000, error: null, stopped_ms: 3_420_000, cut: { login: "shared" } })).toBe(
      "copied to 57.0 min (240.0 MB) · Reolink protocol cut: no fragment, shared login",
    );
    // A deep start the device's cut served.
    expect(
      describeCache({ complete: false, bytes: 500_000, error: null, cut: { first_fragment_ms: 380.4, login: "new" } }),
    ).toBe("filling (0.5 MB so far) · Reolink protocol cut: first fragment 380 ms, new login");
    expect(describeCache({ complete: true, bytes: 500_000, error: null, cut: { login: "shared" } })).toBe(
      "cached (0.5 MB) · Reolink protocol cut: no fragment, shared login",
    );
    expect(describeCache({ complete: false, bytes: 0, error: null, cut: { error: "timeout" } })).toBe(
      "filling (0.0 MB so far) · Reolink protocol cut: failed (timeout)",
    );
    expect(
      describeCache({ complete: false, bytes: 0, error: null, cut: {}, cut_error: "no stream slot within 5 s (7 of 7 in use)" }),
    ).toBe("filling (0.0 MB so far) · Reolink protocol cut not used: no stream slot within 5 s (7 of 7 in use)");
    // A doorbell's recording fetched from its SD card, in spans.
    expect(
      describeCache({
        complete: false,
        bytes: 3_100_000,
        error: null,
        sd_cut: { first_fragment_ms: 512.3, media_s: 31.2, length_s: 44, spans: 2, codec: "h265" },
      }),
    ).toBe("filling (3.1 MB so far) · from the doorbell: first fragment 512 ms, 31 of 44 s, 2 tries, H.265");
    expect(
      describeCache({ complete: true, bytes: 2_500_000, error: null, cut_wait_ms: 8_400, sd_cut: { first_fragment_ms: 2176, media_s: 9, length_s: 11 } }),
    ).toBe("cached (2.5 MB) · from the doorbell: first fragment 2176 ms, 9 of 11 s, waited 8 s for another recording");
    expect(
      describeCache({ complete: false, bytes: 0, error: "the doorbell sent nothing within 20 s", sd_cut: { length_s: 21 } }),
    ).toBe("failed: the doorbell sent nothing within 20 s · from the doorbell: nothing yet");
    // Waiting behind another recording of the doorbell (one at a time).
    expect(describeCache({ complete: false, bytes: 0, error: null, source: "cut", cut_waiting: true })).toBe(
      "filling (0.0 MB so far) · from the doorbell: waiting while it sends another recording",
    );
  });

  it("keeps the day on screen when a background refresh of it fails", async () => {
    const hass = playbackHass();
    const el = await mount(hass);
    const shown = el._day;
    if (!shown) throw new Error("no day");
    const callWS = hass.callWS.bind(hass);
    hass.callWS = <T,>(message: Record<string, unknown>): Promise<T> =>
      message.type === "reolink_viewer/timeline/day"
        ? Promise.reject(new Error("day search failed: TimeoutError"))
        : callWS<T>(message);
    // The Doorbell's event search fails while it is busy sending a recording.
    await el._loadDay(shown.date, { keepView: true, quiet: true });
    expect(el._day).toBe(shown);
    expect(el._error).toBeUndefined();
    expect(el._refreshError).toBe("day search failed: TimeoutError");
    // Asked for (not a refresh): the warning shows.
    await el._loadDay(shown.date);
    expect(el._error).toBe("day search failed: TimeoutError");
  });

  it("says under the player how far a doorbell's recording has come", () => {
    expect(doorbellNote({ complete: false, bytes: 0, error: null })).toBeUndefined();
    expect(doorbellNote({ complete: false, bytes: 0, error: null, cut_waiting: true })).toBe(
      "Waiting for the doorbell to finish sending another recording…",
    );
    expect(doorbellNote({ complete: false, bytes: 0, error: null, sd_cut: { length_s: 21 } })).toBe(
      "Asking the doorbell for this recording…",
    );
    expect(doorbellNote({ complete: false, bytes: 9, error: null, sd_cut: { media_s: 4.6, length_s: 21 } })).toBe(
      "Fetching the recording from the doorbell: 5 of 21 s",
    );
  });

  it("offers the playback check and its saved reports under Details", async () => {
    const hass = playbackHass();
    hass.responses["reolink_viewer/playback/check_reports"] = {
      reports: [
        { id: "r1", setup: "iPhone app, Nabu Casa", text: "report text", done: false, updated: "2026-10-17T12:00:00Z" },
        { id: "l1", setup: "Live check · Desktop Chrome, LAN", text: "live report", done: true, updated: "2026-10-17T12:00:00Z" },
      ],
    };
    const el = await mount(hass);
    const buttons = () => [...el.renderRoot.querySelectorAll<HTMLButtonElement>(".check button")];
    const named = (name: string) => buttons().find((b) => b.textContent.trim() === name);
    // The check itself is loaded the first time it is opened.
    expect(named("Run playback check")).toBeUndefined();
    expect(el.renderRoot.querySelector(".check [role=status]")?.textContent).toBe("Loading…");
    // A quiet link after the last event opens it (under the deck, or at the page's end).
    const toggle = el.renderRoot.querySelector<HTMLButtonElement>(".list .debug-toggle");
    if (!toggle) throw new Error("no toggle");
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    expect(el.renderRoot.querySelector<HTMLElement>("#debug")?.hidden).toBe(true);
    toggle.click();
    await el.updateComplete;
    expect(toggle.getAttribute("aria-expanded")).toBe("true");
    expect(el.renderRoot.querySelector<HTMLElement>("#debug")?.hidden).toBe(false);
    await vi.waitFor(() => {
      expect(named("Run playback check")).toBeDefined();
    });
    // No report yet: nothing to copy.
    expect(named("Copy report")).toBeUndefined();
    expect([...el.renderRoot.querySelectorAll(".check .setups label")].map((o) => o.textContent)).toContain(
      "iPhone app, Tailscale",
    );
    expect(el.renderRoot.querySelector("select")).toBeNull();
    // HD is on for local setups, off for remote ones (it fetches a main recording).
    const hdBox = () =>
      [...el.renderRoot.querySelectorAll<HTMLLabelElement>(".check label")]
        .find((l) => l.textContent.includes("Switch to HD and back"))
        ?.querySelector("input");
    const setup = (value: string) => {
      const input = el.renderRoot.querySelector<HTMLInputElement>(`.check .setups input[value="${value}"]`);
      if (!input) throw new Error(`no setup ${value}`);
      input.checked = true;
      input.dispatchEvent(new Event("change"));
    };
    setup("iPhone app, Nabu Casa");
    await el.updateComplete;
    expect(hdBox()?.checked).toBe(false);
    setup("Desktop Chrome, LAN");
    await el.updateComplete;
    expect(hdBox()?.checked).toBe(true);
    named("Saved reports")?.click();
    await flush();
    await el.updateComplete;
    expect(el.renderRoot.querySelector(".reports")?.textContent).toContain("iPhone app, Nabu Casa · running or cut short");
    // The live check's reports are not this check's.
    expect(el.renderRoot.querySelectorAll(".reports li")).toHaveLength(1);
    [...el.renderRoot.querySelectorAll<HTMLButtonElement>(".reports button")].find((b) => b.textContent.trim() === "Show")?.click();
    await el.updateComplete;
    expect(el.renderRoot.querySelector("pre.report")?.textContent).toBe("report text");
    expect(named("Copy report")?.disabled).toBe(false);
    // A report without a plain summary shows none.
    expect(el.renderRoot.querySelector(".check rv-findings")).toBeNull();
  });

  it("shows load errors", async () => {
    const hass = playbackHass();
    const base = hass.callWS.bind(hass);
    hass.callWS = <T,>(message: Record<string, unknown>) =>
      message.type === "reolink_viewer/timeline/day"
        ? // eslint-disable-next-line @typescript-eslint/prefer-promise-reject-errors
          Promise.reject({ code: "search_failed", message: "day search failed" })
        : base<T>(message);
    const el = await mount(hass);
    const banner = el.renderRoot.querySelector(".problem");
    expect(banner?.querySelector("strong")?.textContent).toBe(
      "The recorder did not answer when asked for this day's recordings.",
    );
    expect(banner?.querySelector("details")?.textContent).toContain("Could not load recordings: day search failed");
    expect(banner?.querySelector("a.help-link")?.getAttribute("href")).toMatch(/troubleshooting\.md#recordings-and-events$/);
    // Not "no events": none could be read; the banner says so, once (the list nothing).
    expect(el.renderRoot.querySelector("rv-event-list")).toBeNull();
    expect(el.renderRoot.querySelector(".events .list .placeholder")).toBeNull();
    expect(el.renderRoot.querySelector(".events .list")?.textContent.trim()).toBe("Details and playback check");
    expect(el.renderRoot.querySelectorAll(".problem")).toHaveLength(1);
  });

  it("says a camera that is offline is why its SD card cannot be read", async () => {
    const hass = playbackHass();
    const base = hass.callWS.bind(hass);
    hass.callWS = <T,>(message: Record<string, unknown>) =>
      message.type === "reolink_viewer/timeline/day"
        ? // eslint-disable-next-line @typescript-eslint/prefer-promise-reject-errors
          Promise.reject({ code: "search_failed", message: "camera unreachable" })
        : base<T>(message);
    const el = document.createElement("rv-playback");
    el.offline = true;
    el.hass = hass;
    el.deviceId = "dev-cam";
    el.cameraName = "Front Yard";
    document.body.appendChild(el);
    for (let i = 0; i < 4; i += 1) await flush();
    await el.updateComplete;
    const banner = el.renderRoot.querySelector(".problem");
    expect(banner?.querySelector("strong")?.textContent).toBe(
      "Front Yard is offline, so the recordings on its SD card cannot be read.",
    );
    expect(banner?.textContent).toContain("They come back when it does.");
  });

  it("warns when the disk keeping the recordings is not ready", async () => {
    const el = await mount(playbackHass());
    expect(el.renderRoot.querySelector(".banner.warning")).toBeNull();
    el.storage = "not_ready";
    await el.updateComplete;
    expect(el.renderRoot.querySelector(".banner.warning")?.textContent).toContain("Front Yard's SD card is not ready");
    el.recorder = "nvr";
    await el.updateComplete;
    const warning = el.renderRoot.querySelector(".banner.warning")?.textContent ?? "";
    expect(warning).toContain("The NVR's hard disk is not ready");
    expect(warning).toContain("Format it in the Reolink app, or replace it.");
  });
});

describe("rv-playback with MSE", () => {
  /** A MediaSource that never opens: enough to choose the MSE player. */
  class IdleMediaSource extends EventTarget {
    static isTypeSupported = () => true;
    readyState = "closed";
  }

  function mseHass(): FakeHass {
    const hass = playbackHass();
    const day = makeDay();
    const base = hass.callWS.bind(hass);
    hass.fetchWithAuth = vi.fn(() => new Promise<Response>(() => undefined));
    hass.callWS = <T,>(message: Record<string, unknown>) => {
      if (message.type === "reolink_viewer/playback/mse") {
        hass.sent.push(message);
        const seg = day.segments.find((s) => s.id === message.segment_id);
        const playback: PlaybackUrl = {
          ...playbackUrl(String(message.segment_id), seg?.start ?? 0),
          base: `/api/reolink_viewer/mse/tok-${String(message.segment_id)}-${hass.sent.length}`,
        };
        delete playback.url;
        return Promise.resolve(playback as T);
      }
      if (message.type === "reolink_viewer/playback/cache_status") {
        hass.sent.push(message);
        return Promise.resolve({ cache: { complete: false, bytes: 40_000_000, error: null }, expected_bytes: 260_000_000 } as T);
      }
      return base<T>(message);
    };
    return hass;
  }

  beforeEach(() => {
    vi.stubGlobal("MediaSource", IdleMediaSource);
    vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:mse");
    vi.spyOn(URL, "revokeObjectURL").mockReturnValue(undefined);
    window.localStorage.clear();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    window.localStorage.clear();
  });

  it("plays through MSE, and seeks within the recording on screen without a new URL", async () => {
    const hass = mseHass();
    const el = await mount(hass);
    await el.playAt(T0 + 60 * MIN + 30_000);
    await flush();
    const mse = sentOf(hass, "reolink_viewer/playback/mse");
    expect(mse[0]).toMatchObject({ segment_id: "s1", at: T0 + 60 * MIN + 30_000 });
    expect(sentOf(hass, "reolink_viewer/playback/url").filter((m) => m.segment_id === "s1")).toHaveLength(0);
    const player = el.renderRoot.querySelector("rv-player");
    expect(player?.mse).toBe(true);
    expect(player?.current?.mse?.base).toContain("/api/reolink_viewer/mse/tok-s1");
    expect(el._metrics.delivery).toBe("MSE (MediaSource)");
    expect(el._describeMode()).toBe("MSE (MediaSource)");
    // The next recording is preloaded through MSE too, as a preload.
    expect(mse.some((m) => m.segment_id === "s2" && m.preload === true)).toBe(true);
    const before = sentOf(hass, "reolink_viewer/playback/mse").length;
    await el.playAt(T0 + 61 * MIN);
    await flush();
    expect(sentOf(hass, "reolink_viewer/playback/mse")).toHaveLength(before);
    expect(el._metrics.delivery).toBe("MSE (MediaSource), same recording");
    expect(el._cursor).toBe(T0 + 61 * MIN);
  });

  it("hands a stream to the file player when MSE cannot play it", async () => {
    const hass = mseHass();
    const el = await mount(hass);
    await el.playAt(T0 + 60 * MIN + 30_000);
    await flush();
    const player = el.renderRoot.querySelector("rv-player");
    player?.dispatchEvent(
      new CustomEvent("rv-player-error", {
        detail: { message: "MSE cannot play hvc1", segmentId: "s1", played: false, fallback: true },
        bubbles: true,
        composed: true,
      }),
    );
    await flush();
    await flush();
    expect(sentOf(hass, "reolink_viewer/playback/url").at(-1)).toMatchObject({
      segment_id: "s1",
      at: T0 + 60 * MIN + 30_000,
    });
    expect(el._metrics).toMatchObject({ fallbacks: 1, lastFallback: "MSE cannot play hvc1" });
    expect(el._describeMode()).toBe("MSE (MediaSource), file player for sub after a failure");
    expect(player?.mse).toBe(false);
    await el.updateComplete;
    expect(el.renderRoot.textContent).toContain("1× (last: MSE cannot play hvc1)");

    // The file player cannot decode it either: the format is named.
    el.renderRoot.querySelector("rv-player")?.dispatchEvent(
      new CustomEvent("rv-player-error", {
        detail: { message: "media error 4", segmentId: "s1", played: false },
        bubbles: true,
        composed: true,
      }),
    );
    await flush();
    await el.updateComplete;
    expect(el._playFailure).toBe("media error 4 (H.265: MSE cannot play hvc1)");
    expect(el.renderRoot.textContent).toContain("This browser cannot play H.265, the video format of this recording.");
  });

  it("can be told to use the file player only", async () => {
    const hass = mseHass();
    const el = await mount(hass);
    await el.playAt(T0 + 60 * MIN + 30_000);
    await flush();
    const select = el.renderRoot.querySelector<HTMLInputElement>('[aria-label="Player"] input[value="file"]');
    if (!select) throw new Error("no player choice");
    select.checked = true;
    select.dispatchEvent(new Event("change"));
    await flush();
    await flush();
    expect(window.localStorage.getItem("reolink-viewer-player")).toBe("file");
    expect(sentOf(hass, "reolink_viewer/playback/url").at(-1)).toMatchObject({ segment_id: "s1" });
    expect(el._describeMode()).toBe("file player only (set under Details)");
  });

  it("sets the speed, and shows the recorder's download while a start waits", async () => {
    const hass = mseHass();
    const el = await mount(hass);
    const speed = el.renderRoot.querySelector<HTMLElement>('[role="radiogroup"][aria-label="Playback speed"]');
    if (!speed) throw new Error("no speeds");
    const speeds = () => [...speed.querySelectorAll<HTMLButtonElement>('[role="radio"]')];
    expect(speeds().map((o) => o.textContent.trim())).toEqual(["0.5×", "1×", "2×", "4×", "8×"]);
    expect(speeds().map((o) => o.tabIndex)).toEqual([-1, 0, -1, -1, -1]);
    speeds()[3]?.click();
    await el.updateComplete;
    const player = el.renderRoot.querySelector("rv-player");
    expect(player?.rate).toBe(4);
    expect(speeds()[3]?.getAttribute("aria-checked")).toBe("true");
    // One keyboard stop: the arrows move along the speeds.
    speeds()[3]?.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true, cancelable: true }));
    await el.updateComplete;
    expect(player?.rate).toBe(8);
    speeds()[4]?.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowLeft", bubbles: true, cancelable: true }));
    await el.updateComplete;
    expect(player?.rate).toBe(4);
    // On a phone, one square that cycles through them.
    const cycle = el.renderRoot.querySelector<HTMLButtonElement>(".speed-cycle");
    expect(cycle?.getAttribute("aria-label")).toBe("Playback speed: 4×. Change to 8×");
    cycle?.click();
    await el.updateComplete;
    expect(player?.rate).toBe(8);
    cycle?.click();
    await el.updateComplete;
    expect(player?.rate).toBe(0.5);
    speeds()[3]?.click();
    await el.updateComplete;
    // The video waits for its first frame (happy-dom would report one at once).
    vi.spyOn(HTMLMediaElement.prototype, "play").mockImplementation(() => new Promise<void>(() => undefined));
    await el.playAt(T0 + 60 * MIN + 30_000);
    await new Promise((resolve) => setTimeout(resolve, 1_100));
    expect(el._note).toBe("Fetching the recording from the recorder: 40 MB of about 260 MB");
    expect(String(sentOf(hass, "reolink_viewer/playback/cache_status")[0]?.token)).toMatch(/^tok-s1-/);
  });

  it("says it asks the recorder while its cut serves a start, and searches the HD list ahead", async () => {
    const hass = mseHass();
    const base = hass.callWS.bind(hass);
    hass.callWS = <T,>(message: Record<string, unknown>) => {
      if (message.type === "reolink_viewer/playback/cache_status") {
        hass.sent.push(message);
        const cache = { complete: false, bytes: 1_000_000, error: null, cut: { login: "new", error: null } };
        return Promise.resolve({ cache, expected_bytes: 260_000_000 } as T);
      }
      return base<T>(message);
    };
    const el = await mount(hass);
    // Where HD plays, the day's HD list is searched in the background, once.
    el._hd = { main: true, reason: "avc1.640033 at 2560×1440 is supported" };
    await el._loadDay("2026-10-17");
    await el._loadDay("2026-10-17");
    const ahead = sentOf(hass, "reolink_viewer/timeline/day").filter((m) => m.stream === "main");
    expect(ahead).toEqual([expect.objectContaining({ date: "2026-10-17", background: true })]);
    vi.spyOn(HTMLMediaElement.prototype, "play").mockImplementation(() => new Promise<void>(() => undefined));
    await el.playAt(T0 + 60 * MIN + 30_000);
    await new Promise((resolve) => setTimeout(resolve, 1_100));
    expect(el._note).toBe("Asking the recorder for this moment…");
  });
});

describe("rv-playback while dragging", () => {
  /** A scrub session that answers each moment with the key frame half a second before it. */
  class ScrubSocket implements SocketLike {
    binaryType = "blob";
    readyState = 0;
    onopen: ((event: unknown) => void) | null = null;
    onmessage: ((event: { data: unknown }) => void) | null = null;
    onclose: ((event: unknown) => void) | null = null;
    onerror: ((event: unknown) => void) | null = null;
    asked: number[] = [];
    closed = false;

    constructor(readonly url: string) {
      queueMicrotask(() => {
        this.readyState = 1;
        this.onopen?.({});
      });
    }

    send(data: string): void {
      const { seq, at } = JSON.parse(data) as { seq: number; at: number };
      this.asked.push(at);
      // As the server (views._scrub_request): a moment is whole milliseconds.
      if (!Number.isInteger(at)) return;
      const header = { seq, at, time: at - 500, source: "store", kind: "fmp4", codec: "avc1", timing: { ms: 2 }, interval: 4000 };
      const json = new TextEncoder().encode(JSON.stringify({ ...header, init: 1, data: 1 }));
      const out = new Uint8Array(4 + json.length + 2);
      new DataView(out.buffer).setUint32(0, json.length);
      out.set(json, 4);
      queueMicrotask(() => this.onmessage?.({ data: out.buffer }));
    }

    close(): void {
      this.closed = true;
      this.readyState = 3;
    }
  }

  async function scrubMount(hass = playbackHass()) {
    const base = hass.callWS.bind(hass);
    hass.callWS = <T,>(message: Record<string, unknown>) => {
      if (message.type === "reolink_viewer/playback/scrub") {
        hass.sent.push(message);
        return Promise.resolve({ url: "/api/reolink_viewer/scrub?authSig=s", expires_in: 600 } as T);
      }
      return base<T>(message);
    };
    const el = await mount(hass);
    const sockets: ScrubSocket[] = [];
    el.scrubSocket = (url) => {
      const socket = new ScrubSocket(url);
      sockets.push(socket);
      return socket;
    };
    const picture = el.renderRoot.querySelector("rv-scrub-picture");
    if (!picture) throw new Error("no scrub picture");
    const painted: number[] = [];
    picture.codecs = {
      available: true,
      paint: (p: ScrubPicture) => {
        painted.push(p.time);
        return Promise.resolve(true);
      },
      close: () => undefined,
    } as unknown as KeyFramePainter;
    const timeline = el.renderRoot.querySelector("rv-timeline");
    const player = el.renderRoot.querySelector("rv-player");
    if (!timeline || !player) throw new Error("no timeline or player");
    const send = (target: Element, type: string, detail: unknown = {}) =>
      target.dispatchEvent(new CustomEvent(type, { detail, bubbles: true, composed: true }));
    return { el, hass, sockets, picture, painted, timeline, player, send };
  }

  const settle = async (el: RvPlayback) => {
    for (let i = 0; i < 6; i += 1) await flush();
    await el.updateComplete;
  };

  it("paints the server's picture where the video has none, until the video starts there", async () => {
    const { el, hass, sockets, picture, painted, timeline, player, send } = await scrubMount();
    const at = T0 + 61 * MIN;
    // A drag's time comes from the pointer's pixel: a fraction of a millisecond.
    const pointer = at + 0.37;
    send(timeline, "rv-scrub", { time: pointer });
    await settle(el);
    expect(sentOf(hass, "reolink_viewer/playback/scrub")).toEqual([
      expect.objectContaining({ device_id: "dev-cam", date: "2026-10-17" }),
    ]);
    expect(sockets[0]?.url).toBe("/api/reolink_viewer/scrub?authSig=s");
    expect(sockets[0]?.asked).toEqual([at]);
    expect(el._scrubPicture?.time).toBe(at - 500);
    expect(painted).toEqual([at - 500]);
    await picture.updateComplete;
    expect(picture.renderRoot.querySelector(".frame")?.classList.contains("on")).toBe(true);
    // The pointer is the time while dragging, whatever the playing video says.
    send(player, "rv-time", { time: T0 + 60 * MIN });
    expect(el._cursor).toBe(pointer);
    // No hover picture: the scrub's picture is in the player.
    const thumbs = sentOf(hass, "reolink_viewer/thumbnail/urls").length;
    send(timeline, "rv-hover", { time: at, x: 200 });
    await settle(el);
    expect(el._hover?.bare).toBe(true);
    expect(el.renderRoot.querySelector(".hover-thumb")).toBeNull();
    expect(sentOf(hass, "reolink_viewer/thumbnail/urls")).toHaveLength(thumbs);
    // How long the picture took is measured on the real clock: "0 ms" here, a few on a busy
    // machine (2 ms on CI).
    expect(el._metrics.scrub).toMatchObject({
      asked: 1,
      shown: 1,
      missed: 0,
      last: expect.stringMatching(/^store, \d+ ms, 0\.5 s before$/) as unknown,
    });

    // Released: it plays from there; the picture stays until the video's first frame.
    const play = vi.spyOn(player, "play").mockResolvedValue(undefined);
    send(timeline, "rv-seek", { time: at });
    await settle(el);
    expect(play).toHaveBeenCalledTimes(1);
    expect(el._scrubPicture).toBeDefined();
    send(player, "rv-first-frame", { ms: 300 });
    await el.updateComplete;
    expect(el._scrubPicture).toBeUndefined();

    // Another day: the session closes.
    el.renderRoot.querySelector<HTMLButtonElement>('button[aria-label="The day before"]')?.click();
    await settle(el);
    expect(sockets[0]?.closed).toBe(true);
  });

  it("shows the video's own frame where it has it buffered, and asks the server nothing", async () => {
    const { el, hass, timeline, player, send } = await scrubMount();
    player.buffers = () => true;
    const preview = vi.spyOn(player, "preview").mockReturnValue(true);
    send(timeline, "rv-scrub", { time: T0 + 61 * MIN });
    await settle(el);
    expect(preview).toHaveBeenCalledWith(T0 + 61 * MIN);
    expect(sentOf(hass, "reolink_viewer/playback/scrub")).toHaveLength(0);
    expect(el._scrubPicture).toBeUndefined();
  });

  it("asks nothing between recordings, and takes the picture away when the browser takes the drag", async () => {
    const { el, sockets, timeline, send } = await scrubMount();
    send(timeline, "rv-scrub", { time: T0 + 300 * MIN });
    await settle(el);
    expect(sockets).toHaveLength(0);
    send(timeline, "rv-scrub", { time: T0 + 61 * MIN });
    await settle(el);
    expect(el._scrubPicture).toBeDefined();
    send(timeline, "rv-hover-end");
    await el.updateComplete;
    expect(el._scrubPicture).toBeUndefined();
  });

  it("pauses the video while dragging: a cancelled drag plays on, a release plays from there", async () => {
    const { el, timeline, player, send } = await scrubMount();
    const hold = vi.spyOn(player, "hold").mockReturnValue(true);
    const resume = vi.spyOn(player, "resume").mockImplementation(() => undefined);
    const playAt = vi.spyOn(el, "playAt").mockResolvedValue(undefined);
    send(timeline, "rv-scrub", { time: T0 + 61 * MIN });
    send(timeline, "rv-scrub", { time: T0 + 61 * MIN + 500 });
    await settle(el);
    expect(hold).toHaveBeenCalledTimes(1);
    // The browser took the drag: the video plays on.
    send(timeline, "rv-hover-end");
    expect(resume).toHaveBeenCalledTimes(1);
    // Released: it plays from there, not on from where it was.
    send(timeline, "rv-scrub", { time: T0 + 61 * MIN });
    send(timeline, "rv-seek", { time: T0 + 61 * MIN });
    expect(hold).toHaveBeenCalledTimes(2);
    expect(resume).toHaveBeenCalledTimes(1);
    expect(playAt).toHaveBeenCalledTimes(1);
    // A drag over a video already paused leaves it paused when cancelled.
    hold.mockReturnValue(false);
    send(timeline, "rv-scrub", { time: T0 + 61 * MIN });
    send(timeline, "rv-hover-end");
    expect(resume).toHaveBeenCalledTimes(1);
  });

  it("a release plays from the picture on screen when it is the pointer's, else from the pointer", async () => {
    const { el, picture, timeline, send } = await scrubMount();
    const playAt = vi.spyOn(el, "playAt").mockResolvedValue(undefined);
    const drag = async (time: number) => {
      send(timeline, "rv-scrub", { time });
      await settle(el);
      await picture.updateComplete;
    };
    // The picture is the key frame 0.5 s before the moment asked (the stand-in session's).
    const at = T0 + 61 * MIN;
    await drag(at + 0.37);
    expect(picture.shown?.time).toBe(at - 500);
    send(timeline, "rv-seek", { time: at + 0.37 });
    expect(playAt).toHaveBeenLastCalledWith(at - 500);
    // Late (the pointer went on, past the camera's interval and half a second): from the pointer.
    await drag(at);
    send(timeline, "rv-seek", { time: at + 30_000 });
    expect(playAt).toHaveBeenLastCalledWith(at + 30_000);
    // In the recording before the pointer's: from the pointer.
    const next = T0 + 62 * MIN + 200;
    await drag(next);
    expect(picture.shown?.time).toBe(next - 500);
    send(timeline, "rv-seek", { time: next });
    expect(playAt).toHaveBeenLastCalledWith(next);
    // A click (no drag): from the click, whatever was shown before.
    send(timeline, "rv-seek", { time: at + 0.37 });
    expect(playAt).toHaveBeenLastCalledWith(at + 0.37);
  });

  it("lets a released picture go after a while if the video never starts", async () => {
    const { el, timeline, send } = await scrubMount();
    vi.spyOn(el, "playAt").mockResolvedValue(undefined);
    send(timeline, "rv-scrub", { time: T0 + 61 * MIN });
    await settle(el);
    vi.useFakeTimers();
    try {
      send(timeline, "rv-seek", { time: T0 + 61 * MIN });
      vi.advanceTimersByTime(SCRUB_HOLD_MS - 1);
      expect(el._scrubPicture).toBeDefined();
      vi.advanceTimersByTime(1);
      expect(el._scrubPicture).toBeUndefined();
    } finally {
      vi.useRealTimers();
    }
  });

  it("falls back to the buffer for the day when the session cannot open", async () => {
    const { el, hass, timeline, send } = await scrubMount();
    el.scrubSocket = () => {
      const socket = {
        binaryType: "",
        readyState: 3,
        onopen: null,
        onmessage: null,
        onclose: null,
        onerror: null as ((event: unknown) => void) | null,
        send: () => undefined,
        close: () => undefined,
      };
      queueMicrotask(() => socket.onerror?.({}));
      return socket;
    };
    send(timeline, "rv-scrub", { time: T0 + 61 * MIN });
    await settle(el);
    expect(el._scrubPicture).toBeUndefined();
    // Hovering fetches thumbnails as before.
    send(timeline, "rv-hover", { time: T0 + 61 * MIN, x: 200 });
    await settle(el);
    expect(sentOf(hass, "reolink_viewer/thumbnail/urls").length).toBeGreaterThan(0);
  });

  it("the playback check's P row drags the timeline itself, and reports what it showed", async () => {
    const hass = playbackHass();
    hass.responses["reolink_viewer/playback/peek"] = { segment_id: "s", cache: null };
    hass.responses["reolink_viewer/playback/stats"] = {
      vod: {
        filling: 2,
        prefetching: 1,
        rewriting: 1,
        baichuan: { enabled: true, logged_in: 1, logins: 3, logouts: 2, cuts_running: 0 },
      },
    };
    hass.responses["reolink_viewer/playback/check_report"] = null;
    const { el, sockets, player } = await scrubMount(hass);
    // Every player (the tab's and the second viewer's) starts a recording at once: its first frame.
    const Player = customElements.get("rv-player") as unknown as { prototype: { play: (...args: unknown[]) => Promise<void> } };
    let started: number | undefined;
    vi.spyOn(Player.prototype, "play").mockImplementation(function (this: HTMLElement, ...args: unknown[]) {
      const [item, offset] = args as [{ start: number }, number];
      if (this === player) started = item.start + offset;
      setTimeout(() => this.dispatchEvent(new CustomEvent("rv-first-frame", { detail: { ms: 200 } })), 5);
      return Promise.resolve();
    });
    Object.defineProperty(player, "time", { get: () => started });
    const target = (el as unknown as { _checkTarget(): CheckTarget })._checkTarget();
    const check = new PlaybackCheck(target, { setup: "test", soakMinutes: 0 });
    check.timeScale = 0.02;
    await (check as unknown as { _drag(): Promise<void> })._drag();
    const report = check.text;
    expect(report).toContain("P  Pictures while dragging: painted with WebCodecs");
    expect(report).toMatch(/ {3}slow \(30 s of recording in 10 s\): \d+ pictures, the first after/);
    expect(report).toContain("within the camera's 4.0 s of their moment (0.5 to 0.5 s before)");
    // Released, the video began at the picture shown (the key frame 0.5 s before the pointer).
    expect(report).toContain("   release: the picture stayed until the video's first frame");
    expect(report).toMatch(/; it began under 0\.1 s from the picture's own time \(0\.5 s before the pointer\) ✓/);
    // Where the release's start spent its time: the page's steps, then the server's.
    expect(report).toMatch(/ {5}\[URL \d+ ms( \(server [\d.]+ ms\))?\] /);
    // How busy Home Assistant was as the release started.
    expect(report).toContain(
      "     Home Assistant: 2 downloads from the recorder (1 for no viewer: next files, warm hours) · 1 plain-copy rewrite",
    );
    expect(report).toContain("     server: ");
    expect(report).toContain("   hovering while dragging: the time alone, no thumbnail ✓");
    expect(report).toContain("   the NVR: 0 more logins while dragging ✓");
    // Every moment asked in whole milliseconds; the fast drag rested inside a recording.
    const asked = sockets.flatMap((socket) => socket.asked);
    expect(asked.length).toBeGreaterThan(3);
    expect(asked.every((at) => Number.isInteger(at))).toBe(true);
    // The fast drag rests inside the last recording, and the last picture shows it.
    expect(report).toMatch(/ {3}fast \(2\.8 min in 5 s\): .*at rest, 0\.5 s from the pointer.* ✓/);
    // The next 30 s beside a second viewer of the camera, playing the other recording; it went away again.
    expect(report).toMatch(/ {3}beside another viewer \(playing the \d{1,2}:\d{2}:\d{2} [AP]M recording, [\d.]+ (?:s|min) long, started in \d+ ms\): \d+ pictures, .*; the viewer played .*, longest stall .* ✓/);
    expect(document.querySelectorAll("body > rv-player")).toHaveLength(0);
    expect(report).toContain("   over what the video has buffered: skipped, nothing playing");
    expect(check.inShort(true).findings.map((f) => f.text)).toContain("While dragging, pictures are decoded with WebCodecs.");
  });

  it("the P row's drag over what the video has buffered asks the server nothing", async () => {
    const hass = playbackHass();
    hass.responses["reolink_viewer/playback/peek"] = { segment_id: "s", cache: null };
    hass.responses["reolink_viewer/playback/stats"] = { vod: {} };
    hass.responses["reolink_viewer/playback/check_report"] = null;
    const { el, sockets, player } = await scrubMount(hass);
    // s1 plays, at its 60th second, with 4 s either side buffered.
    const now = T0 + 61 * MIN;
    Object.defineProperty(player, "current", { get: () => ({ segmentId: "s1", start: T0 + 60 * MIN, end: T0 + 62 * MIN }) });
    Object.defineProperty(player, "time", { get: () => now });
    player.buffers = (time: number) => Math.abs(time - now) < 4000;
    const preview = vi.spyOn(player, "preview").mockReturnValue(true);
    vi.spyOn(player, "play").mockImplementation(() => {
      setTimeout(() => player.dispatchEvent(new CustomEvent("rv-first-frame", { detail: { ms: 200 } })), 5);
      return Promise.resolve();
    });
    const target = (el as unknown as { _checkTarget(): CheckTarget })._checkTarget();
    const check = new PlaybackCheck(target, { setup: "test", soakMinutes: 0 });
    check.timeScale = 0.02;
    await (check as unknown as { _drag(): Promise<void> })._drag();
    const report = check.text;
    expect(report).toContain("   over what the video has buffered: 8 of 8 moments shown by the video, 0 pictures asked of the server ✓");
    expect(preview).toHaveBeenCalled();
    // The drag went over s2, the other recording; none was left to play meanwhile.
    expect(Math.min(...sockets.flatMap((socket) => socket.asked))).toBeGreaterThanOrEqual(T0 + 62 * MIN);
    expect(report).toContain("   beside another viewer: none (no second recording not cached on this day)");
    // The drag paused the tab's video.
    expect(report).toContain("   this tab's video while dragging: paused ✓");
  });

  it("describes the pictures while dragging for the debug panel, with how they are painted", () => {
    const webCodecs = { how: "WebCodecs" as const };
    expect(describeScrub(undefined, false, webCodecs)).toBe("painted with WebCodecs · none yet");
    expect(describeScrub(undefined, false, { how: "none", why: "this browser has neither WebCodecs nor MSE" })).toBe(
      "not here: this browser has neither WebCodecs nor MSE",
    );
    expect(describeScrub(undefined, true, webCodecs)).toContain("could not open");
    expect(
      describeScrub({ asked: 5, shown: 4, missed: 1, last: "device, 270 ms, 0.4 s before" }, false, {
        how: "MSE",
        why: "this browser has no VideoDecoder",
      }),
    ).toBe("painted with MSE (this browser has no VideoDecoder) · 4 shown of 5 asked, 1 missed (last: device, 270 ms, 0.4 s before)");
    expect(describeScrub(undefined, false, undefined)).toBe("none yet");
  });
});

describe("videoCodec", () => {
  it("takes the video codec from an MSE type", () => {
    expect(videoCodec('video/mp4; codecs="avc1.640033,mp4a.40.2"')).toBe("avc1.640033");
    expect(videoCodec('video/mp4; codecs="hvc1.1.6.L153.B0"')).toBe("hvc1.1.6.L153.B0");
    expect(videoCodec("")).toBeNull();
    expect(videoCodec(undefined)).toBeNull();
  });
});

describe("labels", () => {
  it("say speeds as a person reads them", () => {
    expect(rateLabel(0.5)).toBe("0.5×");
    expect(rateLabel(1)).toBe("1×");
  });
});

describe("fadeCut", () => {
  it("fades a sideways row while some of it is past its end", () => {
    const row = document.createElement("div");
    let left = 0;
    Object.defineProperty(row, "scrollLeft", { get: () => left });
    Object.defineProperty(row, "clientWidth", { get: () => 300 });
    Object.defineProperty(row, "scrollWidth", { get: () => 500 });
    fadeCut(row);
    expect(row.classList.contains("cut")).toBe(true);
    expect(row.classList.contains("cut-start")).toBe(false);
    // Part way: faded at both ends.
    left = 100;
    fadeCut(row);
    expect([row.classList.contains("cut-start"), row.classList.contains("cut")]).toEqual([true, true]);
    // Scrolled to its end: nothing past it, its start faded.
    left = 200;
    fadeCut(row);
    expect(row.classList.contains("cut")).toBe(false);
    expect(row.classList.contains("cut-start")).toBe(true);
  });
});
