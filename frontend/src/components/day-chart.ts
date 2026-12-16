import { LitElement, css, html, nothing, type PropertyValues, type TemplateResult } from "lit";

import { fetchThumbnailUrls } from "../api";
import { formatClock } from "../playback/time";
import { HOUR, motionOnly, shownTypes } from "../playback/timeline-math";
import { sharedStyles } from "../styles";
import type { HomeAssistant, RecentEvent } from "../types";
import type { BoardCamera } from "./live-grid";
import { eventLabel } from "./timetable";

/** Fired when a camera's line is pressed by its name: `{ cameraId }` (show only it, or all again). */
export const CHART_CAMERA_EVENT = "rv-chart-camera";
/** Fired when a mark is pressed: `{ event }`, its recording to open. */
export const CHART_OPEN_EVENT = "rv-chart-open";
/** Fired when the phone's single line is pressed: `{ event }`, its row to show. */
export const CHART_FIND_EVENT = "rv-chart-find";

/** Narrower than this, every camera shares one line and a press finds the row. */
const NARROW_PX = 640;
/** A pointer this near a mark (px) is on it. */
const REACH_PX = 14;
/** Rest on a mark this long before its picture is asked for. */
const PICTURE_DELAY_MS = 120;
const THUMB_BUCKET_S = 10;
const READOUT_PX = 224;

/**
 * The day at a glance: one line per camera from midnight to midnight, a mark
 * at each event, as a railway's graphic timetable shows its trains. People,
 * vehicles, animals and the like stand tall; motion alone stays low, so what
 * matters shows first. What this user has not opened is red.
 *
 * The marks are a way in for a mouse or a finger. The list under the chart
 * has every event for the keyboard and a screen reader, so they are hidden
 * from both; a camera's name is a real button that filters the list.
 */
export class RvDayChart extends LitElement {
  static override properties = {
    hass: { attribute: false },
    cameras: { attribute: false },
    events: { attribute: false },
    from: { attribute: false },
    to: { attribute: false },
    now: { attribute: false },
    chosen: { attribute: false },
    types: { attribute: false },
    only: { attribute: false },
    _width: { state: true },
    _at: { state: true },
    _pictures: { state: true },
  };

  declare hass: HomeAssistant | undefined;
  /** The cameras with events that day, numbered. */
  declare cameras: readonly BoardCamera[];
  declare events: readonly RecentEvent[];
  /** The day's start and end (epoch ms). */
  declare from: number;
  declare to: number;
  /** The time now, on today. */
  declare now: number | undefined;
  /** Only these cameras are shown in the list (none: all). */
  declare chosen: ReadonlySet<string>;
  /** Only these types are shown in the list (none: all). */
  declare types: ReadonlySet<string>;
  /** Only events that pass this are shown in the list ("Unusual"); undefined: all. */
  declare only: ((event: RecentEvent) => boolean) | undefined;
  declare _width: number;
  /** The mark under the pointer. */
  declare _at: RecentEvent | undefined;
  declare _pictures: ReadonlyMap<RecentEvent, string>;

