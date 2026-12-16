import { LitElement, css, html, nothing, type PropertyValues, type TemplateResult } from "lit";

import {
  fetchCatalog,
  fetchDevices,
  fetchLiveCameras,
  toError,
  warmTimelines,
} from "./api";
import "./components/live-grid";
import "./components/timetable";
import { boardCameras, type BoardCamera } from "./components/live-grid";
import {
  NAVIGATE_EVENT,
  REPLACE_EVENT,
  TOAST_EVENT,
  isOldPlaybackHash,
  routeFromHash,
  routeToHash,
  type Route,
  type ToastDetail,
} from "./components/navigation";
import { loadFonts, preloadFonts } from "./fonts";
import { helpUrl, type HelpTopic } from "./help";
import { icon } from "./icons";
import { followHaLink } from "./ha-link";
import { explainLoad, integrationProblem, versionProblem, type IntegrationProblem } from "./integration";
import { fullScreenHd, keepsFullScreenTaps, rememberFullScreenHd, setKeepsFullScreenTaps, type Where } from "./network";
import { TWO_COLUMNS, layoutVars } from "./playback/layout";
import { formatClock } from "./playback/time";
import { rememberTimelineStyle, rememberedTimelineStyle, type TimelineStyle } from "./playback/timeline-style";
import { helpLink, problem } from "./problem";
import { sharedStyles, themeTokens } from "./styles";
import type { DevicesResponse, HomeAssistant, RecentEvent, RecentEvents } from "./types";
import { VERSION } from "./version";
import { loadView } from "./views";
import { rememberedLayout, rememberedMode } from "./wall/remember";

// Scripts and the browser tests load a view's elements without opening it.
export { loadView };

/** What each view is called, for a screen reader arriving on it. */
const VIEW_NAMES: Record<Route["view"], string> = {
  live: "Live",
  playback: "Playback",
  events: "Events",
  list: "Devices",
  device: "Device",
  "live-check": "Live check",
  wall: "Wall",
};
const TOAST_MS = 6_000;

export class ReolinkViewerPanel extends LitElement {
  static override properties = {
    hass: { attribute: false },
    narrow: { type: Boolean, reflect: true },
    _now: { state: true },
    _board: { state: true },
    _events: { state: true },
    _devices: { state: true },
    _loadError: { state: true },
    _route: { state: true },
    _toast: { state: true },
    _viewError: { state: true },
  };

  declare hass: HomeAssistant | undefined;
  declare narrow: boolean;
  /** The band's clock. */
  declare _now: number;
  /** The live board's cameras, numbered (the timetable shows the numbers). */
  declare _board: BoardCamera[];
  /** Today's events, as the timetable under the board last read them. */
  declare _events: readonly RecentEvent[];
  declare _devices: DevicesResponse | undefined;
  declare _loadError: string | undefined;
  declare _route: Route;
  /** The current view's file could not be loaded. */
  declare _viewError: string | undefined;
  declare _toast: ToastDetail | undefined;

  private _loading = false;
  private _warmed = false;
  private _toastTimer: ReturnType<typeof setTimeout> | undefined;
  private _clockTimer: ReturnType<typeof setTimeout> | undefined;
  private readonly _onHashChange = () => {
    this._route = this._fromHash();
  };

  constructor() {
    super();
    this.narrow = false;
    this._now = Date.now();
    this._board = [];
    this._events = [];
    this._route = { view: "live" };
    this.addEventListener(NAVIGATE_EVENT, (e) => {
      this.navigate((e as CustomEvent<Route>).detail);
    });
    this.addEventListener(REPLACE_EVENT, (e) => {
      this._replace((e as CustomEvent<Route>).detail);
    });
    this.addEventListener(TOAST_EVENT, (e) => {
      this.showToast((e as CustomEvent<ToastDetail>).detail);
    });
  }

