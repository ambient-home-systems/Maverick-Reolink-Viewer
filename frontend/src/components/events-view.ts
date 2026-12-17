import {
  LitElement,
  css,
  html,
  nothing,
  type PropertyValues,
  type TemplateResult,
} from "lit";

import { fetchEventDays, markEventSeen } from "../api";
import { icon } from "../icons";
import "../playback/calendar";
import { dateIn, dayWindow, firstDayOfWeek } from "../playback/time";
import { shownTypes, sortTypes, typeLabel } from "../playback/timeline-math";
import { sharedStyles } from "../styles";
import type { HomeAssistant, RecentEvent, RecentEvents, UnusualMarks } from "../types";
import { markRows, rowKey, type MarkedRows } from "../unusual";
import "./day-chart";
import type { BoardCamera } from "./live-grid";
import { navigate } from "./navigation";
import { pictogram } from "./timetable";
import "./timetable";
import { dayControl, dayControlStyles } from "./day-control";

/** Lines of the day shown at first, newest first; the chart over them finds any event, and "Show all" the rest. */
export const DAY_ROWS = 40;

/**
 * Reolink > Events: any day's events across cameras, every one, as a
 * timetable. A day picker (the day before and after, and a calendar with the
 * days that have recordings), the day at a glance (a line per camera, whose
 * names filter the list), and filters by what was seen.
 */
export class RvEvents extends LitElement {
  static override properties = {
    hass: { attribute: false },
    cameras: { attribute: false },
    date: { attribute: false },
    _feed: { state: true },
    _calendar: { state: true },
    _month: { state: true },
    _days: { state: true },
    _daysLoading: { state: true },
    _cameraFilter: { state: true },
    _typeFilter: { state: true },
    _unusualOnly: { state: true },
    _marks: { state: true },
  };

  declare hass: HomeAssistant | undefined;
  /** The board's cameras, numbered. */
  declare cameras: BoardCamera[];
  /** The day shown (YYYY-MM-DD); undefined: today. */
  declare date: string | undefined;
  declare _feed: RecentEvents | undefined;
  /** The calendar is open. */
  declare _calendar: boolean;
  declare _month: { year: number; month: number } | undefined;
  /** Days of `_month` with recordings on any camera. */
  declare _days: ReadonlySet<number>;
  declare _daysLoading: boolean;
  declare _cameraFilter: ReadonlySet<string>;
  declare _typeFilter: ReadonlySet<string>;
  /** Only the rows marked unusual. */
  declare _unusualOnly: boolean;
  /** The day's marks, as the timetable read them. */
  declare _marks: UnusualMarks | undefined;

  /** The marks joined to the feed they were joined for, for the chart. */
  private _joined: { feed: RecentEvents; marks: UnusualMarks; rows: MarkedRows } | undefined;
  private _monthSeq = 0;

  constructor() {
    super();
    this.cameras = [];
    this._calendar = false;
    this._days = new Set();
    this._daysLoading = false;
    this._cameraFilter = new Set();
    this._typeFilter = new Set();
    this._unusualOnly = false;
  }

  private get _zone(): string | undefined {
    return this.hass?.config?.time_zone;
  }

  private get _today(): string {
    return dateIn(Date.now(), this._zone);
  }

  /** The day shown. */
  private get _day(): string {
    return this.date ?? this._today;
  }

  protected override willUpdate(changed: PropertyValues<this>): void {
    if (changed.has("date")) {
      this._feed = undefined;
      this._marks = undefined;
    }
    if ((changed.has("date") || changed.has("hass")) && this.hass) {
      const [year, month] = this._day.split("-").map(Number);
      if (
        year &&
        month &&
        (this._month?.year !== year || this._month.month !== month)
      ) {
        void this._loadMonth(year, month);
      }
    }
  }

  private async _loadMonth(year: number, month: number): Promise<void> {
    const hass = this.hass;
    if (!hass) return;
    const seq = ++this._monthSeq;
    this._month = { year, month };
    this._daysLoading = true;
    try {
      const { days } = await fetchEventDays(hass, year, month);
      if (seq === this._monthSeq) this._days = new Set(days);
    } catch {
      if (seq === this._monthSeq) this._days = new Set();
    } finally {
      if (seq === this._monthSeq) this._daysLoading = false;
    }
  }

  /** Show a day (today has no date in the URL). */
  private _go(date: string): void {
    this._calendar = false;
    navigate(
      this,
      date >= this._today ? { view: "events" } : { view: "events", date },
    );
  }

