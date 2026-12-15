import { LitElement, css, html, nothing, type PropertyValues, type TemplateResult } from "lit";

import { eventLabel, formatLength, nowRule, nowRuleStyles, pictogram } from "../components/timetable";
import { icon } from "../icons";
import { sharedStyles } from "../styles";
import type { TimelineEvent } from "../types";
import { formatClock } from "./time";

/** Show this many events at first; more on request. */
export const PAGE = 60;

/**
 * The day's events as the Timetable's rows (newest first): the time, what was
 * seen, how long and a thumbnail; on today, under the red line at the time
 * now. The one playing has an ink bar at its left; one this user has not
 * opened, a red time and "New". Clicking a row plays it. Events: `rv-pick`
 * ({event}); `rv-thumbs-needed` ({times}) asks the page for thumbnail URLs of
 * the rows on show; `rv-show-all` asks for every event (the filters chose none
 * of the day's).
 */
export class RvEventList extends LitElement {
  static override properties = {
    events: { attribute: false },
    thumbs: { attribute: false },
    current: { attribute: false },
    playing: { attribute: false },
    paused: { attribute: false },
    starting: { attribute: false },
    timeZone: { attribute: false },
    now: { attribute: false },
    filtered: { attribute: false },
    _shown: { state: true },
  };

  declare events: TimelineEvent[];
  /** Thumbnail URL by event start time. */
  declare thumbs: ReadonlyMap<number, string>;
  declare current: number | undefined;
  /** A recording is loaded at `current` (else the row there is only selected). */
  declare playing: boolean;
  /** The recording loaded is paused: the row says "Paused". */
  declare paused: boolean;
  /** A start is on its way at `current`: the row says "Starting". */
  declare starting: boolean;
  declare timeZone: string | undefined;
  /** Today: the time now, ruled in red above the rows. */
  declare now: number | undefined;
  /** The filters hide some of the day's events. */
  declare filtered: boolean;
  declare _shown: number;

  constructor() {
    super();
    this.events = [];
    this.thumbs = new Map();
    this.playing = false;
    this.paused = false;
    this.starting = false;
    this.filtered = false;
    this._shown = PAGE;
  }

  /** The events on show, newest first. */
  get visible(): TimelineEvent[] {
    return [...this.events].reverse().slice(0, this._shown);
  }

  /** The start of the event at `current`, if one is (the row marked). */
  private _activeAt(at: number | undefined): number | undefined {
    if (at === undefined) return undefined;
    return this.events.find((e) => at >= e.start && at < e.end)?.start;
  }

  /**
   * Dragging the timeline moves `current` many times a second: the rows change
   * only when the marked event does.
   */
  protected override shouldUpdate(changed: PropertyValues<this>): boolean {
    if (changed.size !== 1 || !changed.has("current")) return true;
    const before = changed.get("current");
    return this._activeAt(before) !== this._activeAt(this.current);
  }

  protected override updated(): void {
    const missing = this.visible.filter((e) => !this.thumbs.has(e.start)).map((e) => e.start);
    if (missing.length) {
      this.dispatchEvent(
        new CustomEvent("rv-thumbs-needed", { detail: { times: missing }, bubbles: true, composed: true }),
      );
    }
  }

  private _row(event: TimelineEvent): TemplateResult {
    const thumb = this.thumbs.get(event.start);
    const active = this.current !== undefined && this.current >= event.start && this.current < event.end;
    const label = eventLabel(event.types);
    return html`<li>
      <button
        class="row ${active ? "active" : ""} ${event.new ? "new" : ""}"
        aria-current=${active ? "true" : "false"}
        @click=${() => {
          this.dispatchEvent(new CustomEvent("rv-pick", { detail: { event }, bubbles: true, composed: true }));
        }}
      >
        <span class="t">${formatClock(event.start, this.timeZone)}</span>
        <span class="ev">
          ${icon(pictogram(event.types))}<span class="label">${label}</span>
        </span>
        <span class="meta">
          ${active ? html`<span class="tag">${rowState(this.starting, this.playing, this.paused)}</span>` : nothing}
          <span class="len">${formatLength(event.end - event.start)}</span>
          ${event.new ? html`<span class="new-tag">New</span>` : nothing}
          ${event.ambiguous
            ? html`<span title="Recorded in the hour repeated when clocks went back">time ±1 h</span>`
            : nothing}
        </span>
        <span class="thumb">${thumb ? html`<img src=${thumb} alt="" loading="lazy" decoding="async" />` : nothing}</span>
      </button>
    </li>`;
  }