  override connectedCallback(): void {
    super.connectedCallback();
    loadFonts(import.meta.url);
    this._route = this._start(this._fromHash());
    window.addEventListener("hashchange", this._onHashChange);
    document.addEventListener("visibilitychange", this._onVisibility);
    this._tick();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    window.removeEventListener("hashchange", this._onHashChange);
    document.removeEventListener("visibilitychange", this._onVisibility);
    clearTimeout(this._toastTimer);
    clearTimeout(this._clockTimer);
  }

  /** Back from adding or fixing a device in another tab: look again, unasked. */
  private readonly _onVisibility = (): void => {
    if (document.visibilityState !== "hidden" && !this._loading && this._devices?.degraded) void this._load();
  };

  /** The clock moves on at the start of each minute. */
  private _tick(): void {
    this._now = Date.now();
    clearTimeout(this._clockTimer);
    this._clockTimer = setTimeout(() => {
      this._tick();
    }, 60_000 - (this._now % 60_000) + 50);
  }

  protected override willUpdate(changed: PropertyValues<this>): void {
    // Home Assistant's dark mode picks the timetable's paper or navy.
    this.toggleAttribute("dark", this.hass?.themes?.darkMode === true);
    if (changed.has("_route")) {
      const view = this._route.view;
      this._viewError = undefined;
      loadView(view).catch((err: unknown) => {
        if (this._route.view === view) this._viewError = toError(err).message;
      });
    }
  }

  protected override updated(changed: PropertyValues<this>): void {
    if (changed.has("hass") && this.hass && !this._devices && !this._loading) {
      void this._load();
      // Warm the catalog so the Settings tab renders without waiting for it.
      fetchCatalog(this.hass).catch(() => undefined);
    }
    // Another view, and what had the focus went with the last one: the new view
    // has it, so the keyboard and a screen reader carry on from there.
    if (changed.get("_route") !== undefined && !this.shadowRoot?.activeElement) {
      const active = document.activeElement;
      if (!active || active === document.body) this.shadowRoot?.querySelector("main")?.focus({ preventScroll: true });
    }
  }

  /**
   * The view in the address. A camera page's former Playback address
   * (#device/<id>/playback) opens the Playback tab, and the address becomes
   * its own, adding no history entry (Back does not bounce through it).
   */
  private _fromHash(): Route {
    const hash = window.location.hash;
    const route = routeFromHash(hash);
    if (isOldPlaybackHash(hash)) this._replaceHash(route);
    return route;
  }

  private _replaceHash(route: Route): void {
    const url = `${window.location.pathname}${window.location.search}${routeToHash(route)}`;
    window.history.replaceState(window.history.state, "", url);
  }

  /** Show a view in place of the one shown (a view completing its own address). */
  private _replace(route: Route): void {
    this._replaceHash(route);
    this._route = route;
  }

  /** Live opens what this device showed last: the board, or the Wall. */
  private _start(route: Route): Route {
    if (route.view !== "live" || rememberedMode() !== "wall") return route;
    const layout = rememberedLayout();
    const wall: Route = layout ? { view: "wall", layout } : { view: "wall" };
    const hash = routeToHash(wall);
    window.history.replaceState(null, "", `${window.location.pathname}${window.location.search}${hash}`);
    return wall;
  }

  /** Go to a view; the URL hash mirrors it so browser back works. */
  navigate(target: Route): void {
    const route = this._start(target);
    const hash = routeToHash(route);
    if (window.location.hash !== hash) {
      const url = `${window.location.pathname}${window.location.search}${hash}`;
      window.history.pushState(null, "", url);
    }
    if (route.view === "list" && this._route.view !== "list") void this._load();
    this._route = route;
  }

  showToast(toast: ToastDetail): void {
    clearTimeout(this._toastTimer);
    this._toast = toast;
    this._toastTimer = setTimeout(() => {
      this._toast = undefined;
    }, TOAST_MS);
  }

