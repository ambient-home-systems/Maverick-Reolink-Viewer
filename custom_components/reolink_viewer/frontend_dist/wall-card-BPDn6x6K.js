import { i as e, n as t, o as n } from "./lit-xoJTt6H1.js";
import { k as r, t as i } from "./live-DCNJaEAH.js";
import { E as a } from "./home-KRSJuPr6.js";
import { l as o } from "./display-DtBOM9DL.js";
import { n as s } from "./panel-DEOFgUJG.js";
import "./wall-DEOX5k71.js";
//#region src/card/wall-card.ts
var c = class extends t {
	static properties = {
		hass: { attribute: !1 },
		config: { attribute: !1 }
	};
	_display;
	connectedCallback() {
		super.connectedCallback(), i(import.meta.url);
	}
	render() {
		return e`<ha-card>
      <div class="frame">
        <rv-wall
        card
        .hass=${this.hass}
        .layoutId=${this.config?.layout}
        .showBar=${this.config?.show_bar ?? !0}
        .display=${this._tileDisplay()}
        @rv-navigate=${(e) => {
			e.stopPropagation(), s(a(e.detail));
		}}
        ></rv-wall>
      </div>
    </ha-card>`;
	}
	_tileDisplay() {
		let e = this.config;
		if (e) return this._display?.config !== e && (this._display = {
			config: e,
			display: o(e)
		}), this._display.display;
	}
	static styles = [r, n`
      :host {
        display: block;
        height: 100%;
      }
      ha-card {
        display: block;
        height: 100%;
        overflow: hidden;
      }
      /* 16:9, unless the dashboard sets the card's height (a sections view);
         the Wall inside never sizes the card (its strip scrolls sideways). */
      .frame {
        position: relative;
        width: 100%;
        height: 100%;
        min-height: 240px;
        aspect-ratio: 16 / 9;
      }
      rv-wall {
        position: absolute;
        inset: 0;
        height: auto;
      }
    `];
};
customElements.get("rv-wall-card") || customElements.define("rv-wall-card", c);
//#endregion
export { c as RvWallCard };
