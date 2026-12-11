import { i as e, n as t, o as n, r } from "./lit-Bq4i85ev.js";
import { $ as i, I as a } from "./live-CjMsL6uS.js";
import { C as o, S as s, _ as c } from "./home-veYwDCvf.js";
//#region src/playback/calendar.ts
var l = [
	0,
	1,
	2,
	3,
	4,
	5,
	6
], u = {
	ArrowLeft: -1,
	ArrowRight: 1,
	ArrowUp: -7,
	ArrowDown: 7
}, d = class extends t {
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
		let [t, n] = c(this.year, this.month, e);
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
		if (u[e.key] !== void 0) a = new Date(n.getTime() + (u[e.key] ?? 0) * 864e5);
		else if (e.key === "Home") a = /* @__PURE__ */ new Date(n.getTime() - r * 864e5);
		else if (e.key === "End") a = new Date(n.getTime() + (6 - r) * 864e5);
		else if (e.key === "PageUp" || e.key === "PageDown") {
			let [n, r] = c(this.year, this.month, e.key === "PageUp" ? -1 : 1), i = new Date(Date.UTC(n, r, 0)).getUTCDate();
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
		return s(this.year, this.month, 1).slice(0, 7);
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
		}), n = l.map((e) => (e + this.firstDay) % 7).map((e) => new Date(Date.UTC(2023, 0, 1 + e)).toLocaleDateString(void 0, {
			weekday: "narrow",
			timeZone: "UTC"
		})), a = l.map((e) => (e + this.firstDay) % 7).map((e) => new Date(Date.UTC(2023, 0, 1 + e)).toLocaleDateString(void 0, {
			weekday: "long",
			timeZone: "UTC"
		})), u = this._stop(new Date(Date.UTC(this.year, this.month, 0)).getUTCDate()), [d, f] = c(this.year, this.month, 1), p = this.today !== void 0 && s(d, f, 1) > this.today;
		return e`<div class="head">
        <button class="step" aria-label="Previous month" title="Previous month" @click=${() => {
			this._move(-1);
		}}>${i("chevronBack")}</button>
        <span class="title">${t}${this.loading ? e` <span class="muted small">…</span>` : r}</span>
        <button class="step" aria-label="Next month" title="Next month" ?disabled=${p} @click=${() => {
			this._move(1);
		}}>${i("chevron")}</button>
      </div>
      <div class="grid" role="grid" aria-label=${t}>
        <div class="week" role="row">
          ${n.map((t, n) => e`<span class="dow" role="columnheader" aria-label=${a[n] ?? t}>${t}</span>`)}
        </div>
        ${o(this.year, this.month, this.firstDay).map((t) => e`<div class="week" role="row">
            ${t.map((t) => {
			if (t === null) return e`<span role="gridcell"></span>`;
			let n = s(this.year, this.month, t), i = this.today !== void 0 && n > this.today, a = this.days.has(t), o = new Date(Date.UTC(this.year, this.month - 1, t)).toLocaleDateString(void 0, {
				weekday: "long",
				month: "long",
				day: "numeric",
				timeZone: "UTC"
			});
			return e`<button
                role="gridcell"
                data-day=${t}
                class="day ${n === this.selected ? "selected" : ""} ${n === this.today ? "today" : ""}"
                tabindex=${t === u ? "0" : "-1"}
                ?disabled=${i}
                aria-selected=${n === this.selected ? "true" : "false"}
                aria-current=${n === this.today ? "date" : r}
                aria-label="${o}${a ? ", has recordings" : ""}"
                @click=${() => {
				this._focus = t, this._emit("rv-day", { date: n });
			}}
                @keydown=${(e) => {
				this._onKey(e, t);
			}}
              >
                <span class="n">${t}</span>${a ? e`<span class="dot"></span>` : r}
              </button>`;
		})}
          </div>`)}
      </div>`;
	}
	static styles = [a, n`
      /* Small text in Playback is the label size (the shared .small is 14 px). */
      .small {
        font-size: 13px;
        font-weight: 500;
      }
      /* The page sets --rv-calendar-target to 44px in a narrow container: every
         day and arrow is then a finger's target. */
      :host {
        display: block;
        min-width: 240px;
      }
      .head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        margin-bottom: 4px;
      }
      .head .step {
        display: grid;
        place-items: center;
        width: var(--rv-calendar-target, 36px);
        min-height: var(--rv-calendar-target, 36px);
        padding: 0;
      }
      .head .step svg {
        width: 20px;
        height: 20px;
      }
      .title {
        font-family: var(--rv-font-cond);
        font-size: 17px;
        font-weight: 600;
      }
      .grid {
        display: flex;
        flex-direction: column;
        gap: 4px;
        text-align: center;
      }
      .week {
        display: grid;
        grid-template-columns: repeat(7, 1fr);
        gap: 4px;
      }
      .dow {
        padding: 4px 0;
        color: var(--rv-muted);
        font-size: 13px;
        font-weight: 500;
      }
      .day {
        position: relative;
        min-height: var(--rv-calendar-target, 36px);
        padding: 4px 0 8px;
        border: none;
        border-radius: 0;
        background: transparent;
        font-family: var(--rv-font-cond);
        font-size: 17px;
        font-weight: 600;
        font-variant-numeric: tabular-nums;
      }
      /* Today: a rule under its numeral. */
      .day.today .n {
        box-shadow: inset 0 -2px 0 currentColor;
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
customElements.get("rv-calendar") || customElements.define("rv-calendar", d);
//#endregion
//#region src/components/day-control.ts
function f(t) {
	let n = t.date >= t.today;
	return e`<div class="day-nav" role="group" aria-label="Day">
    <button
      class="step"
      aria-label="The day before"
      title="The day before"
      @click=${() => {
		t.go(m(t.date, -1));
	}}
    >
      ${i("chevronBack")}
    </button>
    <button
      class="pick"
      aria-expanded=${t.open ? "true" : "false"}
      aria-label="${n ? "Today, " : ""}${_(t.date)}: pick a day"
      @click=${t.toggle}
    >
      ${n ? "Today" : v(t.date)}${i("chevronDown")}
    </button>
    <button
      class="step"
      aria-label="The day after"
      title="The day after"
      ?disabled=${n}
      @click=${() => {
		let e = m(t.date, 1);
		t.go(e > t.today ? t.today : e);
	}}
    >
      ${i("chevron")}
    </button>
    ${n ? r : e`<button
          class="text"
          @click=${() => {
		t.go(t.today);
	}}
        >
          Today
        </button>`}
  </div>`;
}
var p = n`
  .day-nav {
    display: flex;
    align-items: center;
    gap: 4px;
  }
  .day-nav .step {
    width: 36px;
    padding: 0;
    display: grid;
    place-items: center;
  }
  .day-nav .pick {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    padding: 4px 8px 4px 14px;
    font-family: var(--rv-font-cond);
    font-size: 17px;
    font-weight: 600;
    font-variant-numeric: tabular-nums;
  }
  .day-nav .pick svg {
    width: 18px;
    height: 18px;
  }
  .day-nav .pick[aria-expanded="true"] svg {
    transform: rotate(180deg);
  }
  @container (max-width: 600px) {
    .day-nav .step {
      width: 44px;
      min-height: 44px;
    }
    .day-nav .pick,
    .day-nav .text {
      min-height: 44px;
    }
  }
`;
function m(e, t) {
	let [n, r, i] = e.split("-").map(Number);
	return !n || !r || !i ? e : new Date(Date.UTC(n, r - 1, i + t)).toISOString().slice(0, 10);
}
var h = new Intl.DateTimeFormat(void 0, {
	weekday: "long",
	day: "numeric",
	month: "long",
	timeZone: "UTC"
}), g = new Intl.DateTimeFormat(void 0, {
	weekday: "short",
	day: "numeric",
	month: "short",
	timeZone: "UTC"
});
function _(e) {
	return h.format(/* @__PURE__ */ new Date(`${e}T00:00:00Z`));
}
function v(e) {
	return g.format(/* @__PURE__ */ new Date(`${e}T00:00:00Z`));
}
function y(e, t) {
	return e === t ? "Today" : e === m(t, -1) ? "Yesterday" : _(e);
}
//#endregion
export { y as i, p as n, _ as r, f as t };
