import {
  LitElement,
  css,
  html,
  nothing,
  type PropertyValues,
  type TemplateResult,
} from "lit";

import {
  fetchRecentEvents,
  fetchThumbnailUrls,
  fetchUnusualMarks,
  markAllEventsSeen,
  markEventSeen,
  toError,
} from "../api";
import { icon, type IconName } from "../icons";
import { explainLoad } from "../integration";
import { dateIn, dayWindow, formatClock } from "../playback/time";
import { primaryType, shownTypes, typeLabel } from "../playback/timeline-math";
import { problem } from "../problem";
import { sharedStyles } from "../styles";
import type {
  HomeAssistant,
  RecentEvent,
  RecentEvents,
  UnusualEvent,
  UnusualMarks,
} from "../types";
import { markRows, rowKey, type MarkedRows } from "../unusual";
import type { BoardCamera } from "./live-grid";
import { navigate } from "./navigation";
import "./unusual-reason";

/** Rows shown before "Show all", unless told otherwise. */
export const FIRST_ROWS = 8;
/** Today is refreshed this often while the page is visible. */
export const REFRESH_MS = 120_000;
/** The first read accepts copies of today this old (s), then refreshes them. */
const FIRST_MAX_AGE_S = 3600;
const THUMB_BUCKET_S = 10;
/** Fired with each feed read: `{ feed: RecentEvents }` (the Events view's filters). */
export const FEED_EVENT = "rv-timetable-feed";
/** Fired with each read of the day's marks: `{ marks: UnusualMarks }`. */
export const MARKS_EVENT = "rv-timetable-marks";

/** The red line at the time now over today's rows ("21:30 now"): the Timetable's, and Playback's list. */
export function nowRule(now: number, zone: string | undefined): TemplateResult {
  return html`<div class="now"><b>${formatClock(now, zone)} now</b></div>`;
}

export const nowRuleStyles = css`
  .now {
    display: flex;
    align-items: center;
    gap: 12px;
    height: 30px;
    color: var(--rv-red);
  }
  .now b {
    font-family: var(--rv-font-cond);
    font-size: 15px;
    font-weight: 600;
  }
  .now::after {
    content: "";
    flex: 1;
    height: 2px;
    background: var(--rv-red);
  }
`;

/** A line of the list: an event's row, or a run of motion in one. */
export type Line = { event: RecentEvent; quiet?: boolean } | { fold: RecentEvent[] };

const motionOnly = (event: RecentEvent): boolean => shownTypes(event.types)[0] === "MOTION";

/**
 * Fold runs of two or more events that saw nothing but motion; one alone is
 * quiet: a low line without its picture. Only on a day
 * that also has something more: where motion is all there is, it is the news.
 * An event marked unusual always keeps its row.
 */
export function foldMotion(events: readonly RecentEvent[], keeps: (event: RecentEvent) => boolean): Line[] {
  if (events.every(motionOnly)) return events.map((event) => ({ event }));
  const lines: Line[] = [];
  let run: RecentEvent[] = [];
  const close = (): void => {
    if (run.length > 1) lines.push({ fold: run });
    else for (const event of run) lines.push({ event, quiet: true });
    run = [];
  };
  for (const event of events) {
    if (motionOnly(event) && !keeps(event)) {
      run.push(event);
      continue;
    }
    close();
    lines.push({ event });
  }
  close();
  return lines;
}

/** A run's key is its oldest event's: newer ones join it as they come. */
const foldKey = (events: readonly RecentEvent[]): string => {
  const oldest = events.at(-1);
  return oldest ? eventKey(oldest) : "";
};

/**
 * A day's events across cameras, set as a timetable: the time, what was
 * seen, the camera (its number on the board), how long. The newest is at the
 * top; on today, under a red line at the time now. An event this Home
 * Assistant user has not opened stays lit (its time in red) until they open
 * it or mark everything seen; a row opens the recording at the event.
 *
 * Two or more events in a row that saw nothing but motion share one line
 * ("Motion only: 4 events"), which opens to their rows, and one alone has a
 * low line of its own: on a busy day they would hide the people and the cars.
 *
 * Under the live board it shows today's first rows; the Events view gives it
 * a `date`, every row and its filters; a camera's page its one camera.
 */
