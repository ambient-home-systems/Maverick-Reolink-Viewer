import { LitElement, css, html, nothing, unsafeCSS, type PropertyValues, type TemplateResult } from "lit";

import {
  fetchCacheStatus,
  fetchMediaInfo,
  fetchPlaybackMse,
  fetchPlaybackUrl,
  fetchThumbnailUrls,
  fetchTimelineDay,
  fetchTimelineDays,
  markEventSeen,
  openScrubSession,
  prefetchSegment,
  releasePlayback,
  saveEventClip,
  toError,
  urlToken,
  type SegmentRef,
} from "../api";
import { copyText } from "../clipboard";
import type { CheckOptions, CheckTarget, PlaybackCheck, SecondViewer } from "../playback/check";
import {
  SETUPS,
  checkSetup,
  fetchCheckReports,
  hdByDefault,
  noteInterruptedCheck,
  type SavedReport,
} from "../playback/check-util";
import { canPlayMain, playsProgressive, type StreamDecision } from "../playback/codec";
import "../playback/calendar";
import "../playback/event-list";
import { loadFilters, saveFilters } from "../playback/event-filters";
import { mseApiName } from "../playback/mse-feeder";
import "../playback/player";
import {
  RATES,
  type AdvanceDetail,
  type FirstFrameDetail,
  type PlayItem,
  type PlayerErrorDetail,
  type PlayerPoster,
  type RvPlayer,
} from "../playback/player";
import { ScrubClient, isPicture, type ScrubAnswer, type ScrubPicture, type SocketLike } from "../playback/scrub-client";
import { ScrubController } from "../playback/scrub-controller";
import { isLate, type PaintPath, type RvScrubPicture } from "../playback/scrub-picture";
import { ThumbLoader } from "../playback/thumb-loader";
import { dateIn, firstDayOfWeek, formatClock, formatStamp } from "../playback/time";
import "../playback/timeline";
import type { HoverDetail, RvTimeline, TimeDetail } from "../playback/timeline";
import { rememberedTimelineStyle, type TimelineStyle } from "../playback/timeline-style";
import {
  CONTINUOUS_RECORDING_MS,
  DAY,
  MINUTE,
  centreOn,
  clampView,
  eventToSave,
  follow,
  motionOnly,
  recordsContinuously,
  visibleEvents,
  nextEvent,
  playTarget,
  presentTypes,
  previousEvent,
  segmentAt,
  shownTypes,
  spanLabel,
  spanWords,
  stepZoom,
  thumbBucket,
  typeLabel,
  type View,
} from "../playback/timeline-math";
import { icon } from "../icons";
import {
  dayNotRead,
  explainPlayback,
  explainRecordings,
  nothingRecorded,
  readingDay,
  startFailed,
} from "../playback/explain";
import type { Explained } from "../live/explain";
import { pipSupported } from "../pip";
import { parseInShort } from "../plain";
import { focusKeeps } from "../keys";
import { problem } from "../problem";
import { sharedStyles } from "../styles";
import type {
  CacheStatus,
  HomeAssistant,
  PlaybackUrl,
  SavedClip,
  Segment,
  Stream,
  TimelineDay,
  TimelineEvent,
  Timing,
} from "../types";
import { LIVE_REPORT_PREFIX, wsUrl } from "../live/check-util";
import { CalendarPanel, dayControl, dayControlStyles, dayTitle } from "./day-control";
import { FADE_PX, fadeCut, followWindow, placeholderRows, playbackFrameStyles, scrolledUnder, scrollIntoRow, showPicture } from "../playback/frame";
import { TWO_COLUMNS } from "../playback/layout";
import "./findings";
import { DAY_EVENT, toast } from "./navigation";
import { eventLabel, formatLength, pictogram } from "./timetable";

/** The short window's transport at its narrowest: Previous 40, Play 56, Next
 * 40, the speed, the quality and More 40 each, 8 px between. */
const SHORT_TRANSPORT_PX = 40 + 56 + 40 + 3 * 40 + 5 * 8;

/** The arrow keys move the play point this far. */
export const SHORTCUT_STEP_MS = 10_000;
/** Re-read today's timeline this often while the tab is open. */
export const TODAY_REFRESH_MS = 60_000;
/**
 * While a recording is still downloading it is streamed without a length, and
 * the browser cannot seek in it (playback silently starts at 0:00). A start
 * further into the file than this asks for the whole file first instead.
 */
export const PROGRESSIVE_SEEK_LIMIT_MS = 3_000;
/** After the NVR's event search failed, ask again this soon (not a minute later). */
export const EVENTS_RETRY_MS = 10_000;
/** Quick retries in a row before the normal refresh takes over. */
export const EVENTS_RETRIES = 3;
/** Show a copy of today up to this old (s) at once, then refresh it quietly. */
export const STALE_TODAY_S = 86_400;
/** Thumbnails of the event list: one per 10 s. */
const EVENT_THUMB_BUCKET = 10;
/** Thumbnail loads wait at most this long for a recording to start. */
export const THUMB_PAUSE_MAX_MS = 8_000;
/**
 * The next recording's URL is asked for this close to the current one's end
 * (in media time): a URL asked for at the start of an hour-long recording
 * expired before it was needed. Its cache fill is started at once instead.
 */
export const PRELOAD_LEAD_MS = 3 * MINUTE;
/** A recording that fails mid-way is reloaded where it was, once a minute at most. */
export const RECOVER_EVERY_MS = 60_000;
/** Minutes of the playback check's optional session (memory and disk). */
export const CHECK_SESSION_MIN = 60;
/** While a start waits for the recorder, its download is shown this often. */
export const PROGRESS_EVERY_MS = 1_000;
/**
 * A seek within the recording on screen (MSE) needs no new URL, if the copy
 * playing reaches the time by this much (a recording still being written).
 */
const SEEK_WITHIN_MARGIN_MS = 60_000;
const CHECK_SETUP_KEY = "reolink-viewer-check-setup";
const PLAYER_MODE_KEY = "reolink-viewer-player";

/** "auto": MSE where the browser has it (else the file player); "file": always the file player. */
export type PlayerMode = "auto" | "file";
/**
 * The timeline's style: "centred", the playhead
 * fixed in the middle and the strip dragged under it (as Nest and UniFi
 * Protect), or "moving", the playhead dragged along a still strip.
 */
/** The playback check itself: for administrators, loaded the first time one opens it. */
type CheckModule = typeof import("../playback/check");
let checkModule: Promise<CheckModule> | undefined;
function loadCheckModule(): Promise<CheckModule> {
  checkModule ??= import("../playback/check").catch((err: unknown) => {
    checkModule = undefined; // a later try loads it again
    throw err;
  });
  return checkModule;
}

/** A check cut short is looked for once per page load. */
let interruptedLookedFor = false;

export interface Metrics {
  timelineMs?: number;
  timelineServer?: Timing;
  urlMs?: number;
  firstFrameMs?: number | undefined;
  gapMs?: number | undefined;
  stream?: Stream;
  cache?: CacheStatus | undefined;
  codec?: string | null;
  hd?: string;
  delivery?: string;
  note?: string;
  /** Mid-play read failures recovered by reloading (URL expired, network). */
  recoveries?: number;
  lastRecovery?: string;
  /** Switches from the MSE player to the file player, and why. */
  fallbacks?: number;
  lastFallback?: string;
  /** HD failures (back to the sub stream), and why. */
  hdFailures?: number;
  lastHdFailure?: string;
  /** Pictures from the server while dragging: asked, shown, missed, and the last. */
  scrub?: { asked: number; shown: number; missed: number; last?: string };
}

/** A second viewer's start (the playback check's slow drag) is given up after this long (ms). */
const VIEWER_START_LIMIT_MS = 30_000;

/** After a drag's release, its picture stays until the video has a frame, at most this long. */
export const SCRUB_HOLD_MS = 10_000;

/**
 * The Playback tab of a camera with recordings (its playback source: the NVR
 * for merged cameras): calendar, day timeline, event list and a player.
 */
export class RvPlayback extends LitElement {
  static override properties = {
    hass: { attribute: false },
    deviceId: { attribute: false },
    cameraName: { attribute: false },
    at: { attribute: false },
    date: { attribute: false },
    offline: { attribute: false },
    storage: { attribute: false },
    recorder: { attribute: false },
    ratio: { attribute: false },
    _date: { state: true },
    _day: { state: true },
    _error: { state: true },
    _refreshError: { state: true },
    _dayFor: { state: true },
    _playFailure: { state: true },
    _loading: { state: true },
    _view: { state: true },
    _cursor: { state: true },
    _only: { state: true },
    _hideMotion: { state: true },
    _month: { state: true },
    _monthDays: { state: true },
    _earlier: { state: true },
    _monthLoading: { state: true },
    _stream: { state: true },
    _hd: { state: true },
    _playing: { state: true },
    _saving: { state: true },
    _hover: { state: true },
    _thumbs: { state: true },
    _metrics: { state: true },
    _checkText: { state: true },
    _checkRunning: { state: true },
    _checkSetup: { state: true },
    _checkSession: { state: true },
    _checkHdPart: { state: true },
    _checkNote: { state: true },
    _checkModule: { state: true },
    _checkLoadError: { state: true },
    _reports: { state: true },
    _rate: { state: true },
    _note: { state: true },
    _mode: { state: true },
    _timelineStyle: { state: true },
    _scrubPicture: { state: true },
    _calendarOpen: { state: true },
    _pending: { state: true },
    _more: { state: true },
    _debugOpen: { state: true },
    number: { attribute: false },
  };

  declare hass: HomeAssistant | undefined;
  declare deviceId: string;
  declare cameraName: string;
  /** A time to play once its day is loaded (an event opened from the timetable). */
  declare at: number | undefined;
  /**
   * The day to open on, without a time to play (the day another camera was
   * showing): today instead if this camera recorded nothing that day.
   */
  declare date: string | undefined;
  /** Its recordings are on its own SD card, and Home Assistant cannot reach it. */
  declare offline: boolean;
  /** The disk or SD card keeping its recordings: not ready is said above the timeline. */
  declare storage: "ready" | "not_ready" | "none" | null;
  /** What keeps the recordings: its own SD card or an NVR. */
  declare recorder: "camera" | "nvr";
  declare _date: string;
  declare _day: TimelineDay | undefined;
  declare _error: string | undefined;
  /** Why the last background refresh of the day on screen failed (it stays shown). */
  declare _refreshError: string | undefined;
  /** The date `_day` was read for (another is shown as being read until it comes). */
  declare _dayFor: string | undefined;
  /** Why the last play attempt failed, until the next one starts. */
  declare _playFailure: string | undefined;
  declare _loading: boolean;
  declare _view: View;
  declare _cursor: number | undefined;
  /** Only events showing one of these types (`shownTypes`; none: all). */
  declare _only: ReadonlySet<string>;
  /** Motion-only events hidden: kept per camera, as `_only` is. */
  declare _hideMotion: boolean;
  /** This camera's filters were kept here, or its first day has decided them. */
  private _filtersKnown = false;
  declare _month: { year: number; month: number };
  declare _monthDays: ReadonlySet<number>;
  /** For a day with nothing recorded: the last day before it that has recordings. */
  declare _earlier: { for: string; date: string } | undefined;
  declare _monthLoading: boolean;
  declare _stream: Stream;
  declare _hd: StreamDecision;
  declare _playing: PlaybackUrl | undefined;
  /** "Save event": the event being saved, or saved, and its clip. */
  declare _saving: { key: string; clip?: SavedClip } | undefined;
  declare _hover: { x: number; time: number; url?: string; gap?: boolean; bare?: boolean } | undefined;
  declare _thumbs: ReadonlyMap<number, string>;
  declare _metrics: Metrics;
  declare _checkText: string;
  declare _checkRunning: boolean;
  declare _checkSetup: string;
  declare _checkSession: boolean;
  /** The check switches to HD and back (the server fetches a main recording). */
  declare _checkHdPart: boolean;
  declare _checkNote: string | undefined;
  /** The playback check's module, once loaded; why it could not be. */
  declare _checkModule: CheckModule | undefined;
  declare _checkLoadError: string | undefined;
  declare _reports: SavedReport[] | undefined;
  /** Playback speed. */
  declare _rate: number;
  /** Over the video while a start waits (the recorder's download). */
  declare _note: string | undefined;
  declare _mode: PlayerMode;
  declare _timelineStyle: TimelineStyle;
  /** The server's picture at the pointer while a drag passes what is not buffered. */
  declare _scrubPicture: ScrubPicture | undefined;
  /** The calendar under the day line is open. */
  declare _calendarOpen: boolean;
  /** A start is on its way: from the press to the first frame ("Starting"). */
  declare _pending: boolean;
  /** The narrow transport's "More" is open. */
  declare _more: boolean;
  /** The administrator's details and playback check are open. */
  declare _debugOpen: boolean;
  /** The camera's number on the board (over the picture). */
  declare number: number | undefined;
  /** The camera's picture shape, as the Live board knows it (the frame takes it). */
  declare ratio: number | undefined;

  private _daySeq = 0;
  /** Days whose HD list was searched ahead (camera|date). */
  private readonly _hdWarmed = new Set<string>();
  /** The `at` already played (it plays once). */
  private _openedAt: number | undefined;
  private _playSeq = 0;
  private _hoverSeq = 0;
  private _monthSeq = 0;
  private _thumbsRequested = new Set<number>();
  /** Loads event thumbnails a few at a time (replaceable in tests). */
  thumbLoader = new ThumbLoader();
  private _thumbPause: ReturnType<typeof setTimeout> | undefined;
  private _eventsRetry: ReturnType<typeof setTimeout> | undefined;
  private _eventsRetries = 0;
  private _refreshTimer: ReturnType<typeof setInterval> | undefined;
  private _lastCursorPaint = 0;
  private readonly _progressive = playsProgressive();
  private _check: PlaybackCheck | undefined;
  /** The play request whose recording is being fetched, if any. */
  private _starting: number | undefined;
  /** A recording whose successor's URL is asked for near its end. */
  private _preloadPending: { segment: Segment; seq: number } | undefined;
  /** A start whose successor is preloaded once it shows its first frame. */
  private _preloadOnFrame: { segment: Segment; seq: number; from: number } | undefined;
  private _recoveredAt = -Infinity;
  /** Streams whose recordings the MSE player could not play here. */
  private readonly _mseFailed = new Set<Stream>();
  private _lastPreview = 0;
  /** Asks the server for pictures while dragging (one per camera and day). */
  private _scrubber: ScrubController | undefined;
  /** Stops the events column following the window. */
  private _unfollow: (() => void) | undefined;
  /** The calendar's panel: closed by a press outside or Escape; the keyboard in and out. */
  private readonly _panel = new CalendarPanel();
  /** The filters' row, and what tells of its width (where it is cut, it fades). */
  private _filtersSeen: HTMLElement | undefined;
  private _filtersSize: ResizeObserver | undefined;
  private _scrubKey = "";
  /** A drag (or the arrow keys) is moving the time. */
  private _scrubbing = false;
  /** The drag paused the video (a cancelled drag resumes it). */
  private _heldForScrub = false;
  private _scrubHold: ReturnType<typeof setTimeout> | undefined;
  /** Opens a scrub session's socket (replaceable in tests). */
  scrubSocket = (url: string): SocketLike => new WebSocket(wsUrl(url, location.href)) as unknown as SocketLike;

