import { LitElement, css, html, nothing, type PropertyValues, type TemplateResult } from "lit";

import { fetchCatalog, fetchDevice, toError } from "../api";
import { deviceTypeLabel } from "../format";
import { statesChanged } from "../render-filter";
import { icon } from "../icons";
import { sharedStyles } from "../styles";
import type { Catalog, DeviceNode, DeviceResponse, DevicesResponse, HassEntities, HomeAssistant, Unsubscribe } from "../types";
import "./live-grid";
import type { BoardCamera } from "./live-grid";
import "./timetable";
import { navigate, type Tab } from "./navigation";
import { watchedEntities } from "../playback/source";

/** What a tab shows: the camera live, its overview or its settings. */
type Shown = "live" | "overview" | "settings";

/** Each tab's elements load the first time it is shown (Live is the home view's). */
const TAB_LOADERS: Record<Exclude<Shown, "live">, () => Promise<unknown>> = {
  overview: () => import("./overview"),
  settings: () => import("./settings"),
};

/** Wait this long after a registry change before reloading (changes come in bursts). */
const REGISTRY_DEBOUNCE_MS = 1_000;

interface RegistryEvent {
  data?: { action?: string; entity_id?: string };
}

/**
 * One device: an NVR's Overview and Settings; a camera's Live (with what it saw
 * today), Settings and Details (the "overview" of its address). A camera's
 * recordings are a link away, on the Playback tab.
 *
 * The panel passes a new `hass` on every state change in Home Assistant; this
 * element re-renders only when a state of one of its own entities changed.
 */
export class RvDevicePage extends LitElement {
  static override properties = {
    hass: { attribute: false },
    deviceId: { attribute: false },
    tab: { attribute: false },
    cameras: { attribute: false },
    devices: { attribute: false },
    _device: { state: true },
    _catalog: { state: true },
    _error: { state: true },
    _tabError: { state: true },
  };

  declare hass: HomeAssistant | undefined;
  declare deviceId: string;
  declare tab: Tab;
  /** The board's cameras, numbered. */
  declare cameras: BoardCamera[];
  /** Every device, for an NVR's or Home Hub's cameras. */
  declare devices: DevicesResponse | undefined;
  declare _device: DeviceResponse | undefined;
  declare _catalog: Catalog | undefined;
  declare _error: string | undefined;
  /** The shown tab's file could not be loaded. */
  declare _tabError: string | undefined;

  /** Number of renders; used by tests and the debug readout. */
  renderCount = 0;

  private _watched: string[] = [];
  /** The camera alone, for its events: one set while it is shown. */
  private _only: ReadonlySet<string> | undefined;
  private _renderedStates: HassEntities | undefined;
  private _loadSeq = 0;
  private _unsubRegistry: Promise<Unsubscribe | undefined> | undefined;
  private _reloadTimer: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    super();
    this.deviceId = "";
    this.tab = "overview";
    this.cameras = [];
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

  protected override shouldUpdate(changed: PropertyValues<this>): boolean {
    // A new hass alone: render only if one of this device's states changed.
    if (changed.size === 1 && changed.has("hass") && this._renderedStates !== undefined) {
      return statesChanged(this._renderedStates, this.hass?.states, this._watched);
    }
    return true;
  }

  protected override willUpdate(changed: PropertyValues<this>): void {
    if (changed.has("deviceId") || (changed.has("hass") && !this._device && !this._error)) {
      if (this.hass) void this._load();
    }
    if (changed.has("hass") && this.hass && this.isConnected && !this._unsubRegistry) {
      this._subscribeRegistry(this.hass);
    }
    if ((changed.has("tab") || changed.has("_device")) && this._device) this._loadTab(shownTab(this.tab, this._device));
  }

  /** The tabs are one keyboard stop: arrows, Home and End move between them, Enter opens one. */
  private _onTabKey(event: KeyboardEvent, tabs: Tab[]): void {
    const buttons = [...this.renderRoot.querySelectorAll<HTMLButtonElement>('[role="tab"]')];
    const at = buttons.findIndex((b) => b === (this.renderRoot as ShadowRoot).activeElement);
    if (at < 0) return;
    const to =
      event.key === "ArrowRight"
        ? (at + 1) % tabs.length
        : event.key === "ArrowLeft"
          ? (at - 1 + tabs.length) % tabs.length
          : event.key === "Home"
            ? 0
            : event.key === "End"
              ? tabs.length - 1
              : undefined;
    if (to === undefined) return;
    event.preventDefault();
    buttons[to]?.focus();
  }