  protected override render(): TemplateResult {
    const rule = this.now === undefined ? nothing : nowRule(this.now, this.timeZone);
    if (!this.events.length) {
      return html`${rule}${this.filtered
        ? html`<p class="muted empty">
            No events for the chosen kinds.
            <button class="text" @click=${() => {
              this.dispatchEvent(new CustomEvent("rv-show-all", { bubbles: true, composed: true }));
            }}>Show every event</button>
          </p>`
        : html`<p class="muted empty">No events on this day.</p>`}`;
    }
    const rest = this.events.length - this._shown;
    return html`${rule}<ol>
        ${this.visible.map((e) => this._row(e))}
      </ol>
      ${rest > 0
        ? html`<button class="text more" @click=${() => {
            this._shown += PAGE;
          }}>Show ${Math.min(rest, PAGE)} more (${rest} left)</button>`
        : nothing}`;
  }

  static override styles = [
    sharedStyles,
    nowRuleStyles,
    css`
      :host {
        display: block;
        container-type: inline-size;
      }
      ol {
        list-style: none;
        margin: 0;
        padding: 0;
        border-top: 1px solid var(--rv-rule-strong);
      }
      .now + ol {
        border-top: none;
      }
      li {
        border-bottom: 1px solid var(--rv-rule);
      }
      .row {
        display: grid;
        grid-template-columns: 60px minmax(0, 1fr) 84px;
        grid-template-areas: "t ev thumb" "t meta thumb";
        column-gap: 14px;
        align-items: center;
        width: 100%;
        min-height: 62px;
        padding: 8px 8px 8px 14px;
        border: none;
        border-radius: 0;
        background: transparent;
        color: inherit;
        text-align: left;
        font-weight: 400;
        transition: background-color 0.15s;
      }
      @media (hover: hover) {
        .row:hover:not(:disabled) {
          background: var(--rv-ground-2);
        }
      }
      .row:focus-visible {
        outline-offset: -2px;
      }
      /* The one playing: an ink bar at its left (hover keeps ground-2). */
      .row.active {
        box-shadow: inset 3px 0 0 var(--rv-text);
      }
      .t {
        grid-area: t;
        font-family: var(--rv-font-cond);
        font-size: 22px;
        font-weight: 600;
        line-height: 1;
        font-variant-numeric: tabular-nums;
        white-space: nowrap;
      }
      .new .t {
        color: var(--rv-red);
      }
      .ev {
        grid-area: ev;
        display: flex;
        align-items: center;
        gap: 8px;
        min-width: 0;
        font-size: 15px;
        font-weight: 500;
      }
      .ev svg {
        flex: none;
        width: 18px;
        height: 18px;
      }
      .label {
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .new-tag {
        flex: none;
        color: var(--rv-red);
        font-size: 13px;
        font-weight: 600;
      }
      .meta {
        grid-area: meta;
        display: flex;
        flex-wrap: wrap;
        gap: 0 8px;
        color: var(--rv-muted);
        font-size: 13px;
        font-weight: 500;
      }
      /* A length, as the clock and the picture's count: Barlow Semi Condensed 600. */
      .len {
        font-family: var(--rv-font-cond);
        font-weight: 600;
        font-variant-numeric: tabular-nums;
      }
      .tag {
        color: var(--rv-text);
        font-weight: 600;
      }
      /* Pictures always sit on ink. */
      .thumb {
        grid-area: thumb;
        width: 84px;
        height: 47px;
        background: var(--rv-board);
        overflow: hidden;
      }
      .thumb img {
        display: block;
        width: 100%;
        height: 100%;
        object-fit: cover;
      }
      .more {
        margin-top: 8px;
        padding-left: 0;
      }
      .empty {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 4px 14px;
        margin: 14px 0;
      }
      /* Wide: the Timetable's sizes. */
      @container (min-width: 640px) {
        .row {
          grid-template-columns: 84px minmax(0, 1fr) 104px;
          column-gap: 20px;
        }
        .t {
          font-size: 32px;
        }
        .ev {
          font-size: 17px;
        }
        .thumb {
          width: 104px;
          height: 58px;
        }
      }
      /* Narrow: "Show every event" and "Show more" a finger's size. */
      @container (max-width: 600px) {
        button.text {
          min-height: 44px;
        }
      }
      @media (prefers-reduced-motion: reduce) {
        .row {
          transition: none;
        }
      }
    `,
  ];
}

/** What the open row says: "Starting", "Playing", "Paused", else "Selected" (nothing loaded). */
export function rowState(starting: boolean, playing: boolean, paused: boolean): string {
  if (starting) return "Starting";
  if (!playing) return "Selected";
  return paused ? "Paused" : "Playing";
}

if (!customElements.get("rv-event-list")) {
  customElements.define("rv-event-list", RvEventList);
}

declare global {
  interface HTMLElementTagNameMap {
    "rv-event-list": RvEventList;
  }
}