  constructor() {
    super();
    this.deviceId = "";
    this.cameraName = "";
    this._date = "";
    this._loading = false;
    this._view = { start: 0, span: DAY };
    this.offline = false;
    this.storage = null;
    this.recorder = "camera";
    this._only = new Set();
    this._hideMotion = false;
    this._calendarOpen = false;
    this._pending = false;
    this._more = false;
    this._debugOpen = false;
    const now = new Date();
    this._month = { year: now.getFullYear(), month: now.getMonth() + 1 };
    this._monthDays = new Set();
    this._monthLoading = false;
    this._stream = "sub";
    this._hd = { main: false, reason: "checking…" };
    this._thumbs = new Map();
    this._metrics = {};
    this._checkText = "";
    this._checkRunning = false;
    this._checkSetup = rememberedSetup();
    this._checkSession = false;
    this._checkHdPart = hdByDefault(this._checkSetup);
    this._rate = 1;
    this._mode = rememberedMode();
    this._timelineStyle = rememberedTimelineStyle();
  }

  private get _zone(): string | undefined {
    return this.hass?.config?.time_zone;
  }

  private get _today(): string {
    return dateIn(Date.now(), this._zone);
  }

  private get _player(): RvPlayer | null {
    return this.renderRoot.querySelector("rv-player");
  }

  /**
   * While the picture fills the screen, the page behind it is inert: Tab stays
   * in the picture (a browser's full screen does not keep it there), and what
   * is hidden is not read out. Set here, not rendered, so it is lifted at once,
   * before the keyboard goes back to where it was.
   */
  private _behindFull(full: boolean): void {
    for (const el of this.renderRoot.querySelectorAll(".page > :not(.picture)")) el.toggleAttribute("inert", full);
  }

  /** The picture fills the screen (the cameras' numbers wait until it does not). */
  get fullScreen(): boolean {
    return this._player?.full === true;
  }

  private get _timeline(): RvTimeline | null {
    return this.renderRoot.querySelector("rv-timeline");
  }

  private get _scrubView(): RvScrubPicture | null {
    return this.renderRoot.querySelector("rv-scrub-picture");
  }

  private get _events() {
    return visibleEvents(this._day?.events ?? [], this._only, this._hideMotion);
  }

  override connectedCallback(): void {
    super.connectedCallback();
    // The page's keys work wherever the focus is while Playback shows (on the
    // page's body too, as after the first load or a camera chosen).
    window.addEventListener("keydown", this._onShortcut);
    this._unfollow = followWindow(this);
    this._refreshTimer = setInterval(() => {
      if (this._date === this._today && document.visibilityState !== "hidden") {
        void this._loadDay(this._date, { keepView: true, quiet: true });
      }
    }, TODAY_REFRESH_MS);
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    clearInterval(this._refreshTimer);
    window.removeEventListener("keydown", this._onShortcut);
    this._unfollow?.();
    this._unfollow = undefined;
    this._panel.stop();
    this._filtersSize?.disconnect();
    this._filtersSize = undefined;
    this._filtersSeen = undefined;
    this._player?.stop();
    this.thumbLoader.clear();
    clearTimeout(this._thumbPause);
    clearTimeout(this._eventsRetry);
    this._check?.stop();
    this._closeScrub();
  }

  protected override willUpdate(changed: PropertyValues<this>): void {
    if ((changed.has("deviceId") || changed.has("hass")) && this.hass && this.deviceId && !this._date) {
      this._restoreFilters();
      const carried = this.at === undefined && this.date !== undefined && this.date <= this._today ? this.date : undefined;
      this._date = this.at !== undefined ? dateIn(this.at, this._zone) : (carried ?? this._today);
      const [year, month] = this._date.split("-").map(Number);
      if (year && month) this._month = { year, month };
      void this._loadDay(this._date).then(() => {
        const day = this._day;
        // The day carried over has nothing of this camera's: today instead.
        if (carried && carried !== this._today && day?.date === carried && !day.segments.length && !day.events.length) {
          void this._selectDate(this._today);
          return;
        }
        this._openAt();
      });
      void this._loadMonth(this._month.year, this._month.month);
      void this._checkHd();
      if (!interruptedLookedFor) {
        interruptedLookedFor = true;
        void noteInterruptedCheck(this.hass).then((note) => {
          this._checkNote = note;
        });
      }
    } else if (changed.has("at") && this.at !== undefined && this._date) {
      const date = dateIn(this.at, this._zone);
      if (date === this._date) this._openAt();
      else
        void this._selectDate(date).then(() => {
          this._openAt();
        });
    }
  }

  protected override updated(changed: PropertyValues<this>): void {
    // One column: the filters' row fades where it is cut (it scrolls sideways).
    const filters = this.renderRoot.querySelector<HTMLElement>(".filters");
    if (filters && filters !== this._filtersSeen) {
      this._filtersSeen = filters;
      this._filtersSize?.disconnect();
      if (typeof ResizeObserver !== "undefined") {
        this._filtersSize = new ResizeObserver(() => {
          fadeCut(filters);
        });
        this._filtersSize.observe(filters);
      }
    }
    if (filters) fadeCut(filters);
    if (changed.has("_calendarOpen")) {
      this._panel.follow(this.renderRoot.querySelector(".day-nav"), this._calendarOpen, () => {
        this._calendarOpen = false;
      });
    }
    // The page keeps the day on show for the next camera chosen.
    if (changed.has("_date") && this._date) {
      this.dispatchEvent(new CustomEvent(DAY_EVENT, { detail: { date: this._date }, bubbles: true, composed: true }));
    }
  }

  /** Play the time asked for, once, when its day is on show. */
  private _openAt(): void {
    const at = this.at;
    const day = this._day;
    if (at === undefined || at === this._openedAt || !day || dateIn(at, this._zone) !== day.date) return;
    this._openedAt = at;
    this._cursor = at;
    this._view = centreOn(this._view, at, day);
    void this.playAt(at);
  }

  // ---- Loading ----

  async _loadDay(date: string, options: { keepView?: boolean; quiet?: boolean } = {}): Promise<void> {
    const hass = this.hass;
    if (!hass) return;
    const seq = ++this._daySeq;
    const began = performance.now();
    let stale = false;
    if (!options.quiet) this._loading = true;
    try {
      const day = await fetchTimelineDay(hass, this.deviceId, date, options.quiet ? 0 : STALE_TODAY_S);
      if (seq !== this._daySeq) return;
      const first = !this._day || this._day.date !== day.date;
      this._day = day;
      this._dayFor = date;
      this._error = undefined;
      this._refreshError = undefined;
      this._firstFilters(day);
      if (first || !options.keepView) {
        // The latest event shown (motion-only ones may be hidden).
        // Of those, the last that saw something: a branch moving since is not what to open on.
        const latest = (this._events.filter((e) => !motionOnly(e)).at(-1) ?? this._events.at(-1) ?? day.segments.at(-1))?.start;
        this._cursor = latest;
        // Either style opens on the whole day.
        this._view = clampView({ start: day.start, span: day.end - day.start }, day);
      } else {
        this._view = clampView(this._view, day);
      }
      await this.updateComplete;
      if (!options.quiet) {
        this._metrics = { ...this._metrics, timelineMs: performance.now() - began, timelineServer: day.timing };
      }
      if (!day.segments.length) void this._findEarlier(date);
      this._warmLongRecording(day);
      this._warmHdDay(day);
      stale = !options.quiet && day.timing.cache === "stale";
      this._retryEventsSoon(day);
    } catch (err) {
      if (seq !== this._daySeq) {
        // A newer load answers.
      } else if (options.quiet && this._day?.date === date) {
        // A background refresh that failed (the battery Doorbell's event
        // search, busy sending a recording) leaves the day on screen as it
        // was; Details says so, and the next refresh tries again.
        this._refreshError = toError(err).message;
      } else {
        this._error = toError(err).message;
      }
    } finally {
      if (seq === this._daySeq) this._loading = false;
    }
    // Shown at once from an older copy: now fetch the current one.
    if (stale) await this._loadDay(date, { keepView: true, quiet: true });
  }

  // ---- Filters ----

  /** This camera's filters, as last left in this browser. */
  private _restoreFilters(): void {
    const kept = loadFilters(this.deviceId);
    if (!kept) return;
    this._only = new Set(kept.only);
    this._hideMotion = kept.hideMotion;
    this._filtersKnown = true;
  }

  /**
   * A camera's first visit here: on one recording all the time, motion-only
   * events (many times the rest) start hidden. Decided by its first day with
   * recordings, and kept.
   */
  private _firstFilters(day: TimelineDay): void {
    if (this._filtersKnown || !day.segments.length) return;
    this._filtersKnown = true;
    this._hideMotion = recordsContinuously(day.segments);
    this._keepFilters();
  }

  private _setFilters(only: ReadonlySet<string>, hideMotion: boolean): void {
    this._only = only;
    this._hideMotion = hideMotion;
    this._filtersKnown = true;
    this._keepFilters();
  }

  private _keepFilters(): void {
    saveFilters(this.deviceId, { only: [...this._only], hideMotion: this._hideMotion });
  }

  /** The day's event search failed: search again shortly, quietly. */
  private _retryEventsSoon(day: TimelineDay): void {
    clearTimeout(this._eventsRetry);
    if (!day.events_error || day.complete) {
      this._eventsRetries = 0;
      return;
    }
    if (this._eventsRetries >= EVENTS_RETRIES) return;
    this._eventsRetries += 1;
    this._eventsRetry = setTimeout(() => {
      if (this._date === day.date) void this._loadDay(day.date, { keepView: true, quiet: true });
    }, EVENTS_RETRY_MS);
  }

  /** The last day with recordings before an empty one: in its month, else in the month before. */
  private async _findEarlier(date: string): Promise<void> {
    const hass = this.hass;
    if (!hass || this._earlier?.for === date) return;
    const [year = 0, month = 0, day = 0] = date.split("-").map(Number);
    const months = [
      { year, month, before: day },
      month > 1 ? { year, month: month - 1, before: 32 } : { year: year - 1, month: 12, before: 32 },
    ];
    for (const m of months) {
      let days: number[];
      try {
        days = (await fetchTimelineDays(hass, this.deviceId, m.year, m.month)).days;
      } catch {
        return; // The board's message stands; the calendar still goes anywhere.
      }
      if (this._date !== date) return;
      const last = Math.max(0, ...days.filter((d) => d < m.before));
      if (!last) continue;
      this._earlier = { for: date, date: [m.year, String(m.month).padStart(2, "0"), String(last).padStart(2, "0")].join("-") };
      return;
    }
  }

  private async _loadMonth(year: number, month: number): Promise<void> {
    const hass = this.hass;
    if (!hass) return;
    const seq = ++this._monthSeq;
    this._month = { year, month };
    this._monthLoading = true;
    try {
      const result = await fetchTimelineDays(hass, this.deviceId, year, month);
      if (seq === this._monthSeq) this._monthDays = new Set(result.days);
    } catch {
      if (seq === this._monthSeq) this._monthDays = new Set();
    } finally {
      if (seq === this._monthSeq) this._monthLoading = false;
    }
  }

  private async _checkHd(): Promise<void> {
    const hass = this.hass;
    if (!hass) return;
    try {
      const info = await fetchMediaInfo(hass, this.deviceId);
      this._hd = await canPlayMain(info.main);
      this._metrics = { ...this._metrics, hd: this._hd.reason };
      if (this._day) this._warmHdDay(this._day);
    } catch {
      this._hd = { main: false, reason: "main stream information unavailable" };
    }
  }

  /**
   * Search the day's HD recordings in the background, once per day, where
   * HD plays: the first HD start of a day otherwise waits for that search
   * (7.9 s on an NVR).
   */
  private _warmHdDay(day: TimelineDay): void {
    const hass = this.hass;
    const key = `${this.deviceId}|${day.date}`;
    if (!hass || !this._hd.main || !day.segments.length || this._hdWarmed.has(key)) return;
    this._hdWarmed.add(key);
    fetchTimelineDay(hass, this.deviceId, day.date, 0, { stream: "main", background: true }).catch(() => {
      // Searched again when HD is asked for.
      this._hdWarmed.delete(key);
    });
  }

  /** On continuous cameras, start caching the recording at the cursor. */
  private _warmLongRecording(day: TimelineDay): void {
    const hass = this.hass;
    const seg = this._cursor !== undefined ? segmentAt(day.segments, this._cursor) : day.segments.at(-1);
    if (!hass || !seg || seg.end - seg.start < CONTINUOUS_RECORDING_MS) return;
    prefetchSegment(hass, this._ref(seg)).catch(() => undefined);
  }

  private _ref(segment: Segment, stream: Stream = this._stream): SegmentRef {
    return { deviceId: this.deviceId, date: this._date, segmentId: segment.id, stream };
  }

  // ---- Playing ----

