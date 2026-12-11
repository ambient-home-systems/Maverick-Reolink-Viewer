import { i as e, n as t, o as n, r } from "./lit-Bq4i85ev.js";
import { F as i, I as a, L as o, M as s, N as c, O as l, R as u, t as d } from "./live-YEN98qPF.js";
import { s as f } from "./config-D80frQMF.js";
import { n as p, t as m } from "./panel-C_Oja-Tm.js";
import { t as h } from "./tablet-dVcWiyCf.js";
//#region src/card/camera-card.ts
var g = /* @__PURE__ */ new Set(), _;
function v(e) {
	if (_ !== e) {
		_ = e;
		for (let e of g) e.requestUpdate();
	}
}
h.onSleep(() => {
	for (let e of g) e.requestUpdate();
});
function y(e) {
	p(`#device/${encodeURIComponent(e)}/live`);
}
function b(e, t) {
	let n = e?.streams[t]?.encoding ?? e?.streams.sub?.encoding, r = n?.width, i = n?.height;
	return r && i ? r / i : void 0;
}
var x = class extends t {
	static properties = {
		hass: { attribute: !1 },
		config: { attribute: !1 },
		_hd: { state: !0 }
	};
	_data = new i(this);
	_choosing;
	_ringSeen;
	_ringTimer;
	_ringFull = !1;
	connectedCallback() {
		super.connectedCallback(), d(import.meta.url), g.add(this), h.listenToFully();
	}
	disconnectedCallback() {
		super.disconnectedCallback(), g.delete(this), _ === this && v(void 0), clearTimeout(this._ringTimer), this._ringFull = !1, this._ringSeen = void 0;
	}
	_tileElement() {
		return this.renderRoot.querySelector("rv-live-tile");
	}
	updated() {
		let e = this._data.cameras && this.config?.camera ? a(this._data.cameras, this.config.camera) : void 0;
		e && this._ring(e);
	}
	_ring(e) {
		let t = e.visitor_entity, n = t ? this.hass?.states[t] : void 0, r = n ? `${n.state}@${n.last_changed}` : "", i = this._ringSeen === void 0;
		if (r === this._ringSeen) return;
		this._ringSeen = r;
		let a = this.config?.ring_full_screen ?? 0;
		if (i || !a || n?.state !== "on") return;
		let o = this._tileElement();
		o && (h.wake(), o.full || (o.enterFull(), this._ringFull = !0), clearTimeout(this._ringTimer), this._ringTimer = setTimeout(() => {
			this._ringFull && this._tileElement()?.exitFull(), this._ringFull = !1;
		}, a * 1e3));
	}
	willUpdate(e) {
		this.toggleAttribute("dark", this.hass?.themes?.darkMode === !0);
		let t = this.config?.camera, n = t ? [t] : [];
		if (e.has("config") && this._data.cameraIds?.join() !== n.join()) {
			let e = this._data.cameraIds !== void 0;
			this._data.cameraIds = n, e && this._data.reload();
		}
		this._data.hass = this.hass;
	}
	_stream(e) {
		if (this.config?.quality !== "hd") return "sub";
		let t = e.connection_id;
		if (this._hd?.connectionId === t) return this._hd.stream ?? "sub";
		this._choosing !== t && (this._choosing = t, l(e).then((e) => {
			this._choosing === t && (this._hd = {
				connectionId: t,
				stream: e.stream
			});
		}));
	}
	render() {
		let t = this.config, n = this._data;
		if (!t?.camera) return this._card(e`<p class="note">Choose a camera in this card's settings.</p>`);
		if (n.error) return this._card(e`<div class="banner error" role="alert">
          Could not load live view: ${n.error}
          <button
            @click=${() => {
			n.reload();
		}}
          >
            Try again
          </button>
        </div>`);
		if (!n.cameras) return this._card(e`<p class="note on-board">Loading…</p>`, !0);
		let r = a(n.cameras, t.camera);
		if (!r) return this._card(e`<p class="note">This camera cannot be watched live. Choose another in this card's settings.</p>`);
		let i = u(r), o = i ? this._stream(i) : "sub", s = b(i, o ?? "sub");
		return s && f(r.id, s), this._card(o === void 0 ? e`<p class="note on-board">Loading…</p>` : this._tile(r, i, o), !0, s);
	}
	_tile(t, n, r) {
		let i = this.config, a = i?.tap_action ?? "full_screen", s = t.name;
		return e`<rv-live-tile
      fill
      compact
      .fit=${i?.fit ?? "cover"}
      .hass=${this.hass}
      .camera=${t}
      .connection=${n}
      .stream=${r}
      .image=${this._data.images[t.id]}
      .iceServers=${this._data.iceServers}
      .warm=${r === "sub" ? o(this.hass, t) : void 0}
      .controls=${t.controls}
      .suspended=${h.asleep || _ !== void 0 && _ !== this}
      .hideName=${i?.show_name === !1}
      .hideState=${i?.show_state === !1}
      .tapLabel=${a === "open_panel" ? `Open ${s} in Reolink` : `${s} full screen`}
      ?openable=${a !== "none"}
      @rv-live-open=${(e) => {
			e.stopPropagation(), a === "open_panel" ? y(t.id) : e.target.enterFull();
		}}
      @rv-live-full=${(e) => {
			e.stopPropagation(), e.detail.full ? v(this) : (this._ringFull = !1, _ === this && v(void 0));
		}}
    ></rv-live-tile>`;
	}
	_card(t, n = !1, i) {
		return e`<ha-card>
      ${n ? e`<div class="frame" style=${i ? `--ratio: ${i.toFixed(4)}` : r}>${t}</div>` : e`<div class="message">${t}</div>`}
    </ha-card>`;
	}
	static styles = [
		s,
		c,
		n`
      /* Around the video, Home Assistant's theme (the panel's own is inside it). */
      :host {
        display: block;
        height: 100%;
        color: var(--primary-text-color, var(--rv-text));
      }
      ha-card {
        display: block;
        height: 100%;
        overflow: hidden;
      }
      /* As tall as the picture, unless the dashboard sets the card's height. */
      .frame {
        position: relative;
        width: 100%;
        height: 100%;
        aspect-ratio: var(--ratio, 16 / 9);
        background: var(--rv-board);
      }
      rv-live-tile {
        position: absolute;
        inset: 0;
      }
      .message {
        padding: 16px;
      }
      .note {
        margin: 0;
        color: var(--secondary-text-color, var(--rv-muted));
      }
      .note.on-board {
        position: absolute;
        inset: 0;
        display: grid;
        place-items: center;
        color: var(--rv-on-board-muted);
      }
    `
	];
};
customElements.get("rv-camera-card") || customElements.define("rv-camera-card", x);
//#endregion
export { m as PANEL_PATH, x as RvCameraCard, y as openInPanel, b as pictureRatio };
