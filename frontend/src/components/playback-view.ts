import { LitElement, css, html, nothing, type PropertyValues, type TemplateResult } from "lit";
import { keyed } from "lit/directives/keyed.js";

import { fetchDevice, toError } from "../api";
import {
  defaultCamera,
  noRecordings,
  snapshotUrl,
  pickerCameras,
  playbackOffline,
  playbackRecorder,
  rememberCamera,
  rememberedCamera,
  shownPlayback,
  watchedEntities,
  type PickerCamera,
  type PlaybackShown,
} from "../playback/source";
import { focusKeeps } from "../keys";
import { FADE_PX, fadeCut, playbackFrameStyles, scrollIntoRow } from "../playback/frame";
import { PICKER_ROW_PX, SHORT_MAX_HEIGHT, layoutVars } from "../playback/layout";
import { statesChanged } from "../render-filter";
import { boardNumberStyles, sharedStyles } from "../styles";
import type { DeviceResponse, DevicesResponse, HassEntities, HomeAssistant, Unsubscribe } from "../types";
import type { BoardCamera } from "./live-grid";
import { DAY_EVENT, navigate, replaceRoute } from "./navigation";

/** What is shown loads the first time it is (the player and its timeline are a file of their own). */
const LOADERS: Record<Exclude<PlaybackShown, "no-recordings">, () => Promise<unknown>> = {
  playback: () => import("./playback"),
  pictures: () => import("./event-pictures"),
};

/** Wait this long after a registry change before reloading (changes come in bursts). */
const REGISTRY_DEBOUNCE_MS = 1_000;

interface RegistryEvent {
  data?: { action?: string; entity_id?: string };
}

/**
 * The Playback tab: one camera's recordings at a time, chosen in a row of
 * numbered cameras in the live board's order. For the chosen camera it shows
 * what its recordings allow: the player, the pictures of its events (kept
 * where they cannot be played here), or why there is nothing to play.
 *
 * The panel passes a new `hass` on every state change in Home Assistant; this
 * element re-renders only when a state of the chosen camera's entities changed.
 */
export class RvPlaybackView extends LitElement {
  static override properties = {
    hass: { attribute: false },
    cameras: { attribute: false },
    devices: { attribute: false },
    cameraId: { attribute: false },
    at: { attribute: false },
    _device: { state: true },
    _error: { state: true },
    _loadError: { state: true },
  };

  declare hass: HomeAssistant | undefined;
  /** The live board's cameras, numbered. */
  declare cameras: BoardCamera[];
  /** Every device: the picker lists their cameras. */
  declare devices: DevicesResponse | undefined;
  /** The camera in the address; none: the one last played, chosen here. */
  declare cameraId: string | undefined;
  /** A time to play (an event opened from a timetable). */
  declare at: number | undefined;
  declare _device: DeviceResponse | undefined;
  /** The chosen camera could not be loaded. */
  declare _error: string | undefined;
  /** What it shows could not be loaded (its file). */
  declare _loadError: string | undefined;

  /** The day on show, kept when another camera is chosen. */
  private _date: string | undefined;
  private _watched: string[] = [];
  private _renderedStates: HassEntities | undefined;
  private _loadSeq = 0;
  private _unsubRegistry: Promise<Unsubscribe | undefined> | undefined;
  private _reloadTimer: ReturnType<typeof setTimeout> | undefined;
  /** The picker had the keyboard before a render. */
  private _pickerFocused = false;
  /** The picker last scrolled to its chosen camera. */
  private _picker: HTMLElement | undefined;
  /** Fits the picker's one row as its width changes. */
  private _fit: ResizeObserver | undefined;
  /** A camera was just chosen here: the keyboard goes to its chip once it shows. */
  private _focusChosen = false;

  constructor() {
    super();
    this.cameras = [];
    this.addEventListener(DAY_EVENT, (e) => {
      this._date = (e as CustomEvent<{ date: string }>).detail.date;
    });
  }

