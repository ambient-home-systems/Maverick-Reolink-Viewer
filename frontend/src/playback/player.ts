import { LitElement, css, html, nothing, type TemplateResult } from "lit";

import { enterFullScreen, exitFullScreen, type FullHow } from "../full-screen";
import { icon } from "../icons";
import type { Explained } from "../live/explain";
import { enterPip, exitPip, inPip, movePip } from "../pip";
import { boardChromeStyles, boardNumberStyles, iconStyles } from "../styles";
import { ZoomController, zoomLabel, zoomStyles } from "../zoom";
import { MseFeeder, MseUnsupported, type FeederStats, type MseSource, type NudgeDetail } from "./mse-feeder";

/** One recording the player can show: a file URL, or MSE fragments. */
export interface PlayItem {
  /** Tells sources apart: the URL or the fragment path (one per grant). */
  key: string;
  /** Tells recordings apart (stream, recording, copy): what a swap or preload compares. */
  recording: string;
  url?: string;
  mse?: MseSource;
  segmentId: string;
  /** UTC ms of the recording's first frame (per the search). */
  start: number;
  end: number;
  /** Called once the player no longer holds the recording (ends its lease). */
  release?: () => void;
}

export interface FirstFrameDetail {
  segmentId: string;
  /** From the request to play (e.g. a click) to the first frame on screen. */
  ms: number;
}

export interface AdvanceDetail {
  segmentId: string;
  /** From the end of one file to the first frame of the next. */
  gapMs: number;
}

export interface PlayerErrorDetail {
  message: string;
  segmentId: string | undefined;
  /** The recording had been playing (a read failed mid-way, not at the start). */
  played: boolean;
  /** The MSE player cannot play this recording: the file player may. */
  fallback: boolean;
}

/** The picture shown before a recording plays: the chosen event's, with what it is. */
export interface PlayerPoster {
  url?: string | undefined;
  /** "20:58 Person · Doorbell · 1:25". */
  caption: string;
}

/** The chrome over a playing picture fades after this long without the pointer moving. */
export const CHROME_IDLE_MS = 3_000;
/** A tap waits this long for a second one (a double tap zooms): then it plays or pauses. */
const TAP_WAIT_MS = 300;

/** The speeds offered (playbackRate). */
export const RATES = [0.5, 1, 2, 4, 8] as const;
/** A frame at least this many times as wide as tall is a panorama (its idle caption at the foot). */
export const PANORAMA = 2;

/** A play() the browser refused or cut short. */
export interface PlayRefusal {
  /** The error's name: NotAllowedError (autoplay), AbortError (a new load or a pause), … */
  name: string;
  /** Its name and message. */
  text: string;
  /** When (performance.now()). */
  at: number;
}

/**
 * A two-buffer player. The active <video> plays the current recording; the
 * hidden one holds the next recording, already loading, so moving on at the
 * end of a file is a swap rather than a new request. Each <video> plays a
 * file URL, or MSE fragments fed by an MseFeeder.
 *
 * Picture-in-picture moves with the swap to the next file where the browser
 * lets it (Chrome does), and closes otherwise rather than show nothing.
 *
 * Events: `rv-time` (absolute time while playing), `rv-first-frame`,
 * `rv-advanced` (moved to the preloaded file), `rv-ended` (nothing preloaded),
 * `rv-player-error`, `rv-pip` (in or out of picture-in-picture), `rv-nudged`
 * (a video that stood still was nudged on).
 */
export class RvPlayer extends LitElement {
  static override properties = {
    muted: { type: Boolean },
    rate: { type: Number },
    note: { attribute: false },
    message: { attribute: false },
    action: { attribute: false },
    cameraName: { attribute: false },
    number: { attribute: false },
    poster: { attribute: false },
    starting: { attribute: false },
    ratio: { attribute: false },
    _natural: { state: true },
    _shown: { state: true },
    _chrome: { state: true },
    _full: { state: true },
    _active: { state: true },
    _paused: { state: true },
    _waiting: { state: true },
    _started: { state: true },
    _pip: { state: true },
  };

  declare muted: boolean;
  /** Playback speed (both videos, so a file change keeps it). */
  declare rate: number;
  /** Shown over the video while it waits (e.g. download progress). */
  declare note: string | undefined;
  /**
   * What the board says in place of the picture (a day being read, nothing
   * recorded, a start that failed): over the board, as a tile says it.
   */
  declare message: Explained | undefined;
  /** What to do about the message: a button under it. */
  declare action: { label: string; go: () => void } | undefined;
  declare _active: 0 | 1;
  declare _paused: boolean;
  declare _waiting: boolean;
  /** A recording was asked for: until then, no controls on the empty board. */
  declare _started: boolean;
  /** One of its videos is in picture-in-picture. */
  declare _pip: boolean;
  /** The camera's name, at the foot of the picture. */
  declare cameraName: string;
  /** Its number on the board, top left. */
  declare number: number | undefined;
  /** The chosen event's picture, until a recording shows its first frame. */
  declare poster: PlayerPoster | undefined;
  /** The camera's picture shape (width over height), as the Live board knows it. */
  declare ratio: number | undefined;
  /** The shape of the first picture or video seen, when the board does not know the camera's. */
  declare _natural: number | undefined;
  /** The frame's shape once a recording showed: kept until the player goes (never mid-playback). */
  private _kept: number | undefined;
  /** A start is on its way (the page asks for the recording): "Starting". */
  declare starting: boolean;
  /** The video on screen has shown a frame since its start (it fades in then). */
  declare _shown: boolean;
  /** The chrome over the picture shows (it fades while playing, untouched). */
  declare _chrome: boolean;
  /** Full screen (the browser's, or the window filled). */
  declare _full: boolean;
  private _fullHow: FullHow = "none";
  private _chromeTimer: ReturnType<typeof setTimeout> | undefined;
  private _tapTimer: ReturnType<typeof setTimeout> | undefined;
  /** The kind of pointer of the last press on the picture (a touch's double tap zooms). */
  private _pointerType = "mouse";

