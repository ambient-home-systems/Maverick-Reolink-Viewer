import { i as e, n as t, o as n, r } from "./lit-Bq4i85ev.js";
import { N as i, X as a, d as o, p as s, rt as c } from "./live-YEN98qPF.js";
import { A as l, I as u, J as d, b as f, h as p, k as m, o as h, x as g } from "./home-B8wwKOdy.js";
//#region src/playback/calendar.ts
var _ = [
	0,
	1,
	2,
	3,
	4,
	5,
	6
], v = {
	ArrowLeft: -1,
	ArrowRight: 1,
	ArrowUp: -7,
	ArrowDown: 7
}, y = class extends t {
	static properties = {
		year: { type: Number },
		month: { type: Number },
		days: { attribute: !1 },
		selected: { attribute: !1 },
		today: { attribute: !1 },
		firstDay: { type: Number },
		loading: { type: Boolean },
		_focus: { state: !0 }
	};
	_focusAfter;
	constructor() {
		super();
		let e = /* @__PURE__ */ new Date();
		this.year = e.getFullYear(), this.month = e.getMonth() + 1, this.days = /* @__PURE__ */ new Set(), this.firstDay = 1, this.loading = !1;
	}
	_emit(e, t) {
		this.dispatchEvent(new CustomEvent(e, {
			detail: t,
			bubbles: !0,
			composed: !0
		}));
	}
	_move(e) {
		let [t, n] = p(this.year, this.month, e);
		this._emit("rv-month", {
			year: t,
			month: n
		});
	}
	_stop(e) {
		let t = (e) => e?.startsWith(`${this._shown}-`) ? Number(e.slice(8)) : void 0, n = this._focus ?? t(this.selected) ?? t(this.today) ?? 1;
		return Math.min(Math.max(n, 1), e);
	}
	_onKey(e, t) {
		let n = new Date(Date.UTC(this.year, this.month - 1, t)), r = (n.getUTCDay() - this.firstDay % 7 + 7) % 7, i = new Date(Date.UTC(this.year, this.month, 0)).getUTCDate(), a;
		if (v[e.key] !== void 0) a = new Date(n.getTime() + (v[e.key] ?? 0) * 864e5);
		else if (e.key === "Home") a = /* @__PURE__ */ new Date(n.getTime() - r * 864e5);
		else if (e.key === "End") a = new Date(n.getTime() + (6 - r) * 864e5);
		else if (e.key === "PageUp" || e.key === "PageDown") {
			let [n, r] = p(this.year, this.month, e.key === "PageUp" ? -1 : 1), i = new Date(Date.UTC(n, r, 0)).getUTCDate();
			a = new Date(Date.UTC(n, r - 1, Math.min(t, i)));
		} else return;
		e.preventDefault();
		let o = a.toISOString().slice(0, 10);
		if (this.today !== void 0 && o > this.today) return;
		let s = (a.getUTCFullYear() - this.year) * 12 + a.getUTCMonth() + 1 - this.month;
		this._focusAfter = {
			month: o.slice(0, 7),
			day: a.getUTCDate()
		}, s ? this._move(s) : this._focus = Math.min(a.getUTCDate(), i);
	}
	get _shown() {
		return f(this.year, this.month, 1).slice(0, 7);
	}
	willUpdate(e) {
		(e.has("month") || e.has("year")) && (this._focus = this._focusAfter?.month === this._shown ? this._focusAfter.day : void 0);
	}
	updated() {
		let e = this._focusAfter;
		e?.month === this._shown && (this._focusAfter = void 0, this.renderRoot.querySelector(`button[data-day="${String(e.day)}"]`)?.focus());
	}
	render() {
		let t = new Date(Date.UTC(this.year, this.month - 1, 15)).toLocaleDateString(void 0, {
			month: "long",
			year: "numeric",
			timeZone: "UTC"
		}), n = _.map((e) => (e + this.firstDay) % 7).map((e) => new Date(Date.UTC(2023, 0, 1 + e)).toLocaleDateString(void 0, {
			weekday: "narrow",
			timeZone: "UTC"
		})), i = _.map((e) => (e + this.firstDay) % 7).map((e) => new Date(Date.UTC(2023, 0, 1 + e)).toLocaleDateString(void 0, {
			weekday: "long",
			timeZone: "UTC"
		})), o = this._stop(new Date(Date.UTC(this.year, this.month, 0)).getUTCDate()), [s, c] = p(this.year, this.month, 1), l = this.today !== void 0 && f(s, c, 1) > this.today;
		return e`<div class="head">
        <button class="text" aria-label="Previous month" @click=${() => {
			this._move(-1);
		}}>${a("chevronBack")}</button>
        <span class="title">${t}${this.loading ? e` <span class="muted small">…</span>` : r}</span>
        <button class="text" aria-label="Next month" ?disabled=${l} @click=${() => {
			this._move(1);
		}}>${a("chevron")}</button>
      </div>
      <div class="grid" role="grid" aria-label=${t}>
        <div class="week" role="row">
          ${n.map((t, n) => e`<span class="dow" role="columnheader" aria-label=${i[n] ?? t}>${t}</span>`)}
        </div>
        ${g(this.year, this.month, this.firstDay).map((t) => e`<div class="week" role="row">
            ${t.map((t) => {
			if (t === null) return e`<span role="gridcell"></span>`;
			let n = f(this.year, this.month, t), i = this.today !== void 0 && n > this.today, a = this.days.has(t), s = new Date(Date.UTC(this.year, this.month - 1, t)).toLocaleDateString(void 0, {
				weekday: "long",
				month: "long",
				day: "numeric",
				timeZone: "UTC"
			});
			return e`<button
                role="gridcell"
                data-day=${t}
                class="day ${n === this.selected ? "selected" : ""} ${n === this.today ? "today" : ""}"
                tabindex=${t === o ? "0" : "-1"}
                ?disabled=${i}
                aria-selected=${n === this.selected ? "true" : "false"}
                aria-current=${n === this.today ? "date" : r}
                aria-label="${s}${a ? ", has recordings" : ""}"
                @click=${() => {
				this._focus = t, this._emit("rv-day", { date: n });
			}}
                @keydown=${(e) => {
				this._onKey(e, t);
			}}
              >
                ${t}${a ? e`<span class="dot"></span>` : r}
              </button>`;
		})}
          </div>`)}
      </div>`;
	}
	static styles = [i, n`
      :host {
        display: block;
        min-width: 240px;
      }
      .head {
        display: flex;
        align-items: center;
        justify-content: space-between;
      }
      .title {
        font-weight: 500;
      }
      .grid {
        display: flex;
        flex-direction: column;
        gap: 2px;
        text-align: center;
      }
      .week {
        display: grid;
        grid-template-columns: repeat(7, 1fr);
        gap: 2px;
      }
      .dow {
        font-size: 12px;
        color: var(--secondary-text-color);
        padding: 4px 0;
      }
      .day {
        position: relative;
        padding: 6px 0 10px;
        border: none;
        border-radius: 0;
        background: transparent;
      }
      .day.today {
        font-weight: 700;
      }
      /* The chosen day in ink, as a pressed chip; a day with recordings marked in their rail blue. */
      .day.selected {
        background: var(--rv-text);
        color: var(--rv-ground);
      }
      .dot {
        position: absolute;
        left: 50%;
        bottom: 3px;
        width: 5px;
        height: 5px;
        margin-left: -2.5px;
        background: var(--rv-recording);
      }
      .day.selected .dot {
        background: var(--rv-ground);
      }
    `];
};
customElements.get("rv-calendar") || customElements.define("rv-calendar", y);
//#endregion
//#region src/components/events-view.ts
var b = class extends t {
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
	_monthSeq = 0;
	constructor() {
		super(), this.cameras = [], this._calendar = !1, this._days = /* @__PURE__ */ new Set(), this._daysLoading = !1, this._cameraFilter = /* @__PURE__ */ new Set(), this._typeFilter = /* @__PURE__ */ new Set(), this._unusualOnly = !1;
	}
	get _zone() {
		return this.hass?.config?.time_zone;
	}
	get _today() {
		return o(Date.now(), this._zone);
	}
	get _day() {
		return this.date ?? this._today;
	}
	willUpdate(e) {
		if (e.has("date") && (this._feed = void 0), (e.has("date") || e.has("hass")) && this.hass) {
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
			let { days: i } = await c(n, e, t);
			r === this._monthSeq && (this._days = new Set(i));
		} catch {
			r === this._monthSeq && (this._days = /* @__PURE__ */ new Set());
		} finally {
			r === this._monthSeq && (this._daysLoading = !1);
		}
	}
	_go(e) {
		this._calendar = !1, d(this, e >= this._today ? { view: "events" } : {
			view: "events",
			date: e
		});
	}
	_shift(e) {
		let [t, n, r] = this._day.split("-").map(Number);
		t && n && r && this._go(new Date(Date.UTC(t, n - 1, r + e)).toISOString().slice(0, 10));
	}
	_toggle(e, t) {
		let n = new Set(e);
		return n.delete(t) || n.add(t), n;
	}
	render() {
		let t = this._day, n = t === this._today, i = C(t);
		return e`<div class="head">
        <h1>Events</h1>
        <div class="day-nav" role="group" aria-label="Day">
          <button
            class="step"
            aria-label="The day before"
            @click=${() => {
			this._shift(-1);
		}}
          >
            ${a("chevronBack")}
          </button>
          <button
            class="pick"
            aria-expanded=${this._calendar ? "true" : "false"}
            aria-label="${n ? "Today, " : ""}${i}: pick a day"
            @click=${() => {
			this._calendar = !this._calendar;
		}}
          >
            ${n ? "Today" : w(t)}${a("chevronDown")}
          </button>
          <button
            class="step"
            aria-label="The day after"
            ?disabled=${n}
            @click=${() => {
			this._shift(1);
		}}
          >
            ${a("chevron")}
          </button>
          ${n ? r : e`<button
                class="text"
                @click=${() => {
			this._go(this._today);
		}}
              >
                Today
              </button>`}
        </div>
      </div>
      ${this._calendar && this._month ? this._renderCalendar(t) : r}
      ${this._renderFilters()}
      <rv-timetable
        .hass=${this.hass}
        .cameras=${this.cameras}
        .date=${this.date}
        .heading=${n ? "Today" : i}
        .limit=${Infinity}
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
        .firstDay=${s(this.hass?.locale?.language)}
        ?loading=${this._daysLoading}
        @rv-month=${(e) => void this._loadMonth(e.detail.year, e.detail.month)}
        @rv-day=${(e) => {
			this._go(e.detail.date);
		}}
      ></rv-calendar>
    </div>`;
	}
	_renderFilters() {
		let t = this._feed?.events ?? [], n = new Set(t.map((e) => e.camera_id)), i = this.cameras.filter((e) => n.has(e.id) || this._cameraFilter.has(e.id)), o = [.../* @__PURE__ */ new Set([...t.flatMap((e) => m(e.types)), ...this._typeFilter])], s = this._marks?.enabled ? this._marks : void 0;
		if (!i.length && !o.length && !s) return r;
		let c = this._cameraFilter.size > 0 || this._typeFilter.size > 0 || this._unusualOnly;
		return e`<div class="filters">
      ${i.length ? e`<div class="group" role="group" aria-label="Cameras">
            <span class="label">Cameras</span>
            ${i.map((t) => e`<button
                  class="chip"
                  aria-pressed=${this._cameraFilter.has(t.id) ? "true" : "false"}
                  @click=${() => {
			this._cameraFilter = this._toggle(this._cameraFilter, t.id);
		}}
                >
                  <span class="plat" aria-hidden="true">${t.number}</span
                  >${t.name}
                </button>`)}
          </div>` : r}
      ${o.length ? e`<div class="group" role="group" aria-label="What was detected">
            <span class="label">Detected</span>
            ${l(o).map((t) => e`<button
                  class="chip"
                  aria-pressed=${this._typeFilter.has(t) ? "true" : "false"}
                  @click=${() => {
			this._typeFilter = this._toggle(this._typeFilter, t);
		}}
                >
                  ${a(h([t]))}${u(t)}
                </button>`)}
          </div>` : r}
      ${s ? this._renderUnusual(s) : r}
      ${c ? e`<button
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
      <span class="label">Marked</span>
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
	static styles = [i, n`
      :host {
        display: block;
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
      .day-nav {
        display: flex;
        align-items: center;
        gap: 6px;
      }
      .step {
        width: 36px;
        padding: 0;
        display: grid;
        place-items: center;
      }
      .pick {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        padding: 4px 10px 4px 14px;
        font-family: var(--rv-font-cond);
        font-size: 19px;
        font-weight: 600;
      }
      .pick svg {
        width: 18px;
        height: 18px;
      }
      .calendar {
        padding: 0 24px 14px;
      }
      rv-calendar {
        display: block;
        max-width: 340px;
      }
      .filters {
        display: flex;
        flex-direction: column;
        align-items: flex-start;
        gap: 8px;
        padding: 0 24px 6px;
      }
      .group {
        display: flex;
        align-items: center;
        gap: 6px;
        max-width: 100%;
        overflow-x: auto;
        scrollbar-width: none;
      }
      .label {
        flex: none;
        width: 64px;
        color: var(--rv-muted);
        font-size: 13px;
        font-weight: 500;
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
      .chip[aria-pressed="true"] {
        background: var(--rv-text);
        border-color: var(--rv-text);
        color: var(--rv-ground);
      }
      .chip[aria-pressed="true"]:hover {
        background: var(--rv-text);
      }
      .plat {
        min-width: 22px;
        height: 22px;
        padding: 0 3px;
        box-sizing: border-box;
        display: grid;
        place-items: center;
        background: var(--rv-platform);
        color: var(--rv-on-rail);
        font-family: var(--rv-font-cond);
        font-size: 14px;
        font-weight: 600;
        line-height: 1;
      }
      .clear {
        padding-left: 0;
      }
      @media (max-width: 600px) {
        .head {
          padding: 14px 12px 10px;
        }
        .calendar,
        .filters {
          padding-left: 12px;
          padding-right: 12px;
        }
        h1 {
          font-size: 24px;
        }
        .label {
          width: auto;
          margin-right: 4px;
        }
      }
    `];
}, x = new Intl.DateTimeFormat(void 0, {
	weekday: "long",
	day: "numeric",
	month: "long",
	timeZone: "UTC"
}), S = new Intl.DateTimeFormat(void 0, {
	weekday: "short",
	day: "numeric",
	month: "short",
	timeZone: "UTC"
});
function C(e) {
	return x.format(/* @__PURE__ */ new Date(`${e}T00:00:00Z`));
}
function w(e) {
	return S.format(/* @__PURE__ */ new Date(`${e}T00:00:00Z`));
}
customElements.get("rv-events") || customElements.define("rv-events", b);
//#endregion
export { b as RvEvents, C as dayLabel, w as shortDay };
