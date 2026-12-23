import { i as e, n as t, o as n, r } from "./lit-xoJTt6H1.js";
import { A as i, At as a, F as o, Lt as s, M as c, N as l, P as u, at as d, gt as f } from "./live-DCNJaEAH.js";
import { C as p, R as m, X as h, _ as g, dt as _, g as v, it as y, m as b, rt as x, u as S } from "./home-KRSJuPr6.js";
import { n as C, r as w } from "./day-control-DAj6NHv4.js";
//#region src/components/day-chart.ts
var T = "rv-chart-camera", E = "rv-chart-open", D = "rv-chart-find", O = 640, k = 14, A = 120, j = 10, M = 224, N = class extends t {
	static properties = {
		hass: { attribute: !1 },
		cameras: { attribute: !1 },
		events: { attribute: !1 },
		from: { attribute: !1 },
		to: { attribute: !1 },
		now: { attribute: !1 },
		chosen: { attribute: !1 },
		types: { attribute: !1 },
		only: { attribute: !1 },
		_width: { state: !0 },
		_at: { state: !0 },
		_pictures: { state: !0 }
	};
	_resize;
	_ask;
	constructor() {
		super(), this.cameras = [], this.events = [], this.from = 0, this.to = 1, this.chosen = /* @__PURE__ */ new Set(), this.types = /* @__PURE__ */ new Set(), this._width = 0, this._pictures = /* @__PURE__ */ new Map();
	}
	connectedCallback() {
		super.connectedCallback(), typeof ResizeObserver < "u" && (this._resize = new ResizeObserver((e) => {
			this._width = e.at(-1)?.contentRect.width ?? this._width;
		}), this._resize.observe(this));
	}
	disconnectedCallback() {
		super.disconnectedCallback(), this._resize?.disconnect(), clearTimeout(this._ask);
	}
	willUpdate(e) {
		e.has("from") && (this._at = void 0, this._pictures = /* @__PURE__ */ new Map());
	}
	get _narrow() {
		return this._width > 0 && this._width < O;
	}
	_share(e) {
		return Math.min(1, Math.max(0, (e - this.from) / (this.to - this.from)));
	}
	_listed(e) {
		return (!this.chosen.size || this.chosen.has(e.camera_id)) && (!this.types.size || x(e.types).some((e) => this.types.has(e))) && (!this.only || this.only(e));
	}
	_nearest(e, t, n) {
		let r = e.currentTarget.getBoundingClientRect();
		if (!r.width) return;
		let i = e.clientX - r.left, a, o = n;
		for (let e of t) {
			if (!this._listed(e)) continue;
			let t = this._share(e.start) * r.width, n = Math.max(t + 3, this._share(e.end) * r.width), s = i < t ? t - i : i > n ? i - n : 0;
			s <= o && (a = e, o = s);
		}
		return a;
	}
	_point(e) {
		e !== this._at && (this._at = e, clearTimeout(this._ask), e && !this._pictures.has(e) && (this._ask = setTimeout(() => void this._picture(e), A)));
	}
	async _picture(e) {
		if (this.hass) try {
			let { urls: t } = await a(this.hass, e.camera_id, [e.start], j), n = t[0]?.url;
			n && (this._pictures = new Map([...this._pictures, [e, n]]));
		} catch {}
	}
	_send(e, t) {
		this.dispatchEvent(new CustomEvent(e, {
			detail: t,
			bubbles: !0,
			composed: !0
		}));
	}
	render() {
		let t = this._narrow;
		return e`${t ? e`<div class="chips" role="group" aria-label="Cameras">${this.cameras.map((e) => this._renderName(e))}</div>` : r}
    <div class="chart ${t ? "narrow" : ""}" role=${t ? r : "group"} aria-label=${t ? r : "Cameras"}>
      ${this._renderHours(t ? 6 : 3)}
      ${t ? this._renderLine(this.events, (e) => {
			let t = this._nearest(e, this.events, Infinity);
			t && this._send(D, { event: t });
		}) : this.cameras.map((e) => this._renderCamera(e))}
      ${this._at && !t ? this._renderReadout(this._at) : r}
    </div>`;
	}
	_renderHours(t) {
		let n = this.hass?.config?.time_zone, i = [];
		for (let e = this.from; e < this.to; e += t * m) i.push(e);
		let a = this.now;
		return e`<div class="hours" aria-hidden="true">
      ${i.filter((e) => a === void 0 || Math.abs(e - a) > t * 36e5 * .45).map((t) => e`<span style=${`left: ${P(this._share(t))}`}>${o(t, n)}</span>`)}
      ${a === void 0 ? r : e`<b class=${this._share(a) > .9 ? "end" : ""} style=${`left: ${P(this._share(a))}`}>${o(a, n)}</b>`}
    </div>`;
	}
	_renderName(t) {
		return e`<button
      class="chip"
      aria-pressed=${this.chosen.has(t.id) ? "true" : "false"}
      @click=${() => {
			this._send(T, { cameraId: t.id });
		}}
    >
      <span class="plat" aria-hidden="true">${t.number}</span><span class="name">${t.name}</span>
    </button>`;
	}
	_renderCamera(t) {
		let n = this.events.filter((e) => e.camera_id === t.id);
		return e`${this._renderName(t)}
      ${this._renderLine(n, (e) => {
			let t = this._nearest(e, n, k);
			t && this._send(E, { event: t });
		})}`;
	}
	_renderLine(t, n) {
		let i = this.now;
		return e`<div
      class="line ${this._at && t.includes(this._at) ? "on" : ""}"
      aria-hidden="true"
      @click=${n}
      @mousemove=${(e) => {
			this._point(this._nearest(e, t, k));
		}}
      @mouseleave=${() => {
			this._point(void 0);
		}}
    >
      <span class="track" style=${`width: ${P(i === void 0 ? 1 : this._share(i))}`}></span>
      ${t.map((t) => {
			let n = this._share(t.start), r = [
				"mark",
				h(t) ? "low" : "",
				t.new ? "new" : "",
				this._listed(t) ? "" : "out",
				t === this._at ? "at" : ""
			];
			return e`<span
          class=${r.filter(Boolean).join(" ")}
          style=${`left: ${P(n)}; width: ${P(this._share(t.end) - n)}`}
        ></span>`;
		})}
      ${i === void 0 ? r : e`<span class="now" style=${`left: ${P(this._share(i))}`}></span>`}
    </div>`;
	}
	_renderReadout(t) {
		let n = this.cameras.findIndex((e) => e.id === t.camera_id), i = this._pictures.get(t);
		return e`<div
      class="readout"
      aria-hidden="true"
      style=${`--row: ${String(n + 1)}; --share: ${this._share(t.start).toFixed(4)}`}
    >
      <span class="picture">${i ? e`<img src=${i} alt="" />` : r}</span>
      <span class="what"><b>${o(t.start, this.hass?.config?.time_zone)}</b> ${S(t.types)}</span>
    </div>`;
	}
	static styles = [i, n`
      :host {
        display: block;
        --names: 184px;
        --line: 28px;
      }
      .chart {
        position: relative;
        display: grid;
        grid-template-columns: var(--names) minmax(0, 1fr);
        column-gap: 14px;
        border-bottom: 1px solid var(--rv-rule-strong);
      }
      .hours {
        grid-column: 2;
        position: relative;
        height: 22px;
        color: var(--rv-muted);
        font-family: var(--rv-font-cond);
        font-size: 13px;
        font-weight: 600;
      }
      .hours span,
      .hours b {
        position: absolute;
        top: 0;
        white-space: nowrap;
      }
      .hours b {
        color: var(--rv-red);
        font-weight: 600;
        transform: translateX(-50%);
      }
      .hours b.end {
        transform: translateX(-100%);
      }
      .chip {
        display: flex;
        align-items: center;
        gap: 8px;
        min-width: 0;
        min-height: 0;
        height: var(--line);
        padding: 0 8px 0 3px;
        border: 0;
        border-top: 1px solid var(--rv-rule);
        border-radius: 0;
        background: transparent;
        color: var(--rv-text);
        font-size: 15px;
        font-weight: 500;
        text-align: left;
      }
      .chip .name {
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .chip[aria-pressed="true"],
      .chip[aria-pressed="true"]:hover {
        background: var(--rv-text);
        color: var(--rv-ground);
      }
      .chip:focus-visible {
        outline-offset: -2px;
      }
      .plat {
        flex: none;
        min-width: 22px;
        height: 22px;
        padding: 0 3px;
        box-sizing: border-box;
        display: grid;
        place-items: center;
        background: var(--rv-platform);
        color: var(--rv-on-rail);
        font-family: var(--rv-font-cond);
        font-size: 13px;
        font-weight: 600;
        line-height: 1;
      }
      .line {
        position: relative;
        height: var(--line);
        border-top: 1px solid var(--rv-rule);
        box-sizing: border-box;
      }
      .line.on {
        cursor: var(--rv-pointer, pointer);
      }
      .track,
      .mark,
      .now {
        position: absolute;
        bottom: 0;
      }
      /* The day so far. */
      .track {
        left: 0;
        top: 0;
        background: var(--rv-ground-2);
      }
      .mark {
        min-width: 4px;
        height: 20px;
        background: var(--rv-text);
      }
      .mark.low {
        height: 8px;
        background: var(--rv-muted);
      }
      .mark.new {
        background: var(--rv-red);
      }
      .mark.out {
        opacity: 0.2;
      }
      .mark.at {
        outline: 2px solid var(--rv-action);
        outline-offset: 1px;
      }
      .now {
        top: 0;
        width: 2px;
        margin-left: -1px;
        background: var(--rv-red);
      }
      .readout {
        position: absolute;
        z-index: 2;
        top: calc(22px + var(--row) * var(--line) + 6px);
        left: clamp(
          0px,
          calc(var(--names) + 14px + (100% - var(--names) - 14px) * var(--share) - ${M / 2}px),
          calc(100% - ${M}px)
        );
        width: ${M}px;
        background: var(--rv-board);
        box-shadow: var(--rv-elevation);
        color: var(--rv-on-board);
        pointer-events: none;
      }
      .picture {
        display: block;
        aspect-ratio: 16 / 9;
      }
      .picture img {
        display: block;
        width: 100%;
        height: 100%;
        object-fit: cover;
      }
      .what {
        display: block;
        padding: 5px 8px 6px;
        overflow: hidden;
        font-size: 13px;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .what b {
        font-family: var(--rv-font-cond);
        font-size: 15px;
        font-weight: 600;
      }
      .chips {
        display: flex;
        gap: 6px;
        margin-bottom: 10px;
        overflow-x: auto;
        scrollbar-width: none;
      }
      .chips .chip {
        flex: none;
        height: 34px;
        padding: 0 12px 0 5px;
        border: 1px solid var(--rv-rule);
      }
      .chips .chip[aria-pressed="true"] {
        border-color: var(--rv-text);
      }
      /* A phone: every camera on one line, as tall as a finger. */
      .narrow {
        --line: 44px;
        display: block;
      }
      .narrow .mark {
        height: 30px;
      }
      .narrow .mark.low {
        height: 12px;
      }
    `];
}, P = (e) => `${(e * 100).toFixed(3)}%`;
customElements.get("rv-day-chart") || customElements.define("rv-day-chart", N);
//#endregion
//#region src/components/events-view.ts
var F = 40, I = class extends t {
	static properties = {
		hass: { attribute: !1 },
		cameras: { attribute: !1 },
		date: { attribute: !1 },
		_feed: { state: !0 },
		_calendar: { state: !0 },
		_month: { state: !0 },
		_days: { state: !0 },
		_daysLoading: { state: !0 },
		_cameraFilter: { state: !0 },
		_typeFilter: { state: !0 },
		_unusualOnly: { state: !0 },
		_marks: { state: !0 }
	};
	_joined;
	_monthSeq = 0;
	constructor() {
		super(), this.cameras = [], this._calendar = !1, this._days = /* @__PURE__ */ new Set(), this._daysLoading = !1, this._cameraFilter = /* @__PURE__ */ new Set(), this._typeFilter = /* @__PURE__ */ new Set(), this._unusualOnly = !1;
	}
	get _zone() {
		return this.hass?.config?.time_zone;
	}
	get _today() {
		return c(Date.now(), this._zone);
	}
	get _day() {
		return this.date ?? this._today;
	}
	willUpdate(e) {
		if (e.has("date") && (this._feed = void 0, this._marks = void 0), (e.has("date") || e.has("hass")) && this.hass) {
			let [e, t] = this._day.split("-").map(Number);
			e && t && (this._month?.year !== e || this._month.month !== t) && this._loadMonth(e, t);
		}
	}
	async _loadMonth(e, t) {
		let n = this.hass;
		if (!n) return;
		let r = ++this._monthSeq;
		this._month = {
			year: e,
			month: t
		}, this._daysLoading = !0;
		try {
			let { days: i } = await f(n, e, t);
			r === this._monthSeq && (this._days = new Set(i));
		} catch {
			r === this._monthSeq && (this._days = /* @__PURE__ */ new Set());
		} finally {
			r === this._monthSeq && (this._daysLoading = !1);
		}
	}
	_go(e) {
		this._calendar = !1, p(this, e >= this._today ? { view: "events" } : {
			view: "events",
			date: e
		});
	}
	_toggle(e, t) {
		let n = new Set(e);
		return n.delete(t) || n.add(t), n;
	}
	render() {
		let t = this._day, n = t === this._today;
		return e`<div class="head">
        <h1>Events</h1>
        ${C({
			date: t,
			today: this._today,
			open: this._calendar,
			go: (e) => {
				this._go(e);
			},
			toggle: () => {
				this._calendar = !this._calendar;
			}
		})}
      </div>
      ${this._calendar && this._month ? this._renderCalendar(t) : r}
      ${this._renderChart(n)} ${this._renderFilters()}
      <rv-timetable
        .hass=${this.hass}
        .cameras=${this.cameras}
        .date=${this.date}
        .heading=${""}
        .limit=${40}
        .cameraFilter=${this._cameraFilter}
        .typeFilter=${this._typeFilter}
        .unusualOnly=${this._unusualOnly}
        @rv-timetable-feed=${(e) => {
			this._feed = e.detail.feed;
		}}
        @rv-timetable-marks=${(e) => {
			this._marks = e.detail.marks;
		}}
      ></rv-timetable>`;
	}
	_renderCalendar(t) {
		let n = this._month ?? {
			year: 0,
			month: 0
		};
		return e`<div class="calendar">
      <rv-calendar
        .year=${n.year}
        .month=${n.month}
        .days=${this._days}
        .selected=${t}
        .today=${this._today}
        .firstDay=${u(this.hass?.locale?.language)}
        ?loading=${this._daysLoading}
        @rv-month=${(e) => void this._loadMonth(e.detail.year, e.detail.month)}
        @rv-day=${(e) => {
			this._go(e.detail.date);
		}}
      ></rv-calendar>
    </div>`;
	}
	get _window() {
		return l(this._day, this._zone);
	}
	_marked() {
		let e = this._feed, t = this._marks;
		if (e && t?.enabled) return (this._joined?.feed !== e || this._joined.marks !== t) && (this._joined = {
			feed: e,
			marks: t,
			rows: v(e.events, t.marks, ...this._window)
		}), this._joined.rows;
	}
	_renderChart(t) {
		let n = this._marked(), i = [...this._feed?.events ?? [], ...n?.journal ?? []];
		if (!i.length) return r;
		let a = new Set(i.map((e) => e.camera_id)), [o, s] = this._window;
		return e`<rv-day-chart
      .hass=${this.hass}
      .cameras=${this.cameras.filter((e) => a.has(e.id) || this._cameraFilter.has(e.id))}
      .events=${i}
      .from=${o}
      .to=${s}
      .now=${t ? Date.now() : void 0}
      .chosen=${this._cameraFilter}
      .types=${this._typeFilter}
      .only=${this._unusualOnly ? (e) => n?.marks.has(g(e)) === !0 : void 0}
      @rv-chart-camera=${(e) => {
			this._cameraFilter = this._toggle(this._cameraFilter, e.detail.cameraId);
		}}
      @rv-chart-open=${(e) => {
			this._open(e.detail.event);
		}}
      @rv-chart-find=${(e) => {
			this.renderRoot.querySelector("rv-timetable")?.find(e.detail.event).catch(() => void 0);
		}}
    ></rv-day-chart>`;
	}
	_open(e) {
		this.hass && e.new && s(this.hass, e.camera_id, e.start).catch(() => void 0), p(this, {
			view: "playback",
			id: e.camera_id,
			at: e.start
		});
	}
	_renderFilters() {
		let t = this._feed?.events ?? [], n = [.../* @__PURE__ */ new Set([...t.flatMap((e) => x(e.types)), ...this._typeFilter])], i = this._marks?.enabled ? this._marks : void 0;
		if (!n.length && !i) return r;
		let a = t.filter((e) => !this._cameraFilter.size || this._cameraFilter.has(e.camera_id)), o = this._cameraFilter.size > 0 || this._typeFilter.size > 0 || this._unusualOnly;
		return e`<div class="filters">
      ${n.length ? e`<div class="group" role="group" aria-label="What was detected">
            ${y(n).map((t) => e`<button
                  class="chip"
                  aria-pressed=${this._typeFilter.has(t) ? "true" : "false"}
                  @click=${() => {
			this._typeFilter = this._toggle(this._typeFilter, t);
		}}
                >
                  ${d(b([t]))}${_(t)}
                  <span class="n">${a.filter((e) => x(e.types).includes(t)).length}</span>
                </button>`)}
          </div>` : r}
      ${i ? this._renderUnusual(i) : r}
      ${o ? e`<button
            class="text clear"
            @click=${() => {
			this._cameraFilter = /* @__PURE__ */ new Set(), this._typeFilter = /* @__PURE__ */ new Set(), this._unusualOnly = !1;
		}}
          >
            Show every event
          </button>` : r}
    </div>`;
	}
	_renderUnusual(t) {
		let n = t.built !== !1 && Object.values(t.cameras).some((e) => e.marking);
		return e`<div class="group" role="group" aria-label="Unusual events">
      ${n ? e`<button
            class="chip plain"
            aria-pressed=${this._unusualOnly ? "true" : "false"}
            @click=${() => {
			this._unusualOnly = !this._unusualOnly;
		}}
          >
            Unusual
          </button>` : e`<button class="chip plain" disabled>Learning…</button>`}
    </div>`;
	}
	static styles = [
		i,
		w,
		n`
      :host {
        display: block;
        container-type: inline-size;
      }
      .head {
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: 12px 24px;
        padding: 20px 24px 14px;
      }
      h1 {
        margin: 0;
        font-family: var(--rv-font-cond);
        font-size: 28px;
        font-weight: 600;
        line-height: 1.1;
      }
      .calendar {
        padding: 0 24px 14px;
      }
      rv-calendar {
        display: block;
        max-width: 340px;
      }
      @container (max-width: 600px) {
        rv-calendar {
          --rv-calendar-target: 44px;
        }
      }
      rv-day-chart {
        padding: 0 24px 16px;
      }
      /* One row: what was seen, then a rule, then what is unusual. */
      .filters {
        display: flex;
        align-items: center;
        gap: 6px 12px;
        flex-wrap: wrap;
        padding: 0 24px 2px;
      }
      .group {
        display: flex;
        align-items: center;
        gap: 6px;
        max-width: 100%;
      }
      .group + .group {
        padding-left: 12px;
        border-left: 1px solid var(--rv-rule);
      }
      .chip {
        flex: none;
        display: inline-flex;
        align-items: center;
        gap: 7px;
        min-height: 34px;
        padding: 0 12px 0 5px;
        border: 1px solid var(--rv-rule);
        font-size: 15px;
        font-weight: 500;
        white-space: nowrap;
      }
      .chip svg {
        width: 18px;
        height: 18px;
        margin-left: 4px;
      }
      .chip.plain {
        padding: 0 12px;
      }
      .chip .n {
        color: var(--rv-muted);
        font-family: var(--rv-font-cond);
        font-weight: 600;
      }
      .chip[aria-pressed="true"] .n {
        color: inherit;
      }
      .chip[aria-pressed="true"] {
        background: var(--rv-text);
        border-color: var(--rv-text);
        color: var(--rv-ground);
      }
      .chip[aria-pressed="true"]:hover {
        background: var(--rv-text);
      }
      @media (max-width: 600px) {
        .head {
          padding: 14px 12px 10px;
        }
        .calendar,
        rv-day-chart,
        .filters {
          padding-left: 12px;
          padding-right: 12px;
        }
        /* One row that scrolls, whatever the day saw. */
        .filters {
          flex-wrap: nowrap;
          overflow-x: auto;
          scrollbar-width: none;
        }
        .group,
        .clear {
          flex: none;
          max-width: none;
        }
      }
    `
	];
};
customElements.get("rv-events") || customElements.define("rv-events", I);
//#endregion
export { F as DAY_ROWS, I as RvEvents };
