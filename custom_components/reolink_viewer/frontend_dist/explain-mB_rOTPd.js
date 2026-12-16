import { i as e, n as t, o as n, r } from "./lit-xoJTt6H1.js";
import { A as i, F as a, at as o } from "./live-BrpDV0X_.js";
import { d as s, f as c, m as l, p as u, u as d } from "./home-nflbsay8.js";
var f = class extends t {
	static properties = {
		events: { attribute: !1 },
		thumbs: { attribute: !1 },
		current: { attribute: !1 },
		playing: { attribute: !1 },
		paused: { attribute: !1 },
		starting: { attribute: !1 },
		timeZone: { attribute: !1 },
		now: { attribute: !1 },
		filtered: { attribute: !1 },
		_shown: { state: !0 }
	};
	constructor() {
		super(), this.events = [], this.thumbs = /* @__PURE__ */ new Map(), this.playing = !1, this.paused = !1, this.starting = !1, this.filtered = !1, this._shown = 60;
	}
	get visible() {
		return [...this.events].reverse().slice(0, this._shown);
	}
	_activeAt(e) {
		if (e !== void 0) return this.events.find((t) => e >= t.start && e < t.end)?.start;
	}
	shouldUpdate(e) {
		if (e.size !== 1 || !e.has("current")) return !0;
		let t = e.get("current");
		return this._activeAt(t) !== this._activeAt(this.current);
	}
	updated() {
		let e = this.visible.filter((e) => !this.thumbs.has(e.start)).map((e) => e.start);
		e.length && this.dispatchEvent(new CustomEvent("rv-thumbs-needed", {
			detail: { times: e },
			bubbles: !0,
			composed: !0
		}));
	}
	_row(t) {
		let n = this.thumbs.get(t.start), i = this.current !== void 0 && this.current >= t.start && this.current < t.end, c = d(t.types);
		return e`<li>
      <button
        class="row ${i ? "active" : ""} ${t.new ? "new" : ""}"
        aria-current=${i ? "true" : "false"}
        @click=${() => {
			this.dispatchEvent(new CustomEvent("rv-pick", {
				detail: { event: t },
				bubbles: !0,
				composed: !0
			}));
		}}
      >
        <span class="t">${a(t.start, this.timeZone)}</span>
        <span class="ev">
          ${o(l(t.types))}<span class="label">${c}</span>
        </span>
        <span class="meta">
          ${i ? e`<span class="tag">${p(this.starting, this.playing, this.paused)}</span>` : r}
          <span class="len">${s(t.end - t.start)}</span>
          ${t.new ? e`<span class="new-tag">New</span>` : r}
          ${t.ambiguous ? e`<span title="Recorded in the hour repeated when clocks went back">time ±1 h</span>` : r}
        </span>
        <span class="thumb">${n ? e`<img src=${n} alt="" loading="lazy" decoding="async" />` : r}</span>
      </button>
    </li>`;
	}
	render() {
		let t = this.now === void 0 ? r : c(this.now, this.timeZone);
		if (!this.events.length) return e`${t}${this.filtered ? e`<p class="muted empty">
            No events for the chosen kinds.
            <button class="text" @click=${() => {
			this.dispatchEvent(new CustomEvent("rv-show-all", {
				bubbles: !0,
				composed: !0
			}));
		}}>Show every event</button>
          </p>` : e`<p class="muted empty">No events on this day.</p>`}`;
		let n = this.events.length - this._shown;
		return e`${t}<ol>
        ${this.visible.map((e) => this._row(e))}
      </ol>
      ${n > 0 ? e`<button class="text more" @click=${() => {
			this._shown += 60;
		}}>Show ${Math.min(n, 60)} more (${n} left)</button>` : r}`;
	}
	static styles = [
		i,
		u,
		n`
      :host {
        display: block;
        container-type: inline-size;
      }
      ol {
        list-style: none;
        margin: 0;
        padding: 0;
        border-top: 1px solid var(--rv-rule-strong);
      }
      .now + ol {
        border-top: none;
      }
      li {
        border-bottom: 1px solid var(--rv-rule);
      }
      .row {
        display: grid;
        grid-template-columns: 60px minmax(0, 1fr) 84px;
        grid-template-areas: "t ev thumb" "t meta thumb";
        column-gap: 14px;
        align-items: center;
        width: 100%;
        min-height: 62px;
        padding: 8px 8px 8px 14px;
        border: none;
        border-radius: 0;
        background: transparent;
        color: inherit;
        text-align: left;
        font-weight: 400;
        transition: background-color 0.15s;
      }
      @media (hover: hover) {
        .row:hover:not(:disabled) {
          background: var(--rv-ground-2);
        }
      }
      .row:focus-visible {
        outline-offset: -2px;
      }
      /* The one playing: an ink bar at its left (hover keeps ground-2). */
      .row.active {
        box-shadow: inset 3px 0 0 var(--rv-text);
      }
      .t {
        grid-area: t;
        font-family: var(--rv-font-cond);
        font-size: 22px;
        font-weight: 600;
        line-height: 1;
        font-variant-numeric: tabular-nums;
        white-space: nowrap;
      }
      .new .t {
        color: var(--rv-red);
      }
      .ev {
        grid-area: ev;
        display: flex;
        align-items: center;
        gap: 8px;
        min-width: 0;
        font-size: 15px;
        font-weight: 500;
      }
      .ev svg {
        flex: none;
        width: 18px;
        height: 18px;
      }
      .label {
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .new-tag {
        flex: none;
        color: var(--rv-red);
        font-size: 13px;
        font-weight: 600;
      }
      .meta {
        grid-area: meta;
        display: flex;
        flex-wrap: wrap;
        gap: 0 8px;
        color: var(--rv-muted);
        font-size: 13px;
        font-weight: 500;
      }
      /* A length, as the clock and the picture's count: Barlow Semi Condensed 600. */
      .len {
        font-family: var(--rv-font-cond);
        font-weight: 600;
        font-variant-numeric: tabular-nums;
      }
      .tag {
        color: var(--rv-text);
        font-weight: 600;
      }
      /* Pictures always sit on ink. */
      .thumb {
        grid-area: thumb;
        width: 84px;
        height: 47px;
        background: var(--rv-board);
        overflow: hidden;
      }
      .thumb img {
        display: block;
        width: 100%;
        height: 100%;
        object-fit: cover;
      }
      .more {
        margin-top: 8px;
        padding-left: 0;
      }
      .empty {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 4px 14px;
        margin: 14px 0;
      }
      /* Wide: the Timetable's sizes. */
      @container (min-width: 640px) {
        .row {
          grid-template-columns: 84px minmax(0, 1fr) 104px;
          column-gap: 20px;
        }
        .t {
          font-size: 32px;
        }
        .ev {
          font-size: 17px;
        }
        .thumb {
          width: 104px;
          height: 58px;
        }
      }
      /* Narrow: "Show every event" and "Show more" a finger's size. */
      @container (max-width: 600px) {
        button.text {
          min-height: 44px;
        }
      }
      @media (prefers-reduced-motion: reduce) {
        .row {
          transition: none;
        }
      }
    `
	];
};
function p(e, t, n) {
	return e ? "Starting" : t ? n ? "Paused" : "Playing" : "Selected";
}
customElements.get("rv-event-list") || customElements.define("rv-event-list", f);
//#endregion
//#region src/playback/explain.ts
function m(e, t) {
	return t.offline ? {
		text: `${t.name} is offline, so the recordings on its SD card cannot be read.`,
		advice: "They come back when it does."
	} : /not loaded/i.test(e) ? {
		text: "Reolink Viewer is not running.",
		advice: "Check it under Settings > Devices & services, then open the day again."
	} : /search failed|timeout|timed? ?out|connection|unreachable/i.test(e) ? {
		text: "The recorder did not answer when asked for this day's recordings.",
		advice: "Try again in a moment. If it stays, check that the NVR or camera is online."
	} : {
		text: "The recordings could not be read.",
		advice: "Try again in a moment."
	};
}
function h(e) {
	return /not enough free disk space/i.test(e) ? {
		text: "Home Assistant's disk is too full to fetch this recording.",
		advice: "Free some space on it, then play the recording again."
	} : /no main-stream recording/i.test(e) ? {
		text: "There is no HD copy of this recording.",
		advice: "Play it in SD."
	} : /unknown segment/i.test(e) ? {
		text: "This recording is no longer there: the recorder may have recorded over it.",
		advice: "Open the day again."
	} : /empty recording/i.test(e) ? {
		text: "This recording is empty.",
		advice: "Pick another event."
	} : /the doorbell( sent nothing| stopped|'s cut failed)/i.test(e) ? {
		text: "The doorbell did not send this recording.",
		advice: "Check that it is online and on wired power, then play it again."
	} : /hvc1|hev1|hevc|h\.?265/i.test(e) ? {
		text: "This browser cannot play H.265, the video format of this recording.",
		advice: "Safari plays it, and so does Chrome on a computer or tablet that decodes H.265."
	} : /media error 4|SRC_NOT_SUPPORTED|not supported|no supported|codec|no moov|not playable|decod|demux|pipeline/i.test(e) ? {
		text: "This browser cannot play this recording.",
		advice: "Try Chrome or Safari, or play it in SD."
	} : /\b40[34]\b|expired|forbidden|not found/i.test(e) ? {
		text: "The recording's link has expired.",
		advice: "Play it again."
	} : /search failed|cache failed|timeout|timed? ?out|network|failed to fetch|\b5\d\d\b|abort/i.test(e) ? {
		text: "The recording could not be fetched.",
		advice: "Check the connection to Home Assistant, then play it again."
	} : {
		text: "This recording could not play.",
		advice: "Try it again, or pick another event."
	};
}
function g() {
	return { text: "Could not read this day" };
}
function _() {
	return { text: "Could not start this recording" };
}
function v(e) {
	let t = e === "Today" || e === "Yesterday";
	return {
		today: t,
		word: t ? e.toLowerCase() : e
	};
}
function y(e) {
	let { today: t, word: n } = v(e);
	return { text: t ? `Reading ${n}'s recordings…` : `Reading the recordings of ${n}…` };
}
function b(e) {
	let { today: t, word: n } = v(e);
	return { text: t ? `Nothing was recorded ${n}.` : `Nothing was recorded on ${n}.` };
}
//#endregion
export { y as a, b as i, h as n, _ as o, m as r, g as t };