export class RvTimetable extends LitElement {
  static override properties = {
    hass: { attribute: false },
    cameras: { attribute: false },
    date: { attribute: false },
    heading: { attribute: false },
    limit: { attribute: false },
    cameraFilter: { attribute: false },
    typeFilter: { attribute: false },
    unusualOnly: { attribute: false },
    filters: { attribute: false },
    single: { type: Boolean, reflect: true },
    _opened: { state: true },
    _feed: { state: true },
    _marks: { state: true },
    _pick: { state: true },
    _error: { state: true },
    _all: { state: true },
    _thumbs: { state: true },
    _now: { state: true },
  };

  declare hass: HomeAssistant | undefined;
  /** The board's cameras, numbered. */
  declare cameras: BoardCamera[];
  /** The day (YYYY-MM-DD); undefined: each camera's today. */
  declare date: string | undefined;
  declare heading: string;
  /** Rows shown before "Show all". */
  declare limit: number;
  /** Only these cameras' events (none: all). */
  declare cameraFilter: ReadonlySet<string>;
  /** Only events showing one of these types (`shownTypes`; none: all). */
  declare typeFilter: ReadonlySet<string>;
  /** Only the rows marked unusual (the Events view's filter). */
  declare unusualOnly: boolean;
  /** Its own camera filter and a way to every event (the home view; the Events view has its own). */
  declare filters: boolean;
  /** On one camera's page: the camera is not said again, nor are the others marked seen. */
  declare single: boolean;
  /** The runs of motion opened to their rows, by their key. */
  declare _opened: ReadonlySet<string>;
  declare _feed: RecentEvents | undefined;
  /** The day's unusual marks, joined to the rows. */
  declare _marks: MarkedRows | undefined;
  /** The cameras picked in its own filter. */
  declare _pick: ReadonlySet<string>;
  declare _error: string | undefined;
  /** Every event of the day is shown, not only the first rows. */
  declare _all: boolean;
  /** Thumbnail URL by event key. */
  declare _thumbs: ReadonlyMap<string, string>;
  declare _now: number;

  private _seq = 0;
  private _refresh: ReturnType<typeof setInterval> | undefined;
  private _clock: ReturnType<typeof setTimeout> | undefined;
  private readonly _thumbsAsked = new Set<string>();
  /** The newest event before the last refresh: later ones arrive. */
  private _newestBefore: number | undefined;

  constructor() {
    super();
    this.cameras = [];
    this.heading = "Today";
    this.limit = FIRST_ROWS;
    this.cameraFilter = new Set();
    this.typeFilter = new Set();
    this.unusualOnly = false;
    this.filters = false;
    this.single = false;
    this._opened = new Set();
    this._pick = new Set();
    this._all = false;
    this._thumbs = new Map();
    this._now = Date.now();
  }

  override connectedCallback(): void {
    super.connectedCallback();
    document.addEventListener("visibilitychange", this._onVisibility);
    this._refresh = setInterval(() => {
      if (document.visibilityState !== "hidden" && this._isToday)
        void this._load(true);
    }, REFRESH_MS);
    this._tick();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    document.removeEventListener("visibilitychange", this._onVisibility);
    clearInterval(this._refresh);
    clearTimeout(this._clock);
  }

  private readonly _onVisibility = (): void => {
    if (document.visibilityState !== "hidden" && this._feed && this._isToday)
      void this._load(true);
  };

  /** The "now" line moves on at the start of each minute. */
  private _tick(): void {
    this._now = Date.now();
    clearTimeout(this._clock);
    this._clock = setTimeout(
      () => {
        this._tick();
      },
      60_000 - (this._now % 60_000) + 50,
    );
  }

  /** Showing today (which is refreshed, and has a line at the time now). */
  private get _isToday(): boolean {
    return (
      this.date === undefined ||
      this.date === dateIn(this._now, this.hass?.config?.time_zone)
    );
  }

  protected override willUpdate(changed: PropertyValues<this>): void {
    if (changed.has("date") && changed.get("date") !== undefined) {
      // Another day: start afresh.
      this._feed = undefined;
      this._marks = undefined;
      this._error = undefined;
      this._all = false;
      this._opened = new Set();
      this._newestBefore = undefined;
    }
  }

  protected override updated(changed: PropertyValues<this>): void {
    const first =
      changed.has("hass") && this.hass && !this._feed && this._seq === 0;
    const otherDay = changed.has("date") && changed.get("date") !== undefined;
    if (first || otherDay) {
      // Cached copies at once, then today searched again behind them.
      void this._load(false).then(() =>
        this._isToday ? this._load(true) : undefined,
      );
    }
    if (
      changed.has("cameraFilter") ||
      changed.has("typeFilter") ||
      changed.has("_pick") ||
      changed.has("_opened")
    )
      void this._loadThumbs();
  }