  /** Play from a time: inside a recording, or from the next one. */
  async playAt(time: number, requestedAt = performance.now()): Promise<void> {
    const hass = this.hass;
    const day = this._day;
    if (!hass || !day) return;
    const target = playTarget(day.segments, time);
    if (!target) {
      this._clearScrubPicture();
      toast(this, "No recording after this time on this day");
      return;
    }
    const seq = ++this._playSeq;
    this._playFailure = undefined;
    this._pending = true;
    this._pauseThumbs();
    // The video still on screen keeps reporting its time until the new one
    // starts: the start point is this, not whatever the cursor shows then.
    const wanted = target.segment.start + target.offset;
    this._cursor = wanted;
    // An event started, by whatever route: no longer new for this user.
    const opened = day.events.find((e) => wanted >= e.start && wanted < e.end);
    if (opened) this._opened(opened);
    if (this._seekWithin(target.segment, wanted, requestedAt)) {
      this._preloadAfterStart(target.segment, seq, wanted);
      return;
    }
    this._starting = seq;
    const began = performance.now();
    try {
      const mse = this._useMse(this._stream);
      const progressive = this._progressive && target.offset < PROGRESSIVE_SEEK_LIMIT_MS;
      const ref = this._ref(target.segment);
      const playback = mse
        ? await fetchPlaybackMse(hass, ref, wanted)
        : await fetchPlaybackUrl(hass, ref, progressive, wanted);
      if (seq !== this._playSeq) {
        this._release(playback);
        return;
      }
      this._playing = playback;
      this._metrics = {
        ...this._metrics,
        urlMs: performance.now() - began,
        firstFrameMs: undefined,
        gapMs: undefined,
        stream: playback.stream,
        cache: playback.cache,
        codec: playback.media?.codec ?? null,
        delivery: mse
          ? `MSE (${mseApiName() ?? "?"})${playback.cache.complete ? ", cached" : ""}`
          : deliveryOf(progressive, this._progressive, playback.cache.complete),
      };
      // Main and sub recordings start a few seconds apart: keep the wall time.
      const offset = Math.max(0, wanted - playback.start);
      await this._player?.play(this._toItem(playback, target.segment), offset, requestedAt);
      void this._showDownload(playback, seq);
      this._preloadAfterStart(target.segment, seq, wanted);
    } catch (err) {
      if (seq === this._playSeq) this._playError(toError(err).message);
    } finally {
      if (this._starting === seq) this._starting = undefined;
    }
  }

  /**
   * A start inside the recording on screen, played through MSE: a seek (the
   * player fetches what it lacks), not a new URL. Returns whether it was one.
   */
  private _seekWithin(segment: Segment, wanted: number, requestedAt: number): boolean {
    const player = this._player;
    const item = player?.current;
    if (!player?.mse || !this._useMse(this._stream) || !item || item.segmentId !== segment.id) return false;
    if (this._playing?.stream !== this._stream) return false;
    // A copy of a recording still being written reaches only so far.
    if (item.end < segment.end && wanted > item.end - SEEK_WITHIN_MARGIN_MS) return false;
    this._metrics = {
      ...this._metrics,
      urlMs: 0,
      firstFrameMs: undefined,
      delivery: `MSE (${mseApiName() ?? "?"}), same recording`,
    };
    player.seekWithin(Math.max(0, wanted - item.start), requestedAt);
    return true;
  }

  /** Which player plays recordings, for the check's report. */
  _describeMode(): string {
    const api = mseApiName();
    if (this._mode === "file") return "file player only (set under Details)";
    if (!api) return "file player (this browser has no MSE)";
    if (typeof this.hass?.fetchWithAuth !== "function") return "file player (no authenticated fetch)";
    const failed = [...this._mseFailed];
    return `MSE (${api})${failed.length ? `, file player for ${failed.join(", ")} after a failure` : ""}`;
  }

  /** Whether to play a stream through MSE: the browser has it, it worked, it is wanted. */
  private _useMse(stream: Stream): boolean {
    return (
      this._mode === "auto" &&
      mseApiName() !== undefined &&
      typeof this.hass?.fetchWithAuth === "function" &&
      !this._mseFailed.has(stream)
    );
  }

  /** The player no longer needs a recording: its URL's lease can end. */
  private _release(playback: PlaybackUrl): void {
    const hass = this.hass;
    const token = urlToken(playback.base ?? playback.url ?? "");
    if (hass && token) releasePlayback(hass, [token]).catch(() => undefined);
  }

  /**
   * The player's item for a recording on the timeline. It keeps the
   * timeline's segment id: an HD copy starts a second or so from its SD twin,
   * and its own id (its start) is in no list the tab has.
   */
  private _toItem(playback: PlaybackUrl, segment: Segment): PlayItem {
    const common = {
      recording: `${playback.stream}:${segment.id}:${playback.end}`,
      segmentId: segment.id,
      start: playback.start,
      end: playback.end,
      release: () => {
        this._release(playback);
      },
    };
    const hass = this.hass;
    if (playback.base && hass?.fetchWithAuth) {
      const fetchWithAuth = hass.fetchWithAuth.bind(hass);
      return {
        ...common,
        key: playback.base,
        mse: { base: playback.base, fetch: fetchWithAuth, durationMs: playback.end - playback.start },
      };
    }
    const url = playback.url ?? "";
    return { ...common, key: url, url };
  }

  /** While a start waits for the recorder's download, show how far it got. */
  private async _showDownload(playback: PlaybackUrl, seq: number): Promise<void> {
    const hass = this.hass;
    const token = urlToken(playback.base ?? playback.url ?? "");
    if (!hass || !token || playback.cache.complete) return;
    const waiting = () => seq === this._playSeq && this._metrics.firstFrameMs === undefined && !this._playFailure;
    while (waiting()) {
      await sleep(PROGRESS_EVERY_MS);
      if (!waiting()) break;
      try {
        const status = await fetchCacheStatus(hass, token);
        if (!waiting() || !status.cache || status.cache.complete || status.cache.error) break;
        const hd = playback.stream === "main" ? "HD " : "";
        const cut = status.cache.cut as { error?: string | null } | undefined;
        // The battery Doorbell sends one recording at a time.
        const doorbell = doorbellNote(status.cache);
        if (doorbell) this._metrics = { ...this._metrics, cache: status.cache };
        // The recorder is asked for this moment (the download goes on behind).
        this._note =
          doorbell ??
          (cut && !cut.error && status.cache.cut_error === undefined
            ? `Asking the recorder for this moment${hd ? " in HD" : ""}…`
            : `Fetching the ${hd}recording from the recorder: ${megabytes(status.cache.bytes)} of about ${megabytes(status.expected_bytes)}`);
      } catch {
        break;
      }
    }
    if (seq === this._playSeq) this._note = undefined;
    // A start the device's cut served shows it in the debug panel.
    try {
      const status = await fetchCacheStatus(hass, token);
      if (seq === this._playSeq && (status.cache?.cut || status.cache?.sd_cut || status.cache?.cut_waiting)) {
        this._metrics = { ...this._metrics, cache: status.cache };
      }
    } catch {
      // The panel keeps what it showed.
    }
  }

  /**
   * Preload what comes after a start once it shows its first frame. Started
   * earlier, the next recording's download, and the server's prefetch of it,
   * share the connection and the recorder with the start: through Nabu Casa,
   * a start 2 minutes before its recording's end took 3.5 s beside 2.7 MB of
   * the next one. An older preload, not what comes
   * after this recording, stops loading at once.
   */
  private _preloadAfterStart(segment: Segment, seq: number, from: number): void {
    this._preloadPending = undefined;
    const next = this._nextSegment(segment);
    const kept = next !== undefined && this._player?.preloaded?.recording.startsWith(`${this._stream}:${next.id}:`);
    if (!kept) void this._player?.preload(undefined);
    if (this._metrics.firstFrameMs !== undefined) {
      this._schedulePreload(segment, seq, from);
      return;
    }
    this._preloadOnFrame = { segment, seq, from };
  }

  /** The start showed its first frame: what comes after it may load now. */
  private _preloadNow(): void {
    const waiting = this._preloadOnFrame;
    this._preloadOnFrame = undefined;
    if (waiting && waiting.seq === this._playSeq) this._schedulePreload(waiting.segment, waiting.seq, waiting.from);
  }

  /** Preload the next recording now, or near this one's end if that is far. */
  private _schedulePreload(segment: Segment, seq: number, from: number): void {
    this._preloadPending = undefined;
    const hass = this.hass;
    const next = this._nextSegment(segment);
    if (!hass || !next || segment.end - from <= PRELOAD_LEAD_MS) {
      void this._preloadAfter(segment, seq);
      return;
    }
    // Drop any older preload: it is not what comes after this recording.
    void this._player?.preload(undefined);
    prefetchSegment(hass, this._ref(next)).catch(() => undefined);
    this._preloadPending = { segment, seq };
  }

  private _nextSegment(segment: Segment): Segment | undefined {
    const segments = this._day?.segments ?? [];
    const index = segments.findIndex((s) => s.id === segment.id);
    return index >= 0 ? segments.at(index + 1) : undefined;
  }

  private async _preloadAfter(segment: Segment, seq: number): Promise<void> {
    const hass = this.hass;
    const next = this._nextSegment(segment);
    if (!hass || !next) {
      await this._player?.preload(undefined);
      return;
    }
    // Already waiting in the hidden buffer (e.g. after a seek in this recording).
    if (this._player?.preloaded?.recording.startsWith(`${this._stream}:${next.id}:`)) return;
    try {
      const ref = this._ref(next);
      const playback = this._useMse(this._stream)
        ? await fetchPlaybackMse(hass, ref, next.start, true)
        : await fetchPlaybackUrl(hass, ref, this._progressive, next.start, true);
      if (seq !== this._playSeq) {
        this._release(playback);
        return;
      }
      await this._player?.preload(this._toItem(playback, next));
    } catch {
      // Preloading is an optimisation: the next file is fetched when needed.
    }
  }

  private _onAdvanced(detail: AdvanceDetail): void {
    const segment = this._day?.segments.find((s) => s.id === detail.segmentId);
    this._metrics = { ...this._metrics, gapMs: detail.gapMs };
    if (segment) {
      this._cursor = segment.start;
      this._schedulePreload(segment, this._playSeq, segment.start);
    }
  }

  private _onEnded(segmentId: string | undefined): void {
    const segments = this._day?.segments ?? [];
    const index = segments.findIndex((s) => s.id === segmentId);
    const next = index >= 0 ? segments[index + 1] : undefined;
    if (next) void this.playAt(next.start);
  }

  /** Keep connections free for the recording until its first frame. */
  private _pauseThumbs(): void {
    this.thumbLoader.pause();
    clearTimeout(this._thumbPause);
    this._thumbPause = setTimeout(() => {
      this._resumeThumbs();
    }, THUMB_PAUSE_MAX_MS);
  }

  private _resumeThumbs(): void {
    clearTimeout(this._thumbPause);
    this.thumbLoader.resume();
  }

  /** The player failed: a read mid-way is retried where it was, else as below. */
  private _onPlayerError(detail: PlayerErrorDetail): void {
    if (detail.fallback && this._useMse(this._stream)) {
      // The MSE player cannot play this stream here: the file player takes over.
      this._mseFailed.add(this._stream);
      this._metrics = {
        ...this._metrics,
        fallbacks: (this._metrics.fallbacks ?? 0) + 1,
        lastFallback: detail.message,
      };
      const where = detail.played ? (this._player?.time ?? this._cursor) : this._cursor;
      if (where !== undefined) void this.playAt(where);
      return;
    }
    const at = this._player?.time;
    const now = performance.now();
    if (detail.played && at !== undefined && now - this._recoveredAt > RECOVER_EVERY_MS) {
      // E.g. its URL expired during a long pause, or the network dropped.
      this._recoveredAt = now;
      this._metrics = {
        ...this._metrics,
        recoveries: (this._metrics.recoveries ?? 0) + 1,
        lastRecovery: detail.message,
      };
      void this.playAt(at);
      return;
    }
    this._playError(detail.message);
  }

  private _playError(message: string): void {
    this._pending = false;
    this._resumeThumbs();
    this._clearScrubPicture();
    if (this._stream === "main") {
      this._stream = "sub";
      this._metrics = {
        ...this._metrics,
        hdFailures: (this._metrics.hdFailures ?? 0) + 1,
        lastHdFailure: message,
      };
      toast(this, `HD could not play: ${explainPlayback(message).text} Back to SD.`, "error");
      if (this._cursor !== undefined) void this.playAt(this._cursor);
      return;
    }
    // The MSE player refused the recording as H.265 and the file player could
    // not decode it either: name the format (the Doorbell records only it).
    const refused = this._metrics.lastFallback ?? "";
    const said =
      /hvc1|hev1/i.test(refused) && /media error [34]|not supported|decod/i.test(message)
        ? `${message} (H.265: ${refused})`
        : message;
    // Said on the board and in the banner at the top of the deck (no toast over the controls).
    this._playFailure = said;
  }

  private _onTime(time: number): void {
    // While a new start is on its way, the old video's time is stale; while a
    // drag moves the time, the pointer is the time.
    if (this._starting !== undefined || this._scrubbing) return;
    // Repaint the cursor a few times a second, not on every timeupdate.
    const now = performance.now();
    if (now - this._lastCursorPaint < 250) return;
    this._lastCursorPaint = now;
    const pending = this._preloadPending;
    if (pending && pending.seq === this._playSeq && pending.segment.end - time <= PRELOAD_LEAD_MS) {
      this._preloadPending = undefined;
      void this._preloadAfter(pending.segment, pending.seq);
    }
    this._cursor = time;
    // Zoomed in, the playhead stays within the middle 60% (layout: moving).
    this._view = follow(this._view, time, this._day ?? { start: time, end: time + this._view.span });
  }

  /**
   * Dragging the cursor: move it, and show the frame there. The video shows it
   * where it has it buffered; elsewhere the server's key frame is
   * painted over the video. The drag pauses the video: its picture is
   * covered, and a recording the device sends would take the camera's channel
   * in turns with the pictures' cuts.
   */
  private _onScrub(time: number): void {
    this._cursor = time;
    if (!this._scrubbing) this._heldForScrub = this._player?.hold() ?? false;
    this._scrubbing = true;
    clearTimeout(this._scrubHold);
    const player = this._player;
    if (player?.buffers(time)) {
      this._scrubber?.end();
      this._scrubPicture = undefined;
      const now = performance.now();
      if (now - this._lastPreview < 80) return;
      this._lastPreview = now;
      player.preview(time);
      return;
    }
    const day = this._day;
    if (!day || !segmentAt(day.segments, time) || !this._scrubView?.canShow) return;
    this._scrubberNow().move(time);
  }

  /** The scrub controller for the camera's day on show (a new one when it changes). */
  private _scrubberNow(): ScrubController {
    const key = `${this.deviceId}|${this._date}`;
    if (this._scrubber && this._scrubKey === key) return this._scrubber;
    this._scrubber?.close();
    const { deviceId, _date: date } = this;
    const scrubber = new ScrubController({
      open: async () => {
        const hass = this.hass;
        if (!hass) throw new Error("not connected");
        const { url } = await openScrubSession(hass, deviceId, date);
        return new ScrubClient(this.scrubSocket(url));
      },
      show: (picture) => {
        if (scrubber === this._scrubber && this._scrubbing) this._scrubPicture = picture;
        this._noteScrub(scrubber, picture);
      },
      miss: (answer) => {
        this._noteScrub(scrubber, answer);
      },
    });
    this._scrubber = scrubber;
    this._scrubKey = key;
    return scrubber;
  }

