import { i as e, n as t, o as n, r } from "./lit-xoJTt6H1.js";
import { L as i, g as a, lt as o, m as s, tt as c } from "./live-CB-hkgoH.js";
import { F as l, H as u, P as d, d as f, et as p } from "./home-dBMECtGn.js";
import { i as m, n as h, r as g } from "./day-control-Bw_-G7ho.js";
//#region src/components/events-view.ts
var _ = class extends t {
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
		return s(Date.now(), this._zone);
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
			let { days: i } = await o(n, e, t);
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
		let t = this._day, n = t === this._today, i = m(t);
		return e`<div class="head">
        <h1>Events</h1>
        ${h({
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
        .firstDay=${a(this.hass?.locale?.language)}
        ?loading=${this._daysLoading}
        @rv-month=${(e) => void this._loadMonth(e.detail.year, e.detail.month)}
        @rv-day=${(e) => {
			this._go(e.detail.date);
		}}
      ></rv-calendar>
    </div>`;
	}
	_renderFilters() {
		let t = this._feed?.events ?? [], n = new Set(t.map((e) => e.camera_id)), i = this.cameras.filter((e) => n.has(e.id) || this._cameraFilter.has(e.id)), a = [.../* @__PURE__ */ new Set([...t.flatMap((e) => d(e.types)), ...this._typeFilter])], o = this._marks?.enabled ? this._marks : void 0;
		if (!i.length && !a.length && !o) return r;
		let s = this._cameraFilter.size > 0 || this._typeFilter.size > 0 || this._unusualOnly;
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
      ${a.length ? e`<div class="group" role="group" aria-label="What was detected">
            <span class="label">Detected</span>
            ${l(a).map((t) => e`<button
                  class="chip"
                  aria-pressed=${this._typeFilter.has(t) ? "true" : "false"}
                  @click=${() => {
			this._typeFilter = this._toggle(this._typeFilter, t);
		}}
                >
                  ${c(f([t]))}${u(t)}
                </button>`)}
          </div>` : r}
      ${o ? this._renderUnusual(o) : r}
      ${s ? e`<button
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
	static styles = [
		i,
		g,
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
    `
	];
};
customElements.get("rv-events") || customElements.define("rv-events", _);
//#endregion
export { _ as RvEvents };