  private async _load(background: boolean): Promise<void> {
    const hass = this.hass;
    if (!hass) return;
    const seq = ++this._seq;
    const date = this.date;
    try {
      const feed = await fetchRecentEvents(hass, {
        ...(date !== undefined ? { date } : {}),
        ...(background ? { background } : { maxAge: FIRST_MAX_AGE_S }),
      });
      if (seq !== this._seq || date !== this.date) return;
      this._newestBefore = background
        ? this._feed?.events[0]?.start
        : undefined;
      this._feed = feed;
      this._error = undefined;
      this.dispatchEvent(new CustomEvent(FEED_EVENT, { detail: { feed } }));
      void this._loadMarks(hass, feed, seq);
      void this._loadThumbs();
    } catch (err) {
      if (seq === this._seq) this._error = toError(err).message;
    }
  }

  /** The day's marks, joined to its rows; none if they cannot be read (the rows still show). */
  private async _loadMarks(
    hass: HomeAssistant,
    feed: RecentEvents,
    seq: number,
  ): Promise<void> {
    try {
      const zone = hass.config?.time_zone;
      const [from, to] = dayWindow(this.date ?? dateIn(feed.now, zone), zone);
      const marks: UnusualMarks = await fetchUnusualMarks(hass, from, to);
      if (seq !== this._seq) return;
      this._marks = markRows(feed.events, marks.marks, from, to);
      this.dispatchEvent(new CustomEvent(MARKS_EVENT, { detail: { marks } }));
    } catch {
      // No marks: the rows still show, unmarked.
    }
  }

  /** The day's rows: the cameras' events, and marked ones seen only by the journal. */
  private get _rows(): RecentEvent[] {
    const events = this._feed?.events ?? [];
    const journal = this._marks?.journal ?? [];
    return journal.length
      ? [...events, ...journal].sort((a, b) => b.start - a.start)
      : events;
  }

  private _markOf(event: RecentEvent): UnusualEvent | undefined {
    return this._marks?.marks.get(rowKey(event));
  }

  /** The day's events that pass the filters. */
  private get _matching(): RecentEvent[] {
    const cameras = this.cameraFilter.size ? this.cameraFilter : this._pick;
    const types = this.typeFilter;
    return this._rows.filter(
      (e) =>
        (!cameras.size || cameras.has(e.camera_id)) &&
        (!types.size || shownTypes(e.types).some((t) => types.has(t))) &&
        (!this.unusualOnly || this._markOf(e) !== undefined),
    );
  }

  /** The list's lines: events, and runs of motion folded into one. */
  private get _lines(): Line[] {
    const events = this._matching;
    // Asked for by kind, or for the unusual ones: every row is what was asked for.
    if (this.typeFilter.size || this.unusualOnly) return events.map((event) => ({ event }));
    return foldMotion(events, (e) => this._markOf(e) !== undefined);
  }

  private get _shownLines(): Line[] {
    const lines = this._lines;
    return this._all ? lines : lines.slice(0, this.limit);
  }

  /** The events whose pictures are on show (a closed run's and a quiet one's are not). */
  private get _shown(): RecentEvent[] {
    return this._shownLines.flatMap((line) =>
      "event" in line ? (line.quiet ? [] : [line.event]) : this._opened.has(foldKey(line.fold)) ? line.fold : [],
    );
  }

  private _toggleFold(key: string): void {
    const opened = new Set(this._opened);
    if (!opened.delete(key)) opened.add(key);
    this._opened = opened;
  }

  /** Thumbnails of the rows on show, asked for once each, per camera. */
  private async _loadThumbs(): Promise<void> {
    const hass = this.hass;
    if (!hass) return;
    const byCamera = new Map<string, number[]>();
    for (const event of this._shown) {
      const key = eventKey(event);
      if (this._thumbsAsked.has(key)) continue;
      this._thumbsAsked.add(key);
      byCamera.set(event.camera_id, [
        ...(byCamera.get(event.camera_id) ?? []),
        event.start,
      ]);
    }
    await Promise.all(
      [...byCamera].map(async ([camera, times]) => {
        try {
          const { urls } = await fetchThumbnailUrls(
            hass,
            camera,
            times,
            THUMB_BUCKET_S,
          );
          const thumbs = new Map(this._thumbs);
          urls.forEach((u, i) =>
            thumbs.set(`${camera}:${String(times[i] ?? u.time)}`, u.url),
          );
          this._thumbs = thumbs;
        } catch {
          // No thumbnails: the rows still say everything.
        }
      }),
    );
  }

