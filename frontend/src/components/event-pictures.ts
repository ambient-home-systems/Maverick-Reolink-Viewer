import { LitElement, css, html, nothing, type PropertyValues, type TemplateResult } from "lit";

import { fetchThumbnailUrls, fetchTimelineDay, fetchTimelineDays, markEventSeen, toError } from "../api";
import { icon } from "../icons";
import type { Explained } from "../live/explain";
import "../playback/calendar";
import "../playback/event-list";
import { dayNotRead } from "../playback/explain";
import { followWindow, placeholderRows, playbackFrame, scrolledUnder, showPicture } from "../playback/frame";
import { dateIn, firstDayOfWeek, formatClock } from "../playback/time";
import { TWO_COLUMNS } from "../playback/layout";
import { boardChromeStyles, boardNumberStyles, sharedStyles } from "../styles";
import type { HomeAssistant, TimelineDay, TimelineEvent } from "../types";
import { CalendarPanel, dayControl, dayControlStyles, dayTitle } from "./day-control";
import { eventLabel, formatLength } from "./timetable";

/** One picture every this long through an event. */
export const PICTURE_STEP_MS = 5_000;
/** At most this many pictures of one event. */
export const MAX_PICTURES = 15;
/** The thumbnail bucket the pictures are asked in (s): one per step. */
const PICTURE_BUCKET_S = 5;
/** Playing the pictures shows each this long. */
export const PLAY_STEP_MS = 1_000;
/** The thumbnail bucket of the list's pictures (s), as Playback's. */
const ROW_BUCKET_S = 10;
/**
 * Its deck's height: 14 + the day line 40 + 8 + the steps 40 + 8 + the note
 * (its heading and two lines, 56) + 20; in a short window the day, the steps
 * and the clock one row: 8 + 40 + 8 + 56 + 14.
 */

/** The times to show an event at: its start, then every step to its end, at most MAX_PICTURES. */
export function pictureTimes(event: Pick<TimelineEvent, "start" | "end">): number[] {
  const steps = Math.floor(Math.max(0, event.end - event.start) / PICTURE_STEP_MS) + 1;
  return Array.from({ length: Math.min(MAX_PICTURES, steps) }, (_, i) => event.start + i * PICTURE_STEP_MS);
}

/**
 * The event to open for a time: the one it falls in, else the last that began
 * before it, else the first of the day; with no time, the newest.
 */
export function eventAt(events: readonly TimelineEvent[], at: number | undefined): TimelineEvent | undefined {
  if (!events.length) return undefined;
  if (at === undefined) return events.reduce((a, b) => (b.start > a.start ? b : a));
  const within = events.find((e) => e.start <= at && at <= e.end);
  if (within) return within;
  const before = events.filter((e) => e.start <= at);
  return before.length ? before.reduce((a, b) => (b.start > a.start ? b : a)) : events[0];
}

type PictureState = "loading" | "shown" | "missing";

/**
 * The Playback tab of a camera whose recordings are kept where Reolink Viewer
 * cannot play them (the battery Doorbell's SD card), in Playback's frame: the
 * board holds the opened event's pictures (the camera's past pictures, every
 * 5 s through it) in place of the video, with what it is as its caption; the
 * deck the day control and the pictures' steps; beside or under them the
 * day's events, from its event search, as Playback's rows. The picker comes in
 * the "picker" slot, as Playback's does.
 */
export class RvEventPictures extends LitElement {
  static override properties = {
    hass: { attribute: false },
    deviceId: { attribute: false },
    cameraName: { attribute: false },
    number: { attribute: false },
    ratio: { attribute: false },
    at: { attribute: false },
    _natural: { state: true },
    _date: { state: true },
    _day: { state: true },
    _error: { state: true },
    _selected: { state: true },
    _urls: { state: true },
    _index: { state: true },
    _picture: { state: true },
    _playing: { state: true },
    _thumbs: { state: true },
    _calendarOpen: { state: true },
    _month: { state: true },
    _monthDays: { state: true },
    _monthLoading: { state: true },
  };

