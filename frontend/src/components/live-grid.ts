import { LitElement, css, html, nothing, type TemplateResult } from "lit";

import { markEventSeen, toError } from "../api";
import { isFullScreen } from "../full-screen";
import { icon } from "../icons";
import { explainLoad } from "../integration";
import { focusKeeps } from "../keys";
import { boardLayout, type BoardLayout } from "../live/board-layout";
import { LiveData, cameraFor, isWarm, liveConnection, offlineSince } from "../live/data";
import { formatClock } from "../playback/time";
import { shownTypes } from "../playback/timeline-math";
import { problem } from "../problem";
import { sharedStyles } from "../styles";
import type { HomeAssistant, LiveCamera, LiveConnection, RecentEvent } from "../types";
import type { RvLiveTile, TileEvent } from "./live-tile";
import "./live-tile";
import { rememberMode } from "../wall/remember";
import { navigate } from "./navigation";
import { eventLabel, pictogram } from "./timetable";

const GAP = 8;
/**
 * What of the window's height is not the board's pictures: the band, the
 * board's head and foot, and "Today" under it, so its events are in sight.
 */
const AROUND_PX = 236;
/** The same when the board fills the screen: its own head and foot. */
const AROUND_FULL_PX = 92;
/** A height that changes by less is a phone browser's bar coming or going: the board keeps still. */
const HEIGHT_STEP_PX = 120;

/** A camera as the board numbers it (the timetable shows the same numbers). */
export interface BoardCamera {
  id: string;
  name: string;
  number: number;
  /** The picture's width over its height, when the camera reported its size (Playback's frame takes it). */
  ratio?: number;
}

/** Fired when the board's cameras are known or change: `{ cameras: BoardCamera[] }`. */
export const BOARD_EVENT = "rv-board";

/**
 * Every camera live, on its sub stream (Reolink > Live): the live board.
 * Each tile shows the camera's last picture at once and fades into video; a
 * click opens the camera's Live tab. Tiles are numbered, and packed by the
 * camera's shape (a square doorbell runs two rows tall, a panorama two
 * columns wide), some of them larger so that the board has no empty place
 * (live/board-layout.ts). Each says its camera's last event today. While one
 * tile is full screen, the others stop.
 *
 * A camera's number on the keyboard fills the screen with it, and again goes
 * back; in full screen, another number or the arrows go to another camera.
 */
export class RvLiveGrid extends LitElement {
  static override properties = {
    hass: { attribute: false },
    events: { attribute: false },
    _full: { state: true },
    _boardFull: { state: true },
    _width: { state: true },
    _height: { state: true },
    _live: { state: true },
  };

  declare hass: HomeAssistant | undefined;
  /** Today's events, newest first (the timetable's): each tile says its camera's last. */
  declare events: readonly RecentEvent[];
  /** The camera full screen, if any. */
  declare _full: string | undefined;
  /** The whole board is in the browser's full screen. */
  declare _boardFull: boolean;
  /** The grid's width, which sets its columns and row height. */
  declare _width: number;
  /** The window's height, which the board's pictures keep to. */
  declare _height: number;
  /** The cameras playing live now. */
  declare _live: ReadonlySet<string>;

  private readonly _data = new LiveData(this);
  private _resize: ResizeObserver | undefined;
  /** The cameras last announced to the page (BOARD_EVENT). */
  private _announced: LiveCamera[] | undefined;
  /** The last layout, and what it was made for. */
  private _layout: { key: string; layout: BoardLayout } | undefined;

  constructor() {
    super();
    this.events = [];
    this._boardFull = false;
    this._width = 0;
    this._height = window.innerHeight;
    this._live = new Set();
  }

  override connectedCallback(): void {
    super.connectedCallback();
    document.addEventListener("fullscreenchange", this._onFullscreen);
    window.addEventListener("resize", this._onResize);
    window.addEventListener("keydown", this._onKey);
    if (typeof ResizeObserver !== "undefined") {
      this._resize = new ResizeObserver((entries) => {
        const entry = entries.at(-1);
        if (entry && Math.abs(entry.contentRect.width - this._width) >= 1) {
          this._width = entry.contentRect.width;
        }
      });
      this._resize.observe(this);
    }
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    document.removeEventListener("fullscreenchange", this._onFullscreen);
    window.removeEventListener("resize", this._onResize);
    window.removeEventListener("keydown", this._onKey);
    this._resize?.disconnect();
    this._resize = undefined;
  }

  private readonly _onFullscreen = (): void => {
    this._boardFull = isFullScreen(this);
  };