  private _open(event: RecentEvent): void {
    const hass = this.hass;
    if (hass && event.new) {
      this._markOpened(event);
      markEventSeen(hass, event.camera_id, event.start).catch(() => undefined);
    }
    navigate(this, { view: "playback", id: event.camera_id, at: event.start });
  }

  /** Bring an event's row into view, and say which it is (the day chart's line, on a phone). */
  async find(event: RecentEvent): Promise<void> {
    const key = eventKey(event);
    const run = this._lines.find((line) => "fold" in line && line.fold.includes(event));
    if (run && "fold" in run && !this._opened.has(foldKey(run.fold))) {
      this._toggleFold(foldKey(run.fold));
      await this.updateComplete;
    }
    const row = [...this.renderRoot.querySelectorAll<HTMLElement>("li")].find((li) => li.dataset.key === key);
    if (!row) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    row.scrollIntoView({ block: "center", behavior: still ? "auto" : "smooth" });
    row.classList.remove("found");
    row.getBoundingClientRect(); // Found twice running: its highlight starts again.
    row.classList.add("found");
  }

  private _markOpened(opened: RecentEvent): void {
    const feed = this._feed;
    if (!feed) return;
    this._feed = {
      ...feed,
      events: feed.events.map((e) => (e === opened ? { ...e, new: false } : e)),
    };
  }

  private async _allSeen(): Promise<void> {
    const hass = this.hass;
    const feed = this._feed;
    if (!hass || !feed) return;
    this._feed = {
      ...feed,
      events: feed.events.map((e) => ({ ...e, new: false })),
    };
    this.dispatchEvent(new CustomEvent(FEED_EVENT, { detail: { feed: this._feed } }));
    try {
      await markAllEventsSeen(hass);
    } catch (err) {
      this._error = toError(err).message;
    }
  }

  protected override render(): TemplateResult {
    const feed = this._feed;
    const events = this._matching;
    const zone = this.hass?.config?.time_zone;
    const cameras = new Set(events.map((e) => e.camera_id)).size;
    const fresh = events.filter((e) => e.new).length;
    const filtered =
      this.cameraFilter.size > 0 ||
      this.typeFilter.size > 0 ||
      this._pick.size > 0 ||
      this.unusualOnly;
    const day = this._isToday ? "today's" : "this day's";
    return html`<div class="head ${this.heading ? "" : "untitled"}">
        ${this.heading ? html`<h2>${this.heading}</h2>` : nothing}
        ${feed
          ? html`<p class="count">
              ${fresh ? html`<b class="fresh">${fresh} new</b> · ` : nothing}${events.length
                ? `${String(events.length)} ${events.length === 1 ? "event" : "events"}${this.single ? "" : ` on ${String(cameras)} ${cameras === 1 ? "camera" : "cameras"}`}`
                : filtered && !this.single
                  ? "None match"
                  : this._isToday
                    ? "No events yet"
                    : "No events"}
            </p>`
          : nothing}
        ${!this.single && (feed?.events ?? []).some((e) => e.new)
          ? html`<button
              class="text all-seen"
              @click=${() => void this._allSeen()}
            >
              Mark all seen
            </button>`
          : nothing}
        ${this.filters
          ? html`<button
              class="text with-icon all-events"
              @click=${() => {
                navigate(this, { view: "events" });
              }}
            >
              All events${icon("chevron")}
            </button>`
          : nothing}
      </div>
      ${this.filters && feed ? this._renderPick(feed) : nothing}
      ${this._error
        ? problem(
            explainLoad(
              this._error,
              this._isToday ? "Today's events" : "This day's events",
            ),
            this._error,
            {
              action: html`<button @click=${() => void this._load(false)}>
                Try again
              </button>`,
              help: "loading",
            },
          )
        : nothing}
      ${feed
        ? this._renderTable(feed, zone)
        : this._error
          ? nothing
          : html`<p class="muted">Reading ${day} events…</p>`}`;
  }

  /** The day's cameras, by their number on the board, to show only some. */
  private _renderPick(feed: RecentEvents): TemplateResult | typeof nothing {
    const present = new Set(feed.events.map((e) => e.camera_id));
    const cameras = this.cameras.filter(
      (c) => present.has(c.id) || this._pick.has(c.id),
    );
    if (cameras.length < 2) return nothing;
    return html`<div class="pick" role="group" aria-label="Cameras">
      ${cameras.map(
        (c) =>
          html`<button
            class="chip"
            aria-pressed=${this._pick.has(c.id) ? "true" : "false"}
            @click=${() => {
              const pick = new Set(this._pick);
              if (!pick.delete(c.id)) pick.add(c.id);
              this._pick = pick;
            }}
          >
            <span class="plat" aria-hidden="true">${c.number}</span>${c.name}
          </button>`,
      )}
    </div>`;
  }