  private _items: [PlayItem | undefined, PlayItem | undefined] = [undefined, undefined];
  private _keys: [string | undefined, string | undefined] = [undefined, undefined];
  private _feeders: [MseFeeder | undefined, MseFeeder | undefined] = [undefined, undefined];
  private _requestedAt: number | undefined;
  /** The first frame after a seek within the recording counts at `seeked`. */
  private _firstOnSeeked = false;
  private _endedAt: number | undefined;
  private _pendingOffset: [number, number] = [0, 0];
  /** The last play() the browser refused or cut short. */
  private _refusal: PlayRefusal | undefined;
  /** Zoom into the picture: the label's Reset, or 0, brings it back. */
  private readonly _zoom = new ZoomController(this, {
    enabled: () => this._started,
    content: () => {
      const video = this._video(this._active);
      return video?.videoWidth ? { w: video.videoWidth, h: video.videoHeight } : undefined;
    },
    onReset: () => {
      // Reset pressed and gone: the keyboard back on the picture.
      void this.updateComplete.then(() => {
        if (this.shadowRoot?.activeElement === null) this.renderRoot.querySelector<HTMLElement>(".frame")?.focus();
      });
    },
  });

  constructor() {
    super();
    this.muted = true;
    this.rate = 1;
    this._active = 0;
    this._paused = true;
    this._waiting = false;
    this._started = false;
    this._pip = false;
    this.cameraName = "";
    this.starting = false;
    this._shown = false;
    this._chrome = true;
    this._full = false;
  }

  override connectedCallback(): void {
    super.connectedCallback();
    document.addEventListener("fullscreenchange", this._onFullscreenChange);
    document.addEventListener("keydown", this._onDocumentKey);
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    document.removeEventListener("fullscreenchange", this._onFullscreenChange);
    document.removeEventListener("keydown", this._onDocumentKey);
    clearTimeout(this._chromeTimer);
    clearTimeout(this._tapTimer);
    this.exitFull();
    for (const slot of [0, 1] as const) void exitPip(this._video(slot)).catch(() => undefined);
  }

  /** Where the keyboard was before full screen, to go back to after it. */
  private _focusBefore: HTMLElement | null | undefined;

  /** Whether the picture fills the screen. */
  get full(): boolean {
    return this._full;
  }

  /** Fill the screen with the picture and its chrome, or come back. */
  toggleFull(): void {
    if (this._full) this.exitFull();
    else this.enterFull();
  }

  enterFull(): void {
    if (this._full) return;
    // The keyboard goes to the picture, and back where it was on leaving.
    this._focusBefore = deepActiveElement();
    this._full = true;
    this._emit("rv-full", { full: true });
    void enterFullScreen(this, () => this._full).then((how) => {
      if (this._full) this._fullHow = how;
      else exitFullScreen(this, how); // left again before it was done
    });
    void this.updateComplete.then(() => {
      if (this._full) this.renderRoot.querySelector<HTMLElement>(".frame")?.focus({ preventScroll: true });
    });
  }

  exitFull(): void {
    if (!this._full) return;
    this._full = false;
    // Before the keyboard goes back: the page behind is no longer inert.
    this._emit("rv-full", { full: false });
    const native = this._fullHow === "native" && document.fullscreenElement !== null;
    exitFullScreen(this, this._fullHow);
    this._fullHow = "none";
    const before = this._focusBefore;
    this._focusBefore = undefined;
    const restore = (): void => {
      // Unless the keyboard went elsewhere meanwhile (it is still in the picture, or nowhere).
      const now = deepActiveElement();
      if (now && now !== document.body && !this.shadowRoot?.contains(now) && now !== this) return;
      if (before?.isConnected && before !== document.body) before.focus({ preventScroll: true });
      else (this.shadowRoot?.activeElement as HTMLElement | null)?.blur();
    };
    restore();
    // The browser's full screen gives the focus back to the picture as it ends: again after it.
    if (native) document.addEventListener("fullscreenchange", restore, { once: true });
  }

  /** Sound on or off (a recording starts muted until Sound is pressed). */
  toggleSound(): void {
    this.muted = !this.muted;
    const video = this._video(this._active);
    // Pressed: the browser lets the sound play (a press is a user's gesture).
    if (video && !this.muted) video.muted = false;
  }

  private readonly _onFullscreenChange = (): void => {
    // The browser left full screen (Esc, its own button): so does the player.
    if (this._fullHow === "native" && !document.fullscreenElement) {
      this._fullHow = "none";
      this.exitFull();
    }
  };

  private readonly _onDocumentKey = (e: KeyboardEvent): void => {
    // Filling the window: Esc leaves (the browser's full screen handles its own).
    if (e.key === "Escape" && this._full && this._fullHow !== "native") this.exitFull();
  };

  /** The chrome shows, and fades again after a while if the recording plays. */
  private _wake(): void {
    this._chrome = true;
    clearTimeout(this._chromeTimer);
    if (!this._started || this._paused) return;
    this._chromeTimer = setTimeout(() => {
      if (!this._paused && !this._keyboardOnChrome()) this._chrome = false;
    }, CHROME_IDLE_MS);
  }

