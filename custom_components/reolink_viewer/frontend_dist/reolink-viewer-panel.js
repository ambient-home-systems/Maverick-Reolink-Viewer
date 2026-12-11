import { a as e, n as t, r as n, t as r } from "./lit-DdRjbP0M.js";
import { $ as i, M as a, N as o, Nt as s, Y as c, b as l, ct as u, jt as d, m as f, t as p, tt as m, v as h, x as g, y as _ } from "./live-ePbjRVU3.js";
import { $ as v, B as y, K as b, Q as x, U as S, W as C, Z as w, at as T, et as E, it as D, n as O, nt as k, q as A, r as j, rt as M, t as N, tt as P } from "./home-wB5Cwcvf.js";
//#region src/reolink-viewer-panel.ts
var F = {
	live: "Live",
	events: "Events",
	list: "Devices",
	device: "Device",
	"live-check": "Live check",
	wall: "Wall"
}, I = 6e3, L = class extends r {
	static properties = {
		hass: { attribute: !1 },
		narrow: {
			type: Boolean,
			reflect: !0
		},
		_now: { state: !0 },
		_board: { state: !0 },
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
		this._route = b(window.location.hash);
	};
	constructor() {
		super(), this.narrow = !1, this._now = Date.now(), this._board = [], this._route = { view: "live" }, this.addEventListener(S, (e) => {
			this.navigate(e.detail);
		}), this.addEventListener(C, (e) => {
			this.showToast(e.detail);
		});
	}
	connectedCallback() {
		super.connectedCallback(), p(import.meta.url), this._route = this._start(b(window.location.hash)), window.addEventListener("hashchange", this._onHashChange), this._tick();
	}
	disconnectedCallback() {
		super.disconnectedCallback(), window.removeEventListener("hashchange", this._onHashChange), clearTimeout(this._toastTimer), clearTimeout(this._clockTimer);
	}
	_tick() {
		this._now = Date.now(), clearTimeout(this._clockTimer), this._clockTimer = setTimeout(() => {
			this._tick();
		}, 6e4 - this._now % 6e4 + 50);
	}
	willUpdate(e) {
		if (this.toggleAttribute("dark", this.hass?.themes?.darkMode === !0), e.has("_route")) {
			let e = this._route.view;
			this._viewError = void 0, N(e).catch((t) => {
				this._route.view === e && (this._viewError = d(t).message);
			});
		}
	}
	updated(e) {
		if (e.has("hass") && this.hass && !this._devices && !this._loading && (this._load(), i(this.hass).catch(() => void 0)), e.get("_route") !== void 0 && !this.shadowRoot?.activeElement) {
			let e = document.activeElement;
			(!e || e === document.body) && this.shadowRoot?.querySelector("main")?.focus({ preventScroll: !0 });
		}
	}
	_start(e) {
		if (e.view !== "live" || x() !== "wall") return e;
		let t = w(), n = t ? {
			view: "wall",
			layout: t
		} : { view: "wall" }, r = A(n);
		return window.history.replaceState(null, "", `${window.location.pathname}${window.location.search}${r}`), n;
	}
	navigate(e) {
		let t = this._start(e), n = A(t);
		if (window.location.hash !== n) {
			let e = `${window.location.pathname}${window.location.search}${n}`;
			window.history.pushState(null, "", e);
		}
		t.view === "list" && this._route.view !== "list" && this._load(), this._route = t;
	}
	showToast(e) {
		clearTimeout(this._toastTimer), this._toast = e, this._toastTimer = setTimeout(() => {
			this._toast = void 0;
		}, I);
	}
	async _load() {
		if (this.hass) {
			this._loading = !0;
			try {
				this._devices = await m(this.hass), this._loadError = void 0, !this._board.length && !this._devices.degraded && u(this.hass).then(({ cameras: e }) => {
					this._board.length || (this._board = y(e));
				}).catch(() => void 0), !this._warmed && !this._devices.degraded && (this._warmed = !0, s(this.hass).catch(() => void 0));
			} catch (e) {
				this._loadError = d(e).message;
			} finally {
				this._loading = !1;
			}
		}
	}
	render() {
		let e = this._route;
		return e.view === "wall" ? n`<main class="wall" tabindex="-1" aria-label=${F.wall}>${this._renderView()}</main>` : n`
      <header class="band">
        <ha-menu-button .hass=${this.hass} .narrow=${this.narrow}></ha-menu-button>
        <div class="title">Reolink</div>
        <nav aria-label="Reolink">
          ${this._renderTab("Live", { view: "live" }, e.view === "live")}
          ${this._renderTab("Events", { view: "events" }, e.view === "events")}
          ${this._renderTab("Devices", { view: "list" }, e.view !== "live" && e.view !== "events")}
        </nav>
        <time class="clock" aria-label="Time">
          ${f(this._now, this.hass?.config?.time_zone)}
        </time>
      </header>
      <main
        class=${e.view === "live" || e.view === "events" ? "wide" : "page"}
        tabindex="-1"
        aria-label=${F[e.view]}
      >${this._renderView()}</main>
      ${this._toast ? n`<div class="toast ${this._toast.kind}" role="status" aria-live="polite">
            <span>${this._toast.message}</span>
            <button class="dismiss" aria-label="Dismiss" @click=${() => {
			this._toast = void 0;
		}}>${c("close")}</button>
          </div>` : t}
    `;
	}
	_renderTab(e, r, i) {
		return n`<button
      class="tab"
      aria-current=${i ? "page" : t}
      @click=${() => {
			this.navigate(r);
		}}
    >
      ${e}
    </button>`;
	}
	_renderView() {
		let e = this._route;
		if (this._viewError) return n`<div class="banner error" role="alert">
        Could not load this page: ${this._viewError}. Check the connection to Home Assistant, then
        <button
          @click=${() => {
			this._viewError = void 0, N(e.view).catch((e) => {
				this._viewError = d(e).message;
			});
		}}
        >
          Try again
        </button>
      </div>`;
		let r = D(this._devices), i = r ? this._renderIntegration(r) : t;
		switch (e.view) {
			case "live": return r ? n`<div class="wide-note">${i}</div>` : n`<rv-live-grid
            .hass=${this.hass}
            @rv-board=${(e) => {
				this._board = e.detail.cameras;
			}}
          ></rv-live-grid>
          <rv-timetable .hass=${this.hass} .cameras=${this._board} .filters=${!0}></rv-timetable>`;
			case "events": return r ? n`<div class="wide-note">${i}</div>` : n`<rv-events .hass=${this.hass} .cameras=${this._board} .date=${e.date}></rv-events>`;
			case "device": return n`${i}<rv-device-page
          .hass=${this.hass}
          .cameras=${this._board}
          .devices=${this._devices}
          .deviceId=${e.id}
          .tab=${e.tab}
          .at=${e.at}
        ></rv-device-page>`;
			case "live-check": return n`${this._renderBack()}
          <h1>Live check</h1>
          ${i}
          <rv-live-check .hass=${this.hass}></rv-live-check>`;
			case "wall": return r ? n`<div class="wide-note">${i}</div>` : n`<rv-wall .hass=${this.hass} .layoutId=${e.layout}></rv-wall>`;
			case "list": return n`<div class="heading">
            <h1>Devices</h1>
            <button class="text with-icon" @click=${() => void this._load()} ?disabled=${this._loading}>
              ${c("refresh")}Refresh
            </button>
          </div>
          ${this._renderBanner()}
          ${this._loadError ? t : n`<rv-device-list .devices=${this._devices} .cameras=${this._board}></rv-device-list>`}
          ${this._renderDiagnostics()}
          ${this._devices && !this._devices.degraded ? n`<rv-learning .hass=${this.hass}></rv-learning>` : t}
          ${this._renderThisDevice()} ${this._renderHelp()}`;
		}
	}
	_renderBack() {
		return n`<div>
      <button class="text with-icon back" @click=${() => {
			this.navigate({ view: "list" });
		}}>${c("back")}All devices</button>
    </div>`;
	}
	_renderBanner() {
		if (this._loadError) return E(M(this._loadError, "Your devices"), this._loadError, {
			action: n`<button @click=${() => void this._load()} ?disabled=${this._loading}>Try again</button>`,
			help: "loading"
		});
		let e = T(this._devices, k), r = e ? E(e, `This page: ${k} · Home Assistant: ${this._devices?.version ?? "older than 0.61.1"}`, {
			kind: "warning",
			help: "updated"
		}) : t, i = D(this._devices);
		return !i || i.kind === "none" ? r : n`${r}${this._renderIntegration(i)}`;
	}
	_renderIntegration(e) {
		let r = e.kind !== "none";
		return n`<section class="integration ${r ? "fault" : ""}" role=${r ? "alert" : "status"}>
      <h2>${e.title}</h2>
      <p class="what">${e.text}</p>
      <p>${e.advice}</p>
      <div class="actions">
        <button class="check" @click=${() => void this._load()} ?disabled=${this._loading}>
          ${c("refresh")}${this._loading ? "Checking…" : "Check again"}
        </button>
        ${v(e.kind)}
      </div>
      ${e.technical ? n`<details>
            <summary>Details</summary>
            <span class="technical">${e.technical}</span>
          </details>` : t}
    </section>`;
	}
	_renderDiagnostics() {
		return !this._devices || this._devices.degraded || !this.hass?.user?.is_admin ? t : n`<section class="card">
      <h2>Diagnostics</h2>
      <p class="muted">For administrators: see how well Reolink Viewer works here, and what to send with a problem report.</p>
      <ul class="checks">
        ${((e, t, r) => n`<li>
      <button
        class="row"
        @click=${() => {
			this.navigate(r);
		}}
      >
        <span class="what"><span class="name">${e}</span><span class="muted">${t}</span></span>
        ${c("chevron")}
      </button>
    </li>`)("Live check", "How quickly each camera's live video starts on this device. Takes a few minutes.", { view: "live-check" })}
      </ul>
      <p class="muted small">
        To check recordings, open a camera's Playback tab, then “Details and playback check” under the
        player.
      </p>
      <p class="muted small">
        To send what Reolink Viewer knows about your cameras with a problem report: Settings → Devices &amp;
        services → Reolink Viewer → ⋮ → Download diagnostics. It leaves out passwords and addresses.
      </p>
    </section>`;
	}
	_renderThisDevice() {
		let e = (e, t, r) => {
			let i = h({
				where: e,
				why: ""
			}).hd;
			return n`<label class="option">
        <span
          >${t}
          <select
            aria-label=${t}
            @change=${(t) => {
				l(e, t.target.value === "hd"), this.requestUpdate();
			}}
          >
            <option value="hd" ?selected=${i}>${r[0]}</option>
            <option value="sd" ?selected=${!i}>${r[1]}</option>
          </select></span
        >
      </label>`;
		}, t = j();
		return n`<section class="card">
      <h2>This device</h2>
      <p class="muted">How a camera plays here. Each phone and computer keeps its own.</p>
      <div class="options">
        ${e("home", "At home, full screen starts in", ["HD", "SD"])}
        ${e("away", "Away from home or on mobile data, it starts in", ["HD", "the lighter SD"])}
        <label class="option">
          <input
            type="checkbox"
            .checked=${_()}
            @change=${(e) => {
			g(e.target.checked), this.requestUpdate();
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
			O(e.target.value), this.requestUpdate();
		}}
            >
              <option value="centred" ?selected=${t === "centred"}>Play point in the middle: drag the strip</option>
              <option value="moving" ?selected=${t === "moving"}>Moving play point: drag it along</option>
            </select></span
          >
        </label>
      </div>
    </section>`;
	}
	_renderHelp() {
		let e = (e, t, r) => n`<li>
      <a class="row" href=${P(r)} target="_blank" rel="noopener noreferrer">
        <span class="what"><span class="name">${e}</span><span class="muted">${t}</span></span>
        ${c("external")}
      </a>
    </li>`;
		return n`<section class="card">
      <h2>Help</h2>
      <p class="muted">The guides to this version of Reolink Viewer (${k}). They open in a new tab.</p>
      <ul class="checks">
        ${e("User guide", "What each part of the panel does, and how to use it.", "guide")}
        ${e("Troubleshooting", "What a message means, and what to do about it.", "troubleshooting")}
        ${e("Cameras and NVRs", "What to expect from each Reolink model, and the camera settings that help.", "cameras")}
      </ul>
    </section>`;
	}
	static styles = [
		o,
		a,
		e`
      :host {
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
        gap: 24px;
        height: 64px;
        padding: 0 20px;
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
        font-size: 16px;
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
        font-size: 30px;
        font-weight: 600;
        line-height: 1;
      }
      :host([narrow]) .band {
        flex-wrap: wrap;
        height: auto;
        gap: 0;
        padding: 0 16px 0 4px;
      }
      :host([narrow]) .title {
        height: 56px;
        font-size: 20px;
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
        font-size: 24px;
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
      :host([narrow]) .wide-note {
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
      .integration h2 {
        margin: 0 0 6px;
        font-family: var(--rv-font-cond);
        font-size: 24px;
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
      .options select {
        margin: -4px 4px 0;
        padding: 2px 6px;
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
customElements.get("reolink-viewer-panel") || customElements.define("reolink-viewer-panel", L);
//#endregion
export { L as ReolinkViewerPanel, N as loadView };
