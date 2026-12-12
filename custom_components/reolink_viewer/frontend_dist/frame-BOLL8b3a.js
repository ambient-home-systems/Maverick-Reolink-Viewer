import { i as e, n as t, o as n, r } from "./lit-Bq4i85ev.js";
import { $ as i, I as a, g as o } from "./live-CjMsL6uS.js";
import { a as s, c, i as l, o as u, s as d } from "./home-BJUJqzNk.js";
var f = class extends t {
	static properties = {
		events: { attribute: !1 },
		thumbs: { attribute: !1 },
		current: { attribute: !1 },
		playing: { attribute: !1 },
		starting: { attribute: !1 },
		timeZone: { attribute: !1 },
		now: { attribute: !1 },
		filtered: { attribute: !1 },
		_shown: { state: !0 }
	};
	constructor() {
		super(), this.events = [], this.thumbs = /* @__PURE__ */ new Map(), this.playing = !1, this.starting = !1, this.filtered = !1, this._shown = 60;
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
		let n = this.thumbs.get(t.start), a = this.current !== void 0 && this.current >= t.start && this.current < t.end, u = l(t.types);
		return e`<li>
      <button
        class="row ${a ? "active" : ""} ${t.new ? "new" : ""}"
        aria-current=${a ? "true" : "false"}
        @click=${() => {
			this.dispatchEvent(new CustomEvent("rv-pick", {
				detail: { event: t },
				bubbles: !0,
				composed: !0
			}));
		}}
      >
        <span class="t">${o(t.start, this.timeZone)}</span>
        <span class="ev">
          ${i(c(t.types))}<span class="label">${u}</span>${t.new ? e`<span class="new-tag">New</span>` : r}
        </span>
        <span class="meta">
          ${a ? e`<span class="tag">${this.starting ? "Starting" : this.playing ? "Playing" : "Selected"}</span>` : r}
          <span class="len">${s(t.end - t.start)}</span>
          ${t.ambiguous ? e`<span title="Recorded in the hour repeated when clocks went back">time ±1 h</span>` : r}
        </span>
        <span class="thumb">${n ? e`<img src=${n} alt="" loading="lazy" decoding="async" />` : r}</span>
      </button>
    </li>`;
	}
	render() {
		let t = this.now === void 0 ? r : u(this.now, this.timeZone);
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
		a,
		d,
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
      .row:hover:not(:disabled) {
        background: var(--rv-ground-2);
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
        font-size: 24px;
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
      .len {
        font-family: var(--rv-font-cond);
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
customElements.get("rv-event-list") || customElements.define("rv-event-list", f);
//#endregion
//#region src/playback/frame.ts
function p() {
	return e`<ol class="placeholder" aria-hidden="true">
    ${[
		0,
		1,
		2,
		3,
		4
	].map(() => e`<li><span class="t"></span><span class="ev"></span><span class="thumb"></span></li>`)}
  </ol>`;
}
var m = n`
      :host {
        display: block;
        container-type: inline-size;
        /* The deck under the picture (day line, timeline, transport): the
           picture is capped so that all of it is in the first screen. */
        --head: 58px;
        --deck: 236px;
        --cap: max(200px, calc(100vh - 64px - var(--head) - var(--deck)));
      }
      @supports (height: 100dvh) {
        :host {
          --cap: max(200px, calc(100dvh - 64px - var(--head) - var(--deck)));
        }
      }
      /* Small text in Playback is the label size (the shared .small is 14 px, off the scale here). */
      .small {
        font-size: 13px;
        font-weight: 500;
      }
      /* The board: the picker and the picture on ink, flush under the band. */
      .board-head {
        padding: 14px 24px 8px;
        background: var(--rv-board);
      }
      .picture {
        padding: 0 24px 14px;
        background: var(--rv-board);
      }
      .picture > * {
        max-width: calc(var(--cap) * 16 / 9);
        margin: 0 auto;
      }
      .deck {
        display: flex;
        flex-direction: column;
        gap: 8px;
        padding: 14px 24px 20px;
        min-width: 0;
      }
      .deck rv-calendar {
        display: block;
        max-width: 340px;
      }
      .events {
        display: flex;
        flex-direction: column;
        gap: 8px;
        min-width: 0;
        padding: 14px 24px 20px;
        border-top: 2px solid var(--rv-rule-strong);
      }
      .events-head {
        display: flex;
        align-items: baseline;
        flex-wrap: wrap;
        gap: 4px 14px;
      }
      .events-head h2 {
        margin: 0;
        font-family: var(--rv-font-cond);
        font-size: 22px;
        font-weight: 600;
        line-height: 1.2;
      }
      .events-head span {
        font-size: 15px;
        font-variant-numeric: tabular-nums;
      }
      .foot {
        padding: 0 24px 40px;
      }
      .foot .debug {
        padding-top: 14px;
        border-top: 2px solid var(--rv-rule-strong);
      }
      /* Wide: the board and the deck on the left; the day's events beside
         them, as tall as the window, the list scrolling under its head. */
      @container (min-width: 1040px) {
        .page {
          display: grid;
          grid-template-columns: minmax(0, 1fr) 380px;
          grid-template-rows: auto auto auto 1fr auto;
          grid-template-areas:
            "head events"
            "picture events"
            "deck events"
            ". events"
            "foot foot";
        }
        .board-head {
          grid-area: head;
        }
        .picture {
          grid-area: picture;
        }
        .deck {
          grid-area: deck;
        }
        .foot {
          grid-area: foot;
        }
        .events {
          grid-area: events;
          position: sticky;
          top: 0;
          align-self: start;
          box-sizing: border-box;
          height: calc(100vh - 64px);
          padding: 14px 24px 0;
          border-top: none;
          overflow: hidden;
        }
        @supports (height: 100dvh) {
          .events {
            height: calc(100dvh - 64px);
          }
        }
        .events .list {
          flex: 1;
          min-height: 0;
          overflow-y: auto;
          overscroll-behavior: contain;
        }
      }
      /* The phone: the picture stays at the top while the events scroll under it. */
      @container (max-width: 600px) {
        .board-head {
          padding: 8px 14px;
        }
        .picture {
          position: sticky;
          top: 0;
          z-index: 3;
          padding: 0;
        }
        .picture > * {
          max-width: calc(40vh * 16 / 9);
        }
        .deck {
          padding: 14px 14px 20px;
        }
        .events {
          padding: 14px 14px 20px;
        }
        .foot {
          padding: 0 14px 40px;
        }
        .deck rv-calendar {
          --rv-calendar-target: 44px;
        }
      }
      @supports (height: 100svh) {
        @container (max-width: 600px) {
          .picture > * {
            max-width: calc(40svh * 16 / 9);
          }
        }
      }
      /* A day being read: five ruled rows, their pictures' places on ink (no shimmer). */
      .placeholder {
        list-style: none;
        margin: 0;
        padding: 0;
        border-top: 1px solid var(--rv-rule-strong);
      }
      .placeholder li {
        display: grid;
        grid-template-columns: 60px minmax(0, 1fr) 84px;
        column-gap: 14px;
        align-items: center;
        height: 62px;
        padding: 0 8px 0 14px;
        border-bottom: 1px solid var(--rv-rule);
      }
      .placeholder .t,
      .placeholder .ev {
        height: 14px;
        background: var(--rv-ground-2);
      }
      .placeholder .ev {
        width: 60%;
      }
      .placeholder .thumb {
        height: 47px;
        background: var(--rv-board);
      }
`;
//#endregion
export { m as n, p as t };
