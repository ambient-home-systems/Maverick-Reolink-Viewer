import { i as e, n as t, o as n, r, s as i } from "./lit-xoJTt6H1.js";
import { A as a, At as o, Bt as s, D as c, Dt as l, E as u, Et as d, F as f, Gt as p, I as m, Kt as h, L as g, Lt as _, M as v, Mt as y, O as b, Ot as x, P as ee, Q as te, Rt as S, S as C, T as ne, U as w, Vt as re, a as T, at as E, b as D, c as O, ct as ie, d as ae, ft as oe, i as se, jt as ce, l as le, o as ue, ot as de, r as fe, s as pe, st as me, u as he, w as ge, x as _e, zt as ve } from "./live-DCNJaEAH.js";
import { $ as ye, B as be, D as k, G as xe, H as Se, L as Ce, N as we, Q as Te, U as A, W as j, X as M, Z as Ee, a as De, at as Oe, ct as ke, d as Ae, dt as je, et as N, ft as Me, ht as Ne, lt as Pe, m as Fe, mt as Ie, nt as P, ot as Le, pt as Re, q as ze, r as Be, rt as Ve, st as F, tt as He, u as Ue, ut as I, v as We, z as L } from "./home-B-O3GuvV.js";
import { i as R, n as Ge, r as Ke, t as qe } from "./day-control-CVetUryW.js";
import { a as Je, i as Ye, n as Xe, o as Ze, r as Qe, t as $e } from "./explain-9mVx3C90.js";
import { B as et, g as tt, m as nt, n as rt, s as it, x as at } from "./findings--ar7hW9E.js";
import { c as ot, i as st, l as ct, n as lt, o as ut, r as dt, s as ft, u as pt } from "./playback-view-Dcyj4E9E.js";
//#region src/playback/event-filters.ts
var mt = "reolink-viewer-event-filters";
function ht() {
	try {
		return window.localStorage;
	} catch {
		return null;
	}
}
function gt(e) {
	try {
		let t = JSON.parse(e?.getItem("reolink-viewer-event-filters") ?? "{}");
		return t && typeof t == "object" && !Array.isArray(t) ? t : {};
	} catch {
		return {};
	}
}
function _t(e, t = ht()) {
	let n = gt(t)[e];
	if (!n || typeof n != "object") return;
	let { only: r, hideMotion: i } = n;
	return {
		only: Array.isArray(r) ? r.filter((e) => typeof e == "string") : [],
		hideMotion: i === !0
	};
}
function vt(e, t, n = ht()) {
	if (!n) return;
	let r = new Map(Object.entries(gt(n)));
	r.delete(e), r.set(e, {
		only: [...t.only],
		hideMotion: t.hideMotion
	});
	let i = [...r].slice(-100);
	try {
		n.setItem(mt, JSON.stringify(Object.fromEntries(i)));
	} catch {}
}
//#endregion
//#region src/playback/player.ts
var yt = 3e3, bt = 300, z = [
	.5,
	1,
	2,
	4,
	8
], xt = class extends t {
	static properties = {
		muted: { type: Boolean },
		rate: { type: Number },
		note: { attribute: !1 },
		message: { attribute: !1 },
		action: { attribute: !1 },
		cameraName: { attribute: !1 },
		number: { attribute: !1 },
		poster: { attribute: !1 },
		starting: { attribute: !1 },
		ratio: { attribute: !1 },
		_natural: { state: !0 },
		_shown: { state: !0 },
		_chrome: { state: !0 },
		_full: { state: !0 },
		_active: { state: !0 },
		_paused: { state: !0 },
		_waiting: { state: !0 },
		_started: { state: !0 },
		_pip: { state: !0 }
	};
	_kept;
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
	_zoom = new le(this, {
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
		for (let e of [0, 1]) T(this._video(e)).catch(() => void 0);
	}
	_focusBefore;
	get full() {
		return this._full;
	}
	toggleFull() {
		this._full ? this.exitFull() : this.enterFull();
	}
	enterFull() {
		this._full || (this._focusBefore = Ct(), this._full = !0, this._emit("rv-full", { full: !0 }), me(this, () => this._full).then((e) => {
			this._full ? this._fullHow = e : ie(this, e);
		}), this.updateComplete.then(() => {
			this._full && this.renderRoot.querySelector(".frame")?.focus({ preventScroll: !0 });
		}));
	}
	exitFull() {
		if (!this._full) return;
		this._full = !1, this._emit("rv-full", { full: !1 });
		let e = this._fullHow === "native" && document.fullscreenElement !== null;
		ie(this, this._fullHow), this._fullHow = "none";
		let t = this._focusBefore;
		this._focusBefore = void 0;
		let n = () => {
			let e = Ct();
			(!e || e === document.body || this.shadowRoot?.contains(e) || e === this) && (t?.isConnected && t !== document.body ? t.focus({ preventScroll: !0 }) : (this.shadowRoot?.activeElement)?.blur());
		};
		n(), e && document.addEventListener("fullscreenchange", n, { once: !0 });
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
			!this._paused && !this._keyboardOnChrome() && (this._chrome = !1);
		}, yt));
	}
	_keyboardOnChrome() {
		let e = this.shadowRoot?.activeElement;
		return e instanceof HTMLElement && e.tagName === "BUTTON" && e.matches(":focus-visible");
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
				}, bt);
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
			if (this._pip) for (let e of [0, 1]) await T(this._video(e));
			else await se(e);
		} catch {}
	}
	_onPipChange = () => {
		let e = ue(this._video(0)) || ue(this._video(1));
		e !== this._pip && (this._pip = e, this._emit("rv-pip", { pip: e }));
	};
	_carryPip(e, t) {
		e && t && ue(e) && pe(e, t);
	}
	updated(e) {
		if ((e.has("_paused") || e.has("_started")) && (this._wake(), e.has("_paused") && this._emit("rv-paused", { paused: this._paused })), e.has("rate")) for (let e of [0, 1]) this._applyRate(this._video(e));
		this._zoom.bind(this.renderRoot.querySelector(".frame"), this.renderRoot.querySelector(".zoom"));
		let t = this.shape;
		this._shown && this._kept === void 0 && (this._kept = t);
		let n = String(t);
		this.style.getPropertyValue("--ratio") !== n && this.style.setProperty("--ratio", n);
	}
	get shape() {
		return this._kept ?? this.ratio ?? this._natural ?? 16 / 9;
	}
	_learnShape(e, t) {
		this._natural === void 0 && e > 0 && t > 0 && (this._natural = e / t);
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
			let i = new D(t, n.mse, (t) => {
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
		r && this._fail(n.message, r, n instanceof _e);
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
		let n = t.target;
		e === this._active && this._learnShape(n.videoWidth, n.videoHeight);
		let r = this._pendingOffset[e];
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
		let t = this._waiting || this._requestedAt !== void 0 && this.note ? this.note : void 0, n = this._zoom.zoomed, i = this.poster, a = i?.url !== void 0 && !this._shown, o = !this._started && !this.starting, s = this._stateLabel, c = this.cameraName || "Camera", l = !this._shown && !a && !this._full, u = this.shape >= 2;
		return e`<div
      class="frame ${n ? "zoomed" : ""} ${this._chrome ? "" : "quiet"} ${l ? "bare" : ""} ${this._full ? "full" : ""} ${u ? "wide" : ""}"
      tabindex="0"
      role="group"
      aria-label=${`${c}: the recording`}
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
        ${a ? e`<img
              class="poster"
              src=${i.url ?? ""}
              alt=""
              @load=${(e) => {
			let t = e.target;
			this._learnShape(t.naturalWidth, t.naturalHeight);
		}}
            />` : r}
        ${this._renderVideo(0)}${this._renderVideo(1)}
      </div>
      <slot name="over"></slot>
      <div class="message ${this.message ? "on" : ""}" role="status">${this.message ? e`<span class="what">${this.message.text}</span>${this.message.advice ? e`<span class="small">${this.message.advice}</span>` : r}` : r}${this.message && this.action ? e`<button @click=${this.action.go}>${this.action.label}</button>` : r}</div>
      ${o && !this.message ? i ? e`<div class="idle">
              <button
                class="big-play"
                aria-label=${`Play ${i.caption}`}
                title="Play (Space)"
                aria-keyshortcuts="Space k"
                @click=${() => {
			this._emit("rv-play-request", {});
		}}
              >
                ${E("play")}
              </button>
              <p class="caption">${i.caption}</p>
            </div>` : e`<p class="empty">Pick an event or a time on the timeline to play it.</p>` : r}
      <div class="chrome">
        ${this._full && this.number !== void 0 ? e`<span class="num board-num" aria-hidden="true">${this.number}</span>` : r}
        <span class="state ${s ? "" : "none"}" role="status">${s ?? ""}</span>
        <div class="label"></div>
        ${this._full ? e`<div class="rail">
              <slot name="rail"></slot>
              <span class="name">${c}</span>
            </div>` : r}
        <div class="buttons">
          <button
            class="corner-button"
            aria-label=${this.muted ? "Sound on" : "Sound off"}
            aria-pressed=${this.muted ? "false" : "true"}
            title=${this.muted ? "Unmute (M)" : "Mute (M)"}
            aria-keyshortcuts="m"
            @click=${() => {
			this.toggleSound();
		}}
          >
            ${E(this.muted ? "soundOff" : "sound")}
          </button>
          <button
            class="corner-button"
            aria-label=${this._full ? "Exit full screen" : "Full screen"}
            title=${this._full ? "Exit full screen (F)" : "Full screen (F)"}
            aria-keyshortcuts="f"
            @click=${() => {
			this.toggleFull();
		}}
          >
            ${E(this._full ? "exitFull" : "enterFull")}
          </button>
        </div>
      </div>
      ${n ? e`<div class="zoom-pill" role="status">
            ${he(this._zoom.zoom)}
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
      ${t ? e`<div class="note" role="status">${St(t)}</div>` : r}
    </div>`;
	}
	static styles = [
		b,
		c,
		u,
		ae,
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
      /* The camera's shape (--ratio, set on the host), 16:9 until known. */
      .frame {
        position: relative;
        width: 100%;
        aspect-ratio: var(--ratio, 16 / 9);
        /* Its height asked by the idle Play (a short panorama's). */
        container: frame / size;
        background: var(--rv-board);
        color: var(--rv-on-board);
        overflow: hidden;
        /* A pinch is ours (zoom); a one-finger scroll stays the page's. */
        touch-action: pan-x pan-y;
        cursor: pointer;
      }
      /* The shared focus ring, on ink: every control here sits on the board. */
      button:focus-visible {
        outline: 2px solid var(--rv-on-board);
        outline-offset: 2px;
      }
      /* The picture's focus ring: drawn over the video (an outline inside
         the frame is painted under its children), inset by 4 px. */
      .frame {
        outline: none;
      }
      .frame::after {
        content: "";
        position: absolute;
        inset: 4px;
        z-index: 5;
        border: 2px solid var(--rv-on-board);
        pointer-events: none;
        visibility: hidden;
      }
      .frame:focus-visible::after {
        visibility: visible;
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
      /* Inside the ink, however narrow the picture. */
      .state,
      .caption {
        max-width: calc(100% - 60px);
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        box-sizing: border-box;
      }
      /* The shade at the foot, under the buttons (the name is said in full screen only). */
      .label {
        position: absolute;
        left: 0;
        right: 0;
        bottom: 0;
        z-index: 1;
        box-sizing: border-box;
        height: 56px;
        padding: 0;
      }
      /* No picture: the number alone, in a frame whose edge is a hairline on the ink. */
      .bare .label,
      .bare .buttons {
        display: none;
      }
      .frame.bare {
        box-shadow: inset 0 0 0 1px var(--rv-board-rule);
      }
      /* Full screen: an ink rail at the foot (the page's previous event,
         Play, next event and the time; the camera's name; the buttons at its
         right end), fading with the rest. */
      .full .label {
        display: none;
      }
      .rail {
        position: absolute;
        left: 0;
        right: 0;
        bottom: 0;
        z-index: 2;
        box-sizing: border-box;
        display: flex;
        align-items: center;
        gap: 14px;
        height: 56px;
        padding: 0 104px 0 14px;
        background: var(--rv-board);
        color: var(--rv-on-board);
      }
      .rail .name {
        min-width: 0;
        margin-left: auto;
        color: var(--rv-on-board-muted);
      }
      .full .buttons {
        right: 14px;
        bottom: 11px;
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
      @media (hover: hover) {
        .big-play:hover:not(:disabled) {
          background: var(--rv-on-board);
          opacity: 0.88;
        }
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
      /* A panorama idle: the caption at the foot-left, clear of the corner
         buttons, over the shade; Play alone in the middle. */
      .wide .idle {
        z-index: 2;
      }
      .wide .idle .caption {
        position: absolute;
        left: 14px;
        bottom: 14px;
        max-width: calc(100% - 120px);
      }
      /* A short frame (a panorama on a phone): a smaller Play, its 44 px
         width kept for a finger. */
      @container frame (max-height: 159px) {
        .big-play {
          width: 44px;
          height: 36px;
        }
        .big-play svg {
          width: 20px;
          height: 20px;
        }
        /* The caption on the corner buttons' line, clear of Play. */
        .wide .idle .caption {
          left: 8px;
          bottom: 6px;
        }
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
        /* Solid ink: its small line reads at 4.5:1 over any picture. */
        background: var(--rv-board);
        text-align: center;
        pointer-events: none;
      }
      /* What the board says in place of the picture: the same two lines, kept. */
      .message {
        display: none;
      }
      /* Centred by its margins, not a transform: on whole pixels, no seam at an odd width. */
      .message.on {
        position: absolute;
        inset: 0;
        margin: auto;
        z-index: 2;
        width: max-content;
        height: max-content;
        max-width: calc(100% - 40px);
        display: flex;
        flex-direction: column;
        gap: 4px;
        padding: 8px 14px;
        background: var(--rv-board);
        text-align: center;
        pointer-events: none;
      }
      .note .what,
      .message .what {
        font-family: var(--rv-font-cond);
        font-size: 17px;
        font-weight: 600;
      }
      /* A short message centred on the board: lines of even length. */
      .message,
      .note {
        text-wrap: balance;
      }
      .message button {
        align-self: center;
        min-height: 44px;
        margin-top: 8px;
        padding: 0 20px;
        border: 1px solid var(--rv-on-board);
        border-radius: 2px;
        background: transparent;
        color: var(--rv-on-board);
        font: 500 15px var(--rv-font);
        pointer-events: auto;
        cursor: var(--rv-pointer, pointer);
      }
      .message button:hover:not(:disabled) {
        background: rgba(244, 244, 241, 0.12);
      }
      .message button:focus-visible {
        outline-color: var(--rv-on-board);
      }
      .message .small,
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
        .rail {
          padding-right: 124px;
        }
        .full .buttons {
          bottom: 6px;
        }
        .zoom-pill button {
          min-height: 44px;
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
function St(t) {
	let n = t.indexOf(": ");
	return n < 0 ? e`<span class="what">${t}</span>` : e`<span class="what">${t.slice(0, n)}</span><span class="small">${t.slice(n + 2)}</span>`;
}
customElements.get("rv-player") || customElements.define("rv-player", xt);
function Ct() {
	let e = document.activeElement;
	for (; e?.shadowRoot?.activeElement;) e = e.shadowRoot.activeElement;
	return e instanceof HTMLElement ? e : null;
}
//#endregion
//#region src/playback/scrub-client.ts
var wt = (e) => "data" in e, Tt = 1;
function Et(e, t) {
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
var Dt = 5e3, Ot = class {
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
	async ask(e, t = Dt) {
		let n = Math.round(e);
		await this._ready;
		let r = this._now();
		if (this._closed || this._socket.readyState !== Tt) return {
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
			let { seq: r, ...i } = Et(e, n);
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
}, kt = 6e4, At = class {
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
				wt(n) ? this._active && (this.counts.shown += 1, this._options.show(n)) : (this.counts.missed += 1, this._options.miss?.(n), n.error === "the scrub session closed" && (this._session = void 0));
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
		}, kt));
	}
}, jt = 65536;
function* B(e, t, n) {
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
function V(e, t, n, r = 0) {
	for (let i of B(e, t.body + r, t.end)) if (i.type === n) return i;
}
function Mt(e, t, ...n) {
	let r = t;
	for (let t of n) {
		if (!r) return;
		r = V(e, r, t);
	}
	return r;
}
function Nt(e) {
	let t = new DataView(e.buffer, e.byteOffset, e.byteLength), n = [...B(e, 0, e.length)].find((e) => e.type === "moov");
	if (n) for (let r of B(e, n.body, n.end)) {
		if (r.type !== "trak") continue;
		let i = Mt(e, r, "mdia", "hdlr");
		if (!i || String.fromCharCode(...e.subarray(i.body + 8, i.body + 12)) !== "vide") continue;
		let a = V(e, r, "tkhd"), o = Mt(e, r, "mdia", "mdhd"), s = Mt(e, r, "mdia", "minf", "stbl", "stsd");
		if (!a || !o || !s) continue;
		let c = t.getUint32(a.body + (e[a.body] === 1 ? 20 : 12)), l = t.getUint32(o.body + (e[o.body] === 1 ? 20 : 12)), u;
		for (let t of B(e, s.body + 8, s.end)) {
			u = t;
			break;
		}
		if (!u) continue;
		let d = [...B(e, u.body + 78, u.end)].find((e) => e.type === "avcC" || e.type === "hvcC"), f = {
			trackId: c,
			timescale: l,
			entry: u.type,
			description: d ? e.slice(d.body, d.end) : void 0,
			width: t.getUint16(u.body + 24),
			height: t.getUint16(u.body + 26),
			defaultDuration: 0,
			defaultSize: 0,
			defaultFlags: 0
		}, p = V(e, n, "mvex");
		for (let n of p ? B(e, p.body, p.end) : []) n.type === "trex" && t.getUint32(n.body + 4) === c && (f.defaultDuration = t.getUint32(n.body + 12), f.defaultSize = t.getUint32(n.body + 16), f.defaultFlags = t.getUint32(n.body + 20));
		return f;
	}
}
function Pt(e, t) {
	let n = new DataView(e.buffer, e.byteOffset, e.byteLength), r = [];
	for (let i of B(e, 0, e.length)) if (i.type === "moof") for (let a of B(e, i.body, i.end)) {
		if (a.type !== "traf") continue;
		let o = V(e, a, "tfhd");
		if (!o || n.getUint32(o.body + 4) !== t.trackId) continue;
		let s = n.getUint32(o.body) & 16777215;
		if (s & 1) continue;
		let c = o.body + 8;
		s & 2 && (c += 4);
		let l = t.defaultDuration, u = t.defaultSize, d = t.defaultFlags;
		s & 8 && (l = n.getUint32((c += 4) - 4)), s & 16 && (u = n.getUint32((c += 4) - 4)), s & 32 && (d = n.getUint32(c));
		let f = V(e, a, "tfdt"), p = f ? e[f.body] === 1 ? Number(n.getBigUint64(f.body + 4)) : n.getUint32(f.body + 4) : 0, m = i.start;
		for (let o of B(e, a.body, a.end)) {
			if (o.type !== "trun") continue;
			let a = n.getUint32(o.body) & 16777215, s = n.getUint32(o.body + 4), c = o.body + 8;
			a & 1 && (m = i.start + n.getInt32((c += 4) - 4));
			let f;
			a & 4 && (f = n.getUint32((c += 4) - 4));
			for (let i = 0; i < s; i += 1) {
				let o = a & 256 ? n.getUint32((c += 4) - 4) : l, s = a & 512 ? n.getUint32((c += 4) - 4) : u, h = a & 1024 ? n.getUint32((c += 4) - 4) : d;
				a & 2048 && (c += 4), i === 0 && f !== void 0 && (h = f), !(h & jt) && m + s <= e.length && r.push({
					timeS: p / t.timescale,
					data: e.subarray(m, m + s)
				}), m += s, p += o;
			}
		}
	}
	return r;
}
function Ft(e) {
	return (/codecs="([^"]*)"/.exec(e)?.[1] ?? "").split(",").map((e) => e.trim()).find((e) => /^(avc|hev|hvc)/.test(e));
}
var It = 3e3;
function Lt() {
	let e = window;
	return {
		VideoDecoder: typeof e.VideoDecoder == "function" ? e.VideoDecoder : void 0,
		EncodedVideoChunk: e.EncodedVideoChunk
	};
}
function Rt() {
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
async function zt(e, t, n, r = Rt()) {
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
					n(/* @__PURE__ */ Error(`no frame within ${String(It)} ms`));
				}, It);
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
var H = (e) => `${e.toFixed(1)} ms`;
function U(e) {
	if (!e.length) return;
	let t = [...e].sort((e, t) => e - t), n = Math.floor(t.length / 2);
	return t.length % 2 ? t[n] : ((t[n - 1] ?? 0) + (t[n] ?? 0)) / 2;
}
var Bt = (e) => `${String(Math.round(e / 1024))} KB`;
function Vt(e, t, n, r, i) {
	let a = r.map((e) => e.data.length), o = U(r.slice(1).map((e, t) => e.timeS - (r[t]?.timeS ?? e.timeS)).filter((e) => e > 0)), s = r.length > 1 ? (r.at(-1)?.timeS ?? 0) - (r[0]?.timeS ?? 0) : 0, c = `${e} ${t} ${String(n.width)}×${String(n.height)}: ${String(r.length)} key frame${r.length === 1 ? "" : "s"}` + (r.length > 1 ? ` in ${s.toFixed(1)} s of media, every ${(o ?? 0).toFixed(1)} s` : "") + (a.length ? `, ${Bt(Math.min(...a))}–${Bt(Math.max(...a))} (median ${Bt(U(a) ?? 0)})` : "");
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
	let [l, ...u] = i.decodeMs, d = U(u.length ? u : i.decodeMs), f = U(i.drawMs), p = d !== void 0 && d <= 30;
	return {
		text: `${c} · ${d === void 0 ? `VideoDecoder decoded none${i.error ? ` (${i.error})` : ""}` : `VideoDecoder: one in ${H(d)} (median of ${String(u.length || i.decodeMs.length)}${u.length ? `; the first ${H(l)}` : ""})` + (f === void 0 ? "" : `, drawn on a canvas in ${H(f)}`) + (i.width ? ` at ${String(i.width)}×${String(i.height ?? 0)}` : "") + (i.error ? ` · then failed: ${i.error}` : "") + ` · gate 30 ms: ${p ? "passes" : "fails"}`}`,
		short: d === void 0 ? `${e}: none decoded` : `${e} ${H(d)} to decode (VideoDecoder)${o ? `, every ${o.toFixed(1)} s` : ""}`,
		decodeMs: d
	};
}
//#endregion
//#region src/playback/scrub-paint.ts
var W = 2e3;
function Ht(e) {
	if (e.kind !== "fmp4" || !e.codec) return;
	let t = Nt(e.init), n = t ? Pt(e.data, t)[0] : void 0;
	if (t && n) return {
		track: t,
		codec: e.codec,
		data: n.data,
		timeS: n.timeS
	};
}
var Ut = class {
	_codecs;
	_decoder;
	_config = "";
	_waiting;
	constructor(e = Lt()) {
		this._codecs = e;
	}
	get available() {
		return this._codecs.VideoDecoder !== void 0;
	}
	async paint(e, t) {
		let n = Ht(e), r = this._codecs.VideoDecoder;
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
				}, W);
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
function Wt() {
	let e = window, t = e.ManagedMediaSource ?? e.MediaSource;
	return typeof t == "function" ? t : void 0;
}
function Gt(e, t, n) {
	return new Promise((r) => {
		let i = setTimeout(() => {
			e.removeEventListener(t, a), r(!1);
		}, n), a = () => {
			clearTimeout(i), e.removeEventListener(t, a), r(!0);
		};
		e.addEventListener(t, a);
	});
}
function G(e) {
	let t = e.error;
	return t ? ` (video error ${String(t.code)}${t.message ? `: ${t.message}` : ""})` : "";
}
async function Kt(e, t, n, r) {
	let i = { refused: !1 }, a = () => {
		i.refused = !0;
	};
	e.addEventListener("error", a, { once: !0 });
	let o = Gt(e, "updateend", W);
	try {
		r();
	} catch (r) {
		throw e.removeEventListener("error", a), Error(`${n} was refused: ${r instanceof Error ? r.message : String(r)}${G(t)}`, { cause: r });
	}
	let s = await o;
	if (e.removeEventListener("error", a), i.refused) throw Error(`${n} was refused${G(t)}`);
	if (!s) throw Error(`${n} was not taken within ${String(W / 1e3)} s${G(t)}`);
}
function qt(e, t, n) {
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
var Jt = class {
	_ctor;
	_source;
	_buffer;
	_codec = "";
	_init;
	_url;
	_failure;
	constructor(e = Wt()) {
		this._ctor = e;
	}
	get available() {
		return this._ctor !== void 0;
	}
	get lastFailure() {
		return this._failure;
	}
	async paint(e, t) {
		let n = Ht(e), r = this._ctor;
		if (!r) return !1;
		if (!n) return this._failure = "the picture has no key frame this browser can read", !1;
		try {
			if (!this._buffer || n.codec !== this._codec) {
				this.close(t);
				let e = new r();
				this._source = e, t.disableRemotePlayback = !0, this._url = URL.createObjectURL(e);
				let i = Gt(e, "sourceopen", W);
				if (t.src = this._url, !await i) throw Error(`the source did not open${G(t)}`);
				try {
					this._buffer = e.addSourceBuffer(`video/mp4; codecs="${n.codec}"`);
				} catch (e) {
					throw Error(`${n.codec} was refused: ${e instanceof Error ? e.message : String(e)}`, { cause: e });
				}
				this._codec = n.codec, this._init = void 0;
			}
			let i = this._buffer;
			i.buffered.length && await Kt(i, t, "the removal of the last picture", () => {
				i.remove(0, Infinity);
			}), (!this._init || !Yt(this._init, e.init)) && (await Kt(i, t, "the init segment", () => {
				i.appendBuffer(e.init);
			}), this._init = e.init), await Kt(i, t, "the picture", () => {
				i.appendBuffer(e.data);
			});
			let a = this._end(), o = n.timeS + .001, s = qt(t, o, W);
			if (t.currentTime = o, !await s) {
				let e = Array.from({ length: i.buffered.length }, (e, t) => `${i.buffered.start(t).toFixed(2)}–${i.buffered.end(t).toFixed(2)} s`).join(", ");
				throw Error(`the video did not show it within ${String(W / 1e3)} s (ready state ${String(t.readyState)}, at ${t.currentTime.toFixed(2)} s for ${o.toFixed(2)} s, buffered ${e || "nothing"})${a}${G(t)}`);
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
function Yt(e, t) {
	if (e.length !== t.length) return !1;
	for (let n = 0; n < e.length; n += 1) if (e[n] !== t[n]) return !1;
	return !0;
}
function Xt(e, t, n) {
	return t !== void 0 && Math.abs(t - e) > (n ?? 4e3) + 500;
}
var Zt = class extends t {
	static properties = {
		picture: { attribute: !1 },
		pointer: { attribute: !1 },
		timeZone: { attribute: !1 },
		_shown: { state: !0 },
		_jpeg: { state: !0 }
	};
	codecs = new Ut();
	mse = new Jt();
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
		this._shown = Qt(e, t);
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
		let t = this.picture ? this._shown : void 0, n = t && Xt(t.time, this.pointer, t.interval);
		return e`<div class="frame ${t ? "on" : ""} ${n ? "late" : ""}" aria-hidden="true">
      <canvas class=${t?.how === "canvas" ? "on" : ""}></canvas>
      <video class=${t?.how === "video" ? "on" : ""} muted playsinline></video>
      ${t?.how === "jpeg" && this._jpeg ? e`<img class="on" src=${this._jpeg} alt="" />` : r}
      ${t ? e`<span class="time">${f(t.time, this.timeZone, !0)}</span>` : r}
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
function Qt(e, t) {
	return {
		time: e.time,
		how: t,
		...e.interval === void 0 ? {} : { interval: e.interval }
	};
}
customElements.get("rv-scrub-picture") || customElements.define("rv-scrub-picture", Zt);
//#endregion
//#region src/playback/thumb-loader.ts
var $t = class {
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
}, en = 4, tn = 24, nn = .01, rn = 50, an = 3e3, on = 44, K = 22, sn = 36, cn = 24, ln = 16, un = 8, dn = 3, fn = 8, pn = 28, q = 16, J = 2, mn = 8;
function hn(e) {
	return e ? {
		height: 87,
		recording: 24,
		event: 62
	} : {
		height: 95,
		recording: 26,
		event: 66
	};
}
var gn = [
	1e4,
	3e4,
	L,
	5 * L,
	10 * L,
	15 * L,
	30 * L,
	60 * L
];
function _n(e) {
	return gn.find((t) => t >= e / 48) ?? 36e5;
}
var vn = class extends t {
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
	_hovering = !1;
	_anim;
	_glide;
	_readoutAt;
	_hoverEvent;
	_lane = hn(!1);
	_frame = 0;
	_keySeek;
	constructor() {
		super(), this.events = [], this.view = {
			start: 0,
			span: be[0] ?? 864e5
		}, this.centred = !1;
	}
	connectedCallback() {
		super.connectedCallback(), typeof ResizeObserver < "u" && (this._resize = new ResizeObserver((e) => {
			let t = e.at(-1)?.contentRect.width;
			this._observed = t ? Math.max(1, Math.round(t)) : 0, this._draw();
		}), this._resize.observe(this));
	}
	disconnectedCallback() {
		super.disconnectedCallback(), this._resize?.disconnect(), clearTimeout(this._hoverTimer), clearTimeout(this._keySeek), clearTimeout(this._heldTimer), cancelAnimationFrame(this._frame), cancelAnimationFrame(this._glideFrame), cancelAnimationFrame(this._readoutFrame), this._anim = void 0, this._glide = void 0;
	}
	get _canvas() {
		return this.renderRoot.querySelector("canvas");
	}
	get _bounds() {
		let e = this.day;
		return e ? {
			start: e.start,
			end: e.end,
			now: this.centred ? void 0 : e.now
		} : {
			start: this.view.start,
			end: this.view.start + this.view.span
		};
	}
	timeAt(e) {
		return Re(e, this._shown, this._width || 1);
	}
	get _shown() {
		let { start: e, span: t } = this.view, n = this._anim;
		if (n) {
			let r = Tn(Math.min(1, (performance.now() - n.at) / 120));
			e = n.from.start + (e - n.from.start) * r, t = n.from.span + (t - n.from.span) * r;
		}
		if (!this.centred) return {
			start: e,
			span: t
		};
		let r = {
			start: this._glideCentre - t / 2,
			span: t
		};
		return this.day ? j(r, {
			start: this.day.start,
			end: this.day.end
		}) : r;
	}
	get _glideCentre() {
		let e = this._glide, t = this._centre;
		if (!e) return t;
		let n = Tn(Math.min(1, (performance.now() - e.at) / 200));
		return e.from + (t - e.from) * n;
	}
	glide() {
		if (!this.centred || this._drag || this._pinch || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
		this._glide = {
			from: this._glideCentre,
			at: performance.now()
		}, cancelAnimationFrame(this._glideFrame);
		let e = () => {
			this._glide && (performance.now() - this._glide.at >= 200 ? this._glide = void 0 : this._glideFrame = requestAnimationFrame(e), this._draw());
		};
		this._glideFrame = requestAnimationFrame(e);
	}
	_glideFrame = 0;
	_animateFrom(e) {
		if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
		this._anim = {
			from: e,
			at: performance.now()
		}, cancelAnimationFrame(this._frame);
		let t = () => {
			let e = this._anim;
			e && (performance.now() - e.at >= 120 ? this._anim = void 0 : this._frame = requestAnimationFrame(t), this._draw());
		};
		this._frame = requestAnimationFrame(t);
	}
	get _inMiddle() {
		let e = this._width || 1;
		return Math.abs(I(this._centre, this._shown, e) - e / 2) < 1;
	}
	get _centre() {
		return this._chosen ?? this.view.start + this.view.span / 2;
	}
	get _chosen() {
		return this._drag?.time ?? this._keyTime ?? this._held ?? this.cursor;
	}
	get _last() {
		let { start: e, end: t } = this._bounds, n = this.day?.now ?? t;
		return n > e ? Math.min(t, n) : t;
	}
	_within(e) {
		return Math.min(Math.max(e, this._bounds.start), this._last);
	}
	_playable(e) {
		return this.day !== void 0 && e >= this.day.start && e <= this._last;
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
		}, an));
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
		let t = j(e, this._bounds);
		(t.start !== this.view.start || t.span !== this.view.span) && (this.view = t, this._emit("rv-view-change", { view: t }));
	}
	zoom(e, t) {
		let n = F(this.view.span, e);
		if (n === void 0) return;
		if (this._animateFrom(this._anim ? this._shown : { ...this.view }), this.centred) {
			this._setSpan(n);
			return;
		}
		let r = t ?? this.cursor ?? this.view.start + this.view.span / 2, i = Ie(this.view, n, r, this._bounds);
		this._setView(t === void 0 && this.cursor !== void 0 ? ze(i, this.cursor, this._bounds) : i);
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
		let t = be[be.length - 1] ?? 6e4, { start: n, end: r } = this._bounds;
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
	_y(e) {
		let t = this._canvas?.getBoundingClientRect();
		return e.clientY - (t?.top ?? 0);
	}
	_markAt(e, t) {
		if (t < this._lane.event - 4) return;
		let n = this._shown, r = this._width || 1, i;
		for (let t of this.events) {
			let a = I(t.start, n, r), o = a + Math.max(fn, I(t.end, n, r) - a);
			e >= a && e <= o && (i = t);
		}
		return i;
	}
	_onWheel(e) {
		if (e.ctrlKey || e.metaKey) {
			e.preventDefault();
			let t = Math.min(Math.max(e.deltaY, -50), rn), n = this._span(this.view.span * Math.exp(t * nn));
			this.centred ? this._setSpan(n) : this._setView(Ie(this.view, n, this.timeAt(this._x(e)), this._bounds));
		} else if (e.shiftKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) {
			e.preventDefault();
			let t = e.shiftKey ? e.deltaY : e.deltaX;
			this.centred ? this._keyTo(this._within(this._centre + t * this.view.span / (this._width || 1))) : this.pan(Math.sign(t) * .25);
		}
	}
	_onPointerDown(e) {
		if (e.button !== 0) return;
		e.isPrimary && (this._pointers.clear(), this._pinch = void 0, this._pinched = !1);
		let t = this._x(e);
		if (this._glide = void 0, this._pointers.set(e.pointerId, t), En(this._canvas, e.pointerId, !0), this._pointers.size === 2) {
			this._startPinch();
			return;
		}
		if (this._pinched || this._pointers.size > 2) return;
		let n = this.centred && this._inMiddle;
		(n || this._playable(this.timeAt(t))) && (this._drag = {
			pointerId: e.pointerId,
			x: t,
			moved: !1,
			...n ? { from: this._centre } : {}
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
		this._drag = void 0, e?.moved && e.time !== void 0 && this._seekNow(e.time), this._pinched = !0, this._endHover(!0), this._hideReadout();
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
		let [n = 0, r = 0] = t, i = Math.abs(n - r), a = e.dist >= tn && i >= tn ? this._span(e.span * e.dist / i) : this.view.span;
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
			if (Math.abs(t - n.x) > en && (n.moved = !0), n.moved) {
				if (n.from !== void 0) {
					let e = this._width || 1, r = this._within(n.from - (t - n.x) * this.view.span / e);
					n.time = r, this.requestUpdate(), this._emit("rv-scrub", { time: r });
					let i = I(r, this._shown, e);
					this._showReadout(r, i, !1), this._scheduleHover(r, i);
					return;
				}
				let e = this._within(this.timeAt(t)), r = I(e, this._shown, this._width || 1);
				n.time = e, this._emit("rv-scrub", { time: e }), this._showReadout(e, r, !1), this._scheduleHover(e, r);
			}
			return;
		}
		if (e.pointerType !== "mouse" || this._pointers.size) return;
		let r = this.timeAt(t);
		if (!this._playable(r)) {
			this._setCursor(!1), this._hideReadout(), this._endHover();
			return;
		}
		this._setCursor(!0);
		let i = this._markAt(t, this._y(e));
		i !== this._hoverEvent && (this._hoverEvent = i, this._redrawSoon()), this._showReadout(r, t, !0, i), this._scheduleHover(r, t);
	}
	_onPointerUp(e) {
		if (this._pointers.delete(e.pointerId), En(this._canvas, e.pointerId, !1), this._pinched) {
			this._pinch = void 0, this._pointers.size || (this._pinched = !1);
			return;
		}
		let t = this._drag;
		if (!t || t.pointerId !== e.pointerId) return;
		if (this._drag = void 0, e.pointerType !== "mouse" && (this._endHover(), this._hideReadout()), t.moved && t.time !== void 0) {
			this._seekNow(t.time);
			return;
		}
		let n = this.timeAt(this._x(e));
		this._playable(n) ? this._seekNow(n) : t.from !== void 0 && this.requestUpdate();
	}
	_onPointerCancel(e) {
		this._pointers.delete(e.pointerId), this._drag?.time !== void 0 && this.requestUpdate(), this._drag = void 0, this._pinch = void 0, this._pointers.size || (this._pinched = !1), this._endHover(!0), this._hideReadout();
	}
	_scheduleHover(e, t) {
		clearTimeout(this._hoverTimer), this._hoverTimer = setTimeout(() => {
			this._hovering = !0, this._emit("rv-hover", {
				time: e,
				x: t
			});
		}, 150);
	}
	_endHover(e = !1) {
		clearTimeout(this._hoverTimer), (this._hovering || e) && (this._hovering = !1, this._emit("rv-hover-end", {}));
	}
	_setCursor(e) {
		let t = this._canvas;
		t && (t.style.cursor = e ? "" : "default");
	}
	_showReadout(e, t, n, r) {
		let i = this.renderRoot.querySelector(".readout"), a = this.renderRoot.querySelector(".guide");
		if (!i || !a) return;
		let o = this.day ? P(this.day.segments, e) !== void 0 : !1, s = r ? Cn(r, this.timeZone) : `${f(e, this.timeZone, !0)}${o ? "" : " · no recording"}`;
		i.textContent !== s && (i.textContent = s);
		let c = this._textWidth(s) + 16, l = Math.max(0, Math.min(t - c / 2, this._width - c));
		i.style.transform = `translateX(${String(Math.round(l))}px)`, i.hidden = !1, a.style.transform = `translateX(${String(Math.round(t))}px)`, a.hidden = !n;
		let u = [Math.round(l), Math.round(l + c)];
		(u[0] !== this._readoutAt?.[0] || u[1] !== this._readoutAt[1]) && (this._readoutAt = u, this._redrawSoon());
	}
	_hideReadout() {
		let e = this.renderRoot.querySelector(".readout"), t = this.renderRoot.querySelector(".guide");
		e && (e.hidden = !0), t && (t.hidden = !0), (this._readoutAt || this._hoverEvent) && (this._readoutAt = void 0, this._hoverEvent = void 0, this._redrawSoon());
	}
	_readoutFrame = 0;
	_redrawSoon() {
		this._readoutFrame ||= requestAnimationFrame(() => {
			this._readoutFrame = 0, this._draw();
		});
	}
	_textWidth(e) {
		let t = this._canvas?.getContext("2d");
		return t ? (t.font = `600 13px ${this._fontCond}`, Math.ceil(t.measureText(e).width)) : e.length * 7;
	}
	_fontCond = "sans-serif";
	_onKey(e) {
		let t = this.centred ? this._centre : this._keyTime ?? this.cursor ?? this.view.start + this.view.span / 2, n = _n(this.view.span), { start: r } = this._bounds, i = Math.min(this._bounds.end, this.day?.now ?? this._bounds.end), a = {
			ArrowLeft: t - n,
			ArrowDown: t - n,
			ArrowRight: t + n,
			ArrowUp: t + n,
			PageDown: t - 6 * n,
			PageUp: t + 6 * n,
			Home: r,
			End: i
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
		let t = this._observed || Math.max(1, Math.round(this.getBoundingClientRect().width || e.clientWidth || 300)), n = t <= 576, r = Math.max(1, n ? t - on : t), i = getComputedStyle(this), a = n || i.getPropertyValue("--rv-strip-short").trim() === "1";
		this._width = r;
		let o = hn(a);
		this._lane = o;
		let s = o.height, c = window.devicePixelRatio || 1;
		(e.width !== r * c || e.height !== s * c) && (e.width = r * c, e.height = s * c);
		let l = e.getContext("2d");
		if (!l) return;
		l.setTransform(c, 0, 0, c, 0, 0);
		let u = (e, t) => i.getPropertyValue(e).trim() || t, d = u("--rv-text", "#111418"), p = u("--rv-ground", "#f4f4f1"), m = u("--rv-ground-2", "#e9e9e4");
		this._fontCond = u("--rv-font-cond", "sans-serif"), l.clearRect(0, 0, r, s);
		let h = o.event + cn, _ = this.day;
		if (!_) {
			l.fillStyle = m, l.fillRect(0, o.recording, r, sn);
			return;
		}
		let v = this._shown, y = (e) => I(e, v, r), b = this._last, x = Math.max(0, y(_.start)), ee = Math.min(r, y(b));
		ee > x && (l.fillStyle = m, l.fillRect(x, o.recording, ee - x, sn)), l.font = `600 13px ${this._fontCond}`, l.textBaseline = "middle";
		let te = r - 4, S = this.centred ? this._chosen : this.cursor, C = S === void 0 ? void 0 : xn(Math.round(y(S)), r), ne = (e, t) => C === void 0 || e >= C + Y || t <= C - Y, w, re = _.now >= _.start && _.now < _.end && _.now >= v.start && _.now <= v.start + v.span;
		if (re) {
			let e = Math.round(y(_.now)), t = `${f(_.now, this.timeZone)} now`, n = l.measureText(t).width, r = Sn(e, n, C, te);
			r !== void 0 && (w = [r - 8, r + n + 8], l.fillStyle = u("--rv-red", "#e10600"), l.fillText(t, r, 12));
		}
		let T = this._readoutAt;
		l.strokeStyle = u("--rv-rule", "rgba(17, 20, 24, 0.14)"), l.lineWidth = 1, l.fillStyle = d;
		let E = this.timeZone;
		for (let e of Pe(v, r, (e) => g(e, E))) {
			if (e < _.start || e > b) continue;
			let t = Math.round(y(e)) + .5, n = (e) => e !== void 0 && t > e[0] - 4 && t < e[1] + 4;
			l.beginPath(), l.moveTo(t, n(w) || n(T) ? K : 4), l.lineTo(t, h), l.stroke();
			let r = f(e, E), i = t + 4, a = i + l.measureText(r).width;
			a > te || w && i < w[1] && a > w[0] || T && i < T[1] + 4 && a > T[0] - 4 || ne(i, a) && l.fillText(r, i, 12);
		}
		l.fillStyle = u("--rv-recording", "#1b2a6e");
		for (let e of Se(_.segments, v, r)) {
			let t = Math.max(0, y(e.start)), n = Math.min(r, y(e.end));
			l.fillRect(t, o.recording, Math.max(dn, n - t), sn);
		}
		let D = Math.max(0, Math.round(y(b))), O = Math.min(r, Math.round(y(_.end)));
		if (b < _.end && O > D) {
			l.save(), l.beginPath(), l.rect(D, o.recording, O - D, h - o.recording), l.clip(), l.strokeStyle = u("--rv-rule", "rgba(17, 20, 24, 0.14)"), l.lineWidth = 1, l.beginPath();
			let e = h - o.recording;
			for (let t = Math.floor((D - e) / mn) * mn; t < O; t += mn) l.moveTo(t + .5, h), l.lineTo(t + e + .5, o.recording);
			l.stroke(), l.restore();
		}
		if (this._drawEvents(l, y, r, o.event, S, d, p, u("--rv-muted", "#5f6670")), re && (l.fillStyle = u("--rv-red", "#e10600"), l.fillRect(Math.round(y(_.now)) - 1, K, 2, h - K)), S !== void 0) {
			let e = Math.round(y(S)), t = xn(e, r);
			l.fillStyle = p, l.fillRect(e - 2, K, 4, h - K), yn(l, t, 13, 9, 10), l.fillStyle = d, l.fillRect(e - 1, K, 2, h - K), yn(l, t, 14, 7, 8);
		}
	}
	_drawEvents(e, t, n, r, i, a, o, s) {
		let c = wn(o), l = this._shown, u = l.start + l.span, d, f = (l, u) => {
			let d = t(l.start), f = d + Math.max(fn, t(l.end) - d), p = !u && M(l), m = u ? cn : p ? un : ln, h = u ? r : r + 20 - m, g = Math.max(0, d), _ = Math.min(n, f) - g;
			if (_ <= 0) return;
			let v = !p && _ >= pn;
			if (v && c ? (e.fillStyle = o, e.fillRect(g, h, _, m), e.strokeStyle = a, e.lineWidth = 2, e.strokeRect(g + 1, h + 1, _ - 2, m - 2)) : (e.fillStyle = p ? s : a, e.fillRect(g, h, _, m)), !v) return;
			let y = de(Fe(l.types));
			if (!y) return;
			let b = bn(g, g + _, i === void 0 ? void 0 : Math.round(t(i)));
			b !== void 0 && (e.save(), e.translate(b, h + (m - q) / 2), e.scale(q / 24, q / 24), e.strokeStyle = c ? a : o, e.lineWidth = 36 / q, e.lineCap = "round", e.lineJoin = "round", e.stroke(y), e.restore());
		}, p = this._hoverEvent, m = [...this.events.filter(M), ...this.events.filter((e) => !M(e))];
		for (let e of m) e.end < l.start || e.start > u || (d === void 0 && i !== void 0 && e.start <= i && i < e.end ? d = e : e !== p && f(e, !1));
		p && p !== d && f(p, !0), d && f(d, !0);
	}
	render() {
		let t = this.view.span, n = e`<button
      aria-label="Zoom out"
      title="Zoom out"
      ?disabled=${F(t, -1) === void 0}
      @click=${() => {
			this.zoom(-1);
		}}
    >${E("minus")}</button>`, r = e`<button
      aria-label="Zoom in"
      title="Zoom in"
      ?disabled=${F(t, 1) === void 0}
      @click=${() => {
			this.zoom(1);
		}}
    >${E("plus")}</button>`, i = e`<span class="span" title=${`Showing ${Le(t)}`}>${Oe(t)}</span>`;
		return e`<div class="strip">
      <canvas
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
			this._drag || e.pointerType !== "mouse" || (this._endHover(), this._hideReadout());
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
      <div class="readout" aria-hidden="true" hidden></div>
      <div class="guide" hidden></div>
      <div class="zoom" role="group" aria-label="Zoom">
        ${r}${n}${i}
      </div>
    </div>
    <span id="keys" class="hidden">
      Arrow keys move the time, Page Up and Page Down further, Home and End to the start and end of the
      day. It plays from there; Enter plays at once. Plus and minus zoom.
    </span>`;
	}
	_valueText() {
		let e = this._keyTime ?? this.cursor;
		if (e === void 0) return "no time chosen";
		let t = this.day?.segments.some((t) => t.start <= e && e < t.end) ?? !1, n = f(e, this.timeZone, this._keyTime !== void 0), r = this.events.find((t) => t.start <= e && e < t.end);
		return `${n}, ${t ? "recorded" : "nothing recorded"}${r ? `, ${Ue(r.types)}` : ""}`;
	}
	static styles = n`
    ${b}
    :host {
      display: block;
      position: relative;
      container-type: inline-size;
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
    .strip {
      position: relative;
      display: flex;
    }
    canvas {
      display: block;
      flex: 1;
      min-width: 0;
      /* Compact in a short window: the page sets --rv-strip-short to 1. */
      height: calc(${95}px - var(--rv-strip-short, 0) * ${8}px);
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
    /* The time under the pointer (or the event there): drawn as the flag is,
       in the text's colour on the label row, no tick label under it. */
    .readout {
      position: absolute;
      top: 0;
      left: 0;
      height: ${K}px;
      padding: 0 8px;
      background: var(--rv-text);
      color: var(--rv-ground);
      font-family: var(--rv-font-cond);
      font-size: 13px;
      font-weight: 600;
      line-height: ${K}px;
      font-variant-numeric: tabular-nums;
      white-space: nowrap;
      pointer-events: none;
      will-change: transform;
    }
    .guide {
      position: absolute;
      top: ${K}px;
      bottom: 1px;
      left: 0;
      width: 1px;
      background: var(--rv-muted);
      pointer-events: none;
      will-change: transform;
    }
    [hidden] {
      display: none;
    }
    /* The zoom: the page's when wide (in its day line); a column here when narrow. */
    .zoom {
      display: none;
    }
    .zoom button {
      display: grid;
      place-items: center;
      width: 30px;
      padding: 0;
      border: 0;
      border-radius: 2px;
      background: none;
      color: var(--rv-text);
      cursor: pointer;
    }
    .zoom button svg {
      width: 16px;
      height: 16px;
    }
    @media (hover: hover) {
      .zoom button:hover:not(:disabled) {
        background: var(--rv-ground-2);
      }
    }
    .zoom button:disabled {
      color: var(--rv-muted);
      opacity: 0.45;
      cursor: default;
    }
    .zoom button:focus-visible {
      outline: 2px solid var(--rv-action);
      outline-offset: -2px;
    }
    .zoom .span {
      min-width: 44px;
      font-family: var(--rv-font-cond);
      font-size: 13px;
      font-weight: 600;
      line-height: 24px;
      text-align: center;
      color: var(--rv-muted);
    }
    /* Narrow: 88 px, and the zoom a column of two 44 px buttons at the right. */
    @container (max-width: ${576}px) {
      canvas {
        height: ${87}px;
      }
      .zoom {
        position: relative;
        display: flex;
        flex-direction: column;
        width: ${on}px;
        height: ${88}px;
      }
      /* The strip's bottom rule, over the lower button's last pixel: both buttons are a full 44 px. */
      .zoom::after {
        content: "";
        position: absolute;
        left: 0;
        right: 0;
        bottom: 0;
        height: 1px;
        background: var(--rv-rule-strong);
        pointer-events: none;
      }
      .zoom button {
        width: ${on}px;
        height: ${44}px;
      }
      .zoom .span {
        position: absolute;
        width: 1px;
        height: 1px;
        min-width: 0;
        overflow: hidden;
        clip-path: inset(50%);
      }
    }
  `;
};
function yn(e, t, n, r, i) {
	e.beginPath(), e.moveTo(t - r, n), e.lineTo(t + r, n), e.lineTo(t, n + i), e.closePath(), e.fill();
}
function bn(e, t, n) {
	let r = (n) => n >= e + 2 && n + q <= t - 2, i = e + 6;
	if (((e) => n === void 0 || n + J <= e - 2 || n - J >= e + q + 2)(i)) return r(i) ? i : void 0;
	let a = (n ?? 0) + J + 4;
	if (r(a)) return a;
	let o = (n ?? 0) - J - 4 - q;
	return r(o) ? o : void 0;
}
var Y = 9;
function xn(e, t) {
	return Math.min(Math.max(e, Y), Math.max(Y, t - Y));
}
function Sn(e, t, n, r) {
	let i = [e - 5 - t, e + 5];
	n !== void 0 && i.push(n + Y + 4, n - Y - 4 - t);
	let a = (e) => n === void 0 || e >= n + Y || e + t <= n - Y;
	return i.find((e) => e >= 0 && e + t <= r && a(e));
}
function Cn(e, t) {
	return `${f(e.start, t)} · ${Ue(e.types)} · ${Ae(e.end - e.start)}`;
}
function wn(e) {
	let t = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})/i.exec(e), [n = 255, r = 255, i = 255] = t ? t.slice(1, 4).map((e) => parseInt(e, 16)) : /rgba?\(([^)]*)\)/.exec(e)?.[1]?.split(",").slice(0, 3).map(Number) ?? [];
	return .2126 * n + .7152 * r + .0722 * i < 128;
}
function Tn(e) {
	return 1 - (1 - e) ** 3;
}
function En(e, t, n) {
	try {
		n ? e?.setPointerCapture(t) : e?.releasePointerCapture(t);
	} catch {}
}
customElements.get("rv-timeline") || customElements.define("rv-timeline", vn);
//#endregion
//#region src/components/playback.ts
var Dn = /* @__PURE__ */ pt({
	CHECK_SESSION_MIN: () => 60,
	EVENTS_RETRIES: () => 3,
	EVENTS_RETRY_MS: () => Mn,
	PRELOAD_LEAD_MS: () => X,
	PROGRESSIVE_SEEK_LIMIT_MS: () => jn,
	PROGRESS_EVERY_MS: () => zn,
	RECOVER_EVERY_MS: () => Ln,
	RvPlayback: () => Jn,
	SCRUB_HOLD_MS: () => qn,
	SHORTCUT_STEP_MS: () => kn,
	STALE_TODAY_S: () => Pn,
	THUMB_PAUSE_MAX_MS: () => In,
	TODAY_REFRESH_MS: () => An,
	clipSize: () => $,
	deliveryOf: () => er,
	describeCache: () => tr,
	describePlayer: () => Qn,
	describeScrub: () => $n,
	doorbellNote: () => nr,
	rateLabel: () => Z,
	saveKey: () => Q,
	videoCodec: () => Zn
}), On = 296, kn = 1e4, An = 6e4, jn = 3e3, Mn = 1e4, Nn = 3, Pn = 86400, Fn = 10, In = 8e3, X = 3 * L, Ln = 6e4, Rn = 60, zn = 1e3, Bn = 6e4, Vn = "reolink-viewer-check-setup", Hn = "reolink-viewer-player", Un;
function Wn() {
	return Un ??= import("./check-CwgQPUyj.js").catch((e) => {
		throw Un = void 0, e;
	}), Un;
}
var Gn = !1, Kn = 3e4, qn = 1e4, Jn = class extends t {
	static properties = {
		hass: { attribute: !1 },
		deviceId: { attribute: !1 },
		cameraName: { attribute: !1 },
		at: { attribute: !1 },
		date: { attribute: !1 },
		offline: { attribute: !1 },
		storage: { attribute: !1 },
		recorder: { attribute: !1 },
		ratio: { attribute: !1 },
		_date: { state: !0 },
		_day: { state: !0 },
		_error: { state: !0 },
		_refreshError: { state: !0 },
		_dayFor: { state: !0 },
		_playFailure: { state: !0 },
		_loading: { state: !0 },
		_view: { state: !0 },
		_cursor: { state: !0 },
		_only: { state: !0 },
		_hideMotion: { state: !0 },
		_month: { state: !0 },
		_monthDays: { state: !0 },
		_earlier: { state: !0 },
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
		_debugOpen: { state: !0 },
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
	thumbLoader = new $t();
	_thumbPause;
	_eventsRetry;
	_eventsRetries = 0;
	_refreshTimer;
	_lastCursorPaint = 0;
	_progressive = ne();
	_check;
	_starting;
	_preloadPending;
	_preloadOnFrame;
	_recoveredAt = -Infinity;
	_mseFailed = /* @__PURE__ */ new Set();
	_lastPreview = 0;
	_scrubber;
	_unfollow;
	_panel = new qe();
	_filtersSeen;
	_filtersSize;
	_scrubKey = "";
	_scrubbing = !1;
	_heldForScrub = !1;
	_scrubHold;
	scrubSocket = (e) => new WebSocket(te(e, location.href));
	constructor() {
		super(), this.deviceId = "", this.cameraName = "", this._date = "", this._loading = !1, this._view = {
			start: 0,
			span: Ce
		}, this.offline = !1, this.storage = null, this.recorder = "camera", this._only = /* @__PURE__ */ new Set(), this._hideMotion = !1, this._calendarOpen = !1, this._pending = !1, this._more = !1, this._debugOpen = !1;
		let e = /* @__PURE__ */ new Date();
		this._month = {
			year: e.getFullYear(),
			month: e.getMonth() + 1
		}, this._monthDays = /* @__PURE__ */ new Set(), this._monthLoading = !1, this._stream = "sub", this._hd = {
			main: !1,
			reason: "checking…"
		}, this._thumbs = /* @__PURE__ */ new Map(), this._metrics = {}, this._checkText = "", this._checkRunning = !1, this._checkSetup = ir(), this._checkSession = !1, this._checkHdPart = tt(this._checkSetup), this._rate = 1, this._mode = ar(), this._timelineStyle = Be();
	}
	get _zone() {
		return this.hass?.config?.time_zone;
	}
	get _today() {
		return v(Date.now(), this._zone);
	}
	get _player() {
		return this.renderRoot.querySelector("rv-player");
	}
	_behindFull(e) {
		for (let t of this.renderRoot.querySelectorAll(".page > :not(.picture)")) t.toggleAttribute("inert", e);
	}
	get fullScreen() {
		return this._player?.full === !0;
	}
	get _timeline() {
		return this.renderRoot.querySelector("rv-timeline");
	}
	get _scrubView() {
		return this.renderRoot.querySelector("rv-scrub-picture");
	}
	get _events() {
		return Me(this._day?.events ?? [], this._only, this._hideMotion);
	}
	connectedCallback() {
		super.connectedCallback(), window.addEventListener("keydown", this._onShortcut), this._unfollow = dt(this), this._refreshTimer = setInterval(() => {
			this._date === this._today && document.visibilityState !== "hidden" && this._loadDay(this._date, {
				keepView: !0,
				quiet: !0
			});
		}, An);
	}
	disconnectedCallback() {
		super.disconnectedCallback(), clearInterval(this._refreshTimer), window.removeEventListener("keydown", this._onShortcut), this._unfollow?.(), this._unfollow = void 0, this._panel.stop(), this._filtersSize?.disconnect(), this._filtersSize = void 0, this._filtersSeen = void 0, this._player?.stop(), this.thumbLoader.clear(), clearTimeout(this._thumbPause), clearTimeout(this._eventsRetry), this._check?.stop(), this._closeScrub();
	}
	willUpdate(e) {
		if ((e.has("deviceId") || e.has("hass")) && this.hass && this.deviceId && !this._date) {
			this._restoreFilters();
			let e = this.at === void 0 && this.date !== void 0 && this.date <= this._today ? this.date : void 0;
			this._date = this.at === void 0 ? e ?? this._today : v(this.at, this._zone);
			let [t, n] = this._date.split("-").map(Number);
			t && n && (this._month = {
				year: t,
				month: n
			}), this._loadDay(this._date).then(() => {
				let t = this._day;
				e && e !== this._today && t?.date === e && !t.segments.length && !t.events.length ? this._selectDate(this._today) : this._openAt();
			}), this._loadMonth(this._month.year, this._month.month), this._checkHd(), Gn || (Gn = !0, at(this.hass).then((e) => {
				this._checkNote = e;
			}));
		} else if (e.has("at") && this.at !== void 0 && this._date) {
			let e = v(this.at, this._zone);
			e === this._date ? this._openAt() : this._selectDate(e).then(() => {
				this._openAt();
			});
		}
	}
	updated(e) {
		let t = this.renderRoot.querySelector(".filters");
		t && t !== this._filtersSeen && (this._filtersSeen = t, this._filtersSize?.disconnect(), typeof ResizeObserver < "u" && (this._filtersSize = new ResizeObserver(() => {
			lt(t);
		}), this._filtersSize.observe(t))), t && lt(t), e.has("_calendarOpen") && this._panel.follow(this.renderRoot.querySelector(".day-nav"), this._calendarOpen, () => {
			this._calendarOpen = !1;
		}), e.has("_date") && this._date && this.dispatchEvent(new CustomEvent(We, {
			detail: { date: this._date },
			bubbles: !0,
			composed: !0
		}));
	}
	_openAt() {
		let e = this.at, t = this._day;
		e !== void 0 && e !== this._openedAt && t && v(e, this._zone) === t.date && (this._openedAt = e, this._cursor = e, this._view = A(this._view, e, t), this.playAt(e));
	}
	async _loadDay(e, t = {}) {
		let n = this.hass;
		if (!n) return;
		let r = ++this._daySeq, i = performance.now(), a = !1;
		t.quiet || (this._loading = !0);
		try {
			let o = await ce(n, this.deviceId, e, t.quiet ? 0 : Pn);
			if (r !== this._daySeq) return;
			let s = !this._day || this._day.date !== o.date;
			if (this._day = o, this._dayFor = e, this._error = void 0, this._refreshError = void 0, this._firstFilters(o), s || !t.keepView) {
				let e = (this._events.filter((e) => !M(e)).at(-1) ?? this._events.at(-1) ?? o.segments.at(-1))?.start;
				this._cursor = e, this._view = j({
					start: o.start,
					span: o.end - o.start
				}, o);
			} else this._view = j(this._view, o);
			await this.updateComplete, t.quiet || (this._metrics = {
				...this._metrics,
				timelineMs: performance.now() - i,
				timelineServer: o.timing
			}), o.segments.length || this._findEarlier(e), this._warmLongRecording(o), this._warmHdDay(o), a = !t.quiet && o.timing.cache === "stale", this._retryEventsSoon(o);
		} catch (n) {
			r !== this._daySeq || (t.quiet && this._day?.date === e ? this._refreshError = p(n).message : this._error = p(n).message);
		} finally {
			r === this._daySeq && (this._loading = !1);
		}
		a && await this._loadDay(e, {
			keepView: !0,
			quiet: !0
		});
	}
	_restoreFilters() {
		let e = _t(this.deviceId);
		e && (this._only = new Set(e.only), this._hideMotion = e.hideMotion, this._filtersKnown = !0);
	}
	_firstFilters(e) {
		!this._filtersKnown && e.segments.length && (this._filtersKnown = !0, this._hideMotion = He(e.segments), this._keepFilters());
	}
	_setFilters(e, t) {
		this._only = e, this._hideMotion = t, this._filtersKnown = !0, this._keepFilters();
	}
	_keepFilters() {
		vt(this.deviceId, {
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
		}, Mn));
	}
	async _findEarlier(e) {
		let t = this.hass;
		if (!t || this._earlier?.for === e) return;
		let [n = 0, r = 0, i = 0] = e.split("-").map(Number), a = [{
			year: n,
			month: r,
			before: i
		}, r > 1 ? {
			year: n,
			month: r - 1,
			before: 32
		} : {
			year: n - 1,
			month: 12,
			before: 32
		}];
		for (let n of a) {
			let r;
			try {
				r = (await y(t, this.deviceId, n.year, n.month)).days;
			} catch {
				return;
			}
			if (this._date !== e) return;
			let i = Math.max(0, ...r.filter((e) => e < n.before));
			if (i) {
				this._earlier = {
					for: e,
					date: [
						n.year,
						String(n.month).padStart(2, "0"),
						String(i).padStart(2, "0")
					].join("-")
				};
				return;
			}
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
			let i = await y(n, this.deviceId, e, t);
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
			let t = await d(e, this.deviceId);
			this._hd = await ge(t.main), this._metrics = {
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
		t && this._hd.main && e.segments.length && !this._hdWarmed.has(n) && (this._hdWarmed.add(n), ce(t, this.deviceId, e.date, 0, {
			stream: "main",
			background: !0
		}).catch(() => {
			this._hdWarmed.delete(n);
		}));
	}
	_warmLongRecording(e) {
		let t = this.hass, n = this._cursor === void 0 ? e.segments.at(-1) : P(e.segments, this._cursor);
		!t || !n || n.end - n.start < 6e5 || ve(t, this._ref(n)).catch(() => void 0);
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
		let i = Te(r.segments, e);
		if (!i) {
			this._clearScrubPicture(), k(this, "No recording after this time on this day");
			return;
		}
		let a = ++this._playSeq;
		this._playFailure = void 0, this._pending = !0, this._pauseThumbs();
		let o = i.segment.start + i.offset;
		this._cursor = o;
		let s = r.events.find((e) => o >= e.start && o < e.end);
		if (s && this._opened(s), this._seekWithin(i.segment, o, t)) {
			this._preloadAfterStart(i.segment, a, o);
			return;
		}
		this._starting = a;
		let c = performance.now();
		try {
			let e = this._useMse(this._stream), r = this._progressive && i.offset < 3e3, s = this._ref(i.segment), u = e ? await l(n, s, o) : await x(n, s, r, o);
			if (a !== this._playSeq) {
				this._release(u);
				return;
			}
			this._playing = u, this._metrics = {
				...this._metrics,
				urlMs: performance.now() - c,
				firstFrameMs: void 0,
				gapMs: void 0,
				stream: u.stream,
				cache: u.cache,
				codec: u.media?.codec ?? null,
				delivery: e ? `MSE (${C() ?? "?"})${u.cache.complete ? ", cached" : ""}` : er(r, this._progressive, u.cache.complete)
			};
			let d = Math.max(0, o - u.start);
			await this._player?.play(this._toItem(u, i.segment), d, t), this._showDownload(u, a), this._preloadAfterStart(i.segment, a, o);
		} catch (e) {
			a === this._playSeq && this._playError(p(e).message);
		} finally {
			this._starting === a && (this._starting = void 0);
		}
	}
	_seekWithin(e, t, n) {
		let r = this._player, i = r?.current;
		return !r?.mse || !this._useMse(this._stream) || !i || i.segmentId !== e.id || this._playing?.stream !== this._stream || i.end < e.end && t > i.end - Bn ? !1 : (this._metrics = {
			...this._metrics,
			urlMs: 0,
			firstFrameMs: void 0,
			delivery: `MSE (${C() ?? "?"}), same recording`
		}, r.seekWithin(Math.max(0, t - i.start), n), !0);
	}
	_describeMode() {
		let e = C();
		if (this._mode === "file") return "file player only (set under Details)";
		if (!e) return "file player (this browser has no MSE)";
		if (typeof this.hass?.fetchWithAuth != "function") return "file player (no authenticated fetch)";
		let t = [...this._mseFailed];
		return `MSE (${e})${t.length ? `, file player for ${t.join(", ")} after a failure` : ""}`;
	}
	_useMse(e) {
		return this._mode === "auto" && C() !== void 0 && typeof this.hass?.fetchWithAuth == "function" && !this._mseFailed.has(e);
	}
	_release(e) {
		let t = this.hass, n = h(e.base ?? e.url ?? "");
		t && n && s(t, [n]).catch(() => void 0);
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
		let n = this.hass, r = h(e.base ?? e.url ?? "");
		if (!n || !r || e.cache.complete) return;
		let i = () => t === this._playSeq && this._metrics.firstFrameMs === void 0 && !this._playFailure;
		for (; i() && (await Yn(zn), i());) try {
			let t = await oe(n, r);
			if (!i() || !t.cache || t.cache.complete || t.cache.error) break;
			let a = e.stream === "main" ? "HD " : "", o = t.cache.cut, s = nr(t.cache);
			s && (this._metrics = {
				...this._metrics,
				cache: t.cache
			}), this._note = s ?? (o && !o.error && t.cache.cut_error === void 0 ? `Asking the recorder for this moment${a ? " in HD" : ""}…` : `Fetching the ${a}recording from the recorder: ${Xn(t.cache.bytes)} of about ${Xn(t.expected_bytes)}`);
		} catch {
			break;
		}
		t === this._playSeq && (this._note = void 0);
		try {
			let e = await oe(n, r);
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
		!r || !i || e.end - n <= X ? this._preloadAfter(e, t) : (this._player?.preload(void 0), ve(r, this._ref(i)).catch(() => void 0), this._preloadPending = {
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
			let e = this._ref(r), i = this._useMse(this._stream) ? await l(n, e, r.start, !0) : await x(n, e, this._progressive, r.start, !0);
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
		}, In);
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
			}, k(this, `HD could not play: ${Xe(e).text} Back to SD.`, "error"), this._cursor !== void 0 && this.playAt(this._cursor);
			return;
		}
		let t = this._metrics.lastFallback ?? "", n = /hvc1|hev1/i.test(t) && /media error [34]|not supported|decod/i.test(e) ? `${e} (H.265: ${t})` : e;
		this._playFailure = n;
	}
	_onTime(e) {
		if (this._starting !== void 0 || this._scrubbing) return;
		let t = performance.now();
		if (t - this._lastCursorPaint < 250) return;
		this._lastCursorPaint = t;
		let n = this._preloadPending;
		n && n.seq === this._playSeq && n.segment.end - e <= X && (this._preloadPending = void 0, this._preloadAfter(n.segment, n.seq)), this._cursor = e, this._view = ze(this._view, e, this._day ?? {
			start: e,
			end: e + this._view.span
		});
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
		n && P(n.segments, e) && this._scrubView?.canShow && this._scrubberNow().move(e);
	}
	_scrubberNow() {
		let e = `${this.deviceId}|${this._date}`;
		if (this._scrubber && this._scrubKey === e) return this._scrubber;
		this._scrubber?.close();
		let { deviceId: t, _date: n } = this, r = new At({
			open: async () => {
				let e = this.hass;
				if (!e) throw Error("not connected");
				let { url: r } = await S(e, t, n);
				return new Ot(this.scrubSocket(r));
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
		let n = wt(t) ? `${t.source}, ${Math.round(t.ms)} ms, ${((t.at - t.time) / 1e3).toFixed(1)} s before` : t.superseded ? this._metrics.scrub?.last : t.error;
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
		}, qn) : this._scrubPicture = void 0);
	}
	_clearScrubPicture() {
		this._scrubbing || (clearTimeout(this._scrubHold), this._scrubPicture = void 0);
	}
	_releaseAt(e) {
		let t = this._scrubbing ? this._scrubView?.shown : void 0, n = this._day?.segments;
		if (!t || !n || Xt(t.time, e, t.interval)) return e;
		let r = P(n, e);
		return r && P(n, t.time) === r ? t.time : e;
	}
	_closeScrub() {
		this._scrubber?.close(), this._scrubber = void 0, this._scrubKey = "", this._scrubbing = !1, this._heldForScrub = !1, clearTimeout(this._scrubHold), this._scrubPicture = void 0;
	}
	_jump(e) {
		let t = this._cursor ?? this._view.start, n = e > 0 ? Ee(this._events, t) : N(this._events, t);
		n && (this._timeline?.glide(), this._cursor = n.start, this._day && (this._view = A(this._view, n.start, this._day)), this.playAt(n.start));
	}
	_setRate(e) {
		this._rate = e;
	}
	_setMode(e) {
		this._mode = e, this._mseFailed.clear(), or(e);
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
		if (!t || !this._day || !P(this._day.segments, e.time)) {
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
			let i = (await o(t, this.deviceId, [e.time], ke(this._view.span))).urls[0]?.url;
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
				let e = await o(t, this.deviceId, n, Fn), r = this._date;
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
			return this._checkModule = await Wn(), this._checkModule;
		} catch (e) {
			throw this._checkLoadError = p(e).message, e;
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
				let r = this.hass, i = this._day ? Te(this._day.segments, n) : void 0;
				if (!r || !i) return;
				let a = i.segment.start + i.offset, o = performance.now(), s = this._ref(i.segment), c = this._useMse(this._stream) ? await l(r, s, a) : await x(r, s, this._progressive, a);
				t = c.base ?? c.url;
				let u = new Promise((t) => {
					let n = setTimeout(() => {
						t(void 0);
					}, Kn), r = (r) => {
						clearTimeout(n), e.removeEventListener("rv-first-frame", i), e.removeEventListener("rv-player-error", a), t(r);
					}, i = () => {
						r(performance.now() - o);
					}, a = () => {
						r(void 0);
					};
					e.addEventListener("rv-first-frame", i), e.addEventListener("rv-player-error", a);
				}), d = {
					...this._toItem(c, i.segment),
					release: () => void 0
				};
				return await e.play(d, Math.max(0, a - c.start), o), await u;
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
			this._reports = (await nt(this.hass)).reports.filter((e) => !e.setup.startsWith(w));
		} catch (e) {
			k(this, `Could not load the reports: ${p(e).message}`, "error");
		}
	}
	async _copy(e) {
		await fe(e) ? k(this, "Report copied") : k(this, "Copying is blocked here: select the report text and copy it", "error");
	}
	_renderCheck() {
		if (!this._checkModule) return e`<div class="check">
        <h3>Playback check</h3>
        ${this._checkLoadError ? e`<div class="banner error" role="alert">
              Could not load the playback check: ${this._checkLoadError}.
              <button @click=${() => void this._loadCheck().catch(() => void 0)}>Try again</button>
            </div>` : e`<p class="small muted" role="status">Loading…</p>`}
      </div>`;
		let t = this._checkRunning, n = t ? this._check?.inShort() : et(this._checkText);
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
          ${rt.map((n) => e`<label class="option"
              ><input
                type="radio"
                name="check-setup"
                .value=${n}
                .checked=${n === this._checkSetup}
                ?disabled=${t}
                @change=${() => {
			this._checkSetup = n, this._checkHdPart = tt(n), sr(n);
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
            <summary class="small">Details for support${E("chevronDown")}</summary>
            <div class="actions">
              <button @click=${() => void this._copy(this._checkText)}>Copy report</button>
            </div>
            <pre class="report">${this._checkText}</pre>
          </details>` : r}
      ${this._reports ? e`<ul class="reports">
            ${this._reports.length ? this._reports.map((t) => e`<li>
                    <span class="when">${m(Date.parse(t.updated), this._zone)} · ${t.setup}${t.done ? "" : " · running or cut short"}</span>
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
	_renderNotices(t) {
		return e`${this._renderStorage()}${this._error && !t ? we(Qe(this._error, {
			name: this.cameraName || "This camera",
			offline: this.offline
		}), `Could not load recordings: ${this._error}`, {
			help: "recordings",
			action: e`<button class="retry" @click=${() => void this._loadDay(this._date)}>Try again</button>`
		}) : r}${this._playFailure ? we(Xe(this._playFailure), `Playback failed: ${this._playFailure}`, {
			help: "recordings",
			action: e`<button class="retry" @click=${() => void this._retryStart()}>Try again</button>`
		}) : r}`;
	}
	_renderStrip(t, n) {
		let r = this._zone;
		return e`<div class="timeline-wrap">
          <rv-timeline
            .day=${t}
            .events=${this._events}
            .view=${this._view}
            .cursor=${this._cursor}
            .timeZone=${r}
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
      <div class="transport ${n ? "resting" : ""}" ?inert=${n}>${this._renderToolbar()}</div>`;
	}
	_renderRail() {
		let t = this._player?.paused === !1, n = this._cursor ?? this._view.start, r = (this._day?.segments.length ?? 0) > 0 || this._player?.current !== void 0;
		return e`<div slot="rail" class="rail-controls">
      <button
        aria-label="Previous event"
        title="Previous event (,)"
        aria-keyshortcuts=","
        ?disabled=${N(this._events, n) === void 0}
        @click=${() => {
			this._jump(-1);
		}}
      >${E("previous")}</button>
      <button
        class="play"
        aria-label=${t ? "Pause" : "Play"}
        title=${t ? "Pause (Space)" : "Play (Space)"}
        aria-keyshortcuts="Space k"
        ?disabled=${!r}
        @click=${() => {
			this._togglePlay();
		}}
      >${E(t ? "pause" : "play")}</button>
      <button
        aria-label="Next event"
        title="Next event (.)"
        aria-keyshortcuts="."
        ?disabled=${Ee(this._events, n) === void 0}
        @click=${() => {
			this._jump(1);
		}}
      >${E("next")}</button>
      ${cr(this._cursor === void 0 ? void 0 : f(this._cursor, this._zone, !0))}
    </div>`;
	}
	_renderCalendar() {
		return e`<rv-calendar
      .year=${this._month.year}
      .month=${this._month.month}
      .days=${this._monthDays}
      .selected=${this._date}
      .today=${this._today}
      .firstDay=${ee(this.hass?.locale?.language)}
      ?loading=${this._monthLoading}
      @rv-month=${(e) => void this._loadMonth(e.detail.year, e.detail.month)}
      @rv-day=${(e) => {
			e.stopPropagation(), this._panel.focusDay = !0, this._goDay(e.detail.date);
		}}
    ></rv-calendar>`;
	}
	_renderZoom() {
		let t = this._view.span, n = (e) => {
			this._timeline?.zoom(e);
		};
		return e`<div class="zoom" role="group" aria-label="Zoom">
      <button
        class="bare"
        aria-label="Zoom out"
        title="Zoom out"
        ?disabled=${F(t, -1) === void 0}
        @click=${() => {
			n(-1);
		}}
      >${E("minus")}</button>
      <span class="span" title=${`Showing ${Le(t)}`}>${Oe(t)}</span>
      <button
        class="bare"
        aria-label="Zoom in"
        title="Zoom in"
        ?disabled=${F(t, 1) === void 0}
        @click=${() => {
			n(1);
		}}
      >${E("plus")}</button>
    </div>`;
	}
	_renderToolbar() {
		let t = this._player?.paused === !1, n = this._cursor ?? this._view.start, r = N(this._events, n) !== void 0, i = Ee(this._events, n) !== void 0, a = (this._day?.segments.length ?? 0) > 0 || this._player?.current !== void 0, o = z[(z.indexOf(this._rate) + 1) % z.length] ?? 1, s = this._player?.pip === !0, c = s ? "Leave picture in picture" : "Picture in picture", l = this._playing !== void 0 && O();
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
        <button class="square bare" aria-label="Previous event" title="Previous event (,)" aria-keyshortcuts="," ?disabled=${!r} @click=${() => {
			this._jump(-1);
		}}>${E("previous")}</button>
        <button
          class="primary play"
          aria-label=${t ? "Pause" : "Play"}
          title=${t ? "Pause (Space)" : "Play (Space)"}
          aria-keyshortcuts="Space k"
          aria-busy=${this._pending ? "true" : "false"}
          ?disabled=${!a}
          @click=${() => {
			this._togglePlay();
		}}
        >${E(t ? "pause" : "play")}</button>
        <button class="square bare" aria-label="Next event" title="Next event (.)" aria-keyshortcuts="." ?disabled=${!i} @click=${() => {
			this._jump(1);
		}}>${E("next")}</button>
      </div>
      <div
        class="seg speed"
        role="radiogroup"
        aria-label="Playback speed"
        @keydown=${(e) => {
			this._onSpeedKey(e);
		}}
      >
        ${z.map((t) => e`<button
            role="radio"
            aria-checked=${t === this._rate ? "true" : "false"}
            tabindex=${t === this._rate ? "0" : "-1"}
            aria-label=${`${Z(t)} speed`}
            title=${`${Z(t)} speed`}
            @click=${() => {
			this._setRate(t);
		}}
          >${Z(t)}</button>`)}
      </div>
      <button
        class="square speed-cycle"
        aria-label=${`Playback speed: ${Z(this._rate)}. Change to ${Z(o)}`}
        title=${`Playback speed: ${Z(this._rate)}`}
        @click=${() => {
			this._setRate(o);
		}}
      >${Z(this._rate)}</button>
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
        class="square quality-cycle"
        aria-label=${this._stream === "main" ? "Quality: HD. Change to SD" : "Quality: SD. Change to HD"}
        title=${this._hd.main || this._stream === "main" ? `Quality: ${this._stream === "main" ? "HD" : "SD"}` : this._hd.reason}
        ?disabled=${!this._hd.main && this._stream !== "main"}
        @click=${() => {
			this._setStream(this._stream === "main" ? "sub" : "main");
		}}
      >${this._stream === "main" ? "HD" : "SD"}</button>
      <button
        class="square more"
        aria-label="More: picture in picture, save, download"
        title="More"
        aria-expanded=${this._more ? "true" : "false"}
        aria-controls="secondary"
        @click=${() => {
			this._more = !this._more;
		}}
      >${E("more")}</button>
      <div class="secondary" id="secondary" role="group" aria-label="Recording">
        <button
          class="action"
          aria-pressed=${s ? "true" : "false"}
          aria-label=${c}
          title=${l ? "Keep watching in a small window over other windows and apps" : O() ? "Play a recording first" : "This browser has no picture in picture"}
          ?disabled=${!l}
          @click=${() => {
			this._more = !1, this._player?.togglePip();
		}}
        >${E("pip")}<span class="text">${c}</span></button>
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
              >${E("download")}<span class="text">Download recording</span></a
            >` : e`<button class="action" disabled aria-label="Download recording" title="Play a recording first">
              ${E("download")}<span class="text">Download recording</span>
            </button>`}
      </div>
    </div>`;
	}
	_onShortcut = (e) => {
		if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || Ne(e)) return;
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
				this._step(t === "ArrowLeft" ? -1e4 : kn);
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
		this._player?.current ? this.playAt(r) : (this._cursor = r, this._view = A(this._view, r, t));
	}
	_togglePlay() {
		let e = this._player;
		e?.current ? e.paused ? e.resume() : e.pause() : this._cursor !== void 0 && this.playAt(this._cursor), this.requestUpdate();
	}
	_onSpeedKey(e) {
		let t = z.indexOf(this._rate), n = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
		if (!n) return;
		e.preventDefault(), e.stopPropagation();
		let r = z[Math.min(z.length - 1, Math.max(0, t + n))] ?? 1;
		this._setRate(r), this.updateComplete.then(() => {
			this.renderRoot.querySelector(".speed [aria-checked=\"true\"]")?.focus();
		});
	}
	_eventToSave() {
		if (this._playing && this._cursor !== void 0) return xe(this._day?.events ?? [], this._cursor);
	}
	_renderSave() {
		let t = this._eventToSave(), n = this._playing, r = t && n ? Q(n, t) : void 0, i = r !== void 0 && this._saving?.key === r ? this._saving : void 0;
		if (i?.clip) return e`<span role="status" class="saved-status"
        ><a
          class="action saved"
          href=${i.clip.url}
          download=${i.clip.name}
          aria-label=${`Event saved (${$(i.clip.size)})`}
          title=${i.clip.name}
          >${E("download")}<span class="text">Event saved (${$(i.clip.size)})</span></a
        ></span
      >`;
		let a = i !== void 0, o = this._saving !== void 0 && !this._saving.clip;
		return e`<button
      class="action save"
      ?disabled=${!t || a || o}
      aria-label=${a ? "Saving event…" : "Save event"}
      title=${t ? "An MP4 of this event, with a few seconds before and after" : "Play an event first"}
      @click=${() => {
			this._more = !1, t && this._saveEvent(t);
		}}
    >
      ${E("bookmark")}<span class="text">${a ? "Saving event…" : "Save event"}</span>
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
			let n = await re(t, a, e.start, e.end, je(i));
			this._saving = {
				key: r,
				clip: n
			}, lr(this.renderRoot, n.url, n.name);
		} catch (e) {
			this._saving = void 0, k(this, `Could not save the event: ${p(e).message}`, "error");
		}
	}
	_renderFilters() {
		let t = this._day, n = t?.events ?? [], i = this._hideMotion && !this._only.has("MOTION"), a = n.filter(M).length, o = [.../* @__PURE__ */ new Set([...ye(n), ...this._only])].filter((e) => !(i && e === "MOTION")), s = t ? He(t.segments) : !1, c = a > 0 && (i || s && a < n.length);
		return !o.length && !c ? r : e`<div
      class="filters"
      role="group"
      aria-label="What was detected"
      @focusin=${(e) => {
			let t = e.currentTarget;
			t.scrollWidth > t.clientWidth && ft(t, e.target, 4, 40);
		}}
      @scroll=${(e) => {
			lt(e.currentTarget);
		}}
    >
      <span class="label">Detected</span>
      ${o.map((t) => {
			let r = this._only.has(t);
			return e`<button
          class="chip"
          aria-pressed=${r ? "true" : "false"}
          @click=${() => {
				let e = new Set(this._only);
				e.delete(t) || e.add(t), this._setFilters(e, this._hideMotion);
			}}
        >
          ${E(Fe([t]))}${je(t)}
          <span class="count">${n.filter((e) => Ve(e.types).includes(t)).length}</span>
        </button>`;
		})}
      ${c ? e`<button
            class="chip plain"
            aria-pressed=${i ? "true" : "false"}
            title="Motion with nothing more seen"
            @click=${() => {
			this._setFilters(this._only, !i);
		}}
          >
            Hide motion only <span class="count">${a}</span>
          </button>` : r}
    </div>`;
	}
	_renderHover() {
		let t = this._hover?.url;
		return t ? e`<div class="hover-thumb" slot="over"><img src=${t} alt="" /></div>` : r;
	}
	_renderDebug() {
		let t = this._metrics, n = (e) => e === void 0 ? "–" : `${Math.round(e)} ms`, i = t.timelineServer;
		return e`<div class="debug">
      ${this._renderCheck()}
      <details class="tech">
        <summary class="small">Technical details${E("chevronDown")}</summary>
        <dl class="facts">
        <dt>Time to timeline</dt>
        <dd>
          ${n(t.timelineMs)}
          ${i ? e`<span class="muted">(server: ${i.cache ?? "?"}${i.search_ms === void 0 ? "" : `, search ${Math.round(i.search_ms)} ms`})</span>` : r}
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
        <dd>${t.cache ? tr(t.cache) : "–"}</dd>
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
          ${Qn(this._player)}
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
        <dd>${$n(t.scrub, this._scrubber?.unavailable === !0, this._scrubView?.path)}</dd>
        <dt>Fell back to the file player</dt>
        <dd>${t.fallbacks ? `${t.fallbacks}× (last: ${t.lastFallback ?? "?"})` : "never"}</dd>
        <dt>Day</dt>
        <dd>
          ${this._day ? `${this._day.segments.length} recordings, ${this._day.events.length} events${this._day.complete ? ", final" : ""}${this._day.events_error ? `, event search failed (${this._day.events_error})` : ""}${this._refreshError ? `, last refresh failed (${this._refreshError})` : ""}` : "–"}
        </dd>
        </dl>
      </details>
    </div>`;
	}
	render() {
		let t = this._dayFor === this._date ? this._day : void 0, n = this._loading && !t, i = this._zone, a = this.hass?.user?.is_admin === !0;
		return e`<div class="page">
      <div class="board-head"><slot name="picker"></slot></div>
      <div class="picture">${this._renderPlayer(t, n)}</div>
      <div class="side">
      <div class="deck">
        <div class="dayline">
          ${Ge({
			date: this._date,
			today: this._today,
			open: this._calendarOpen,
			go: (e) => {
				this._goDay(e);
			},
			toggle: () => {
				this._calendarOpen = !this._calendarOpen;
			},
			panel: this._renderCalendar()
		})}
          ${this._renderZoom()}
          ${cr(this._cursor === void 0 ? void 0 : f(this._cursor, i, !0))}
        </div>
        ${this._renderStrip(t, n || !t)}
      </div>
      <div class="column">
      <div class="notices">${this._renderNotices(n)}</div>
      <section class="events" aria-labelledby="events-day">
        <div class="events-head">
          <h2 id="events-day">${R(this._date, this._today)}</h2>
          ${t ? e`<span class="muted">
                ${this._events.length < t.events.length ? `${String(this._events.length)} of ` : ""}${t.events.length}
                ${t.events.length === 1 ? "event" : "events"}
              </span>` : r}
          ${t && (this._only.size || this._hideMotion && !this._only.has("MOTION")) ? e`<button class="text clear" @click=${() => {
			this._setFilters(/* @__PURE__ */ new Set(), !1);
		}}>Show every event</button>` : r}
        </div>
        ${t ? this._renderFilters() : r}
        <div class="list" @scroll=${ot}>
          ${t ? e`<rv-event-list
                .events=${this._events}
                .thumbs=${this._thumbs}
                .current=${this._cursor}
                .playing=${this._playing !== void 0}
                .paused=${this._player?.paused !== !1}
                .starting=${this._pending}
                .timeZone=${i}
                .now=${this._date === this._today ? t.now : void 0}
                .filtered=${this._events.length < t.events.length}
                @rv-show-all=${() => {
			this._setFilters(/* @__PURE__ */ new Set(), !1);
		}}
                @rv-pick=${(e) => {
			this._timeline?.glide(), this._cursor = e.detail.event.start, this._day && (this._view = A(this._view, e.detail.event.start, this._day)), this.playAt(e.detail.event.start), ct(this.renderRoot);
		}}
                @rv-thumbs-needed=${(e) => void this._loadThumbs(e.detail.times)}
              ></rv-event-list>` : n ? st() : r}
          ${a ? e`<button
                class="text debug-toggle"
                aria-expanded=${this._debugOpen ? "true" : "false"}
                aria-controls="debug"
                @click=${() => {
			this._debugOpen = !this._debugOpen, this._debugOpen && this._loadCheck().catch(() => void 0);
		}}
              >Details and playback check${E("chevronDown")}</button>` : r}
        </div>
      </section>
      </div>
      ${a ? e`<div class="foot" id="debug" ?hidden=${!this._debugOpen}>${this._renderDebug()}</div>` : r}
      </div>
    </div>`;
	}
	_opened(e) {
		let t = this._day;
		e.new && t && this.hass && (this._day = {
			...t,
			events: t.events.map((t) => t.start === e.start ? {
				...t,
				new: !1
			} : t)
		}, _(this.hass, this.deviceId, e.start).catch(() => void 0));
	}
	_poster() {
		let e = this._cursor;
		if (e === void 0 || !this._day) return;
		let t = this._events.find((t) => e >= t.start && e < t.end);
		if (t) {
			let e = f(t.start, this._zone, !0).slice(0, -3);
			return {
				url: this._thumbs.get(t.start),
				caption: `${e} ${Ue(t.types)} · ${Ae(t.end - t.start)}`
			};
		}
		return this._day.segments.length ? { caption: f(e, this._zone, !0) } : void 0;
	}
	async _retryStart() {
		this._cursor !== void 0 && await this.playAt(this._cursor);
	}
	_boardMessage(e, t) {
		return t ? Je(R(this._date, this._today)) : this._playFailure ? Ze() : e ? e.segments.length ? void 0 : Ye(R(this._date, this._today)) : this._error ? $e() : void 0;
	}
	_earlierAction() {
		let e = this._earlier;
		if (e?.for !== this._date) return;
		let t = R(e.date, this._today);
		return {
			label: `Show ${t === "Yesterday" ? "yesterday" : t}`,
			go: () => {
				this._goDay(e.date);
			}
		};
	}
	_renderPlayer(t, n) {
		return e`<rv-player
      .rate=${this._rate}
      .note=${this._note}
      .message=${this._boardMessage(t, n)}
      .action=${t && !t.segments.length && !this._playFailure ? this._earlierAction() : void 0}
      .cameraName=${this.cameraName}
      .number=${this.number}
      .ratio=${this.ratio}
      .poster=${t ? this._poster() : void 0}
      .starting=${this._pending}
      @rv-play-request=${() => {
			this._cursor !== void 0 && this.playAt(this._cursor);
		}}
      @rv-paused=${() => {
			this.requestUpdate();
		}}
      @rv-full=${(e) => {
			this._behindFull(e.detail.full);
		}}
      @rv-first-frame=${(e) => {
			this._pending = !1;
			let t = this._metrics.codec ?? Zn(this._player?.mseStats?.mime);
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
      ${this._renderHover()}
      ${this._renderRail()}
    </rv-player>`;
	}
	static styles = [
		a,
		Ke,
		ut,
		n`
      /* The day line: the day, then the zoom and the clock at the right. One
         40 px row (44 when narrow) that never wraps. */
      .dayline {
        display: flex;
        align-items: center;
        gap: 14px;
        height: 40px;
      }
      .clock {
        margin-left: auto;
        font-family: var(--rv-font-cond);
        font-size: 28px;
        font-weight: 600;
        line-height: 1;
        font-variant-numeric: tabular-nums;
        white-space: nowrap;
      }
      .zoom {
        display: flex;
        align-items: center;
        margin-left: auto;
      }
      .zoom + .clock {
        margin-left: 0;
      }
      .zoom button {
        display: grid;
        place-items: center;
        width: 40px;
        height: 40px;
        min-height: 0;
        padding: 0;
        border: 0;
        background: none;
        color: var(--rv-text);
        transition: background-color 0.15s;
      }
      .zoom button svg {
        width: 20px;
        height: 20px;
      }
      @media (hover: hover) {
        .zoom button:hover:not(:disabled) {
          background: var(--rv-ground-2);
        }
      }
      .zoom button:active:not(:disabled) {
        background: var(--rv-ground-2);
      }
      .zoom button:disabled {
        color: var(--rv-muted);
        opacity: 0.45;
      }
      .zoom .span {
        min-width: 44px;
        font-family: var(--rv-font-cond);
        font-size: 13px;
        font-weight: 600;
        text-align: center;
        font-variant-numeric: tabular-nums;
        color: var(--rv-muted);
      }
      @media (prefers-reduced-motion: reduce) {
        .zoom button {
          transition: none;
        }
      }
      /* The timeline narrow (576 px or less): its own column of zoom buttons. */
      @container (max-width: 624px) {
        .dayline .zoom {
          display: none;
        }
        .dayline .clock {
          margin-left: auto;
        }
      }
      /* A short window, two columns: the timeline compact on top, then one row
         of the day, the transport, the zoom and the clock (layout.ts), all
         compact: 8 px gaps, the speed and the quality squares together, the clock at
         22 px, the zoom without its span (the strip's hours say it) and its
         buttons 36 wide, the day's button tighter. 640 px in all; where even
         that does not fit, the clock (and the zoom) wrap to a row of
         their own at the right rather than cover the transport. */
      @media (min-height: 481px) and (max-height: 760px) {
        @container rv-page ${De} {
          .deck {
            flex-flow: row wrap;
            justify-content: flex-end;
            align-items: center;
            gap: 8px;
            padding: 8px 24px 14px;
          }
          .deck > * {
            flex: 0 0 100%;
          }
          .dayline {
            display: contents;
          }
          .timeline-wrap {
            order: 1;
            --rv-strip-short: 1;
          }
          .day-nav {
            flex: none;
            order: 2;
          }
          /* The transport's own row at its narrowest: Previous, Play, Next,
             the speed, the quality, More (its container has no width of its own). */
          .deck > .transport {
            flex: 1 0 ${i(On)}px;
            order: 2;
          }
          .deck .toolbar {
            gap: 8px;
          }
          /* Not a small phone's tighter transport (its query asks the same width). */
          .deck .toolbar .group {
            gap: 8px;
          }
          .deck .toolbar button.play {
            width: 56px;
          }
          /* Where the speed is a square, the quality is one too. */
          @container transport (max-width: 640px) {
            .toolbar .quality {
              display: none;
            }
            .toolbar .quality-cycle {
              display: grid;
              font-family: var(--rv-font-cond);
              font-size: 15px;
              font-weight: 600;
            }
          }
          .dayline .zoom {
            flex: none;
            order: 3;
            margin-left: 0;
          }
          .dayline .zoom .span {
            display: none;
          }
          .dayline .zoom button {
            width: 36px;
          }
          .day-nav .pick {
            padding: 0 4px 0 8px;
          }
          .dayline .clock {
            flex: none;
            order: 3;
            margin-left: 0;
            font-size: 22px;
          }
        }
      }
      .timeline-wrap {
        position: relative;
      }
      /* The rail's controls (in the player, full screen): on ink. */
      .rail-controls {
        display: flex;
        align-items: center;
        gap: 8px;
      }
      .rail-controls button {
        display: grid;
        place-items: center;
        width: 40px;
        height: 40px;
        min-height: 0;
        padding: 0;
        border: 0;
        background: transparent;
        color: var(--rv-on-board);
      }
      .rail-controls button:disabled {
        opacity: 0.45;
      }
      .rail-controls button:focus-visible {
        outline: 2px solid var(--rv-on-board);
        outline-offset: 2px;
      }
      .rail-controls button.play {
        width: 56px;
        background: var(--rv-on-board);
        color: var(--rv-board);
      }
      @media (hover: hover) {
        .rail-controls button:hover:not(:disabled) {
          background: var(--rv-board-button-hover);
        }
        .rail-controls button.play:hover:not(:disabled) {
          background: var(--rv-on-board);
          opacity: 0.88;
        }
      }
      .rail-controls .clock {
        margin-left: 6px;
        font-size: 22px;
      }
      .clock.blank {
        color: var(--rv-muted);
      }
      /* A banner's Try again: outlined, 40 px (44 in a narrow container, below). */
      .problem .retry {
        min-height: 40px;
      }
      .rail-controls .clock.blank {
        color: var(--rv-on-board-muted);
      }
      /* A day being read: the transport at rest. */
      .transport.resting {
        opacity: 0.45;
      }
      /* The picture under the timeline's pointer: on ink, at the picture's bottom left. */
      .hover-thumb {
        inset: auto auto 8px 8px;
        z-index: 2;
        width: 160px;
        border: 2px solid var(--rv-board);
        background: var(--rv-board);
        pointer-events: none;
      }
      .hover-thumb img {
        display: block;
        width: 100%;
        aspect-ratio: var(--ratio, 16 / 9);
        object-fit: cover;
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
      /* 40 px; a finger's 44 in a narrow container (set on the toolbar below:
         its own buttons would ask the transport's width, not the page's). */
      .toolbar button,
      .toolbar .action {
        min-height: 0;
        height: var(--rv-transport-h, 40px);
        box-sizing: border-box;
      }
      .toolbar .group {
        display: flex;
        align-items: center;
        gap: 8px;
      }
      .square {
        width: var(--rv-transport-h, 40px);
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
      /* Previous and next event: bare icons, a fill when pointed at or pressed. */
      .toolbar .bare {
        border-color: transparent;
        background: transparent;
      }
      .toolbar .bare:active:not(:disabled) {
        background: var(--rv-ground-2);
      }
      /* The speeds and the quality: as tabs, the one chosen in ink with an
         ink rule under it, the others muted. */
      .seg {
        position: relative;
        display: flex;
        flex: none;
      }
      .seg button {
        min-width: 44px;
        padding: 0 8px;
        border: 0;
        border-radius: 0;
        background: transparent;
        color: var(--rv-muted);
        box-shadow: inset 0 -3px 0 transparent;
        font-family: var(--rv-font-cond);
        font-size: 15px;
        font-weight: 600;
        font-variant-numeric: tabular-nums;
      }
      .seg button[aria-checked="true"],
      .seg button[aria-pressed="true"] {
        color: var(--rv-text);
        box-shadow: inset 0 -3px 0 var(--rv-text);
      }
      .seg button:disabled {
        opacity: 0.45;
      }
      .seg button:focus-visible {
        outline-offset: -2px;
      }
      /* A hairline between the groups (the speeds, the quality, the actions). */
      .seg::before,
      .secondary::before {
        content: "";
        position: absolute;
        left: -8px;
        top: 8px;
        bottom: 8px;
        width: 1px;
        background: var(--rv-rule);
      }
      .speed {
        margin-left: auto;
      }
      .speed-cycle {
        display: none;
        margin-left: auto;
        font-family: var(--rv-font-cond);
        font-size: 15px;
        font-weight: 600;
      }
      .more,
      .quality-cycle {
        display: none;
      }
      /* What a recording playing allows: quiet, always there, dimmed until then. */
      .secondary {
        position: relative;
        display: flex;
        align-items: center;
        gap: 4px;
      }
      /* A disabled button and the link that replaces it: the same box (no shift). */
      .action {
        display: inline-flex;
        align-items: center;
        box-sizing: border-box;
        gap: 8px;
        padding: 0 8px;
        border: 1px solid transparent;
        border-radius: 2px;
        background: transparent;
        color: var(--rv-text);
        font-size: 15px;
        font-weight: 500;
        white-space: nowrap;
        text-decoration: none;
      }
      @media (hover: hover) {
        a.action:hover {
          text-decoration: underline;
        }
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
      /* A phone (and a narrow panel or a short window): the speeds one square
         that cycles, the actions behind "More". 640: the full row needs about
         630 px. The squares are bare, as Previous and Next are: only Play is
         filled, only the day button outlined. Their height is the row's (40
         px; 44 in a narrow container). */
      @container transport (max-width: 640px) {
        .speed {
          display: none;
        }
        .speed-cycle,
        .more {
          display: grid;
        }
        .seg::before,
        .secondary::before {
          display: none;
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
        /* Neither square gives way to the others. */
        .speed-cycle,
        .more,
        .quality-cycle {
          flex: none;
        }
      }
      .toolbar .speed-cycle,
      .toolbar .quality-cycle,
      .toolbar .more {
        border-color: transparent;
        background: transparent;
      }
      .toolbar .more[aria-expanded="true"],
      .toolbar .speed-cycle:active:not(:disabled),
      .toolbar .quality-cycle:active:not(:disabled),
      .toolbar .more:active {
        background: var(--rv-ground-2);
      }
      @media (hover: hover) {
        .toolbar .bare:hover:not(:disabled),
        .toolbar .speed-cycle:hover:not(:disabled),
        .toolbar .quality-cycle:hover:not(:disabled),
        .toolbar .more:hover {
          background: var(--rv-ground-2);
        }
      }
      /* Two columns: the deck sits at the window's foot, so "More" opens
         upward, over the picture (as the calendar does); one column, and a
         phone held sideways, downward. Opening it never grows the page. */
      @media (min-height: 481px) {
        @container rv-page ${De} {
          /* Only as the menu: in the row itself it would move up onto the timeline. */
          @container transport (max-width: 640px) {
            .toolbar .secondary {
              top: auto;
              bottom: calc(100% + 4px);
            }
          }
        }
      }
      /* A small phone (360, 375): tighter gaps, and Play as square as the rest. */
      @container transport (max-width: 360px) {
        .toolbar .group {
          gap: 4px;
        }
        .toolbar button.play {
          width: 44px;
        }
      }
      /* The smallest (320): the quality is one square too. */
      @container transport (max-width: 330px) {
        .quality {
          display: none;
        }
        .quality-cycle {
          display: grid;
          font-family: var(--rv-font-cond);
          font-size: 15px;
          font-weight: 600;
        }
      }
      /* The filters: one row that scrolls sideways, fading where it is cut
         (one column); in the events column, they wrap. */
      .filters {
        display: flex;
        flex-wrap: nowrap;
        align-items: center;
        gap: 8px;
        overflow-x: auto;
        scrollbar-width: none;
        /* Room for a chip's focus ring inside the scrolling row. */
        padding: 4px;
        margin: -4px;
      }
      .filters.cut {
        mask-image: linear-gradient(to right, var(--rv-text) calc(100% - 40px), transparent);
      }
      .filters.cut-start {
        mask-image: linear-gradient(to right, transparent, var(--rv-text) 40px);
      }
      .filters.cut.cut-start {
        mask-image: linear-gradient(to right, transparent, var(--rv-text) 40px, var(--rv-text) calc(100% - 40px), transparent);
      }
      /* Room at the row's end, inside the scroller, for the last chip's ring. */
      .filters::after {
        content: "";
        flex: none;
        width: 10px;
      }
      /* In the events column: the chips on a grid, three across where they
         fit (six make two even rows), filling from the left; the group keeps
         its name ("What was detected") without the visible label. */
      @container ${De} {
        .filters {
          display: grid;
          /* Three across; two where a third would cut the words (a 320 px column). */
          grid-template-columns: repeat(auto-fill, minmax(max(112px, calc((100% - 16px) / 3)), 1fr));
          overflow-x: visible;
        }
        .filters .label {
          display: none;
        }
        .filters .chip {
          min-width: 0;
          padding: 0 8px;
        }
        .filters .chip.plain {
          grid-column: span 2;
        }
        .filters.cut,
        .filters.cut-start {
          mask-image: none;
        }
        .filters::after {
          display: none;
        }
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
        transition: background-color 0.15s;
      }
      @media (prefers-reduced-motion: reduce) {
        .chip {
          transition: none;
        }
      }
      .chip svg {
        width: 18px;
        height: 18px;
      }
      /* Counts in the condensed face, as every number is. */
      .chip .count {
        color: var(--rv-muted);
        font-family: var(--rv-font-cond);
        font-weight: 600;
        font-variant-numeric: tabular-nums;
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
      @media (hover: hover) {
        .chip[aria-pressed="true"]:hover {
          background: var(--rv-text);
        }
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
        margin-top: 14px;
      }
      .check {
        display: flex;
        flex-direction: column;
        gap: 14px;
        margin-top: 8px;
        padding-top: 14px;
        border-top: 2px solid var(--rv-rule-strong);
      }
      .check h3 {
        margin: 0;
        font-family: var(--rv-font-cond);
        font-size: 22px;
        font-weight: 600;
      }
      .check p {
        margin: 0;
      }
      .check .support > .actions {
        margin: 4px 0 8px;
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
        gap: 4px 14px;
        padding: 8px 0;
        border-bottom: 1px solid var(--rv-rule);
      }
      .reports .when {
        flex: 1;
        min-width: 14em;
        font-size: 15px;
      }
      /* Narrow (a phone): after the rules above, which it overrides. */
      @container (max-width: 600px) {
        .dayline {
          height: 44px;
          gap: 8px;
        }
        .clock {
          font-size: 22px;
        }
        .hover-thumb {
          width: 112px;
        }
        .filters .chip {
          min-height: 44px;
        }
        /* Every other control a finger's size: the admin's disclosures, options
           and buttons, a banner's actions, the list's "Show every event". */
        .foot summary,
        .foot .option,
        .foot button,
        .problem button,
        .problem .retry,
        .problem summary,
        .events .clear {
          min-height: 44px;
        }
        .problem summary {
          min-width: 44px;
        }
        /* More help on a row of its own: flush left, 8 px under the words. */
        .problem .help-link {
          display: flex;
          width: fit-content;
          min-height: 44px;
          margin: 8px 0 0;
        }
        .problem .acts .help-link {
          margin: 0;
        }
        /* The transport (asked on the toolbar: its buttons would ask the
           transport's own width): every control a finger's size. */
        .deck .toolbar {
          --rv-transport-h: 44px;
          gap: 8px;
          height: 44px;
        }
      }
      /* A small phone: the transport's own gaps (a row 360 px or less wide). */
      @container (max-width: 388px) {
        .deck .toolbar {
          gap: 4px;
        }
      }
      /* The smallest phones: the clock drops its seconds before anything else gives way. */
      @container (max-width: 359px) {
        .clock .sec {
          display: none;
        }
      }
    `
	];
}, Yn = (e) => new Promise((t) => {
	setTimeout(t, e);
}), Xn = (e) => `${Math.round(e / 1e6)} MB`;
function Zn(e) {
	return /codecs="?([^",]+)/.exec(e ?? "")?.[1] ?? null;
}
function Qn(e) {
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
function $n(e, t, n) {
	if (n?.how === "none") return `not here: ${n.why ?? "no way to paint them"}`;
	let r = n ? `painted with ${n.how}${n.why ? ` (${n.why})` : ""} · ` : "";
	if (t) return `${r}the scrub session could not open: the buffer only`;
	let i = n?.failure ? ` · last picture not shown: ${n.failure}` : "";
	if (!e) return `${r}none yet${i}`;
	let a = `${String(e.shown)} shown of ${String(e.asked)} asked${e.missed ? `, ${String(e.missed)} missed` : ""}`;
	return `${r}${e.last ? `${a} (last: ${e.last})` : a}${i}`;
}
function er(e, t, n) {
	return n ? "cached file (Range)" : e ? "progressive" : t ? "whole file first (to seek)" : "whole file first (WebKit)";
}
function tr(e) {
	let t = `${(e.bytes / 1e6).toFixed(1)} MB`, n = rr(e), r = n ? ` · ${n}` : "";
	if (e.error) return `failed: ${e.error}${r}`;
	let i = typeof e.stopped_ms == "number" ? `copied to ${(e.stopped_ms / 6e4).toFixed(1)} min (${t})` : void 0, a = e.complete ? `cached (${t})` : i ?? `filling (${t} so far)`;
	if (n) return `${a}${r}`;
	if (typeof e.cut_error == "string") return `${a} · Reolink protocol cut not used: ${e.cut_error}`;
	let o = e.cut;
	if (!o) return a;
	let s = typeof o.first_fragment_ms == "number" ? `first fragment ${Math.round(o.first_fragment_ms)} ms` : "no fragment", c = o.login === "new" ? ", new login" : o.login ? ", shared login" : "";
	return `${a} · Reolink protocol cut: ${o.error ? `failed (${o.error})` : `${s}${c}`}`;
}
function nr(e) {
	if (e.cut_waiting === !0) return "Waiting for the doorbell to finish sending another recording…";
	let t = e.sd_cut;
	if (!t) return;
	if (typeof t.media_s != "number") return "Asking the doorbell for this recording…";
	let n = typeof t.length_s == "number" ? ` of ${String(Math.round(t.length_s))}` : "";
	return `Fetching the recording from the doorbell: ${String(Math.round(t.media_s))}${n} s`;
}
function rr(e) {
	let t = e.sd_cut;
	if (!t) return e.cut_waiting === !0 ? "from the doorbell: waiting while it sends another recording" : void 0;
	let n = [typeof t.first_fragment_ms == "number" ? `first fragment ${String(Math.round(t.first_fragment_ms))} ms` : typeof t.first_chunk_ms == "number" ? `first bytes ${String(Math.round(t.first_chunk_ms))} ms` : "nothing yet"];
	if (typeof t.media_s == "number") {
		let e = typeof t.length_s == "number" ? ` of ${String(Math.round(t.length_s))}` : "";
		n.push(`${String(Math.round(t.media_s))}${e} s`);
	}
	return typeof t.spans == "number" && t.spans > 1 && n.push(`${String(t.spans)} tries`), typeof e.cut_wait_ms == "number" && e.cut_wait_ms >= 1e3 && n.push(`waited ${String(Math.round(e.cut_wait_ms / 1e3))} s for another recording`), t.codec && n.push(t.codec === "h265" ? "H.265" : "H.264"), `from the doorbell: ${n.join(", ")}`;
}
function ir() {
	try {
		let e = window.localStorage.getItem(Vn);
		if (e && rt.includes(e)) return e;
	} catch {}
	return it(navigator.userAgent);
}
function ar() {
	try {
		return window.localStorage.getItem(Hn) === "file" ? "file" : "auto";
	} catch {
		return "auto";
	}
}
function or(e) {
	try {
		window.localStorage.setItem(Hn, e);
	} catch {}
}
function sr(e) {
	try {
		window.localStorage.setItem(Vn, e);
	} catch {}
}
function cr(t) {
	let n = t ?? "--:--:--";
	return e`<span class="clock ${t === void 0 ? "blank" : ""}"
    >${n.slice(0, -3)}<span class="sec">${n.slice(-3)}</span></span
  >`;
}
function Z(e) {
	return `${String(e)}×`;
}
customElements.get("rv-playback") || customElements.define("rv-playback", Jn);
function Q(e, t) {
	return `${e.segment_id}|${e.stream}|${t.start}`;
}
function $(e) {
	return e < 1e6 ? `${Math.max(1, Math.round(e / 1e3))} KB` : `${(e / 1e6).toFixed(1)} MB`;
}
function lr(e, t, n) {
	let r = document.createElement("a");
	r.href = t, r.download = n, r.hidden = !0, e.appendChild(r), r.click(), r.remove();
}
//#endregion
export { Rn as CHECK_SESSION_MIN, Nn as EVENTS_RETRIES, Mn as EVENTS_RETRY_MS, X as PRELOAD_LEAD_MS, jn as PROGRESSIVE_SEEK_LIMIT_MS, zn as PROGRESS_EVERY_MS, Ln as RECOVER_EVERY_MS, Jn as RvPlayback, qn as SCRUB_HOLD_MS, kn as SHORTCUT_STEP_MS, Pn as STALE_TODAY_S, In as THUMB_PAUSE_MAX_MS, An as TODAY_REFRESH_MS, Ft as a, wt as c, $ as clipSize, er as deliveryOf, tr as describeCache, Qn as describePlayer, $n as describeScrub, nr as doorbellNote, Pt as i, zt as n, Nt as o, Vt as r, Z as rateLabel, Ot as s, Q as saveKey, Dn as t, Zn as videoCodec };