  private _loadTab(shown: Shown): void {
    if (shown === "live") return;
    this._tabError = undefined;
    TAB_LOADERS[shown]().catch((err: unknown) => {
      this._tabError = toError(err).message;
    });
  }

  protected override updated(): void {
    this._renderedStates = this.hass?.states;
  }

  /** Reload the device (after an entity registry change). */
  async reload(): Promise<void> {
    await this._load(true);
  }

  private async _load(keep = false): Promise<void> {
    const hass = this.hass;
    if (!hass || !this.deviceId) return;
    const seq = ++this._loadSeq;
    if (!keep) {
      this._device = undefined;
      this._error = undefined;
    }
    try {
      const [device, catalog] = await Promise.all([
        fetchDevice(hass, this.deviceId),
        fetchCatalog(hass),
      ]);
      if (seq !== this._loadSeq) return;
      this._catalog = catalog;
      this._device = device;
      this._error = undefined;
      this._watched = watchedEntities(device);
    } catch (err) {
      if (seq !== this._loadSeq) return;
      this._error = toError(err).message;
    }
  }

  private _subscribeRegistry(hass: HomeAssistant): void {
    this._unsubRegistry = hass.connection
      .subscribeEvents<RegistryEvent>((event) => {
        const id = event.data?.entity_id;
        if (id && !this._device?.connections.some((c) => c.entities.some((e) => e.entity_id === id)))
          return;
        clearTimeout(this._reloadTimer);
        this._reloadTimer = setTimeout(() => void this.reload(), REGISTRY_DEBOUNCE_MS);
      }, "entity_registry_updated")
      .catch(() => undefined);
  }

  /** The camera's number on the live board. */
  private _number(id: string): number | undefined {
    return this.cameras.find((c) => c.id === id)?.number;
  }

  protected override render(): TemplateResult {
    this.renderCount += 1;
    const device = this._device;
    const node = device?.node;
    const shown = device ? shownTab(this.tab, device) : undefined;
    return html`
      <div class="header">
        <button class="text with-icon back" @click=${() => {
          navigate(this, { view: "list" });
        }}>${icon("back")}All devices</button>
      </div>
      ${this._error
        ? html`<div class="banner error" role="alert">Could not load the device: ${this._error}</div>`
        : nothing}
      ${node
        ? html`<div class="title">
              ${this._number(node.id) !== undefined
                ? html`<span class="plat" aria-hidden="true">${this._number(node.id)}</span>`
                : nothing}
              <h1>${node.name ?? "Reolink device"}</h1>
              <p class="kind muted">${kindLine(device)}</p>
              ${node.kind === "camera"
                ? html`<button
                    class="text with-icon recordings"
                    @click=${() => {
                      navigate(this, { view: "playback", id: node.id });
                    }}
                  >
                    ${icon("recordings")}Recordings
                  </button>`
                : nothing}
            </div>
            <div
              class="tabs"
              role="tablist"
              aria-label=${node.name ?? "Device"}
              @keydown=${(e: KeyboardEvent) => {
                this._onTabKey(e, tabsFor(device));
              }}
            >
              ${tabsFor(device).map(
                (tab) => html`<button
                  role="tab"
                  id=${`tab-${tab}`}
                  aria-controls="tab-panel"
                  aria-selected=${shown === tab ? "true" : "false"}
                  tabindex=${shown === tab ? "0" : "-1"}
                  class=${shown === tab ? "active" : ""}
                  @click=${() => {
                    navigate(this, { view: "device", id: this.deviceId, tab });
                  }}
                >
                  ${tab === "overview" && node.kind === "camera" ? "Details" : TAB_LABELS[tab]}
                </button>`,
              )}
            </div>
            ${this._tabError
              ? html`<div class="banner error" role="alert">
                  Could not load this tab: ${this._tabError}.
                  <button
                    @click=${() => {
                      this._loadTab(shownTab(this.tab, device));
                    }}
                  >
                    Try again
                  </button>
                </div>`
              : nothing}
            <div class="panel" role="tabpanel" id="tab-panel" aria-labelledby=${`tab-${shown ?? this.tab}`}>
            ${shownTab(this.tab, device) === "live"
              ? html`<rv-live-camera .hass=${this.hass} .deviceId=${node.id}></rv-live-camera>
                  ${this._renderToday(node)}`
              : shownTab(this.tab, device) === "overview"
              ? html`<rv-overview
                  .hass=${this.hass}
                  .device=${device}
                  .devices=${this.devices}
                  .cameras=${this.cameras}
                ></rv-overview>`
              : html`<rv-settings
                  .hass=${this.hass}
                  .device=${device}
                  .catalog=${this._catalog}
                  .live=${hasLive(device)}
                  .cameras=${this.devices?.cameras ?? []}
                  @rv-entity-enabled=${() => void this.reload()}
                ></rv-settings>`}
            </div>`
        : this._error
          ? nothing
          : html`<p class="muted">Loading…</p>`}
    `;
  }

