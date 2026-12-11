import { a as e, n as t, r as n, t as r } from "./lit-DdRjbP0M.js";
import { F as i, I as a, L as o, M as s, O as c, P as l, j as u, t as d } from "./live-Sh6ud3AJ.js";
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
var x = class extends r {
	static properties = {
		hass: { attribute: !1 },
		config: { attribute: !1 },
		_hd: { state: !0 }
	};
	_data = new l(this);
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
		let e = this._data.cameras && this.config?.camera ? i(this._data.cameras, this.config.camera) : void 0;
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
		this._choosing !== t && (this._choosing = t, c(e).then((e) => {
			this._choosing === t && (this._hd = {
				connectionId: t,
				stream: e.stream
			});
		}));
	}
	render() {
		let e = this.config, t = this._data;
		if (!e?.camera) return this._card(n`<p class="note">Choose a camera in this card's settings.</p>`);
		if (t.error) return this._card(n`<div class="banner error" role="alert">
          Could not load live view: ${t.error}
          <button
            @click=${() => {
			t.reload();
		}}
          >
            Try again
          </button>
        </div>`);
		if (!t.cameras) return this._card(n`<p class="note on-board">Loading…</p>`, !0);
		let r = i(t.cameras, e.camera);
		if (!r) return this._card(n`<p class="note">This camera cannot be watched live. Choose another in this card's settings.</p>`);
		let a = o(r), s = a ? this._stream(a) : "sub", c = b(a, s ?? "sub");
		return c && f(r.id, c), this._card(s === void 0 ? n`<p class="note on-board">Loading…</p>` : this._tile(r, a, s), !0, c);
	}
	_tile(e, t, r) {
		let i = this.config, o = i?.tap_action ?? "full_screen", s = e.name;
		return n`<rv-live-tile
      fill
      compact
      .fit=${i?.fit ?? "cover"}
      .hass=${this.hass}
      .camera=${e}
      .connection=${t}
      .stream=${r}
      .image=${this._data.images[e.id]}
      .iceServers=${this._data.iceServers}
      .warm=${r === "sub" ? a(this.hass, e) : void 0}
      .controls=${e.controls}
      .suspended=${h.asleep || _ !== void 0 && _ !== this}
      .hideName=${i?.show_name === !1}
      .hideState=${i?.show_state === !1}
      .tapLabel=${o === "open_panel" ? `Open ${s} in Reolink` : `${s} full screen`}
      ?openable=${o !== "none"}
      @rv-live-open=${(t) => {
			t.stopPropagation(), o === "open_panel" ? y(e.id) : t.target.enterFull();
		}}
      @rv-live-full=${(e) => {
			e.stopPropagation(), e.detail.full ? v(this) : (this._ringFull = !1, _ === this && v(void 0));
		}}
    ></rv-live-tile>`;
	}
	_card(e, r = !1, i) {
		return n`<ha-card>
      ${r ? n`<div class="frame" style=${i ? `--ratio: ${i.toFixed(4)}` : t}>${e}</div>` : n`<div class="message">${e}</div>`}
    </ha-card>`;
	}
	static styles = [
		u,
		s,
		e`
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