  /**
   * Whether one of the chrome's buttons has the keyboard's focus (it stays
   * shown then). The frame focused by a press on the picture does not count.
   */
  private _keyboardOnChrome(): boolean {
    const within = this.shadowRoot?.activeElement;
    return within instanceof HTMLElement && within.tagName === "BUTTON" && within.matches(":focus-visible");
  }

  /** A press on the picture: plays or pauses (or asks for a start); a gesture of the zoom is not one. */
  private _onClick(e: MouseEvent): void {
    if (this._onControl(e) || this._zoom.gestured) return;
    clearTimeout(this._tapTimer);
    if (this._pointerType === "touch") {
      // A second tap soon is a double tap (the zoom's): the first does nothing then.
      if (this._tapTimer !== undefined) {
        this._tapTimer = undefined;
        return;
      }
      this._tapTimer = setTimeout(() => {
        this._tapTimer = undefined;
        this._togglePlay();
      }, TAP_WAIT_MS);
      return;
    }
    this._togglePlay();
  }

  private _onDoubleClick(e: MouseEvent): void {
    // A touch's double tap zooms; a mouse's goes full screen.
    if (this._pointerType === "touch" || this._onControl(e)) return;
    this.toggleFull();
  }

  /** Whether a press is on one of the chrome's controls (they take their own). */
  private _onControl(e: Event): boolean {
    return e.composedPath().some((node) => node instanceof HTMLElement && (node.tagName === "BUTTON" || node.tagName === "A"));
  }

  private _togglePlay(): void {
    if (!this.current) {
      this._emit("rv-play-request", {});
      return;
    }
    if (this._video(this._active)?.paused) this.resume();
    else this.pause();
  }

  /** Whether the recording plays in picture-in-picture. */
  get pip(): boolean {
    return this._pip;
  }

  /** Into picture-in-picture with the recording on screen, or out of it. */
  async togglePip(): Promise<void> {
    const video = this._video(this._active);
    if (!video) return;
    try {
      if (this._pip) {
        for (const slot of [0, 1] as const) await exitPip(this._video(slot));
      } else {
        await enterPip(video);
      }
    } catch {
      // Refused (nothing loaded yet, or the browser said no): nothing changes.
    }
  }

  private readonly _onPipChange = (): void => {
    const pip = inPip(this._video(0)) || inPip(this._video(1));
    if (pip === this._pip) return;
    this._pip = pip;
    this._emit("rv-pip", { pip });
  };

  /** The swap to another video: picture-in-picture goes with it. */
  private _carryPip(from: HTMLVideoElement | null, to: HTMLVideoElement | null): void {
    if (from && to && inPip(from)) void movePip(from, to);
  }

  protected override updated(changed: Map<string, unknown>): void {
    if (changed.has("_paused") || changed.has("_started")) {
      this._wake();
      if (changed.has("_paused")) this._emit("rv-paused", { paused: this._paused });
    }
    if (changed.has("rate")) {
      for (const slot of [0, 1] as const) this._applyRate(this._video(slot));
    }
    this._zoom.bind(this.renderRoot.querySelector<HTMLElement>(".frame"), this.renderRoot.querySelector<HTMLElement>(".zoom"));
    // The frame's shape, on the host: the page caps the frame's width by it (frame.ts).
    const shape = this.shape;
    if (this._shown && this._kept === undefined) this._kept = shape;
    const value = String(shape);
    if (this.style.getPropertyValue("--ratio") !== value) this.style.setProperty("--ratio", value);
  }

  /**
   * The frame's shape (width over height): the camera's as the board knows
   * it, else the first picture's or video's, else 16:9; once a recording has
   * shown, kept.
   */
  get shape(): number {
    return this._kept ?? this.ratio ?? this._natural ?? 16 / 9;
  }

  /** The first picture or video of known size gives the frame its shape, if the board did not. */
  private _learnShape(width: number, height: number): void {
    if (this._natural === undefined && width > 0 && height > 0) this._natural = width / height;
  }

  /** Whether the picture is zoomed in. */
  get zoomed(): boolean {
    return this._zoom.zoomed;
  }

  /** The active feeder's counters, if the recording plays through MSE. */
  get mseStats():
    | (FeederStats & {
        ahead: number;
        behind: number;
        streaming: boolean | undefined;
      })
    | undefined {
    const feeder = this._feeders[this._active];
    return feeder ? { ...feeder.stats, ...feeder.around, streaming: feeder.streaming } : undefined;
  }

  /**
   * The last time the browser refused a play() or cut it short (its error's
   * name and message, and when: performance.now()). Kept so that the check
   * can say whether a refusal explains a video that does not show after a
   * drag (in Safari, one can show none for 20 s).
   */
  get lastRefusal(): PlayRefusal | undefined {
    return this._refusal;
  }

  /**
   * Ask the video on screen to play, as pressing play does (the playback
   * check, after a start that showed nothing): undefined once it plays; else
   * the browser's refusal, or "no answer" if it is still waiting after
   * `timeoutMs` (for video it does not have).
   */
  async tryPlay(timeoutMs: number): Promise<string | undefined> {
    const video = this._video(this._active);
    if (!video) return "no video";
    let timer: ReturnType<typeof setTimeout> | undefined;
    const late = new Promise<string>((resolve) => {
      timer = setTimeout(() => {
        resolve("no answer");
      }, timeoutMs);
    });
    try {
      const played = (video.play() as Promise<void> | undefined) ?? Promise.resolve();
      return await Promise.race([played.then(() => undefined), late]);
    } catch (err) {
      return this._noteRefusal(err).text;
    } finally {
      clearTimeout(timer);
    }
  }

  /** Whether the recording on screen plays through MSE (and that still works). */
  get mse(): boolean {
    const feeder = this._feeders[this._active];
    return feeder !== undefined && !feeder.closed;
  }

