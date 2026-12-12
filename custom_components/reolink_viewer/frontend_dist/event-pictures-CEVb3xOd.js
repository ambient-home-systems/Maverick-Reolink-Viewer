import { i as e, n as t, o as n, r } from "./lit-Bq4i85ev.js";
import { $ as i, Ct as a, I as o, It as s, N as c, Ot as l, P as u, St as d, g as f, h as p, p as m, xt as h } from "./live-CjMsL6uS.js";
import { a as g, i as _ } from "./home-BJUJqzNk.js";
import { i as v, n as y, t as b } from "./day-control-A2I3DhbY.js";
import { n as x, t as S } from "./frame-BOLL8b3a.js";
//#region src/components/event-pictures.ts
var C = 5e3, w = 15, T = 5, E = 1e3, D = 10;
function O(e) {
	let t = Math.floor(Math.max(0, e.end - e.start) / C) + 1;
	return Array.from({ length: Math.min(15, t) }, (t, n) => e.start + n * C);
}
function k(e, t) {
	if (!e.length) return;
	if (t === void 0) return e.reduce((e, t) => t.start > e.start ? t : e);
	let n = e.find((e) => e.start <= t && t <= e.end);
	if (n) return n;
	let r = e.filter((e) => e.start <= t);
	return r.length ? r.reduce((e, t) => t.start > e.start ? t : e) : e[0];
}
var A = class extends t {
	static properties = {
		hass: { attribute: !1 },
		deviceId: { attribute: !1 },
		cameraName: { attribute: !1 },
		number: { attribute: !1 },
		at: { attribute: !1 },
		_date: { state: !0 },
		_day: { state: !0 },
		_error: { state: !0 },
		_selected: { state: !0 },
		_urls: { state: !0 },
		_index: { state: !0 },
		_picture: { state: !0 },
		_playing: { state: !0 },
		_thumbs: { state: !0 },
		_calendarOpen: { state: !0 },
		_month: { state: !0 },
		_monthDays: { state: !0 },
		_monthLoading: { state: !0 }
	};
	_loadSeq = 0;
	_picturesSeq = 0;
	_monthSeq = 0;
	_thumbsAsked = /* @__PURE__ */ new Set();
	_timer;
	constructor() {
		super(), this.deviceId = "", this.cameraName = "", this._urls = [], this._index = 0, this._picture = "loading", this._playing = !1, this._thumbs = /* @__PURE__ */ new Map(), this._calendarOpen = !1, this._monthDays = /* @__PURE__ */ new Set(), this._monthLoading = !1;
	}
	disconnectedCallback() {
		super.disconnectedCallback(), this._stop();
	}
	get _zone() {
		return this.hass?.config?.time_zone;
	}
	get _today() {
		return m(Date.now(), this._zone);
	}
	willUpdate(e) {
		if (this.hass && this.deviceId && (e.has("at") || e.has("deviceId") || this._date === void 0)) {
			let e = m(this.at ?? Date.now(), this._zone);
			this._date = e, this._load(e, this.at);
		}
	}
	async _load(e, t) {
		let n = this.hass;
		if (!n) return;
		let r = ++this._loadSeq;
		this._stop(), this._day = void 0, this._error = void 0, this._selected = void 0, this._urls = [], this._thumbs = /* @__PURE__ */ new Map(), this._thumbsAsked = /* @__PURE__ */ new Set();
		try {
			let i = await d(n, this.deviceId, e);
			if (r !== this._loadSeq) return;
			this._day = i;
			let a = k(i.events, t);
			a && this._open(a);
		} catch (e) {
			r === this._loadSeq && (this._error = s(e).message);
		}
	}
	async _loadMonth(e, t) {
		let n = this.hass;
		if (!n) return;
		let r = ++this._monthSeq;
		this._month = {
			year: e,
			month: t
		}, this._monthLoading = !0;
		try {
			let i = await a(n, this.deviceId, e, t);
			r === this._monthSeq && (this._monthDays = new Set(i.days));
		} catch {
			r === this._monthSeq && (this._monthDays = /* @__PURE__ */ new Set());
		} finally {
			r === this._monthSeq && (this._monthLoading = !1);
		}
	}
	async _loadThumbs(e) {
		let t = this.hass, n = e.filter((e) => !this._thumbsAsked.has(e));
		if (!t || !n.length) return;
		let r = this._thumbsAsked;
		n.forEach((e) => r.add(e));
		try {
			let { urls: e } = await h(t, this.deviceId, n, D);
			if (r !== this._thumbsAsked) return;
			let i = new Map(this._thumbs);
			e.forEach((e, t) => i.set(n[t] ?? e.time, e.url)), this._thumbs = i;
		} catch {
			n.forEach((e) => r.delete(e));
		}
	}
	async _open(e) {
		let t = this.hass;
		if (!t) return;
		let n = ++this._picturesSeq;
		this._stop(), this._selected = e.start, this._urls = [], this._index = 0, this._picture = "loading";
		try {
			let { urls: r } = await h(t, this.deviceId, O(e), T);
			if (n !== this._picturesSeq) return;
			this._urls = r.map((e) => e.url), this._preload(1);
		} catch {
			n === this._picturesSeq && (this._picture = "missing");
		}
	}
	_picked(e) {
		let t = this._day;
		e.new && t && this.hass && (this._day = {
			...t,
			events: t.events.map((t) => t.start === e.start ? {
				...t,
				new: !1
			} : t)
		}, l(this.hass, this.deviceId, e.start).catch(() => void 0)), this._open(e);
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
		}, E));
	}
	_stop() {
		clearInterval(this._timer), this._timer = void 0, this._playing = !1;
	}
	_goDay(e) {
		this._calendarOpen = !1;
		let t = e > this._today ? this._today : e;
		t !== this._date && (this._date = t, this._load(t, void 0));
	}
	_toggleCalendar() {
		if (this._calendarOpen = !this._calendarOpen, this._calendarOpen) {
			let [e, t] = (this._date ?? this._today).split("-").map(Number);
			e && t && (this._month?.year !== e || this._month.month !== t) && this._loadMonth(e, t);
		}
	}
	get _opened() {
		return this._day?.events.find((e) => e.start === this._selected);
	}
	render() {
		let t = this._date ?? this._today, n = this._day, i = !n && !this._error, a = this._opened;
		return e`<div class="page">
      <div class="board-head"><slot name="picker"></slot></div>
      <div class="picture">${this._renderBoard(a, i)}</div>
      <div class="deck">
        ${this._error ? e`<div class="banner error problem" role="alert">
              Could not load this day's events: ${this._error}.
              <button class="text" @click=${() => {
			this._date && this._load(this._date, this.at);
		}}>Try again</button>
            </div>` : r}
        <div class="dayline">
          ${b({
			date: t,
			today: this._today,
			open: this._calendarOpen,
			go: (e) => {
				this._goDay(e);
			},
			toggle: () => {
				this._toggleCalendar();
			}
		})}
          <span class="clock">${a ? f(a.start + this._index * C, this._zone, !0) : "--:--:--"}</span>
        </div>
        ${this._calendarOpen && this._month ? e`<rv-calendar
              .year=${this._month.year}
              .month=${this._month.month}
              .days=${this._monthDays}
              .selected=${t}
              .today=${this._today}
              .firstDay=${p(this.hass?.locale?.language)}
              ?loading=${this._monthLoading}
              @rv-month=${(e) => void this._loadMonth(e.detail.year, e.detail.month)}
              @rv-day=${(e) => {
			this._goDay(e.detail.date);
		}}
            ></rv-calendar>` : r}
        ${this._renderSteps(a)}
        <div class="note">
          <h2>Pictures of its events</h2>
          <p class="small">
            ${this.cameraName || "This camera"} keeps its recordings where Reolink Viewer cannot play them yet. Here
            are its events, with pictures from each; play the recordings in the Reolink app.
          </p>
        </div>
      </div>
      <section class="events" aria-labelledby="events-day">
        <div class="events-head">
          <h2 id="events-day">${v(t, this._today)}</h2>
          ${n ? e`<span class="muted">${n.events.length} ${n.events.length === 1 ? "event" : "events"}</span>` : r}
        </div>
        <div class="list">
          ${n ? e`<rv-event-list
                .events=${n.events}
                .thumbs=${this._thumbs}
                .current=${this._selected}
                .timeZone=${this._zone}
                .now=${t === this._today ? n.now : void 0}
                @rv-pick=${(e) => {
			this._picked(e.detail.event);
		}}
                @rv-thumbs-needed=${(e) => void this._loadThumbs(e.detail.times)}
              ></rv-event-list>` : i ? S() : e`<p class="muted">This day's events could not be read.</p>`}
        </div>
      </section>
    </div>`;
	}
	_boardMessage(e, t) {
		if (t) return { text: "Looking for events…" };
		if (!this._day) return { text: "This day's events could not be read." };
		if (!this._day.events.length) return { text: "No events on this day." };
		if (e) {
			if (this._picture === "loading") return { text: "Asking the camera for the picture…" };
			if (this._picture === "missing") return { text: "No picture of this moment." };
		}
	}
	_renderBoard(t, n) {
		let i = t ? this._urls[this._index] : void 0, a = t ? this._urls.length : 0, o = t ? _(t.types) : "", s = t ? t.start + this._index * C : 0, c = this._boardMessage(t, n);
		return e`<figure class="frame" aria-label=${`${this.cameraName || "Camera"}: pictures of its events`}>
      ${i ? e`<img
            src=${i}
            alt=${`${o} at ${f(s, this._zone, !0)}`}
            class=${this._picture === "shown" ? "" : "hidden"}
            @load=${() => {
			this._picture = "shown";
		}}
            @error=${() => {
			this._picture = "missing";
		}}
          />` : r}
      <div class="message ${c ? "on" : ""}" role="status">${c ? e`<span class="what">${c.text}</span>` : r}</div>
      ${this.number === void 0 ? r : e`<span class="num board-num" aria-hidden="true">${this.number}</span>`}
      <span class="state ${a ? "" : "none"}" aria-live="polite">${a ? `Picture ${String(this._index + 1)} of ${String(a)}` : ""}</span>
      <figcaption class="label">
        <span class="name">${this.cameraName || "Camera"}</span>
        ${t ? e`<span class="what">${f(t.start, this._zone)} ${o} · ${g(t.end - t.start)}</span>` : r}
      </figcaption>
    </figure>`;
	}
	_renderSteps(t) {
		let n = t ? this._urls.length : 0;
		return e`<div class="toolbar" role="group" aria-label="Pictures" ?inert=${!t}>
      <button class="square" aria-label="The picture before" title="The picture before" ?disabled=${this._index <= 0} @click=${() => {
			this._stop(), this._show(this._index - 1);
		}}>${i("previous")}</button>
      <button class="play" aria-label=${this._playing ? "Pause" : "Play the pictures"} title=${this._playing ? "Pause" : "Play the pictures"} ?disabled=${n < 2} @click=${() => {
			this._togglePlay();
		}}>${i(this._playing ? "pause" : "play")}</button>
      <button class="square" aria-label="The picture after" title="The picture after" ?disabled=${this._index >= n - 1} @click=${() => {
			this._stop(), this._show(this._index + 1);
		}}>${i("next")}</button>
    </div>`;
	}
	static styles = [
		o,
		y,
		c,
		u,
		x,
		n`
      /* The board: as the player's, a picture in place of the video. */
      .frame {
        position: relative;
        width: 100%;
        aspect-ratio: 16 / 9;
        margin: 0;
        background: var(--rv-board);
        color: var(--rv-on-board);
        overflow: hidden;
      }
      .frame img {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        object-fit: contain;
      }
      .frame img.hidden {
        visibility: hidden;
      }
      .message {
        display: none;
      }
      .message.on {
        position: absolute;
        left: 50%;
        top: 50%;
        z-index: 2;
        transform: translate(-50%, -50%);
        width: max-content;
        max-width: calc(100% - 40px);
        padding: 8px 14px;
        background: var(--rv-board-scrim);
        text-align: center;
      }
      .message .what {
        font-family: var(--rv-font-cond);
        font-size: 17px;
        font-weight: 600;
      }
      .num {
        position: absolute;
        top: 8px;
        left: 8px;
        z-index: 2;
      }
      .state {
        position: absolute;
        top: 8px;
        right: 8px;
        z-index: 2;
        font-variant-numeric: tabular-nums;
      }
      .state.none {
        display: none;
      }
      .label {
        position: absolute;
        left: 0;
        right: 0;
        bottom: 0;
        z-index: 1;
        padding-right: 10px;
      }
      .label .what {
        font-family: var(--rv-font-cond);
        font-size: 17px;
        font-weight: 600;
        font-variant-numeric: tabular-nums;
      }
      .dayline {
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: 8px 14px;
      }
      .clock {
        margin-left: auto;
        font-family: var(--rv-font-cond);
        font-size: 30px;
        font-weight: 600;
        line-height: 1;
        font-variant-numeric: tabular-nums;
      }
      .toolbar {
        display: flex;
        align-items: center;
        gap: 8px;
        height: 40px;
      }
      .toolbar button {
        height: 40px;
        min-height: 0;
        padding: 0;
        display: grid;
        place-items: center;
        box-sizing: border-box;
      }
      .toolbar .square {
        width: 40px;
      }
      .toolbar .play {
        width: 56px;
      }
      .note {
        max-width: 64ch;
        padding-top: 8px;
      }
      .note h2 {
        margin: 0 0 4px;
        font-family: var(--rv-font-cond);
        font-size: 17px;
        font-weight: 600;
      }
      .note p {
        margin: 0;
      }
      @container (max-width: 600px) {
        .clock {
          font-size: 24px;
        }
        .problem button {
          min-height: 44px;
        }
        .toolbar {
          height: 44px;
        }
        .toolbar button {
          height: 44px;
        }
        .toolbar .square {
          width: 44px;
        }
      }
    `
	];
};
customElements.get("rv-event-pictures") || customElements.define("rv-event-pictures", A);
//#endregion
export { w as MAX_PICTURES, C as PICTURE_STEP_MS, E as PLAY_STEP_MS, A as RvEventPictures, k as eventAt, O as pictureTimes };