  /** 1 to 9 choose the camera with that number on the board, wherever the focus is while the tab shows. */
  private readonly _onDigit = (e: KeyboardEvent): void => {
    if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || !/^[1-9]$/.test(e.key) || focusKeeps(e)) return;
    // Full screen is one camera's: a number does not leave it for another.
    if (this.renderRoot.querySelector("rv-playback")?.fullScreen) return;
    const camera = this.pickerCameras.find((c) => c.number === Number(e.key));
    if (!camera) return;
    e.preventDefault();
    this.choose(camera.id);
  };

  override connectedCallback(): void {
    super.connectedCallback();
    window.addEventListener("keydown", this._onDigit);
    if (this.hass && !this._unsubRegistry) this._subscribeRegistry(this.hass);
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    window.removeEventListener("keydown", this._onDigit);
    this._fit?.disconnect();
    this._fit = undefined;
    this._picker = undefined;
    clearTimeout(this._reloadTimer);
    const unsub = this._unsubRegistry;
    this._unsubRegistry = undefined;
    void unsub?.then((fn) => fn?.()).catch(() => undefined);
  }

  /** The cameras in the picker, in the board's order. */
  get pickerCameras(): PickerCamera[] {
    return pickerCameras(this.devices?.cameras ?? [], this.cameras);
  }

  /** The camera in the address is not one Home Assistant has (any more). */
  get unknownCamera(): boolean {
    return this.cameraId !== undefined && this.devices !== undefined && !this.devices.cameras.some((c) => c.id === this.cameraId);
  }

  protected override shouldUpdate(changed: PropertyValues<this>): boolean {
    // A new hass alone: render only if one of the chosen camera's states changed.
    if (changed.size === 1 && changed.has("hass") && this._renderedStates !== undefined) {
      return statesChanged(this._renderedStates, this.hass?.states, this._watched);
    }
    return true;
  }

  protected override willUpdate(changed: PropertyValues<this>): void {
    if (this.cameraId === undefined && this.devices) {
      // No camera in the address: choose one, and put it there, so it can be shared.
      const id = defaultCamera(this.pickerCameras, rememberedCamera());
      if (id) replaceRoute(this, { view: "playback", id });
    }
    if (changed.has("cameraId")) {
      this._device = undefined;
      this._error = undefined;
      this._watched = [];
      if (this.cameraId !== undefined && this.hass) void this._load();
    } else if (changed.has("hass") && this.hass && this.cameraId !== undefined && !this._device && !this._error) {
      void this._load();
    }
    if (changed.has("hass") && this.hass && this.isConnected && !this._unsubRegistry) {
      this._subscribeRegistry(this.hass);
    }
    if (changed.has("_device") && this._device) {
      const shown = shownPlayback(this._device);
      if (shown) this._loadShown(shown);
      if (shown === "playback" && this.cameraId) rememberCamera(this.cameraId);
    }
  }

  protected override update(changed: PropertyValues<this>): void {
    // The picker moves (into the player's board, or out while loading): the
    // keyboard's place in it stays.
    // Down from the document's focus, shadow root by shadow root: only a root
    // the focus is in is asked for its active element.
    let host: Element | null = this.ownerDocument.activeElement;
    while (host && host !== this) host = host.shadowRoot?.activeElement ?? null;
    const active = host ? this.shadowRoot?.activeElement : null;
    this._pickerFocused = active?.getAttribute("role") === "radio";
    super.update(changed);
  }

  protected override updated(): void {
    this._renderedStates = this.hass?.states;
    const picker = this.renderRoot.querySelector<HTMLElement>(".picker");
    if (!picker) return;
    const chosen = picker.querySelector<HTMLElement>('[aria-checked="true"]');
    if (this._focusChosen && chosen) {
      // A camera chosen (a press, a digit, Enter): the keyboard on it, not on the page's body.
      this._focusChosen = false;
      this._focusChip(chosen);
    } else if (this._pickerFocused && !picker.contains((this.renderRoot as ShadowRoot).activeElement)) {
      const stop = picker.querySelector<HTMLElement>('[tabindex="0"]');
      if (stop) this._focusChip(stop);
    }
    this._fitPicker(picker);
    if (picker !== this._picker) {
      this._picker = picker;
      if (typeof ResizeObserver !== "undefined") {
        this._fit?.disconnect();
        this._fit = new ResizeObserver(() => {
          this._fitPicker(picker);
        });
        this._fit.observe(picker);
      }
      // A row that scrolls sideways (a phone): the chosen camera in view.
      if (chosen && picker.scrollWidth > picker.clientWidth) {
        picker.scrollLeft = chosen.offsetLeft - (picker.clientWidth - chosen.offsetWidth) / 2;
      }
    }
  }

  private _fitPicker(picker: HTMLElement): void {
    // A phone's row scrolls sideways, its names kept; a short window has no height to give a second row.
    if (this.clientWidth <= 600) {
      picker.classList.remove("collapse", "two");
      this.style.removeProperty("--picker-row");
      fadeCut(picker);
      return;
    }
    fitPicker(picker, window.innerHeight > SHORT_MAX_HEIGHT, (two) => {
      if (two) this.style.setProperty("--picker-row", `${String(PICKER_ROW_PX)}px`);
      else this.style.removeProperty("--picker-row");
    });
    fadeCut(picker);
  }

  /**
   * Put the keyboard on a chip of the picker. Slotted into a page that has
   * not drawn its slot yet (a new camera's page, its first render to come,
   * or its file still loading), the chip has no box and takes no focus: then
   * once the page has drawn it, unless the keyboard went somewhere meanwhile.
   */
  private _focusChip(chip: HTMLElement): void {
    chip.focus({ preventScroll: true });
    const root = this.renderRoot as ShadowRoot;
    if (root.activeElement === chip) return;
    const page = chip.closest(".picker")?.parentElement;
    if (!page?.localName.includes("-")) return;
    void customElements
      .whenDefined(page.localName)
      .then(() => (page as HTMLElement & { updateComplete?: Promise<unknown> }).updateComplete)
      .then(() => {
        const active = this.ownerDocument.activeElement;
        const elsewhere = active !== null && active !== this.ownerDocument.body && root.activeElement === null && !active.contains(this);
        if (chip.isConnected && !elsewhere) chip.focus({ preventScroll: true });
      });
  }

  /** Reload the camera (after an entity registry change). */
  async reload(): Promise<void> {
    await this._load(true);
  }

  private async _load(keep = false): Promise<void> {
    const hass = this.hass;
    const id = this.cameraId;
    if (!hass || id === undefined) return;
    const seq = ++this._loadSeq;
    if (!keep) {
      this._device = undefined;
      this._error = undefined;
    }
    try {
      const device = await fetchDevice(hass, id);
      if (seq !== this._loadSeq) return;
      this._device = device;
      this._error = undefined;
      this._watched = watchedEntities(device);
    } catch (err) {
      if (seq !== this._loadSeq) return;
      this._error = toError(err).message;
    }
  }

  private _loadShown(shown: PlaybackShown): void {
    if (shown === "no-recordings") return;
    this._loadError = undefined;
    LOADERS[shown]().catch((err: unknown) => {
      this._loadError = toError(err).message;
    });
  }

  private _subscribeRegistry(hass: HomeAssistant): void {
    this._unsubRegistry = hass.connection
      .subscribeEvents<RegistryEvent>((event) => {
        const id = event.data?.entity_id;
        if (id && !this._device?.connections.some((c) => c.entities.some((e) => e.entity_id === id))) return;
        clearTimeout(this._reloadTimer);
        this._reloadTimer = setTimeout(() => void this.reload(), REGISTRY_DEBOUNCE_MS);
      }, "entity_registry_updated")
      .catch(() => undefined);
  }

  /** Choose a camera: its own address (a history entry), on the day on show. */
  choose(id: string): void {
    if (id === this.cameraId) return;
    this._focusChosen = true;
    navigate(this, { view: "playback", id });
  }

  /** The picker is one keyboard stop: arrows, Home and End move between cameras, Enter or Space chooses one. */
  private _onPickerKey(event: KeyboardEvent): void {
    const chips = [...this.renderRoot.querySelectorAll<HTMLButtonElement>('[role="radio"]')];
    const at = chips.findIndex((b) => b === (this.renderRoot as ShadowRoot).activeElement);
    if (at < 0) return;
    const last = chips.length - 1;
    const to =
      event.key === "ArrowRight" || event.key === "ArrowDown"
        ? at === last
          ? 0
          : at + 1
        : event.key === "ArrowLeft" || event.key === "ArrowUp"
          ? at === 0
            ? last
            : at - 1
          : event.key === "Home"
            ? 0
            : event.key === "End"
              ? last
              : undefined;
    if (to === undefined) return;
    event.preventDefault();
    chips[to]?.focus();
  }

  private _renderPicker(slot?: string): TemplateResult {
    const cameras = this.pickerCameras;
    const chosen = cameras.some((c) => c.id === this.cameraId) ? this.cameraId : undefined;
    const stop = chosen ?? cameras[0]?.id;
    return html`<div
      class="picker"
      slot=${slot ?? nothing}
      role="radiogroup"
      aria-label="Camera"
      @keydown=${(e: KeyboardEvent) => {
        this._onPickerKey(e);
      }}
      @focusin=${(e: FocusEvent) => {
        // A chip scrolled out of the row's view comes into it, its ring whole.
        const row = e.currentTarget as HTMLElement;
        if (row.scrollWidth > row.clientWidth) scrollIntoRow(row, e.target as HTMLElement, 4, FADE_PX);
      }}
      @scroll=${(e: Event) => {
        fadeCut(e.currentTarget as HTMLElement);
      }}
    >
      ${cameras.map(
        (camera) => html`<button
          role="radio"
          class=${[camera.id === chosen ? "chosen" : "", camera.playable ? "" : "quiet"].filter(Boolean).join(" ")}
          aria-checked=${camera.id === chosen ? "true" : "false"}
          tabindex=${camera.id === stop ? "0" : "-1"}
          aria-label=${camera.number !== undefined ? `${String(camera.number)} ${camera.name}` : camera.name}
          title=${camera.name}
          @click=${() => {
            this.choose(camera.id);
          }}
        >
          ${camera.number !== undefined ? html`<span class="board-num" aria-hidden="true">${camera.number}</span>` : nothing}
          <span class="name">${camera.name}</span>
        </button>`,
      )}
    </div>`;
  }

  private _renderShown(device: DeviceResponse): unknown {
    const node = device.node;
    const shown = shownPlayback(device);
    if (shown === "playback" && node.kind === "camera") {
      return keyed(
        node.id,
        html`<rv-playback
          .hass=${this.hass}
          .deviceId=${node.id}
          .cameraName=${node.name ?? ""}
          .at=${this.at}
          .date=${this._date}
          .offline=${playbackOffline(device)}
          .storage=${node.recordings?.storage ?? null}
          .recorder=${playbackRecorder(device)}
          .number=${this.cameras.find((c) => c.id === node.id)?.number}
          .ratio=${this.cameras.find((c) => c.id === node.id)?.ratio}
          >${this._renderPicker("picker")}</rv-playback
        >`,
      );
    }
    if (shown === "no-recordings") {
      const why = noRecordings(device, snapshotUrl(device, this.hass?.states));
      // Playback's page and frame (the board in the same place and size as a camera's recordings).
      const ratio = this.cameras.find((c) => c.id === node.id)?.ratio ?? 16 / 9;
      // No events beside it: the board the page's full width.
      return html`<div class="page full">
        <div class="board-head">${this._renderPicker()}</div>
        <div class="picture" style=${`--ratio: ${String(ratio)}`}>${why.board}</div>
        <div class="deck">${why.advice}</div>
      </div>`;
    }
    if (shown === "pictures") {
      // Playback's frame, the pictures of its events on the board.
      return keyed(
        node.id,
        html`<rv-event-pictures
          .hass=${this.hass}
          .deviceId=${node.id}
          .cameraName=${node.name ?? ""}
          .ratio=${this.cameras.find((c) => c.id === node.id)?.ratio}
          .at=${this.at}
          >${this._renderPicker("picker")}</rv-event-pictures
        >`,
      );
    }
    return html`<div class="board">${this._renderPicker()}</div>
      <div class="body"></div>`;
  }

  protected override render(): TemplateResult {
    const device = this._device;
    // An address with no camera of Home Assistant's (removed, or not a camera):
    // Playback's board as it would be, saying so where the picture would be.
    if (this.unknownCamera) {
      return html`<div class="page full">
        <div class="board-head">${this._renderPicker()}</div>
        <div class="picture">
          <div class="frame empty-tab">
            <div class="say" role="status">
              <h2>This camera is no longer in Home Assistant.</h2>
              <p class="small">Pick a camera above.</p>
            </div>
          </div>
        </div>
      </div>`;
    }
    const shown = device && !this._loadError ? this._renderShown(device) : undefined;
    if (shown) return html`${shown}`;
    const loading = this.cameraId !== undefined && !this._error && !this._loadError;
    return html`<div class="board">
        ${this._renderPicker()}
        ${loading
          ? html`<div
              class="frame"
              role="status"
              style=${`--ratio: ${String(this.cameras.find((c) => c.id === this.cameraId)?.ratio ?? 16 / 9)}`}
            >
              <span>Loading…</span>
            </div>`
          : nothing}
      </div>
      <div class="body">
        ${this._error ? html`<div class="banner error" role="alert">Could not load the camera: ${this._error}</div>` : nothing}
        ${this._loadError
          ? html`<div class="banner error" role="alert">
              Could not load this tab: ${this._loadError}.
              <button
                @click=${() => {
                  if (device) {
                    const shownNow = shownPlayback(device);
                    if (shownNow) this._loadShown(shownNow);
                  }
                }}
              >
                Try again
              </button>
            </div>`
          : nothing}
      </div>`;
  }

  static override styles = [
    sharedStyles,
    boardNumberStyles,
    layoutVars(":host"),
    playbackFrameStyles,
    css`
      /* Small text in Playback is the label size (the shared .small is 14 px). */
      .small {
        font-size: 13px;
        font-weight: 500;
      }
      :host {
        display: block;
        container-type: inline-size;
      }
      /* The board: the picker (and, while it loads, where the picture comes) on ink. */
      .board {
        padding: 14px 24px;
        background: var(--rv-board);
      }
      .board .frame {
        display: grid;
        place-items: center;
        /* As Playback's picture will be (layout.ts). */
        max-width: calc(var(--cap) * var(--ratio, 16 / 9));
        margin: 8px auto 0;
        aspect-ratio: var(--ratio, 16 / 9);
        color: var(--rv-on-board-muted);
        font-size: 15px;
      }
      .body {
        display: flex;
        flex-direction: column;
        gap: 14px;
        padding: 20px 24px 40px;
      }
      .body:empty {
        display: none;
      }
      .loading {
        margin: 0;
      }
      /* The names in one row, else in two, else the cameras not chosen are their numbers (fitPicker). */
      .picker {
        position: relative;
        display: flex;
        flex-wrap: nowrap;
        overflow-x: auto;
        scrollbar-width: none;
        gap: 8px;
        /* Room for a chip's focus ring (2 px at 2 px) inside the row, which may scroll and clip. */
        padding: 4px;
        margin: -4px;
      }
      .picker.cut {
        mask-image: linear-gradient(to right, var(--rv-text) calc(100% - 40px), transparent);
      }
      .picker.cut-start {
        mask-image: linear-gradient(to right, transparent, var(--rv-text) 40px);
      }
      .picker.cut.cut-start {
        mask-image: linear-gradient(to right, transparent, var(--rv-text) 40px, var(--rv-text) calc(100% - 40px), transparent);
      }
      .picker::-webkit-scrollbar {
        display: none;
      }
      .picker.two {
        flex-wrap: wrap;
      }
      .picker.collapse button:not(.chosen):has(.board-num) {
        width: 34px;
        padding: 0;
        justify-content: center;
      }
      .picker.collapse button:not(.chosen) .board-num + .name {
        display: none;
      }
      .picker button {
        flex: none;
        display: inline-flex;
        align-items: center;
        gap: 8px;
        min-height: 34px;
        padding: 0 14px 0 4px;
        border: 1px solid var(--rv-board-rule);
        border-radius: 0;
        background: transparent;
        color: var(--rv-on-board);
        font-family: var(--rv-font);
        font-size: 15px;
        font-weight: 500;
        white-space: nowrap;
      }
      .picker button {
        transition:
          background-color 0.15s,
          border-color 0.15s;
      }
      @media (hover: hover) {
        .picker button:hover:not(.chosen) {
          background: transparent;
          border-color: var(--rv-on-board-muted);
        }
      }
      @media (prefers-reduced-motion: reduce) {
        .picker button {
          transition: none;
        }
      }
      .picker button:focus-visible {
        outline: 2px solid var(--rv-on-board);
        outline-offset: 2px;
      }
      /* Chosen: the pressed rule, mirrored for ink. */
      .picker button.chosen {
        background: var(--rv-on-board);
        border-color: var(--rv-on-board);
        color: var(--rv-board);
      }
      .picker button.chosen .board-num {
        background: var(--rv-board);
        color: var(--rv-on-board);
      }
      /* Nothing to play here: quieter, but its number and name stay readable (4.5:1). */
      .picker button.quiet:not(.chosen) .board-num {
        opacity: 0.55;
      }
      .picker button.quiet:not(.chosen) .name {
        color: var(--rv-on-board-muted);
      }
      /* A camera off the board has no number: its name alone. */
      .picker button:not(:has(.board-num)) {
        padding-left: 14px;
      }
      /* The phone: one row that scrolls sideways, each chip a finger high. */
      @container (max-width: 600px) {
        .board {
          padding: 8px 14px 14px;
        }
        .body {
          padding: 14px 14px 40px;
        }
        .picker button {
          min-height: 44px;
        }
        .picker button:has(.board-num) {
          padding-left: 9px;
        }
      }
      /* A camera with nothing to play: its snapshot on the board, why over it as a tile says it. */
      .frame.empty-tab {
        position: relative;
        display: grid;
        place-items: center;
        aspect-ratio: var(--ratio, 16 / 9);
        overflow: hidden;
        background: var(--rv-board);
      }
      .empty-tab img {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        object-fit: contain;
      }
      .empty-tab .say {
        position: relative;
        display: flex;
        flex-direction: column;
        gap: 4px;
        max-width: calc(100% - 40px);
        padding: 8px 14px;
        /* Solid ink: its small line reads at 4.5:1 over any snapshot. */
        background: var(--rv-board);
        color: var(--rv-on-board);
        text-align: center;
      }
      .empty-tab h2 {
        margin: 0;
        font-family: var(--rv-font-cond);
        font-size: 17px;
        font-weight: 600;
      }
      .empty-tab .small {
        margin: 0;
        color: var(--rv-on-board-muted);
        font-size: 13px;
      }
      /* What to do: in the body's size, on the page's ground. */
      .advice {
        max-width: 64ch;
        margin: 0;
        font-size: 15px;
      }
    `,
  ];
}

/**
 * Every camera by name, in one row or (with the height for it: `tall`) two;
 * more than that, the cameras not chosen are their numbers, in one row that
 * scrolls sideways if even those do not fit. `second` gives the page its
 * second row or takes it back: the picture is then smaller and the board
 * narrower, so the two rows are counted with it given.
 */
export function fitPicker(picker: HTMLElement, tall = false, second: (two: boolean) => void = () => undefined): void {
  picker.classList.remove("collapse", "two");
  second(false);
  if (picker.scrollWidth <= picker.clientWidth + 1) return;
  if (tall) {
    second(true);
    picker.classList.add("two");
    const rows = new Set([...picker.children].map((chip) => (chip as HTMLElement).offsetTop)).size;
    if (rows <= 2) return;
    picker.classList.remove("two");
    second(false);
  }
  picker.classList.add("collapse");
}

if (!customElements.get("rv-playback-view")) {
  customElements.define("rv-playback-view", RvPlaybackView);
}

declare global {
  interface HTMLElementTagNameMap {
    "rv-playback-view": RvPlaybackView;
  }
}