  async _load(): Promise<void> {
    if (!this.hass) return;
    this._loading = true;
    try {
      this._devices = await fetchDevices(this.hass);
      this._loadError = undefined;
      if (!this._board.length && !this._devices.degraded) {
        // The board's numbering, for the timetables (the board itself may not be open).
        fetchLiveCameras(this.hass)
          .then(({ cameras }) => {
            if (!this._board.length) this._board = boardCameras(cameras);
          })
          .catch(() => undefined);
      }
      if (!this._warmed && !this._devices.degraded) {
        // Fetch today's timeline of every recording camera in the background.
        this._warmed = true;
        warmTimelines(this.hass).catch(() => undefined);
      }
    } catch (err) {
      this._loadError = toError(err).message;
    } finally {
      this._loading = false;
    }
  }

  protected override render(): TemplateResult {
    const route = this._route;
    // The Wall is feeds only: its own thin bar, no band.
    if (route.view === "wall") {
      return html`<main class="wall" tabindex="-1" aria-label=${VIEW_NAMES.wall}>${this._renderView()}</main>`;
    }
    return html`
      <header class="band ${route.view === "playback" ? "playing" : ""}">
        <ha-menu-button .hass=${this.hass} .narrow=${this.narrow}></ha-menu-button>
        <div class="title">Reolink</div>
        <nav aria-label="Reolink">
          ${this._renderTab("Live", { view: "live" }, route.view === "live")}
          ${this._renderTab("Playback", { view: "playback" }, route.view === "playback")}
          ${this._renderTab("Events", { view: "events" }, route.view === "events")}
          ${this._renderTab("Devices", { view: "list" }, route.view === "list" || route.view === "device" || route.view === "live-check")}
        </nav>
        <time class="clock" aria-label="Time">
          ${formatClock(this._now, this.hass?.config?.time_zone)}
        </time>
      </header>
      <main
        class=${route.view === "live" || route.view === "events" || route.view === "playback" ? "wide" : "page"}
        tabindex="-1"
        aria-label=${VIEW_NAMES[route.view]}
      >${this._renderView()}</main>
      ${this._toast
        ? html`<div class="toast ${this._toast.kind} ${route.view === "playback" ? "beside" : ""}" role="status" aria-live="polite">
            <span>${this._toast.message}</span>
            <button class="dismiss" aria-label="Dismiss" @click=${() => {
              this._toast = undefined;
            }}>${icon("close")}</button>
          </div>`
        : nothing}
    `;
  }

  private _renderTab(label: string, to: Route, current: boolean): TemplateResult {
    return html`<button
      class="tab"
      aria-current=${current ? "page" : nothing}
      @click=${() => {
        this.navigate(to);
      }}
    >
      ${label}
    </button>`;
  }