  private _noteScrub(scrubber: ScrubController, answer: ScrubAnswer): void {
    if (scrubber !== this._scrubber) return;
    const last = isPicture(answer)
      ? `${answer.source}, ${Math.round(answer.ms)} ms, ${((answer.at - answer.time) / 1000).toFixed(1)} s before`
      : answer.superseded
        ? this._metrics.scrub?.last
        : answer.error;
    this._metrics = { ...this._metrics, scrub: { ...scrubber.counts, ...(last ? { last } : {}) } };
  }

  /**
   * The drag ended. Released (`play`), its picture stays until the video
   * starts there (its first frame), so the screen goes from the picture to
   * the video; cancelled, it goes at once, and a video the drag paused plays on.
   */
  private _endScrub(play: boolean): void {
    this._scrubbing = false;
    this._scrubber?.end();
    clearTimeout(this._scrubHold);
    if (this._heldForScrub && !play) this._player?.resume();
    this._heldForScrub = false;
    if (!this._scrubPicture) return;
    if (!play) {
      this._scrubPicture = undefined;
      return;
    }
    this._scrubHold = setTimeout(() => {
      this._scrubPicture = undefined;
    }, SCRUB_HOLD_MS);
  }

  private _clearScrubPicture(): void {
    if (this._scrubbing) return;
    clearTimeout(this._scrubHold);
    this._scrubPicture = undefined;
  }

  /**
   * Where a release plays from: the picture on screen when
   * it is the pointer's (on time, in the same recording), so the video starts
   * on the frame chosen; else the pointer.
   */
  private _releaseAt(time: number): number {
    const shown = this._scrubbing ? this._scrubView?.shown : undefined;
    const segments = this._day?.segments;
    if (!shown || !segments || isLate(shown.time, time, shown.interval)) return time;
    const recording = segmentAt(segments, time);
    return recording && segmentAt(segments, shown.time) === recording ? shown.time : time;
  }

  /** The day or camera changed, or the tab went: the session closes. */
  private _closeScrub(): void {
    this._scrubber?.close();
    this._scrubber = undefined;
    this._scrubKey = "";
    this._scrubbing = false;
    this._heldForScrub = false;
    clearTimeout(this._scrubHold);
    this._scrubPicture = undefined;
  }

  private _jump(direction: 1 | -1): void {
    const from = this._cursor ?? this._view.start;
    const event = direction > 0 ? nextEvent(this._events, from) : previousEvent(this._events, from);
    // At either end the button is disabled (and the key does nothing).
    if (!event) return;
    this._timeline?.glide();
    this._cursor = event.start;
    if (this._day) this._view = centreOn(this._view, event.start, this._day);
    void this.playAt(event.start);
  }

  private _setRate(rate: number): void {
    this._rate = rate;
  }

  private _setMode(mode: PlayerMode): void {
    this._mode = mode;
    this._mseFailed.clear();
    rememberMode(mode);
    const at = this._player?.time ?? this._cursor;
    if (this._playing && at !== undefined) void this.playAt(at);
  }

  private _setStream(stream: Stream): void {
    if (stream === this._stream) return;
    this._stream = stream;
    const at = this._player?.time ?? this._cursor;
    if (this._playing && at !== undefined) void this.playAt(at);
  }

  /** Show a day from the day control or the calendar (never after today); the calendar closes. */
  private _goDay(date: string): void {
    this._calendarOpen = false;
    if (date > this._today || date === this._date) return;
    void this._selectDate(date);
  }

  private _selectDate(date: string): Promise<void> {
    this._date = date;
    this._pending = false;
    this._closeScrub();
    this._player?.stop();
    this._playing = undefined;
    this._preloadPending = undefined;
    this._preloadOnFrame = undefined;
    this.thumbLoader.clear();
    this._thumbs = new Map();
    this._thumbsRequested.clear();
    const loading = this._loadDay(date);
    const [year, month] = date.split("-").map(Number);
    if (year && month && (year !== this._month.year || month !== this._month.month)) {
      void this._loadMonth(year, month);
    }
    return loading;
  }

  // ---- Thumbnails ----

  private async _onHover(detail: HoverDetail): Promise<void> {
    const hass = this.hass;
    if (!hass || !this._day || !segmentAt(this._day.segments, detail.time)) {
      this._hoverSeq += 1;
      this._hover = { x: detail.x, time: detail.time, gap: true };
      return;
    }
    const seq = ++this._hoverSeq;
    const hover = { x: detail.x, time: detail.time };
    this._hover = hover;
    if (this._scrubbing && this._scrubView?.canShow && !this._scrubber?.unavailable) {
      // The drag shows the picture in the player: the label alone here.
      this._hover = { ...hover, bare: true };
      return;
    }
    try {
      const result = await fetchThumbnailUrls(hass, this.deviceId, [detail.time], thumbBucket(this._view.span));
      const url = result.urls[0]?.url;
      if (seq === this._hoverSeq) this._hover = url ? { ...hover, url } : hover;
    } catch {
      // No preview; the time label still shows.
    }
  }

  private async _loadThumbs(times: number[]): Promise<void> {
    const hass = this.hass;
    const wanted = times.filter((t) => !this._thumbsRequested.has(t));
    if (!hass || !wanted.length) return;
    wanted.forEach((t) => this._thumbsRequested.add(t));
    try {
      const result = await fetchThumbnailUrls(hass, this.deviceId, wanted, EVENT_THUMB_BUCKET);
      const date = this._date;
      result.urls.forEach((u, i) => {
        const time = wanted[i] ?? u.time;
        void this.thumbLoader.load(u.url).then((loaded) => {
          if (!loaded || date !== this._date) {
            this._thumbsRequested.delete(time);
            return;
          }
          this._thumbs = new Map(this._thumbs).set(time, u.url);
        });
      });
    } catch {
      wanted.forEach((t) => this._thumbsRequested.delete(t));
    }
  }

  // ---- Playback check ----

  /** Run the playback check (also called by scripts/playback_check.js). */
  async runCheck(options: CheckOptions): Promise<string> {
    if (this._check?.running) return this._check.text;
    const { PlaybackCheck } = await this._loadCheck();
    if (this._check?.running) return this._check.text;
    const check = new PlaybackCheck(this._checkTarget(), options, () => {
      this._checkText = check.text;
    });
    this._check = check;
    this._checkRunning = true;
    this._checkText = "";
    try {
      return await check.run();
    } finally {
      this._checkRunning = false;
      this._checkText = check.text;
      this._reports = undefined;
    }
  }

  /** Load the playback check (the first time it is opened, or run). */
  private async _loadCheck(): Promise<CheckModule> {
    if (this._checkModule) return this._checkModule;
    this._checkLoadError = undefined;
    try {
      this._checkModule = await loadCheckModule();
      return this._checkModule;
    } catch (err) {
      this._checkLoadError = toError(err).message;
      throw err;
    }
  }

  private _checkTarget(): CheckTarget {
    // eslint-disable-next-line @typescript-eslint/no-this-alias -- the getters read live state
    const el = this;
    return {
      get hass() {
        if (!el.hass) throw new Error("not connected");
        return el.hass;
      },
      get deviceId() {
        return el.deviceId;
      },
      get cameraName() {
        return el.cameraName;
      },
      get date() {
        return el._date;
      },
      get today() {
        return el._today;
      },
      get day() {
        return el._day;
      },
      get loading() {
        return el._loading;
      },
      get metrics() {
        return el._metrics;
      },
      get playFailure() {
        return el._playFailure;
      },
      get hd() {
        return el._hd;
      },
      get progressive() {
        return el._progressive;
      },
      get mode() {
        return el._describeMode();
      },
      get stream() {
        return el._stream;
      },
      setStream: (stream: Stream) => {
        el._setStream(stream);
      },
      get monthDays() {
        return el._monthDays;
      },
      get player() {
        return el._player;
      },
      get playing() {
        return el._playing;
      },
      get timeline() {
        return el._timeline;
      },
      get scrubView() {
        return el._scrubView;
      },
      get scrub() {
        const scrubber = el._scrubber;
        return scrubber ? { counts: { ...scrubber.counts }, unavailable: scrubber.unavailable } : undefined;
      },
      get hover() {
        return el._hover;
      },
      openViewer: () => el._openViewer(),
      selectDate: (date: string) => {
        void el._selectDate(date);
      },
      playAt: (time: number, requestedAt?: number) => el.playAt(time, requestedAt),
    };
  }

  /**
   * A second viewer of this camera, off screen (the playback check's slow drag):
   * a player of its own, playing as this tab would (MSE or the file player).
   * It never ends its leases: closing it is closing a tab, which tells the
   * server nothing, so the server's own unread and idle limits must end the
   * device's session.
   */
  private _openViewer(): SecondViewer {
    const player = document.createElement("rv-player");
    // Laid out but off screen: some browsers do not load a hidden video.
    player.style.cssText = "position: fixed; left: -10000px; top: 0; width: 320px;";
    document.body.appendChild(player);
    // The URL its start was given, for the check's record of it from the server.
    let url: string | undefined;
    return {
      playAt: async (time: number) => {
        const hass = this.hass;
        const target = this._day ? playTarget(this._day.segments, time) : undefined;
        if (!hass || !target) return undefined;
        const wanted = target.segment.start + target.offset;
        const began = performance.now();
        const ref = this._ref(target.segment);
        const playback = this._useMse(this._stream)
          ? await fetchPlaybackMse(hass, ref, wanted)
          : await fetchPlaybackUrl(hass, ref, this._progressive, wanted);
        url = playback.base ?? playback.url;
        const first = new Promise<number | undefined>((resolve) => {
          const timer = setTimeout(() => {
            resolve(undefined);
          }, VIEWER_START_LIMIT_MS);
          const done = (ms: number | undefined) => {
            clearTimeout(timer);
            player.removeEventListener("rv-first-frame", onFrame);
            player.removeEventListener("rv-player-error", onError);
            resolve(ms);
          };
          const onFrame = () => {
            done(performance.now() - began);
          };
          const onError = () => {
            done(undefined);
          };
          player.addEventListener("rv-first-frame", onFrame);
          player.addEventListener("rv-player-error", onError);
        });
        const item = { ...this._toItem(playback, target.segment), release: () => undefined };
        await player.play(item, Math.max(0, wanted - playback.start), began);
        return await first;
      },
      get position() {
        return player.renderRoot.querySelector<HTMLVideoElement>("video.active")?.currentTime;
      },
      get source() {
        return player.mseStats?.atSource;
      },
      get url() {
        return url;
      },
      close: () => {
        player.stop();
        player.remove();
      },
    };
  }

  private async _loadReports(): Promise<void> {
    if (!this.hass) return;
    try {
      // The live check's reports share the store: only this check's here.
      this._reports = (await fetchCheckReports(this.hass)).reports.filter((r) => !r.setup.startsWith(LIVE_REPORT_PREFIX));
    } catch (err) {
      toast(this, `Could not load the reports: ${toError(err).message}`, "error");
    }
  }

  private async _copy(text: string): Promise<void> {
    if (await copyText(text)) toast(this, "Report copied");
    else toast(this, "Copying is blocked here: select the report text and copy it", "error");
  }

  private _renderCheck(): TemplateResult {
    if (!this._checkModule) {
      return html`<div class="check">
        <h3>Playback check</h3>
        ${this._checkLoadError
          ? html`<div class="banner error" role="alert">
              Could not load the playback check: ${this._checkLoadError}.
              <button @click=${() => void this._loadCheck().catch(() => undefined)}>Try again</button>
            </div>`
          : html`<p class="small muted" role="status">Loading…</p>`}
      </div>`;
    }
    const running = this._checkRunning;
    // While it runs, what it found so far; after, the report's own summary (a saved one too).
    const summary = running ? this._check?.inShort() : parseInShort(this._checkText);
    return html`<div class="check">
      <h3>Playback check</h3>
      <p class="small">
        How quickly ${this.cameraName}'s recordings open and play on this device: the timeline, events,
        long recordings, fast forward and HD. It takes a few minutes; keep this page open and in front.
        Each run is saved, so you can read it later on any device.
      </p>
      ${this._checkNote ? html`<div class="banner error" role="alert">${this._checkNote}</div>` : nothing}
      <div class="form">
        <span class="label" id="check-setup">This device and network</span>
        <div class="field setups" role="radiogroup" aria-labelledby="check-setup">
          ${SETUPS.map(
            (setup) => html`<label class="option"
              ><input
                type="radio"
                name="check-setup"
                .value=${setup}
                .checked=${setup === this._checkSetup}
                ?disabled=${running}
                @change=${() => {
                  this._checkSetup = setup;
                  this._checkHdPart = hdByDefault(setup);
                  rememberSetup(setup);
                }}
              /><span>${setup}</span></label
            >`,
          )}
        </div>
        <span class="label">Also</span>
        <div class="field stack">
          <label class="option"
            ><input
              type="checkbox"
              .checked=${this._checkHdPart}
              ?disabled=${running}
              @change=${(e: Event) => {
                this._checkHdPart = (e.target as HTMLInputElement).checked;
              }}
            /><span
              >Switch to HD and back
              <span class="muted">(Home Assistant fetches the high-quality recording from the camera first)</span></span
            ></label
          >
          <label class="option"
            ><input
              type="checkbox"
              .checked=${this._checkSession}
              ?disabled=${running}
              @change=${(e: Event) => {
                this._checkSession = (e.target as HTMLInputElement).checked;
              }}
            /><span
              >Then play for ${CHECK_SESSION_MIN} minutes
              <span class="muted">(to see that it keeps playing smoothly)</span></span
            ></label
          >
        </div>
      </div>
      <div class="actions">
        ${running
          ? html`<button
              @click=${() => {
                this._check?.stop();
              }}
            >
              Stop
            </button>`
          : html`<button
              class="primary"
              @click=${() =>
                void this.runCheck({
                  setup: this._checkSetup,
                  soakMinutes: this._checkSession ? CHECK_SESSION_MIN : 0,
                  hd: this._checkHdPart,
                })}
            >
              Run playback check
            </button>`}
        <button @click=${() => void this._loadReports()}>Saved reports</button>
      </div>
      <!-- What it finds is said as it finds it, while it runs. -->
      <div aria-live=${running ? "polite" : "off"}>
        ${summary ? html`<rv-findings .summary=${summary}></rv-findings>` : nothing}
      </div>
      ${this._checkText
        ? html`<details class="support">
            <summary class="small">Details for support${icon("chevronDown")}</summary>
            <div class="actions">
              <button @click=${() => void this._copy(this._checkText)}>Copy report</button>
            </div>
            <pre class="report">${this._checkText}</pre>
          </details>`
        : nothing}
      ${this._reports
        ? html`<ul class="reports">
            ${this._reports.length
              ? this._reports.map(
                  (r) => html`<li>
                    <span class="when">${formatStamp(Date.parse(r.updated), this._zone)} · ${r.setup}${r.done ? "" : " · running or cut short"}</span>
                    <button class="text" @click=${() => void this._copy(r.text)}>Copy</button>
                    <button
                      class="text"
                      @click=${() => {
                        this._checkText = r.text;
                      }}
                    >
                      Show
                    </button>
                  </li>`,
                )
              : html`<li class="muted">No saved reports yet</li>`}
          </ul>`
        : nothing}
    </div>`;
  }