  /** The recording on screen. */
  get current(): PlayItem | undefined {
    return this._items[this._active];
  }

  /** The recording waiting in the hidden buffer. */
  get preloaded(): PlayItem | undefined {
    return this._items[this._other];
  }

  /** Absolute time (UTC ms) of the frame on screen. */
  get time(): number | undefined {
    const item = this.current;
    const video = this._video(this._active);
    return item && video ? item.start + video.currentTime * 1000 : undefined;
  }

  get paused(): boolean {
    return this._paused;
  }

  private get _other(): 0 | 1 {
    return this._active === 0 ? 1 : 0;
  }

  private _video(index: 0 | 1): HTMLVideoElement | null {
    return this.renderRoot.querySelector<HTMLVideoElement>(`video[data-slot="${index}"]`);
  }

  /** Play a recording from an offset (ms into the file). */
  async play(item: PlayItem, offsetMs = 0, requestedAt = performance.now()): Promise<void> {
    await this.updateComplete;
    this._started = true;
    this._requestedAt = requestedAt;
    this._firstOnSeeked = false;
    this._endedAt = undefined;
    // Already preloaded? Swap to it (its source, fetched moments ago, serves).
    const swap = this.preloaded?.recording === item.recording;
    if (swap) {
      const from = this._video(this._active);
      from?.pause();
      this._active = this._other;
      this._carryPip(from, this._video(this._active));
    }
    const slot = this._active;
    const video = this._video(slot);
    if (!video) return;
    this._pendingOffset[slot] = offsetMs;
    if (swap) {
      this._seekTo(video, offsetMs);
    } else {
      // A new source, even of the same recording (e.g. after its URL expired).
      this._shown = false;
      this._setItem(slot, item);
      this._load(slot, video, item, offsetMs);
    }
    this._start(video);
    this.requestUpdate();
  }

  /** Start loading the next recording into the hidden buffer. */
  async preload(item: PlayItem | undefined): Promise<void> {
    await this.updateComplete;
    const slot = this._other;
    const video = this._video(slot);
    if (!video || this._items[slot]?.recording === item?.recording) {
      // Already there: the new source is not needed.
      if (item && item !== this._items[slot]) item.release?.();
      return;
    }
    this._setItem(slot, item);
    this._pendingOffset[slot] = 0;
    video.pause();
    if (item) {
      video.preload = "auto";
      this._load(slot, video, item, 0);
    } else {
      this._unload(slot, video);
    }
  }

  /** Seek within the current recording. */
  seek(offsetMs: number): void {
    const video = this._video(this._active);
    if (video) this._seekTo(video, offsetMs);
  }

  /**
   * Seek within the current recording as a new start: its first frame is
   * reported (`rv-first-frame`) once the video has it.
   */
  seekWithin(offsetMs: number, requestedAt = performance.now()): void {
    const video = this._video(this._active);
    if (!video) return;
    this._requestedAt = requestedAt;
    this._firstOnSeeked = true;
    this._seekTo(video, offsetMs);
    this._start(video);
  }

  /** Whether the recording on screen has an absolute time buffered (a scrub shows it from there). */
  buffers(time: number): boolean {
    return this._bufferedAt(time) !== undefined;
  }

  /**
   * Show the frame at an absolute time while scrubbing, if the recording on
   * screen has it buffered. Returns whether it could.
   */
  preview(time: number): boolean {
    const seconds = this._bufferedAt(time);
    const video = this._video(this._active);
    if (seconds === undefined || !video) return false;
    if (typeof video.fastSeek === "function") video.fastSeek(seconds);
    else video.currentTime = seconds;
    return true;
  }

  /** The media time (s) of an absolute time, if the video on screen has it buffered. */
  private _bufferedAt(time: number): number | undefined {
    const item = this.current;
    const video = this._video(this._active);
    if (!item || !video || time < item.start || time > item.end) return undefined;
    const seconds = (time - item.start) / 1000;
    const ranges = video.buffered;
    for (let i = 0; i < ranges.length; i += 1) {
      if (seconds >= ranges.start(i) && seconds <= ranges.end(i)) return seconds;
    }
    return undefined;
  }

  pause(): void {
    this._video(this._active)?.pause();
  }

  /**
   * Pause the video on screen if it plays or is starting (a drag); returns
   * whether it did, so that a cancelled drag resumes it.
   */
  hold(): boolean {
    const video = this._video(this._active);
    if (!video || !this.current || video.paused) return false;
    video.pause();
    return true;
  }

  resume(): void {
    const video = this._video(this._active);
    if (video) this._start(video);
  }

  stop(): void {
    this._zoom.reset();
    for (const slot of [0, 1] as const) {
      const video = this._video(slot);
      video?.pause();
      if (video) this._unload(slot, video);
      this._setItem(slot, undefined);
    }
    this._paused = true;
    this._waiting = false;
    this._shown = false;
  }

  /** Put a recording in a slot; the one it replaces is released. */
  private _setItem(slot: 0 | 1, item: PlayItem | undefined): void {
    const old = this._items[slot];
    this._items[slot] = item;
    if (old && old !== item && !this._items.includes(old)) old.release?.();
  }

  private _load(slot: 0 | 1, video: HTMLVideoElement, item: PlayItem, offsetMs: number): void {
    this._feeders[slot]?.destroy();
    this._feeders[slot] = undefined;
    this._keys[slot] = item.key;
    if (item.mse) {
      const feeder = new MseFeeder(video, item.mse, (err) => {
        this._feederFailed(slot, item, err);
      });
      this._feeders[slot] = feeder;
      feeder.start(offsetMs).catch((err: unknown) => {
        if (!feeder.closed) this._feederFailed(slot, item, err instanceof Error ? err : new Error(String(err)));
      });
    } else if (item.url) {
      // AirPlay is off only while MSE feeds the video (ManagedMediaSource needs that).
      video.disableRemotePlayback = false;
      video.setAttribute("src", item.url);
      video.load();
    }
    this._applyRate(video);
  }

