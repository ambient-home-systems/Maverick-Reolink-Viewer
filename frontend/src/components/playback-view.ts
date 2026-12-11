import { LitElement, css, html, nothing, type PropertyValues, type TemplateResult } from "lit";
import { keyed } from "lit/directives/keyed.js";

import { fetchDevice, toError } from "../api";
import {
  defaultCamera,
  noRecordings,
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

  constructor() {
    super();
    this.cameras = [];
    this.addEventListener(DAY_EVENT, (e) => {
      this._date = (e as CustomEvent<{ date: string }>).detail.date;
    });
  }

  override connectedCallback(): void {
    super.connectedCallback();
    if (this.hass && !this._unsubRegistry) this._subscribeRegistry(this.hass);
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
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

  protected override updated(): void {
    this._renderedStates = this.hass?.states;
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

  private _renderPicker(): TemplateResult {
    const cameras = this.pickerCameras;
    const chosen = cameras.some((c) => c.id === this.cameraId) ? this.cameraId : undefined;
    const stop = chosen ?? cameras[0]?.id;
    return html`<div
      class="picker"
      role="radiogroup"
      aria-label="Camera"
      @keydown=${(e: KeyboardEvent) => {
        this._onPickerKey(e);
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
        ></rv-playback>`,
      );
    }
    if (shown === "pictures") {
      return keyed(
        node.id,
        html`<rv-event-pictures .hass=${this.hass} .deviceId=${node.id} .cameraName=${node.name ?? ""} .at=${this.at}></rv-event-pictures>`,
      );
    }
    if (shown === "no-recordings") return noRecordings(device);
    return nothing;
  }

  protected override render(): TemplateResult {
    const device = this._device;
    return html`
      ${this.unknownCamera ? html`<p class="gone" role="status">This camera is no longer in Home Assistant.</p>` : nothing}
      ${this._renderPicker()}
      ${this._error
        ? html`<div class="banner error" role="alert">Could not load the camera: ${this._error}</div>`
        : nothing}
      ${this._loadError
        ? html`<div class="banner error" role="alert">
            Could not load this tab: ${this._loadError}.
            <button
              @click=${() => {
                if (device) {
                  const shown = shownPlayback(device);
                  if (shown) this._loadShown(shown);
                }
              }}
            >
              Try again
            </button>
          </div>`
        : nothing}
      ${device ? this._renderShown(device) : this.cameraId !== undefined && !this._error && !this.unknownCamera
        ? html`<p class="muted loading">Loading…</p>`
        : nothing}
    `;
  }

  static override styles = [
    sharedStyles,
    boardNumberStyles,
    css`
      :host {
        display: flex;
        flex-direction: column;
        gap: 14px;
        container-type: inline-size;
      }
      .gone {
        margin: 0;
      }
      .picker {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
      }
      .picker button {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        min-height: 34px;
        padding: 0 14px 0 4px;
        border-radius: 0;
        border: 1px solid var(--rv-rule);
        font-size: 15px;
      }
      .picker button.chosen {
        background: var(--rv-text);
        border-color: var(--rv-text);
        color: var(--rv-ground);
      }
      /* Nothing to play here: quieter, but its name stays readable (4.5:1). */
      .picker button.quiet:not(.chosen) .board-num {
        opacity: 0.45;
      }
      .picker button.quiet:not(.chosen) .name {
        color: var(--rv-muted);
      }
      /* A tab with nothing to show: why, and what to do, as plain prose. */
      .empty-tab {
        max-width: 64ch;
        padding: 20px 0;
      }
      .empty-tab h2 {
        margin: 0 0 8px;
        font-family: var(--rv-font-cond);
        font-size: 22px;
        font-weight: 600;
      }
      .empty-tab p {
        margin: 0 0 8px;
      }
      .loading {
        margin: 0;
      }
    `,
  ];
}

if (!customElements.get("rv-playback-view")) {
  customElements.define("rv-playback-view", RvPlaybackView);
}

declare global {
  interface HTMLElementTagNameMap {
    "rv-playback-view": RvPlaybackView;
  }
}