  private _renderView(): TemplateResult {
    const route = this._route;
    if (this._viewError) {
      return html`<div class="banner error" role="alert">
        Could not load this page: ${this._viewError}. Check the connection to Home Assistant, then
        <button
          @click=${() => {
            this._viewError = undefined;
            loadView(route.view).catch((err: unknown) => {
              this._viewError = toError(err).message;
            });
          }}
        >
          Try again
        </button>
      </div>`;
    }
    // Reolink Viewer cannot reach the cameras: said over every view, instead
    // of the board and the events, which cannot work meanwhile.
    const trouble = integrationProblem(this._devices);
    const note = trouble ? this._renderIntegration(trouble) : nothing;
    switch (route.view) {
      case "live":
        if (trouble) return html`<div class="wide-note">${note}</div>`;
        return html`<rv-live-grid
            .hass=${this.hass}
            .events=${this._events}
            @rv-board=${(e: CustomEvent<{ cameras: BoardCamera[] }>) => {
              this._board = e.detail.cameras;
            }}
          ></rv-live-grid>
          <rv-timetable
            .hass=${this.hass}
            .cameras=${this._board}
            .filters=${true}
            @rv-timetable-feed=${(e: CustomEvent<{ feed: RecentEvents }>) => {
              this._events = e.detail.feed.events;
            }}
          ></rv-timetable>`;
      case "events":
        if (trouble) return html`<div class="wide-note">${note}</div>`;
        return html`<rv-events .hass=${this.hass} .cameras=${this._board} .date=${route.date}></rv-events>`;
      case "playback":
        // Reolink Viewer cannot reach the cameras: said first, as on Live and
        // Events; the chosen camera says what that means for its recordings.
        return html`${trouble ? html`<div class="wide-note">${note}</div>` : nothing}<rv-playback-view
            .hass=${this.hass}
            .cameras=${this._board}
            .devices=${this._devices}
            .cameraId=${route.id}
            .at=${route.at}
          ></rv-playback-view>`;
      case "device":
        return html`${note}<rv-device-page
          .hass=${this.hass}
          .cameras=${this._board}
          .devices=${this._devices}
          .deviceId=${route.id}
          .tab=${route.tab}
        ></rv-device-page>`;
      case "live-check":
        return html`${this._renderBack()}
          <h1>Live check</h1>
          ${note}
          <rv-live-check .hass=${this.hass}></rv-live-check>`;
      case "wall":
        if (trouble) return html`<div class="wide-note">${note}</div>`;
        return html`<rv-wall .hass=${this.hass} .layoutId=${route.layout}></rv-wall>`;
      case "list":
        return html`<div class="heading">
            <h1>Devices</h1>
            <button class="text with-icon" @click=${() => void this._load()} ?disabled=${this._loading}>
              ${icon("refresh")}Refresh
            </button>
          </div>
          ${this._renderBanner()}
          ${this._loadError
            ? nothing
            : html`<rv-device-list .hass=${this.hass} .devices=${this._devices} .cameras=${this._board}></rv-device-list>`}
          ${this._renderThisDevice()}
          ${this._devices && !this._devices.degraded ? html`<rv-learning .hass=${this.hass}></rv-learning>` : nothing}
          ${this._renderHelp()} ${this._renderDiagnostics()}`;
    }
  }

  private _renderBack(): TemplateResult {
    return html`<div>
      <button class="text with-icon back" @click=${() => {
        this.navigate({ view: "list" });
      }}>${icon("back")}All devices</button>
    </div>`;
  }

  private _renderBanner(): TemplateResult | typeof nothing {
    if (this._loadError) {
      return problem(explainLoad(this._loadError, "Your devices"), this._loadError, {
        action: html`<button @click=${() => void this._load()} ?disabled=${this._loading}>Try again</button>`,
        help: "loading",
      });
    }
    // An update half done: say it first, whatever else is wrong.
    const updated = versionProblem(this._devices, VERSION);
    const version = updated
      ? problem(updated, `This page: ${VERSION} · Home Assistant: ${this._devices?.version ?? "older than 0.61.1"}`, {
          kind: "warning",
          help: "updated",
        })
      : nothing;
    const trouble = integrationProblem(this._devices);
    // With no devices at all, the list says how to set them up.
    if (!trouble || trouble.kind === "none") return version;
    return html`${version}${this._renderIntegration(trouble)}`;
  }

  /** Why Reolink Viewer cannot reach the cameras, what still works, and what to do. */
  private _renderIntegration(trouble: IntegrationProblem): TemplateResult {
    const fault = trouble.kind !== "none";
    const page = this.hass?.user?.is_admin ? trouble.page : undefined;
    return html`<section class="integration ${fault ? "fault" : "first"}" role=${fault ? "alert" : "status"}>
      <h2>${trouble.title}</h2>
      <p class="what">${trouble.text}</p>
      <p>${trouble.advice}</p>
      <div class="actions">
        ${page
          ? html`<a class="go" href=${page.path} @click=${followHaLink}>${page.label}</a>`
          : nothing}
        <button class="check" @click=${() => void this._load()} ?disabled=${this._loading}>
          ${icon("refresh")}${this._loading ? "Checking…" : "Check again"}
        </button>
        ${helpLink(trouble.kind)}
      </div>
      ${trouble.technical
        ? html`<details>
            <summary>Details</summary>
            <span class="technical">${trouble.technical}</span>
          </details>`
        : nothing}
      ${fault
        ? nothing
        : html`<div class="places" aria-hidden="true">
            ${[1, 2, 3, 4].map((n) => html`<span><b>${n}</b></span>`)}
          </div>`}
    </section>`;
  }