  private _unload(slot: 0 | 1, video: HTMLVideoElement): void {
    this._feeders[slot]?.destroy();
    this._feeders[slot] = undefined;
    this._keys[slot] = undefined;
    if (video.getAttribute("src")) {
      video.removeAttribute("src");
      video.load();
    }
  }

  private _applyRate(video: HTMLVideoElement | null): void {
    if (!video) return;
    video.defaultPlaybackRate = this.rate;
    video.playbackRate = this.rate;
  }

  private _feederFailed(slot: 0 | 1, item: PlayItem, err: Error): void {
    if (this._items[slot] !== item) return;
    if (slot !== this._active) {
      // The preloaded recording failed: forget it; it is fetched again when needed.
      this._setItem(slot, undefined);
      const video = this._video(slot);
      if (video) this._unload(slot, video);
      return;
    }
    const video = this._video(slot);
    if (video) this._fail(err.message, video, err instanceof MseUnsupported);
  }

  private _seekTo(video: HTMLVideoElement, offsetMs: number): void {
    const seconds = Math.max(0, offsetMs / 1000);
    if (video.readyState >= 1) video.currentTime = seconds;
    else this._pendingOffset[Number(video.dataset.slot) as 0 | 1] = offsetMs;
  }

  private _start(video: HTMLVideoElement): void {
    const played = video.play() as Promise<void> | undefined;
    played?.catch((err: unknown) => {
      // Kept for the check and the debug panel, not shown as an error.
      this._noteRefusal(err);
      // Autoplay refusals are not errors: the user can press play.
      if (err instanceof DOMException && err.name === "NotAllowedError") {
        if (!video.muted) {
          // Sound needs a recent press: started muted instead (Sound brings it back).
          this.muted = true;
          video.muted = true;
          this._start(video);
          return;
        }
        this._paused = true;
        return;
      }
      if (err instanceof DOMException && err.name === "AbortError") return;
      this._fail(String(err), video, false);
    });
  }

  private _noteRefusal(err: unknown): PlayRefusal {
    const refusal: PlayRefusal =
      err instanceof DOMException
        ? { name: err.name, text: `${err.name}${err.message ? `: ${err.message}` : ""}`, at: performance.now() }
        : { name: "Error", text: String(err), at: performance.now() };
    this._refusal = refusal;
    return refusal;
  }

  private _fail(message: string, video: HTMLVideoElement, fallback: boolean): void {
    const detail: PlayerErrorDetail = {
      message,
      segmentId: this.current?.segmentId,
      played: video.currentTime > 0,
      fallback,
    };
    this.dispatchEvent(new CustomEvent("rv-player-error", { detail, bubbles: true, composed: true }));
  }

  private _emit(name: string, detail: object): void {
    this.dispatchEvent(new CustomEvent(name, { detail, bubbles: true, composed: true }));
  }

  private _onMetadata(slot: 0 | 1, event: Event): void {
    const video = event.target as HTMLVideoElement;
    if (slot === this._active) this._learnShape(video.videoWidth, video.videoHeight);
    const offset = this._pendingOffset[slot];
    if (offset > 0) video.currentTime = offset / 1000;
    this._pendingOffset[slot] = 0;
  }

  private _onPlaying(slot: 0 | 1): void {
    if (slot !== this._active) return;
    this._paused = false;
    this._waiting = false;
    this._shown = true;
    const item = this.current;
    if (!item) return;
    const now = performance.now();
    if (this._endedAt !== undefined) {
      const detail: AdvanceDetail = { segmentId: item.segmentId, gapMs: now - this._endedAt };
      this._emit("rv-advanced", detail);
      this._endedAt = undefined;
    } else if (this._requestedAt !== undefined) {
      const detail: FirstFrameDetail = { segmentId: item.segmentId, ms: now - this._requestedAt };
      this._emit("rv-first-frame", detail);
    }
    this._requestedAt = undefined;
  }

  private _onSeeked(slot: 0 | 1): void {
    if (slot !== this._active) return;
    this._waiting = false;
    // A frame at the position asked for (a start that the browser would not play shows it, paused).
    this._shown = true;
    const item = this.current;
    if (!this._firstOnSeeked || this._requestedAt === undefined || !item) return;
    const detail: FirstFrameDetail = { segmentId: item.segmentId, ms: performance.now() - this._requestedAt };
    this._emit("rv-first-frame", detail);
    this._requestedAt = undefined;
    this._firstOnSeeked = false;
  }

  private _onEnded(slot: 0 | 1): void {
    if (slot !== this._active) return;
    const finished = this.current;
    this._endedAt = performance.now();
    const next = this.preloaded;
    if (next) {
      this._setItem(slot, undefined);
      const done = this._video(slot);
      this._active = this._other;
      const video = this._video(this._active);
      this._carryPip(done, video);
      // Free the finished recording's buffer (MSE) for the next preload.
      if (done) this._unload(slot, done);
      if (video) this._start(video);
    } else {
      this._endedAt = undefined;
      this._paused = true;
      this._emit("rv-ended", { segmentId: finished?.segmentId });
    }
  }

  private _onTime(slot: 0 | 1): void {
    if (slot !== this._active) return;
    const time = this.time;
    if (time !== undefined) this._emit("rv-time", { time });
  }