  private _toggle<T>(set: ReadonlySet<T>, value: T): ReadonlySet<T> {
    const next = new Set(set);
    if (!next.delete(value)) next.add(value);
    return next;
  }

  protected override render(): TemplateResult {
    const day = this._day;
    const today = day === this._today;
    return html`<div class="head">
        <h1>Events</h1>
        ${dayControl({
          date: day,
          today: this._today,
          open: this._calendar,
          go: (date) => {
            this._go(date);
          },
          toggle: () => {
            this._calendar = !this._calendar;
          },
        })}
      </div>
      ${this._calendar && this._month ? this._renderCalendar(day) : nothing}
      ${this._renderChart(today)} ${this._renderFilters()}
      <rv-timetable
        .hass=${this.hass}
        .cameras=${this.cameras}
        .date=${this.date}
        .heading=${""}
        .limit=${DAY_ROWS}
        .cameraFilter=${this._cameraFilter}
        .typeFilter=${this._typeFilter}
        .unusualOnly=${this._unusualOnly}
        @rv-timetable-feed=${(e: CustomEvent<{ feed: RecentEvents }>) => {
          this._feed = e.detail.feed;
        }}
        @rv-timetable-marks=${(e: CustomEvent<{ marks: UnusualMarks }>) => {
          this._marks = e.detail.marks;
        }}
      ></rv-timetable>`;
  }

  private _renderCalendar(day: string): TemplateResult {
    const month = this._month ?? { year: 0, month: 0 };
    return html`<div class="calendar">
      <rv-calendar
        .year=${month.year}
        .month=${month.month}
        .days=${this._days}
        .selected=${day}
        .today=${this._today}
        .firstDay=${firstDayOfWeek(this.hass?.locale?.language)}
        ?loading=${this._daysLoading}
        @rv-month=${(e: CustomEvent<{ year: number; month: number }>) =>
          void this._loadMonth(e.detail.year, e.detail.month)}
        @rv-day=${(e: CustomEvent<{ date: string }>) => {
          this._go(e.detail.date);
        }}
      ></rv-calendar>
    </div>`;
  }

  /** The day's start and end. */
  private get _window(): [number, number] {
    return dayWindow(this._day, this._zone);
  }

  /** The day's marks joined to its events (once per read of either). */
  private _marked(): MarkedRows | undefined {
    const feed = this._feed;
    const marks = this._marks;
    if (!feed || !marks?.enabled) return undefined;
    if (this._joined?.feed !== feed || this._joined.marks !== marks) {
      this._joined = { feed, marks, rows: markRows(feed.events, marks.marks, ...this._window) };
    }
    return this._joined.rows;
  }

  /** The day at a glance: a line per camera that saw something. */
  private _renderChart(today: boolean): TemplateResult | typeof nothing {
    const marked = this._marked();
    const events = [...(this._feed?.events ?? []), ...(marked?.journal ?? [])];
    if (!events.length) return nothing;
    const present = new Set(events.map((e) => e.camera_id));
    const [from, to] = this._window;
    return html`<rv-day-chart
      .hass=${this.hass}
      .cameras=${this.cameras.filter((c) => present.has(c.id) || this._cameraFilter.has(c.id))}
      .events=${events}
      .from=${from}
      .to=${to}
      .now=${today ? Date.now() : undefined}
      .chosen=${this._cameraFilter}
      .types=${this._typeFilter}
      .only=${this._unusualOnly ? (e: RecentEvent) => marked?.marks.has(rowKey(e)) === true : undefined}
      @rv-chart-camera=${(e: CustomEvent<{ cameraId: string }>) => {
        this._cameraFilter = this._toggle(this._cameraFilter, e.detail.cameraId);
      }}
      @rv-chart-open=${(e: CustomEvent<{ event: RecentEvent }>) => {
        this._open(e.detail.event);
      }}
      @rv-chart-find=${(e: CustomEvent<{ event: RecentEvent }>) => {
        this.renderRoot.querySelector("rv-timetable")?.find(e.detail.event).catch(() => undefined);
      }}
    ></rv-day-chart>`;
  }

  /** Open an event's recording, as its row does. */
  private _open(event: RecentEvent): void {
    if (this.hass && event.new) markEventSeen(this.hass, event.camera_id, event.start).catch(() => undefined);
    navigate(this, { view: "playback", id: event.camera_id, at: event.start });
  }