  /**
   * The Diagnostics card, for administrators: the Live check, where the
   * playback check is, and how to download Home Assistant's diagnostics.
   */
  private _renderDiagnostics(): TemplateResult | typeof nothing {
    if (!this._devices || this._devices.degraded || !this.hass?.user?.is_admin) return nothing;
    const check = (name: string, about: string, route: Route) => html`<li>
      <button
        class="row"
        @click=${() => {
          this.navigate(route);
        }}
      >
        <span class="what"><span class="name">${name}</span><span class="muted">${about}</span></span>
        ${icon("chevron")}
      </button>
    </li>`;
    return html`<section class="card">
      <h2>Diagnostics</h2>
      <p class="muted">For administrators: see how well Reolink Viewer works here, and what to send with a problem report.</p>
      <ul class="checks">
        ${check(
          "Live check",
          "How quickly each camera's live video starts on this device. Takes a few minutes.",
          { view: "live-check" },
        )}
      </ul>
      <p class="muted small">
        To check recordings, open Playback, choose a camera, then “Details and playback check” after the
        day's events.
      </p>
      <p class="muted small">
        To send what Reolink Viewer knows about your cameras with a problem report: Settings &gt; Devices &amp;
        services &gt; Reolink Viewer &gt; the three-dot menu &gt; Download diagnostics. It leaves out passwords and addresses.
      </p>
    </section>`;
  }

  /** How a camera plays on this device: full screen in HD or SD, at home and away, and the Playback timeline. */
  private _renderThisDevice(): TemplateResult {
    const starts = (where: Where, label: string, choices: [string, string]) => {
      const hd = fullScreenHd({ where, why: "" }).hd;
      return html`<label class="option">
        <span
          >${label}
          <select
            aria-label=${label}
            @change=${(e: Event) => {
              rememberFullScreenHd(where, (e.target as HTMLSelectElement).value === "hd");
              this.requestUpdate();
            }}
          >
            <option value="hd" ?selected=${hd}>${choices[0]}</option>
            <option value="sd" ?selected=${!hd}>${choices[1]}</option>
          </select></span
        >
      </label>`;
    };
    const timeline = rememberedTimelineStyle();
    return html`<section class="card">
      <h2>This device</h2>
      <p class="muted">How a camera plays here. Each phone and computer keeps its own.</p>
      <div class="options">
        ${starts("home", "At home, full screen starts in", ["HD", "SD"])}
        ${starts("away", "Away from home or on mobile data, it starts in", ["HD", "the lighter SD"])}
        <label class="option">
          <input
            type="checkbox"
            .checked=${keepsFullScreenTaps()}
            @change=${(e: Event) => {
              setKeepsFullScreenTaps((e.target as HTMLInputElement).checked);
              this.requestUpdate();
            }}
          />
          <span
            >Remember HD or SD when I tap it in full screen
            <span class="muted">(off: full screen starts as set here every time)</span></span
          >
        </label>
        <label class="option">
          <span
            >Playback timeline
            <select
              aria-label="Playback timeline"
              @change=${(e: Event) => {
                rememberTimelineStyle((e.target as HTMLSelectElement).value as TimelineStyle);
                this.requestUpdate();
              }}
            >
              <option value="centred" ?selected=${timeline === "centred"}>Play point in the middle: drag the strip</option>
              <option value="moving" ?selected=${timeline === "moving"}>Moving play point: drag it along</option>
            </select></span
          >
        </label>
      </div>
    </section>`;
  }

