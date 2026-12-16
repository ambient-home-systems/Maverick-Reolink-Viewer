import { i as e, n as t, o as n, r } from "./lit-xoJTt6H1.js";
import { A as i, At as a, D as o, E as s, F as c, Gt as l, Lt as u, M as d, Mt as f, P as p, at as m, jt as h } from "./live-BrpDV0X_.js";
import { a as g, d as _, u as v } from "./home-nflbsay8.js";
import { i as y, n as b, r as x, t as S } from "./day-control-DJG3Chpu.js";
import { t as C } from "./explain-mB_rOTPd.js";
import { c as w, i as T, n as E, r as D, s as O } from "./playback-view-CZ_fSnA0.js";
//#region src/components/event-pictures.ts
var k = 5e3, A = 15, j = 5, M = 1e3, N = 10;
function P(e) {
	let t = Math.floor(Math.max(0, e.end - e.start) / k) + 1;
	return Array.from({ length: Math.min(15, t) }, (t, n) => e.start + n * k);
}
function F(e, t) {
	if (!e.length) return;
	if (t === void 0) return e.reduce((e, t) => t.start > e.start ? t : e);
	let n = e.find((e) => e.start <= t && t <= e.end);
	if (n) return n;
	let r = e.filter((e) => e.start <= t);
	return r.length ? r.reduce((e, t) => t.start > e.start ? t : e) : e[0];
}
var I = class extends t {
	static properties = {
		hass: { attribute: !1 },
		deviceId: { attribute: !1 },
		cameraName: { attribute: !1 },
		number: { attribute: !1 },
		ratio: { attribute: !1 },
		at: { attribute: !1 },
		_natural: { state: !0 },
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
	_unfollow;
	_panel = new S();
	constructor() {
		super(), this.deviceId = "", this.cameraName = "", this._urls = [], this._index = 0, this._picture = "loading", this._playing = !1, this._thumbs = /* @__PURE__ */ new Map(), this._calendarOpen = !1, this._monthDays = /* @__PURE__ */ new Set(), this._monthLoading = !1;
	}
	connectedCallback() {
		super.connectedCallback(), this._unfollow = E(this);
	}
	disconnectedCallback() {
		super.disconnectedCallback(), this._unfollow?.(), this._unfollow = void 0, this._panel.stop(), this._stop();
	}
	updated(e) {
		e.has("_calendarOpen") && this._panel.follow(this.renderRoot.querySelector(".day-nav"), this._calendarOpen, () => {
			this._calendarOpen = !1;
		});
	}
	get _zone() {
		return this.hass?.config?.time_zone;
	}
	get _today() {
		return d(Date.now(), this._zone);
	}
	willUpdate(e) {
		if (this.hass && this.deviceId && (e.has("at") || e.has("deviceId") || this._date === void 0)) {
			let e = d(this.at ?? Date.now(), this._zone);
			this._date = e, this._load(e, this.at);
		}
	}
	async _load(e, t) {
		let n = this.hass;
		if (!n) return;
		let r = ++this._loadSeq;
		this._stop(), this._day = void 0, this._error = void 0, this._selected = void 0, this._urls = [], this._thumbs = /* @__PURE__ */ new Map(), this._thumbsAsked = /* @__PURE__ */ new Set();
		try {
			let i = await h(n, this.deviceId, e);
			if (r !== this._loadSeq) return;
			this._day = i;
			let a = F(i.events, t);
			a && this._open(a);
		} catch (e) {
			r === this._loadSeq && (this._error = l(e).message);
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
			let i = await f(n, this.deviceId, e, t);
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
			let { urls: e } = await a(t, this.deviceId, n, N);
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
			let { urls: r } = await a(t, this.deviceId, P(e), j);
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
		}, u(this.hass, this.deviceId, e.start).catch(() => void 0)), this._open(e);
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
		}, M));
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
      <div class="side">
      <div class="deck">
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
			},
			panel: this._month ? e`<rv-calendar
                  .year=${this._month.year}
                  .month=${this._month.month}
                  .days=${this._monthDays}
                  .selected=${t}
                  .today=${this._today}
                  .firstDay=${p(this.hass?.locale?.language)}
                  ?loading=${this._monthLoading}
                  @rv-month=${(e) => void this._loadMonth(e.detail.year, e.detail.month)}
                  @rv-day=${(e) => {
				this._panel.focusDay = !0, this._goDay(e.detail.date);
			}}
                ></rv-calendar>` : void 0
		})}
          <span class="clock ${a ? "" : "blank"}"
            >${a ? c(a.start + this._index * k, this._zone, !0) : "--:--:--"}</span
          >
        </div>
        ${this._renderSteps(a)}
        <div class="note">
          <h2>Pictures of its events</h2>
          <p class="small">
            ${this.cameraName || "This camera"} keeps its recordings where Reolink Viewer cannot play them yet. Here
            are its events, with pictures from each; play the recordings in the Reolink app.
          </p>
        </div>
      </div>
      <div class="column">
      <div class="notices">${this._error ? e`<div class="banner error problem" role="alert">
            Could not load this day's events: ${this._error}.
            <button class="text retry" @click=${() => {
			this._date && this._load(this._date, this.at);
		}}>Try again</button>
          </div>` : r}</div>
      <section class="events" aria-labelledby="events-day">
        <div class="events-head">
          <h2 id="events-day">${y(t, this._today)}</h2>
          ${n ? e`<span class="muted">${n.events.length} ${n.events.length === 1 ? "event" : "events"}</span>` : r}
        </div>
        <div class="list" @scroll=${O}>
          ${n ? e`<rv-event-list
                .events=${n.events}
                .thumbs=${this._thumbs}
                .current=${this._selected}
                .timeZone=${this._zone}
                .now=${t === this._today ? n.now : void 0}
                @rv-pick=${(e) => {
			this._picked(e.detail.event), w(this.renderRoot);
		}}
                @rv-thumbs-needed=${(e) => void this._loadThumbs(e.detail.times)}
              ></rv-event-list>` : i ? D() : r}
        </div>
      </section>
      </div>
      </div>
    </div>`;
	}
	_boardMessage(e, t) {
		if (t) return { text: "Looking for events…" };
		if (!this._day) return C();
		if (!this._day.events.length) return { text: "No events on this day." };
		if (e) {
			if (this._picture === "loading") return { text: "Asking the camera for the picture…" };
			if (this._picture === "missing") return { text: "No picture of this moment." };
		}
	}
	_renderBoard(t, n) {
		let i = t ? this._urls[this._index] : void 0, a = t ? this._urls.length : 0, o = t ? v(t.types) : "", s = t ? t.start + this._index * k : 0, l = this._boardMessage(t, n), u = !i || this._picture !== "shown", d = this.ratio ?? this._natural ?? 16 / 9;
		return e`<figure
      class="frame ${u ? "bare" : ""}"
      style=${`--ratio: ${String(d)}`}
      aria-label=${`${this.cameraName || "Camera"}: pictures of its events`}
    >
      ${i ? e`<img
            src=${i}
            alt=${`${o} at ${c(s, this._zone, !0)}`}
            class=${this._picture === "shown" ? "" : "hidden"}
            @load=${(e) => {
			this._picture = "shown";
			let t = e.target;
			this._natural === void 0 && t.naturalWidth > 0 && t.naturalHeight > 0 && (this._natural = t.naturalWidth / t.naturalHeight);
		}}
            @error=${() => {
			this._picture = "missing";
		}}
          />` : r}
      <div class="message ${l ? "on" : ""}" role="status">${l ? e`<span class="what">${l.text}</span>` : r}</div>
      ${this.number === void 0 ? r : e`<span class="num board-num" aria-hidden="true">${this.number}</span>`}
      <span class="state ${a ? "" : "none"}" aria-live="polite">${a ? `Picture ${String(this._index + 1)} of ${String(a)}` : ""}</span>
      <figcaption class="label">
        ${t ? e`<span class="what">${c(t.start, this._zone)} ${o} · ${_(t.end - t.start)}</span>` : r}
      </figcaption>
    </figure>`;
	}
	_renderSteps(t) {
		let n = t ? this._urls.length : 0;
		return e`<div class="toolbar" role="group" aria-label="Pictures" ?inert=${!t}>
      <button class="square bare" aria-label="The picture before" title="The picture before" ?disabled=${this._index <= 0} @click=${() => {
			this._stop(), this._show(this._index - 1);
		}}>${m("previous")}</button>
      <button class="primary play" aria-label=${this._playing ? "Pause" : "Play the pictures"} title=${this._playing ? "Pause" : "Play the pictures"} ?disabled=${n < 2} @click=${() => {
			this._togglePlay();
		}}>${m(this._playing ? "pause" : "play")}</button>
      <button class="square bare" aria-label="The picture after" title="The picture after" ?disabled=${this._index >= n - 1} @click=${() => {
			this._stop(), this._show(this._index + 1);
		}}>${m("next")}</button>
    </div>`;
	}
	static styles = [
		i,
		x,
		s,
		o,
		T(),
		n`
      /* The board: as the player's, a picture in place of the video, in the camera's shape. */
      .frame {
        position: relative;
        width: 100%;
        aspect-ratio: var(--ratio, 16 / 9);
        margin: 0 auto;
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
      /* As the player's: centred by its margins, on whole pixels. */
      .message.on {
        position: absolute;
        inset: 0;
        margin: auto;
        z-index: 2;
        display: flex;
        flex-direction: column;
        gap: 4px;
        width: max-content;
        height: max-content;
        max-width: calc(100% - 40px);
        padding: 8px 14px;
        background: var(--rv-board);
        text-align: center;
        pointer-events: none;
      }
      .message .what {
        font-family: var(--rv-font-cond);
        font-size: 17px;
        font-weight: 600;
      }
      /* A short message centred on the board: lines of even length. */
      .message {
        text-wrap: balance;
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
        /* "Picture 2 of 5": a count, set as the clock is. */
        font-family: var(--rv-font-cond);
        font-weight: 600;
        font-variant-numeric: tabular-nums;
      }
      .state.none {
        display: none;
      }
      /* Inside the ink, however narrow the picture. */
      .state {
        max-width: calc(100% - 60px);
        overflow: hidden;
        text-overflow: ellipsis;
        box-sizing: border-box;
      }
      .label {
        position: absolute;
        left: 0;
        right: 0;
        bottom: 0;
        z-index: 1;
        padding-right: 10px;
      }
      .bare .label {
        display: none;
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
        gap: 14px;
        height: 40px;
      }
      .clock.blank {
        color: var(--rv-muted);
      }
      .clock {
        margin-left: auto;
        font-family: var(--rv-font-cond);
        font-size: 28px;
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
      /* The picture before and after: bare icons, a fill when pointed at or pressed. */
      .toolbar .bare {
        border-color: transparent;
        background: transparent;
      }
      .toolbar .bare:active:not(:disabled) {
        background: var(--rv-ground-2);
      }
      .toolbar .play {
        width: 56px;
      }
      .note {
        max-width: 64ch;
      }
      /* No picture: the frame's edge, a hairline on the ink (its number is not adrift). */
      .frame.bare {
        box-shadow: inset 0 0 0 1px var(--rv-board-rule);
      }
      /* Two columns: the deck as tall as the recordings' (layout.ts), so the page is the same. */
      @container ${g} {
        .deck {
          box-sizing: border-box;
          min-height: var(--deck);
        }
      }
      /* A short window, two columns: the day, the steps and the clock one row (layout.ts). */
      @media (max-height: 760px) {
        @container ${g} {
          .deck {
            display: grid;
            grid-template-columns: auto minmax(0, 1fr) auto;
            gap: 8px 14px;
            padding: 8px 24px 14px;
          }
          .deck > * {
            grid-column: 1 / -1;
          }
          .dayline {
            display: contents;
          }
          .day-nav {
            grid-column: 1;
            order: 1;
          }
          .deck > .toolbar {
            grid-column: 2;
            order: 1;
          }
          .dayline .clock {
            grid-column: 3;
            order: 2;
            align-self: center;
          }
          .note {
            order: 3;
          }
        }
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
        .dayline {
          height: 44px;
          gap: 8px;
        }
        .clock {
          font-size: 22px;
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
customElements.get("rv-event-pictures") || customElements.define("rv-event-pictures", I);
//#endregion
export { A as MAX_PICTURES, k as PICTURE_STEP_MS, M as PLAY_STEP_MS, I as RvEventPictures, F as eventAt, P as pictureTimes };