  private _resize: ResizeObserver | undefined;
  private _ask: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    super();
    this.cameras = [];
    this.events = [];
    this.from = 0;
    this.to = 1;
    this.chosen = new Set();
    this.types = new Set();
    this._width = 0;
    this._pictures = new Map();
  }

  override connectedCallback(): void {
    super.connectedCallback();
    if (typeof ResizeObserver === "undefined") return;
    this._resize = new ResizeObserver((entries) => {
      this._width = entries.at(-1)?.contentRect.width ?? this._width;
    });
    this._resize.observe(this);
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this._resize?.disconnect();
    clearTimeout(this._ask);
  }

  protected override willUpdate(changed: PropertyValues<this>): void {
    if (changed.has("from")) {
      this._at = undefined;
      this._pictures = new Map();
    }
  }

  private get _narrow(): boolean {
    return this._width > 0 && this._width < NARROW_PX;
  }

  private _share(ms: number): number {
    return Math.min(1, Math.max(0, (ms - this.from) / (this.to - this.from)));
  }

  /** Whether the list under the chart shows an event. */
  private _listed(event: RecentEvent): boolean {
    return (
      (!this.chosen.size || this.chosen.has(event.camera_id)) &&
      (!this.types.size || shownTypes(event.types).some((t) => this.types.has(t))) &&
      (!this.only || this.only(event))
    );
  }

  /** The listed event nearest a pointer on a line, within `reach` px of it. */
  private _nearest(e: MouseEvent, events: readonly RecentEvent[], reach: number): RecentEvent | undefined {
    const box = (e.currentTarget as HTMLElement).getBoundingClientRect();
    if (!box.width) return undefined;
    const x = e.clientX - box.left;
    let best: RecentEvent | undefined;
    let distance = reach;
    for (const event of events) {
      if (!this._listed(event)) continue;
      const left = this._share(event.start) * box.width;
      const right = Math.max(left + 3, this._share(event.end) * box.width);
      const away = x < left ? left - x : x > right ? x - right : 0;
      if (away <= distance) {
        best = event;
        distance = away;
      }
    }
    return best;
  }

  private _point(event: RecentEvent | undefined): void {
    if (event === this._at) return;
    this._at = event;
    clearTimeout(this._ask);
    if (event && !this._pictures.has(event)) this._ask = setTimeout(() => void this._picture(event), PICTURE_DELAY_MS);
  }

  private async _picture(event: RecentEvent): Promise<void> {
    if (!this.hass) return;
    try {
      const { urls } = await fetchThumbnailUrls(this.hass, event.camera_id, [event.start], THUMB_BUCKET_S);
      const url = urls[0]?.url;
      if (url) this._pictures = new Map([...this._pictures, [event, url]]);
    } catch {
      // No picture: the readout still says what and when.
    }
  }

  private _send(type: string, detail: unknown): void {
    this.dispatchEvent(new CustomEvent(type, { detail, bubbles: true, composed: true }));
  }

  protected override render(): TemplateResult {
    const narrow = this._narrow;
    return html`${narrow
        ? html`<div class="chips" role="group" aria-label="Cameras">${this.cameras.map((c) => this._renderName(c))}</div>`
        : nothing}
    <div class="chart ${narrow ? "narrow" : ""}" role=${narrow ? nothing : "group"} aria-label=${narrow ? nothing : "Cameras"}>
      ${this._renderHours(narrow ? 6 : 3)}
      ${narrow
        ? this._renderLine(this.events, (e) => {
            const event = this._nearest(e, this.events, Number.POSITIVE_INFINITY);
            if (event) this._send(CHART_FIND_EVENT, { event });
          })
        : this.cameras.map((camera) => this._renderCamera(camera))}
      ${this._at && !narrow ? this._renderReadout(this._at) : nothing}
    </div>`;
  }

  private _renderHours(step: number): TemplateResult {
    const zone = this.hass?.config?.time_zone;
    const ticks: number[] = [];
    for (let t = this.from; t < this.to; t += step * HOUR) ticks.push(t);
    const now = this.now;
    // An hour whose label would run into the time now gives way to it.
    const clear = (t: number) => now === undefined || Math.abs(t - now) > step * HOUR * 0.45;
    return html`<div class="hours" aria-hidden="true">
      ${ticks.filter(clear).map((t) => html`<span style=${`left: ${percent(this._share(t))}`}>${formatClock(t, zone)}</span>`)}
      ${now !== undefined
        ? html`<b class=${this._share(now) > 0.9 ? "end" : ""} style=${`left: ${percent(this._share(now))}`}>${formatClock(now, zone)}</b>`
        : nothing}
    </div>`;
  }

  /** A camera's name: pressed, the list shows only it (and any other pressed). */
  private _renderName(camera: BoardCamera): TemplateResult {
    return html`<button
      class="chip"
      aria-pressed=${this.chosen.has(camera.id) ? "true" : "false"}
      @click=${() => {
        this._send(CHART_CAMERA_EVENT, { cameraId: camera.id });
      }}
    >
      <span class="plat" aria-hidden="true">${camera.number}</span><span class="name">${camera.name}</span>
    </button>`;
  }

  private _renderCamera(camera: BoardCamera): TemplateResult {
    const events = this.events.filter((e) => e.camera_id === camera.id);
    return html`${this._renderName(camera)}
      ${this._renderLine(events, (e) => {
        const event = this._nearest(e, events, REACH_PX);
        if (event) this._send(CHART_OPEN_EVENT, { event });
      })}`;
  }

  private _renderLine(events: readonly RecentEvent[], press: (e: MouseEvent) => void): TemplateResult {
    const now = this.now;
    return html`<div
      class="line ${this._at && events.includes(this._at) ? "on" : ""}"
      aria-hidden="true"
      @click=${press}
      @mousemove=${(e: MouseEvent) => {
        this._point(this._nearest(e, events, REACH_PX));
      }}
      @mouseleave=${() => {
        this._point(undefined);
      }}
    >
      <span class="track" style=${`width: ${percent(now === undefined ? 1 : this._share(now))}`}></span>
      ${events.map((event) => {
        const left = this._share(event.start);
        const kind = [
          "mark",
          motionOnly(event) ? "low" : "",
          event.new ? "new" : "",
          this._listed(event) ? "" : "out",
          event === this._at ? "at" : "",
        ];
        return html`<span
          class=${kind.filter(Boolean).join(" ")}
          style=${`left: ${percent(left)}; width: ${percent(this._share(event.end) - left)}`}
        ></span>`;
      })}
      ${now !== undefined ? html`<span class="now" style=${`left: ${percent(this._share(now))}`}></span>` : nothing}
    </div>`;
  }

  /** What the pointer is on: its picture, the time and what was seen. */
  private _renderReadout(event: RecentEvent): TemplateResult {
    const row = this.cameras.findIndex((c) => c.id === event.camera_id);
    const url = this._pictures.get(event);
    return html`<div
      class="readout"
      aria-hidden="true"
      style=${`--row: ${String(row + 1)}; --share: ${this._share(event.start).toFixed(4)}`}
    >
      <span class="picture">${url ? html`<img src=${url} alt="" />` : nothing}</span>
      <span class="what"><b>${formatClock(event.start, this.hass?.config?.time_zone)}</b> ${eventLabel(event.types)}</span>
    </div>`;
  }

  static override styles = [
    sharedStyles,
    css`
      :host {
        display: block;
        --names: 184px;
        --line: 28px;
      }
      .chart {
        position: relative;
        display: grid;
        grid-template-columns: var(--names) minmax(0, 1fr);
        column-gap: 14px;
        border-bottom: 1px solid var(--rv-rule-strong);
      }
      .hours {
        grid-column: 2;
        position: relative;
        height: 22px;
        color: var(--rv-muted);
        font-family: var(--rv-font-cond);
        font-size: 13px;
        font-weight: 600;
      }
      .hours span,
      .hours b {
        position: absolute;
        top: 0;
        white-space: nowrap;
      }
      .hours b {
        color: var(--rv-red);
        font-weight: 600;
        transform: translateX(-50%);
      }
      .hours b.end {
        transform: translateX(-100%);
      }
      .chip {
        display: flex;
        align-items: center;
        gap: 8px;
        min-width: 0;
        min-height: 0;
        height: var(--line);
        padding: 0 8px 0 3px;
        border: 0;
        border-top: 1px solid var(--rv-rule);
        border-radius: 0;
        background: transparent;
        color: var(--rv-text);
        font-size: 15px;
        font-weight: 500;
        text-align: left;
      }
      .chip .name {
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .chip[aria-pressed="true"],
      .chip[aria-pressed="true"]:hover {
        background: var(--rv-text);
        color: var(--rv-ground);
      }
      .chip:focus-visible {
        outline-offset: -2px;
      }
      .plat {
        flex: none;
        min-width: 22px;
        height: 22px;
        padding: 0 3px;
        box-sizing: border-box;
        display: grid;
        place-items: center;
        background: var(--rv-platform);
        color: var(--rv-on-rail);
        font-family: var(--rv-font-cond);
        font-size: 13px;
        font-weight: 600;
        line-height: 1;
      }
      .line {
        position: relative;
        height: var(--line);
        border-top: 1px solid var(--rv-rule);
        box-sizing: border-box;
      }
      .line.on {
        cursor: var(--rv-pointer, pointer);
      }
      .track,
      .mark,
      .now {
        position: absolute;
        bottom: 0;
      }
      /* The day so far. */
      .track {
        left: 0;
        top: 0;
        background: var(--rv-ground-2);
      }
      .mark {
        min-width: 4px;
        height: 20px;
        background: var(--rv-text);
      }
      .mark.low {
        height: 8px;
        background: var(--rv-muted);
      }
      .mark.new {
        background: var(--rv-red);
      }
      .mark.out {
        opacity: 0.2;
      }
      .mark.at {
        outline: 2px solid var(--rv-action);
        outline-offset: 1px;
      }
      .now {
        top: 0;
        width: 2px;
        margin-left: -1px;
        background: var(--rv-red);
      }
      .readout {
        position: absolute;
        z-index: 2;
        top: calc(22px + var(--row) * var(--line) + 6px);
        left: clamp(
          0px,
          calc(var(--names) + 14px + (100% - var(--names) - 14px) * var(--share) - ${READOUT_PX / 2}px),
          calc(100% - ${READOUT_PX}px)
        );
        width: ${READOUT_PX}px;
        background: var(--rv-board);
        box-shadow: var(--rv-elevation);
        color: var(--rv-on-board);
        pointer-events: none;
      }
      .picture {
        display: block;
        aspect-ratio: 16 / 9;
      }
      .picture img {
        display: block;
        width: 100%;
        height: 100%;
        object-fit: cover;
      }
      .what {
        display: block;
        padding: 5px 8px 6px;
        overflow: hidden;
        font-size: 13px;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .what b {
        font-family: var(--rv-font-cond);
        font-size: 15px;
        font-weight: 600;
      }
      .chips {
        display: flex;
        gap: 6px;
        margin-bottom: 10px;
        overflow-x: auto;
        scrollbar-width: none;
      }
      .chips .chip {
        flex: none;
        height: 34px;
        padding: 0 12px 0 5px;
        border: 1px solid var(--rv-rule);
      }
      .chips .chip[aria-pressed="true"] {
        border-color: var(--rv-text);
      }
      /* A phone: every camera on one line, as tall as a finger. */
      .narrow {
        --line: 44px;
        display: block;
      }
      .narrow .mark {
        height: 30px;
      }
      .narrow .mark.low {
        height: 12px;
      }
    `,
  ];
}

const percent = (share: number): string => `${(share * 100).toFixed(3)}%`;

if (!customElements.get("rv-day-chart")) {
  customElements.define("rv-day-chart", RvDayChart);
}

declare global {
  interface HTMLElementTagNameMap {
    "rv-day-chart": RvDayChart;
  }
}
