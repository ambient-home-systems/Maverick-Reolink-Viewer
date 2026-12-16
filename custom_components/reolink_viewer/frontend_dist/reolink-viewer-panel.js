import { i as e, n as t, o as n, r } from "./lit-xoJTt6H1.js";
import { A as i, F as a, Gt as o, St as s, at as c, g as l, h as u, ht as d, j as f, m as p, n as m, nt as h, p as g, pt as _, qt as v, t as y } from "./live-BrpDV0X_.js";
import { $ as b, Q as x, Z as S, _t as C, a as w, ct as T, dt as E, et as D, ft as O, gt as k, ht as A, it as j, lt as M, n as N, o as P, pt as F, r as I, rt as L, s as R, t as z, ut as B } from "./home-nflbsay8.js";
//#region src/reolink-viewer-panel.ts
var V = {
	live: "Live",
	playback: "Playback",
	events: "Events",
	list: "Devices",
	device: "Device",
	"live-check": "Live check",
	wall: "Wall"
}, H = 6e3, U = class extends t {
	static properties = {
		hass: { attribute: !1 },
		narrow: {
			type: Boolean,
			reflect: !0
		},
		_now: { state: !0 },
		_board: { state: !0 },
		_events: { state: !0 },
		_devices: { state: !0 },
		_loadError: { state: !0 },
		_route: { state: !0 },
		_toast: { state: !0 },
		_viewError: { state: !0 }
	};
	_loading = !1;
	_warmed = !1;
	_toastTimer;
	_clockTimer;
	_onHashChange = () => {
		this._route = this._fromHash();
	};
	constructor() {
		super(), this.narrow = !1, this._now = Date.now(), this._board = [], this._events = [], this._route = { view: "live" }, this.addEventListener(S, (e) => {
			this.navigate(e.detail);
		}), this.addEventListener(x, (e) => {
			this._replace(e.detail);
		}), this.addEventListener(b, (e) => {
			this.showToast(e.detail);
		});
	}
	connectedCallback() {
		super.connectedCallback(), y(import.meta.url), this._route = this._start(this._fromHash()), window.addEventListener("hashchange", this._onHashChange), document.addEventListener("visibilitychange", this._onVisibility), this._tick();
	}
	disconnectedCallback() {
		super.disconnectedCallback(), window.removeEventListener("hashchange", this._onHashChange), document.removeEventListener("visibilitychange", this._onVisibility), clearTimeout(this._toastTimer), clearTimeout(this._clockTimer);
	}
	_onVisibility = () => {
		document.visibilityState !== "hidden" && !this._loading && this._devices?.degraded && this._load();
	};
	_tick() {
		this._now = Date.now(), clearTimeout(this._clockTimer), this._clockTimer = setTimeout(() => {
			this._tick();
		}, 6e4 - this._now % 6e4 + 50);
	}
	willUpdate(e) {
		if (this.toggleAttribute("dark", this.hass?.themes?.darkMode === !0), e.has("_route")) {
			let e = this._route.view;
			this._viewError = void 0, z(e).catch((t) => {
				this._route.view === e && (this._viewError = o(t).message);
			});
		}
	}
	updated(e) {
		if (e.has("hass") && this.hass && !this._devices && !this._loading && (this._load(), _(this.hass).catch(() => void 0)), e.get("_route") !== void 0 && !this.shadowRoot?.activeElement) {
			let e = document.activeElement;
			(!e || e === document.body) && this.shadowRoot?.querySelector("main")?.focus({ preventScroll: !0 });
		}
	}
	_fromHash() {
		let e = window.location.hash, t = L(e);
		return D(e) && this._replaceHash(t), t;
	}
	_replaceHash(e) {
		let t = `${window.location.pathname}${window.location.search}${j(e)}`;
		window.history.replaceState(window.history.state, "", t);
	}
	_replace(e) {
		this._replaceHash(e), this._route = e;
	}
	_start(e) {
		if (e.view !== "live" || M() !== "wall") return e;
		let t = T(), n = t ? {
			view: "wall",
			layout: t
		} : { view: "wall" }, r = j(n);
		return window.history.replaceState(null, "", `${window.location.pathname}${window.location.search}${r}`), n;
	}
	navigate(e) {
		let t = this._start(e), n = j(t);
		if (window.location.hash !== n) {
			let e = `${window.location.pathname}${window.location.search}${n}`;
			window.history.pushState(null, "", e);
		}
		t.view === "list" && this._route.view !== "list" && this._load(), this._route = t;
	}
	showToast(e) {
		clearTimeout(this._toastTimer), this._toast = e, this._toastTimer = setTimeout(() => {
			this._toast = void 0;
		}, H);
	}
	async _load() {
		if (this.hass) {
			this._loading = !0;
			try {
				this._devices = await d(this.hass), this._loadError = void 0, !this._board.length && !this._devices.degraded && s(this.hass).then(({ cameras: e }) => {
					this._board.length || (this._board = R(e));
				}).catch(() => void 0), !this._warmed && !this._devices.degraded && (this._warmed = !0, v(this.hass).catch(() => void 0));
			} catch (e) {
				this._loadError = o(e).message;
			} finally {
				this._loading = !1;
			}
		}
	}
	render() {
		let t = this._route;
		return t.view === "wall" ? e`<main class="wall" tabindex="-1" aria-label=${V.wall}>${this._renderView()}</main>` : e`
      <header class="band ${t.view === "playback" ? "playing" : ""}">
        <ha-menu-button .hass=${this.hass} .narrow=${this.narrow}></ha-menu-button>
        <div class="title">Reolink</div>
        <nav aria-label="Reolink">
          ${this._renderTab("Live", { view: "live" }, t.view === "live")}
          ${this._renderTab("Playback", { view: "playback" }, t.view === "playback")}
          ${this._renderTab("Events", { view: "events" }, t.view === "events")}
          ${this._renderTab("Devices", { view: "list" }, t.view === "list" || t.view === "device" || t.view === "live-check")}
        </nav>
        <time class="clock" aria-label="Time">
          ${a(this._now, this.hass?.config?.time_zone)}
        </time>
      </header>
      <main
        class=${t.view === "live" || t.view === "events" || t.view === "playback" ? "wide" : "page"}
        tabindex="-1"
        aria-label=${V[t.view]}
      >${this._renderView()}</main>
      ${this._toast ? e`<div class="toast ${this._toast.kind} ${t.view === "playback" ? "beside" : ""}" role="status" aria-live="polite">
            <span>${this._toast.message}</span>
            <button class="dismiss" aria-label="Dismiss" @click=${() => {
			this._toast = void 0;
		}}>${c("close")}</button>
          </div>` : r}
    `;
	}
	_renderTab(t, n, i) {
		return e`<button
      class="tab"
      aria-current=${i ? "page" : r}
      @click=${() => {
			this.navigate(n);
		}}
    >
      ${t}
    </button>`;
	}
	_renderView() {
		let t = this._route;
		if (this._viewError) return e`<div class="banner error" role="alert">
        Could not load this page: ${this._viewError}. Check the connection to Home Assistant, then
        <button
          @click=${() => {
			this._viewError = void 0, z(t.view).catch((e) => {
				this._viewError = o(e).message;
			});
		}}
        >
          Try again
        </button>
      </div>`;
		let n = k(this._devices), i = n ? this._renderIntegration(n) : r;
		switch (t.view) {
			case "live": return n ? e`<div class="wide-note">${i}</div>` : e`<rv-live-grid
            .hass=${this.hass}
            .events=${this._events}
            @rv-board=${(e) => {
				this._board = e.detail.cameras;
			}}
          ></rv-live-grid>
          <rv-timetable
            .hass=${this.hass}
            .cameras=${this._board}
            .filters=${!0}
            @rv-timetable-feed=${(e) => {
				this._events = e.detail.feed.events;
			}}
          ></rv-timetable>`;
			case "events": return n ? e`<div class="wide-note">${i}</div>` : e`<rv-events .hass=${this.hass} .cameras=${this._board} .date=${t.date}></rv-events>`;
			case "playback": return e`${n ? e`<div class="wide-note">${i}</div>` : r}<rv-playback-view
            .hass=${this.hass}
            .cameras=${this._board}
            .devices=${this._devices}
            .cameraId=${t.id}
            .at=${t.at}
          ></rv-playback-view>`;
			case "device": return e`${i}<rv-device-page
          .hass=${this.hass}
          .cameras=${this._board}
          .devices=${this._devices}
          .deviceId=${t.id}
          .tab=${t.tab}
        ></rv-device-page>`;
			case "live-check": return e`${this._renderBack()}
          <h1>Live check</h1>
          ${i}
          <rv-live-check .hass=${this.hass}></rv-live-check>`;
			case "wall": return n ? e`<div class="wide-note">${i}</div>` : e`<rv-wall .hass=${this.hass} .layoutId=${t.layout}></rv-wall>`;
			case "list": return e`<div class="heading">
            <h1>Devices</h1>
            <button class="text with-icon" @click=${() => void this._load()} ?disabled=${this._loading}>
              ${c("refresh")}Refresh
            </button>
          </div>
          ${this._renderBanner()}
          ${this._loadError ? r : e`<rv-device-list .hass=${this.hass} .devices=${this._devices} .cameras=${this._board}></rv-device-list>`}
          ${this._renderThisDevice()}
          ${this._devices && !this._devices.degraded ? e`<rv-learning .hass=${this.hass}></rv-learning>` : r}
          ${this._renderHelp()} ${this._renderDiagnostics()}`;
		}
	}
	_renderBack() {
		return e`<div>
      <button class="text with-icon back" @click=${() => {
			this.navigate({ view: "list" });
		}}>${c("back")}All devices</button>
    </div>`;
	}
	_renderBanner() {
		if (this._loadError) return E(A(this._loadError, "Your devices"), this._loadError, {
			action: e`<button @click=${() => void this._load()} ?disabled=${this._loading}>Try again</button>`,
			help: "loading"
		});
		let t = C(this._devices, F), n = t ? E(t, `This page: ${F} · Home Assistant: ${this._devices?.version ?? "older than 0.61.1"}`, {
			kind: "warning",
			help: "updated"
		}) : r, i = k(this._devices);
		return !i || i.kind === "none" ? n : e`${n}${this._renderIntegration(i)}`;
	}
	_renderIntegration(t) {
		let n = t.kind !== "none", i = this.hass?.user?.is_admin ? t.page : void 0;
		return e`<section class="integration ${n ? "fault" : "first"}" role=${n ? "alert" : "status"}>
      <h2>${t.title}</h2>
      <p class="what">${t.text}</p>
      <p>${t.advice}</p>
      <div class="actions">
        ${i ? e`<a class="go" href=${i.path} @click=${h}>${i.label}</a>` : r}
        <button class="check" @click=${() => void this._load()} ?disabled=${this._loading}>
          ${c("refresh")}${this._loading ? "Checking…" : "Check again"}
        </button>
        ${B(t.kind)}
      </div>
      ${t.technical ? e`<details>
            <summary>Details</summary>
            <span class="technical">${t.technical}</span>
          </details>` : r}
      ${n ? r : e`<div class="places" aria-hidden="true">
            ${[
			1,
			2,
			3,
			4
		].map((t) => e`<span><b>${t}</b></span>`)}
          </div>`}
    </section>`;
	}
	_renderDiagnostics() {
		return !this._devices || this._devices.degraded || !this.hass?.user?.is_admin ? r : e`<section class="card">
      <h2>Diagnostics</h2>
      <p class="muted">For administrators: see how well Reolink Viewer works here, and what to send with a problem report.</p>
      <ul class="checks">
        ${((t, n, r) => e`<li>
      <button
        class="row"
        @click=${() => {
			this.navigate(r);
		}}
      >
        <span class="what"><span class="name">${t}</span><span class="muted">${n}</span></span>
        ${c("chevron")}
      </button>
    </li>`)("Live check", "How quickly each camera's live video starts on this device. Takes a few minutes.", { view: "live-check" })}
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
	_renderThisDevice() {
		let t = (t, n, r) => {
			let i = g({
				where: t,
				why: ""
			}).hd;
			return e`<label class="option">
        <span
          >${n}
          <select
            aria-label=${n}
            @change=${(e) => {
				u(t, e.target.value === "hd"), this.requestUpdate();
			}}
          >
            <option value="hd" ?selected=${i}>${r[0]}</option>
            <option value="sd" ?selected=${!i}>${r[1]}</option>
          </select></span
        >
      </label>`;
		}, n = I();
		return e`<section class="card">
      <h2>This device</h2>
      <p class="muted">How a camera plays here. Each phone and computer keeps its own.</p>
      <div class="options">
        ${t("home", "At home, full screen starts in", ["HD", "SD"])}
        ${t("away", "Away from home or on mobile data, it starts in", ["HD", "the lighter SD"])}
        <label class="option">
          <input
            type="checkbox"
            .checked=${p()}
            @change=${(e) => {
			l(e.target.checked), this.requestUpdate();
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
              @change=${(e) => {
			N(e.target.value), this.requestUpdate();
		}}
            >
              <option value="centred" ?selected=${n === "centred"}>Play point in the middle: drag the strip</option>
              <option value="moving" ?selected=${n === "moving"}>Moving play point: drag it along</option>
            </select></span
          >
        </label>
      </div>
    </section>`;
	}
	_renderHelp() {
		let t = (t, n, r) => e`<li>
      <a class="row" href=${O(r)} target="_blank" rel="noopener noreferrer">
        <span class="what"><span class="name">${t}</span><span class="muted">${n}</span></span>
        ${c("external")}
      </a>
    </li>`;
		return e`<section class="card">
      <h2>Help</h2>
      <p class="muted">The guides to this version of Reolink Viewer (${F}). They open in a new tab.</p>
      <ul class="checks">
        ${t("User guide", "What each part of the panel does, and how to use it.", "guide")}
        ${t("Troubleshooting", "What a message means, and what to do about it.", "troubleshooting")}
        ${t("Cameras and NVRs", "What to expect from each Reolink model, and the camera settings that help.", "cameras")}
      </ul>
    </section>`;
	}
	static styles = [
		f,
		i,
		P(".toast.beside"),
		n`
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
      @container panel ${w} {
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
    `
	];
};
m(import.meta.url), y(import.meta.url), customElements.get("reolink-viewer-panel") || customElements.define("reolink-viewer-panel", U);
//#endregion
export { U as ReolinkViewerPanel, z as loadView };
