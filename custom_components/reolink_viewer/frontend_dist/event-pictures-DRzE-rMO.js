import { i as e, n as t, o as n, r } from "./lit-Bq4i85ev.js";
import { $ as i, I as a, It as o, St as s, g as c, p as l, xt as u } from "./live-CjMsL6uS.js";
import { a as d, i as f } from "./home-CHw6XFht.js";
//#region src/components/event-pictures.ts
var p = 5e3, m = 15, h = 5, g = 1e3;
function _(e) {
	let t = Math.floor(Math.max(0, e.end - e.start) / p) + 1;
	return Array.from({ length: Math.min(15, t) }, (t, n) => e.start + n * p);
}
function v(e, t) {
	if (!e.length) return;
	if (t === void 0) return e.reduce((e, t) => t.start > e.start ? t : e);
	let n = e.find((e) => e.start <= t && t <= e.end);
	if (n) return n;
	let r = e.filter((e) => e.start <= t);
	return r.length ? r.reduce((e, t) => t.start > e.start ? t : e) : e[0];
}
var y = class extends t {
	static properties = {
		hass: { attribute: !1 },
		deviceId: { attribute: !1 },
		cameraName: { attribute: !1 },
		at: { attribute: !1 },
		_date: { state: !0 },
		_day: { state: !0 },
		_error: { state: !0 },
		_selected: { state: !0 },
		_urls: { state: !0 },
		_index: { state: !0 },
		_picture: { state: !0 },
		_playing: { state: !0 }
	};
	_loadSeq = 0;
	_picturesSeq = 0;
	_timer;
	constructor() {
		super(), this.deviceId = "", this.cameraName = "", this._urls = [], this._index = 0, this._picture = "loading", this._playing = !1;
	}
	disconnectedCallback() {
		super.disconnectedCallback(), this._stop();
	}
	get _zone() {
		return this.hass?.config?.time_zone;
	}
	get _today() {
		return l(Date.now(), this._zone);
	}
	willUpdate(e) {
		if (this.hass && this.deviceId && (e.has("at") || e.has("deviceId") || this._date === void 0)) {
			let e = l(this.at ?? Date.now(), this._zone);
			this._date = e, this._load(e, this.at);
		}
	}
	async _load(e, t) {
		let n = this.hass;
		if (!n) return;
		let r = ++this._loadSeq;
		this._stop(), this._day = void 0, this._error = void 0, this._selected = void 0, this._urls = [];
		try {
			let i = await s(n, this.deviceId, e);
			if (r !== this._loadSeq) return;
			this._day = i;
			let a = v(i.events, t);
			a && this._open(a);
		} catch (e) {
			r === this._loadSeq && (this._error = o(e).message);
		}
	}
	async _open(e) {
		let t = this.hass;
		if (!t) return;
		let n = ++this._picturesSeq;
		this._stop(), this._selected = e.start, this._urls = [], this._index = 0, this._picture = "loading";
		try {
			let { urls: r } = await u(t, this.deviceId, _(e), h);
			if (n !== this._picturesSeq) return;
			this._urls = r.map((e) => e.url), this._preload(1);
		} catch {
			n === this._picturesSeq && (this._picture = "missing");
		}
	}
	_preload(e) {
		let t = this._urls[e];
		t && typeof Image < "u" && (new Image().src = t);
	}
	_show(e) {
		e < 0 || e >= this._urls.length || e === this._index || (this._index = e, this._picture = "loading", this._preload(e + 1));
	}
	_togglePlay() {
		this._playing ? this._stop() : (this._index >= this._urls.length - 1 && this._show(0), this._playing = !0, this._timer = setInterval(() => {
			this._index >= this._urls.length - 1 ? this._stop() : this._show(this._index + 1);
		}, g));
	}
	_stop() {
		clearInterval(this._timer), this._timer = void 0, this._playing = !1;
	}
	_shift(e) {
		let [t, n, r] = (this._date ?? this._today).split("-").map(Number);
		if (!t || !n || !r) return;
		let i = new Date(Date.UTC(t, n - 1, r + e)).toISOString().slice(0, 10);
		i > this._today || (this._date = i, this._load(i, void 0));
	}
	render() {
		let t = this.cameraName || "This camera", n = (this._date ?? this._today) === this._today;
		return e`<div class="note">
        <h2>Pictures of its events</h2>
        <p>
          ${t} keeps its recordings where Reolink Viewer cannot play them yet. Here are its events, with
          pictures from each; play the recordings in the Reolink app.
        </p>
      </div>
      <div class="day-nav" role="group" aria-label="Day">
        <button class="step" aria-label="The day before" @click=${() => {
			this._shift(-1);
		}}>${i("chevronBack")}</button>
        <span class="day">${n ? "Today" : x(this._date ?? this._today)}</span>
        <button class="step" aria-label="The day after" ?disabled=${n} @click=${() => {
			this._shift(1);
		}}>${i("chevron")}</button>
      </div>
      ${this._renderBody()}`;
	}
	_renderBody() {
		if (this._error) return e`<p class="muted" role="alert">
        Could not load this day's events: ${this._error}.
        <button class="text" @click=${() => {
			this._date && this._load(this._date, this.at);
		}}>Try again</button>
      </p>`;
		let t = this._day;
		if (!t) return e`<p class="muted" aria-live="polite">Looking for events…</p>`;
		if (!t.events.length) return e`<p class="muted">No events on this day.</p>`;
		let n = [...t.events].sort((e, t) => t.start - e.start), i = t.events.find((e) => e.start === this._selected);
		return e`<div class="layout">
      ${i ? this._renderViewer(i) : r}
      <ol class="events" aria-label="The day's events">
        ${n.map((t) => e`<li>
            <button aria-pressed=${t.start === this._selected ? "true" : "false"} @click=${() => {
			this._open(t);
		}}>
              <span class="time">${c(t.start, this._zone, !0)}</span>
              <span class="what">${f(t.types)}</span>
              <span class="muted">${d(t.end - t.start)}</span>
            </button>
          </li>`)}
      </ol>
    </div>`;
	}
	_renderViewer(t) {
		let n = this._urls.length, a = this._urls[this._index], o = t.start + this._index * p, s = f(t.types);
		return e`<figure class="viewer">
      <div class="frame">
        ${a ? e`<img
              src=${a}
              alt=${`${s} at ${c(o, this._zone, !0)}`}
              class=${this._picture === "shown" ? "" : "hidden"}
              @load=${() => {
			this._picture = "shown";
		}}
              @error=${() => {
			this._picture = "missing";
		}}
            />` : r}
        ${this._picture === "loading" ? e`<span class="wait" aria-live="polite">Asking the camera for the picture…</span>` : this._picture === "missing" ? e`<span class="wait">No picture of this moment.</span>` : r}
      </div>
      <figcaption>
        <strong>${c(t.start, this._zone, !0)}</strong> · ${s} ·
        ${d(t.end - t.start)}
      </figcaption>
      <div class="controls" role="group" aria-label="Pictures">
        <button class="step" aria-label="The picture before" ?disabled=${this._index <= 0} @click=${() => {
			this._stop(), this._show(this._index - 1);
		}}>${i("previous")}</button>
        <button class="step" aria-label=${this._playing ? "Pause" : "Play the pictures"} ?disabled=${n < 2} @click=${() => {
			this._togglePlay();
		}}>${i(this._playing ? "pause" : "play")}</button>
        <button class="step" aria-label="The picture after" ?disabled=${this._index >= n - 1} @click=${() => {
			this._stop(), this._show(this._index + 1);
		}}>${i("next")}</button>
        <span class="count" aria-live="polite">${n ? `Picture ${String(this._index + 1)} of ${String(n)}` : ""}</span>
      </div>
    </figure>`;
	}
	static styles = [a, n`
      :host {
        display: block;
        padding: 16px 0;
      }
      .note {
        max-width: 64ch;
      }
      .note h2 {
        margin: 0 0 8px;
        font-family: var(--rv-font-cond);
        font-size: 22px;
        font-weight: 600;
      }
      .note p {
        margin: 0 0 12px;
      }
      .day-nav {
        display: flex;
        align-items: center;
        gap: 6px;
        margin: 4px 0 16px;
      }
      .day {
        min-width: 10ch;
        text-align: center;
        font-family: var(--rv-font-cond);
        font-size: 19px;
        font-weight: 600;
      }
      .step {
        width: 36px;
        padding: 0;
        display: grid;
        place-items: center;
      }
      .layout {
        display: grid;
        grid-template-columns: minmax(0, 2fr) minmax(220px, 1fr);
        gap: 20px;
        align-items: start;
      }
      .viewer {
        margin: 0;
      }
      .frame {
        position: relative;
        display: grid;
        place-items: center;
        aspect-ratio: 1;
        max-height: 70vh;
        background: var(--rv-board);
        border-radius: 2px;
        overflow: hidden;
      }
      .frame img {
        width: 100%;
        height: 100%;
        object-fit: contain;
      }
      .frame img.hidden {
        visibility: hidden;
      }
      .wait {
        position: absolute;
        color: var(--rv-on-board-muted);
      }
      figcaption {
        margin: 10px 0 6px;
        font-family: var(--rv-font-cond);
        font-size: 17px;
      }
      .controls {
        display: flex;
        align-items: center;
        gap: 6px;
      }
      .count {
        margin-left: 8px;
        color: var(--rv-muted);
        font-variant-numeric: tabular-nums;
      }
      .events {
        list-style: none;
        margin: 0;
        padding: 0;
        border-top: 1px solid var(--rv-rule);
        max-height: 70vh;
        overflow-y: auto;
      }
      .events li {
        border-bottom: 1px solid var(--rv-rule);
      }
      .events button {
        display: grid;
        grid-template-columns: auto 1fr auto;
        gap: 12px;
        width: 100%;
        padding: 10px 8px;
        border: 0;
        border-radius: 0;
        background: none;
        text-align: left;
        font: inherit;
        color: inherit;
      }
      .events button[aria-pressed="true"] {
        background: var(--rv-ground-2);
        font-weight: 600;
      }
      .time {
        font-variant-numeric: tabular-nums;
      }
      @media (max-width: 700px) {
        .layout {
          grid-template-columns: 1fr;
        }
      }
    `];
}, b = new Intl.DateTimeFormat(void 0, {
	weekday: "short",
	day: "numeric",
	month: "short",
	timeZone: "UTC"
});
function x(e) {
	let [t, n, r] = e.split("-").map(Number);
	return t && n && r ? b.format(new Date(Date.UTC(t, n - 1, r))) : e;
}
customElements.get("rv-event-pictures") || customElements.define("rv-event-pictures", y);
//#endregion
export { m as MAX_PICTURES, p as PICTURE_STEP_MS, g as PLAY_STEP_MS, y as RvEventPictures, v as eventAt, x as pictureDay, _ as pictureTimes };