  private _onError(slot: 0 | 1, event: Event): void {
    const video = event.target as HTMLVideoElement;
    if (!video.getAttribute("src")) return;
    if (slot !== this._active) {
      // The preloaded file failed: forget it; it is fetched again when needed.
      this._setItem(slot, undefined);
      return;
    }
    // Through MSE, a media error is the fragments' (the file may still play).
    const mse = this._feeders[slot] !== undefined;
    this._fail(video.error?.message || `media error ${video.error?.code ?? "?"}`, video, mse);
  }

  private _renderVideo(slot: 0 | 1): TemplateResult {
    return html`<video
      data-slot=${slot}
      class=${slot === this._active ? `active ${this._shown ? "shown" : ""}` : "hidden"}
      aria-label=${`${this.cameraName || "Camera"} recording`}
      playsinline
      .muted=${this.muted}
      preload="auto"
      @loadedmetadata=${(e: Event) => {
        this._onMetadata(slot, e);
      }}
      @playing=${() => {
        this._onPlaying(slot);
      }}
      @seeked=${() => {
        this._onSeeked(slot);
      }}
      @waiting=${() => {
        if (slot === this._active) this._waiting = true;
      }}
      @pause=${() => {
        if (slot === this._active) this._paused = true;
      }}
      @ended=${() => {
        this._onEnded(slot);
      }}
      @timeupdate=${() => {
        this._onTime(slot);
      }}
      @rv-nudge=${(e: CustomEvent<NudgeDetail>) => {
        // The feeder nudged a video that stood still: said on, for the check.
        if (slot === this._active) this._emit("rv-nudged", { ...e.detail, segmentId: this.current?.segmentId });
      }}
      @error=${(e: Event) => {
        this._onError(slot, e);
      }}
      @enterpictureinpicture=${this._onPipChange}
      @leavepictureinpicture=${this._onPipChange}
      @webkitpresentationmodechanged=${this._onPipChange}
    ></video>`;
  }

  /** "Starting", "Paused", else nothing (playing says itself). */
  private get _stateLabel(): string | undefined {
    if (this.starting || (this._started && !this._shown && this._requestedAt !== undefined)) return "Starting";
    if (this._started && this._paused && this.current) return "Paused";
    return undefined;
  }

  protected override render(): TemplateResult {
    const note = this._waiting || (this._requestedAt !== undefined && this.note) ? this.note : undefined;
    const zoomed = this._zoom.zoomed;
    const poster = this.poster;
    // The chosen event's picture until the video has a frame (never an empty slab).
    const posterShown = poster?.url !== undefined && !this._shown;
    const idle = !this._started && !this.starting;
    const state = this._stateLabel;
    const name = this.cameraName || "Camera";
    // No picture (a day being read, nothing recorded, a day or start that
    // failed, nothing chosen): no shade and no buttons, the number only.
    const bare = !this._shown && !posterShown && !this._full;
    // A panorama (twice as wide as tall, or wider): its idle caption at the foot, clear of Play.
    const wide = this.shape >= PANORAMA;
    return html`<div
      class="frame ${zoomed ? "zoomed" : ""} ${this._chrome ? "" : "quiet"} ${bare ? "bare" : ""} ${this._full
        ? "full"
        : ""} ${wide ? "wide" : ""}"
      tabindex="0"
      role="group"
      aria-label=${`${name}: the recording`}
      @pointermove=${() => {
        this._wake();
      }}
      @pointerdown=${(e: PointerEvent) => {
        this._pointerType = e.pointerType;
        this._wake();
      }}
      @focusin=${() => {
        this._wake();
      }}
      @click=${(e: MouseEvent) => {
        this._onClick(e);
      }}
      @dblclick=${(e: MouseEvent) => {
        this._onDoubleClick(e);
      }}
    >
      <div class="zoom">
        ${posterShown
          ? html`<img
              class="poster"
              src=${poster.url ?? ""}
              alt=""
              @load=${(e: Event) => {
                const img = e.target as HTMLImageElement;
                this._learnShape(img.naturalWidth, img.naturalHeight);
              }}
            />`
          : nothing}
        ${this._renderVideo(0)}${this._renderVideo(1)}
      </div>
      <slot name="over"></slot>
      <div class="message ${this.message ? "on" : ""}" role="status">${this.message
        ? html`<span class="what">${this.message.text}</span>${this.message.advice
            ? html`<span class="small">${this.message.advice}</span>`
            : nothing}`
        : nothing}${this.message && this.action
        ? html`<button @click=${this.action.go}>${this.action.label}</button>`
        : nothing}</div>
      ${idle && !this.message
        ? poster
          ? html`<div class="idle">
              <button
                class="big-play"
                aria-label=${`Play ${poster.caption}`}
                title="Play (Space)"
                aria-keyshortcuts="Space k"
                @click=${() => {
                  this._emit("rv-play-request", {});
                }}
              >
                ${icon("play")}
              </button>
              <p class="caption">${poster.caption}</p>
            </div>`
          : html`<p class="empty">Pick an event or a time on the timeline to play it.</p>`
        : nothing}
      <div class="chrome">
        ${this._full && this.number !== undefined ? html`<span class="num board-num" aria-hidden="true">${this.number}</span>` : nothing}
        <span class="state ${state ? "" : "none"}" role="status">${state ?? ""}</span>
        <div class="label"></div>
        ${this._full
          ? html`<div class="rail">
              <slot name="rail"></slot>
              <span class="name">${name}</span>
            </div>`
          : nothing}
        <div class="buttons">
          <button
            class="corner-button"
            aria-label=${this.muted ? "Sound on" : "Sound off"}
            aria-pressed=${this.muted ? "false" : "true"}
            title=${this.muted ? "Unmute (M)" : "Mute (M)"}
            aria-keyshortcuts="m"
            @click=${() => {
              this.toggleSound();
            }}
          >
            ${icon(this.muted ? "soundOff" : "sound")}
          </button>
          <button
            class="corner-button"
            aria-label=${this._full ? "Exit full screen" : "Full screen"}
            title=${this._full ? "Exit full screen (F)" : "Full screen (F)"}
            aria-keyshortcuts="f"
            @click=${() => {
              this.toggleFull();
            }}
          >
            ${icon(this._full ? "exitFull" : "enterFull")}
          </button>
        </div>
      </div>
      ${zoomed
        ? html`<div class="zoom-pill" role="status">
            ${zoomLabel(this._zoom.zoom)}
            <button
              aria-label="Reset zoom"
              title="Reset zoom"
              @click=${() => {
                this._zoom.reset();
              }}
            >
              Reset
            </button>
          </div>`
        : nothing}
      ${note ? html`<div class="note" role="status">${noteLines(note)}</div>` : nothing}
    </div>`;
  }