  private _renderTable(
    feed: RecentEvents,
    zone: string | undefined,
  ): TemplateResult {
    const events = this._matching;
    const byId = new Map(this.cameras.map((c) => [c.id, c]));
    const lines = this._shownLines;
    const hidden = this._lines.length - lines.length;
    const failed = this.single ? feed.failed.filter((f) => this.cameraFilter.has(f.camera_id)) : feed.failed;
    const today = this._isToday;
    const empty =
      this.unusualOnly && !this._rows.some((e) => this._markOf(e))
        ? today
          ? "Nothing unusual today."
          : "Nothing unusual on this day."
        : feed.events.length && !this.single
          ? "No events match these filters."
          : today
            ? "Nothing recorded an event since midnight."
            : "Nothing recorded an event on this day.";
    return html`<div class="cols" aria-hidden="true">
        <span>Time</span><span></span><span>Event</span><span>Camera</span
        ><span class="right">Length</span>
      </div>
      ${today ? nowRule(this._now, zone) : nothing}
      ${events.length
        ? html`<ol class="rows">
            ${lines.map((line) =>
              "event" in line
                ? this._renderRow(line.event, byId.get(line.event.camera_id), zone, line.quiet)
                : this._renderFold(line.fold, byId, zone),
            )}
          </ol>`
        : html`<p class="muted empty">${empty}</p>`}
      ${hidden > 0
        ? html`<button
            class="text more"
            @click=${() => {
              this._all = true;
              void this.updateComplete.then(() => this._loadThumbs());
            }}
          >
            Show all ${events.length} events
          </button>`
        : nothing}
      ${failed.length
        ? html`<p class="failed">
            ${failedNote(
              failed.map((f) => byId.get(f.camera_id)?.name ?? "A camera"),
              today,
            )}
          </p>`
        : nothing}`;
  }

  /** A run of motion: from when to when, how many, and where; its rows once opened. */
  private _renderFold(
    events: RecentEvent[],
    byId: Map<string, BoardCamera>,
    zone: string | undefined,
  ): TemplateResult {
    const key = foldKey(events);
    const open = this._opened.has(key);
    const fresh = events.filter((e) => e.new).length;
    const first = formatClock(events.at(-1)?.start ?? 0, zone);
    const last = formatClock(events[0]?.start ?? 0, zone);
    const cameras = this.cameras.filter((c) => events.some((e) => e.camera_id === c.id));
    return html`<li class="fold">
      <button
        class="run"
        aria-expanded=${open ? "true" : "false"}
        @click=${() => {
          this._toggleFold(key);
        }}
      >
        <span class="span">${first === last ? first : `${first}–${last}`}</span>
        <span class="what">${icon("motion")}<span>Motion only</span><span class="muted">${events.length} events</span>${fresh
          ? html`<span class="tag">${fresh} new</span>`
          : nothing}</span>
        ${this.single
          ? nothing
          : html`<span class="where" aria-label=${`On ${cameras.map((c) => c.name).join(", ")}`} role="img">${cameras.map((c) => platform(c))}</span>`}
        ${icon("chevronDown")}
      </button>
      ${open
        ? html`<ol class="rows">
            ${events.map((event) => this._renderRow(event, byId.get(event.camera_id), zone))}
          </ol>`
        : nothing}
    </li>`;
  }