  private readonly _onResize = (): void => {
    if (Math.abs(window.innerHeight - this._height) >= HEIGHT_STEP_PX) this._height = window.innerHeight;
  };

  private _tiles(): RvLiveTile[] {
    return [...this.renderRoot.querySelectorAll("rv-live-tile")];
  }

  /** The board's keys: a camera's number, the arrows while one is full screen, F. */
  private readonly _onKey = (e: KeyboardEvent): void => {
    if (e.defaultPrevented || e.repeat || e.altKey || e.ctrlKey || e.metaKey || focusKeeps(e)) return;
    const tiles = this._tiles();
    const at = tiles.findIndex((t) => t.full);
    const full = tiles.find((t) => t.full);
    if (/^[1-9]$/.test(e.key)) {
      const tile = tiles.at(Number(e.key) - 1);
      if (!tile) return;
      if (tile === full) tile.exitFull();
      else this._fill(tile, full);
    } else if (full && !full.zoomed && (e.key === "ArrowLeft" || e.key === "ArrowRight")) {
      const step = e.key === "ArrowLeft" ? tiles.length - 1 : 1;
      const tile = tiles.at((at + step) % tiles.length);
      if (!tile || tile === full) return;
      this._fill(tile, full);
    } else if (e.key.toLowerCase() === "f") {
      if (full) full.exitFull();
      else if (document.fullscreenEnabled) this._toggleBoardFull();
      else return;
    } else return;
    e.preventDefault();
  };

  /** Fill the screen with a tile, in place of the one that does. */
  private _fill(tile: RvLiveTile, from: RvLiveTile | undefined): void {
    from?.passFull();
    tile.enterFull();
  }

  private _toggleBoardFull(): void {
    if (isFullScreen(this)) void document.exitFullscreen().catch(() => undefined);
    else void this.requestFullscreen().catch(() => undefined);
  }

  protected override willUpdate(): void {
    this._data.hass = this.hass;
  }

  protected override updated(): void {
    // Tell the page how the board numbers its cameras.
    const cameras = this._data.cameras;
    if (cameras && cameras !== this._announced) {
      this._announced = cameras;
      const board = boardCameras(cameras);
      this.dispatchEvent(
        new CustomEvent<{ cameras: BoardCamera[] }>(BOARD_EVENT, { detail: { cameras: board }, bubbles: true, composed: true }),
      );
    }
  }

