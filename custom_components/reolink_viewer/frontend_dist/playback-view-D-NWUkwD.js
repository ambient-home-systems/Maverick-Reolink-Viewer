import { i as e, n as t, o as n, r, t as i } from "./lit-Bq4i85ev.js";
import { Mt as a, N as o, j as s, tt as c } from "./live-YEN98qPF.js";
import { J as l, U as u, Y as d } from "./home-B8wwKOdy.js";
import { a as f, c as p, i as m, l as h, n as g, o as _, r as v, s as y, t as b, u as x } from "./source-acCR2Ebp.js";
//#region src/components/playback-view.ts
var S = {
	playback: () => import("./playback-B2G2wtn5.js").then((e) => e.t),
	pictures: () => import("./event-pictures-BHFSvD7i.js")
}, C = 1e3, w = class extends t {
	static properties = {
		hass: { attribute: !1 },
		cameras: { attribute: !1 },
		devices: { attribute: !1 },
		cameraId: { attribute: !1 },
		at: { attribute: !1 },
		_device: { state: !0 },
		_error: { state: !0 },
		_loadError: { state: !0 }
	};
	_date;
	_watched = [];
	_renderedStates;
	_loadSeq = 0;
	_unsubRegistry;
	_reloadTimer;
	constructor() {
		super(), this.cameras = [], this.addEventListener(u, (e) => {
			this._date = e.detail.date;
		});
	}
	connectedCallback() {
		super.connectedCallback(), this.hass && !this._unsubRegistry && this._subscribeRegistry(this.hass);
	}
	disconnectedCallback() {
		super.disconnectedCallback(), clearTimeout(this._reloadTimer);
		let e = this._unsubRegistry;
		this._unsubRegistry = void 0, e?.then((e) => e?.()).catch(() => void 0);
	}
	get pickerCameras() {
		return v(this.devices?.cameras ?? [], this.cameras);
	}
	get unknownCamera() {
		return this.cameraId !== void 0 && this.devices !== void 0 && !this.devices.cameras.some((e) => e.id === this.cameraId);
	}
	shouldUpdate(e) {
		return e.size === 1 && e.has("hass") && this._renderedStates !== void 0 ? x(this._renderedStates, this.hass?.states, this._watched) : !0;
	}
	willUpdate(e) {
		if (this.cameraId === void 0 && this.devices) {
			let e = b(this.pickerCameras, y());
			e && d(this, {
				view: "playback",
				id: e
			});
		}
		if (e.has("cameraId") ? (this._device = void 0, this._error = void 0, this._watched = [], this.cameraId !== void 0 && this.hass && this._load()) : e.has("hass") && this.hass && this.cameraId !== void 0 && !this._device && !this._error && this._load(), e.has("hass") && this.hass && this.isConnected && !this._unsubRegistry && this._subscribeRegistry(this.hass), e.has("_device") && this._device) {
			let e = p(this._device);
			e && this._loadShown(e), e === "playback" && this.cameraId && _(this.cameraId);
		}
	}
	updated() {
		this._renderedStates = this.hass?.states;
	}
	async reload() {
		await this._load(!0);
	}
	async _load(e = !1) {
		let t = this.hass, n = this.cameraId;
		if (!t || n === void 0) return;
		let r = ++this._loadSeq;
		e || (this._device = void 0, this._error = void 0);
		try {
			let e = await c(t, n);
			if (r !== this._loadSeq) return;
			this._device = e, this._error = void 0, this._watched = h(e);
		} catch (e) {
			if (r !== this._loadSeq) return;
			this._error = a(e).message;
		}
	}
	_loadShown(e) {
		e !== "no-recordings" && (this._loadError = void 0, S[e]().catch((e) => {
			this._loadError = a(e).message;
		}));
	}
	_subscribeRegistry(e) {
		this._unsubRegistry = e.connection.subscribeEvents((e) => {
			let t = e.data?.entity_id;
			(!t || this._device?.connections.some((e) => e.entities.some((e) => e.entity_id === t))) && (clearTimeout(this._reloadTimer), this._reloadTimer = setTimeout(() => void this.reload(), C));
		}, "entity_registry_updated").catch(() => void 0);
	}
	choose(e) {
		e !== this.cameraId && l(this, {
			view: "playback",
			id: e
		});
	}
	_onPickerKey(e) {
		let t = [...this.renderRoot.querySelectorAll("[role=\"radio\"]")], n = t.findIndex((e) => e === this.renderRoot.activeElement);
		if (n < 0) return;
		let r = t.length - 1, i = e.key === "ArrowRight" || e.key === "ArrowDown" ? n === r ? 0 : n + 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? n === 0 ? r : n - 1 : e.key === "Home" ? 0 : e.key === "End" ? r : void 0;
		i !== void 0 && (e.preventDefault(), t[i]?.focus());
	}
	_renderPicker() {
		let t = this.pickerCameras, n = t.some((e) => e.id === this.cameraId) ? this.cameraId : void 0, i = n ?? t[0]?.id;
		return e`<div
      class="picker"
      role="radiogroup"
      aria-label="Camera"
      @keydown=${(e) => {
			this._onPickerKey(e);
		}}
    >
      ${t.map((t) => e`<button
          role="radio"
          class=${[t.id === n ? "chosen" : "", t.playable ? "" : "quiet"].filter(Boolean).join(" ")}
          aria-checked=${t.id === n ? "true" : "false"}
          tabindex=${t.id === i ? "0" : "-1"}
          aria-label=${t.number === void 0 ? t.name : `${String(t.number)} ${t.name}`}
          title=${t.name}
          @click=${() => {
			this.choose(t.id);
		}}
        >
          ${t.number === void 0 ? r : e`<span class="board-num" aria-hidden="true">${t.number}</span>`}
          <span class="name">${t.name}</span>
        </button>`)}
    </div>`;
	}
	_renderShown(t) {
		let n = t.node, a = p(t);
		return a === "playback" && n.kind === "camera" ? i(n.id, e`<rv-playback
          .hass=${this.hass}
          .deviceId=${n.id}
          .cameraName=${n.name ?? ""}
          .at=${this.at}
          .date=${this._date}
          .offline=${m(t)}
          .storage=${n.recordings?.storage ?? null}
          .recorder=${f(t)}
        ></rv-playback>`) : a === "pictures" ? i(n.id, e`<rv-event-pictures .hass=${this.hass} .deviceId=${n.id} .cameraName=${n.name ?? ""} .at=${this.at}></rv-event-pictures>`) : a === "no-recordings" ? g(t) : r;
	}
	render() {
		let t = this._device;
		return e`
      ${this.unknownCamera ? e`<p class="gone" role="status">This camera is no longer in Home Assistant.</p>` : r}
      ${this._renderPicker()}
      ${this._error ? e`<div class="banner error" role="alert">Could not load the camera: ${this._error}</div>` : r}
      ${this._loadError ? e`<div class="banner error" role="alert">
            Could not load this tab: ${this._loadError}.
            <button
              @click=${() => {
			if (t) {
				let e = p(t);
				e && this._loadShown(e);
			}
		}}
            >
              Try again
            </button>
          </div>` : r}
      ${t ? this._renderShown(t) : this.cameraId !== void 0 && !this._error && !this.unknownCamera ? e`<p class="muted loading">Loading…</p>` : r}
    `;
	}
	static styles = [
		o,
		s,
		n`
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
    `
	];
};
customElements.get("rv-playback-view") || customElements.define("rv-playback-view", w);
//#endregion
export { w as RvPlaybackView };