  // ---- Rendering ----

  /** The disk or SD card keeping the recordings is not ready: newer ones may be missing. */
  private _renderStorage(): TemplateResult | typeof nothing {
    if (this.storage !== "not_ready") return nothing;
    const what = this.recorder === "nvr" ? "The NVR's hard disk" : `${this.cameraName || "The camera"}'s SD card`;
    return html`<div class="banner warning" role="status">
      <strong>${what} is not ready</strong>: not formatted, or failed, so recent recordings may be
      missing. Format it in the Reolink app, or replace it.
    </div>`;
  }

  /**
   * The page's notices (said once): the storage warning first, then why a
   * day could not be read or a recording would not start.
   */
  private _renderNotices(reading: boolean): TemplateResult {
    return html`${this._renderStorage()}${this._error && !reading
      ? problem(
          explainRecordings(this._error, {
            name: this.cameraName || "This camera",
            offline: this.offline,
          }),
          `Could not load recordings: ${this._error}`,
          {
            help: "recordings",
            action: html`<button class="retry" @click=${() => void this._loadDay(this._date)}>Try again</button>`,
          },
        )
      : nothing}${this._playFailure
      ? problem(explainPlayback(this._playFailure), `Playback failed: ${this._playFailure}`, {
          help: "recordings",
          action: html`<button class="retry" @click=${() => void this._retryStart()}>Try again</button>`,
        })
      : nothing}`;
  }

  /**
   * The timeline and the transport; while a day is read, or when it could
   * not be, its empty lanes and the transport at rest (the deck keeps its
   * height whatever it shows).
   */
  private _renderStrip(day: TimelineDay | undefined, reading: boolean): TemplateResult {
    const zone = this._zone;
    return html`<div class="timeline-wrap">
          <rv-timeline
            .day=${day}
            .events=${this._events}
            .view=${this._view}
            .cursor=${this._cursor}
            .timeZone=${zone}
            ?centred=${this._timelineStyle === "centred"}
            @rv-view-change=${(e: CustomEvent<{ view: View }>) => {
              this._view = e.detail.view;
            }}
            @rv-seek=${(e: CustomEvent<TimeDetail>) => {
              const at = this._releaseAt(e.detail.time);
              this._endScrub(true);
              void this.playAt(at);
            }}
            @rv-scrub=${(e: CustomEvent<TimeDetail>) => {
              this._onScrub(e.detail.time);
            }}
            @rv-hover=${(e: CustomEvent<HoverDetail>) => void this._onHover(e.detail)}
            @rv-hover-end=${() => {
              this._hoverSeq += 1;
              this._hover = undefined;
              // A drag the browser took (no release): its picture goes.
              if (this._scrubbing) this._endScrub(false);
            }}
          ></rv-timeline>
        </div>
      <div class="transport ${reading ? "resting" : ""}" ?inert=${reading}>${this._renderToolbar()}</div>`;
  }

  /**
   * The player's rail in full screen: the previous event, Play, the next
   * event, and where it is (shown only while the player fills the screen).
   */
  private _renderRail(): TemplateResult {
    const playing = this._player?.paused === false;
    const from = this._cursor ?? this._view.start;
    const playable = (this._day?.segments.length ?? 0) > 0 || this._player?.current !== undefined;
    return html`<div slot="rail" class="rail-controls">
      <button
        aria-label="Previous event"
        title="Previous event (,)"
        aria-keyshortcuts=","
        ?disabled=${previousEvent(this._events, from) === undefined}
        @click=${() => {
          this._jump(-1);
        }}
      >${icon("previous")}</button>
      <button
        class="play"
        aria-label=${playing ? "Pause" : "Play"}
        title=${playing ? "Pause (Space)" : "Play (Space)"}
        aria-keyshortcuts="Space k"
        ?disabled=${!playable}
        @click=${() => {
          this._togglePlay();
        }}
      >${icon(playing ? "pause" : "play")}</button>
      <button
        aria-label="Next event"
        title="Next event (.)"
        aria-keyshortcuts="."
        ?disabled=${nextEvent(this._events, from) === undefined}
        @click=${() => {
          this._jump(1);
        }}
      >${icon("next")}</button>
      ${clockFace(this._cursor !== undefined ? formatClock(this._cursor, this._zone, true) : undefined)}
    </div>`;
  }

  /** The calendar, in the day control's panel: a day picked shows it, and the keyboard goes back to the day. */
  private _renderCalendar(): TemplateResult {
    return html`<rv-calendar
      .year=${this._month.year}
      .month=${this._month.month}
      .days=${this._monthDays}
      .selected=${this._date}
      .today=${this._today}
      .firstDay=${firstDayOfWeek(this.hass?.locale?.language)}
      ?loading=${this._monthLoading}
      @rv-month=${(e: CustomEvent<{ year: number; month: number }>) => void this._loadMonth(e.detail.year, e.detail.month)}
      @rv-day=${(e: CustomEvent<{ date: string }>) => {
        e.stopPropagation(); // the page hears of the day once it shows (DAY_EVENT)
        this._panel.focusDay = true;
        this._goDay(e.detail.date);
      }}
    ></rv-calendar>`;
  }

  /** The timeline's zoom, in the day line: out, the span shown, in (when narrow, the timeline's own column). */
  private _renderZoom(): TemplateResult {
    const span = this._view.span;
    const zoom = (direction: 1 | -1): void => {
      this._timeline?.zoom(direction);
    };
    return html`<div class="zoom" role="group" aria-label="Zoom">
      <button
        class="bare"
        aria-label="Zoom out"
        title="Zoom out"
        ?disabled=${stepZoom(span, -1) === undefined}
        @click=${() => {
          zoom(-1);
        }}
      >${icon("minus")}</button>
      <span class="span" title=${`Showing ${spanWords(span)}`}>${spanLabel(span)}</span>
      <button
        class="bare"
        aria-label="Zoom in"
        title="Zoom in"
        ?disabled=${stepZoom(span, 1) === undefined}
        @click=${() => {
          zoom(1);
        }}
      >${icon("plus")}</button>
    </div>`;
  }

  private _renderToolbar(): TemplateResult {
    const playing = this._player?.paused === false;
    const from = this._cursor ?? this._view.start;
    const earlier = previousEvent(this._events, from) !== undefined;
    const later = nextEvent(this._events, from) !== undefined;
    // Nothing recorded on the day: nothing to play.
    const playable = (this._day?.segments.length ?? 0) > 0 || this._player?.current !== undefined;
    const rateAt = RATES.indexOf(this._rate as (typeof RATES)[number]);
    const nextRate = RATES[(rateAt + 1) % RATES.length] ?? 1;
    const pip = this._player?.pip === true;
    const pipLabel = pip ? "Leave picture in picture" : "Picture in picture";
    const canPip = this._playing !== undefined && pipSupported();
    return html`<div
      class="toolbar ${this._more ? "more-open" : ""}"
      @keydown=${(e: KeyboardEvent) => {
        if (e.key !== "Escape" || !this._more) return;
        e.stopPropagation();
        this._more = false;
        this.renderRoot.querySelector<HTMLButtonElement>(".more")?.focus();
      }}
      @focusout=${(e: FocusEvent) => {
        const toolbar = e.currentTarget as HTMLElement;
        if (this._more && !toolbar.contains(e.relatedTarget as Node | null)) this._more = false;
      }}
    >
      <div class="group transport">
        <button class="square bare" aria-label="Previous event" title="Previous event (,)" aria-keyshortcuts="," ?disabled=${!earlier} @click=${() => {
          this._jump(-1);
        }}>${icon("previous")}</button>
        <button
          class="primary play"
          aria-label=${playing ? "Pause" : "Play"}
          title=${playing ? "Pause (Space)" : "Play (Space)"}
          aria-keyshortcuts="Space k"
          aria-busy=${this._pending ? "true" : "false"}
          ?disabled=${!playable}
          @click=${() => {
            this._togglePlay();
          }}
        >${icon(playing ? "pause" : "play")}</button>
        <button class="square bare" aria-label="Next event" title="Next event (.)" aria-keyshortcuts="." ?disabled=${!later} @click=${() => {
          this._jump(1);
        }}>${icon("next")}</button>
      </div>
      <div
        class="seg speed"
        role="radiogroup"
        aria-label="Playback speed"
        @keydown=${(e: KeyboardEvent) => {
          this._onSpeedKey(e);
        }}
      >
        ${RATES.map(
          (rate) => html`<button
            role="radio"
            aria-checked=${rate === this._rate ? "true" : "false"}
            tabindex=${rate === this._rate ? "0" : "-1"}
            aria-label=${`${rateLabel(rate)} speed`}
            title=${`${rateLabel(rate)} speed`}
            @click=${() => {
              this._setRate(rate);
            }}
          >${rateLabel(rate)}</button>`,
        )}
      </div>
      <button
        class="square speed-cycle"
        aria-label=${`Playback speed: ${rateLabel(this._rate)}. Change to ${rateLabel(nextRate)}`}
        title=${`Playback speed: ${rateLabel(this._rate)}`}
        @click=${() => {
          this._setRate(nextRate);
        }}
      >${rateLabel(this._rate)}</button>
      <div class="seg quality" role="group" aria-label="Quality">
        <button
          aria-pressed=${this._stream === "sub" ? "true" : "false"}
          title="SD: the camera's smaller stream, quick to start"
          @click=${() => {
            this._setStream("sub");
          }}
        >SD</button>
        <button
          aria-pressed=${this._stream === "main" ? "true" : "false"}
          ?disabled=${!this._hd.main}
          title=${this._hd.main ? "HD: the camera's full stream" : this._hd.reason}
          @click=${() => {
            this._setStream("main");
          }}
        >HD</button>
      </div>
      <button
        class="square quality-cycle"
        aria-label=${this._stream === "main" ? "Quality: HD. Change to SD" : "Quality: SD. Change to HD"}
        title=${this._hd.main || this._stream === "main" ? `Quality: ${this._stream === "main" ? "HD" : "SD"}` : this._hd.reason}
        ?disabled=${!this._hd.main && this._stream !== "main"}
        @click=${() => {
          this._setStream(this._stream === "main" ? "sub" : "main");
        }}
      >${this._stream === "main" ? "HD" : "SD"}</button>
      <button
        class="square more"
        aria-label="More: picture in picture, save, download"
        title="More"
        aria-expanded=${this._more ? "true" : "false"}
        aria-controls="secondary"
        @click=${() => {
          this._more = !this._more;
        }}
      >${icon("more")}</button>
      <div class="secondary" id="secondary" role="group" aria-label="Recording">
        <button
          class="action"
          aria-pressed=${pip ? "true" : "false"}
          aria-label=${pipLabel}
          title=${canPip ? "Keep watching in a small window over other windows and apps" : pipSupported() ? "Play a recording first" : "This browser has no picture in picture"}
          ?disabled=${!canPip}
          @click=${() => {
            this._more = false;
            void this._player?.togglePip();
          }}
        >${icon("pip")}<span class="text">${pipLabel}</span></button>
        ${this._renderSave()}
        ${this._playing
          ? html`<a
              class="action"
              href=${this._playing.clip_url}
              download
              aria-label="Download recording"
              title="The whole recording this moment is in"
              @click=${() => {
                this._more = false;
              }}
              >${icon("download")}<span class="text">Download recording</span></a
            >`
          : html`<button class="action" disabled aria-label="Download recording" title="Play a recording first">
              ${icon("download")}<span class="text">Download recording</span>
            </button>`}
      </div>
    </div>`;
  }