  /** What the camera saw today, under its live picture; nothing for one that records nowhere. */
  private _renderToday(node: DeviceNode): TemplateResult | typeof nothing {
    if (node.kind !== "camera" || node.recordings?.where === "none" || node.primary_view === "snapshot") return nothing;
    if (this._only?.has(node.id) !== true) this._only = new Set([node.id]);
    return html`<rv-timetable
      single
      .hass=${this.hass}
      .cameras=${this.cameras}
      .cameraFilter=${this._only}
    ></rv-timetable>`;
  }

  static override styles = [
    sharedStyles,
    css`
      rv-timetable {
        padding: 22px 0 0;
      }
      :host {
        display: flex;
        flex-direction: column;
        gap: 14px;
      }
      .back {
        padding-left: 0;
      }
      .panel {
        min-width: 0;
      }
      .title {
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: 6px 14px;
      }
      .title h1 {
        margin: 0;
        font-family: var(--rv-font-cond);
        font-size: 28px;
        font-weight: 600;
        line-height: 1.1;
      }
      .kind {
        margin: 0;
        font-size: 15px;
      }
      .plat {
        min-width: 30px;
        height: 30px;
        padding: 0 5px;
        box-sizing: border-box;
        display: grid;
        place-items: center;
        background: var(--rv-platform);
        color: var(--rv-on-rail);
        font-family: var(--rv-font-cond);
        font-size: 17px;
        font-weight: 600;
        line-height: 1;
      }
      /* The head row: the number, the name, the kind line, then "Recordings" at its end. */
      .recordings {
        margin-left: auto;
      }
      /* A phone: the kind line under the name, then "Recordings" on a line of its own, at the left. */
      @container panel (max-width: 600px) {
        .kind {
          flex-basis: 100%;
        }
        .recordings {
          margin-left: 0;
          padding-left: 0;
        }
      }
      .tabs {
        display: flex;
        gap: 4px;
        border-bottom: 1px solid var(--rv-rule-strong);
        overflow-x: auto;
        scrollbar-width: none;
      }
      .tabs button {
        min-height: 44px;
        padding: 0 14px;
        border: none;
        border-radius: 0;
        background: transparent;
        color: var(--rv-muted);
        font-size: 15px;
        box-shadow: inset 0 -3px 0 transparent;
      }
      .tabs button:hover:not(:disabled) {
        background: transparent;
        color: var(--rv-text);
      }
      .tabs button.active {
        color: var(--rv-text);
        box-shadow: inset 0 -3px 0 var(--rv-text);
      }
      .tabs button:focus-visible {
        outline-offset: -4px;
      }
    `,
  ];
}

/** What a tab shows for this device: a tab it does not have shows the overview. */
export function shownTab(tab: Tab, device: DeviceResponse): Shown {
  if (tab === "live") return hasLive(device) ? "live" : "overview";
  return tab;
}

/** "Camera · CX410 · on the NVR and added directly". */
export function kindLine(device: DeviceResponse): string {
  const node = device.node;
  const parts = [deviceTypeLabel(node.kind), node.model ?? undefined];
  if (node.kind === "camera" && node.connections.length > 1) {
    const vias = new Set(node.connections.map((c) => c.via));
    parts.push(
      vias.has("nvr") && vias.has("direct")
        ? "on the NVR and added directly"
        : `${String(node.connections.length)} connections`,
    );
  }
  return parts.filter(Boolean).join(" · ");
}

const TAB_LABELS: Record<Tab, string> = {
  overview: "Overview",
  live: "Live",
  settings: "Settings",
};

/** A camera can be watched live, unless the integration runs degraded (no live service). */
export function hasLive(device: DeviceResponse): boolean {
  return device.node.kind === "camera" && !device.degraded;
}

export function tabsFor(device: DeviceResponse): Tab[] {
  // A camera opens on its picture; what it is made of comes last.
  return hasLive(device) ? ["live", "settings", "overview"] : ["overview", "settings"];
}

export { watchedEntities };

if (!customElements.get("rv-device-page")) {
  customElements.define("rv-device-page", RvDevicePage);
}

declare global {
  interface HTMLElementTagNameMap {
    "rv-device-page": RvDevicePage;
  }
}