  private _renderRow(
    event: RecentEvent,
    camera: BoardCamera | undefined,
    zone: string | undefined,
    quiet = false,
  ): TemplateResult {
    const label = eventLabel(event.types);
    const time = formatClock(event.start, zone);
    const name = camera?.name ?? "Camera";
    const thumb = this._thumbs.get(eventKey(event));
    const arrived =
      this._newestBefore !== undefined && event.start > this._newestBefore;
    const mark = this._markOf(event);
    return html`<li class=${arrived ? "arrived" : ""} data-key=${eventKey(event)}>
      <button
        class="row ${event.new ? "new" : ""} ${quiet ? "quiet" : ""}"
        @click=${() => {
          this._open(event);
        }}
      >
        <span class="t">${time}</span>
        <span class="thumb"
          >${thumb && !quiet
            ? html`<img src=${thumb} alt="" loading="lazy" />`
            : nothing}</span
        >
        <span class="ev">
          ${icon(pictogram(event.types))}<span>${label}</span>${event.new
            ? html`<span class="tag">New</span>`
            : nothing}${mark
            ? html`<span class="badge unusual">Unusual</span>`
            : nothing}
        </span>
        <span class="cam"
          >${platform(camera)}<span class="name">${name}</span></span
        >
        <span class="len">${formatLength(event.end - event.start)}</span>
        <span class="meta"
          >${this.single ? nothing : html`${platform(camera)}${name} ·`}
          ${formatLength(event.end - event.start)}</span
        >
      </button>
      ${mark
        ? html`<details class="why">
            <summary>${whyShort(mark.reason)}${icon("chevronDown")}</summary>
            <rv-unusual-reason .mark=${mark}></rv-unusual-reason>
            ${event.journal
              ? html`<p class="muted small">
                  Seen by Home Assistant's sensors; the camera's own events do
                  not list it.
                </p>`
              : nothing}
          </details>`
        : nothing}
    </li>`;
  }