  /**
   * The page's keys, wherever the focus is while the tab shows (not in a
   * field; in the timeline or the calendar, not the keys they use): Space or
   * K play and pause, the arrows move 10 s, "," and "." the previous and next
   * event, F full screen, M sound. (The cameras' numbers are the tab's:
   * rv-playback-view.)
   */
  private readonly _onShortcut = (e: KeyboardEvent): void => {
    if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || focusKeeps(e)) return;
    const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    switch (key) {
      case " ":
        // On a button or a link, Space is its press.
        if (e.composedPath().some((n) => n instanceof HTMLElement && /^(BUTTON|A|SUMMARY)$/.test(n.tagName))) return;
        this._togglePlay();
        break;
      case "k":
        this._togglePlay();
        break;
      case "ArrowLeft":
      case "ArrowRight":
        this._step(key === "ArrowLeft" ? -SHORTCUT_STEP_MS : SHORTCUT_STEP_MS);
        break;
      case ",":
        this._jump(-1);
        break;
      case ".":
        this._jump(1);
        break;
      case "f":
        this._player?.toggleFull();
        break;
      case "m":
        this._player?.toggleSound();
        break;
      default:
        return;
    }
    e.preventDefault();
  };

  /** Move the play point by `ms` (playing: plays from there). */
  private _step(ms: number): void {
    const day = this._day;
    const from = this._player?.time ?? this._cursor;
    if (!day || from === undefined) return;
    const to = Math.min(Math.max(from + ms, day.start), Math.min(day.end, day.now));
    if (this._player?.current) {
      void this.playAt(to);
      return;
    }
    this._cursor = to;
    this._view = centreOn(this._view, to, day);
  }

  /** Play or pause; nothing loaded yet, play from the play point. */
  private _togglePlay(): void {
    const player = this._player;
    if (!player?.current) {
      if (this._cursor !== undefined) void this.playAt(this._cursor);
    } else if (player.paused) player.resume();
    else player.pause();
    this.requestUpdate();
  }

  /** The speeds are one keyboard stop: the arrows move along them. */
  private _onSpeedKey(e: KeyboardEvent): void {
    const at = RATES.indexOf(this._rate as (typeof RATES)[number]);
    const step = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    e.stopPropagation();
    const rate = RATES[Math.min(RATES.length - 1, Math.max(0, at + step))] ?? 1;
    this._setRate(rate);
    void this.updateComplete.then(() => {
      this.renderRoot.querySelector<HTMLButtonElement>('.speed [aria-checked="true"]')?.focus();
    });
  }

  /** The event at the play position, while one plays: "Save event" saves it. */
  private _eventToSave(): TimelineEvent | undefined {
    if (!this._playing || this._cursor === undefined) return undefined;
    return eventToSave(this._day?.events ?? [], this._cursor);
  }

  /** "Save event", "Saving event…", then the saved clip's link (said to a screen reader). */
  private _renderSave(): TemplateResult {
    const event = this._eventToSave();
    const playing = this._playing;
    const key = event && playing ? saveKey(playing, event) : undefined;
    const saving = key !== undefined && this._saving?.key === key ? this._saving : undefined;
    if (saving?.clip) {
      return html`<span role="status" class="saved-status"
        ><a
          class="action saved"
          href=${saving.clip.url}
          download=${saving.clip.name}
          aria-label=${`Event saved (${clipSize(saving.clip.size)})`}
          title=${saving.clip.name}
          >${icon("download")}<span class="text">Event saved (${clipSize(saving.clip.size)})</span></a
        ></span
      >`;
    }
    const busy = saving !== undefined;
    // One at a time (the server makes them in turn).
    const another = this._saving !== undefined && !this._saving.clip;
    return html`<button
      class="action save"
      ?disabled=${!event || busy || another}
      aria-label=${busy ? "Saving event…" : "Save event"}
      title=${event ? "An MP4 of this event, with a few seconds before and after" : "Play an event first"}
      @click=${() => {
        this._more = false;
        if (event) void this._saveEvent(event);
      }}
    >
      ${icon("bookmark")}<span class="text">${busy ? "Saving event…" : "Save event"}</span>
    </button>`;
  }

  /**
   * Make the event's clip, then download it. Its link stays (the download
   * again, or the first one where the browser would not start it unasked).
   */
  private async _saveEvent(event: TimelineEvent): Promise<void> {
    const hass = this.hass;
    const playing = this._playing;
    if (!hass || !playing || (this._saving && !this._saving.clip)) return;
    const key = saveKey(playing, event);
    this._saving = { key };
    const type = shownTypes(event.types)[0] ?? "MOTION";
    const ref: SegmentRef = {
      deviceId: this.deviceId,
      date: this._date,
      segmentId: playing.segment_id,
      stream: playing.stream,
    };
    try {
      // Downloaded even if another camera or day is on screen by now: it was asked for.
      const clip = await saveEventClip(hass, ref, event.start, event.end, typeLabel(type));
      this._saving = { key, clip };
      // The link that takes its place says it (no toast over the control just pressed).
      download(this.renderRoot, clip.url, clip.name);
    } catch (err) {
      this._saving = undefined;
      toast(this, `Could not save the event: ${toError(err).message}`, "error");
    }
  }

  /**
   * What was detected in the day's events, to show only some. Motion-only
   * events, while hidden, have a chip of their own that brings them back.
   */
  private _renderFilters(): TemplateResult | typeof nothing {
    const day = this._day;
    const events = day?.events ?? [];
    const hiding = this._hideMotion && !this._only.has("MOTION");
    const motion = events.filter(motionOnly).length;
    const types = [...new Set([...presentTypes(events), ...this._only])].filter(
      (type) => !(hiding && type === "MOTION"),
    );
    const continuous = day ? recordsContinuously(day.segments) : false;
    // Offered where motion alone is most of a day that records all day, and while it hides some.
    const hideChip = motion > 0 && (hiding || (continuous && motion < events.length));
    if (!types.length && !hideChip) return nothing;
    return html`<div
      class="filters"
      role="group"
      aria-label="What was detected"
      @focusin=${(e: FocusEvent) => {
        // A chip scrolled out of the row's view comes into it, its ring whole and clear of the fade.
        const row = e.currentTarget as HTMLElement;
        if (row.scrollWidth > row.clientWidth) scrollIntoRow(row, e.target as HTMLElement, 4, FADE_PX);
      }}
      @scroll=${(e: Event) => {
        fadeCut(e.currentTarget as HTMLElement);
      }}
    >
      <span class="label">Detected</span>
      ${types.map((type) => {
        const on = this._only.has(type);
        return html`<button
          class="chip"
          aria-pressed=${on ? "true" : "false"}
          @click=${() => {
            const only = new Set(this._only);
            if (!only.delete(type)) only.add(type);
            this._setFilters(only, this._hideMotion);
          }}
        >
          ${icon(pictogram([type]))}${typeLabel(type)}
          <span class="count">${events.filter((e) => shownTypes(e.types).includes(type)).length}</span>
        </button>`;
      })}
      ${hideChip
        ? html`<button
            class="chip plain"
            aria-pressed=${hiding ? "true" : "false"}
            title="Motion with nothing more seen"
            @click=${() => {
              this._setFilters(this._only, !hiding);
            }}
          >
            Hide motion only <span class="count">${motion}</span>
          </button>`
        : nothing}
    </div>`;
  }

  /**
   * The picture at the time under the pointer on the timeline, on ink at the
   * bottom left of the picture (the time itself is in the timeline's label row).
   */
  private _renderHover(): TemplateResult | typeof nothing {
    const url = this._hover?.url;
    if (!url) return nothing;
    return html`<div class="hover-thumb" slot="over"><img src=${url} alt="" /></div>`;
  }

  private _renderDebug(): TemplateResult {
    const m = this._metrics;
    const ms = (v: number | undefined) => (v === undefined ? "–" : `${Math.round(v)} ms`);
    const server = m.timelineServer;
    return html`<div class="debug">
      ${this._renderCheck()}
      <details class="tech">
        <summary class="small">Technical details${icon("chevronDown")}</summary>
        <dl class="facts">
        <dt>Time to timeline</dt>
        <dd>
          ${ms(m.timelineMs)}
          ${server
            ? html`<span class="muted">(server: ${server.cache ?? "?"}${server.search_ms !== undefined
                ? `, search ${Math.round(server.search_ms)} ms`
                : ""})</span>`
            : nothing}
        </dd>
        <dt>Time to first frame</dt>
        <dd>${ms(m.firstFrameMs)} <span class="muted">(URL ${ms(m.urlMs)})</span></dd>
        <dt>Gap at last file change</dt>
        <dd>${ms(m.gapMs)}</dd>
        <dt>Reloaded mid-way</dt>
        <dd>${m.recoveries ? `${m.recoveries}× (last: ${m.lastRecovery ?? "?"})` : "never"}</dd>
        <dt>Stream</dt>
        <dd>${m.stream ?? this._stream}${m.codec ? ` · ${m.codec}` : ""}</dd>
        <dt>Cache</dt>
        <dd>${m.cache ? describeCache(m.cache) : "–"}</dd>
        <dt>HD</dt>
        <dd>${this._hd.reason}</dd>
        <dt>HD failures</dt>
        <dd>${m.hdFailures ? `${m.hdFailures}× (last: ${m.lastHdFailure ?? "?"})` : "none"}</dd>
        <dt>Delivery</dt>
        <dd>
          ${m.delivery ?? (this._progressive ? "progressive" : "whole file first (WebKit)")}${this._playing?.file
            ? ` · ${this._playing.file} file`
            : ""}
        </dd>
        <dt>Player</dt>
        <dd>
          ${describePlayer(this._player)}
          <span class="modes" role="radiogroup" aria-label="Player">
            ${([
              ["auto", "MSE where possible"],
              ["file", "File player only"],
            ] as const).map(
              ([mode, label]) => html`<label class="option"
                ><input
                  type="radio"
                  name="player-mode"
                  .value=${mode}
                  .checked=${this._mode === mode}
                  @change=${() => {
                    this._setMode(mode);
                  }}
                /><span>${label}</span></label
              >`,
            )}
          </span>
        </dd>
        <dt>Pictures while dragging</dt>
        <dd>${describeScrub(m.scrub, this._scrubber?.unavailable === true, this._scrubView?.path)}</dd>
        <dt>Fell back to the file player</dt>
        <dd>${m.fallbacks ? `${m.fallbacks}× (last: ${m.lastFallback ?? "?"})` : "never"}</dd>
        <dt>Day</dt>
        <dd>
          ${this._day
            ? `${this._day.segments.length} recordings, ${this._day.events.length} events${this._day.complete ? ", final" : ""}${this._day.events_error ? `, event search failed (${this._day.events_error})` : ""}${this._refreshError ? `, last refresh failed (${this._refreshError})` : ""}`
            : "–"}
        </dd>
        </dl>
      </details>
    </div>`;
  }

  protected override render(): TemplateResult {
    // The day on screen: the one chosen, once read (a day being read shows no older one's).
    const day = this._dayFor === this._date ? this._day : undefined;
    const reading = this._loading && !day;
    const zone = this._zone;
    const admin = this.hass?.user?.is_admin === true;
    return html`<div class="page">
      <div class="board-head"><slot name="picker"></slot></div>
      <div class="picture">${this._renderPlayer(day, reading)}</div>
      <div class="side">
      <div class="deck">
        <div class="dayline">
          ${dayControl({
            date: this._date,
            today: this._today,
            open: this._calendarOpen,
            go: (date) => {
              this._goDay(date);
            },
            toggle: () => {
              this._calendarOpen = !this._calendarOpen;
            },
            panel: this._renderCalendar(),
          })}
          ${this._renderZoom()}
          ${clockFace(this._cursor !== undefined ? formatClock(this._cursor, zone, true) : undefined)}
        </div>
        ${this._renderStrip(day, reading || !day)}
      </div>
      <div class="column">
      <div class="notices">${this._renderNotices(reading)}</div>
      <section class="events" aria-labelledby="events-day">
        <div class="events-head">
          <h2 id="events-day">${dayTitle(this._date, this._today)}</h2>
          ${day
            ? html`<span class="muted">
                ${this._events.length < day.events.length ? `${String(this._events.length)} of ` : ""}${day.events.length}
                ${day.events.length === 1 ? "event" : "events"}
              </span>`
            : nothing}
          ${day && (this._only.size || (this._hideMotion && !this._only.has("MOTION")))
            ? html`<button class="text clear" @click=${() => {
                this._setFilters(new Set(), false);
              }}>Show every event</button>`
            : nothing}
        </div>
        ${day ? this._renderFilters() : nothing}
        <div class="list" @scroll=${scrolledUnder}>
          ${!day
            ? // Not "no events": none could be read yet.
              // (A day not read: the banner says it, once.)
              reading
              ? placeholderRows()
              : nothing
            : html`<rv-event-list
                .events=${this._events}
                .thumbs=${this._thumbs}
                .current=${this._cursor}
                .playing=${this._playing !== undefined}
                .paused=${this._player?.paused !== false}
                .starting=${this._pending}
                .timeZone=${zone}
                .now=${this._date === this._today ? day.now : undefined}
                .filtered=${this._events.length < day.events.length}
                @rv-show-all=${() => {
                  this._setFilters(new Set(), false);
                }}
                @rv-pick=${(e: CustomEvent<{ event: TimelineEvent }>) => {
                  this._timeline?.glide();
                  this._cursor = e.detail.event.start;
                  if (this._day) this._view = centreOn(this._view, e.detail.event.start, this._day);
                  void this.playAt(e.detail.event.start);
                  showPicture(this.renderRoot);
                }}
                @rv-thumbs-needed=${(e: CustomEvent<{ times: number[] }>) => void this._loadThumbs(e.detail.times)}
              ></rv-event-list>`}
          ${admin
            ? html`<button
                class="text debug-toggle"
                aria-expanded=${this._debugOpen ? "true" : "false"}
                aria-controls="debug"
                @click=${() => {
                  this._debugOpen = !this._debugOpen;
                  if (this._debugOpen) void this._loadCheck().catch(() => undefined);
                }}
              >Details and playback check${icon("chevronDown")}</button>`
            : nothing}
        </div>
      </section>
      </div>
      ${admin ? html`<div class="foot" id="debug" ?hidden=${!this._debugOpen}>${this._renderDebug()}</div>` : nothing}
      </div>
    </div>`;
  }

  /** An event opened from the list is no longer new for this user (as from the Timetable). */
  private _opened(event: TimelineEvent): void {
    const day = this._day;
    if (!event.new || !day || !this.hass) return;
    this._day = { ...day, events: day.events.map((e) => (e.start === event.start ? { ...e, new: false } : e)) };
    markEventSeen(this.hass, this.deviceId, event.start).catch(() => undefined);
  }

  /** The chosen event's picture and what it is ("20:58 Person · Doorbell · 1:25"), else the time chosen. */
  private _poster(): PlayerPoster | undefined {
    const at = this._cursor;
    if (at === undefined || !this._day) return undefined;
    const event = this._events.find((e) => at >= e.start && at < e.end);
    if (event) {
      const clock = formatClock(event.start, this._zone, true).slice(0, -3);
      return {
        url: this._thumbs.get(event.start),
        caption: `${clock} ${eventLabel(event.types)} · ${formatLength(event.end - event.start)}`,
      };
    }
    return this._day.segments.length ? { caption: formatClock(at, this._zone, true) } : undefined;
  }

  /** A start that failed, asked again: from where it was asked. */
  private async _retryStart(): Promise<void> {
    if (this._cursor !== undefined) await this.playAt(this._cursor);
  }

  /** What the board says in place of the picture, if anything: a day being read, a start that failed, a day not read, nothing recorded. */
  private _boardMessage(day: TimelineDay | undefined, reading: boolean): Explained | undefined {
    // The day in the day control's words: today, yesterday, else its date.
    if (reading) return readingDay(dayTitle(this._date, this._today));
    // Why, and what to do, is the banner's (said once): the board's short title.
    if (this._playFailure) return startFailed();
    if (!day) return this._error ? dayNotRead() : undefined;
    return day.segments.length ? undefined : nothingRecorded(dayTitle(this._date, this._today));
  }

  /** Where to go from a day with nothing recorded: "Show yesterday", "Show Mon, Oct 26". */
  private _earlierAction(): { label: string; go: () => void } | undefined {
    const earlier = this._earlier;
    if (earlier?.for !== this._date) return undefined;
    const title = dayTitle(earlier.date, this._today);
    return {
      label: `Show ${title === "Yesterday" ? "yesterday" : title}`,
      go: () => {
        this._goDay(earlier.date);
      },
    };
  }

  private _renderPlayer(day: TimelineDay | undefined, reading: boolean): TemplateResult {
    return html`<rv-player
      .rate=${this._rate}
      .note=${this._note}
      .message=${this._boardMessage(day, reading)}
      .action=${day && !day.segments.length && !this._playFailure ? this._earlierAction() : undefined}
      .cameraName=${this.cameraName}
      .number=${this.number}
      .ratio=${this.ratio}
      .poster=${day ? this._poster() : undefined}
      .starting=${this._pending}
      @rv-play-request=${() => {
        if (this._cursor !== undefined) void this.playAt(this._cursor);
      }}
      @rv-paused=${() => {
        this.requestUpdate(); // the transport's Play says it
      }}
      @rv-full=${(e: CustomEvent<{ full: boolean }>) => {
        this._behindFull(e.detail.full);
      }}
      @rv-first-frame=${(e: CustomEvent<FirstFrameDetail>) => {
        this._pending = false;
        // A recording not fetched yet has no media info: MSE read it from the first bytes.
        const codec = this._metrics.codec ?? videoCodec(this._player?.mseStats?.mime);
        this._metrics = { ...this._metrics, firstFrameMs: e.detail.ms, codec };
        this._resumeThumbs();
        this._clearScrubPicture();
        this._preloadNow();
      }}
      @rv-advanced=${(e: CustomEvent<AdvanceDetail>) => {
        this._onAdvanced(e.detail);
      }}
      @rv-ended=${(e: CustomEvent<{ segmentId?: string }>) => {
        this._onEnded(e.detail.segmentId);
      }}
      @rv-time=${(e: CustomEvent<TimeDetail>) => {
        this._onTime(e.detail.time);
      }}
      @rv-player-error=${(e: CustomEvent<PlayerErrorDetail>) => {
        this._onPlayerError(e.detail);
      }}
      @rv-pip=${() => {
        this.requestUpdate(); // the toolbar's button shows it
      }}
    >
      <rv-scrub-picture
        slot="over"
        .picture=${this._scrubPicture}
        .pointer=${this._cursor}
        .timeZone=${this._zone}
      ></rv-scrub-picture>
      ${this._renderHover()}
      ${this._renderRail()}
    </rv-player>`;
  }

  static override styles = [
    sharedStyles,
    dayControlStyles,
    playbackFrameStyles,
    css`
      /* The day line: the day, then the zoom and the clock at the right. One
         40 px row (44 when narrow) that never wraps. */
      .dayline {
        display: flex;
        align-items: center;
        gap: 14px;
        height: 40px;
      }
      .clock {
        margin-left: auto;
        font-family: var(--rv-font-cond);
        font-size: 28px;
        font-weight: 600;
        line-height: 1;
        font-variant-numeric: tabular-nums;
        white-space: nowrap;
      }
      .zoom {
        display: flex;
        align-items: center;
        margin-left: auto;
      }
      .zoom + .clock {
        margin-left: 0;
      }
      .zoom button {
        display: grid;
        place-items: center;
        width: 40px;
        height: 40px;
        min-height: 0;
        padding: 0;
        border: 0;
        background: none;
        color: var(--rv-text);
        transition: background-color 0.15s;
      }
      .zoom button svg {
        width: 20px;
        height: 20px;
      }
      @media (hover: hover) {
        .zoom button:hover:not(:disabled) {
          background: var(--rv-ground-2);
        }
      }
      .zoom button:active:not(:disabled) {
        background: var(--rv-ground-2);
      }
      .zoom button:disabled {
        color: var(--rv-muted);
        opacity: 0.45;
      }
      .zoom .span {
        min-width: 44px;
        font-family: var(--rv-font-cond);
        font-size: 13px;
        font-weight: 600;
        text-align: center;
        font-variant-numeric: tabular-nums;
        color: var(--rv-muted);
      }
      @media (prefers-reduced-motion: reduce) {
        .zoom button {
          transition: none;
        }
      }
      /* The timeline narrow (576 px or less): its own column of zoom buttons. */
      @container (max-width: 624px) {
        .dayline .zoom {
          display: none;
        }
        .dayline .clock {
          margin-left: auto;
        }
      }
      /* A short window, two columns: the timeline compact on top, then one row
         of the day, the transport, the zoom and the clock (layout.ts), all
         compact: 8 px gaps, the speed and the quality squares together, the clock at
         22 px, the zoom without its span (the strip's hours say it) and its
         buttons 36 wide, the day's button tighter. 640 px in all; where even
         that does not fit, the clock (and the zoom) wrap to a row of
         their own at the right rather than cover the transport. */
      @media (min-height: 481px) and (max-height: 760px) {
        @container rv-page ${TWO_COLUMNS} {
          .deck {
            flex-flow: row wrap;
            justify-content: flex-end;
            align-items: center;
            gap: 8px;
            padding: 8px 24px 14px;
          }
          .deck > * {
            flex: 0 0 100%;
          }
          .dayline {
            display: contents;
          }
          .timeline-wrap {
            order: 1;
            --rv-strip-short: 1;
          }
          .day-nav {
            flex: none;
            order: 2;
          }
          /* The transport's own row at its narrowest: Previous, Play, Next,
             the speed, the quality, More (its container has no width of its own). */
          .deck > .transport {
            flex: 1 0 ${unsafeCSS(SHORT_TRANSPORT_PX)}px;
            order: 2;
          }
          .deck .toolbar {
            gap: 8px;
          }
          /* Not a small phone's tighter transport (its query asks the same width). */
          .deck .toolbar .group {
            gap: 8px;
          }
          .deck .toolbar button.play {
            width: 56px;
          }
          /* Where the speed is a square, the quality is one too. */
          @container transport (max-width: 640px) {
            .toolbar .quality {
              display: none;
            }
            .toolbar .quality-cycle {
              display: grid;
              font-family: var(--rv-font-cond);
              font-size: 15px;
              font-weight: 600;
            }
          }
          .dayline .zoom {
            flex: none;
            order: 3;
            margin-left: 0;
          }
          .dayline .zoom .span {
            display: none;
          }
          .dayline .zoom button {
            width: 36px;
          }
          .day-nav .pick {
            padding: 0 4px 0 8px;
          }
          .dayline .clock {
            flex: none;
            order: 3;
            margin-left: 0;
            font-size: 22px;
          }
        }
      }
      .timeline-wrap {
        position: relative;
      }
      /* The rail's controls (in the player, full screen): on ink. */
      .rail-controls {
        display: flex;
        align-items: center;
        gap: 8px;
      }
      .rail-controls button {
        display: grid;
        place-items: center;
        width: 40px;
        height: 40px;
        min-height: 0;
        padding: 0;
        border: 0;
        background: transparent;
        color: var(--rv-on-board);
      }
      .rail-controls button:disabled {
        opacity: 0.45;
      }
      .rail-controls button:focus-visible {
        outline: 2px solid var(--rv-on-board);
        outline-offset: 2px;
      }
      .rail-controls button.play {
        width: 56px;
        background: var(--rv-on-board);
        color: var(--rv-board);
      }
      @media (hover: hover) {
        .rail-controls button:hover:not(:disabled) {
          background: var(--rv-board-button-hover);
        }
        .rail-controls button.play:hover:not(:disabled) {
          background: var(--rv-on-board);
          opacity: 0.88;
        }
      }
      .rail-controls .clock {
        margin-left: 6px;
        font-size: 22px;
      }
      .clock.blank {
        color: var(--rv-muted);
      }
      /* A banner's Try again: outlined, 40 px (44 in a narrow container, below). */
      .problem .retry {
        min-height: 40px;
      }
      .rail-controls .clock.blank {
        color: var(--rv-on-board-muted);
      }
      /* A day being read: the transport at rest. */
      .transport.resting {
        opacity: 0.45;
      }
      /* The picture under the timeline's pointer: on ink, at the picture's bottom left. */
      .hover-thumb {
        inset: auto auto 8px 8px;
        z-index: 2;
        width: 160px;
        border: 2px solid var(--rv-board);
        background: var(--rv-board);
        pointer-events: none;
      }
      .hover-thumb img {
        display: block;
        width: 100%;
        aspect-ratio: var(--ratio, 16 / 9);
        object-fit: cover;
      }
      /* The transport: one row that never wraps nor changes height. Its own
         container: what fits decides how the speeds and the actions show. */
      .toolbar {
        position: relative;
        container: transport / inline-size;
        display: flex;
        align-items: center;
        gap: 14px;
        height: 40px;
      }
      /* 40 px; a finger's 44 in a narrow container (set on the toolbar below:
         its own buttons would ask the transport's width, not the page's). */
      .toolbar button,
      .toolbar .action {
        min-height: 0;
        height: var(--rv-transport-h, 40px);
        box-sizing: border-box;
      }
      .toolbar .group {
        display: flex;
        align-items: center;
        gap: 8px;
      }
      .square {
        width: var(--rv-transport-h, 40px);
        padding: 0;
        display: grid;
        place-items: center;
      }
      .toolbar button.play {
        width: 56px;
        padding: 0;
        display: grid;
        place-items: center;
      }
      .toolbar button.play[aria-busy="true"] svg {
        opacity: 0.6;
      }
      /* Previous and next event: bare icons, a fill when pointed at or pressed. */
      .toolbar .bare {
        border-color: transparent;
        background: transparent;
      }
      .toolbar .bare:active:not(:disabled) {
        background: var(--rv-ground-2);
      }
      /* The speeds and the quality: as tabs, the one chosen in ink with an
         ink rule under it, the others muted. */
      .seg {
        position: relative;
        display: flex;
        flex: none;
      }
      .seg button {
        min-width: 44px;
        padding: 0 8px;
        border: 0;
        border-radius: 0;
        background: transparent;
        color: var(--rv-muted);
        box-shadow: inset 0 -3px 0 transparent;
        font-family: var(--rv-font-cond);
        font-size: 15px;
        font-weight: 600;
        font-variant-numeric: tabular-nums;
      }
      .seg button[aria-checked="true"],
      .seg button[aria-pressed="true"] {
        color: var(--rv-text);
        box-shadow: inset 0 -3px 0 var(--rv-text);
      }
      .seg button:disabled {
        opacity: 0.45;
      }
      .seg button:focus-visible {
        outline-offset: -2px;
      }
      /* A hairline between the groups (the speeds, the quality, the actions). */
      .seg::before,
      .secondary::before {
        content: "";
        position: absolute;
        left: -8px;
        top: 8px;
        bottom: 8px;
        width: 1px;
        background: var(--rv-rule);
      }
      .speed {
        margin-left: auto;
      }
      .speed-cycle {
        display: none;
        margin-left: auto;
        font-family: var(--rv-font-cond);
        font-size: 15px;
        font-weight: 600;
      }
      .more,
      .quality-cycle {
        display: none;
      }
      /* What a recording playing allows: quiet, always there, dimmed until then. */
      .secondary {
        position: relative;
        display: flex;
        align-items: center;
        gap: 4px;
      }
      /* A disabled button and the link that replaces it: the same box (no shift). */
      .action {
        display: inline-flex;
        align-items: center;
        box-sizing: border-box;
        gap: 8px;
        padding: 0 8px;
        border: 1px solid transparent;
        border-radius: 2px;
        background: transparent;
        color: var(--rv-text);
        font-size: 15px;
        font-weight: 500;
        white-space: nowrap;
        text-decoration: none;
      }
      @media (hover: hover) {
        a.action:hover {
          text-decoration: underline;
        }
      }
      .action:disabled {
        opacity: 0.45;
      }
      .action svg {
        flex: none;
        width: 20px;
        height: 20px;
      }
      .action[aria-pressed="true"] {
        background: var(--rv-text);
        color: var(--rv-ground);
      }
      .saved-status {
        display: contents;
      }
      /* Not room for the actions' words: their icons, titled. */
      @container transport (max-width: 1000px) {
        .action {
          width: 40px;
          padding: 0;
          justify-content: center;
        }
        .action .text {
          display: none;
        }
      }
      /* A phone (and a narrow panel or a short window): the speeds one square
         that cycles, the actions behind "More". 640: the full row needs about
         630 px. The squares are bare, as Previous and Next are: only Play is
         filled, only the day button outlined. Their height is the row's (40
         px; 44 in a narrow container). */
      @container transport (max-width: 640px) {
        .speed {
          display: none;
        }
        .speed-cycle,
        .more {
          display: grid;
        }
        .seg::before,
        .secondary::before {
          display: none;
        }
        .secondary {
          display: none;
          position: absolute;
          right: 0;
          top: calc(100% + 4px);
          z-index: 4;
          flex-direction: column;
          align-items: stretch;
          gap: 0;
          padding: 4px;
          background: var(--rv-ground);
          border: 1px solid var(--rv-rule-strong);
        }
        .more-open .secondary {
          display: flex;
        }
        .secondary .action {
          width: auto;
          padding: 0 14px 0 8px;
          justify-content: flex-start;
        }
        .secondary .action .text {
          display: inline;
        }
        /* Neither square gives way to the others. */
        .speed-cycle,
        .more,
        .quality-cycle {
          flex: none;
        }
      }
      .toolbar .speed-cycle,
      .toolbar .quality-cycle,
      .toolbar .more {
        border-color: transparent;
        background: transparent;
      }
      .toolbar .more[aria-expanded="true"],
      .toolbar .speed-cycle:active:not(:disabled),
      .toolbar .quality-cycle:active:not(:disabled),
      .toolbar .more:active {
        background: var(--rv-ground-2);
      }
      @media (hover: hover) {
        .toolbar .bare:hover:not(:disabled),
        .toolbar .speed-cycle:hover:not(:disabled),
        .toolbar .quality-cycle:hover:not(:disabled),
        .toolbar .more:hover {
          background: var(--rv-ground-2);
        }
      }
      /* Two columns: the deck sits at the window's foot, so "More" opens
         upward, over the picture (as the calendar does); one column, and a
         phone held sideways, downward. Opening it never grows the page. */
      @media (min-height: 481px) {
        @container rv-page ${TWO_COLUMNS} {
          /* Only as the menu: in the row itself it would move up onto the timeline. */
          @container transport (max-width: 640px) {
            .toolbar .secondary {
              top: auto;
              bottom: calc(100% + 4px);
            }
          }
        }
      }
      /* A small phone (360, 375): tighter gaps, and Play as square as the rest. */
      @container transport (max-width: 360px) {
        .toolbar .group {
          gap: 4px;
        }
        .toolbar button.play {
          width: 44px;
        }
      }
      /* The smallest (320): the quality is one square too. */
      @container transport (max-width: 330px) {
        .quality {
          display: none;
        }
        .quality-cycle {
          display: grid;
          font-family: var(--rv-font-cond);
          font-size: 15px;
          font-weight: 600;
        }
      }
      /* The filters: one row that scrolls sideways, fading where it is cut
         (one column); in the events column, they wrap. */
      .filters {
        display: flex;
        flex-wrap: nowrap;
        align-items: center;
        gap: 8px;
        overflow-x: auto;
        scrollbar-width: none;
        /* Room for a chip's focus ring inside the scrolling row. */
        padding: 4px;
        margin: -4px;
      }
      .filters.cut {
        mask-image: linear-gradient(to right, var(--rv-text) calc(100% - 40px), transparent);
      }
      .filters.cut-start {
        mask-image: linear-gradient(to right, transparent, var(--rv-text) 40px);
      }
      .filters.cut.cut-start {
        mask-image: linear-gradient(to right, transparent, var(--rv-text) 40px, var(--rv-text) calc(100% - 40px), transparent);
      }
      /* Room at the row's end, inside the scroller, for the last chip's ring. */
      .filters::after {
        content: "";
        flex: none;
        width: 10px;
      }
      /* In the events column: the chips on a grid, three across where they
         fit (six make two even rows), filling from the left; the group keeps
         its name ("What was detected") without the visible label. */
      @container ${TWO_COLUMNS} {
        .filters {
          display: grid;
          /* Three across; two where a third would cut the words (a 320 px column). */
          grid-template-columns: repeat(auto-fill, minmax(max(112px, calc((100% - 16px) / 3)), 1fr));
          overflow-x: visible;
        }
        .filters .label {
          display: none;
        }
        .filters .chip {
          min-width: 0;
          padding: 0 8px;
        }
        .filters .chip.plain {
          grid-column: span 2;
        }
        .filters.cut,
        .filters.cut-start {
          mask-image: none;
        }
        .filters::after {
          display: none;
        }
      }
      .filters .label {
        flex: none;
        color: var(--rv-muted);
        font-size: 13px;
        font-weight: 500;
      }
      .chip {
        flex: none;
        display: inline-flex;
        align-items: center;
        gap: 8px;
        min-height: 34px;
        padding: 0 14px 0 8px;
        border: 1px solid var(--rv-rule);
        font-size: 15px;
        font-weight: 500;
        white-space: nowrap;
        transition: background-color 0.15s;
      }
      @media (prefers-reduced-motion: reduce) {
        .chip {
          transition: none;
        }
      }
      .chip svg {
        width: 18px;
        height: 18px;
      }
      /* Counts in the condensed face, as every number is. */
      .chip .count {
        color: var(--rv-muted);
        font-family: var(--rv-font-cond);
        font-weight: 600;
        font-variant-numeric: tabular-nums;
      }
      .chip[aria-pressed="true"] {
        background: var(--rv-text);
        border-color: var(--rv-text);
        color: var(--rv-ground);
      }
      .chip[aria-pressed="true"] .count {
        color: inherit;
        opacity: 0.75;
      }
      @media (hover: hover) {
        .chip[aria-pressed="true"]:hover {
          background: var(--rv-text);
        }
      }
      .chip.plain {
        padding: 0 14px;
      }
      .clear {
        flex: none;
        white-space: nowrap;
      }
      .debug dl {
        font-size: 13px;
      }
      .setups {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
        gap: 4px 14px;
      }
      .modes {
        display: flex;
        flex-wrap: wrap;
        gap: 4px 14px;
        margin-top: 4px;
      }
      .tech {
        margin-top: 14px;
      }
      .check {
        display: flex;
        flex-direction: column;
        gap: 14px;
        margin-top: 8px;
        padding-top: 14px;
        border-top: 2px solid var(--rv-rule-strong);
      }
      .check h3 {
        margin: 0;
        font-family: var(--rv-font-cond);
        font-size: 22px;
        font-weight: 600;
      }
      .check p {
        margin: 0;
      }
      .check .support > .actions {
        margin: 4px 0 8px;
      }
      .reports {
        list-style: none;
        margin: 0;
        padding: 0;
        border-top: 1px solid var(--rv-rule);
      }
      .reports li {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 4px 14px;
        padding: 8px 0;
        border-bottom: 1px solid var(--rv-rule);
      }
      .reports .when {
        flex: 1;
        min-width: 14em;
        font-size: 15px;
      }
      /* Narrow (a phone): after the rules above, which it overrides. */
      @container (max-width: 600px) {
        .dayline {
          height: 44px;
          gap: 8px;
        }
        .clock {
          font-size: 22px;
        }
        .hover-thumb {
          width: 112px;
        }
        .filters .chip {
          min-height: 44px;
        }
        /* Every other control a finger's size: the admin's disclosures, options
           and buttons, a banner's actions, the list's "Show every event". */
        .foot summary,
        .foot .option,
        .foot button,
        .problem button,
        .problem .retry,
        .problem summary,
        .events .clear {
          min-height: 44px;
        }
        .problem summary {
          min-width: 44px;
        }
        /* More help on a row of its own: flush left, 8 px under the words. */
        .problem .help-link {
          display: flex;
          width: fit-content;
          min-height: 44px;
          margin: 8px 0 0;
        }
        .problem .acts .help-link {
          margin: 0;
        }
        /* The transport (asked on the toolbar: its buttons would ask the
           transport's own width): every control a finger's size. */
        .deck .toolbar {
          --rv-transport-h: 44px;
          gap: 8px;
          height: 44px;
        }
      }
      /* A small phone: the transport's own gaps (a row 360 px or less wide). */
      @container (max-width: 388px) {
        .deck .toolbar {
          gap: 4px;
        }
      }
      /* The smallest phones: the clock drops its seconds before anything else gives way. */
      @container (max-width: 359px) {
        .clock .sec {
          display: none;
        }
      }
    `,
  ];
}

