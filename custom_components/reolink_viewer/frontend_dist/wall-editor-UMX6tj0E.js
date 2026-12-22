import { i as e, n as t, o as n, r } from "./lit-xoJTt6H1.js";
import { Ft as i, Gt as a } from "./live-DCNJaEAH.js";
import { i as o } from "./display-DtBOM9DL.js";
import { a as s, o as c, r as l } from "./wall-config-fD3bz1B7.js";
import { i as u, n as d, r as f, t as p } from "./editor-event-C08q9reu.js";
//#region src/card/wall-editor.ts
var m = class extends t {
	static properties = {
		hass: { attribute: !1 },
		_raw: { state: !0 },
		_layouts: { state: !0 },
		_error: { state: !0 }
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
			return c(this._raw);
		} catch {
			return;
		}
	}
	willUpdate() {
		this.hass && !this._layouts && !this._loading && !this._error && this._load(this.hass);
	}
	async _load(e) {
		this._loading = !0;
		try {
			this._layouts = (await i(e)).layouts;
		} catch (e) {
			this._error = a(e).message;
		} finally {
			this._loading = !1;
		}
	}
	_change(e) {
		this._raw = s(this._raw, e), this.dispatchEvent(new CustomEvent(p, {
			detail: { config: this._raw },
			bubbles: !0,
			composed: !0
		}));
	}
	render() {
		let t = this._config;
		if (!t) return e`<p class="note">These settings can only be changed in the card's YAML.</p>`;
		let n = this._layouts, i = !t.layout || (n?.some((e) => e.id === t.layout) ?? !0);
		return e`<div class="form">
      <label class="field">
        <span class="name">Layout</span>
        ${n ? e`<select
              @change=${(e) => {
			let t = e.target.value;
			this._change(t ? { layout: t } : { layout: "" });
		}}
            >
              <option value="" ?selected=${!t.layout}>All cameras</option>
              ${n.map((n) => e`<option value=${n.id} ?selected=${n.id === t.layout}>${n.name}</option>`)}
              ${i ? r : e`<option value=${t.layout ?? ""} selected>“${t.layout}” (not one of yours)</option>`}
            </select>` : e`<span class="note">${this._error ? `Could not load the layouts: ${this._error}` : "Loading the layouts…"}</span>`}
        <span class="note">
          Layouts are made on the Reolink panel's Wall (in the Layout menu), and are your own: shown to another Home
          Assistant user, the card shows every camera.
        </span>
      </label>
      <label class="check">
        <input
          type="checkbox"
          .checked=${t.show_bar}
          @change=${(e) => {
			this._change({ show_bar: e.target.checked });
		}}
        />
        <span>
          Show the bar
          <span class="note">The layout's name, its pages, the time and full screen, above the video.</span>
        </span>
      </label>
      ${f(t, (e) => {
			this._change(e);
		}, "Automatic: on each tile, and in full screen")}
      ${u(t, (e) => {
			this._change(e);
		}, o)}
    </div>`;
	}
	static styles = [d, n`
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
      .note {
        margin: 0;
        color: var(--secondary-text-color);
        font-size: 0.9em;
      }
    `];
};
customElements.get("reolink-viewer-wall-editor") || customElements.define(l, m);
//#endregion