  static override styles = [
    sharedStyles,
    nowRuleStyles,
    css`
      :host {
        display: block;
        padding: 18px 24px 40px;
        container-type: inline-size;
      }
      .head {
        display: flex;
        align-items: baseline;
        gap: 14px;
        margin-bottom: 12px;
      }
      h2 {
        margin: 0;
        font-size: 22px;
      }
      .count {
        margin: 0;
        color: var(--rv-muted);
        font-size: 15px;
      }
      .fresh {
        color: var(--rv-red);
        font-weight: 600;
      }
      .all-seen {
        margin-left: auto;
      }
      .all-events {
        gap: 2px;
      }
      /* The arrow's point, and the last button's words, at the page's edge. */
      button.all-events {
        margin-right: -5px;
        padding-right: 0;
      }
      .head .all-seen:last-child {
        padding-right: 0;
      }
      .all-seen + .all-events {
        margin-left: 8px;
      }
      .count + .all-events {
        margin-left: auto;
      }
      .all-events svg {
        width: 18px;
        height: 18px;
      }
      .pick {
        display: flex;
        gap: 6px;
        margin: -2px 0 14px;
        overflow-x: auto;
        scrollbar-width: none;
      }
      .chip {
        flex: none;
        display: inline-flex;
        align-items: center;
        gap: 7px;
        min-height: 34px;
        padding: 0 12px 0 5px;
        border: 1px solid var(--rv-rule);
        font-size: 15px;
        font-weight: 500;
        white-space: nowrap;
      }
      .chip .plat {
        min-width: 22px;
        height: 22px;
        font-size: 13px;
      }
      .chip[aria-pressed="true"] {
        background: var(--rv-text);
        border-color: var(--rv-text);
        color: var(--rv-ground);
      }
      .chip[aria-pressed="true"]:hover {
        background: var(--rv-text);
      }
      .cols,
      .row {
        display: grid;
        grid-template-columns: 84px 112px minmax(0, 1.3fr) minmax(0, 1fr) 72px;
        column-gap: 20px;
        align-items: center;
      }
      .cols {
        padding: 0 0 6px;
        border-bottom: 1px solid var(--rv-rule-strong);
        color: var(--rv-muted);
        font-size: 13px;
        font-weight: 500;
      }
      /* One camera's own list: no column for it. */
      :host([single]) .cols,
      :host([single]) .row {
        grid-template-columns: 84px 112px minmax(0, 1fr) 72px;
      }
      :host([single]) .cam,
      :host([single]) .cols > :nth-child(4) {
        display: none;
      }
      /* A run of motion: one low line between the events that say more. */
      .run {
        display: flex;
        align-items: center;
        gap: 20px;
        width: calc(100% + 16px);
        min-height: 44px;
        margin: 0 -8px;
        padding: 0 8px;
        border: 0;
        border-radius: 0;
        background: transparent;
        color: inherit;
        font-size: 15px;
        font-weight: 400;
        text-align: left;
      }
      .run:hover:not(:disabled) {
        background: var(--rv-ground-2);
      }
      .run:focus-visible {
        outline-offset: -2px;
      }
      .row.quiet {
        min-height: 44px;
      }
      .quiet .t {
        font-size: 17px;
      }
      .quiet:not(.new) .t,
      .quiet .ev svg {
        color: var(--rv-muted);
      }
      .quiet .ev {
        font-size: 15px;
        font-weight: 400;
      }
      .quiet .thumb {
        visibility: hidden;
        height: 0;
      }
      .run .span {
        flex: none;
        width: 216px;
        color: var(--rv-muted);
        font-family: var(--rv-font-cond);
        font-size: 17px;
        font-weight: 600;
      }
      .run .what,
      .run .where {
        display: flex;
        align-items: center;
        gap: 10px;
        min-width: 0;
      }
      .run .where {
        gap: 4px;
        margin-left: auto;
      }
      .run .what svg {
        width: 22px;
        height: 22px;
        flex: none;
        color: var(--rv-muted);
      }
      .run > svg {
        flex: none;
        width: 18px;
        height: 18px;
        color: var(--rv-muted);
      }
      :host([single]) .run > svg {
        margin-left: auto;
      }
      .run[aria-expanded="true"] > svg {
        transform: rotate(180deg);
      }
      .run .plat {
        min-width: 20px;
        height: 20px;
        font-size: 13px;
      }
      .fold > .rows {
        border-top: 1px solid var(--rv-rule);
      }
      .fold > .rows > li:last-child {
        border-bottom: 0;
      }
      .right {
        text-align: right;
      }
      ol {
        list-style: none;
        margin: 0;
        padding: 0;
      }
      li {
        border-bottom: 1px solid var(--rv-rule);
      }
      .row {
        /* Its words line up with the page; its hover fill stands 8 px out. */
        width: calc(100% + 16px);
        margin: 0 -8px;
        min-height: 76px;
        padding: 0 8px;
        border: none;
        border-radius: 0;
        background: transparent;
        color: inherit;
        text-align: left;
        font-weight: 400;
      }
      .row:hover:not(:disabled) {
        background: var(--rv-ground-2);
      }
      .row:focus-visible {
        outline-offset: -2px;
      }
      .t {
        font-family: var(--rv-font-cond);
        font-size: 32px;
        font-weight: 600;
        line-height: 1;
      }
      .new .t {
        color: var(--rv-red);
      }
      .ev {
        display: flex;
        align-items: center;
        gap: 10px;
        min-width: 0;
        font-size: 17px;
        font-weight: 500;
      }
      .ev svg {
        width: 22px;
        height: 22px;
        flex: none;
      }
      .tag {
        color: var(--rv-red);
        font-size: 13px;
        font-weight: 600;
      }
      .ev .badge {
        flex: none;
      }
      /* Why a row is unusual: a disclosure under it, in line with its event. */
      .why {
        margin-top: -12px;
        padding: 0 0 8px 236px;
      }
      .why > summary {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        min-height: 32px;
        color: var(--rv-action);
        font-size: 13px;
        font-weight: 500;
      }
      .why rv-unusual-reason {
        margin-top: 6px;
        max-width: 720px;
      }
      .why p {
        margin: 8px 0 0;
      }
      .cam {
        display: flex;
        align-items: center;
        gap: 10px;
        min-width: 0;
        font-size: 15px;
      }
      .name {
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .plat {
        flex: none;
        min-width: 26px;
        height: 26px;
        padding: 0 4px;
        box-sizing: border-box;
        display: grid;
        place-items: center;
        background: var(--rv-platform);
        color: var(--rv-on-rail);
        font-family: var(--rv-font-cond);
        font-size: 15px;
        font-weight: 600;
        line-height: 1;
      }
      .len {
        text-align: right;
        color: var(--rv-muted);
        font-size: 15px;
      }
      .thumb {
        width: 112px;
        height: 63px;
        background: var(--rv-board);
        overflow: hidden;
      }
      .thumb img {
        display: block;
        width: 100%;
        height: 100%;
        object-fit: cover;
      }
      .meta {
        display: none;
      }
      .found {
        animation: found 1.6s ease-out;
      }
      @keyframes found {
        0%,
        40% {
          background: var(--rv-ground-2);
          box-shadow: inset 3px 0 0 var(--rv-text);
        }
      }
      .arrived {
        animation: arrive 0.5s cubic-bezier(0.16, 1, 0.3, 1);
      }
      @keyframes arrive {
        from {
          opacity: 0;
          transform: translateY(-8px);
        }
      }
      .more {
        margin: 10px 0 0 -4px;
      }
      .empty {
        padding: 14px 0;
      }
      .failed {
        margin: 12px 0 0;
        padding: 8px 12px;
        background: var(--rv-fault);
        color: var(--rv-on-fault);
        font-size: 15px;
      }
      @container (max-width: 640px) {
        /* The count under the title, so the buttons keep to one line. */
        .head {
          flex-wrap: wrap;
          row-gap: 0;
        }
        .head button {
          white-space: nowrap;
        }
        .count {
          order: 1;
          flex-basis: 100%;
        }
        .untitled .count {
          order: 0;
          flex: 1;
        }
        .cols {
          display: none;
        }
        .row {
          grid-template-columns: 58px minmax(0, 1fr) 84px;
          column-gap: 12px;
          width: calc(100% + 8px);
          margin: 0 -4px;
          padding: 8px 4px;
          grid-template-areas: "t ev thumb" "t meta thumb";
        }
        :host([single]) .row {
          grid-template-columns: 58px minmax(0, 1fr) 84px;
        }
        .run {
          gap: 12px;
          width: calc(100% + 8px);
          margin: 0 -4px;
          padding: 0 4px;
        }
        /* The times over two lines would stand taller than the line is worth: only the last. */
        .run .span {
          width: 58px;
          overflow: hidden;
          font-size: 15px;
        }
        .run .what {
          gap: 8px;
          font-size: 13px;
          white-space: nowrap;
        }
        .run .what svg {
          width: 18px;
          height: 18px;
        }
        .run .where {
          display: none;
        }
        /* One line here too: what, then where. */
        .row.quiet {
          grid-template-areas: "t ev meta";
          grid-template-columns: 58px auto minmax(0, 1fr);
          padding: 0 4px;
        }
        .quiet .thumb {
          display: none;
        }
        .quiet .ev {
          font-size: 13px;
        }
        .row.quiet .t {
          font-size: 15px;
        }
        .run > svg {
          margin-left: auto;
        }
        .t {
          grid-area: t;
          font-size: 22px;
        }
        .ev {
          grid-area: ev;
          font-size: 15px;
        }
        .ev svg {
          width: 18px;
          height: 18px;
        }
        .cam,
        .len {
          display: none;
        }
        .why {
          margin-top: -8px;
          padding: 0 0 8px 70px;
        }
        .thumb {
          grid-area: thumb;
          width: 84px;
          height: 47px;
        }
        .meta {
          grid-area: meta;
          display: flex;
          align-items: center;
          gap: 8px;
          min-width: 0;
          color: var(--rv-muted);
          font-size: 13px;
        }
        .meta .plat {
          min-width: 20px;
          height: 20px;
          font-size: 13px;
        }
      }
      @media (max-width: 600px) {
        :host {
          padding: 14px 12px 32px;
        }
      }
      @media (prefers-reduced-motion: reduce) {
        .arrived {
          animation: none;
        }
      }
    `,
  ];
}

