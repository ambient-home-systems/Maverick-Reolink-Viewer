import { i as e, n as t, o as n, r } from "./lit-xoJTt6H1.js";
import { B as i, Gt as a, St as o, V as s } from "./live-DCNJaEAH.js";
import { t as c } from "./display-DtBOM9DL.js";
import { a as l, c as u, r as d } from "./config-Dtv2TJxn.js";
import { i as f, n as p, r as m, t as h } from "./editor-event-C08q9reu.js";
//#region src/card/editor.ts
var g = class extends t {
	static properties = {
		hass: { attribute: !1 },
		_raw: { state: !0 },
		_cameras: { state: !0 },
		_error: { state: !0 },
		_switchError: { state: !0 }
	};
	_loading = !1;
	constructor() {
		super(), this._raw = {};
	}
	setConfig(e) {
		this._raw = { ...e };
	}
	get _config() {
		try {
			return l(this._raw);
		} catch {
			return;
		}
	}
	willUpdate() {
		this.hass && !this._cameras && !this._loading && !this._error && this._load(this.hass);
	}
	async _load(e) {
		this._loading = !0;
		try {
			this._cameras = (await o(e)).cameras;
		} catch (e) {
			this._error = a(e).message;
		} finally {
			this._loading = !1;
		}
	}
	_change(e) {
		this._raw = u(this._raw, e), this.dispatchEvent(new CustomEvent(h, {
			detail: { config: this._raw },
			bubbles: !0,
			composed: !0
		}));
	}
	render() {
		let t = this._config;
		if (!t) return e`<p class="note">These settings can only be changed in the card's YAML.</p>`;
		let n = this._cameras, i = n?.find((e) => e.id === t.camera);
		return e`<div class="form">
      <label class="field">
        <span class="name">Camera</span>
        ${n ? e`<select
              @change=${(e) => {
			this._change({ camera: e.target.value });
		}}
            >
              ${i ? r : e`<option value="" selected disabled>Choose a camera</option>`}
              ${n.map((n) => e`<option value=${n.id} ?selected=${n.id === t.camera}>${n.name}</option>`)}
            </select>` : e`<span class="note">${this._error ? `Could not load the cameras: ${this._error}` : "Loading the cameras…"}</span>`}
      </label>
      ${i ? this._renderWarm(i, t) : r}

      <fieldset>
        <legend class="name">Quality</legend>
        ${this._radio("quality", "sd", t.quality, "SD", "The camera's sub stream: light, and at once on a camera kept warm.")}
        ${this._radio("quality", "hd", t.quality, "HD", "Its full-quality stream on the card itself. It takes a few seconds to start each time, and one more of the NVR's or camera's streams while shown. Full screen plays HD either way.")}
      </fieldset>

      <label class="field">
        <span class="name">Tap the card to</span>
        <select
          @change=${(e) => {
			this._change({ tap_action: e.target.value });
		}}
        >
          <option value="full_screen" ?selected=${t.tap_action === "full_screen"}>Go full screen, in HD</option>
          <option value="open_panel" ?selected=${t.tap_action === "open_panel"}>Open the camera in Reolink</option>
          <option value="none" ?selected=${t.tap_action === "none"}>Nothing</option>
        </select>
      </label>
      ${i?.visitor_entity ? this._renderRing(t) : r}

      ${m(t, (e) => {
			this._change(e);
		}, "Automatic: in full screen")}
      ${f(t, (e) => {
			this._change(e);
		}, c, e`${this._check("show_name", t.show_name, "The camera's name")}
        ${this._check("show_state", t.show_state, "Its state (Live, Starting); problems always show")}`)}

      <fieldset>
        <legend class="name">The picture</legend>
        ${this._radio("fit", "cover", t.fit, "Fill the card", "Crops the picture when the card's shape differs from it.")}
        ${this._radio("fit", "contain", t.fit, "Show it whole", "With bars where the card's shape differs from it.")}
      </fieldset>
    </div>`;
	}
	_renderWarm(t, n) {
		if (s(t)?.is_battery) return e`<p class="note">
        A battery camera is never kept warm, so it can sleep: the card shows its last picture, and its video plays when
        tapped.
      </p>`;
		let o = t.keep_warm_entity;
		if (!o) return r;
		let c = i(this.hass, t), l = this.hass?.states[o]?.state;
		return e`<div class=${c ? "warm" : "warm cold"}>
      ${c || n.quality === "hd" ? r : e`<p class="warning" role="status">
            Not kept warm: its video takes a few seconds to start. Keep it warm to start at once.
          </p>`}
      <label class="check">
        <input
          type="checkbox"
          .checked=${l === "on"}
          ?disabled=${l !== "on" && l !== "off"}
          @change=${(e) => {
			let t = e.target.checked;
			this._switchError = void 0, this.hass?.callService("switch", t ? "turn_on" : "turn_off", { entity_id: o }).catch((e) => {
				this._switchError = a(e).message;
			});
		}}
        />
        <span>
          Keep warm
          <span class="note">Keeps the camera connected, using one of its NVR's or camera's streams all the time.</span>
        </span>
      </label>
      ${this._switchError ? e`<p class="warning" role="alert">Could not change it: ${this._switchError}</p>` : r}
    </div>`;
	}
	_radio(t, n, r, i, a) {
		return e`<label class="check">
      <input
        type="radio"
        name=${t}
        .checked=${n === r}
        @change=${() => {
			this._change({ [t]: n });
		}}
      />
      <span>${i} <span class="note">${a}</span></span>
    </label>`;
	}
	_renderRing(t) {
		let n = t.ring_full_screen;
		return e`<fieldset>
      <legend class="name">When it rings</legend>
      <label class="check">
        <input
          type="checkbox"
          .checked=${n > 0}
          @change=${(e) => {
			this._change({ ring_full_screen: e.target.checked ? 30 : 0 });
		}}
        />
        <span
          >Go full screen
          <span class="note"
            >On every screen showing this card. On a Fully Kiosk tablet with its JavaScript interface on, it wakes the
            screen first.</span
          ></span
        >
      </label>
      ${n > 0 ? e`<label class="seconds">
            For
            <input
              type="number"
              min=${5}
              max=${600}
              step="5"
              .value=${String(n)}
              @change=${(e) => {
			let t = e.target, n = Math.round(Number(t.value)), r = Number.isFinite(n) ? Math.min(600, Math.max(5, n)) : 30;
			t.value = String(r), this._change({ ring_full_screen: r });
		}}
            />
            seconds
          </label>` : r}
    </fieldset>`;
	}
	_check(t, n, r) {
		return e`<label class="check">
      <input
        type="checkbox"
        .checked=${n}
        @change=${(e) => {
			this._change({ [t]: e.target.checked });
		}}
      />
      <span>${r}</span>
    </label>`;
	}
	static styles = [p, n`
      :host {
        display: block;
        color: var(--primary-text-color);
      }
      .form {
        display: flex;
        flex-direction: column;
        gap: 16px;
      }
      .field {
        display: flex;
        flex-direction: column;
        gap: 6px;
      }
      .name {
        font-weight: 500;
      }
      select {
        min-height: 40px;
        padding: 0 8px;
        border: 1px solid var(--divider-color, rgba(0, 0, 0, 0.2));
        border-radius: 4px;
        color: var(--primary-text-color);
        background: var(--card-background-color, transparent);
        font: inherit;
      }
      fieldset {
        display: flex;
        flex-direction: column;
        gap: 8px;
        margin: 0;
        padding: 0;
        border: none;
      }
      legend {
        padding: 0;
        margin-bottom: 6px;
      }
      .check {
        display: flex;
        gap: 8px;
        align-items: flex-start;
      }
      .check input {
        margin: 3px 0 0;
        accent-color: var(--primary-color);
      }
      .check > span {
        display: flex;
        flex-direction: column;
      }
      .seconds {
        display: flex;
        gap: 8px;
        align-items: center;
        padding-left: 24px;
      }
      .seconds input {
        width: 5em;
        min-height: 36px;
        padding: 0 8px;
        border: 1px solid var(--divider-color, rgba(0, 0, 0, 0.2));
        border-radius: 4px;
        color: var(--primary-text-color);
        background: var(--card-background-color, transparent);
        font: inherit;
      }
      .note {
        margin: 0;
        color: var(--secondary-text-color);
        font-size: 0.9em;
      }
      .warm {
        display: flex;
        flex-direction: column;
        gap: 8px;
      }
      /* As Home Assistant's own alerts: a light tint of its warning colour. */
      .warning {
        margin: 0;
        padding: 8px 12px;
        border-radius: 4px;
        background: color-mix(in srgb, var(--warning-color, #ffa600) 16%, transparent);
      }
    `];
};
customElements.get("reolink-viewer-camera-editor") || customElements.define(d, g);
//#endregion