  /** The kinds of event in the day, to show only some (the chart's names do the cameras). */
  private _renderFilters(): TemplateResult | typeof nothing {
    const events = this._feed?.events ?? [];
    const types = [
      ...new Set([
        ...events.flatMap((e) => shownTypes(e.types)),
        ...this._typeFilter,
      ]),
    ];
    const marks = this._marks?.enabled ? this._marks : undefined;
    if (!types.length && !marks) return nothing;
    // How many of each, on the cameras chosen.
    const seen = events.filter((e) => !this._cameraFilter.size || this._cameraFilter.has(e.camera_id));
    const any =
      this._cameraFilter.size > 0 ||
      this._typeFilter.size > 0 ||
      this._unusualOnly;
    return html`<div class="filters">
      ${types.length
        ? html`<div class="group" role="group" aria-label="What was detected">
            ${sortTypes(types).map(
              (t) =>
                html`<button
                  class="chip"
                  aria-pressed=${this._typeFilter.has(t) ? "true" : "false"}
                  @click=${() => {
                    this._typeFilter = this._toggle(this._typeFilter, t);
                  }}
                >
                  ${icon(pictogram([t]))}${typeLabel(t)}
                  <span class="n">${seen.filter((e) => shownTypes(e.types).includes(t)).length}</span>
                </button>`,
            )}
          </div>`
        : nothing}
      ${marks ? this._renderUnusual(marks) : nothing}
      ${any
        ? html`<button
            class="text clear"
            @click=${() => {
              this._cameraFilter = new Set();
              this._typeFilter = new Set();
              this._unusualOnly = false;
            }}
          >
            Show every event
          </button>`
        : nothing}
    </div>`;
  }

  /** Only what is unusual; "Learning…" while no camera marks yet. */
  private _renderUnusual(marks: UnusualMarks): TemplateResult {
    const marking =
      marks.built !== false &&
      Object.values(marks.cameras).some((camera) => camera.marking);
    return html`<div class="group" role="group" aria-label="Unusual events">
      ${marking
        ? html`<button
            class="chip plain"
            aria-pressed=${this._unusualOnly ? "true" : "false"}
            @click=${() => {
              this._unusualOnly = !this._unusualOnly;
            }}
          >
            Unusual
          </button>`
        : html`<button class="chip plain" disabled>Learning…</button>`}
    </div>`;
  }

  static override styles = [
    sharedStyles,
    dayControlStyles,
    css`
      :host {
        display: block;
        container-type: inline-size;
      }
      .head {
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: 12px 24px;
        padding: 20px 24px 14px;
      }
      h1 {
        margin: 0;
        font-family: var(--rv-font-cond);
        font-size: 28px;
        font-weight: 600;
        line-height: 1.1;
      }
      .calendar {
        padding: 0 24px 14px;
      }
      rv-calendar {
        display: block;
        max-width: 340px;
      }
      @container (max-width: 600px) {
        rv-calendar {
          --rv-calendar-target: 44px;
        }
      }
      rv-day-chart {
        padding: 0 24px 16px;
      }
      /* One row: what was seen, then a rule, then what is unusual. */
      .filters {
        display: flex;
        align-items: center;
        gap: 6px 12px;
        flex-wrap: wrap;
        padding: 0 24px 2px;
      }
      .group {
        display: flex;
        align-items: center;
        gap: 6px;
        max-width: 100%;
      }
      .group + .group {
        padding-left: 12px;
        border-left: 1px solid var(--rv-rule);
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
      .chip svg {
        width: 18px;
        height: 18px;
        margin-left: 4px;
      }
      .chip.plain {
        padding: 0 12px;
      }
      .chip .n {
        color: var(--rv-muted);
        font-family: var(--rv-font-cond);
        font-weight: 600;
      }
      .chip[aria-pressed="true"] .n {
        color: inherit;
      }
      .chip[aria-pressed="true"] {
        background: var(--rv-text);
        border-color: var(--rv-text);
        color: var(--rv-ground);
      }
      .chip[aria-pressed="true"]:hover {
        background: var(--rv-text);
      }
      @media (max-width: 600px) {
        .head {
          padding: 14px 12px 10px;
        }
        .calendar,
        rv-day-chart,
        .filters {
          padding-left: 12px;
          padding-right: 12px;
        }
        /* One row that scrolls, whatever the day saw. */
        .filters {
          flex-wrap: nowrap;
          overflow-x: auto;
          scrollbar-width: none;
        }
        .group,
        .clear {
          flex: none;
          max-width: none;
        }
      }
    `,
  ];
}

if (!customElements.get("rv-events")) {
  customElements.define("rv-events", RvEvents);
}

declare global {
  interface HTMLElementTagNameMap {
    "rv-events": RvEvents;
  }
}