function failedNote(names: string[], today: boolean): string {
  return `${names.join(", ")}: ${today ? "today's" : "this day's"} recordings could not be searched, so some events may be missing.`;
}

/**
 * Why an event is unusual, short: what its sentence says after the dash
 * ("Person at 03:12 on Doorbell — seen twice in 3 weeks": the row above
 * already says the rest).
 */
export function whyShort(reason: string): string {
  const said = reason.split(" — ")[1]?.replace(/\.$/, "");
  return said ? said.charAt(0).toUpperCase() + said.slice(1) : "Why it is unusual";
}

function eventKey(event: RecentEvent): string {
  return `${event.camera_id}:${String(event.start)}`;
}

function platform(
  camera: BoardCamera | undefined,
): TemplateResult | typeof nothing {
  return camera
    ? html`<span class="plat" aria-hidden="true">${camera.number}</span>`
    : nothing;
}

export function eventLabel(types: readonly string[]): string {
  return shownTypes(types).map(typeLabel).join(" · ");
}

/** The pictogram: a ring at the door first, then the most specific type. */
export function pictogram(types: readonly string[]): IconName {
  if (types.includes("DOORBELL")) return "visitor";
  switch (primaryType(types)) {
    case "PERSON":
    case "FACE":
      return "person";
    case "VEHICLE":
      return "vehicle";
    case "ANIMAL":
      return "animal";
    case "PACKAGE":
    case "FORGOTTEN_ITEM":
    case "TAKEN_ITEM":
      return "package";
    default:
      return "motion";
  }
}

/** A length as m:ss (h:mm:ss from an hour). */
export function formatLength(ms: number): string {
  const total = Math.max(0, Math.round(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = String(total % 60).padStart(2, "0");
  return h
    ? `${String(h)}:${String(m).padStart(2, "0")}:${s}`
    : `${String(m)}:${s}`;
}

if (!customElements.get("rv-timetable")) {
  customElements.define("rv-timetable", RvTimetable);
}

declare global {
  interface HTMLElementTagNameMap {
    "rv-timetable": RvTimetable;
  }
}
