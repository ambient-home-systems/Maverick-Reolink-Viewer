import { i as e, n as t, o as n, r, t as i } from "./lit-Bq4i85ev.js";
import { I as a, It as o, P as s, at as c } from "./live-CjMsL6uS.js";
import { K as l, Q as u, Z as d } from "./home-BJUJqzNk.js";
import { a as f, c as p, d as m, i as h, l as g, n as _, o as v, r as y, s as b, t as x, u as S } from "./source-GUAXsds6.js";
//#region \0rolldown/runtime.js
var C = Object.defineProperty, w = (e, t) => {
	let n = {};
	for (var r in e) C(n, r, {
		get: e[r],
		enumerable: !0
	});
	return t || C(n, Symbol.toStringTag, { value: "Module" }), n;
};
//#endregion
//#region src/keys.ts
function T(e) {
	return e.composedPath().some((e) => e instanceof HTMLElement && (/^(INPUT|TEXTAREA|SELECT|RV-TIMELINE|RV-CALENDAR)$/.test(e.tagName) || e.isContentEditable));
}
//#endregion
//#region src/components/playback-view.ts
var E = /* @__PURE__ */ w({ RvPlaybackView: () => k }), D = {
	playback: () => import("./playback-DaJ43TwC.js").then((e) => e.t),
	pictures: () => import("./event-pictures-CEVb3xOd.js")
}, O = 1e3, k = class extends t {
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
	_pickerFocused = !1;
	_picker;
	constructor() {
		super(), this.cameras = [], this.addEventListener(l, (e) => {
			this._date = e.detail.date;
		}), this.addEventListener("keydown", (e) => {
			if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || !/^[1-9]$/.test(e.key) || T(e)) return;
			let t = this.pickerCameras.find((t) => t.number === Number(e.key));
			t && (e.preventDefault(), this.choose(t.id));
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
		return y(this.devices?.cameras ?? [], this.cameras);
	}
	get unknownCamera() {
		return this.cameraId !== void 0 && this.devices !== void 0 && !this.devices.cameras.some((e) => e.id === this.cameraId);
	}
	shouldUpdate(e) {
		return e.size === 1 && e.has("hass") && this._renderedStates !== void 0 ? m(this._renderedStates, this.hass?.states, this._watched) : !0;
	}
	willUpdate(e) {
		if (this.cameraId === void 0 && this.devices) {
			let e = x(this.pickerCameras, b());
			e && u(this, {
				view: "playback",
				id: e
			});
		}
		if (e.has("cameraId") ? (this._device = void 0, this._error = void 0, this._watched = [], this.cameraId !== void 0 && this.hass && this._load()) : e.has("hass") && this.hass && this.cameraId !== void 0 && !this._device && !this._error && this._load(), e.has("hass") && this.hass && this.isConnected && !this._unsubRegistry && this._subscribeRegistry(this.hass), e.has("_device") && this._device) {
			let e = p(this._device);
			e && this._loadShown(e), e === "playback" && this.cameraId && v(this.cameraId);
		}
	}
	update(e) {
		let t = this.ownerDocument.activeElement;
		for (; t && t !== this;) t = t.shadowRoot?.activeElement ?? null;
		let n = t ? this.shadowRoot?.activeElement : null;
		this._pickerFocused = n?.getAttribute("role") === "radio", super.update(e);
	}
	updated() {
		this._renderedStates = this.hass?.states;
		let e = this.renderRoot.querySelector(".picker");
		if (!e) return;
		let t = e.querySelector("[aria-checked=\"true\"]");
		this._pickerFocused && !e.contains(this.renderRoot.activeElement) && e.querySelector("[tabindex=\"0\"]")?.focus(), e !== this._picker && (this._picker = e, t && e.scrollWidth > e.clientWidth && (e.scrollLeft = t.offsetLeft - (e.clientWidth - t.offsetWidth) / 2));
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
			this._device = e, this._error = void 0, this._watched = S(e);
		} catch (e) {
			if (r !== this._loadSeq) return;
			this._error = o(e).message;
		}
	}
	_loadShown(e) {
		e !== "no-recordings" && (this._loadError = void 0, D[e]().catch((e) => {
			this._loadError = o(e).message;
		}));
	}
	_subscribeRegistry(e) {
		this._unsubRegistry = e.connection.subscribeEvents((e) => {
			let t = e.data?.entity_id;
			(!t || this._device?.connections.some((e) => e.entities.some((e) => e.entity_id === t))) && (clearTimeout(this._reloadTimer), this._reloadTimer = setTimeout(() => void this.reload(), O));
		}, "entity_registry_updated").catch(() => void 0);
	}
	choose(e) {
		e !== this.cameraId && d(this, {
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
	_renderPicker(t) {
		let n = this.pickerCameras, i = n.some((e) => e.id === this.cameraId) ? this.cameraId : void 0, a = i ?? n[0]?.id;
		return e`<div
      class="picker"
      slot=${t ?? r}
      role="radiogroup"
      aria-label="Camera"
      @keydown=${(e) => {
			this._onPickerKey(e);
		}}
    >
      ${n.map((t) => e`<button
          role="radio"
          class=${[t.id === i ? "chosen" : "", t.playable ? "" : "quiet"].filter(Boolean).join(" ")}
          aria-checked=${t.id === i ? "true" : "false"}
          tabindex=${t.id === a ? "0" : "-1"}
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
		let n = t.node, r = p(t);
		if (r === "playback" && n.kind === "camera") return i(n.id, e`<rv-playback
          .hass=${this.hass}
          .deviceId=${n.id}
          .cameraName=${n.name ?? ""}
          .at=${this.at}
          .date=${this._date}
          .offline=${h(t)}
          .storage=${n.recordings?.storage ?? null}
          .recorder=${f(t)}
          .number=${this.cameras.find((e) => e.id === n.id)?.number}
          >${this._renderPicker("picker")}</rv-playback
        >`);
		if (r === "no-recordings") {
			let n = _(t, g(t, this.hass?.states));
			return e`<div class="board">${this._renderPicker()}${n.board}</div>
        <div class="body">${n.advice}</div>`;
		}
		return r === "pictures" ? i(n.id, e`<rv-event-pictures
          .hass=${this.hass}
          .deviceId=${n.id}
          .cameraName=${n.name ?? ""}
          .number=${this.cameras.find((e) => e.id === n.id)?.number}
          .at=${this.at}
          >${this._renderPicker("picker")}</rv-event-pictures
        >`) : e`<div class="board">${this._renderPicker()}</div>
      <div class="body"></div>`;
	}
	render() {
		let t = this._device, n = t && !this._loadError ? this._renderShown(t) : void 0;
		if (n) return e`${n}`;
		let i = this.cameraId !== void 0 && !this._error && !this.unknownCamera && !this._loadError;
		return e`<div class="board">
        ${this._renderPicker()}
        ${i ? e`<div class="frame" role="status"><span>Loading…</span></div>` : r}
      </div>
      <div class="body">
        ${this.unknownCamera ? e`<p class="gone" role="status">This camera is no longer in Home Assistant.</p>` : r}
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
      </div>`;
	}
	static styles = [
		a,
		s,
		n`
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
        max-width: calc(max(200px, calc(100vh - 358px)) * 16 / 9);
        margin: 8px auto 0;
        aspect-ratio: 16 / 9;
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
      .gone {
        margin: 0;
      }
      .loading {
        margin: 0;
      }
      .picker {
        position: relative;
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
        border: 1px solid var(--rv-board-rule);
        border-radius: 0;
        background: transparent;
        color: var(--rv-on-board);
        font-family: var(--rv-font);
        font-size: 15px;
        font-weight: 500;
        white-space: nowrap;
      }
      .picker button:hover:not(.chosen) {
        background: transparent;
        border-color: var(--rv-on-board-muted);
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
      /* Nothing to play here: quieter, but its name stays readable (4.5:1). */
      .picker button.quiet:not(.chosen) .board-num {
        opacity: 0.45;
      }
      .picker button.quiet:not(.chosen) .name {
        color: var(--rv-on-board-muted);
      }
      /* A camera off the board has no number: its name alone. */
      .picker button:not(:has(.board-num)) {
        padding-left: 14px;
      }
      /* The phone: one row that scrolls sideways; the cameras not chosen are their numbers. */
      @container (max-width: 600px) {
        .board {
          padding: 8px 14px 14px;
        }
        .body {
          padding: 14px 14px 40px;
        }
        .picker {
          flex-wrap: nowrap;
          overflow-x: auto;
          scroll-snap-type: x proximity;
          scrollbar-width: none;
        }
        .picker button {
          flex: none;
          min-height: 44px;
          scroll-snap-align: center;
        }
        .picker button:not(.chosen):has(.board-num) {
          width: 44px;
          padding: 0;
          justify-content: center;
        }
        .picker button:not(.chosen) .board-num + .name {
          display: none;
        }
      }
      /* A camera with nothing to play: its snapshot on the board, why over it as a tile says it. */
      .board .frame.empty-tab {
        position: relative;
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
        background: var(--rv-board-scrim);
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
      .advice {
        max-width: 64ch;
        margin: 0;
        color: var(--rv-muted);
        font-size: 13px;
        font-weight: 500;
      }
      .loading {
        margin: 0;
      }
    `
	];
};
customElements.get("rv-playback-view") || customElements.define("rv-playback-view", k);
//#endregion
export { k as RvPlaybackView, T as n, w as r, E as t };
