import { i as e, n as t, o as n, r } from "./lit-Bq4i85ev.js";
import { $ as i, At as a, D as o, Ft as s, I as c, It as l, M as u, N as d, O as f, Ot as p, P as m, Q as h, St as ee, U as te, _ as ne, _t as g, a as _, bt as re, c as ie, d as ae, f as oe, g as v, gt as se, h as ce, i as le, j as ue, jt as de, k as y, kt as fe, l as pe, n as me, nt as he, o as ge, p as b, r as _e, s as ve, u as ye, v as be, vt as x, xt as xe } from "./live-C_CjCYOF.js";
import { C as Se, D as Ce, E as we, F as Te, I as Ee, L as De, M as Oe, N as ke, O as S, P as Ae, Q as C, R as je, S as Me, T as Ne, U as Pe, _ as w, a as Fe, d as Ie, f as Le, g as Re, i as ze, it as Be, j as T, k as Ve, m as E, o as He, p as D, r as Ue, v as O, w as We, y as Ge, z as Ke } from "./home-B3Fp122Z.js";
import { i as qe, n as Je, t as Ye } from "./day-control-CcQggn1r.js";
import { B as Xe, g as Ze, m as Qe, n as $e, s as et, x as tt } from "./findings-9QC_sVME.js";
import { n as nt, r as rt } from "./playback-view-COISML15.js";
var it = class extends t {
	static properties = {
		events: { attribute: !1 },
		thumbs: { attribute: !1 },
		current: { attribute: !1 },
		playing: { attribute: !1 },
		starting: { attribute: !1 },
		timeZone: { attribute: !1 },
		_shown: { state: !0 }
	};
	constructor() {
		super(), this.events = [], this.thumbs = /* @__PURE__ */ new Map(), this.playing = !1, this.starting = !1, this._shown = 60;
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
		let n = this.thumbs.get(t.start), a = this.current !== void 0 && this.current >= t.start && this.current < t.end, o = ze(t.types), s = v(t.start, this.timeZone, !0);
		return e`<li>
      <button
        class="row ${a ? "active" : ""}"
        aria-current=${a ? "true" : "false"}
        @click=${() => {
			this.dispatchEvent(new CustomEvent("rv-pick", {
				detail: { event: t },
				bubbles: !0,
				composed: !0
			}));
		}}
      >
        <span class="t">${s.slice(0, -3)}<small>${s.slice(-3)}</small></span>
        <span class="ev">
          ${i(He(t.types))}<span class="label">${o}</span>
        </span>
        <span class="meta">
          ${a ? e`<span class="tag">${this.starting ? "Starting" : this.playing ? "Playing" : "Selected"}</span>` : r}
          <span>${Fe(t.end - t.start)}</span>
          ${t.ambiguous ? e`<span title="Recorded in the hour repeated when clocks went back">time ±1 h</span>` : r}
        </span>
        <span class="thumb">${n ? e`<img src=${n} alt="" loading="lazy" decoding="async" />` : r}</span>
      </button>
    </li>`;
	}
	render() {
		if (!this.events.length) return e`<p class="muted empty">No events for the chosen kinds.</p>`;
		let t = this.events.length - this._shown;
		return e`<ol>
        ${this.visible.map((e) => this._row(e))}
      </ol>
      ${t > 0 ? e`<button class="text more" @click=${() => {
			this._shown += 60;
		}}>Show ${Math.min(t, 60)} more (${t} left)</button>` : r}`;
	}
	static styles = [c, n`
      :host {
        display: block;
      }
      ol {
        list-style: none;
        margin: 0;
        padding: 0;
        border-top: 1px solid var(--rv-rule-strong);
      }
      li {
        border-bottom: 1px solid var(--rv-rule);
      }
      .row {
        display: grid;
        grid-template-columns: 70px minmax(0, 1fr) 84px;
        grid-template-areas: "t ev thumb" "t meta thumb";
        column-gap: 12px;
        align-items: center;
        width: 100%;
        min-height: 62px;
        padding: 7px 4px;
        border: none;
        border-radius: 0;
        background: transparent;
        color: inherit;
        text-align: left;
        font-weight: 400;
      }
      .row:hover:not(:disabled) {
        background: var(--rv-ground-2);
      }
      .row:focus-visible {
        outline-offset: -2px;
      }
      .row.active {
        background: var(--rv-ground-2);
      }
      .t {
        grid-area: t;
        font-family: var(--rv-font-cond);
        font-size: 24px;
        font-weight: 600;
        line-height: 1;
        white-space: nowrap;
      }
      .t small {
        margin-left: 1px;
        color: var(--rv-muted);
        font-size: 14px;
        font-weight: 500;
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
      .meta {
        grid-area: meta;
        display: flex;
        flex-wrap: wrap;
        gap: 0 10px;
        color: var(--rv-muted);
        font-size: 14px;
      }
      .tag {
        color: var(--rv-text);
        font-weight: 600;
      }
      .thumb {
        grid-area: thumb;
        width: 84px;
        height: 47px;
        background: var(--rv-ground-2);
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
        margin: 10px 0;
      }
    `];
};
customElements.get("rv-event-list") || customElements.define("rv-event-list", it);
//#endregion
//#region src/playback/event-filters.ts
var at = "reolink-viewer-event-filters";
function ot() {
	try {
		return window.localStorage;
	} catch {
		return null;
	}
}
function st(e) {
	try {
		let t = JSON.parse(e?.getItem("reolink-viewer-event-filters") ?? "{}");
		return t && typeof t == "object" && !Array.isArray(t) ? t : {};
	} catch {
		return {};
	}
}
function ct(e, t = ot()) {
	let n = st(t)[e];
	if (!n || typeof n != "object") return;
	let { only: r, hideMotion: i } = n;
	return {
		only: Array.isArray(r) ? r.filter((e) => typeof e == "string") : [],
		hideMotion: i === !0
	};
}
function lt(e, t, n = ot()) {
	if (!n) return;
	let r = new Map(Object.entries(st(n)));
	r.delete(e), r.set(e, {
		only: [...t.only],
		hideMotion: t.hideMotion
	});
	let i = [...r].slice(-100);
	try {
		n.setItem(at, JSON.stringify(Object.fromEntries(i)));
	} catch {}
}
//#endregion
//#region src/playback/player.ts
var ut = 3e3, dt = 300, k = [
	.5,
	1,
	2,
	4,
	8
], ft = class extends t {
	static properties = {
		muted: { type: Boolean },
		rate: { type: Number },
		note: { attribute: !1 },
		cameraName: { attribute: !1 },
		number: { attribute: !1 },
		poster: { attribute: !1 },
		starting: { attribute: !1 },
		_shown: { state: !0 },
		_chrome: { state: !0 },
		_full: { state: !0 },
		_active: { state: !0 },
		_paused: { state: !0 },
		_waiting: { state: !0 },
		_started: { state: !0 },
		_pip: { state: !0 }
	};
	_fullHow = "none";
	_chromeTimer;
	_tapTimer;
	_pointerType = "mouse";
	_items = [void 0, void 0];
	_keys = [void 0, void 0];
	_feeders = [void 0, void 0];
	_requestedAt;
	_firstOnSeeked = !1;
	_endedAt;
	_pendingOffset = [0, 0];
	_refusal;
	_zoom = new ye(this, {
		enabled: () => this._started,
		content: () => {
			let e = this._video(this._active);
			return e?.videoWidth ? {
				w: e.videoWidth,
				h: e.videoHeight
			} : void 0;
		},
		onReset: () => {
			this.updateComplete.then(() => {
				this.shadowRoot?.activeElement === null && this.renderRoot.querySelector(".frame")?.focus();
			});
		}
	});
	constructor() {
		super(), this.muted = !0, this.rate = 1, this._active = 0, this._paused = !0, this._waiting = !1, this._started = !1, this._pip = !1, this.cameraName = "", this.starting = !1, this._shown = !1, this._chrome = !0, this._full = !1;
	}
	connectedCallback() {
		super.connectedCallback(), document.addEventListener("fullscreenchange", this._onFullscreenChange), document.addEventListener("keydown", this._onDocumentKey);
	}
	disconnectedCallback() {
		super.disconnectedCallback(), document.removeEventListener("fullscreenchange", this._onFullscreenChange), document.removeEventListener("keydown", this._onDocumentKey), clearTimeout(this._chromeTimer), clearTimeout(this._tapTimer), this.exitFull();
		for (let e of [0, 1]) le(this._video(e)).catch(() => void 0);
	}
	get full() {
		return this._full;
	}
	toggleFull() {
		this._full ? this.exitFull() : this.enterFull();
	}
	enterFull() {
		this._full || (this._full = !0, ie(this, () => this._full).then((e) => {
			this._full ? this._fullHow = e : pe(this, e);
		}));
	}
	exitFull() {
		this._full && (this._full = !1, pe(this, this._fullHow), this._fullHow = "none");
	}
	toggleSound() {
		this.muted = !this.muted;
		let e = this._video(this._active);
		e && !this.muted && (e.muted = !1);
	}
	_onFullscreenChange = () => {
		this._fullHow === "native" && !document.fullscreenElement && (this._fullHow = "none", this.exitFull());
	};
	_onDocumentKey = (e) => {
		e.key === "Escape" && this._full && this._fullHow !== "native" && this.exitFull();
	};
	_wake() {
		this._chrome = !0, clearTimeout(this._chromeTimer), this._started && !this._paused && (this._chromeTimer = setTimeout(() => {
			let e = this.shadowRoot?.activeElement;
			!this._paused && !e && (this._chrome = !1);
		}, ut));
	}
	_onClick(e) {
		if (!(this._onControl(e) || this._zoom.gestured)) {
			if (clearTimeout(this._tapTimer), this._pointerType === "touch") {
				if (this._tapTimer !== void 0) {
					this._tapTimer = void 0;
					return;
				}
				this._tapTimer = setTimeout(() => {
					this._tapTimer = void 0, this._togglePlay();
				}, dt);
			} else this._togglePlay();
		}
	}
	_onDoubleClick(e) {
		this._pointerType === "touch" || this._onControl(e) || this.toggleFull();
	}
	_onControl(e) {
		return e.composedPath().some((e) => e instanceof HTMLElement && (e.tagName === "BUTTON" || e.tagName === "A"));
	}
	_togglePlay() {
		this.current ? this._video(this._active)?.paused ? this.resume() : this.pause() : this._emit("rv-play-request", {});
	}
	get pip() {
		return this._pip;
	}
	async togglePip() {
		let e = this._video(this._active);
		if (e) try {
			if (this._pip) for (let e of [0, 1]) await le(this._video(e));
			else await _e(e);
		} catch {}
	}
	_onPipChange = () => {
		let e = _(this._video(0)) || _(this._video(1));
		e !== this._pip && (this._pip = e, this._emit("rv-pip", { pip: e }));
	};
	_carryPip(e, t) {
		e && t && _(e) && ge(e, t);
	}
	updated(e) {
		if ((e.has("_paused") || e.has("_started")) && (this._wake(), e.has("_paused") && this._emit("rv-paused", { paused: this._paused })), e.has("rate")) for (let e of [0, 1]) this._applyRate(this._video(e));
		this._zoom.bind(this.renderRoot.querySelector(".frame"), this.renderRoot.querySelector(".zoom"));
	}
	get zoomed() {
		return this._zoom.zoomed;
	}
	get mseStats() {
		let e = this._feeders[this._active];
		return e ? {
			...e.stats,
			...e.around,
			streaming: e.streaming
		} : void 0;
	}
	get lastRefusal() {
		return this._refusal;
	}
	async tryPlay(e) {
		let t = this._video(this._active);
		if (!t) return "no video";
		let n, r = new Promise((t) => {
			n = setTimeout(() => {
				t("no answer");
			}, e);
		});
		try {
			let e = t.play() ?? Promise.resolve();
			return await Promise.race([e.then(() => void 0), r]);
		} catch (e) {
			return this._noteRefusal(e).text;
		} finally {
			clearTimeout(n);
		}
	}
	get mse() {
		let e = this._feeders[this._active];
		return e !== void 0 && !e.closed;
	}
	get current() {
		return this._items[this._active];
	}
	get preloaded() {
		return this._items[this._other];
	}
	get time() {
		let e = this.current, t = this._video(this._active);
		return e && t ? e.start + t.currentTime * 1e3 : void 0;
	}
	get paused() {
		return this._paused;
	}
	get _other() {
		return +(this._active === 0);
	}
	_video(e) {
		return this.renderRoot.querySelector(`video[data-slot="${e}"]`);
	}
	async play(e, t = 0, n = performance.now()) {
		await this.updateComplete, this._started = !0, this._requestedAt = n, this._firstOnSeeked = !1, this._endedAt = void 0;
		let r = this.preloaded?.recording === e.recording;
		if (r) {
			let e = this._video(this._active);
			e?.pause(), this._active = this._other, this._carryPip(e, this._video(this._active));
		}
		let i = this._active, a = this._video(i);
		a && (this._pendingOffset[i] = t, r ? this._seekTo(a, t) : (this._shown = !1, this._setItem(i, e), this._load(i, a, e, t)), this._start(a), this.requestUpdate());
	}
	async preload(e) {
		await this.updateComplete;
		let t = this._other, n = this._video(t);
		!n || this._items[t]?.recording === e?.recording ? e && e !== this._items[t] && e.release?.() : (this._setItem(t, e), this._pendingOffset[t] = 0, n.pause(), e ? (n.preload = "auto", this._load(t, n, e, 0)) : this._unload(t, n));
	}
	seek(e) {
		let t = this._video(this._active);
		t && this._seekTo(t, e);
	}
	seekWithin(e, t = performance.now()) {
		let n = this._video(this._active);
		n && (this._requestedAt = t, this._firstOnSeeked = !0, this._seekTo(n, e), this._start(n));
	}
	buffers(e) {
		return this._bufferedAt(e) !== void 0;
	}
	preview(e) {
		let t = this._bufferedAt(e), n = this._video(this._active);
		return t === void 0 || !n ? !1 : (typeof n.fastSeek == "function" ? n.fastSeek(t) : n.currentTime = t, !0);
	}
	_bufferedAt(e) {
		let t = this.current, n = this._video(this._active);
		if (!t || !n || e < t.start || e > t.end) return;
		let r = (e - t.start) / 1e3, i = n.buffered;
		for (let e = 0; e < i.length; e += 1) if (r >= i.start(e) && r <= i.end(e)) return r;
	}
	pause() {
		this._video(this._active)?.pause();
	}
	hold() {
		let e = this._video(this._active);
		return !e || !this.current || e.paused ? !1 : (e.pause(), !0);
	}
	resume() {
		let e = this._video(this._active);
		e && this._start(e);
	}
	stop() {
		this._zoom.reset();
		for (let e of [0, 1]) {
			let t = this._video(e);
			t?.pause(), t && this._unload(e, t), this._setItem(e, void 0);
		}
		this._paused = !0, this._waiting = !1, this._shown = !1;
	}
	_setItem(e, t) {
		let n = this._items[e];
		this._items[e] = t, n && n !== t && !this._items.includes(n) && n.release?.();
	}
	_load(e, t, n, r) {
		if (this._feeders[e]?.destroy(), this._feeders[e] = void 0, this._keys[e] = n.key, n.mse) {
			let i = new o(t, n.mse, (t) => {
				this._feederFailed(e, n, t);
			});
			this._feeders[e] = i, i.start(r).catch((t) => {
				i.closed || this._feederFailed(e, n, t instanceof Error ? t : Error(String(t)));
			});
		} else n.url && (t.disableRemotePlayback = !1, t.setAttribute("src", n.url), t.load());
		this._applyRate(t);
	}
	_unload(e, t) {
		this._feeders[e]?.destroy(), this._feeders[e] = void 0, this._keys[e] = void 0, t.getAttribute("src") && (t.removeAttribute("src"), t.load());
	}
	_applyRate(e) {
		e && (e.defaultPlaybackRate = this.rate, e.playbackRate = this.rate);
	}
	_feederFailed(e, t, n) {
		if (this._items[e] !== t) return;
		if (e !== this._active) {
			this._setItem(e, void 0);
			let t = this._video(e);
			t && this._unload(e, t);
			return;
		}
		let r = this._video(e);
		r && this._fail(n.message, r, n instanceof f);
	}
	_seekTo(e, t) {
		let n = Math.max(0, t / 1e3);
		e.readyState >= 1 ? e.currentTime = n : this._pendingOffset[Number(e.dataset.slot)] = t;
	}
	_start(e) {
		e.play()?.catch((t) => {
			if (this._noteRefusal(t), t instanceof DOMException && t.name === "NotAllowedError") {
				if (!e.muted) {
					this.muted = !0, e.muted = !0, this._start(e);
					return;
				}
				this._paused = !0;
			} else t instanceof DOMException && t.name === "AbortError" || this._fail(String(t), e, !1);
		});
	}
	_noteRefusal(e) {
		let t = e instanceof DOMException ? {
			name: e.name,
			text: `${e.name}${e.message ? `: ${e.message}` : ""}`,
			at: performance.now()
		} : {
			name: "Error",
			text: String(e),
			at: performance.now()
		};
		return this._refusal = t, t;
	}
	_fail(e, t, n) {
		let r = {
			message: e,
			segmentId: this.current?.segmentId,
			played: t.currentTime > 0,
			fallback: n
		};
		this.dispatchEvent(new CustomEvent("rv-player-error", {
			detail: r,
			bubbles: !0,
			composed: !0
		}));
	}
	_emit(e, t) {
		this.dispatchEvent(new CustomEvent(e, {
			detail: t,
			bubbles: !0,
			composed: !0
		}));
	}
	_onMetadata(e, t) {
		let n = t.target, r = this._pendingOffset[e];
		r > 0 && (n.currentTime = r / 1e3), this._pendingOffset[e] = 0;
	}
	_onPlaying(e) {
		if (e !== this._active) return;
		this._paused = !1, this._waiting = !1, this._shown = !0;
		let t = this.current;
		if (!t) return;
		let n = performance.now();
		if (this._endedAt !== void 0) {
			let e = {
				segmentId: t.segmentId,
				gapMs: n - this._endedAt
			};
			this._emit("rv-advanced", e), this._endedAt = void 0;
		} else if (this._requestedAt !== void 0) {
			let e = {
				segmentId: t.segmentId,
				ms: n - this._requestedAt
			};
			this._emit("rv-first-frame", e);
		}
		this._requestedAt = void 0;
	}
	_onSeeked(e) {
		if (e !== this._active) return;
		this._waiting = !1, this._shown = !0;
		let t = this.current;
		if (!this._firstOnSeeked || this._requestedAt === void 0 || !t) return;
		let n = {
			segmentId: t.segmentId,
			ms: performance.now() - this._requestedAt
		};
		this._emit("rv-first-frame", n), this._requestedAt = void 0, this._firstOnSeeked = !1;
	}
	_onEnded(e) {
		if (e !== this._active) return;
		let t = this.current;
		if (this._endedAt = performance.now(), this.preloaded) {
			this._setItem(e, void 0);
			let t = this._video(e);
			this._active = this._other;
			let n = this._video(this._active);
			this._carryPip(t, n), t && this._unload(e, t), n && this._start(n);
		} else this._endedAt = void 0, this._paused = !0, this._emit("rv-ended", { segmentId: t?.segmentId });
	}
	_onTime(e) {
		if (e !== this._active) return;
		let t = this.time;
		t !== void 0 && this._emit("rv-time", { time: t });
	}
	_onError(e, t) {
		let n = t.target;
		if (!n.getAttribute("src")) return;
		if (e !== this._active) {
			this._setItem(e, void 0);
			return;
		}
		let r = this._feeders[e] !== void 0;
		this._fail(n.error?.message || `media error ${n.error?.code ?? "?"}`, n, r);
	}
	_renderVideo(t) {
		return e`<video
      data-slot=${t}
      class=${t === this._active ? `active ${this._shown ? "shown" : ""}` : "hidden"}
      aria-label=${`${this.cameraName || "Camera"} recording`}
      playsinline
      .muted=${this.muted}
      preload="auto"
      @loadedmetadata=${(e) => {
			this._onMetadata(t, e);
		}}
      @playing=${() => {
			this._onPlaying(t);
		}}
      @seeked=${() => {
			this._onSeeked(t);
		}}
      @waiting=${() => {
			t === this._active && (this._waiting = !0);
		}}
      @pause=${() => {
			t === this._active && (this._paused = !0);
		}}
      @ended=${() => {
			this._onEnded(t);
		}}
      @timeupdate=${() => {
			this._onTime(t);
		}}
      @rv-nudge=${(e) => {
			t === this._active && this._emit("rv-nudged", {
				...e.detail,
				segmentId: this.current?.segmentId
			});
		}}
      @error=${(e) => {
			this._onError(t, e);
		}}
      @enterpictureinpicture=${this._onPipChange}
      @leavepictureinpicture=${this._onPipChange}
      @webkitpresentationmodechanged=${this._onPipChange}
    ></video>`;
	}
	get _stateLabel() {
		if (this.starting || this._started && !this._shown && this._requestedAt !== void 0) return "Starting";
		if (this._started && this._paused && this.current) return "Paused";
	}
	render() {
		let t = this._waiting || this._requestedAt !== void 0 && this.note ? this.note : void 0, n = this._zoom.zoomed, a = this.poster, o = a?.url !== void 0 && !this._shown, s = !this._started && !this.starting, c = this._stateLabel, l = this.cameraName || "Camera";
		return e`<div
      class="frame ${n ? "zoomed" : ""} ${this._chrome ? "" : "quiet"}"
      tabindex="0"
      role="group"
      aria-label=${`${l}: the recording`}
      @pointermove=${() => {
			this._wake();
		}}
      @pointerdown=${(e) => {
			this._pointerType = e.pointerType, this._wake();
		}}
      @focusin=${() => {
			this._wake();
		}}
      @click=${(e) => {
			this._onClick(e);
		}}
      @dblclick=${(e) => {
			this._onDoubleClick(e);
		}}
    >
      <div class="zoom">
        ${o ? e`<img class="poster" src=${a.url ?? ""} alt="" />` : r}
        ${this._renderVideo(0)}${this._renderVideo(1)}
      </div>
      <slot name="over"></slot>
      ${s ? a ? e`<div class="idle">
              <button
                class="big-play"
                aria-label=${`Play ${a.caption}`}
                title="Play"
                @click=${() => {
			this._emit("rv-play-request", {});
		}}
              >
                ${i("play")}
              </button>
              <p class="caption">${a.caption}</p>
            </div>` : e`<p class="empty">Pick an event or a time on the timeline to play it.</p>` : r}
      <div class="chrome">
        ${this.number === void 0 ? r : e`<span class="num board-num" aria-hidden="true">${this.number}</span>`}
        <span class="state ${c ? "" : "none"}" role="status">${c ?? ""}</span>
        <div class="label"><span class="name">${l}</span></div>
        <div class="buttons">
          <button
            class="corner-button"
            aria-label=${this.muted ? "Sound on" : "Sound off"}
            aria-pressed=${this.muted ? "false" : "true"}
            title=${this.muted ? "Sound on" : "Sound off"}
            @click=${() => {
			this.toggleSound();
		}}
          >
            ${i(this.muted ? "soundOff" : "sound")}
          </button>
          <button
            class="corner-button"
            aria-label=${this._full ? "Exit full screen" : "Full screen"}
            title=${this._full ? "Exit full screen" : "Full screen"}
            @click=${() => {
			this.toggleFull();
		}}
          >
            ${i(this._full ? "exitFull" : "enterFull")}
          </button>
        </div>
      </div>
      ${n ? e`<div class="zoom-pill" role="status">
            ${ae(this._zoom.zoom)}
            <button
              aria-label="Reset zoom"
              title="Reset zoom"
              @click=${() => {
			this._zoom.reset();
		}}
            >
              Reset
            </button>
          </div>` : r}
      ${t ? e`<div class="note" role="status">${pt(t)}</div>` : r}
    </div>`;
	}
	static styles = [
		m,
		d,
		oe,
		n`
      :host {
        display: block;
        container-type: inline-size;
      }
      /* Full screen: the browser's (its own styles fill the screen), or the window from the top layer. */
      :host(:popover-open) {
        position: fixed !important;
        inset: 0 !important;
        width: 100% !important;
        max-width: none !important;
        height: 100% !important;
        margin: 0 !important;
        padding: 0 !important;
        border: 0 !important;
        background: var(--rv-board);
      }
      :host(:fullscreen) .frame,
      :host(:popover-open) .frame {
        height: 100%;
        aspect-ratio: auto;
      }
      .frame {
        position: relative;
        width: 100%;
        aspect-ratio: 16 / 9;
        background: var(--rv-board);
        color: var(--rv-on-board);
        overflow: hidden;
        /* A pinch is ours (zoom); a one-finger scroll stays the page's. */
        touch-action: pan-x pan-y;
        cursor: pointer;
      }
      .frame:focus-visible {
        outline: 2px solid var(--rv-on-board);
        outline-offset: -4px;
      }
      /* Zoomed: a finger or the pointer moves the picture. */
      .frame.zoomed {
        touch-action: none;
        cursor: grab;
      }
      .frame.quiet {
        cursor: none;
      }
      .zoom {
        position: absolute;
        inset: 0;
      }
      video,
      .poster {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        object-fit: contain;
      }
      video {
        background: var(--rv-board);
      }
      /* The video on screen fades in over the event's picture at its first frame. */
      video.active {
        opacity: 0;
        transition: opacity 0.3s;
      }
      video.active.shown {
        opacity: 1;
      }
      /* The hidden buffer stays laid out (some browsers do not load hidden video). */
      video.hidden {
        opacity: 0;
        pointer-events: none;
      }
      /* The chrome: number, state, name and buttons, as a live tile has them. */
      .chrome {
        transition: opacity 0.3s;
      }
      .quiet .chrome {
        opacity: 0;
      }
      .num {
        position: absolute;
        top: 8px;
        left: 8px;
        z-index: 2;
        pointer-events: none;
      }
      .state {
        position: absolute;
        top: 8px;
        right: 8px;
        z-index: 2;
        pointer-events: none;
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
        padding-right: 96px;
      }
      .buttons {
        position: absolute;
        right: 6px;
        bottom: 6px;
        z-index: 2;
        display: flex;
        gap: 8px;
      }
      /* Idle: the chosen event's picture, what it is, and Play. */
      .idle {
        position: absolute;
        inset: 0;
        z-index: 1;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 14px;
        pointer-events: none;
      }
      .big-play {
        width: 56px;
        height: 44px;
        min-height: 0;
        padding: 0;
        display: grid;
        place-items: center;
        border: none;
        border-radius: 2px;
        background: var(--rv-on-board);
        color: var(--rv-board);
        pointer-events: auto;
      }
      .big-play:hover:not(:disabled) {
        background: var(--rv-on-board);
        opacity: 0.88;
      }
      .big-play:focus-visible {
        outline: 2px solid var(--rv-on-board);
        outline-offset: 3px;
      }
      .big-play svg {
        width: 26px;
        height: 26px;
      }
      .caption {
        margin: 0;
        padding: 3px 8px;
        background: var(--rv-board-veil);
        font-family: var(--rv-font-cond);
        font-size: 17px;
        font-weight: 600;
        font-variant-numeric: tabular-nums;
      }
      /* What the player waits for (the recorder's download): two lines, as a tile says it. */
      .note {
        position: absolute;
        left: 50%;
        top: 50%;
        z-index: 2;
        transform: translate(-50%, -50%);
        max-width: calc(100% - 40px);
        display: flex;
        flex-direction: column;
        gap: 4px;
        padding: 8px 14px;
        background: var(--rv-board-scrim);
        text-align: center;
        pointer-events: none;
      }
      .note .what {
        font-family: var(--rv-font-cond);
        font-size: 17px;
        font-weight: 600;
      }
      .note .small {
        color: var(--rv-on-board-muted);
        font-size: 13px;
        font-variant-numeric: tabular-nums;
      }
      .empty {
        position: absolute;
        inset: 0;
        margin: 0;
        display: grid;
        place-items: center;
        padding: 20px;
        color: var(--rv-on-board-muted);
        font-size: 15px;
        text-align: center;
        pointer-events: none;
      }
      /* What a scrub shows over the video (rv-scrub-picture): over the
         zoomed layer, not in it, its picture zoomed by ZOOM_VAR and its time not. */
      ::slotted([slot="over"]) {
        position: absolute;
        inset: 0;
      }
      @container (max-width: 600px) {
        .corner-button {
          width: 44px;
          height: 44px;
          padding: 11px;
        }
        .label {
          padding-right: 108px;
        }
      }
      @media (prefers-reduced-motion: reduce) {
        video.active,
        .chrome {
          transition: none;
        }
      }
    `
	];
};
function pt(t) {
	let n = t.indexOf(": ");
	return n < 0 ? e`<span class="what">${t}</span>` : e`<span class="what">${t.slice(0, n)}</span><span class="small">${t.slice(n + 2)}</span>`;
}
customElements.get("rv-player") || customElements.define("rv-player", ft);
//#endregion
//#region src/playback/scrub-client.ts
var A = (e) => "data" in e, mt = 1;
function ht(e, t) {
	let n = new DataView(e).getUint32(0), r = JSON.parse(new TextDecoder().decode(new Uint8Array(e, 4, n))), i = 4 + n;
	return {
		seq: r.seq,
		at: r.at,
		time: r.time,
		source: r.source,
		kind: r.kind,
		codec: r.codec,
		init: new Uint8Array(e, i, r.init),
		data: new Uint8Array(e, i + r.init, r.data),
		serverMs: r.timing?.ms,
		ms: t,
		...typeof r.interval == "number" ? { interval: r.interval } : {}
	};
}
var gt = 5e3, _t = class {
	_socket;
	_now;
	_seq = 0;
	_waiting;
	_closed = !1;
	_ready;
	constructor(e, t = () => performance.now()) {
		this._socket = e, this._now = t, e.binaryType = "arraybuffer", this._ready = new Promise((t, n) => {
			e.onopen = () => {
				t();
			}, e.onerror = () => {
				n(/* @__PURE__ */ Error("the scrub session could not open"));
			};
		}), e.onmessage = (e) => {
			this._message(e.data);
		}, e.onclose = () => {
			this._closed = !0, this._settle({ error: "the scrub session closed" });
		};
	}
	ready(e = 1e4) {
		let t, n = new Promise((n, r) => {
			t = setTimeout(() => {
				r(/* @__PURE__ */ Error("the scrub session did not open in time"));
			}, e);
		});
		return Promise.race([this._ready, n]).finally(() => {
			clearTimeout(t);
		});
	}
	async ask(e, t = gt) {
		let n = Math.round(e);
		await this._ready;
		let r = this._now();
		if (this._closed || this._socket.readyState !== mt) return {
			at: n,
			error: "the scrub session closed",
			ms: 0
		};
		this._settle({
			error: "a newer moment was asked",
			superseded: !0
		}), this._seq += 1;
		let i = this._seq, a = new Promise((e) => {
			let a = setTimeout(() => {
				this._waiting?.seq === i && this._settle({ error: "no answer in time" });
			}, t);
			this._waiting = {
				seq: i,
				at: n,
				began: r,
				resolve: e,
				timer: a
			};
		});
		return this._socket.send(JSON.stringify({
			seq: i,
			at: n
		})), a;
	}
	close() {
		this._closed = !0, this._settle({ error: "the scrub session closed" }), this._socket.close();
	}
	_settle(e) {
		let t = this._take();
		t?.resolve({
			at: t.at,
			ms: this._now() - t.began,
			...e
		});
	}
	_take() {
		let e = this._waiting;
		return this._waiting = void 0, clearTimeout(e?.timer), e;
	}
	_message(e) {
		let t = this._waiting;
		if (!t) return;
		let n = this._now() - t.began;
		if (e instanceof ArrayBuffer) {
			let { seq: r, ...i } = ht(e, n);
			if (r !== t.seq) return;
			this._take(), t.resolve(i);
			return;
		}
		if (typeof e != "string") return;
		let r;
		try {
			r = JSON.parse(e);
		} catch {
			return;
		}
		r.seq === t.seq && (this._take(), t.resolve({
			at: t.at,
			error: r.error ?? "no picture",
			ms: n
		}));
	}
}, vt = 6e4, yt = class {
	_options;
	_session;
	_pending;
	_asking = !1;
	_active = !1;
	_idle;
	_failed = !1;
	counts = {
		asked: 0,
		shown: 0,
		missed: 0
	};
	constructor(e) {
		this._options = e;
	}
	get unavailable() {
		return this._failed;
	}
	move(e) {
		this._failed || (this._active = !0, this._pending = e, clearTimeout(this._idle), this._asking || this._pump());
	}
	end() {
		this._active = !1, this._pending = void 0, this._armIdle();
	}
	close() {
		this.end(), clearTimeout(this._idle);
		let e = this._session;
		this._session = void 0, this._failed = !1, e?.then((e) => {
			e.close();
		}).catch(() => void 0);
	}
	async _pump() {
		this._asking = !0;
		try {
			for (; this._pending !== void 0;) {
				let e = this._pending;
				this._pending = void 0;
				let t;
				try {
					t = await this._client();
				} catch {
					this._failed = !0, this._session = void 0;
					return;
				}
				this.counts.asked += 1;
				let n = await t.ask(e);
				A(n) ? this._active && (this.counts.shown += 1, this._options.show(n)) : (this.counts.missed += 1, this._options.miss?.(n), n.error === "the scrub session closed" && (this._session = void 0));
			}
		} finally {
			this._asking = !1, this._armIdle();
		}
	}
	_client() {
		return this._session ??= this._options.open().then(async (e) => (await e.ready(), e)), this._session;
	}
	_armIdle() {
		clearTimeout(this._idle), !this._asking && this._session && (this._idle = setTimeout(() => {
			if (this._active || this._asking) return;
			let e = this._session;
			this._session = void 0, e?.then((e) => {
				e.close();
			}).catch(() => void 0);
		}, vt));
	}
}, bt = 65536;
function* j(e, t, n) {
	let r = new DataView(e.buffer, e.byteOffset, e.byteLength), i = t;
	for (; i + 8 <= n;) {
		let t = r.getUint32(i), a = String.fromCharCode(e[i + 4] ?? 0, e[i + 5] ?? 0, e[i + 6] ?? 0, e[i + 7] ?? 0), o = i + 8;
		if (t === 1) {
			if (i + 16 > n) return;
			t = Number(r.getBigUint64(i + 8)), o = i + 16;
		} else t === 0 && (t = n - i);
		if (t < o - i || i + t > n) return;
		yield {
			type: a,
			start: i,
			body: o,
			end: i + t
		}, i += t;
	}
}
function M(e, t, n, r = 0) {
	for (let i of j(e, t.body + r, t.end)) if (i.type === n) return i;
}
function N(e, t, ...n) {
	let r = t;
	for (let t of n) {
		if (!r) return;
		r = M(e, r, t);
	}
	return r;
}
function xt(e) {
	let t = new DataView(e.buffer, e.byteOffset, e.byteLength), n = [...j(e, 0, e.length)].find((e) => e.type === "moov");
	if (n) for (let r of j(e, n.body, n.end)) {
		if (r.type !== "trak") continue;
		let i = N(e, r, "mdia", "hdlr");
		if (!i || String.fromCharCode(...e.subarray(i.body + 8, i.body + 12)) !== "vide") continue;
		let a = M(e, r, "tkhd"), o = N(e, r, "mdia", "mdhd"), s = N(e, r, "mdia", "minf", "stbl", "stsd");
		if (!a || !o || !s) continue;
		let c = t.getUint32(a.body + (e[a.body] === 1 ? 20 : 12)), l = t.getUint32(o.body + (e[o.body] === 1 ? 20 : 12)), u;
		for (let t of j(e, s.body + 8, s.end)) {
			u = t;
			break;
		}
		if (!u) continue;
		let d = [...j(e, u.body + 78, u.end)].find((e) => e.type === "avcC" || e.type === "hvcC"), f = {
			trackId: c,
			timescale: l,
			entry: u.type,
			description: d ? e.slice(d.body, d.end) : void 0,
			width: t.getUint16(u.body + 24),
			height: t.getUint16(u.body + 26),
			defaultDuration: 0,
			defaultSize: 0,
			defaultFlags: 0
		}, p = M(e, n, "mvex");
		for (let n of p ? j(e, p.body, p.end) : []) n.type === "trex" && t.getUint32(n.body + 4) === c && (f.defaultDuration = t.getUint32(n.body + 12), f.defaultSize = t.getUint32(n.body + 16), f.defaultFlags = t.getUint32(n.body + 20));
		return f;
	}
}
function St(e, t) {
	let n = new DataView(e.buffer, e.byteOffset, e.byteLength), r = [];
	for (let i of j(e, 0, e.length)) if (i.type === "moof") for (let a of j(e, i.body, i.end)) {
		if (a.type !== "traf") continue;
		let o = M(e, a, "tfhd");
		if (!o || n.getUint32(o.body + 4) !== t.trackId) continue;
		let s = n.getUint32(o.body) & 16777215;
		if (s & 1) continue;
		let c = o.body + 8;
		s & 2 && (c += 4);
		let l = t.defaultDuration, u = t.defaultSize, d = t.defaultFlags;
		s & 8 && (l = n.getUint32((c += 4) - 4)), s & 16 && (u = n.getUint32((c += 4) - 4)), s & 32 && (d = n.getUint32(c));
		let f = M(e, a, "tfdt"), p = f ? e[f.body] === 1 ? Number(n.getBigUint64(f.body + 4)) : n.getUint32(f.body + 4) : 0, m = i.start;
		for (let o of j(e, a.body, a.end)) {
			if (o.type !== "trun") continue;
			let a = n.getUint32(o.body) & 16777215, s = n.getUint32(o.body + 4), c = o.body + 8;
			a & 1 && (m = i.start + n.getInt32((c += 4) - 4));
			let f;
			a & 4 && (f = n.getUint32((c += 4) - 4));
			for (let i = 0; i < s; i += 1) {
				let o = a & 256 ? n.getUint32((c += 4) - 4) : l, s = a & 512 ? n.getUint32((c += 4) - 4) : u, h = a & 1024 ? n.getUint32((c += 4) - 4) : d;
				a & 2048 && (c += 4), i === 0 && f !== void 0 && (h = f), !(h & bt) && m + s <= e.length && r.push({
					timeS: p / t.timescale,
					data: e.subarray(m, m + s)
				}), m += s, p += o;
			}
		}
	}
	return r;
}
function Ct(e) {
	return (/codecs="([^"]*)"/.exec(e)?.[1] ?? "").split(",").map((e) => e.trim()).find((e) => /^(avc|hev|hvc)/.test(e));
}
var wt = 3e3;
function Tt() {
	let e = window;
	return {
		VideoDecoder: typeof e.VideoDecoder == "function" ? e.VideoDecoder : void 0,
		EncodedVideoChunk: e.EncodedVideoChunk
	};
}
function Et() {
	let e = window, t = document.createElement("canvas"), n = t.getContext("2d");
	return {
		VideoDecoder: typeof e.VideoDecoder == "function" ? e.VideoDecoder : void 0,
		EncodedVideoChunk: e.EncodedVideoChunk,
		draw: n ? (e) => {
			t.width = e.displayWidth, t.height = e.displayHeight, n.drawImage(e, 0, 0);
		} : void 0,
		now: () => performance.now()
	};
}
async function Dt(e, t, n, r = Et()) {
	let i = {
		available: r.VideoDecoder !== void 0,
		decodeMs: [],
		drawMs: []
	}, a = r.VideoDecoder;
	if (!a) return i;
	let o = {
		codec: e,
		codedWidth: t.width,
		codedHeight: t.height,
		optimizeForLatency: !0,
		...t.description ? { description: t.description } : {}
	};
	try {
		i.supported = (await a.isConfigSupported(o)).supported === !0;
	} catch (e) {
		i.supported = !1, i.error = String(e);
	}
	if (!i.supported) return i;
	let s, c = new a({
		output: (e) => {
			s ? s.resolve({
				frame: e,
				at: r.now()
			}) : e.close();
		},
		error: (e) => s?.reject(e)
	});
	try {
		c.configure(o);
		for (let e of n.slice(0, 12)) {
			let t, n = new Promise((e, n) => {
				s = {
					resolve: e,
					reject: n
				}, t = setTimeout(() => {
					n(/* @__PURE__ */ Error(`no frame within ${String(wt)} ms`));
				}, wt);
			}), a = r.now();
			c.decode(new r.EncodedVideoChunk({
				type: "key",
				timestamp: Math.round(e.timeS * 1e6),
				data: e.data
			}));
			let [{ frame: o, at: l }] = await Promise.all([n, c.flush()]).finally(() => {
				clearTimeout(t), s = void 0;
			});
			if (i.decodeMs.push(l - a), i.width = o.displayWidth, i.height = o.displayHeight, r.draw) {
				let e = r.now();
				r.draw(o), i.drawMs.push(r.now() - e);
			}
			o.close();
		}
	} catch (e) {
		i.error = e instanceof Error ? e.message : String(e);
	} finally {
		try {
			c.close();
		} catch {}
	}
	return i;
}
var P = (e) => `${e.toFixed(1)} ms`;
function F(e) {
	if (!e.length) return;
	let t = [...e].sort((e, t) => e - t), n = Math.floor(t.length / 2);
	return t.length % 2 ? t[n] : ((t[n - 1] ?? 0) + (t[n] ?? 0)) / 2;
}
var I = (e) => `${String(Math.round(e / 1024))} KB`;
function Ot(e, t, n, r, i) {
	let a = r.map((e) => e.data.length), o = F(r.slice(1).map((e, t) => e.timeS - (r[t]?.timeS ?? e.timeS)).filter((e) => e > 0)), s = r.length > 1 ? (r.at(-1)?.timeS ?? 0) - (r[0]?.timeS ?? 0) : 0, c = `${e} ${t} ${String(n.width)}×${String(n.height)}: ${String(r.length)} key frame${r.length === 1 ? "" : "s"}` + (r.length > 1 ? ` in ${s.toFixed(1)} s of media, every ${(o ?? 0).toFixed(1)} s` : "") + (a.length ? `, ${I(Math.min(...a))}–${I(Math.max(...a))} (median ${I(F(a) ?? 0)})` : "");
	if (!i.available) return {
		text: `${c} · VideoDecoder absent: a scrub would decode through a hidden MSE video here`,
		short: `${e}: no VideoDecoder`,
		decodeMs: void 0
	};
	if (!i.supported) return {
		text: `${c} · VideoDecoder does not decode ${t}${i.error ? ` (${i.error})` : ""}`,
		short: `${e}: VideoDecoder refuses ${t}`,
		decodeMs: void 0
	};
	let [l, ...u] = i.decodeMs, d = F(u.length ? u : i.decodeMs), f = F(i.drawMs), p = d !== void 0 && d <= 30;
	return {
		text: `${c} · ${d === void 0 ? `VideoDecoder decoded none${i.error ? ` (${i.error})` : ""}` : `VideoDecoder: one in ${P(d)} (median of ${String(u.length || i.decodeMs.length)}${u.length ? `; the first ${P(l)}` : ""})` + (f === void 0 ? "" : `, drawn on a canvas in ${P(f)}`) + (i.width ? ` at ${String(i.width)}×${String(i.height ?? 0)}` : "") + (i.error ? ` · then failed: ${i.error}` : "") + ` · gate 30 ms: ${p ? "passes" : "fails"}`}`,
		short: d === void 0 ? `${e}: none decoded` : `${e} ${P(d)} to decode (VideoDecoder)${o ? `, every ${o.toFixed(1)} s` : ""}`,
		decodeMs: d
	};
}
//#endregion
//#region src/playback/scrub-paint.ts
var L = 2e3;
function kt(e) {
	if (e.kind !== "fmp4" || !e.codec) return;
	let t = xt(e.init), n = t ? St(e.data, t)[0] : void 0;
	if (t && n) return {
		track: t,
		codec: e.codec,
		data: n.data,
		timeS: n.timeS
	};
}
var At = class {
	_codecs;
	_decoder;
	_config = "";
	_waiting;
	constructor(e = Tt()) {
		this._codecs = e;
	}
	get available() {
		return this._codecs.VideoDecoder !== void 0;
	}
	async paint(e, t) {
		let n = kt(e), r = this._codecs.VideoDecoder;
		if (!n || !r) return !1;
		let i = n.track.description, a = `${n.codec}|${String(n.track.width)}x${String(n.track.height)}|${i ? [...i].join(",") : ""}`;
		try {
			if (!this._decoder || a !== this._config) {
				this.close(), this._config = a;
				let e = new r({
					output: (e) => {
						let t = this._waiting;
						this._waiting = void 0, t ? t.resolve(e) : e.close();
					},
					error: (t) => {
						this._waiting?.reject(t), this._decoder === e && (this._decoder = void 0, this._config = "");
					}
				});
				this._decoder = e, e.configure({
					codec: n.codec,
					codedWidth: n.track.width,
					codedHeight: n.track.height,
					optimizeForLatency: !0,
					...i ? { description: i } : {}
				});
			}
			let e = this._decoder, o, s = new Promise((e, t) => {
				this._waiting = {
					resolve: e,
					reject: t
				}, o = setTimeout(() => {
					t(/* @__PURE__ */ Error("no frame in time"));
				}, L);
			});
			e.decode(new this._codecs.EncodedVideoChunk({
				type: "key",
				timestamp: Math.round(n.timeS * 1e6),
				data: n.data
			}));
			let c = e.flush().catch(() => void 0), l;
			try {
				l = await s;
			} finally {
				clearTimeout(o), this._waiting = void 0;
			}
			try {
				t(l);
			} finally {
				l.close();
			}
			return await c, !0;
		} catch {
			return this.close(), !1;
		}
	}
	close() {
		try {
			this._decoder?.close();
		} catch {}
		this._decoder = void 0, this._config = "";
	}
};
function jt() {
	let e = window, t = e.ManagedMediaSource ?? e.MediaSource;
	return typeof t == "function" ? t : void 0;
}
function Mt(e, t, n) {
	return new Promise((r) => {
		let i = setTimeout(() => {
			e.removeEventListener(t, a), r(!1);
		}, n), a = () => {
			clearTimeout(i), e.removeEventListener(t, a), r(!0);
		};
		e.addEventListener(t, a);
	});
}
function R(e) {
	let t = e.error;
	return t ? ` (video error ${String(t.code)}${t.message ? `: ${t.message}` : ""})` : "";
}
async function z(e, t, n, r) {
	let i = { refused: !1 }, a = () => {
		i.refused = !0;
	};
	e.addEventListener("error", a, { once: !0 });
	let o = Mt(e, "updateend", L);
	try {
		r();
	} catch (r) {
		throw e.removeEventListener("error", a), Error(`${n} was refused: ${r instanceof Error ? r.message : String(r)}${R(t)}`, { cause: r });
	}
	let s = await o;
	if (e.removeEventListener("error", a), i.refused) throw Error(`${n} was refused${R(t)}`);
	if (!s) throw Error(`${n} was not taken within ${String(L / 1e3)} s${R(t)}`);
}
function Nt(e, t, n) {
	return new Promise((r) => {
		let i = () => !e.seeking && e.readyState >= 2 && Math.abs(e.currentTime - t) < .05, a = (t) => {
			clearTimeout(s), clearInterval(c), e.removeEventListener("seeked", o), r(t);
		}, o = () => {
			a(!0);
		}, s = setTimeout(() => {
			a(i());
		}, n), c = setInterval(() => {
			i() && a(!0);
		}, 50);
		e.addEventListener("seeked", o);
	});
}
var Pt = class {
	_ctor;
	_source;
	_buffer;
	_codec = "";
	_init;
	_url;
	_failure;
	constructor(e = jt()) {
		this._ctor = e;
	}
	get available() {
		return this._ctor !== void 0;
	}
	get lastFailure() {
		return this._failure;
	}
	async paint(e, t) {
		let n = kt(e), r = this._ctor;
		if (!r) return !1;
		if (!n) return this._failure = "the picture has no key frame this browser can read", !1;
		try {
			if (!this._buffer || n.codec !== this._codec) {
				this.close(t);
				let e = new r();
				this._source = e, t.disableRemotePlayback = !0, this._url = URL.createObjectURL(e);
				let i = Mt(e, "sourceopen", L);
				if (t.src = this._url, !await i) throw Error(`the source did not open${R(t)}`);
				try {
					this._buffer = e.addSourceBuffer(`video/mp4; codecs="${n.codec}"`);
				} catch (e) {
					throw Error(`${n.codec} was refused: ${e instanceof Error ? e.message : String(e)}`, { cause: e });
				}
				this._codec = n.codec, this._init = void 0;
			}
			let i = this._buffer;
			i.buffered.length && await z(i, t, "the removal of the last picture", () => {
				i.remove(0, Infinity);
			}), (!this._init || !Ft(this._init, e.init)) && (await z(i, t, "the init segment", () => {
				i.appendBuffer(e.init);
			}), this._init = e.init), await z(i, t, "the picture", () => {
				i.appendBuffer(e.data);
			});
			let a = this._end(), o = n.timeS + .001, s = Nt(t, o, L);
			if (t.currentTime = o, !await s) {
				let e = Array.from({ length: i.buffered.length }, (e, t) => `${i.buffered.start(t).toFixed(2)}–${i.buffered.end(t).toFixed(2)} s`).join(", ");
				throw Error(`the video did not show it within ${String(L / 1e3)} s (ready state ${String(t.readyState)}, at ${t.currentTime.toFixed(2)} s for ${o.toFixed(2)} s, buffered ${e || "nothing"})${a}${R(t)}`);
			}
			return this._failure = void 0, !0;
		} catch (e) {
			return this._failure = e instanceof Error ? e.message : String(e), this.close(t), !1;
		}
	}
	_end() {
		let e = this._source;
		if (e?.readyState !== "open") return `; its stream was ${e?.readyState ?? "gone"}, not ended`;
		try {
			return e.endOfStream(), "";
		} catch (e) {
			return `; its stream could not be ended: ${e instanceof Error ? e.message : String(e)}`;
		}
	}
	close(e) {
		e && this._url && (e.removeAttribute("src"), e.load()), this._url && URL.revokeObjectURL(this._url), this._url = void 0, this._source = void 0, this._buffer = void 0, this._codec = "", this._init = void 0;
	}
};
function Ft(e, t) {
	if (e.length !== t.length) return !1;
	for (let n = 0; n < e.length; n += 1) if (e[n] !== t[n]) return !1;
	return !0;
}
function It(e, t, n) {
	return t !== void 0 && Math.abs(t - e) > (n ?? 4e3) + 500;
}
var Lt = class extends t {
	static properties = {
		picture: { attribute: !1 },
		pointer: { attribute: !1 },
		timeZone: { attribute: !1 },
		_shown: { state: !0 },
		_jpeg: { state: !0 }
	};
	codecs = new At();
	mse = new Pt();
	_painting = !1;
	_next;
	constructor() {
		super(), this._shown = void 0;
	}
	get canShow() {
		return this.codecs.available || this.mse.available;
	}
	get path() {
		if (this.codecs.available) return { how: "WebCodecs" };
		if (this.mse.available) {
			let e = this.mse.lastFailure;
			return {
				how: "MSE",
				why: window.isSecureContext ? "this browser has no VideoDecoder" : "no VideoDecoder: WebCodecs needs a secure page (HTTPS), and this one is plain HTTP",
				...e ? { failure: e } : {}
			};
		}
		return {
			how: "none",
			why: "this browser has neither WebCodecs nor MSE"
		};
	}
	get showing() {
		return this.picture !== void 0 && this._shown !== void 0;
	}
	get paintFailure() {
		return this.codecs.available ? void 0 : this.mse.lastFailure;
	}
	get shown() {
		return this.picture === void 0 ? void 0 : this._shown;
	}
	disconnectedCallback() {
		super.disconnectedCallback(), this.codecs.close(), this.mse.close(this._video ?? void 0), this._revoke();
	}
	updated(e) {
		if (!e.has("picture")) return;
		let t = this.picture;
		t ? (this._next = t, this._painting || this._paintNext()) : (this._next = void 0, this._shown = void 0);
	}
	get _canvas() {
		return this.renderRoot.querySelector("canvas");
	}
	get _video() {
		return this.renderRoot.querySelector("video");
	}
	async _paintNext() {
		this._painting = !0;
		try {
			for (; this._next;) {
				let e = this._next;
				this._next = void 0, await this._paint(e);
			}
		} finally {
			this._painting = !1;
		}
	}
	async _paint(e) {
		let t = performance.now();
		if (e.kind === "jpeg") {
			this._revoke(), this._jpeg = URL.createObjectURL(new Blob([e.data], { type: "image/jpeg" })), this._show(e, "jpeg", t);
			return;
		}
		if (this.codecs.available) {
			await this.codecs.paint(e, (e) => {
				this._draw(e);
			}) && this.picture && this._show(e, "canvas", t);
			return;
		}
		let n = this._video;
		n && this.mse.available && await this.mse.paint(e, n) && this.picture && this._show(e, "video", t);
	}
	_show(e, t, n) {
		this._shown = Rt(e, t);
		let r = {
			time: e.time,
			at: e.at,
			source: e.source,
			how: t,
			ms: e.ms,
			paintMs: performance.now() - n,
			...e.interval === void 0 ? {} : { interval: e.interval }
		};
		this.dispatchEvent(new CustomEvent("rv-scrub-painted", {
			detail: r,
			bubbles: !0,
			composed: !0
		}));
	}
	_draw(e) {
		let t = this._canvas, n = t?.getContext("2d");
		t && n && ((t.width !== e.displayWidth || t.height !== e.displayHeight) && (t.width = e.displayWidth, t.height = e.displayHeight), n.drawImage(e, 0, 0));
	}
	_revoke() {
		this._jpeg && URL.revokeObjectURL(this._jpeg), this._jpeg = void 0;
	}
	render() {
		let t = this.picture ? this._shown : void 0, n = t && It(t.time, this.pointer, t.interval);
		return e`<div class="frame ${t ? "on" : ""} ${n ? "late" : ""}" aria-hidden="true">
      <canvas class=${t?.how === "canvas" ? "on" : ""}></canvas>
      <video class=${t?.how === "video" ? "on" : ""} muted playsinline></video>
      ${t?.how === "jpeg" && this._jpeg ? e`<img class="on" src=${this._jpeg} alt="" />` : r}
      ${t ? e`<span class="time">${v(t.time, this.timeZone, !0)}</span>` : r}
    </div>`;
	}
	static styles = n`
    :host {
      display: block;
      pointer-events: none;
    }
    .frame {
      position: absolute;
      inset: 0;
      visibility: hidden;
      background: var(--rv-board);
    }
    .frame.on {
      visibility: visible;
    }
    canvas,
    video,
    img {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      object-fit: contain;
      visibility: hidden;
      /* Zoomed as the player's picture is (ZOOM_VAR); its time is not. */
      transform: var(--rv-zoom-transform, none);
      transform-origin: 0 0;
    }
    canvas.on,
    video.on,
    img.on {
      visibility: visible;
    }
    /*
     * The MSE painter's video stays rendered, only transparent, until it shows
     * a picture: a browser may leave a hidden video's seek undone.
     */
    video {
      visibility: visible;
      opacity: 0;
    }
    video.on {
      opacity: 1;
    }
    .frame.late canvas,
    .frame.late video,
    .frame.late img {
      opacity: 0.6;
    }
    /* Beside the camera's number, as the player's state label is drawn. */
    .time {
      position: absolute;
      left: 42px;
      top: 8px;
      padding: 3px 8px;
      background: var(--rv-board-veil);
      color: var(--rv-on-board);
      font-family: var(--rv-font-cond);
      font-size: 15px;
      font-weight: 600;
      line-height: 20px;
      font-variant-numeric: tabular-nums;
    }
  `;
};
function Rt(e, t) {
	return {
		time: e.time,
		how: t,
		...e.interval === void 0 ? {} : { interval: e.interval }
	};
}
customElements.get("rv-scrub-picture") || customElements.define("rv-scrub-picture", Lt);
//#endregion
//#region src/playback/thumb-loader.ts
var zt = class {
	_concurrency;
	_create;
	_queue = [];
	_active = /* @__PURE__ */ new Set();
	_paused = !1;
	constructor(e = 2, t = () => new Image()) {
		this._concurrency = e, this._create = t;
	}
	load(e) {
		return new Promise((t) => {
			this._queue.push({
				url: e,
				resolve: t
			}), this._pump();
		});
	}
	pause() {
		this._paused = !0;
	}
	resume() {
		this._paused = !1, this._pump();
	}
	clear() {
		for (let e of this._queue.splice(0)) e.resolve(!1);
		for (let { job: e, image: t } of this._active) t.onload = t.onerror = null, t.src = "", e.resolve(!1);
		this._active.clear();
	}
	get pending() {
		return this._queue.length + this._active.size;
	}
	_pump() {
		for (; !this._paused && this._active.size < this._concurrency;) {
			let e = this._queue.shift();
			if (!e) return;
			let t = this._create(), n = {
				job: e,
				image: t
			}, r = (t) => {
				this._active.delete(n) && (e.resolve(t), this._pump());
			};
			t.onload = () => {
				r(!0);
			}, t.onerror = () => {
				r(!1);
			}, this._active.add(n), t.src = e.url;
		}
	}
}, Bt = 4, Vt = 24, Ht = .01, B = 76, Ut = 3e3, V = 18, Wt = 22, Gt = 26, Kt = 52, qt = 16, Jt = [
	1e4,
	3e4,
	D,
	5 * D,
	10 * D,
	15 * D,
	30 * D,
	60 * D
];
function Yt(e) {
	return Jt.find((t) => t >= e / 48) ?? 36e5;
}
var Xt = class extends t {
	static properties = {
		day: { attribute: !1 },
		events: { attribute: !1 },
		view: { attribute: !1 },
		cursor: { attribute: !1 },
		timeZone: { attribute: !1 },
		centred: { type: Boolean },
		_keyTime: { state: !0 },
		_held: { state: !0 }
	};
	_heldTimer;
	_width = 0;
	_observed = 0;
	_resize;
	_drag;
	_pointers = /* @__PURE__ */ new Map();
	_pinch;
	_pinched = !1;
	_hoverTimer;
	_keySeek;
	constructor() {
		super(), this.events = [], this.view = {
			start: 0,
			span: E[0] ?? 864e5
		}, this.centred = !1;
	}
	connectedCallback() {
		super.connectedCallback(), typeof ResizeObserver < "u" && (this._resize = new ResizeObserver((e) => {
			let t = e.at(-1)?.contentRect.width;
			this._observed = t ? Math.max(1, Math.round(t)) : 0, this._draw();
		}), this._resize.observe(this));
	}
	disconnectedCallback() {
		super.disconnectedCallback(), this._resize?.disconnect(), clearTimeout(this._hoverTimer), clearTimeout(this._keySeek), clearTimeout(this._heldTimer);
	}
	get _canvas() {
		return this.renderRoot.querySelector("canvas");
	}
	get _bounds() {
		let e = this.day;
		return e ? {
			start: e.start,
			end: e.end
		} : {
			start: this.view.start,
			end: this.view.start + this.view.span
		};
	}
	timeAt(e) {
		return je(e, this._shown, this._width || 1);
	}
	get _shown() {
		return this.centred ? {
			start: this._centre - this.view.span / 2,
			span: this.view.span
		} : this.view;
	}
	get _centre() {
		return this._drag?.time ?? this._keyTime ?? this._held ?? this.cursor ?? this.view.start + this.view.span / 2;
	}
	_within(e) {
		let { start: t, end: n } = this._bounds, r = this.day?.now ?? n;
		return Math.min(Math.max(e, t), r > t ? Math.min(n, r) : n);
	}
	willUpdate(e) {
		e.has("cursor") && this._held !== void 0 && this._dropHeld();
	}
	updated() {
		this._draw();
	}
	_hold(e) {
		this.centred && (this._held = e, clearTimeout(this._heldTimer), this._heldTimer = setTimeout(() => {
			this._held = void 0;
		}, Ut));
	}
	_dropHeld() {
		clearTimeout(this._heldTimer), this._held = void 0;
	}
	_emit(e, t) {
		this.dispatchEvent(new CustomEvent(e, {
			detail: t,
			bubbles: !0,
			composed: !0
		}));
	}
	_setView(e) {
		let t = O(e, this._bounds);
		(t.start !== this.view.start || t.span !== this.view.span) && (this.view = t, this._emit("rv-view-change", { view: t }));
	}
	zoom(e, t) {
		let n = T(this.view.span, e);
		if (n === void 0) return;
		if (this.centred) {
			this._setSpan(n);
			return;
		}
		let r = t ?? this.cursor ?? this.view.start + this.view.span / 2;
		this._setView(Ke(this.view, n, r, this._bounds));
	}
	_setSpan(e) {
		if (e === this.view.span) return;
		let t = {
			start: this._centre - e / 2,
			span: e
		};
		this.view = t, this._emit("rv-view-change", { view: t });
	}
	_span(e) {
		let t = E[E.length - 1] ?? 6e4, { start: n, end: r } = this._bounds;
		return Math.min(Math.max(e, t), Math.max(r - n, t));
	}
	pan(e) {
		this.centred ? this._keyTo(this._within(this._centre + e * this.view.span)) : this._setView({
			start: this.view.start + e * this.view.span,
			span: this.view.span
		});
	}
	_x(e) {
		let t = this._canvas?.getBoundingClientRect();
		return e.clientX - (t?.left ?? 0);
	}
	_onWheel(e) {
		if (e.preventDefault(), e.ctrlKey) {
			let t = this._span(this.view.span * Math.exp(e.deltaY * Ht));
			this.centred ? this._setSpan(t) : this._setView(Ke(this.view, t, this.timeAt(this._x(e)), this._bounds));
		} else if (e.shiftKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) {
			let t = e.shiftKey ? e.deltaY : e.deltaX;
			this.centred ? this._keyTo(this._within(this._centre + t * this.view.span / (this._width || 1))) : this.pan(Math.sign(t) * .25);
		} else e.deltaY !== 0 && this.zoom(e.deltaY < 0 ? 1 : -1, this.timeAt(this._x(e)));
	}
	_onPointerDown(e) {
		if (e.button !== 0) return;
		e.isPrimary && (this._pointers.clear(), this._pinch = void 0, this._pinched = !1);
		let t = this._x(e);
		this._pointers.set(e.pointerId, t), Zt(this._canvas, e.pointerId, !0), this._pointers.size === 2 ? this._startPinch() : this._pinched || this._pointers.size > 2 || (this._drag = {
			pointerId: e.pointerId,
			x: t,
			moved: !1,
			...this.centred ? { from: this._centre } : {}
		});
	}
	_twoFingers = {
		handleEvent: (e) => {
			("targetTouches" in e ? e.targetTouches.length : 2) >= 2 && e.cancelable && e.preventDefault();
		},
		passive: !1
	};
	_startPinch() {
		let e = this._drag;
		this._drag = void 0, e?.moved && e.time !== void 0 && this._seekNow(e.time), this._pinched = !0, this._endHover();
		let [t = 0, n = 0] = this._pointers.values();
		this._pinch = {
			span: this.view.span,
			dist: Math.abs(t - n),
			anchor: this.timeAt((t + n) / 2)
		};
	}
	_movePinch() {
		let e = this._pinch, t = [...this._pointers.values()];
		if (!e || t.length < 2) return;
		let [n = 0, r = 0] = t, i = Math.abs(n - r), a = e.dist >= Vt && i >= Vt ? this._span(e.span * e.dist / i) : this.view.span;
		if (this.centred) {
			this._setSpan(a);
			return;
		}
		let o = (n + r) / 2;
		this._setView({
			start: e.anchor - o / (this._width || 1) * a,
			span: a
		});
	}
	_onPointerMove(e) {
		let t = this._x(e);
		if (this._pointers.has(e.pointerId) && this._pointers.set(e.pointerId, t), this._pinch) {
			this._movePinch();
			return;
		}
		let n = this._drag;
		if (n && n.pointerId === e.pointerId) {
			if (Math.abs(t - n.x) > Bt && (n.moved = !0), n.moved) {
				if (n.from !== void 0) {
					let e = this._width || 1, r = this._within(n.from - (t - n.x) * this.view.span / e);
					n.time = r, this.requestUpdate(), this._emit("rv-scrub", { time: r }), this._scheduleHover(r, e / 2);
					return;
				}
				let e = this.timeAt(t);
				n.time = e, this._emit("rv-scrub", { time: e }), this._scheduleHover(e, t);
			}
		} else e.pointerType === "mouse" && this._scheduleHover(this.timeAt(t), t);
	}
	_onPointerUp(e) {
		if (this._pointers.delete(e.pointerId), Zt(this._canvas, e.pointerId, !1), this._pinched) {
			this._pinch = void 0, this._pointers.size || (this._pinched = !1);
			return;
		}
		let t = this._drag;
		if (!t || t.pointerId !== e.pointerId) return;
		this._drag = void 0;
		let n = t.from === void 0 ? this.timeAt(this._x(e)) : t.moved && t.time !== void 0 ? t.time : this._within(this.timeAt(this._x(e)));
		this._seekNow(n), e.pointerType !== "mouse" && this._endHover();
	}
	_onPointerCancel(e) {
		this._pointers.delete(e.pointerId), this._drag?.time !== void 0 && this.requestUpdate(), this._drag = void 0, this._pinch = void 0, this._pointers.size || (this._pinched = !1), this._endHover();
	}
	_scheduleHover(e, t) {
		clearTimeout(this._hoverTimer), this._hoverTimer = setTimeout(() => {
			this._emit("rv-hover", {
				time: e,
				x: t
			});
		}, 150);
	}
	_endHover() {
		clearTimeout(this._hoverTimer), this._emit("rv-hover-end", {});
	}
	_onKey(e) {
		let t = this.centred ? this._centre : this._keyTime ?? this.cursor ?? this.view.start + this.view.span / 2, n = Yt(this.view.span), { start: r, end: i } = this._bounds, a = {
			ArrowLeft: t - n,
			ArrowDown: t - n,
			ArrowRight: t + n,
			ArrowUp: t + n,
			PageDown: t - 6 * n,
			PageUp: t + 6 * n,
			Home: r,
			End: Math.min(i, this.day?.now ?? i)
		}, o = {
			Enter: () => {
				this._seekNow(t);
			},
			" ": () => {
				this._seekNow(t);
			},
			"+": () => {
				this.zoom(1);
			},
			"=": () => {
				this.zoom(1);
			},
			"-": () => {
				this.zoom(-1);
			}
		}, s = a[e.key], c = o[e.key];
		s === void 0 ? c && (e.preventDefault(), c()) : (e.preventDefault(), this._keyTo(Math.min(Math.max(s, r), i)));
	}
	_keyTo(e) {
		this._keyTime = e;
		let { start: t, span: n } = this.view, r = n * .1;
		!this.centred && (e < t + r || e > t + n - r) && this._setView({
			start: e - n / 2,
			span: n
		}), this._emit("rv-scrub", { time: e }), clearTimeout(this._keySeek), this._keySeek = setTimeout(() => {
			this._seekNow(e);
		}, 500);
	}
	_seekNow(e) {
		clearTimeout(this._keySeek), this._keyTime = void 0, this._hold(e), this._emit("rv-seek", { time: e });
	}
	_draw() {
		let e = this._canvas;
		if (!e) return;
		let t = this._observed || Math.max(1, Math.round(this.getBoundingClientRect().width || e.clientWidth || 300));
		this._width = t;
		let n = window.devicePixelRatio || 1;
		e.width !== t * n && (e.width = t * n, e.height = B * n);
		let r = e.getContext("2d");
		if (!r) return;
		r.setTransform(n, 0, 0, n, 0, 0);
		let i = getComputedStyle(this), a = (e, t) => i.getPropertyValue(e).trim() || t, o = a("--rv-text", "#111418"), s = a("--rv-muted", "#5d6370");
		r.clearRect(0, 0, t, B);
		let c = this._shown, l = (e) => Te(e, c, t);
		r.font = `500 12px ${a("--rv-font", "sans-serif")}`, r.textBaseline = "top", r.fillStyle = s, r.strokeStyle = a("--rv-rule", "#e0e0e0"), r.lineWidth = 1;
		let u = this.timeZone, d = ke(c, t) < D;
		for (let e of Ae(c, t, (e) => be(e, u))) {
			let n = Math.round(l(e)) + .5;
			r.beginPath(), r.moveTo(n, 14), r.lineTo(n, B), r.stroke();
			let i = v(e, u, d);
			n + 3 + r.measureText(i).width <= t && r.fillText(i, n + 3, 2);
		}
		let f = this.day;
		if (f && this.centred) {
			r.fillStyle = a("--rv-ground-2", "#f2f2f2");
			let e = Math.min(t, l(f.start));
			e > 0 && r.fillRect(0, V, e, 58);
			let n = Math.max(0, l(f.end));
			n < t && r.fillRect(n, V, t - n, 58);
		}
		if (f) {
			if (f.now < f.end) {
				r.fillStyle = a("--rv-ground-2", "#f2f2f2");
				let e = Math.max(0, l(f.now));
				r.fillRect(e, Wt, t - e, 54);
			}
			r.fillStyle = a("--rv-recording", "#1b2a6e");
			for (let e of Re(f.segments, c, t)) {
				let n = Math.max(0, l(e.start)), i = Math.min(t, l(e.end));
				r.fillRect(n, Wt, Math.max(1, i - n), Gt);
			}
			r.fillStyle = o;
			for (let e of this.events) {
				if (e.end < c.start || e.start > c.start + c.span) continue;
				let t = l(e.start), n = Math.max(3, l(e.end) - t);
				r.fillRect(t, Kt, n, qt);
			}
			f.now < f.end && f.now >= c.start && f.now <= c.start + c.span && (r.fillStyle = a("--rv-red", "#e10600"), r.fillRect(Math.round(l(f.now)) - 1, V, 2, 58));
		}
		let p = this.centred ? this._centre : this.cursor;
		if (p !== void 0) {
			let e = Math.round(l(p));
			r.fillStyle = o, r.fillRect(e - 1, V, 2, 58), r.beginPath(), r.moveTo(e - 6, 14), r.lineTo(e + 6, 14), r.lineTo(e, 21), r.closePath(), r.fill();
		}
	}
	render() {
		return e`<canvas
      role="slider"
      tabindex="0"
      aria-label="Recording timeline"
      aria-describedby="keys"
      aria-valuemin=${this.day?.start ?? 0}
      aria-valuemax=${this.day?.end ?? 0}
      aria-valuenow=${this.cursor ?? 0}
      aria-valuetext=${this._valueText()}
      @wheel=${(e) => {
			this._onWheel(e);
		}}
      @pointerdown=${(e) => {
			this._onPointerDown(e);
		}}
      @pointermove=${(e) => {
			this._onPointerMove(e);
		}}
      @pointerup=${(e) => {
			this._onPointerUp(e);
		}}
      @pointercancel=${(e) => {
			this._onPointerCancel(e);
		}}
      @pointerleave=${(e) => {
			!this._drag && e.pointerType === "mouse" && this._endHover();
		}}
      @touchstart=${this._twoFingers}
      @touchmove=${this._twoFingers}
      @gesturestart=${this._twoFingers}
      @keydown=${(e) => {
			this._onKey(e);
		}}
      @blur=${() => {
			this._keyTime = void 0;
		}}
    ></canvas>
    <span id="keys" class="hidden">
      Arrow keys move the time, Page Up and Page Down further, Home and End to the start and end of the
      day. It plays from there; Enter plays at once. Plus and minus zoom.
    </span>`;
	}
	_valueText() {
		let e = this._keyTime ?? this.cursor;
		if (e === void 0) return "no time chosen";
		let t = this.day?.segments.some((t) => t.start <= e && e < t.end) ?? !1;
		return `${v(e, this.timeZone, this._keyTime !== void 0)}, ${t ? "recorded" : "nothing recorded"}`;
	}
	static styles = n`
    :host {
      display: block;
      position: relative;
    }
    /* For screen readers only. */
    .hidden {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip-path: inset(50%);
      white-space: nowrap;
    }
    canvas {
      display: block;
      width: 100%;
      height: ${B}px;
      /* One finger scrolls the page up and down; the rest is the timeline's. */
      touch-action: pan-y;
      cursor: pointer;
      border-bottom: 1px solid var(--rv-rule-strong);
      user-select: none;
      -webkit-user-select: none;
      -webkit-touch-callout: none;
      -webkit-tap-highlight-color: transparent;
    }
    :host([centred]) canvas {
      cursor: grab;
    }
    :host([centred]) canvas:active {
      cursor: grabbing;
    }
    canvas:focus-visible {
      outline: 2px solid var(--rv-action);
      outline-offset: 2px;
    }
  `;
};
function Zt(e, t, n) {
	try {
		n ? e?.setPointerCapture(t) : e?.releasePointerCapture(t);
	} catch {}
}
customElements.get("rv-timeline") || customElements.define("rv-timeline", Xt);
//#endregion
//#region src/playback/explain.ts
function Qt(e, t) {
	return t.offline ? {
		text: `${t.name} is offline, so the recordings on its SD card cannot be read.`,
		advice: "They come back when it does."
	} : /not loaded/i.test(e) ? {
		text: "Reolink Viewer is not running.",
		advice: "Check it under Settings → Devices & services, then open the day again."
	} : /search failed|timeout|timed? ?out|connection|unreachable/i.test(e) ? {
		text: "The recorder did not answer when asked for this day's recordings.",
		advice: "Try again in a moment. If it stays, check that the NVR or camera is online."
	} : {
		text: "The recordings could not be read.",
		advice: "Try again in a moment."
	};
}
function H(e) {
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
//#endregion
//#region src/components/playback.ts
var $t = /* @__PURE__ */ rt({
	CHECK_SESSION_MIN: () => 60,
	EVENTS_RETRIES: () => 3,
	EVENTS_RETRY_MS: () => G,
	PRELOAD_LEAD_MS: () => J,
	PROGRESSIVE_SEEK_LIMIT_MS: () => en,
	PROGRESS_EVERY_MS: () => on,
	RECOVER_EVERY_MS: () => rn,
	RvPlayback: () => gn,
	SCRUB_HOLD_MS: () => hn,
	SHORTCUT_STEP_MS: () => U,
	STALE_TODAY_S: () => K,
	THUMB_PAUSE_MAX_MS: () => q,
	TODAY_REFRESH_MS: () => W,
	clipSize: () => $,
	deliveryOf: () => Sn,
	describeCache: () => Cn,
	describePlayer: () => bn,
	describeScrub: () => xn,
	doorbellNote: () => Y,
	rateLabel: () => X,
	saveKey: () => Q,
	spanWords: () => Z,
	videoCodec: () => yn
}), U = 1e4, W = 6e4, en = 3e3, G = 1e4, tn = 3, K = 86400, nn = 10, q = 8e3, J = 3 * D, rn = 6e4, an = 60, on = 1e3, sn = 6e4, cn = "reolink-viewer-check-setup", ln = "reolink-viewer-player", un = 6 * Le, dn;
function fn() {
	return dn ??= import("./check-BRTeJc9e.js").catch((e) => {
		throw dn = void 0, e;
	}), dn;
}
var pn = !1, mn = 3e4, hn = 1e4, gn = class extends t {
	static properties = {
		hass: { attribute: !1 },
		deviceId: { attribute: !1 },
		cameraName: { attribute: !1 },
		at: { attribute: !1 },
		date: { attribute: !1 },
		offline: { attribute: !1 },
		storage: { attribute: !1 },
		recorder: { attribute: !1 },
		_date: { state: !0 },
		_day: { state: !0 },
		_error: { state: !0 },
		_refreshError: { state: !0 },
		_playFailure: { state: !0 },
		_loading: { state: !0 },
		_view: { state: !0 },
		_cursor: { state: !0 },
		_only: { state: !0 },
		_hideMotion: { state: !0 },
		_month: { state: !0 },
		_monthDays: { state: !0 },
		_monthLoading: { state: !0 },
		_stream: { state: !0 },
		_hd: { state: !0 },
		_playing: { state: !0 },
		_saving: { state: !0 },
		_hover: { state: !0 },
		_thumbs: { state: !0 },
		_metrics: { state: !0 },
		_checkText: { state: !0 },
		_checkRunning: { state: !0 },
		_checkSetup: { state: !0 },
		_checkSession: { state: !0 },
		_checkHdPart: { state: !0 },
		_checkNote: { state: !0 },
		_checkModule: { state: !0 },
		_checkLoadError: { state: !0 },
		_reports: { state: !0 },
		_rate: { state: !0 },
		_note: { state: !0 },
		_mode: { state: !0 },
		_timelineStyle: { state: !0 },
		_scrubPicture: { state: !0 },
		_calendarOpen: { state: !0 },
		_pending: { state: !0 },
		_more: { state: !0 },
		number: { attribute: !1 }
	};
	_filtersKnown = !1;
	_daySeq = 0;
	_hdWarmed = /* @__PURE__ */ new Set();
	_openedAt;
	_playSeq = 0;
	_hoverSeq = 0;
	_monthSeq = 0;
	_thumbsRequested = /* @__PURE__ */ new Set();
	thumbLoader = new zt();
	_thumbPause;
	_eventsRetry;
	_eventsRetries = 0;
	_refreshTimer;
	_lastCursorPaint = 0;
	_progressive = u();
	_check;
	_starting;
	_preloadPending;
	_preloadOnFrame;
	_recoveredAt = -Infinity;
	_mseFailed = /* @__PURE__ */ new Set();
	_lastPreview = 0;
	_scrubber;
	_sizes;
	_scrubKey = "";
	_scrubbing = !1;
	_heldForScrub = !1;
	_scrubHold;
	scrubSocket = (e) => new WebSocket(h(e, location.href));
	constructor() {
		super(), this.deviceId = "", this.cameraName = "", this._date = "", this._loading = !1, this._view = {
			start: 0,
			span: Ie
		}, this.offline = !1, this.storage = null, this.recorder = "camera", this._only = /* @__PURE__ */ new Set(), this._hideMotion = !1, this._calendarOpen = !1, this._pending = !1, this._more = !1;
		let e = /* @__PURE__ */ new Date();
		this._month = {
			year: e.getFullYear(),
			month: e.getMonth() + 1
		}, this._monthDays = /* @__PURE__ */ new Set(), this._monthLoading = !1, this._stream = "sub", this._hd = {
			main: !1,
			reason: "checking…"
		}, this._thumbs = /* @__PURE__ */ new Map(), this._metrics = {}, this._checkText = "", this._checkRunning = !1, this._checkSetup = Tn(), this._checkSession = !1, this._checkHdPart = Ze(this._checkSetup), this._rate = 1, this._mode = En(), this._timelineStyle = Ue();
	}
	get _zone() {
		return this.hass?.config?.time_zone;
	}
	get _today() {
		return b(Date.now(), this._zone);
	}
	get _player() {
		return this.renderRoot.querySelector("rv-player");
	}
	get _timeline() {
		return this.renderRoot.querySelector("rv-timeline");
	}
	get _scrubView() {
		return this.renderRoot.querySelector("rv-scrub-picture");
	}
	get _events() {
		return De(this._day?.events ?? [], this._only, this._hideMotion);
	}
	connectedCallback() {
		super.connectedCallback(), this.addEventListener("keydown", this._onShortcut), this.hasUpdated && this._observeSizes(), this._refreshTimer = setInterval(() => {
			this._date === this._today && document.visibilityState !== "hidden" && this._loadDay(this._date, {
				keepView: !0,
				quiet: !0
			});
		}, W);
	}
	disconnectedCallback() {
		super.disconnectedCallback(), clearInterval(this._refreshTimer), this.removeEventListener("keydown", this._onShortcut), this._sizes?.disconnect(), this._sizes = void 0, this._player?.stop(), this.thumbLoader.clear(), clearTimeout(this._thumbPause), clearTimeout(this._eventsRetry), this._check?.stop(), this._closeScrub();
	}
	firstUpdated() {
		this._observeSizes();
	}
	_observeSizes() {
		if (typeof ResizeObserver > "u" || this._sizes) return;
		let e = this.renderRoot.querySelector(".board-head"), t = this.renderRoot.querySelector(".deck");
		e && t && (this._sizes = new ResizeObserver(() => {
			let n = t.querySelector("rv-calendar")?.getBoundingClientRect().height ?? 0;
			this.style.setProperty("--head", `${String(Math.round(e.offsetHeight))}px`), this.style.setProperty("--deck", `${String(Math.round(t.offsetHeight - n))}px`);
		}), this._sizes.observe(e), this._sizes.observe(t));
	}
	willUpdate(e) {
		if ((e.has("deviceId") || e.has("hass")) && this.hass && this.deviceId && !this._date) {
			this._restoreFilters();
			let e = this.at === void 0 && this.date !== void 0 && this.date <= this._today ? this.date : void 0;
			this._date = this.at === void 0 ? e ?? this._today : b(this.at, this._zone);
			let [t, n] = this._date.split("-").map(Number);
			t && n && (this._month = {
				year: t,
				month: n
			}), this._loadDay(this._date).then(() => {
				let t = this._day;
				e && e !== this._today && t?.date === e && !t.segments.length && !t.events.length ? this._selectDate(this._today) : this._openAt();
			}), this._loadMonth(this._month.year, this._month.month), this._checkHd(), pn || (pn = !0, tt(this.hass).then((e) => {
				this._checkNote = e;
			}));
		} else if (e.has("at") && this.at !== void 0 && this._date) {
			let e = b(this.at, this._zone);
			e === this._date ? this._openAt() : this._selectDate(e).then(() => {
				this._openAt();
			});
		}
	}
	updated(e) {
		e.has("_date") && this._date && this.dispatchEvent(new CustomEvent(Pe, {
			detail: { date: this._date },
			bubbles: !0,
			composed: !0
		}));
	}
	_openAt() {
		let e = this.at, t = this._day;
		e !== void 0 && e !== this._openedAt && t && b(e, this._zone) === t.date && (this._openedAt = e, this._cursor = e, this._view = w(this._view, e, t), this.playAt(e));
	}
	async _loadDay(e, t = {}) {
		let n = this.hass;
		if (!n) return;
		let r = ++this._daySeq, i = performance.now(), a = !1;
		t.quiet || (this._loading = !0);
		try {
			let o = await xe(n, this.deviceId, e, t.quiet ? 0 : K);
			if (r !== this._daySeq) return;
			let s = !this._day || this._day.date !== o.date;
			if (this._day = o, this._error = void 0, this._refreshError = void 0, this._firstFilters(o), s || !t.keepView) {
				let e = this._events.at(-1)?.start ?? o.segments.at(-1)?.start;
				this._cursor = e, this._view = this._timelineStyle === "centred" ? {
					start: (e ?? o.start) - un / 2,
					span: un
				} : O({
					start: o.start,
					span: o.end - o.start
				}, o);
			} else this._view = O(this._view, o);
			await this.updateComplete, t.quiet || (this._metrics = {
				...this._metrics,
				timelineMs: performance.now() - i,
				timelineServer: o.timing
			}), this._warmLongRecording(o), this._warmHdDay(o), a = !t.quiet && o.timing.cache === "stale", this._retryEventsSoon(o);
		} catch (n) {
			r !== this._daySeq || (t.quiet && this._day?.date === e ? this._refreshError = s(n).message : this._error = s(n).message);
		} finally {
			r === this._daySeq && (this._loading = !1);
		}
		a && await this._loadDay(e, {
			keepView: !0,
			quiet: !0
		});
	}
	_restoreFilters() {
		let e = ct(this.deviceId);
		e && (this._only = new Set(e.only), this._hideMotion = e.hideMotion, this._filtersKnown = !0);
	}
	_firstFilters(e) {
		!this._filtersKnown && e.segments.length && (this._filtersKnown = !0, this._hideMotion = Ce(e.segments), this._keepFilters());
	}
	_setFilters(e, t) {
		this._only = e, this._hideMotion = t, this._filtersKnown = !0, this._keepFilters();
	}
	_keepFilters() {
		lt(this.deviceId, {
			only: [...this._only],
			hideMotion: this._hideMotion
		});
	}
	_retryEventsSoon(e) {
		clearTimeout(this._eventsRetry), !e.events_error || e.complete ? this._eventsRetries = 0 : this._eventsRetries >= 3 || (this._eventsRetries += 1, this._eventsRetry = setTimeout(() => {
			this._date === e.date && this._loadDay(e.date, {
				keepView: !0,
				quiet: !0
			});
		}, G));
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
			let i = await ee(n, this.deviceId, e, t);
			r === this._monthSeq && (this._monthDays = new Set(i.days));
		} catch {
			r === this._monthSeq && (this._monthDays = /* @__PURE__ */ new Set());
		} finally {
			r === this._monthSeq && (this._monthLoading = !1);
		}
	}
	async _checkHd() {
		let e = this.hass;
		if (e) try {
			let t = await se(e, this.deviceId);
			this._hd = await ue(t.main), this._metrics = {
				...this._metrics,
				hd: this._hd.reason
			}, this._day && this._warmHdDay(this._day);
		} catch {
			this._hd = {
				main: !1,
				reason: "main stream information unavailable"
			};
		}
	}
	_warmHdDay(e) {
		let t = this.hass, n = `${this.deviceId}|${e.date}`;
		t && this._hd.main && e.segments.length && !this._hdWarmed.has(n) && (this._hdWarmed.add(n), xe(t, this.deviceId, e.date, 0, {
			stream: "main",
			background: !0
		}).catch(() => {
			this._hdWarmed.delete(n);
		}));
	}
	_warmLongRecording(e) {
		let t = this.hass, n = this._cursor === void 0 ? e.segments.at(-1) : S(e.segments, this._cursor);
		!t || !n || n.end - n.start < 6e5 || fe(t, this._ref(n)).catch(() => void 0);
	}
	_ref(e, t = this._stream) {
		return {
			deviceId: this.deviceId,
			date: this._date,
			segmentId: e.id,
			stream: t
		};
	}
	async playAt(e, t = performance.now()) {
		let n = this.hass, r = this._day;
		if (!n || !r) return;
		let i = We(r.segments, e);
		if (!i) {
			this._clearScrubPicture(), C(this, "No recording after this time on this day");
			return;
		}
		let a = ++this._playSeq;
		this._playFailure = void 0, this._pending = !0, this._pauseThumbs();
		let o = i.segment.start + i.offset;
		if (this._cursor = o, this._seekWithin(i.segment, o, t)) {
			this._preloadAfterStart(i.segment, a, o);
			return;
		}
		this._starting = a;
		let c = performance.now();
		try {
			let e = this._useMse(this._stream), r = this._progressive && i.offset < 3e3, s = this._ref(i.segment), l = e ? await g(n, s, o) : await x(n, s, r, o);
			if (a !== this._playSeq) {
				this._release(l);
				return;
			}
			this._playing = l, this._metrics = {
				...this._metrics,
				urlMs: performance.now() - c,
				firstFrameMs: void 0,
				gapMs: void 0,
				stream: l.stream,
				cache: l.cache,
				codec: l.media?.codec ?? null,
				delivery: e ? `MSE (${y() ?? "?"})${l.cache.complete ? ", cached" : ""}` : Sn(r, this._progressive, l.cache.complete)
			};
			let u = Math.max(0, o - l.start);
			await this._player?.play(this._toItem(l, i.segment), u, t), this._showDownload(l, a), this._preloadAfterStart(i.segment, a, o);
		} catch (e) {
			a === this._playSeq && this._playError(s(e).message);
		} finally {
			this._starting === a && (this._starting = void 0);
		}
	}
	_seekWithin(e, t, n) {
		let r = this._player, i = r?.current;
		return !r?.mse || !this._useMse(this._stream) || !i || i.segmentId !== e.id || this._playing?.stream !== this._stream || i.end < e.end && t > i.end - sn ? !1 : (this._metrics = {
			...this._metrics,
			urlMs: 0,
			firstFrameMs: void 0,
			delivery: `MSE (${y() ?? "?"}), same recording`
		}, r.seekWithin(Math.max(0, t - i.start), n), !0);
	}
	_describeMode() {
		let e = y();
		if (this._mode === "file") return "file player only (set under Details)";
		if (!e) return "file player (this browser has no MSE)";
		if (typeof this.hass?.fetchWithAuth != "function") return "file player (no authenticated fetch)";
		let t = [...this._mseFailed];
		return `MSE (${e})${t.length ? `, file player for ${t.join(", ")} after a failure` : ""}`;
	}
	_useMse(e) {
		return this._mode === "auto" && y() !== void 0 && typeof this.hass?.fetchWithAuth == "function" && !this._mseFailed.has(e);
	}
	_release(e) {
		let t = this.hass, n = l(e.base ?? e.url ?? "");
		t && n && a(t, [n]).catch(() => void 0);
	}
	_toItem(e, t) {
		let n = {
			recording: `${e.stream}:${t.id}:${e.end}`,
			segmentId: t.id,
			start: e.start,
			end: e.end,
			release: () => {
				this._release(e);
			}
		}, r = this.hass;
		if (e.base && r?.fetchWithAuth) {
			let t = r.fetchWithAuth.bind(r);
			return {
				...n,
				key: e.base,
				mse: {
					base: e.base,
					fetch: t,
					durationMs: e.end - e.start
				}
			};
		}
		let i = e.url ?? "";
		return {
			...n,
			key: i,
			url: i
		};
	}
	async _showDownload(e, t) {
		let n = this.hass, r = l(e.base ?? e.url ?? "");
		if (!n || !r || e.cache.complete) return;
		let i = () => t === this._playSeq && this._metrics.firstFrameMs === void 0 && !this._playFailure;
		for (; i() && (await _n(on), i());) try {
			let t = await he(n, r);
			if (!i() || !t.cache || t.cache.complete || t.cache.error) break;
			let a = e.stream === "main" ? "HD " : "", o = t.cache.cut, s = Y(t.cache);
			s && (this._metrics = {
				...this._metrics,
				cache: t.cache
			}), this._note = s ?? (o && !o.error && t.cache.cut_error === void 0 ? `Asking the recorder for this moment${a ? " in HD" : ""}…` : `Fetching the ${a}recording from the recorder: ${vn(t.cache.bytes)} of about ${vn(t.expected_bytes)}`);
		} catch {
			break;
		}
		t === this._playSeq && (this._note = void 0);
		try {
			let e = await he(n, r);
			t === this._playSeq && (e.cache?.cut || e.cache?.sd_cut || e.cache?.cut_waiting) && (this._metrics = {
				...this._metrics,
				cache: e.cache
			});
		} catch {}
	}
	_preloadAfterStart(e, t, n) {
		this._preloadPending = void 0;
		let r = this._nextSegment(e);
		r !== void 0 && this._player?.preloaded?.recording.startsWith(`${this._stream}:${r.id}:`) || this._player?.preload(void 0), this._metrics.firstFrameMs === void 0 ? this._preloadOnFrame = {
			segment: e,
			seq: t,
			from: n
		} : this._schedulePreload(e, t, n);
	}
	_preloadNow() {
		let e = this._preloadOnFrame;
		this._preloadOnFrame = void 0, e && e.seq === this._playSeq && this._schedulePreload(e.segment, e.seq, e.from);
	}
	_schedulePreload(e, t, n) {
		this._preloadPending = void 0;
		let r = this.hass, i = this._nextSegment(e);
		!r || !i || e.end - n <= J ? this._preloadAfter(e, t) : (this._player?.preload(void 0), fe(r, this._ref(i)).catch(() => void 0), this._preloadPending = {
			segment: e,
			seq: t
		});
	}
	_nextSegment(e) {
		let t = this._day?.segments ?? [], n = t.findIndex((t) => t.id === e.id);
		return n >= 0 ? t.at(n + 1) : void 0;
	}
	async _preloadAfter(e, t) {
		let n = this.hass, r = this._nextSegment(e);
		if (!n || !r) await this._player?.preload(void 0);
		else if (!this._player?.preloaded?.recording.startsWith(`${this._stream}:${r.id}:`)) try {
			let e = this._ref(r), i = this._useMse(this._stream) ? await g(n, e, r.start, !0) : await x(n, e, this._progressive, r.start, !0);
			if (t !== this._playSeq) {
				this._release(i);
				return;
			}
			await this._player?.preload(this._toItem(i, r));
		} catch {}
	}
	_onAdvanced(e) {
		let t = this._day?.segments.find((t) => t.id === e.segmentId);
		this._metrics = {
			...this._metrics,
			gapMs: e.gapMs
		}, t && (this._cursor = t.start, this._schedulePreload(t, this._playSeq, t.start));
	}
	_onEnded(e) {
		let t = this._day?.segments ?? [], n = t.findIndex((t) => t.id === e), r = n >= 0 ? t[n + 1] : void 0;
		r && this.playAt(r.start);
	}
	_pauseThumbs() {
		this.thumbLoader.pause(), clearTimeout(this._thumbPause), this._thumbPause = setTimeout(() => {
			this._resumeThumbs();
		}, q);
	}
	_resumeThumbs() {
		clearTimeout(this._thumbPause), this.thumbLoader.resume();
	}
	_onPlayerError(e) {
		if (e.fallback && this._useMse(this._stream)) {
			this._mseFailed.add(this._stream), this._metrics = {
				...this._metrics,
				fallbacks: (this._metrics.fallbacks ?? 0) + 1,
				lastFallback: e.message
			};
			let t = e.played ? this._player?.time ?? this._cursor : this._cursor;
			t !== void 0 && this.playAt(t);
			return;
		}
		let t = this._player?.time, n = performance.now();
		e.played && t !== void 0 && n - this._recoveredAt > 6e4 ? (this._recoveredAt = n, this._metrics = {
			...this._metrics,
			recoveries: (this._metrics.recoveries ?? 0) + 1,
			lastRecovery: e.message
		}, this.playAt(t)) : this._playError(e.message);
	}
	_playError(e) {
		if (this._pending = !1, this._resumeThumbs(), this._clearScrubPicture(), this._stream === "main") {
			this._stream = "sub", this._metrics = {
				...this._metrics,
				hdFailures: (this._metrics.hdFailures ?? 0) + 1,
				lastHdFailure: e
			}, C(this, `HD could not play: ${H(e).text} Back to SD.`, "error"), this._cursor !== void 0 && this.playAt(this._cursor);
			return;
		}
		let t = this._metrics.lastFallback ?? "", n = /hvc1|hev1/i.test(t) && /media error [34]|not supported|decod/i.test(e) ? `${e} (H.265: ${t})` : e;
		this._playFailure = n, C(this, H(n).text, "error");
	}
	_onTime(e) {
		if (this._starting !== void 0 || this._scrubbing) return;
		let t = performance.now();
		if (t - this._lastCursorPaint < 250) return;
		this._lastCursorPaint = t;
		let n = this._preloadPending;
		n && n.seq === this._playSeq && n.segment.end - e <= J && (this._preloadPending = void 0, this._preloadAfter(n.segment, n.seq)), this._cursor = e, (e > this._view.start + this._view.span || e < this._view.start) && (this._view = w(this._view, e, this._day ?? {
			start: e,
			end: e + this._view.span
		}));
	}
	_onScrub(e) {
		this._cursor = e, this._scrubbing || (this._heldForScrub = this._player?.hold() ?? !1), this._scrubbing = !0, clearTimeout(this._scrubHold);
		let t = this._player;
		if (t?.buffers(e)) {
			this._scrubber?.end(), this._scrubPicture = void 0;
			let n = performance.now();
			if (n - this._lastPreview < 80) return;
			this._lastPreview = n, t.preview(e);
			return;
		}
		let n = this._day;
		n && S(n.segments, e) && this._scrubView?.canShow && this._scrubberNow().move(e);
	}
	_scrubberNow() {
		let e = `${this.deviceId}|${this._date}`;
		if (this._scrubber && this._scrubKey === e) return this._scrubber;
		this._scrubber?.close();
		let { deviceId: t, _date: n } = this, r = new yt({
			open: async () => {
				let e = this.hass;
				if (!e) throw Error("not connected");
				let { url: r } = await p(e, t, n);
				return new _t(this.scrubSocket(r));
			},
			show: (e) => {
				r === this._scrubber && this._scrubbing && (this._scrubPicture = e), this._noteScrub(r, e);
			},
			miss: (e) => {
				this._noteScrub(r, e);
			}
		});
		return this._scrubber = r, this._scrubKey = e, r;
	}
	_noteScrub(e, t) {
		if (e !== this._scrubber) return;
		let n = A(t) ? `${t.source}, ${Math.round(t.ms)} ms, ${((t.at - t.time) / 1e3).toFixed(1)} s before` : t.superseded ? this._metrics.scrub?.last : t.error;
		this._metrics = {
			...this._metrics,
			scrub: {
				...e.counts,
				...n ? { last: n } : {}
			}
		};
	}
	_endScrub(e) {
		this._scrubbing = !1, this._scrubber?.end(), clearTimeout(this._scrubHold), this._heldForScrub && !e && this._player?.resume(), this._heldForScrub = !1, this._scrubPicture && (e ? this._scrubHold = setTimeout(() => {
			this._scrubPicture = void 0;
		}, hn) : this._scrubPicture = void 0);
	}
	_clearScrubPicture() {
		this._scrubbing || (clearTimeout(this._scrubHold), this._scrubPicture = void 0);
	}
	_releaseAt(e) {
		let t = this._scrubbing ? this._scrubView?.shown : void 0, n = this._day?.segments;
		if (!t || !n || It(t.time, e, t.interval)) return e;
		let r = S(n, e);
		return r && S(n, t.time) === r ? t.time : e;
	}
	_closeScrub() {
		this._scrubber?.close(), this._scrubber = void 0, this._scrubKey = "", this._scrubbing = !1, this._heldForScrub = !1, clearTimeout(this._scrubHold), this._scrubPicture = void 0;
	}
	_jump(e) {
		let t = this._cursor ?? this._view.start, n = e > 0 ? Se(this._events, t) : we(this._events, t);
		n ? (this._cursor = n.start, this._day && (this._view = w(this._view, n.start, this._day)), this.playAt(n.start)) : C(this, e > 0 ? "No later event" : "No earlier event");
	}
	_setRate(e) {
		this._rate = e;
	}
	_setMode(e) {
		this._mode = e, this._mseFailed.clear(), Dn(e);
		let t = this._player?.time ?? this._cursor;
		this._playing && t !== void 0 && this.playAt(t);
	}
	_setStream(e) {
		if (e === this._stream) return;
		this._stream = e;
		let t = this._player?.time ?? this._cursor;
		this._playing && t !== void 0 && this.playAt(t);
	}
	_goDay(e) {
		this._calendarOpen = !1, !(e > this._today || e === this._date) && this._selectDate(e);
	}
	_selectDate(e) {
		this._date = e, this._pending = !1, this._closeScrub(), this._player?.stop(), this._playing = void 0, this._preloadPending = void 0, this._preloadOnFrame = void 0, this.thumbLoader.clear(), this._thumbs = /* @__PURE__ */ new Map(), this._thumbsRequested.clear();
		let t = this._loadDay(e), [n, r] = e.split("-").map(Number);
		return n && r && (n !== this._month.year || r !== this._month.month) && this._loadMonth(n, r), t;
	}
	async _onHover(e) {
		let t = this.hass;
		if (!t || !this._day || !S(this._day.segments, e.time)) {
			this._hoverSeq += 1, this._hover = {
				x: e.x,
				time: e.time,
				gap: !0
			};
			return;
		}
		let n = ++this._hoverSeq, r = {
			x: e.x,
			time: e.time
		};
		if (this._hover = r, this._scrubbing && this._scrubView?.canShow && !this._scrubber?.unavailable) this._hover = {
			...r,
			bare: !0
		};
		else try {
			let i = (await re(t, this.deviceId, [e.time], Oe(this._view.span))).urls[0]?.url;
			n === this._hoverSeq && (this._hover = i ? {
				...r,
				url: i
			} : r);
		} catch {}
	}
	async _loadThumbs(e) {
		let t = this.hass, n = e.filter((e) => !this._thumbsRequested.has(e));
		if (t && n.length) {
			n.forEach((e) => this._thumbsRequested.add(e));
			try {
				let e = await re(t, this.deviceId, n, nn), r = this._date;
				e.urls.forEach((e, t) => {
					let i = n[t] ?? e.time;
					this.thumbLoader.load(e.url).then((t) => {
						!t || r !== this._date ? this._thumbsRequested.delete(i) : this._thumbs = new Map(this._thumbs).set(i, e.url);
					});
				});
			} catch {
				n.forEach((e) => this._thumbsRequested.delete(e));
			}
		}
	}
	async runCheck(e) {
		if (this._check?.running) return this._check.text;
		let { PlaybackCheck: t } = await this._loadCheck();
		if (this._check?.running) return this._check.text;
		let n = new t(this._checkTarget(), e, () => {
			this._checkText = n.text;
		});
		this._check = n, this._checkRunning = !0, this._checkText = "";
		try {
			return await n.run();
		} finally {
			this._checkRunning = !1, this._checkText = n.text, this._reports = void 0;
		}
	}
	async _loadCheck() {
		if (this._checkModule) return this._checkModule;
		this._checkLoadError = void 0;
		try {
			return this._checkModule = await fn(), this._checkModule;
		} catch (e) {
			throw this._checkLoadError = s(e).message, e;
		}
	}
	_checkTarget() {
		let e = this;
		return {
			get hass() {
				if (!e.hass) throw Error("not connected");
				return e.hass;
			},
			get deviceId() {
				return e.deviceId;
			},
			get cameraName() {
				return e.cameraName;
			},
			get date() {
				return e._date;
			},
			get today() {
				return e._today;
			},
			get day() {
				return e._day;
			},
			get loading() {
				return e._loading;
			},
			get metrics() {
				return e._metrics;
			},
			get playFailure() {
				return e._playFailure;
			},
			get hd() {
				return e._hd;
			},
			get progressive() {
				return e._progressive;
			},
			get mode() {
				return e._describeMode();
			},
			get stream() {
				return e._stream;
			},
			setStream: (t) => {
				e._setStream(t);
			},
			get monthDays() {
				return e._monthDays;
			},
			get player() {
				return e._player;
			},
			get playing() {
				return e._playing;
			},
			get timeline() {
				return e._timeline;
			},
			get scrubView() {
				return e._scrubView;
			},
			get scrub() {
				let t = e._scrubber;
				return t ? {
					counts: { ...t.counts },
					unavailable: t.unavailable
				} : void 0;
			},
			get hover() {
				return e._hover;
			},
			openViewer: () => e._openViewer(),
			selectDate: (t) => {
				e._selectDate(t);
			},
			playAt: (t, n) => e.playAt(t, n)
		};
	}
	_openViewer() {
		let e = document.createElement("rv-player");
		e.style.cssText = "position: fixed; left: -10000px; top: 0; width: 320px;", document.body.appendChild(e);
		let t;
		return {
			playAt: async (n) => {
				let r = this.hass, i = this._day ? We(this._day.segments, n) : void 0;
				if (!r || !i) return;
				let a = i.segment.start + i.offset, o = performance.now(), s = this._ref(i.segment), c = this._useMse(this._stream) ? await g(r, s, a) : await x(r, s, this._progressive, a);
				t = c.base ?? c.url;
				let l = new Promise((t) => {
					let n = setTimeout(() => {
						t(void 0);
					}, mn), r = (r) => {
						clearTimeout(n), e.removeEventListener("rv-first-frame", i), e.removeEventListener("rv-player-error", a), t(r);
					}, i = () => {
						r(performance.now() - o);
					}, a = () => {
						r(void 0);
					};
					e.addEventListener("rv-first-frame", i), e.addEventListener("rv-player-error", a);
				}), u = {
					...this._toItem(c, i.segment),
					release: () => void 0
				};
				return await e.play(u, Math.max(0, a - c.start), o), await l;
			},
			get position() {
				return e.renderRoot.querySelector("video.active")?.currentTime;
			},
			get source() {
				return e.mseStats?.atSource;
			},
			get url() {
				return t;
			},
			close: () => {
				e.stop(), e.remove();
			}
		};
	}
	async _loadReports() {
		if (this.hass) try {
			this._reports = (await Qe(this.hass)).reports.filter((e) => !e.setup.startsWith(te));
		} catch (e) {
			C(this, `Could not load the reports: ${s(e).message}`, "error");
		}
	}
	async _copy(e) {
		await me(e) ? C(this, "Report copied") : C(this, "Copying is blocked here: select the report text and copy it", "error");
	}
	_renderCheck() {
		if (!this._checkModule) return e`<div class="check">
        <h3>Playback check</h3>
        ${this._checkLoadError ? e`<div class="banner error" role="alert">
              Could not load the playback check: ${this._checkLoadError}.
              <button @click=${() => void this._loadCheck().catch(() => void 0)}>Try again</button>
            </div>` : e`<p class="small muted" role="status">Loading…</p>`}
      </div>`;
		let t = this._checkRunning, n = t ? this._check?.inShort() : Xe(this._checkText);
		return e`<div class="check">
      <h3>Playback check</h3>
      <p class="small">
        How quickly ${this.cameraName}'s recordings open and play on this device: the timeline, events,
        long recordings, fast forward and HD. It takes a few minutes; keep this page open and in front.
        Each run is saved, so you can read it later on any device.
      </p>
      ${this._checkNote ? e`<div class="banner error" role="alert">${this._checkNote}</div>` : r}
      <div class="form">
        <span class="label" id="check-setup">This device and network</span>
        <div class="field setups" role="radiogroup" aria-labelledby="check-setup">
          ${$e.map((n) => e`<label class="option"
              ><input
                type="radio"
                name="check-setup"
                .value=${n}
                .checked=${n === this._checkSetup}
                ?disabled=${t}
                @change=${() => {
			this._checkSetup = n, this._checkHdPart = Ze(n), On(n);
		}}
              /><span>${n}</span></label
            >`)}
        </div>
        <span class="label">Also</span>
        <div class="field stack">
          <label class="option"
            ><input
              type="checkbox"
              .checked=${this._checkHdPart}
              ?disabled=${t}
              @change=${(e) => {
			this._checkHdPart = e.target.checked;
		}}
            /><span
              >Switch to HD and back
              <span class="muted">(Home Assistant fetches the high-quality recording from the camera first)</span></span
            ></label
          >
          <label class="option"
            ><input
              type="checkbox"
              .checked=${this._checkSession}
              ?disabled=${t}
              @change=${(e) => {
			this._checkSession = e.target.checked;
		}}
            /><span
              >Then play for ${60} minutes
              <span class="muted">(to see that it keeps playing smoothly)</span></span
            ></label
          >
        </div>
      </div>
      <div class="actions">
        ${t ? e`<button
              @click=${() => {
			this._check?.stop();
		}}
            >
              Stop
            </button>` : e`<button
              class="primary"
              @click=${() => void this.runCheck({
			setup: this._checkSetup,
			soakMinutes: this._checkSession ? 60 : 0,
			hd: this._checkHdPart
		})}
            >
              Run playback check
            </button>`}
        <button @click=${() => void this._loadReports()}>Saved reports</button>
      </div>
      <!-- What it finds is said as it finds it, while it runs. -->
      <div aria-live=${t ? "polite" : "off"}>
        ${n ? e`<rv-findings .summary=${n}></rv-findings>` : r}
      </div>
      ${this._checkText ? e`<details class="support">
            <summary class="small">Details for support${i("chevronDown")}</summary>
            <div class="actions">
              <button @click=${() => void this._copy(this._checkText)}>Copy report</button>
            </div>
            <pre class="report">${this._checkText}</pre>
          </details>` : r}
      ${this._reports ? e`<ul class="reports">
            ${this._reports.length ? this._reports.map((t) => e`<li>
                    <span class="when">${ne(Date.parse(t.updated), this._zone)} · ${t.setup}${t.done ? "" : " · running or cut short"}</span>
                    <button class="text" @click=${() => void this._copy(t.text)}>Copy</button>
                    <button
                      class="text"
                      @click=${() => {
			this._checkText = t.text;
		}}
                    >
                      Show
                    </button>
                  </li>`) : e`<li class="muted">No saved reports yet</li>`}
          </ul>` : r}
    </div>`;
	}
	_renderStorage() {
		if (this.storage !== "not_ready") return r;
		let t = this.recorder === "nvr" ? "The NVR's hard disk" : `${this.cameraName || "The camera"}'s SD card`;
		return e`<div class="banner warning" role="status">
      <strong>${t} is not ready</strong>: not formatted, or failed, so recent recordings may be
      missing. Format it in the Reolink app, or replace it.
    </div>`;
	}
	_renderToolbar() {
		let t = this._player?.paused === !1, n = k[(k.indexOf(this._rate) + 1) % k.length] ?? 1, r = this._player?.pip === !0, a = r ? "Leave picture in picture" : "Picture in picture", o = this._playing !== void 0 && ve();
		return e`<div
      class="toolbar ${this._more ? "more-open" : ""}"
      @keydown=${(e) => {
			e.key === "Escape" && this._more && (e.stopPropagation(), this._more = !1, this.renderRoot.querySelector(".more")?.focus());
		}}
      @focusout=${(e) => {
			let t = e.currentTarget;
			this._more && !t.contains(e.relatedTarget) && (this._more = !1);
		}}
    >
      <div class="group transport">
        <button class="square" aria-label="Previous event" title="Previous event" @click=${() => {
			this._jump(-1);
		}}>${i("previous")}</button>
        <button
          class="primary play"
          aria-label=${t ? "Pause" : "Play"}
          title=${t ? "Pause" : "Play"}
          aria-busy=${this._pending ? "true" : "false"}
          @click=${() => {
			this._togglePlay();
		}}
        >${i(t ? "pause" : "play")}</button>
        <button class="square" aria-label="Next event" title="Next event" @click=${() => {
			this._jump(1);
		}}>${i("next")}</button>
      </div>
      <div
        class="seg speed"
        role="radiogroup"
        aria-label="Playback speed"
        @keydown=${(e) => {
			this._onSpeedKey(e);
		}}
      >
        ${k.map((t) => e`<button
            role="radio"
            aria-checked=${t === this._rate ? "true" : "false"}
            tabindex=${t === this._rate ? "0" : "-1"}
            aria-label=${`${X(t)} speed`}
            title=${`${X(t)} speed`}
            @click=${() => {
			this._setRate(t);
		}}
          >${X(t)}</button>`)}
      </div>
      <button
        class="square speed-cycle"
        aria-label=${`Playback speed: ${X(this._rate)}. Change to ${X(n)}`}
        title=${`Playback speed: ${X(this._rate)}`}
        @click=${() => {
			this._setRate(n);
		}}
      >${X(this._rate)}</button>
      <div class="seg quality" role="group" aria-label="Quality">
        <button
          aria-pressed=${this._stream === "sub" ? "true" : "false"}
          title="SD: the camera's smaller stream, quick to start"
          @click=${() => {
			this._setStream("sub");
		}}
        >SD</button>
        <button
          aria-pressed=${this._stream === "main" ? "true" : "false"}
          ?disabled=${!this._hd.main}
          title=${this._hd.main ? "HD: the camera's full stream" : this._hd.reason}
          @click=${() => {
			this._setStream("main");
		}}
        >HD</button>
      </div>
      <button
        class="square more"
        aria-label="More: picture in picture, save, download"
        title="More"
        aria-expanded=${this._more ? "true" : "false"}
        aria-controls="secondary"
        @click=${() => {
			this._more = !this._more;
		}}
      >${i("more")}</button>
      <div class="secondary" id="secondary" role="group" aria-label="Recording">
        <button
          class="action"
          aria-pressed=${r ? "true" : "false"}
          aria-label=${a}
          title=${o ? "Keep watching in a small window over other windows and apps" : ve() ? "Play a recording first" : "This browser has no picture in picture"}
          ?disabled=${!o}
          @click=${() => {
			this._more = !1, this._player?.togglePip();
		}}
        >${i("pip")}<span class="text">${a}</span></button>
        ${this._renderSave()}
        ${this._playing ? e`<a
              class="action"
              href=${this._playing.clip_url}
              download
              aria-label="Download recording"
              title="The whole recording this moment is in"
              @click=${() => {
			this._more = !1;
		}}
              >${i("download")}<span class="text">Download recording</span></a
            >` : e`<button class="action" disabled aria-label="Download recording" title="Play a recording first">
              ${i("download")}<span class="text">Download recording</span>
            </button>`}
      </div>
    </div>`;
	}
	_renderZoom() {
		let t = this._view.span;
		return e`<div class="zoom-step" role="group" aria-label="Zoom">
      <button
        class="square"
        aria-label="Zoom out"
        title="Zoom out"
        ?disabled=${T(t, -1) === void 0}
        @click=${() => this._timeline?.zoom(-1)}
      >${i("minus")}</button>
      <span class="span" title=${`Showing ${Z(t)}`}>${kn(t)}</span>
      <button
        class="square"
        aria-label="Zoom in"
        title="Zoom in"
        ?disabled=${T(t, 1) === void 0}
        @click=${() => this._timeline?.zoom(1)}
      >${i("plus")}</button>
    </div>`;
	}
	_onShortcut = (e) => {
		if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || nt(e)) return;
		let t = e.key.length === 1 ? e.key.toLowerCase() : e.key;
		switch (t) {
			case " ":
				if (e.composedPath().some((e) => e instanceof HTMLElement && /^(BUTTON|A|SUMMARY)$/.test(e.tagName))) return;
				this._togglePlay();
				break;
			case "k":
				this._togglePlay();
				break;
			case "ArrowLeft":
			case "ArrowRight":
				this._step(t === "ArrowLeft" ? -1e4 : U);
				break;
			case ",":
				this._jump(-1);
				break;
			case ".":
				this._jump(1);
				break;
			case "f":
				this._player?.toggleFull();
				break;
			case "m":
				this._player?.toggleSound();
				break;
			default: return;
		}
		e.preventDefault();
	};
	_step(e) {
		let t = this._day, n = this._player?.time ?? this._cursor;
		if (!t || n === void 0) return;
		let r = Math.min(Math.max(n + e, t.start), Math.min(t.end, t.now));
		this._player?.current ? this.playAt(r) : (this._cursor = r, this._view = w(this._view, r, t));
	}
	_togglePlay() {
		let e = this._player;
		e?.current ? e.paused ? e.resume() : e.pause() : this._cursor !== void 0 && this.playAt(this._cursor), this.requestUpdate();
	}
	_onSpeedKey(e) {
		let t = k.indexOf(this._rate), n = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
		if (!n) return;
		e.preventDefault(), e.stopPropagation();
		let r = k[Math.min(k.length - 1, Math.max(0, t + n))] ?? 1;
		this._setRate(r), this.updateComplete.then(() => {
			this.renderRoot.querySelector(".speed [aria-checked=\"true\"]")?.focus();
		});
	}
	_eventToSave() {
		if (this._playing && this._cursor !== void 0) return Ge(this._day?.events ?? [], this._cursor);
	}
	_renderSave() {
		let t = this._eventToSave(), n = this._playing, r = t && n ? Q(n, t) : void 0, a = r !== void 0 && this._saving?.key === r ? this._saving : void 0;
		if (a?.clip) return e`<span role="status" class="saved-status"
        ><a
          class="action saved"
          href=${a.clip.url}
          download=${a.clip.name}
          aria-label=${`Event saved (${$(a.clip.size)})`}
          title=${a.clip.name}
          >${i("download")}<span class="text">Event saved (${$(a.clip.size)})</span></a
        ></span
      >`;
		let o = a !== void 0, s = this._saving !== void 0 && !this._saving.clip;
		return e`<button
      class="action save"
      ?disabled=${!t || o || s}
      aria-label=${o ? "Saving event…" : "Save event"}
      title=${t ? "An MP4 of this event, with a few seconds before and after" : "Play an event first"}
      @click=${() => {
			this._more = !1, t && this._saveEvent(t);
		}}
    >
      ${i("download")}<span class="text">${o ? "Saving event…" : "Save event"}</span>
    </button>`;
	}
	async _saveEvent(e) {
		let t = this.hass, n = this._playing;
		if (!t || !n || this._saving && !this._saving.clip) return;
		let r = Q(n, e);
		this._saving = { key: r };
		let i = Ve(e.types)[0] ?? "MOTION", a = {
			deviceId: this.deviceId,
			date: this._date,
			segmentId: n.segment_id,
			stream: n.stream
		};
		try {
			let n = await de(t, a, e.start, e.end, Ee(i));
			this._saving = {
				key: r,
				clip: n
			}, An(this.renderRoot, n.url, n.name);
		} catch (e) {
			this._saving = void 0, C(this, `Could not save the event: ${s(e).message}`, "error");
		}
	}
	_renderFilters() {
		let t = this._day, n = t?.events ?? [], a = this._hideMotion && !this._only.has("MOTION"), o = n.filter(Me).length, s = [.../* @__PURE__ */ new Set([...Ne(n), ...this._only])].filter((e) => !(a && e === "MOTION")), c = t ? Ce(t.segments) : !1, l = o > 0 && (a || c && o < n.length);
		return !s.length && !l ? r : e`<div class="filters" role="group" aria-label="What was detected">
      <span class="label">Detected</span>
      ${s.map((t) => {
			let r = this._only.has(t);
			return e`<button
          class="chip"
          aria-pressed=${r ? "true" : "false"}
          @click=${() => {
				let e = new Set(this._only);
				e.delete(t) || e.add(t), this._setFilters(e, this._hideMotion);
			}}
        >
          ${i(He([t]))}${Ee(t)}
          <span class="count">${n.filter((e) => Ve(e.types).includes(t)).length}</span>
        </button>`;
		})}
      ${l ? e`<button
            class="chip plain"
            aria-pressed=${a ? "true" : "false"}
            title="Motion with nothing more seen"
            @click=${() => {
			this._setFilters(this._only, !a);
		}}
          >
            Hide motion only <span class="count">${o}</span>
          </button>` : r}
      ${this._only.size || a ? e`<button class="text clear" @click=${() => {
			this._setFilters(/* @__PURE__ */ new Set(), !1);
		}}>Show every event</button>` : r}
    </div>`;
	}
	_renderHover() {
		let t = this._hover;
		return t ? e`<div class="hover" style="left: ${Math.max(0, t.x - 80)}px">
      ${t.gap || t.bare ? r : t.url ? e`<img src=${t.url} alt="" />` : e`<div class="noimg"></div>`}
      <span>${v(t.time, this._zone, !0)}${t.gap ? " · no recording" : ""}</span>
    </div>` : r;
	}
	_renderDebug() {
		let t = this._metrics, n = (e) => e === void 0 ? "–" : `${Math.round(e)} ms`, a = t.timelineServer;
		return e`<details
      class="debug"
      @toggle=${(e) => {
			e.currentTarget.open && this._loadCheck().catch(() => void 0);
		}}
    >
      <summary class="small">Details and playback check${i("chevronDown")}</summary>
      ${this._renderCheck()}
      <details class="tech">
        <summary class="small">Technical details${i("chevronDown")}</summary>
        <dl class="facts">
        <dt>Time to timeline</dt>
        <dd>
          ${n(t.timelineMs)}
          ${a ? e`<span class="muted">(server: ${a.cache ?? "?"}${a.search_ms === void 0 ? "" : `, search ${Math.round(a.search_ms)} ms`})</span>` : r}
        </dd>
        <dt>Time to first frame</dt>
        <dd>${n(t.firstFrameMs)} <span class="muted">(URL ${n(t.urlMs)})</span></dd>
        <dt>Gap at last file change</dt>
        <dd>${n(t.gapMs)}</dd>
        <dt>Reloaded mid-way</dt>
        <dd>${t.recoveries ? `${t.recoveries}× (last: ${t.lastRecovery ?? "?"})` : "never"}</dd>
        <dt>Stream</dt>
        <dd>${t.stream ?? this._stream}${t.codec ? ` · ${t.codec}` : ""}</dd>
        <dt>Cache</dt>
        <dd>${t.cache ? Cn(t.cache) : "–"}</dd>
        <dt>HD</dt>
        <dd>${this._hd.reason}</dd>
        <dt>HD failures</dt>
        <dd>${t.hdFailures ? `${t.hdFailures}× (last: ${t.lastHdFailure ?? "?"})` : "none"}</dd>
        <dt>Delivery</dt>
        <dd>
          ${t.delivery ?? (this._progressive ? "progressive" : "whole file first (WebKit)")}${this._playing?.file ? ` · ${this._playing.file} file` : ""}
        </dd>
        <dt>Player</dt>
        <dd>
          ${bn(this._player)}
          <span class="modes" role="radiogroup" aria-label="Player">
            ${[["auto", "MSE where possible"], ["file", "File player only"]].map(([t, n]) => e`<label class="option"
                ><input
                  type="radio"
                  name="player-mode"
                  .value=${t}
                  .checked=${this._mode === t}
                  @change=${() => {
			this._setMode(t);
		}}
                /><span>${n}</span></label
              >`)}
          </span>
        </dd>
        <dt>Pictures while dragging</dt>
        <dd>${xn(t.scrub, this._scrubber?.unavailable === !0, this._scrubView?.path)}</dd>
        <dt>Fell back to the file player</dt>
        <dd>${t.fallbacks ? `${t.fallbacks}× (last: ${t.lastFallback ?? "?"})` : "never"}</dd>
        <dt>Day</dt>
        <dd>
          ${this._day ? `${this._day.segments.length} recordings, ${this._day.events.length} events${this._day.complete ? ", final" : ""}${this._day.events_error ? `, event search failed (${this._day.events_error})` : ""}${this._refreshError ? `, last refresh failed (${this._refreshError})` : ""}` : "–"}
        </dd>
        </dl>
      </details>
    </details>`;
	}
	render() {
		let t = this._day, n = this._zone, i = this.hass?.user?.is_admin === !0;
		return e`<div class="page">
      <div class="board-head"><slot name="picker"></slot></div>
      <div class="picture">${this._renderPlayer()}</div>
      <div class="deck">
        <div class="dayline">
          ${Ye({
			date: this._date,
			today: this._today,
			open: this._calendarOpen,
			go: (e) => {
				this._goDay(e);
			},
			toggle: () => {
				this._calendarOpen = !this._calendarOpen;
			}
		})}
          ${this._loading ? e`<span class="muted small">Loading…</span>` : r}
          <span class="clock">${this._cursor === void 0 ? "--:--:--" : v(this._cursor, n, !0)}</span>
        </div>
        ${this._calendarOpen ? e`<rv-calendar
              .year=${this._month.year}
              .month=${this._month.month}
              .days=${this._monthDays}
              .selected=${this._date}
              .today=${this._today}
              .firstDay=${ce(this.hass?.locale?.language)}
              ?loading=${this._monthLoading}
              @rv-month=${(e) => void this._loadMonth(e.detail.year, e.detail.month)}
              @rv-day=${(e) => {
			e.stopPropagation(), this._goDay(e.detail.date);
		}}
            ></rv-calendar>` : r}
        ${this._renderStorage()}
        ${this._error ? Be(Qt(this._error, {
			name: this.cameraName || "This camera",
			offline: this.offline
		}), `Could not load recordings: ${this._error}`, { help: "recordings" }) : r}
        ${this._playFailure ? Be(H(this._playFailure), `Playback failed: ${this._playFailure}`, { help: "recordings" }) : r}
        <div class="timeline-wrap">
          <div class="timeline-head">${this._renderZoom()}</div>
          ${this._renderHover()}
          <rv-timeline
            .day=${t}
            .events=${this._events}
            .view=${this._view}
            .cursor=${this._cursor}
            .timeZone=${n}
            ?centred=${this._timelineStyle === "centred"}
            @rv-view-change=${(e) => {
			this._view = e.detail.view;
		}}
            @rv-seek=${(e) => {
			let t = this._releaseAt(e.detail.time);
			this._endScrub(!0), this.playAt(t);
		}}
            @rv-scrub=${(e) => {
			this._onScrub(e.detail.time);
		}}
            @rv-hover=${(e) => void this._onHover(e.detail)}
            @rv-hover-end=${() => {
			this._hoverSeq += 1, this._hover = void 0, this._scrubbing && this._endScrub(!1);
		}}
          ></rv-timeline>
        </div>
        ${this._renderToolbar()}
        ${t && !t.segments.length && !this._loading ? e`<p class="muted">No recordings on this day.</p>` : r}
      </div>
      <section class="events" aria-labelledby="events-day">
        <div class="events-head">
          <h2 id="events-day">${qe(this._date, this._today)}</h2>
          ${t ? e`<span class="muted">
                ${this._events.length < t.events.length ? `${String(this._events.length)} of ` : ""}${t.events.length}
                ${t.events.length === 1 ? "event" : "events"}
              </span>` : r}
        </div>
        ${this._renderFilters()}
        <div class="list">
          ${t ? e`<rv-event-list
                .events=${this._events}
                .thumbs=${this._thumbs}
                .current=${this._cursor}
                .playing=${this._playing !== void 0}
                .starting=${this._pending}
                .timeZone=${n}
                @rv-pick=${(e) => {
			this._cursor = e.detail.event.start, this._day && (this._view = w(this._view, e.detail.event.start, this._day)), this.playAt(e.detail.event.start);
		}}
                @rv-thumbs-needed=${(e) => void this._loadThumbs(e.detail.times)}
              ></rv-event-list>` : e`<p class="muted">${this._error ? "This day's events could not be read." : "Reading this day's events…"}</p>`}
        </div>
      </section>
      ${i ? e`<div class="foot">${this._renderDebug()}</div>` : r}
    </div>`;
	}
	_poster() {
		let e = this._cursor;
		if (e === void 0 || !this._day) return;
		let t = this._events.find((t) => e >= t.start && e < t.end);
		if (t) {
			let e = v(t.start, this._zone, !0).slice(0, -3);
			return {
				url: this._thumbs.get(t.start),
				caption: `${e} ${ze(t.types)} · ${Fe(t.end - t.start)}`
			};
		}
		return this._day.segments.length ? { caption: v(e, this._zone, !0) } : void 0;
	}
	_renderPlayer() {
		return e`<rv-player
      .rate=${this._rate}
      .note=${this._note}
      .cameraName=${this.cameraName}
      .number=${this.number}
      .poster=${this._poster()}
      .starting=${this._pending}
      @rv-play-request=${() => {
			this._cursor !== void 0 && this.playAt(this._cursor);
		}}
      @rv-paused=${() => {
			this.requestUpdate();
		}}
      @rv-first-frame=${(e) => {
			this._pending = !1;
			let t = this._metrics.codec ?? yn(this._player?.mseStats?.mime);
			this._metrics = {
				...this._metrics,
				firstFrameMs: e.detail.ms,
				codec: t
			}, this._resumeThumbs(), this._clearScrubPicture(), this._preloadNow();
		}}
      @rv-advanced=${(e) => {
			this._onAdvanced(e.detail);
		}}
      @rv-ended=${(e) => {
			this._onEnded(e.detail.segmentId);
		}}
      @rv-time=${(e) => {
			this._onTime(e.detail.time);
		}}
      @rv-player-error=${(e) => {
			this._onPlayerError(e.detail);
		}}
      @rv-pip=${() => {
			this.requestUpdate();
		}}
    >
      <rv-scrub-picture
        slot="over"
        .picture=${this._scrubPicture}
        .pointer=${this._cursor}
        .timeZone=${this._zone}
      ></rv-scrub-picture>
    </rv-player>`;
	}
	static styles = [
		c,
		Je,
		n`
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
      /* The board: the picker and the picture on ink, flush under the band. */
      .board-head {
        padding: 16px 24px 8px;
        background: var(--rv-board);
      }
      .picture {
        padding: 0 24px 16px;
        background: var(--rv-board);
      }
      .picture rv-player {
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
          padding: 16px 24px 0;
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
          padding: 8px 12px;
        }
        .picture {
          position: sticky;
          top: 0;
          z-index: 3;
          padding: 0;
        }
        .picture rv-player {
          max-width: calc(40vh * 16 / 9);
        }
        .deck {
          padding: 14px 12px 20px;
        }
        .events {
          padding: 14px 12px 20px;
        }
        .foot {
          padding: 0 12px 40px;
        }
        .clock {
          font-size: 24px;
        }
        .chip {
          min-height: 44px;
        }
        /* The transport itself (its own container cannot ask its own width). */
        .deck .toolbar {
          gap: 8px;
          height: 44px;
        }
      }
      @supports (height: 100svh) {
        @container (max-width: 600px) {
          .picture rv-player {
            max-width: calc(40svh * 16 / 9);
          }
        }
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
      .timeline-wrap {
        position: relative;
      }
      .hover {
        position: absolute;
        bottom: calc(100% + 6px);
        z-index: 2;
        width: 160px;
        background: var(--rv-board);
        color: var(--rv-on-board);
        box-shadow: 0 6px 18px rgba(0, 0, 0, 0.28);
        font-family: var(--rv-font-cond);
        font-size: 15px;
        font-weight: 600;
        text-align: center;
        pointer-events: none;
      }
      .hover span {
        display: block;
        padding: 4px 6px 5px;
      }
      .hover img,
      .hover .noimg {
        display: block;
        width: 100%;
        aspect-ratio: 16 / 9;
        object-fit: cover;
        background: var(--rv-board);
      }
      /* The transport: one row that never wraps nor changes height. Its own
         container: what fits decides how the speeds and the actions show. */
      .toolbar {
        position: relative;
        container: transport / inline-size;
        display: flex;
        align-items: center;
        gap: 14px;
        height: 40px;
      }
      .toolbar button,
      .toolbar .action {
        min-height: 0;
        height: 40px;
        box-sizing: border-box;
      }
      .toolbar .group {
        display: flex;
        align-items: center;
        gap: 8px;
      }
      .square {
        width: 40px;
        padding: 0;
        display: grid;
        place-items: center;
      }
      .toolbar button.play {
        width: 56px;
        padding: 0;
        display: grid;
        place-items: center;
      }
      .toolbar button.play[aria-busy="true"] svg {
        opacity: 0.6;
      }
      /* Segments: one outline, the chosen one ink-filled. */
      .seg {
        display: flex;
        flex: none;
      }
      .seg button {
        min-width: 44px;
        padding: 0 8px;
        border-radius: 0;
        font-family: var(--rv-font-cond);
        font-size: 16px;
        font-weight: 600;
        font-variant-numeric: tabular-nums;
      }
      .seg button + button {
        margin-left: -1px;
      }
      .seg button[aria-checked="true"],
      .seg button[aria-pressed="true"] {
        position: relative;
        background: var(--rv-text);
        border-color: var(--rv-text);
        color: var(--rv-ground);
      }
      .speed {
        margin-left: auto;
      }
      .speed-cycle {
        display: none;
        margin-left: auto;
        font-family: var(--rv-font-cond);
        font-size: 16px;
        font-weight: 600;
      }
      .more {
        display: none;
      }
      /* What a recording playing allows: quiet, always there, dimmed until then. */
      .secondary {
        display: flex;
        align-items: center;
        gap: 4px;
      }
      .action {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        padding: 0 8px;
        border-color: transparent;
        background: transparent;
        color: var(--rv-text);
        font-size: 15px;
        font-weight: 500;
        white-space: nowrap;
        text-decoration: none;
      }
      a.action:hover {
        text-decoration: underline;
      }
      .action:disabled {
        opacity: 0.45;
      }
      .action svg {
        flex: none;
        width: 20px;
        height: 20px;
      }
      .action[aria-pressed="true"] {
        background: var(--rv-text);
        color: var(--rv-ground);
      }
      .saved-status {
        display: contents;
      }
      /* Not room for the actions' words: their icons, titled. */
      @container transport (max-width: 1000px) {
        .action {
          width: 40px;
          padding: 0;
          justify-content: center;
        }
        .action .text {
          display: none;
        }
      }
      /* A phone: the speeds one square that cycles, the actions behind "More". */
      @container transport (max-width: 576px) {
        .toolbar button,
        .toolbar .action {
          height: 44px;
        }
        .square {
          width: 44px;
        }
        .speed {
          display: none;
        }
        .speed-cycle,
        .more {
          display: grid;
        }
        .secondary {
          display: none;
          position: absolute;
          right: 0;
          top: calc(100% + 4px);
          z-index: 4;
          flex-direction: column;
          align-items: stretch;
          gap: 0;
          padding: 4px;
          background: var(--rv-ground);
          border: 1px solid var(--rv-rule-strong);
        }
        .more-open .secondary {
          display: flex;
        }
        .secondary .action {
          width: auto;
          padding: 0 14px 0 8px;
          justify-content: flex-start;
        }
        .secondary .action .text {
          display: inline;
        }
      }
      /* The timeline's head: its span, out and in. */
      .timeline-head {
        display: flex;
        justify-content: flex-end;
        margin-bottom: 4px;
      }
      .zoom-step {
        display: flex;
        align-items: center;
        gap: 4px;
      }
      .zoom-step .square {
        width: 34px;
        height: 34px;
        min-height: 0;
      }
      .zoom-step .span {
        min-width: 44px;
        text-align: center;
        font-family: var(--rv-font-cond);
        font-size: 13px;
        font-weight: 600;
        color: var(--rv-muted);
      }
      .filters {
        display: flex;
        flex-wrap: nowrap;
        align-items: center;
        gap: 8px;
        overflow-x: auto;
        scrollbar-width: none;
      }
      .filters .label {
        flex: none;
        color: var(--rv-muted);
        font-size: 13px;
        font-weight: 500;
      }
      .chip {
        flex: none;
        display: inline-flex;
        align-items: center;
        gap: 8px;
        min-height: 34px;
        padding: 0 14px 0 8px;
        border: 1px solid var(--rv-rule);
        font-size: 15px;
        font-weight: 500;
        white-space: nowrap;
      }
      .chip svg {
        width: 18px;
        height: 18px;
      }
      .chip .count {
        color: var(--rv-muted);
        font-weight: 400;
      }
      .chip[aria-pressed="true"] {
        background: var(--rv-text);
        border-color: var(--rv-text);
        color: var(--rv-ground);
      }
      .chip[aria-pressed="true"] .count {
        color: inherit;
        opacity: 0.75;
      }
      .chip[aria-pressed="true"]:hover {
        background: var(--rv-text);
      }
      .chip.plain {
        padding: 0 14px;
      }
      .clear {
        flex: none;
        white-space: nowrap;
      }
      .debug dl {
        font-size: 13px;
      }
      .setups {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
        gap: 4px 14px;
      }
      .modes {
        display: flex;
        flex-wrap: wrap;
        gap: 4px 14px;
        margin-top: 4px;
      }
      .tech {
        margin-top: 12px;
      }
      .check {
        display: flex;
        flex-direction: column;
        gap: 12px;
        margin-top: 10px;
        padding-top: 12px;
        border-top: 2px solid var(--rv-rule-strong);
      }
      .check h3 {
        margin: 0;
        font-family: var(--rv-font-cond);
        font-size: 21px;
      }
      .check p {
        margin: 0;
      }
      .check .support > .actions {
        margin: 6px 0 10px;
      }
      .reports {
        list-style: none;
        margin: 0;
        padding: 0;
        border-top: 1px solid var(--rv-rule);
      }
      .reports li {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 4px 12px;
        padding: 6px 0;
        border-bottom: 1px solid var(--rv-rule);
      }
      .reports .when {
        flex: 1;
        min-width: 14em;
        font-size: 15px;
      }
    `
	];
}, _n = (e) => new Promise((t) => {
	setTimeout(t, e);
}), vn = (e) => `${Math.round(e / 1e6)} MB`;
function yn(e) {
	return /codecs="?([^",]+)/.exec(e ?? "")?.[1] ?? null;
}
function bn(e) {
	let t = e?.mseStats;
	if (!t) return e?.current ? "file player" : "–";
	let n = [
		t.api,
		t.mime.replace(/^video\/mp4; codecs=/, ""),
		`${t.windows} windows, ${(t.bytes / 1e6).toFixed(1)} MB${t.lastWaitMs === void 0 ? "" : `, last in ${Math.round(t.lastWaitMs)} ms`}`,
		`${Math.round(t.ahead)} s ahead, ${Math.round(t.behind)} s behind`,
		`${t.trims} trims`,
		`from ${t.source === "cut" ? "Reolink protocol cut" : "download"}` + (t.switches ? ` (${t.switches} source switches)` : "")
	];
	t.streaming === !1 && n.push("the browser asked to pause fetching"), t.nudges && n.push(`nudged on ${String(t.nudges)}×`);
	let r = e.lastRefusal;
	return r && n.push(`play() last refused: ${r.text}`), n.join(" · ");
}
function xn(e, t, n) {
	if (n?.how === "none") return `not here: ${n.why ?? "no way to paint them"}`;
	let r = n ? `painted with ${n.how}${n.why ? ` (${n.why})` : ""} · ` : "";
	if (t) return `${r}the scrub session could not open: the buffer only`;
	let i = n?.failure ? ` · last picture not shown: ${n.failure}` : "";
	if (!e) return `${r}none yet${i}`;
	let a = `${String(e.shown)} shown of ${String(e.asked)} asked${e.missed ? `, ${String(e.missed)} missed` : ""}`;
	return `${r}${e.last ? `${a} (last: ${e.last})` : a}${i}`;
}
function Sn(e, t, n) {
	return n ? "cached file (Range)" : e ? "progressive" : t ? "whole file first (to seek)" : "whole file first (WebKit)";
}
function Cn(e) {
	let t = `${(e.bytes / 1e6).toFixed(1)} MB`, n = wn(e), r = n ? ` · ${n}` : "";
	if (e.error) return `failed: ${e.error}${r}`;
	let i = typeof e.stopped_ms == "number" ? `copied to ${(e.stopped_ms / 6e4).toFixed(1)} min (${t})` : void 0, a = e.complete ? `cached (${t})` : i ?? `filling (${t} so far)`;
	if (n) return `${a}${r}`;
	if (typeof e.cut_error == "string") return `${a} · Reolink protocol cut not used: ${e.cut_error}`;
	let o = e.cut;
	if (!o) return a;
	let s = typeof o.first_fragment_ms == "number" ? `first fragment ${Math.round(o.first_fragment_ms)} ms` : "no fragment", c = o.login === "new" ? ", new login" : o.login ? ", shared login" : "";
	return `${a} · Reolink protocol cut: ${o.error ? `failed (${o.error})` : `${s}${c}`}`;
}
function Y(e) {
	if (e.cut_waiting === !0) return "Waiting for the doorbell to finish sending another recording…";
	let t = e.sd_cut;
	if (!t) return;
	if (typeof t.media_s != "number") return "Asking the doorbell for this recording…";
	let n = typeof t.length_s == "number" ? ` of ${String(Math.round(t.length_s))}` : "";
	return `Fetching the recording from the doorbell: ${String(Math.round(t.media_s))}${n} s`;
}
function wn(e) {
	let t = e.sd_cut;
	if (!t) return e.cut_waiting === !0 ? "from the doorbell: waiting while it sends another recording" : void 0;
	let n = [typeof t.first_fragment_ms == "number" ? `first fragment ${String(Math.round(t.first_fragment_ms))} ms` : typeof t.first_chunk_ms == "number" ? `first bytes ${String(Math.round(t.first_chunk_ms))} ms` : "nothing yet"];
	if (typeof t.media_s == "number") {
		let e = typeof t.length_s == "number" ? ` of ${String(Math.round(t.length_s))}` : "";
		n.push(`${String(Math.round(t.media_s))}${e} s`);
	}
	return typeof t.spans == "number" && t.spans > 1 && n.push(`${String(t.spans)} tries`), typeof e.cut_wait_ms == "number" && e.cut_wait_ms >= 1e3 && n.push(`waited ${String(Math.round(e.cut_wait_ms / 1e3))} s for another recording`), t.codec && n.push(t.codec === "h265" ? "H.265" : "H.264"), `from the doorbell: ${n.join(", ")}`;
}
function Tn() {
	try {
		let e = window.localStorage.getItem(cn);
		if (e && $e.includes(e)) return e;
	} catch {}
	return et(navigator.userAgent);
}
function En() {
	try {
		return window.localStorage.getItem(ln) === "file" ? "file" : "auto";
	} catch {
		return "auto";
	}
}
function Dn(e) {
	try {
		window.localStorage.setItem(ln, e);
	} catch {}
}
function On(e) {
	try {
		window.localStorage.setItem(cn, e);
	} catch {}
}
function X(e) {
	return `${String(e)}×`;
}
function Z(e) {
	if (e >= 36e5) {
		let t = Math.round(e / 36e5);
		return `${String(t)} ${t === 1 ? "hour" : "hours"}`;
	}
	let t = Math.round(e / D);
	return `${String(t)} ${t === 1 ? "minute" : "minutes"}`;
}
function kn(e) {
	return e >= 36e5 ? `${Math.round(e / 36e5)} h` : `${Math.round(e / D)} min`;
}
customElements.get("rv-playback") || customElements.define("rv-playback", gn);
function Q(e, t) {
	return `${e.segment_id}|${e.stream}|${t.start}`;
}
function $(e) {
	return e < 1e6 ? `${Math.max(1, Math.round(e / 1e3))} KB` : `${(e / 1e6).toFixed(1)} MB`;
}
function An(e, t, n) {
	let r = document.createElement("a");
	r.href = t, r.download = n, r.hidden = !0, e.appendChild(r), r.click(), r.remove();
}
//#endregion
export { an as CHECK_SESSION_MIN, tn as EVENTS_RETRIES, G as EVENTS_RETRY_MS, J as PRELOAD_LEAD_MS, en as PROGRESSIVE_SEEK_LIMIT_MS, on as PROGRESS_EVERY_MS, rn as RECOVER_EVERY_MS, gn as RvPlayback, hn as SCRUB_HOLD_MS, U as SHORTCUT_STEP_MS, K as STALE_TODAY_S, q as THUMB_PAUSE_MAX_MS, W as TODAY_REFRESH_MS, Ct as a, A as c, $ as clipSize, Sn as deliveryOf, Cn as describeCache, bn as describePlayer, xn as describeScrub, Y as doorbellNote, St as i, Dt as n, xt as o, Ot as r, X as rateLabel, _t as s, Q as saveKey, Z as spanWords, $t as t, yn as videoCodec };