  declare hass: HomeAssistant | undefined;
  declare deviceId: string;
  declare cameraName: string;
  /** The camera's number on the board, as Live's. */
  declare number: number | undefined;
  /** The camera's picture shape, as the Live board knows it (the frame takes it). */
  declare ratio: number | undefined;
  /** The first picture's shape, when the board does not know the camera's. */
  declare _natural: number | undefined;
  /** A time to open (an event opened from the timetable). */
  declare at: number | undefined;
  /** The day shown (camera-local, as the timeline's). */
  declare _date: string | undefined;
  declare _day: TimelineDay | undefined;
  declare _error: string | undefined;
  /** The event open: its start. */
  declare _selected: number | undefined;
  /** Its pictures' signed URLs, in order. */
  declare _urls: string[];
  declare _index: number;
  declare _picture: PictureState;
  declare _playing: boolean;
  /** The rows' pictures, by event start. */
  declare _thumbs: ReadonlyMap<number, string>;
  declare _calendarOpen: boolean;
  declare _month: { year: number; month: number } | undefined;
  declare _monthDays: ReadonlySet<number>;
  declare _monthLoading: boolean;

  private _loadSeq = 0;
  private _picturesSeq = 0;
  private _monthSeq = 0;
  private _thumbsAsked = new Set<number>();
  private _timer: ReturnType<typeof setInterval> | undefined;
  /** Stops the events column following the window. */
  private _unfollow: (() => void) | undefined;
  /** The calendar's panel: closed by a press outside or Escape; the keyboard in and out. */
  private readonly _panel = new CalendarPanel();

  constructor() {
    super();
    this.deviceId = "";
    this.cameraName = "";
    this._urls = [];
    this._index = 0;
    this._picture = "loading";
    this._playing = false;
    this._thumbs = new Map();
    this._calendarOpen = false;
    this._monthDays = new Set();
    this._monthLoading = false;
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this._unfollow = followWindow(this);
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this._unfollow?.();
    this._unfollow = undefined;
    this._panel.stop();
    this._stop();
  }

  protected override updated(changed: PropertyValues<this>): void {
    if (changed.has("_calendarOpen")) {
      this._panel.follow(this.renderRoot.querySelector(".day-nav"), this._calendarOpen, () => {
        this._calendarOpen = false;
      });
    }
  }

  private get _zone(): string | undefined {
    return this.hass?.config?.time_zone;
  }

  private get _today(): string {
    return dateIn(Date.now(), this._zone);
  }

  protected override willUpdate(changed: PropertyValues<this>): void {
    if (!this.hass || !this.deviceId) return;
    // The day of the time opened (else today): once hass is there, and again
    // when another event or camera is opened.
    if (changed.has("at") || changed.has("deviceId") || this._date === undefined) {
      const date = dateIn(this.at ?? Date.now(), this._zone);
      this._date = date;
      void this._load(date, this.at);
    }
  }