  static override styles = [
    iconStyles,
    boardNumberStyles,
    boardChromeStyles,
    zoomStyles,
    css`
      :host {
        display: block;
        container-type: inline-size;
      }
      /* Full screen: the browser's (its own styles fill the screen), or the window from the top layer. */
      :host(:popover-open) {
        position: fixed !important;
        inset: 0 !important;
        width: 100% !important;
        max-width: none !important;
        height: 100% !important;
        margin: 0 !important;
        padding: 0 !important;
        border: 0 !important;
        background: var(--rv-board);
      }
      :host(:fullscreen) .frame,
      :host(:popover-open) .frame {
        height: 100%;
        aspect-ratio: auto;
      }
      /* The camera's shape (--ratio, set on the host), 16:9 until known. */
      .frame {
        position: relative;
        width: 100%;
        aspect-ratio: var(--ratio, 16 / 9);
        /* Its height asked by the idle Play (a short panorama's). */
        container: frame / size;
        background: var(--rv-board);
        color: var(--rv-on-board);
        overflow: hidden;
        /* A pinch is ours (zoom); a one-finger scroll stays the page's. */
        touch-action: pan-x pan-y;
        cursor: pointer;
      }
      /* The shared focus ring, on ink: every control here sits on the board. */
      button:focus-visible {
        outline: 2px solid var(--rv-on-board);
        outline-offset: 2px;
      }
      /* The picture's focus ring: drawn over the video (an outline inside
         the frame is painted under its children), inset by 4 px. */
      .frame {
        outline: none;
      }
      .frame::after {
        content: "";
        position: absolute;
        inset: 4px;
        z-index: 5;
        border: 2px solid var(--rv-on-board);
        pointer-events: none;
        visibility: hidden;
      }
      .frame:focus-visible::after {
        visibility: visible;
      }
      /* Zoomed: a finger or the pointer moves the picture. */
      .frame.zoomed {
        touch-action: none;
        cursor: grab;
      }
      .frame.quiet {
        cursor: none;
      }
      .zoom {
        position: absolute;
        inset: 0;
      }
      video,
      .poster {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        object-fit: contain;
      }
      video {
        background: var(--rv-board);
      }
      /* The video on screen fades in over the event's picture at its first frame. */
      video.active {
        opacity: 0;
        transition: opacity 0.3s;
      }
      video.active.shown {
        opacity: 1;
      }
      /* The hidden buffer stays laid out (some browsers do not load hidden video). */
      video.hidden {
        opacity: 0;
        pointer-events: none;
      }
      /* The chrome: number, state, name and buttons, as a live tile has them. */
      .chrome {
        transition: opacity 0.3s;
      }
      .quiet .chrome {
        opacity: 0;
      }
      .num {
        position: absolute;
        top: 8px;
        left: 8px;
        z-index: 2;
        pointer-events: none;
      }
      .state {
        position: absolute;
        top: 8px;
        right: 8px;
        z-index: 2;
        pointer-events: none;
      }
      .state.none {
        display: none;
      }
      /* Inside the ink, however narrow the picture. */
      .state,
      .caption {
        max-width: calc(100% - 60px);
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        box-sizing: border-box;
      }
      /* The shade at the foot, under the buttons (the name is said in full screen only). */
      .label {
        position: absolute;
        left: 0;
        right: 0;
        bottom: 0;
        z-index: 1;
        box-sizing: border-box;
        height: 56px;
        padding: 0;
      }
      /* No picture: the number alone, in a frame whose edge is a hairline on the ink. */
      .bare .label,
      .bare .buttons {
        display: none;
      }
      .frame.bare {
        box-shadow: inset 0 0 0 1px var(--rv-board-rule);
      }
      /* Full screen: an ink rail at the foot (the page's previous event,
         Play, next event and the time; the camera's name; the buttons at its
         right end), fading with the rest. */
      .full .label {
        display: none;
      }
      .rail {
        position: absolute;
        left: 0;
        right: 0;
        bottom: 0;
        z-index: 2;
        box-sizing: border-box;
        display: flex;
        align-items: center;
        gap: 14px;
        height: 56px;
        padding: 0 104px 0 14px;
        background: var(--rv-board);
        color: var(--rv-on-board);
      }
      .rail .name {
        min-width: 0;
        margin-left: auto;
        color: var(--rv-on-board-muted);
      }
      .full .buttons {
        right: 14px;
        bottom: 11px;
      }
      .buttons {
        position: absolute;
        right: 6px;
        bottom: 6px;
        z-index: 2;
        display: flex;
        gap: 8px;
      }
      /* Idle: the chosen event's picture, what it is, and Play. */
      .idle {
        position: absolute;
        inset: 0;
        z-index: 1;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 14px;
        pointer-events: none;
      }
      .big-play {
        width: 56px;
        height: 44px;
        min-height: 0;
        padding: 0;
        display: grid;
        place-items: center;
        border: none;
        border-radius: 2px;
        background: var(--rv-on-board);
        color: var(--rv-board);
        pointer-events: auto;
      }
      @media (hover: hover) {
        .big-play:hover:not(:disabled) {
          background: var(--rv-on-board);
          opacity: 0.88;
        }
      }
      .big-play:focus-visible {
        outline: 2px solid var(--rv-on-board);
        outline-offset: 3px;
      }
      .big-play svg {
        width: 26px;
        height: 26px;
      }
      .caption {
        margin: 0;
        padding: 3px 8px;
        background: var(--rv-board-veil);
        font-family: var(--rv-font-cond);
        font-size: 17px;
        font-weight: 600;
        font-variant-numeric: tabular-nums;
      }
      /* A panorama idle: the caption at the foot-left, clear of the corner
         buttons, over the shade; Play alone in the middle. */
      .wide .idle {
        z-index: 2;
      }
      .wide .idle .caption {
        position: absolute;
        left: 14px;
        bottom: 14px;
        max-width: calc(100% - 120px);
      }
      /* A short frame (a panorama on a phone): a smaller Play, its 44 px
         width kept for a finger. */
      @container frame (max-height: 159px) {
        .big-play {
          width: 44px;
          height: 36px;
        }
        .big-play svg {
          width: 20px;
          height: 20px;
        }
        /* The caption on the corner buttons' line, clear of Play. */
        .wide .idle .caption {
          left: 8px;
          bottom: 6px;
        }
      }
      /* What the player waits for (the recorder's download): two lines, as a tile says it. */
      .note {
        position: absolute;
        left: 50%;
        top: 50%;
        z-index: 2;
        transform: translate(-50%, -50%);
        max-width: calc(100% - 40px);
        display: flex;
        flex-direction: column;
        gap: 4px;
        padding: 8px 14px;
        /* Solid ink: its small line reads at 4.5:1 over any picture. */
        background: var(--rv-board);
        text-align: center;
        pointer-events: none;
      }
      /* What the board says in place of the picture: the same two lines, kept. */
      .message {
        display: none;
      }
      /* Centred by its margins, not a transform: on whole pixels, no seam at an odd width. */
      .message.on {
        position: absolute;
        inset: 0;
        margin: auto;
        z-index: 2;
        width: max-content;
        height: max-content;
        max-width: calc(100% - 40px);
        display: flex;
        flex-direction: column;
        gap: 4px;
        padding: 8px 14px;
        background: var(--rv-board);
        text-align: center;
        pointer-events: none;
      }
      .note .what,
      .message .what {
        font-family: var(--rv-font-cond);
        font-size: 17px;
        font-weight: 600;
      }
      /* A short message centred on the board: lines of even length. */
      .message,
      .note {
        text-wrap: balance;
      }
      .message button {
        align-self: center;
        min-height: 44px;
        margin-top: 8px;
        padding: 0 20px;
        border: 1px solid var(--rv-on-board);
        border-radius: 2px;
        background: transparent;
        color: var(--rv-on-board);
        font: 500 15px var(--rv-font);
        pointer-events: auto;
        cursor: var(--rv-pointer, pointer);
      }
      .message button:hover:not(:disabled) {
        background: rgba(244, 244, 241, 0.12);
      }
      .message button:focus-visible {
        outline-color: var(--rv-on-board);
      }
      .message .small,
      .note .small {
        color: var(--rv-on-board-muted);
        font-size: 13px;
        font-variant-numeric: tabular-nums;
      }
      .empty {
        position: absolute;
        inset: 0;
        margin: 0;
        display: grid;
        place-items: center;
        padding: 20px;
        color: var(--rv-on-board-muted);
        font-size: 15px;
        text-align: center;
        pointer-events: none;
      }
      /* What a scrub shows over the video (rv-scrub-picture): over the
         zoomed layer, not in it, its picture zoomed by ZOOM_VAR and its time not. */
      ::slotted([slot="over"]) {
        position: absolute;
        inset: 0;
      }
      @container (max-width: 600px) {
        .corner-button {
          width: 44px;
          height: 44px;
          padding: 11px;
        }
        .rail {
          padding-right: 124px;
        }
        .full .buttons {
          bottom: 6px;
        }
        .zoom-pill button {
          min-height: 44px;
        }
      }
      @media (prefers-reduced-motion: reduce) {
        video.active,
        .chrome {
          transition: none;
        }
      }
    `,
  ];
}

/** A note over the picture in two lines: what happens, then its detail ("…: 12 of 40 s"). */
export function noteLines(note: string): TemplateResult {
  const at = note.indexOf(": ");
  if (at < 0) return html`<span class="what">${note}</span>`;
  return html`<span class="what">${note.slice(0, at)}</span><span class="small">${note.slice(at + 2)}</span>`;
}

if (!customElements.get("rv-player")) {
  customElements.define("rv-player", RvPlayer);
}

declare global {
  interface HTMLElementTagNameMap {
    "rv-player": RvPlayer;
  }
}

/** The focused element, down through the shadow roots. */
function deepActiveElement(): HTMLElement | null {
  let el = document.activeElement;
  while (el?.shadowRoot?.activeElement) el = el.shadowRoot.activeElement;
  return el instanceof HTMLElement ? el : null;
}