  /** Where the docs are: how to use the panel, what its messages mean, and each model. */
  private _renderHelp(): TemplateResult {
    const doc = (name: string, about: string, topic: HelpTopic) => html`<li>
      <a class="row" href=${helpUrl(topic)} target="_blank" rel="noopener noreferrer">
        <span class="what"><span class="name">${name}</span><span class="muted">${about}</span></span>
        ${icon("external")}
      </a>
    </li>`;
    return html`<section class="card">
      <h2>Help</h2>
      <p class="muted">The guides to this version of Reolink Viewer (${VERSION}). They open in a new tab.</p>
      <ul class="checks">
        ${doc("User guide", "What each part of the panel does, and how to use it.", "guide")}
        ${doc("Troubleshooting", "What a message means, and what to do about it.", "troubleshooting")}
        ${doc(
          "Cameras and NVRs",
          "What to expect from each Reolink model, and the camera settings that help.",
          "cameras",
        )}
      </ul>
    </section>`;
  }

  static override styles = [
    themeTokens,
    sharedStyles,
    // Playback's events column (--col): where its toast goes, when wide.
    layoutVars(".toast.beside"),
    css`
      :host {
        /* Its width: where Playback's toast goes (beside the deck, when wide). */
        container: panel / inline-size;
        display: flex;
        flex-direction: column;
        min-height: 100vh;
        min-height: 100dvh;
        background: var(--rv-ground);
        color: var(--rv-text);
        -webkit-font-smoothing: antialiased;
      }
      /* The band: where you are, and the time. */
      .band {
        display: flex;
        align-items: stretch;
        height: 64px;
        /* The title and the clock stand over the page's own edges. */
        padding: 0 24px;
        background: var(--rv-rail);
        color: var(--rv-on-rail);
        box-sizing: border-box;
        flex: none;
      }
      ha-menu-button {
        align-self: center;
      }
      .title {
        display: flex;
        align-items: center;
        font-family: var(--rv-font-cond);
        font-size: 22px;
        font-weight: 600;
        /* Not a gap: the menu button is there, and empty, beside a docked sidebar. */
        margin-right: 24px;
      }
      nav {
        display: flex;
      }
      .tab {
        min-height: 0;
        padding: 0 14px;
        border: none;
        border-radius: 0;
        background: transparent;
        color: var(--rv-on-rail-muted);
        font-size: 15px;
        box-shadow: inset 0 -3px 0 transparent;
      }
      .tab:hover:not(:disabled) {
        background: transparent;
        color: var(--rv-on-rail);
      }
      .tab[aria-current] {
        color: var(--rv-on-rail);
        box-shadow: inset 0 -3px 0 var(--rv-on-rail);
      }
      .tab:focus-visible {
        outline-color: var(--rv-on-rail);
        outline-offset: -6px;
      }
      .clock {
        margin-left: auto;
        align-self: center;
        font-family: var(--rv-font-cond);
        font-size: 28px;
        font-weight: 600;
        line-height: 1;
      }
      /* On Playback the play point's clock is the one to read. */
      .band.playing .clock {
        font-size: 22px;
      }
      :host([narrow]) .band {
        flex-wrap: wrap;
        height: auto;
        padding: 0 16px 0 4px;
      }
      /* A phone: the band's 56 px; the title keeps its 22 px. */
      :host([narrow]) .title {
        height: 56px;
        margin-right: 0;
        padding-left: 8px;
      }
      :host([narrow]) nav {
        order: 3;
        width: 100%;
        height: 44px;
      }
      :host([narrow]) .tab {
        flex: 1;
        font-size: 15px;
      }
      :host([narrow]) .clock {
        font-size: 22px;
      }
      :host([narrow]) .band.playing .clock {
        font-size: 17px;
      }
      /* A phone held sideways: the band one row (the tabs beside the title),
         not two that would take a quarter of the window's height. */
      @media (max-height: 480px) and (min-width: 640px) {
        :host([narrow]) .band {
          flex-wrap: nowrap;
          height: 56px;
        }
        :host([narrow]) nav {
          order: 0;
          width: auto;
          height: auto;
        }
        :host([narrow]) .tab {
          flex: none;
        }
      }
      main {
        flex: 1;
        min-width: 0;
      }
      /* Focused by the panel after a change of view, not by the user: no ring. */
      main:focus {
        outline: none;
      }
      /* Over the board and the events, when neither can work. */
      .wide-note {
        max-width: 760px;
        padding: 24px;
      }
      :host([narrow]) .wide-note:not(:has(> .first)) {
        padding: 14px 16px;
      }
      /* Reolink Viewer cannot reach the cameras: why, what still works, what to do. */
      .integration {
        padding: 18px 20px;
        background: var(--rv-ground-2);
      }
      .integration.fault {
        background: var(--rv-fault);
        color: var(--rv-on-fault);
      }
      /* Nothing set up yet: the board as it will be, its places empty, edge to edge. */
      .wide-note:has(> .first) {
        max-width: none;
        padding: 0;
      }
      .integration.first {
        padding: 28px 24px;
        background: var(--rv-board);
        box-shadow: inset 0 0 0 1px var(--rv-board-edge);
        color: var(--rv-on-board-muted);
      }
      .integration.first h2 {
        color: var(--rv-on-board);
        font-size: 28px;
      }
      .integration.first .what {
        color: var(--rv-on-board);
        font-weight: 500;
      }
      .integration.first .check {
        border-color: var(--rv-board-rule);
        color: var(--rv-on-board);
      }
      .integration.first .check:hover:not(:disabled) {
        background: var(--rv-board-rule);
      }
      .integration.first .help-link {
        color: var(--rv-on-board);
      }
      .integration.first :focus-visible {
        outline-color: var(--rv-on-board);
      }
      .places {
        display: grid;
        grid-template-columns: repeat(4, minmax(0, 1fr));
        gap: 8px;
        margin-top: 28px;
      }
      .places span {
        aspect-ratio: 16 / 9;
        box-shadow: inset 0 0 0 1px var(--rv-board-rule);
      }
      .places b {
        display: grid;
        place-items: center;
        width: 26px;
        height: 26px;
        margin: 8px;
        background: var(--rv-board-rule);
        color: var(--rv-on-board-muted);
        font-family: var(--rv-font-cond);
        font-size: 15px;
        font-weight: 600;
      }
      @media (max-width: 600px) {
        .integration.first {
          padding: 20px 12px;
        }
        .places {
          grid-template-columns: repeat(2, minmax(0, 1fr));
        }
      }
      /* The one thing to do: a page of Home Assistant's, so a link, drawn as the primary button. */
      .integration .go {
        display: inline-flex;
        align-items: center;
        min-height: 36px;
        padding: 6px 14px;
        box-sizing: border-box;
        border-radius: 2px;
        background: var(--rv-action);
        color: var(--rv-on-action);
        font-weight: 500;
        text-decoration: none;
      }
      @media (hover: hover) {
        .integration .go:hover {
          filter: brightness(1.1);
        }
      }
      .integration.fault .go {
        background: var(--rv-on-fault);
        color: var(--rv-fault);
      }
      .integration h2 {
        margin: 0 0 6px;
        font-family: var(--rv-font-cond);
        font-size: 22px;
        font-weight: 600;
        line-height: 1.15;
      }
      .integration p {
        margin: 0 0 8px;
        max-width: 64ch;
      }
      .integration .what {
        font-weight: 600;
      }
      .integration .actions {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 8px 20px;
        margin-top: 4px;
      }
      .integration .check {
        display: inline-flex;
        align-items: center;
        gap: 6px;
      }
      .integration.fault a {
        color: var(--rv-on-fault);
      }
      .integration.fault .check {
        border-color: var(--rv-on-fault);
        color: var(--rv-on-fault);
      }
      .integration .check svg {
        width: 18px;
        height: 18px;
      }
      .integration details {
        margin-top: 12px;
        font-size: 13px;
      }
      .integration summary {
        cursor: pointer;
        font-weight: 500;
      }
      .integration .technical {
        display: block;
        margin-top: 4px;
        font-family: var(--rv-mono);
        white-space: pre-wrap;
        overflow-wrap: anywhere;
      }
      main.wall {
        display: flex;
        flex-direction: column;
      }
      main.page {
        width: 100%;
        max-width: 1100px;
        margin: 0 auto;
        padding: 20px 24px 40px;
        box-sizing: border-box;
        display: flex;
        flex-direction: column;
        gap: 20px;
      }
      :host([narrow]) main.page {
        padding: 14px 16px 32px;
      }
      main.page > * {
        min-width: 0;
      }
      h1 {
        margin: 0;
        font-family: var(--rv-font-cond);
        font-size: 28px;
        font-weight: 600;
        line-height: 1.1;
      }
      .heading {
        display: flex;
        align-items: baseline;
        gap: 16px;
      }
      .back {
        padding-left: 0;
      }
      .checks {
        list-style: none;
        margin: 10px 0 12px;
        padding: 0;
        border-top: 1px solid var(--rv-rule-strong);
      }
      .checks li {
        border-bottom: 1px solid var(--rv-rule);
      }
      .checks .row {
        display: flex;
        align-items: center;
        gap: 16px;
        width: 100%;
        min-height: 64px;
        /* A link's box is not a button's: its padding would be outside. */
        box-sizing: border-box;
        padding: 10px 4px;
        border: none;
        border-radius: 0;
        background: transparent;
        color: inherit;
        text-align: left;
        font-weight: 400;
      }
      .checks a.row {
        text-decoration: none;
      }
      .checks .row:hover:not(:disabled) {
        background: var(--rv-ground-2);
      }
      .checks .row:focus-visible {
        outline-offset: -2px;
      }
      .checks .what {
        flex: 1;
        display: flex;
        flex-direction: column;
        gap: 2px;
      }
      .checks .what .muted {
        line-height: 1.45;
      }
      .checks .name {
        font-size: 17px;
        font-weight: 600;
      }
      .checks .row svg {
        flex: none;
        width: 18px;
        height: 18px;
        color: var(--rv-muted);
      }
      .card > p {
        margin: 6px 0;
      }
      .options {
        display: flex;
        flex-direction: column;
        gap: 2px;
        margin: 12px 0 14px;
      }
      /* A select after its words: on a line of its own on a phone, clear of them. */
      .option > span:has(select) {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 4px 8px;
        min-width: 0;
      }
      .options select {
        max-width: 100%;
        padding: 2px 28px 2px 8px;
        background-position: right 6px center;
      }
      .toast {
        position: fixed;
        left: 50%;
        bottom: 24px;
        transform: translateX(-50%);
        z-index: 20;
        display: flex;
        align-items: center;
        gap: 12px;
        max-width: min(560px, calc(100vw - 32px));
        padding: 8px 8px 8px 16px;
        background: var(--rv-board);
        color: var(--rv-on-board);
        box-shadow: 0 6px 20px rgba(0, 0, 0, 0.28);
      }
      /* Playback, two columns: at the foot of the events column, never over the deck. */
      @container panel ${TWO_COLUMNS} {
        .toast.beside {
          left: auto;
          right: calc(var(--col) / 2);
          transform: translateX(50%);
          max-width: calc(var(--col) - 48px);
        }
      }
      .toast.error {
        background: var(--rv-fault);
        color: var(--rv-on-fault);
      }
      .toast .dismiss {
        min-height: 0;
        padding: 6px;
        border: none;
        background: transparent;
        color: inherit;
      }
    `,
  ];
}

// The first faces as the module runs, before the panel renders its first words.
preloadFonts(import.meta.url);
loadFonts(import.meta.url);

if (!customElements.get("reolink-viewer-panel")) {
  customElements.define("reolink-viewer-panel", ReolinkViewerPanel);
}

declare global {
  interface HTMLElementTagNameMap {
    "reolink-viewer-panel": ReolinkViewerPanel;
  }
}