const sleep = (ms: number): Promise<void> =>
  new Promise((resolve) => {
    setTimeout(resolve, ms);
  });

const megabytes = (bytes: number): string => `${Math.round(bytes / 1_000_000)} MB`;

/** The video codec of an MSE type ('video/mp4; codecs="avc1.640033,mp4a.40.2"'). */
export function videoCodec(mime: string | undefined): string | null {
  return /codecs="?([^",]+)/.exec(mime ?? "")?.[1] ?? null;
}

/** The debug panel's player line: MSE with its buffer, or the file player. */
export function describePlayer(player: RvPlayer | null): string {
  const stats = player?.mseStats;
  if (!stats) return player?.current ? "file player" : "–";
  const parts = [
    stats.api,
    stats.mime.replace(/^video\/mp4; codecs=/, ""),
    `${stats.windows} windows, ${(stats.bytes / 1_000_000).toFixed(1)} MB${stats.lastWaitMs === undefined ? "" : `, last in ${Math.round(stats.lastWaitMs)} ms`}`,
    `${Math.round(stats.ahead)} s ahead, ${Math.round(stats.behind)} s behind`,
    `${stats.trims} trims`,
    // The device's cut, or the recording's download.
    `from ${stats.source === "cut" ? "Reolink protocol cut" : "download"}` +
      (stats.switches ? ` (${stats.switches} source switches)` : ""),
  ];
  // ManagedMediaSource asked for a pause; the last play() refused.
  if (stats.streaming === false) parts.push("the browser asked to pause fetching");
  // A video that stood still, nudged on.
  if (stats.nudges) parts.push(`nudged on ${String(stats.nudges)}×`);
  const refusal = player.lastRefusal;
  if (refusal) parts.push(`play() last refused: ${refusal.text}`);
  return parts.join(" · ");
}