  private async _load(date: string, at: number | undefined): Promise<void> {
    const hass = this.hass;
    if (!hass) return;
    const seq = ++this._loadSeq;
    this._stop();
    this._day = undefined;
    this._error = undefined;
    this._selected = undefined;
    this._urls = [];
    this._thumbs = new Map();
    this._thumbsAsked = new Set();
    try {
      const day = await fetchTimelineDay(hass, this.deviceId, date);
      if (seq !== this._loadSeq) return;
      this._day = day;
      const open = eventAt(day.events, at);
      if (open) void this._open(open);
    } catch (err) {
      if (seq === this._loadSeq) this._error = toError(err).message;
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

  /** The rows on show want their pictures (one each, as Playback's). */
  private async _loadThumbs(times: number[]): Promise<void> {
    const hass = this.hass;
    const wanted = times.filter((t) => !this._thumbsAsked.has(t));
    if (!hass || !wanted.length) return;
    const asked = this._thumbsAsked;
    wanted.forEach((t) => asked.add(t));
    try {
      const { urls } = await fetchThumbnailUrls(hass, this.deviceId, wanted, ROW_BUCKET_S);
      if (asked !== this._thumbsAsked) return; // another day since
      const next = new Map(this._thumbs);
      urls.forEach((u, i) => next.set(wanted[i] ?? u.time, u.url));
      this._thumbs = next;
    } catch {
      wanted.forEach((t) => asked.delete(t));
    }
  }

  private async _open(event: TimelineEvent): Promise<void> {
    const hass = this.hass;
    if (!hass) return;
    const seq = ++this._picturesSeq;
    this._stop();
    this._selected = event.start;
    this._urls = [];
    this._index = 0;
    this._picture = "loading";
    try {
      const { urls } = await fetchThumbnailUrls(hass, this.deviceId, pictureTimes(event), PICTURE_BUCKET_S);
      if (seq !== this._picturesSeq) return;
      this._urls = urls.map((u) => u.url);
      this._preload(1);
    } catch {
      if (seq === this._picturesSeq) this._picture = "missing";
    }
  }

  /** An event opened from the list is no longer new for this user (as in Playback). */
  private _picked(event: TimelineEvent): void {
    const day = this._day;
    if (event.new && day && this.hass) {
      this._day = { ...day, events: day.events.map((e) => (e.start === event.start ? { ...e, new: false } : e)) };
      markEventSeen(this.hass, this.deviceId, event.start).catch(() => undefined);
    }
    void this._open(event);
  }

  /** Ask for the picture after the one shown, so stepping on is quick. */
  private _preload(index: number): void {
    const url = this._urls[index];
    if (url && typeof Image !== "undefined") new Image().src = url;
  }

  private _show(index: number): void {
    if (index < 0 || index >= this._urls.length || index === this._index) return;
    this._index = index;
    this._picture = "loading";
    this._preload(index + 1);
  }

  private _togglePlay(): void {
    if (this._playing) {
      this._stop();
      return;
    }
    if (this._index >= this._urls.length - 1) this._show(0);
    this._playing = true;
    this._timer = setInterval(() => {
      if (this._index >= this._urls.length - 1) {
        this._stop();
        return;
      }
      this._show(this._index + 1);
    }, PLAY_STEP_MS);
  }

  private _stop(): void {
    clearInterval(this._timer);
    this._timer = undefined;
    this._playing = false;
  }

  private _goDay(date: string): void {
    this._calendarOpen = false;
    const day = date > this._today ? this._today : date;
    if (day === this._date) return;
    this._date = day;
    void this._load(day, undefined);
  }

  private _toggleCalendar(): void {
    this._calendarOpen = !this._calendarOpen;
    if (this._calendarOpen) {
      const [year, month] = (this._date ?? this._today).split("-").map(Number);
      if (year && month && (this._month?.year !== year || this._month.month !== month)) void this._loadMonth(year, month);
    }
  }

  /** The event open, if the day has it. */
  private get _opened(): TimelineEvent | undefined {
    return this._day?.events.find((e) => e.start === this._selected);
  }

  protected override render(): TemplateResult {
    const date = this._date ?? this._today;
    const day = this._day;
    const reading = !day && !this._error;
    const open = this._opened;
    return html`<div class="page">
      <div class="board-head"><slot name="picker"></slot></div>
      <div class="picture">${this._renderBoard(open, reading)}</div>
      <div class="side">
      <div class="deck">
        <div class="dayline">
          ${dayControl({
            date,
            today: this._today,
            open: this._calendarOpen,
            go: (next) => {
              this._goDay(next);
            },
            toggle: () => {
              this._toggleCalendar();
            },
            panel: this._month
              ? html`<rv-calendar
                  .year=${this._month.year}
                  .month=${this._month.month}
                  .days=${this._monthDays}
                  .selected=${date}
                  .today=${this._today}
                  .firstDay=${firstDayOfWeek(this.hass?.locale?.language)}
                  ?loading=${this._monthLoading}
                  @rv-month=${(e: CustomEvent<{ year: number; month: number }>) =>
                    void this._loadMonth(e.detail.year, e.detail.month)}
                  @rv-day=${(e: CustomEvent<{ date: string }>) => {
                    this._panel.focusDay = true;
                    this._goDay(e.detail.date);
                  }}
                ></rv-calendar>`
              : undefined,
          })}
          <span class="clock ${open ? "" : "blank"}"
            >${open ? formatClock(open.start + this._index * PICTURE_STEP_MS, this._zone, true) : "--:--:--"}</span
          >
        </div>
        ${this._renderSteps(open)}
        <div class="note">
          <h2>Pictures of its events</h2>
          <p class="small">
            ${this.cameraName || "This camera"} keeps its recordings where Reolink Viewer cannot play them yet. Here
            are its events, with pictures from each; play the recordings in the Reolink app.
          </p>
        </div>
      </div>
      <div class="column">
      <div class="notices">${this._error
        ? html`<div class="banner error problem" role="alert">
            Could not load this day's events: ${this._error}.
            <button class="text retry" @click=${() => {
              if (this._date) void this._load(this._date, this.at);
            }}>Try again</button>
          </div>`
        : nothing}</div>
      <section class="events" aria-labelledby="events-day">
        <div class="events-head">
          <h2 id="events-day">${dayTitle(date, this._today)}</h2>
          ${day
            ? html`<span class="muted">${day.events.length} ${day.events.length === 1 ? "event" : "events"}</span>`
            : nothing}
        </div>
        <div class="list" @scroll=${scrolledUnder}>
          ${!day
            ? reading
              ? placeholderRows()
              : nothing
            : html`<rv-event-list
                .events=${day.events}
                .thumbs=${this._thumbs}
                .current=${this._selected}
                .timeZone=${this._zone}
                .now=${date === this._today ? day.now : undefined}
                @rv-pick=${(e: CustomEvent<{ event: TimelineEvent }>) => {
                  this._picked(e.detail.event);
                  showPicture(this.renderRoot);
                }}
                @rv-thumbs-needed=${(e: CustomEvent<{ times: number[] }>) => void this._loadThumbs(e.detail.times)}
              ></rv-event-list>`}
        </div>
      </section>
      </div>
      </div>
    </div>`;
  }

  /** What the board says in place of a picture, if anything. */
  private _boardMessage(open: TimelineEvent | undefined, reading: boolean): Explained | undefined {
    if (reading) return { text: "Looking for events…" };
    // Why is the banner's (said once): the board's short title.
    if (!this._day) return dayNotRead();
    if (!this._day.events.length) return { text: "No events on this day." };
    if (!open) return undefined;
    if (this._picture === "loading") return { text: "Asking the camera for the picture…" };
    if (this._picture === "missing") return { text: "No picture of this moment." };
    return undefined;
  }

  /** The board: the picture open on ink, the camera's number, where in the event it is, and what the event is. */
  private _renderBoard(open: TimelineEvent | undefined, reading: boolean): TemplateResult {
    const url = open ? this._urls[this._index] : undefined;
    const count = open ? this._urls.length : 0;
    const what = open ? eventLabel(open.types) : "";
    const at = open ? open.start + this._index * PICTURE_STEP_MS : 0;
    const message = this._boardMessage(open, reading);
    // No picture: no shade at the foot, the number alone.
    const bare = !url || this._picture !== "shown";
    const shape = this.ratio ?? this._natural ?? 16 / 9;
    return html`<figure
      class="frame ${bare ? "bare" : ""}"
      style=${`--ratio: ${String(shape)}`}
      aria-label=${`${this.cameraName || "Camera"}: pictures of its events`}
    >
      ${url
        ? html`<img
            src=${url}
            alt=${`${what} at ${formatClock(at, this._zone, true)}`}
            class=${this._picture === "shown" ? "" : "hidden"}
            @load=${(e: Event) => {
              this._picture = "shown";
              const img = e.target as HTMLImageElement;
              if (this._natural === undefined && img.naturalWidth > 0 && img.naturalHeight > 0) {
                this._natural = img.naturalWidth / img.naturalHeight;
              }
            }}
            @error=${() => {
              this._picture = "missing";
            }}
          />`
        : nothing}
      <div class="message ${message ? "on" : ""}" role="status">${message
        ? html`<span class="what">${message.text}</span>`
        : nothing}</div>
      ${this.number !== undefined ? html`<span class="num board-num" aria-hidden="true">${this.number}</span>` : nothing}
      <span class="state ${count ? "" : "none"}" aria-live="polite">${count
        ? `Picture ${String(this._index + 1)} of ${String(count)}`
        : ""}</span>
      <figcaption class="label">
        ${open
          ? html`<span class="what">${formatClock(open.start, this._zone)} ${what} · ${formatLength(open.end - open.start)}</span>`
          : nothing}
      </figcaption>
    </figure>`;
  }

  /** The pictures' steps, as Playback's transport: the one before, play them, the one after. */
  private _renderSteps(open: TimelineEvent | undefined): TemplateResult {
    const count = open ? this._urls.length : 0;
    return html`<div class="toolbar" role="group" aria-label="Pictures" ?inert=${!open}>
      <button class="square bare" aria-label="The picture before" title="The picture before" ?disabled=${this._index <= 0} @click=${() => {
        this._stop();
        this._show(this._index - 1);
      }}>${icon("previous")}</button>
      <button class="primary play" aria-label=${this._playing ? "Pause" : "Play the pictures"} title=${this._playing ? "Pause" : "Play the pictures"} ?disabled=${count < 2} @click=${() => {
        this._togglePlay();
      }}>${icon(this._playing ? "pause" : "play")}</button>
      <button class="square bare" aria-label="The picture after" title="The picture after" ?disabled=${this._index >= count - 1} @click=${() => {
        this._stop();
        this._show(this._index + 1);
      }}>${icon("next")}</button>
    </div>`;
  }

  static override styles = [
    sharedStyles,
    dayControlStyles,
    boardChromeStyles,
    boardNumberStyles,
    // The recordings' frame, to the pixel: the same board, its picture the
    // same size; its deck (the day line, the steps and the note) as tall.
    playbackFrame(),
    css`
      /* The board: as the player's, a picture in place of the video, in the camera's shape. */
      .frame {
        position: relative;
        width: 100%;
        aspect-ratio: var(--ratio, 16 / 9);
        margin: 0 auto;
        background: var(--rv-board);
        color: var(--rv-on-board);
        overflow: hidden;
      }
      .frame img {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        object-fit: contain;
      }
      .frame img.hidden {
        visibility: hidden;
      }
      .message {
        display: none;
      }
      /* As the player's: centred by its margins, on whole pixels. */
      .message.on {
        position: absolute;
        inset: 0;
        margin: auto;
        z-index: 2;
        display: flex;
        flex-direction: column;
        gap: 4px;
        width: max-content;
        height: max-content;
        max-width: calc(100% - 40px);
        padding: 8px 14px;
        background: var(--rv-board);
        text-align: center;
        pointer-events: none;
      }
      .message .what {
        font-family: var(--rv-font-cond);
        font-size: 17px;
        font-weight: 600;
      }
      /* A short message centred on the board: lines of even length. */
      .message {
        text-wrap: balance;
      }
      .num {
        position: absolute;
        top: 8px;
        left: 8px;
        z-index: 2;
      }
      .state {
        position: absolute;
        top: 8px;
        right: 8px;
        z-index: 2;
        /* "Picture 2 of 5": a count, set as the clock is. */
        font-family: var(--rv-font-cond);
        font-weight: 600;
        font-variant-numeric: tabular-nums;
      }
      .state.none {
        display: none;
      }
      /* Inside the ink, however narrow the picture. */
      .state {
        max-width: calc(100% - 60px);
        overflow: hidden;
        text-overflow: ellipsis;
        box-sizing: border-box;
      }
      .label {
        position: absolute;
        left: 0;
        right: 0;
        bottom: 0;
        z-index: 1;
        padding-right: 10px;
      }
      .bare .label {
        display: none;
      }
      .label .what {
        font-family: var(--rv-font-cond);
        font-size: 17px;
        font-weight: 600;
        font-variant-numeric: tabular-nums;
      }
      .dayline {
        display: flex;
        align-items: center;
        gap: 14px;
        height: 40px;
      }
      .clock.blank {
        color: var(--rv-muted);
      }
      .clock {
        margin-left: auto;
        font-family: var(--rv-font-cond);
        font-size: 30px;
        font-weight: 600;
        line-height: 1;
        font-variant-numeric: tabular-nums;
      }
      .toolbar {
        display: flex;
        align-items: center;
        gap: 8px;
        height: 40px;
      }
      .toolbar button {
        height: 40px;
        min-height: 0;
        padding: 0;
        display: grid;
        place-items: center;
        box-sizing: border-box;
      }
      .toolbar .square {
        width: 40px;
      }
      /* The picture before and after: bare icons, a fill when pointed at or pressed. */
      .toolbar .bare {
        border-color: transparent;
        background: transparent;
      }
      .toolbar .bare:active:not(:disabled) {
        background: var(--rv-ground-2);
      }
      .toolbar .play {
        width: 56px;
      }
      .note {
        max-width: 64ch;
      }
      /* No picture: the frame's edge, a hairline on the ink (its number is not adrift). */
      .frame.bare {
        box-shadow: inset 0 0 0 1px var(--rv-board-rule);
      }
      /* Two columns: the deck as tall as the recordings' (layout.ts), so the page is the same. */
      @container ${TWO_COLUMNS} {
        .deck {
          box-sizing: border-box;
          min-height: var(--deck);
        }
      }
      /* A short window, two columns: the day, the steps and the clock one row (layout.ts). */
      @media (max-height: 760px) {
        @container ${TWO_COLUMNS} {
          .deck {
            display: grid;
            grid-template-columns: auto minmax(0, 1fr) auto;
            gap: 8px 14px;
            padding: 8px 24px 14px;
          }
          .deck > * {
            grid-column: 1 / -1;
          }
          .dayline {
            display: contents;
          }
          .day-nav {
            grid-column: 1;
            order: 1;
          }
          .deck > .toolbar {
            grid-column: 2;
            order: 1;
          }
          .dayline .clock {
            grid-column: 3;
            order: 2;
            align-self: center;
          }
          .note {
            order: 3;
          }
        }
      }
      .note h2 {
        margin: 0 0 4px;
        font-family: var(--rv-font-cond);
        font-size: 17px;
        font-weight: 600;
      }
      .note p {
        margin: 0;
      }
      @container (max-width: 600px) {
        .dayline {
          height: 44px;
          gap: 8px;
        }
        .clock {
          font-size: 24px;
        }
        .problem button {
          min-height: 44px;
        }
        .toolbar {
          height: 44px;
        }
        .toolbar button {
          height: 44px;
        }
        .toolbar .square {
          width: 44px;
        }
      }
    `,
  ];
}

if (!customElements.get("rv-event-pictures")) {
  customElements.define("rv-event-pictures", RvEventPictures);
}

declare global {
  interface HTMLElementTagNameMap {
    "rv-event-pictures": RvEventPictures;
  }
}