  protected override render(): TemplateResult {
    const data = this._data;
    const cameras = data.cameras;
    const canFull = document.fullscreenEnabled && typeof this.requestFullscreen === "function";
    return html`<div class="head">
        <h1>Live</h1>
        ${cameras?.length
          ? html`<p class="count">
              ${playingCount(
                cameras,
                this._live,
                cameras.filter((c) => offlineSince(this.hass, liveConnection(c)) !== undefined).length,
              )
                .split(/(?<=· )/)
                .map((part) => html`<span>${part}</span>`)}
            </p>
            <p class="keys">Press a camera's number to fill the screen</p>`
          : nothing}
        ${cameras?.length
          ? html`<button
              class="text with-icon wall"
              title="Saved layouts for a screen that is always on"
              @click=${() => {
                rememberMode("wall");
                navigate(this, { view: "wall" });
              }}
            >
              ${icon("wall")}Wall
            </button>`
          : nothing}
        ${canFull && cameras?.length
          ? html`<button class="text with-icon full" title=${this._boardFull ? "Exit full screen (F)" : "Full screen (F)"} aria-keyshortcuts="f" @click=${() => {
              this._toggleBoardFull();
            }}>
              ${icon(this._boardFull ? "exitFull" : "enterFull")}${this._boardFull ? "Exit full screen" : "Full screen"}
            </button>`
          : nothing}
      </div>
      ${data.error
        ? problem(explainLoad(data.error, "Live view"), data.error, {
            action: html`<button
              @click=${() => {
                data.reload();
              }}
            >
              Try again
            </button>`,
            help: "loading",
          })
        : nothing}
      ${cameras === undefined
        ? data.error
          ? nothing
          : html`<p class="note">Loading…</p>`
        : cameras.length === 0
          ? html`<p class="note">No camera can be watched live.</p>`
          : this._renderGrid(cameras)}`;
  }

  private _renderGrid(all: LiveCamera[]): TemplateResult {
    const data = this._data;
    const cameras = boardOrder(all);
    const shapes = cameras.map((camera) => tileShape(liveConnection(camera)));
    const { cols, sizes, row, width } = this._layoutFor(cameras);
    const column = width ? (width - (cols - 1) * GAP) / cols : 0;
    const last = lastEvents(this.events);
    return html`<div
      class="grid"
      style=${`--cols: ${cols}; --row: ${row > 0 ? `${row.toFixed(1)}px` : "auto"}; --board-w: ${width && width < this._width ? `${width.toFixed(0)}px` : "none"}`}
      @rv-live-event=${(e: CustomEvent<{ cameraId: string }>) => {
        const event = last.get(e.detail.cameraId);
        if (event) this._openEvent(event);
      }}
      @rv-live-open=${(e: CustomEvent<{ cameraId: string }>) => {
        navigate(this, {
          view: "device",
          id: e.detail.cameraId,
          tab: "live",
        });
      }}
      @rv-live-full=${(e: CustomEvent<{ cameraId: string; full: boolean }>) => {
        if (e.detail.full) this._full = e.detail.cameraId;
        else if (this._full === e.detail.cameraId) this._full = undefined;
      }}
      @rv-live-state=${(e: CustomEvent<{ cameraId: string; live: boolean }>) => {
        const live = new Set(this._live);
        if (e.detail.live) live.add(e.detail.cameraId);
        else live.delete(e.detail.cameraId);
        this._live = live;
      }}
    >
      ${cameras.map(
        (camera, i) =>
          html`<rv-live-tile
            class=${sizes[i] ?? ""}
            fill
            .fit=${cols === 1 ? "contain" : tileFit(liveConnection(camera), shapes[i], column)}
            .last=${this._tileEvent(last.get(camera.id))}
            .number=${i + 1}
            .hass=${this.hass}
            .camera=${camera}
            .connection=${liveConnection(camera)}
            .image=${data.images[camera.id]}
            .iceServers=${data.iceServers}
            .warm=${isWarm(this.hass, camera)}
            .suspended=${this._full !== undefined && this._full !== camera.id}
            .controls=${camera.controls}
            openable
          ></rv-live-tile>`,
      )}
    </div>`;
  }

  /** How the board fills itself, worked out again only when its cameras or its size change. */
  private _layoutFor(cameras: readonly LiveCamera[]): BoardLayout {
    const connections = cameras.map((camera) => liveConnection(camera));
    const shapes = connections.map(tileShape);
    const plays = cameras.map((camera, i) => camera.records && connections[i]?.is_battery !== true);
    const ratio = cameras.length === 1 ? pictureRatio(connections[0]) : undefined;
    const height = Math.max(240, this._height - (this._boardFull ? AROUND_FULL_PX : AROUND_PX));
    const key = JSON.stringify([shapes, plays, ratio, this._width, height]);
    if (this._layout?.key !== key) {
      this._layout = { key, layout: boardLayout(shapes, { width: this._width, height, gap: GAP }, plays, ratio) };
    }
    return this._layout.layout;
  }

  private _tileEvent(event: RecentEvent | undefined): TileEvent | undefined {
    return event && {
      label: eventLabel(event.types),
      icon: pictogram(event.types),
      time: formatClock(event.start, this.hass?.config?.time_zone),
      isNew: event.new,
    };
  }

  /** A tile's last event: its recording, opened as from its row in the timetable. */
  private _openEvent(event: RecentEvent): void {
    if (this.hass && event.new) markEventSeen(this.hass, event.camera_id, event.start).catch(() => undefined);
    navigate(this, { view: "playback", id: event.camera_id, at: event.start });
  }

  static override styles = [
    sharedStyles,
    css`
      :host {
        display: block;
        padding: 16px 24px 28px;
        color: var(--rv-on-board);
        background: var(--rv-board);
        box-shadow: inset 0 -1px var(--rv-board-edge);
      }
      .head {
        display: flex;
        align-items: baseline;
        gap: 14px;
        margin-bottom: 12px;
      }
      h1 {
        margin: 0;
        font-family: var(--rv-font-cond);
        font-size: 28px;
        font-weight: 600;
      }
      .count,
      .note {
        margin: 0;
        color: var(--rv-on-board-muted);
        font-size: 15px;
      }
      /* Short of room it breaks between its two counts, never inside one; the buttons never break. */
      .count span,
      button.full,
      button.wall {
        white-space: nowrap;
      }
      button.full,
      button.wall {
        flex: none;
      }
      button.wall {
        margin-left: auto;
      }
      /* Where there is a keyboard, and room to say so. */
      .keys {
        display: none;
        margin: 0;
        color: var(--rv-on-board-muted);
        font-size: 13px;
      }
      @media (hover: hover) and (pointer: fine) and (min-width: 900px) {
        .keys {
          display: block;
        }
      }
      button.full,
      button.wall {
        color: var(--rv-on-board);
      }
      button.wall + button.full {
        margin-left: 0;
      }
      button.full:focus-visible,
      button.wall:focus-visible {
        outline-color: var(--rv-on-board);
      }
      .grid {
        display: grid;
        grid-template-columns: repeat(var(--cols, 2), minmax(0, 1fr));
        grid-auto-rows: var(--row, auto);
        grid-auto-flow: dense;
        gap: ${GAP}px;
        max-width: var(--board-w, none);
        margin: 0 auto;
      }
      rv-live-tile.tall {
        grid-row: span 2;
      }
      rv-live-tile.wide {
        grid-column: span 2;
      }
      rv-live-tile.big {
        grid-area: span 2 / span 2;
      }
      rv-live-tile.huge {
        grid-area: span 3 / span 3;
      }
      rv-live-tile.full {
        grid-area: span 4 / span 2;
      }
      @media (max-width: 600px) {
        :host {
          padding: 12px 12px 20px;
        }
        .head {
          gap: 10px;
        }
        .count {
          font-size: 13px;
        }
      }
    `,
  ];
}

/** The board's cameras, numbered as its tiles are. */
/** The board's count: "6 of 8 playing", or the cameras while none plays yet; and how many are offline. */
export function playingCount(cameras: readonly LiveCamera[], live: ReadonlySet<string>, offline = 0): string {
  const playing = cameras.filter((c) => live.has(c.id)).length;
  const count = playing
    ? `${String(playing)} of ${String(cameras.length)} playing`
    : `${String(cameras.length)} ${cameras.length === 1 ? "camera" : "cameras"}`;
  return offline ? `${count} · ${String(offline)} offline` : count;
}

/**
 * Each camera's last event, from a day's events newest first: the last person,
 * vehicle, animal, package or ring, and plain motion only if it saw no more
 * than that (a branch in the wind must not hide the person before it).
 */
export function lastEvents(events: readonly RecentEvent[]): Map<string, RecentEvent> {
  const last = new Map<string, RecentEvent>();
  const motion = (event: RecentEvent): boolean => shownTypes(event.types)[0] === "MOTION";
  for (const event of events) {
    const kept = last.get(event.camera_id);
    if (!kept || (motion(kept) && !motion(event))) last.set(event.camera_id, event);
  }
  return last;
}

export function boardCameras(cameras: LiveCamera[]): BoardCamera[] {
  return boardOrder(cameras).map((c, i) => {
    const ratio = pictureRatio(liveConnection(c));
    return { id: c.id, name: c.name, number: i + 1, ...(ratio ? { ratio } : {}) };
  });
}

/**
 * The board's order, which numbers its tiles: tall cameras first, so they
 * stand in the first columns and the rest pack around them.
 */
export function boardOrder(cameras: LiveCamera[]): LiveCamera[] {
  const tall = cameras.filter((c) => tileShape(liveConnection(c)) === "tall");
  return [...tall, ...cameras.filter((c) => !tall.includes(c))];
}

/**
 * How a tile shows its picture in its cell: filling it ("cover") may crop
 * the picture's top and bottom, never its sides, so a picture wider than its
 * cell (a square doorbell in a cell a little narrower than square) is shown
 * whole ("contain"), with bars above and below. `column` is the column's
 * width in pixels, 0 before the board is measured.
 */
export function tileFit(
  connection: LiveConnection | undefined,
  shape: "tall" | "wide" | undefined,
  column: number,
): "cover" | "contain" {
  const picture = pictureRatio(connection);
  if (!picture) return "cover";
  const gap = column ? GAP / column : 0; // in columns
  const row = 9 / 16;
  const cell = shape === "tall" ? 1 / (2 * row + gap) : shape === "wide" ? (2 + gap) / row : 1 / row;
  return picture > cell * 1.02 ? "contain" : "cover";
}

/** A square or portrait camera runs two rows tall; a panorama two columns wide. */
export function tileShape(connection: LiveConnection | undefined): "tall" | "wide" | undefined {
  const ratio = pictureRatio(connection);
  if (!ratio) return undefined;
  if (ratio < 1.2) return "tall";
  if (ratio > 2.4) return "wide";
  return undefined;
}

/** The sub stream's width over its height, when the camera reported its size. */
function pictureRatio(connection: LiveConnection | undefined): number | undefined {
  const encoding = connection?.streams.sub?.encoding;
  const width = encoding?.width;
  const height = encoding?.height;
  return width && height ? width / height : undefined;
}

/** One camera live, large (the camera's Live tab). */
export class RvLiveCamera extends LitElement {
  static override properties = {
    hass: { attribute: false },
    deviceId: { attribute: false },
    bare: { attribute: false },
    _error: { state: true },
  };

  declare hass: HomeAssistant | undefined;
  /** The camera's id, or the id of one of its connections. */
  declare deviceId: string;
  /** Only the picture (beside a camera's settings): no Keep warm, no controls, and quiet when it cannot play. */
  declare bare: boolean;
  declare _error: string | undefined;

  private readonly _data = new LiveData(this);

  constructor() {
    super();
    this.bare = false;
  }

  protected override willUpdate(): void {
    this._data.hass = this.hass;
  }

  protected override render(): TemplateResult | typeof nothing {
    const data = this._data;
    if (this.bare && (data.error || (data.cameras && !cameraFor(data.cameras, this.deviceId)))) return nothing;
    if (data.error) {
      return html`<div class="banner error" role="alert">
        Could not load live view: ${data.error}
        <button
          @click=${() => {
            data.reload();
          }}
        >
          Retry
        </button>
      </div>`;
    }
    if (!data.cameras) return html`<p class="muted">Loading…</p>`;
    const camera = cameraFor(data.cameras, this.deviceId);
    if (!camera)
      return html`<p class="muted">This camera cannot be watched live.</p>`;
    return html`<div class="board">
        <rv-live-tile
          .hass=${this.hass}
          .camera=${camera}
          .connection=${liveConnection(camera)}
          .image=${data.images[camera.id]}
          .iceServers=${data.iceServers}
          .warm=${isWarm(this.hass, camera)}
          ?compact=${this.bare}
          .controls=${this.bare ? undefined : camera.controls}
        ></rv-live-tile>
      </div>
      ${this.bare ? nothing : this._renderKeepWarm(camera)}`;
  }

  /** The camera's keep-warm switch, through Home Assistant's switch actions. */
  private _renderKeepWarm(camera: LiveCamera): TemplateResult | typeof nothing {
    const entity = camera.keep_warm_entity;
    if (!entity) return nothing;
    const state = this.hass?.states[entity]?.state;
    return html`<label class="keep-warm">
      <input
        type="checkbox"
        aria-labelledby="keep-warm-name"
        aria-describedby="keep-warm-about"
        .checked=${state === "on"}
        ?disabled=${state !== "on" && state !== "off"}
        @change=${(e: Event) => {
          const on = (e.target as HTMLInputElement).checked;
          this.hass
            ?.callService("switch", on ? "turn_on" : "turn_off", {
              entity_id: entity,
            })
            .catch((err: unknown) => {
              this._error = toError(err).message;
            });
        }}
      />
      <span>
        <strong id="keep-warm-name">Keep warm</strong>
        <span class="muted small" id="keep-warm-about"
          >Keeps the camera connected so its live view starts at once. Uses one of
          its NVR's or camera's stream slots all the time.</span
        >
      </span>
    </label>
    ${this._error
      ? html`<div class="banner error" role="alert">Could not change it: ${this._error}</div>`
      : nothing}`;
  }

  static override styles = [
    sharedStyles,
    css`
      :host {
        display: flex;
        flex-direction: column;
        gap: 12px;
        max-width: 1280px;
      }
      /* Video sits on the board's ink, with a margin of it. */
      .board {
        padding: 10px;
        background: var(--rv-board);
        box-shadow: inset 0 0 0 1px var(--rv-board-edge);
      }
      /* No taller than leaves "Today", under it, in sight. */
      .board rv-live-tile {
        display: block;
        max-width: max(480px, calc((100svh - 400px) * 16 / 9));
        margin: 0 auto;
      }
      .keep-warm {
        display: flex;
        gap: 8px;
        align-items: flex-start;
      }
      .keep-warm input {
        flex: none;
      }
      .keep-warm > span {
        display: flex;
        flex-direction: column;
      }
    `,
  ];
}

if (!customElements.get("rv-live-grid")) {
  customElements.define("rv-live-grid", RvLiveGrid);
}
if (!customElements.get("rv-live-camera")) {
  customElements.define("rv-live-camera", RvLiveCamera);
}

declare global {
  interface HTMLElementTagNameMap {
    "rv-live-grid": RvLiveGrid;
    "rv-live-camera": RvLiveCamera;
  }
}