/**
 * The debug panel's line on pictures from the server while dragging: how
 * this browser paints them, then what a drag showed.
 */
export function describeScrub(scrub: Metrics["scrub"], unavailable: boolean, path: PaintPath | undefined): string {
  if (path?.how === "none") return `not here: ${path.why ?? "no way to paint them"}`;
  const how = path ? `painted with ${path.how}${path.why ? ` (${path.why})` : ""} · ` : "";
  if (unavailable) return `${how}the scrub session could not open: the buffer only`;
  // The MSE painter's last failure (Chrome on plain HTTP can show none).
  const failure = path?.failure ? ` · last picture not shown: ${path.failure}` : "";
  if (!scrub) return `${how}none yet${failure}`;
  const counts = `${String(scrub.shown)} shown of ${String(scrub.asked)} asked${scrub.missed ? `, ${String(scrub.missed)} missed` : ""}`;
  return `${how}${scrub.last ? `${counts} (last: ${scrub.last})` : counts}${failure}`;
}

/** How the last recording was delivered, for the debug panel. */
export function deliveryOf(progressive: boolean, browserProgressive: boolean, cached: boolean): string {
  if (cached) return "cached file (Range)";
  if (progressive) return "progressive";
  return browserProgressive ? "whole file first (to seek)" : "whole file first (WebKit)";
}

/** The debug panel's one-line cache state. */
export function describeCache(cache: CacheStatus): string {
  const mb = `${(cache.bytes / 1_000_000).toFixed(1)} MB`;
  const fromDoorbell = describeSdCut(cache);
  const doorbell = fromDoorbell ? ` · ${fromDoorbell}` : "";
  if (cache.error) return `failed: ${cache.error}${doorbell}`;
  // The download stopped where the cut begins (the cut has the rest).
  const stopped = typeof cache.stopped_ms === "number" ? `copied to ${(cache.stopped_ms / 60_000).toFixed(1)} min (${mb})` : undefined;
  const state = cache.complete ? `cached (${mb})` : (stopped ?? `filling (${mb} so far)`);
  if (fromDoorbell) return `${state}${doorbell}`;
  // A deep start served by the device's cut, or why none did.
  if (typeof cache.cut_error === "string") return `${state} · Reolink protocol cut not used: ${cache.cut_error}`;
  const cut = cache.cut as { first_fragment_ms?: number; login?: string; error?: string | null } | undefined;
  if (!cut) return state;
  const first =
    typeof cut.first_fragment_ms === "number" ? `first fragment ${Math.round(cut.first_fragment_ms)} ms` : "no fragment";
  const login = cut.login === "new" ? ", new login" : cut.login ? ", shared login" : "";
  return `${state} · Reolink protocol cut: ${cut.error ? `failed (${cut.error})` : `${first}${login}`}`;
}

/**
 * What the note under the player says while a recording played by cut has
 * not started: the camera sends one recording at a time.
 */
export function doorbellNote(cache: CacheStatus): string | undefined {
  if (cache.cut_waiting === true) return "Waiting for the doorbell to finish sending another recording…";
  const cut = cache.sd_cut as { media_s?: number | null; length_s?: number | null } | undefined;
  if (!cut) return undefined;
  if (typeof cut.media_s !== "number") return "Asking the doorbell for this recording…";
  const of = typeof cut.length_s === "number" ? ` of ${String(Math.round(cut.length_s))}` : "";
  return `Fetching the recording from the doorbell: ${String(Math.round(cut.media_s))}${of} s`;
}

/** A battery doorbell's recording fetched as cuts over HA's session. */
function describeSdCut(cache: CacheStatus): string | undefined {
  const cut = cache.sd_cut as
    | {
        first_chunk_ms?: number | null;
        first_fragment_ms?: number;
        media_s?: number | null;
        length_s?: number | null;
        spans?: number;
        codec?: string | null;
      }
    | undefined;
  if (!cut) return cache.cut_waiting === true ? "from the doorbell: waiting while it sends another recording" : undefined;
  const parts = [
    typeof cut.first_fragment_ms === "number"
      ? `first fragment ${String(Math.round(cut.first_fragment_ms))} ms`
      : typeof cut.first_chunk_ms === "number"
        ? `first bytes ${String(Math.round(cut.first_chunk_ms))} ms`
        : "nothing yet",
  ];
  if (typeof cut.media_s === "number") {
    const of = typeof cut.length_s === "number" ? ` of ${String(Math.round(cut.length_s))}` : "";
    parts.push(`${String(Math.round(cut.media_s))}${of} s`);
  }
  if (typeof cut.spans === "number" && cut.spans > 1) parts.push(`${String(cut.spans)} tries`);
  // Behind another recording of the camera (one at a time comes from it).
  if (typeof cache.cut_wait_ms === "number" && cache.cut_wait_ms >= 1000) {
    parts.push(`waited ${String(Math.round(cache.cut_wait_ms / 1000))} s for another recording`);
  }
  if (cut.codec) parts.push(cut.codec === "h265" ? "H.265" : "H.264");
  return `from the doorbell: ${parts.join(", ")}`;
}

function rememberedSetup(): string {
  try {
    const saved = window.localStorage.getItem(CHECK_SETUP_KEY);
    if (saved && (SETUPS as readonly string[]).includes(saved)) return saved;
  } catch {
    // No storage: guess from the browser.
  }
  return checkSetup(navigator.userAgent);
}

function rememberedMode(): PlayerMode {
  try {
    return window.localStorage.getItem(PLAYER_MODE_KEY) === "file" ? "file" : "auto";
  } catch {
    return "auto";
  }
}

function rememberMode(mode: PlayerMode): void {
  try {
    window.localStorage.setItem(PLAYER_MODE_KEY, mode);
  } catch {
    // Not remembered.
  }
}

function rememberSetup(setup: string): void {
  try {
    window.localStorage.setItem(CHECK_SETUP_KEY, setup);
  } catch {
    // Not remembered.
  }
}

/** The position clock: its seconds go first when the day line is short of room. */
function clockFace(time: string | undefined): TemplateResult {
  // No time yet: its place held, muted (a time to come, not one).
  const shown = time ?? "--:--:--";
  return html`<span class="clock ${time === undefined ? "blank" : ""}"
    >${shown.slice(0, -3)}<span class="sec">${shown.slice(-3)}</span></span
  >`;
}

/** "0.5×", "1×". */
export function rateLabel(rate: number): string {
  return `${String(rate)}×`;
}

if (!customElements.get("rv-playback")) {
  customElements.define("rv-playback", RvPlayback);
}

declare global {
  interface HTMLElementTagNameMap {
    "rv-playback": RvPlayback;
  }
}

/** Which event of which recording and stream a save is of. */
export function saveKey(playing: Pick<PlaybackUrl, "segment_id" | "stream">, event: Pick<TimelineEvent, "start">): string {
  return `${playing.segment_id}|${playing.stream}|${event.start}`;
}

/** A clip's size, as a person reads it: "2.4 MB", "830 KB". */
export function clipSize(bytes: number): string {
  if (bytes < 1_000_000) return `${Math.max(1, Math.round(bytes / 1000))} KB`;
  return `${(bytes / 1_000_000).toFixed(1)} MB`;
}

/** Start a download of `url` as `name`, as a click on a link to it would. */
function download(root: HTMLElement | DocumentFragment, url: string, name: string): void {
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.hidden = true;
  root.appendChild(link);
  link.click();
  link.remove();
}
