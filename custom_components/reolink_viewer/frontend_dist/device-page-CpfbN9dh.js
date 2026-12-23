import { i as e, n as t, o as n, r } from "./lit-xoJTt6H1.js";
import { A as i, Gt as a, at as o, mt as s, pt as c } from "./live-DCNJaEAH.js";
import { C as l } from "./home-KRSJuPr6.js";
import { n as u } from "./format-PkS7ugEv.js";
import { d, u as f } from "./source-CT6v4wre.js";
//#region src/components/device-page.ts
var p = {
	overview: () => import("./overview-9asJ3JQs.js"),
	settings: () => import("./settings-iuioIXfy.js")
}, m = 1e3, h = class extends t {
	static properties = {
		hass: { attribute: !1 },
		deviceId: { attribute: !1 },
		tab: { attribute: !1 },
		cameras: { attribute: !1 },
		devices: { attribute: !1 },
		_device: { state: !0 },
		_catalog: { state: !0 },
		_error: { state: !0 },
		_tabError: { state: !0 }
	};
	renderCount = 0;
	_watched = [];
	_only;
	_renderedStates;
	_loadSeq = 0;
	_unsubRegistry;
	_reloadTimer;
	constructor() {
		super(), this.deviceId = "", this.tab = "overview", this.cameras = [];
	}
	connectedCallback() {
		super.connectedCallback(), this.hass && !this._unsubRegistry && this._subscribeRegistry(this.hass);
	}
	disconnectedCallback() {
		super.disconnectedCallback(), clearTimeout(this._reloadTimer);
		let e = this._unsubRegistry;
		this._unsubRegistry = void 0, e?.then((e) => e?.()).catch(() => void 0);
	}
	shouldUpdate(e) {
		return e.size === 1 && e.has("hass") && this._renderedStates !== void 0 ? d(this._renderedStates, this.hass?.states, this._watched) : !0;
	}
	willUpdate(e) {
		(e.has("deviceId") || e.has("hass") && !this._device && !this._error) && this.hass && this._load(), e.has("hass") && this.hass && this.isConnected && !this._unsubRegistry && this._subscribeRegistry(this.hass), (e.has("tab") || e.has("_device")) && this._device && this._loadTab(g(this.tab, this._device));
	}
	_onTabKey(e, t) {
		let n = [...this.renderRoot.querySelectorAll("[role=\"tab\"]")], r = n.findIndex((e) => e === this.renderRoot.activeElement);
		if (r < 0) return;
		let i = e.key === "ArrowRight" ? (r + 1) % t.length : e.key === "ArrowLeft" ? (r - 1 + t.length) % t.length : e.key === "Home" ? 0 : e.key === "End" ? t.length - 1 : void 0;
		i !== void 0 && (e.preventDefault(), n[i]?.focus());
	}
	_loadTab(e) {
		e !== "live" && (this._tabError = void 0, p[e]().catch((e) => {
			this._tabError = a(e).message;
		}));
	}
	updated() {
		this._renderedStates = this.hass?.states;
	}
	async reload() {
		await this._load(!0);
	}
	async _load(e = !1) {
		let t = this.hass;
		if (!t || !this.deviceId) return;
		let n = ++this._loadSeq;
		e || (this._device = void 0, this._error = void 0);
		try {
			let [e, r] = await Promise.all([s(t, this.deviceId), c(t)]);
			if (n !== this._loadSeq) return;
			this._catalog = r, this._device = e, this._error = void 0, this._watched = f(e);
		} catch (e) {
			if (n !== this._loadSeq) return;
			this._error = a(e).message;
		}
	}
	_subscribeRegistry(e) {
		this._unsubRegistry = e.connection.subscribeEvents((e) => {
			let t = e.data?.entity_id;
			(!t || this._device?.connections.some((e) => e.entities.some((e) => e.entity_id === t))) && (clearTimeout(this._reloadTimer), this._reloadTimer = setTimeout(() => void this.reload(), m));
		}, "entity_registry_updated").catch(() => void 0);
	}
	_number(e) {
		return this.cameras.find((t) => t.id === e)?.number;
	}
	render() {
		this.renderCount += 1;
		let t = this._device, n = t?.node, i = t ? g(this.tab, t) : void 0;
		return e`
      <div class="header">
        <button class="text with-icon back" @click=${() => {
			l(this, { view: "list" });
		}}>${o("back")}All devices</button>
      </div>
      ${this._error ? e`<div class="banner error" role="alert">Could not load the device: ${this._error}</div>` : r}
      ${n ? e`<div class="title">
              ${this._number(n.id) === void 0 ? r : e`<span class="plat" aria-hidden="true">${this._number(n.id)}</span>`}
              <h1>${n.name ?? "Reolink device"}</h1>
              <p class="kind muted">${_(t)}</p>
              ${n.kind === "camera" ? e`<button
                    class="text with-icon recordings"
                    @click=${() => {
			l(this, {
				view: "playback",
				id: n.id
			});
		}}
                  >
                    ${o("recordings")}Recordings
                  </button>` : r}
            </div>
            <div
              class="tabs"
              role="tablist"
              aria-label=${n.name ?? "Device"}
              @keydown=${(e) => {
			this._onTabKey(e, b(t));
		}}
            >
              ${b(t).map((t) => e`<button
                  role="tab"
                  id=${`tab-${t}`}
                  aria-controls="tab-panel"
                  aria-selected=${i === t ? "true" : "false"}
                  tabindex=${i === t ? "0" : "-1"}
                  class=${i === t ? "active" : ""}
                  @click=${() => {
			l(this, {
				view: "device",
				id: this.deviceId,
				tab: t
			});
		}}
                >
                  ${t === "overview" && n.kind === "camera" ? "Details" : v[t]}
                </button>`)}
            </div>
            ${this._tabError ? e`<div class="banner error" role="alert">
                  Could not load this tab: ${this._tabError}.
                  <button
                    @click=${() => {
			this._loadTab(g(this.tab, t));
		}}
                  >
                    Try again
                  </button>
                </div>` : r}
            <div class="panel" role="tabpanel" id="tab-panel" aria-labelledby=${`tab-${i ?? this.tab}`}>
            ${g(this.tab, t) === "live" ? e`<rv-live-camera .hass=${this.hass} .deviceId=${n.id}></rv-live-camera>
                  ${this._renderToday(n)}` : g(this.tab, t) === "overview" ? e`<rv-overview
                  .hass=${this.hass}
                  .device=${t}
                  .devices=${this.devices}
                  .cameras=${this.cameras}
                ></rv-overview>` : e`<rv-settings
                  .hass=${this.hass}
                  .device=${t}
                  .catalog=${this._catalog}
                  .live=${y(t)}
                  .cameras=${this.devices?.cameras ?? []}
                  @rv-entity-enabled=${() => void this.reload()}
                ></rv-settings>`}
            </div>` : this._error ? r : e`<p class="muted">Loading…</p>`}
    `;
	}
	_renderToday(t) {
		return t.kind !== "camera" || t.recordings?.where === "none" || t.primary_view === "snapshot" ? r : (this._only?.has(t.id) !== !0 && (this._only = /* @__PURE__ */ new Set([t.id])), e`<rv-timetable
      single
      .hass=${this.hass}
      .cameras=${this.cameras}
      .cameraFilter=${this._only}
    ></rv-timetable>`);
	}
	static styles = [i, n`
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
    `];
};
function g(e, t) {
	return e === "live" ? y(t) ? "live" : "overview" : e;
}
function _(e) {
	let t = e.node, n = [u(t.kind), t.model ?? void 0];
	if (t.kind === "camera" && t.connections.length > 1) {
		let e = new Set(t.connections.map((e) => e.via));
		n.push(e.has("nvr") && e.has("direct") ? "on the NVR and added directly" : `${String(t.connections.length)} connections`);
	}
	return n.filter(Boolean).join(" · ");
}
var v = {
	overview: "Overview",
	live: "Live",
	settings: "Settings"
};
function y(e) {
	return e.node.kind === "camera" && !e.degraded;
}
function b(e) {
	return y(e) ? [
		"live",
		"settings",
		"overview"
	] : ["overview", "settings"];
}
customElements.get("rv-device-page") || customElements.define("rv-device-page", h);
//#endregion
export { h as RvDevicePage, y as hasLive, _ as kindLine, g as shownTab, b as tabsFor, f as watchedEntities };
