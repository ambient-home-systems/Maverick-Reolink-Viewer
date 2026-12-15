import { i as e, n as t, o as n, r, s as i } from "./lit-xoJTt6H1.js";
import { At as a, B as o, Ct as s, Dt as c, H as l, L as u, Rt as d, St as ee, U as te, V as ne, _ as re, h as ie, kt as ae, m as f, tt as p, z as m } from "./live-DR43Q0Wj.js";
//#region src/integration.ts
function oe(e) {
	if (e?.degraded) return e.compat.ok ? !e.hosts.length && !e.cameras.length ? {
		kind: "none",
		title: "No Reolink devices yet",
		text: "Set up your cameras or NVR in Home Assistant's Reolink integration first.",
		advice: "Settings > Devices & services > Add integration > Reolink. They appear here once it has loaded them."
	} : {
		kind: "stopped",
		title: "The Reolink integration is not running",
		text: "Home Assistant's Reolink integration has not loaded your cameras or NVR, so Reolink Viewer cannot reach them.",
		advice: "Check it under Settings > Devices & services > Reolink: it may be waiting for a camera or NVR to come back online. Live view, recordings and events come back once it runs."
	} : {
		kind: "changed",
		title: "Reolink Viewer needs an update",
		text: "A Home Assistant update changed its Reolink integration, and this version of Reolink Viewer cannot work with it.",
		advice: "Update Reolink Viewer in HACS when a new version is out. Until then, live view, recordings and events are off here. Your cameras keep recording, the Reolink app still works, and your devices and their settings are still here.",
		technical: le(e.compat)
	};
}
function se(e, t) {
	let n = (e) => e.split(".").map((e) => Number.parseInt(e, 10) || 0), [r, i] = [n(e), n(t)];
	for (let e = 0; e < Math.max(r.length, i.length); e += 1) {
		let t = (r[e] ?? 0) - (i[e] ?? 0);
		if (t) return t > 0;
	}
	return !1;
}
function ce(e, t) {
	if (!e) return;
	let n = e.version;
	if (n !== t) return n === void 0 || se(t, n) ? {
		text: `This page is Reolink Viewer ${t}, but Home Assistant is still running ${n ?? "an older version"}: it has not restarted since the update.`,
		advice: "Restart Home Assistant (Settings > System > Restart), then reload this page."
	} : {
		text: `Home Assistant runs Reolink Viewer ${n}, but this page is still ${t}, from the browser's cache.`,
		advice: "Reload this page: Ctrl+F5 on a computer; in the Home Assistant app, pull down on the page."
	};
}
function le(e) {
	return [...e.errors, ...e.reolink_aio_version ? [`reolink-aio ${e.reolink_aio_version}`] : []].join("\n");
}
function h(e, t) {
	return /not loaded/i.test(e) ? {
		text: `${t} could not load: Reolink Viewer is not running.`,
		advice: "Check it under Settings > Devices & services, then try again."
	} : /internals changed|incompatible/i.test(e) ? {
		text: `${t} could not load: Reolink Viewer needs an update to work with this Home Assistant release.`,
		advice: "Update it in HACS when a new version is out."
	} : /unknown command/i.test(e) ? {
		text: `${t} could not load: Reolink Viewer was updated, but Home Assistant has not restarted since.`,
		advice: "Restart Home Assistant, then reload this page."
	} : {
		text: `${t} could not load from Home Assistant.`,
		advice: "Check the connection to Home Assistant, then try again."
	};
}
//#endregion
//#region src/version.ts
var g = "0.80.1", ue = "https://github.com/ambient-home-systems/Maverick-Reolink-Viewer", de = {
	guide: ["user-guide"],
	troubleshooting: ["troubleshooting"],
	cameras: ["cameras"],
	changed: ["troubleshooting", "reolink-viewer-needs-an-update"],
	stopped: ["troubleshooting", "the-reolink-integration-is-not-running"],
	none: ["troubleshooting", "no-reolink-devices-yet"],
	loading: ["troubleshooting", "a-page-could-not-load"],
	updated: ["troubleshooting", "after-an-update"],
	recordings: ["troubleshooting", "recordings-and-events"]
};
function _(e) {
	let [t, n] = de[e];
	return `${ue}/blob/v${g}/docs/${t}.md${n ? `#${n}` : ""}`;
}
//#endregion
//#region src/problem.ts
function v(t, n, i = {}) {
	return e`<div class="banner ${i.kind ?? "error"} problem" role="alert">
    <strong>${t.text}</strong>${t.advice ? e` ${t.advice}` : r}
    ${i.action ? e`<span class="acts">${i.action}${i.help ? y(i.help) : r}</span>` : i.help ? e` ${y(i.help)}` : r}
    ${n ? e`<details>
          <summary>Details</summary>
          <span class="technical">${n}</span>
        </details>` : r}
  </div>`;
}
function y(t, n = "More help") {
	return e`<a class="help-link" href=${_(t)} target="_blank" rel="noopener noreferrer"
    >${n}${p("external")}</a
  >`;
}
//#endregion
//#region src/wall/remember.ts
var fe = "rv-live-mode", pe = "rv-wall-layout";
function me(e) {
	try {
		return window.localStorage.getItem(e);
	} catch {
		return null;
	}
}
function b(e, t) {
	try {
		t === void 0 ? window.localStorage.removeItem(e) : window.localStorage.setItem(e, t);
	} catch {}
}
function he() {
	return me(fe) === "wall" ? "wall" : "board";
}
function x(e) {
	b(fe, e);
}
function ge() {
	return me(pe) ?? void 0;
}
function _e(e) {
	b(pe, e);
}
//#endregion
//#region src/components/navigation.ts
var S = "rv-navigate", C = "rv-replace-route", w = "rv-toast", ve = "rv-day";
function T(e, t) {
	e.dispatchEvent(new CustomEvent(S, {
		detail: t,
		bubbles: !0,
		composed: !0
	}));
}
function ye(e, t) {
	e.dispatchEvent(new CustomEvent(C, {
		detail: t,
		bubbles: !0,
		composed: !0
	}));
}
function be(e, t, n = "info") {
	e.dispatchEvent(new CustomEvent(w, {
		detail: {
			message: t,
			kind: n
		},
		bubbles: !0,
		composed: !0
	}));
}
function xe(e) {
	if (e.view === "live-check") return "#live-check";
	if (e.view === "wall") return e.layout ? `#wall/${encodeURIComponent(e.layout)}` : "#wall";
	if (e.view === "list") return "#devices";
	if (e.view === "events") return e.date ? `#events/${e.date}` : "#events";
	if (e.view === "live") return "";
	if (e.view === "playback") {
		if (e.id === void 0) return "#playback";
		let t = e.at === void 0 ? "" : `/${String(e.at)}`;
		return `#playback/${encodeURIComponent(e.id)}${t}`;
	}
	return `#device/${encodeURIComponent(e.id)}/${e.tab}`;
}
var E = /^#device\/([^/]+)\/playback(?:\/(\d+))?$/;
function Se(e) {
	return E.test(e);
}
function Ce(e) {
	if (e === "#live-check") return { view: "live-check" };
	if (e === "#wall") return { view: "wall" };
	let t = /^#wall\/([^/]+)$/.exec(e);
	if (t?.[1]) return {
		view: "wall",
		layout: decodeURIComponent(t[1])
	};
	if (e === "#devices") return { view: "list" };
	if (e === "#events") return { view: "events" };
	let n = /^#events\/(\d{4}-\d{2}-\d{2})$/.exec(e);
	if (n?.[1]) return {
		view: "events",
		date: n[1]
	};
	if (e === "#playback") return { view: "playback" };
	let r = /^#playback\/([^/]+)(?:\/(\d+))?$/.exec(e) ?? E.exec(e);
	if (r?.[1]) {
		let e = decodeURIComponent(r[1]);
		return r[2] ? {
			view: "playback",
			id: e,
			at: Number(r[2])
		} : {
			view: "playback",
			id: e
		};
	}
	let i = /^#device\/([^/]+)(?:\/(overview|live|settings))?$/.exec(e);
	if (!i?.[1]) return { view: "live" };
	let a = i[2];
	return {
		view: "device",
		id: decodeURIComponent(i[1]),
		tab: a === "live" || a === "settings" ? a : "overview"
	};
}
//#endregion
//#region src/components/live-grid.ts
var D = 8, we = "rv-board", Te = class extends t {
	static properties = {
		hass: { attribute: !1 },
		_full: { state: !0 },
		_boardFull: { state: !0 },
		_width: { state: !0 },
		_live: { state: !0 }
	};
	_data = new m(this);
	_resize;
	_announced;
	constructor() {
		super(), this._boardFull = !1, this._width = 0, this._live = /* @__PURE__ */ new Set();
	}
	connectedCallback() {
		super.connectedCallback(), document.addEventListener("fullscreenchange", this._onFullscreen), typeof ResizeObserver < "u" && (this._resize = new ResizeObserver((e) => {
			let t = e.at(-1);
			t && Math.abs(t.contentRect.width - this._width) >= 1 && (this._width = t.contentRect.width);
		}), this._resize.observe(this));
	}
	disconnectedCallback() {
		super.disconnectedCallback(), document.removeEventListener("fullscreenchange", this._onFullscreen), this._resize?.disconnect(), this._resize = void 0;
	}
	_onFullscreen = () => {
		this._boardFull = document.fullscreenElement === this;
	};
	_toggleBoardFull() {
		document.fullscreenElement === this ? document.exitFullscreen().catch(() => void 0) : this.requestFullscreen().catch(() => void 0);
	}
	willUpdate() {
		this._data.hass = this.hass;
	}
	updated() {
		let e = this._data.cameras;
		if (e && e !== this._announced) {
			this._announced = e;
			let t = O(e);
			this.dispatchEvent(new CustomEvent(we, {
				detail: { cameras: t },
				bubbles: !0,
				composed: !0
			}));
		}
	}
	render() {
		let t = this._data, n = t.cameras, i = document.fullscreenEnabled && typeof this.requestFullscreen == "function";
		return e`<div class="head">
        <h1>Live</h1>
        ${n?.length ? e`<p class="count">
              ${Ee(n, this._live, n.filter((e) => te(this.hass, l(e)) !== void 0).length)}
            </p>` : r}
        ${n?.length ? e`<button
              class="text with-icon wall"
              @click=${() => {
			x("wall"), T(this, { view: "wall" });
		}}
            >
              ${p("enterFull")}Wall
            </button>` : r}
        ${i && n?.length ? e`<button class="text with-icon full" @click=${() => {
			this._toggleBoardFull();
		}}>
              ${p(this._boardFull ? "exitFull" : "enterFull")}${this._boardFull ? "Exit full screen" : "Full screen"}
            </button>` : r}
      </div>
      ${t.error ? v(h(t.error, "Live view"), t.error, {
			action: e`<button
              @click=${() => {
				t.reload();
			}}
            >
              Try again
            </button>`,
			help: "loading"
		}) : r}
      ${n === void 0 ? t.error ? r : e`<p class="note">Loading…</p>` : n.length === 0 ? e`<p class="note">No camera can be watched live.</p>` : this._renderGrid(n)}`;
	}
	_renderGrid(t) {
		let n = this._data, r = k(t), i = r.map((e) => A(l(e))), a = i.reduce((e, t) => e + (t ? 2 : 1), 0), o = this._width, s = Math.max(2, Math.min(o >= 1100 ? 5 : o >= 800 ? 4 : o >= 540 ? 3 : 2, a)), c = o ? (o - (s - 1) * D) / s : 0, u = 9 / 16 * c;
		return e`<div
      class="grid"
      style=${`--cols: ${s}; --row: ${u ? `${u.toFixed(1)}px` : "auto"}`}
      @rv-live-open=${(e) => {
			T(this, {
				view: "device",
				id: e.detail.cameraId,
				tab: "live"
			});
		}}
      @rv-live-full=${(e) => {
			e.detail.full ? this._full = e.detail.cameraId : this._full === e.detail.cameraId && (this._full = void 0);
		}}
      @rv-live-state=${(e) => {
			let t = new Set(this._live);
			e.detail.live ? t.add(e.detail.cameraId) : t.delete(e.detail.cameraId), this._live = t;
		}}
    >
      ${r.map((t, r) => e`<rv-live-tile
            class=${i[r] ?? ""}
            fill
            .fit=${De(l(t), i[r], c)}
            .number=${r + 1}
            .hass=${this.hass}
            .camera=${t}
            .connection=${l(t)}
            .image=${n.images[t.id]}
            .iceServers=${n.iceServers}
            .warm=${ne(this.hass, t)}
            .suspended=${this._full !== void 0 && this._full !== t.id}
            .controls=${t.controls}
            openable
          ></rv-live-tile>`)}
    </div>`;
	}
	static styles = [u, n`
      :host {
        display: block;
        padding: 16px 24px 28px;
        color: var(--rv-on-board);
        background: var(--rv-board);
        box-shadow: inset 0 -1px var(--rv-board-edge);
      }
      .head {
        display: flex;
        align-items: baseline;
        gap: 14px;
        margin-bottom: 12px;
      }
      h1 {
        margin: 0;
        font-family: var(--rv-font-cond);
        font-size: 22px;
        font-weight: 600;
      }
      .count,
      .note {
        margin: 0;
        color: var(--rv-on-board-muted);
        font-size: 15px;
      }
      button.wall {
        margin-left: auto;
      }
      button.full,
      button.wall {
        color: var(--rv-on-board);
      }
      button.wall + button.full {
        margin-left: 0;
      }
      button.full:focus-visible,
      button.wall:focus-visible {
        outline-color: var(--rv-on-board);
      }
      .grid {
        display: grid;
        grid-template-columns: repeat(var(--cols, 2), minmax(0, 1fr));
        grid-auto-rows: var(--row, auto);
        grid-auto-flow: dense;
        gap: ${D}px;
      }
      rv-live-tile.tall {
        grid-row: span 2;
      }
      rv-live-tile.wide {
        grid-column: span 2;
      }
      @media (max-width: 600px) {
        :host {
          padding: 12px 12px 20px;
        }
      }
    `];
};
function Ee(e, t, n = 0) {
	let r = e.filter((e) => t.has(e.id)).length, i = r ? `${String(r)} of ${String(e.length)} playing` : `${String(e.length)} ${e.length === 1 ? "camera" : "cameras"}`;
	return n ? `${i} · ${String(n)} offline` : i;
}
function O(e) {
	return k(e).map((e, t) => {
		let n = j(l(e));
		return {
			id: e.id,
			name: e.name,
			number: t + 1,
			...n ? { ratio: n } : {}
		};
	});
}
function k(e) {
	let t = e.filter((e) => A(l(e)) === "tall");
	return [...t, ...e.filter((e) => !t.includes(e))];
}
function De(e, t, n) {
	let r = j(e);
	if (!r) return "cover";
	let i = n ? D / n : 0, a = 9 / 16;
	return r > (t === "tall" ? 1 / (2 * a + i) : t === "wide" ? (2 + i) / a : 1 / a) * 1.02 ? "contain" : "cover";
}
function A(e) {
	let t = j(e);
	if (t) {
		if (t < 1.2) return "tall";
		if (t > 2.4) return "wide";
	}
}
function j(e) {
	let t = e?.streams.sub?.encoding, n = t?.width, r = t?.height;
	return n && r ? n / r : void 0;
}
var Oe = class extends t {
	static properties = {
		hass: { attribute: !1 },
		deviceId: { attribute: !1 },
		_error: { state: !0 }
	};
	_data = new m(this);
	willUpdate() {
		this._data.hass = this.hass;
	}
	render() {
		let t = this._data;
		if (t.error) return e`<div class="banner error" role="alert">
        Could not load live view: ${t.error}
        <button
          @click=${() => {
			t.reload();
		}}
        >
          Retry
        </button>
      </div>`;
		if (!t.cameras) return e`<p class="muted">Loading…</p>`;
		let n = o(t.cameras, this.deviceId);
		return n ? e`<div class="board">
        <rv-live-tile
          .hass=${this.hass}
          .camera=${n}
          .connection=${l(n)}
          .image=${t.images[n.id]}
          .iceServers=${t.iceServers}
          .warm=${ne(this.hass, n)}
          .controls=${n.controls}
        ></rv-live-tile>
      </div>
      ${this._renderKeepWarm(n)}` : e`<p class="muted">This camera cannot be watched live.</p>`;
	}
	_renderKeepWarm(t) {
		let n = t.keep_warm_entity;
		if (!n) return r;
		let i = this.hass?.states[n]?.state;
		return e`<label class="keep-warm">
      <input
        type="checkbox"
        aria-labelledby="keep-warm-name"
        aria-describedby="keep-warm-about"
        .checked=${i === "on"}
        ?disabled=${i !== "on" && i !== "off"}
        @change=${(e) => {
			let t = e.target.checked;
			this.hass?.callService("switch", t ? "turn_on" : "turn_off", { entity_id: n }).catch((e) => {
				this._error = d(e).message;
			});
		}}
      />
      <span>
        <strong id="keep-warm-name">Keep warm</strong>
        <span class="muted small" id="keep-warm-about"
          >Keeps the camera connected so its live view starts at once. Uses one of
          its NVR's or camera's stream slots all the time.</span
        >
      </span>
    </label>
    ${this._error ? e`<div class="banner error" role="alert">Could not change it: ${this._error}</div>` : r}`;
	}
	static styles = [u, n`
      :host {
        display: flex;
        flex-direction: column;
        gap: 12px;
        max-width: 1280px;
      }
      /* Video sits on the board's ink, with a margin of it. */
      .board {
        padding: 10px;
        background: var(--rv-board);
        box-shadow: inset 0 0 0 1px var(--rv-board-edge);
      }
      .keep-warm {
        display: flex;
        gap: 8px;
        align-items: flex-start;
      }
      .keep-warm > span {
        display: flex;
        flex-direction: column;
      }
    `];
};
customElements.get("rv-live-grid") || customElements.define("rv-live-grid", Te), customElements.get("rv-live-camera") || customElements.define("rv-live-camera", Oe);
//#endregion
//#region src/playback/timeline-math.ts
var M = 6e4, N = 60 * M, P = 24 * N, F = [
	P,
	6 * N,
	N,
	15 * M,
	5 * M
], ke = .05;
function Ae(e, t, n) {
	return (e - t.start) / t.span * n;
}
function je(e, t, n) {
	return t.start + e / n * t.span;
}
function I(e, t) {
	let n = t.end - t.start, r = F[F.length - 1] ?? 6e4, i = Math.min(Math.max(e.span, r), Math.max(n, r));
	if (i >= n) return {
		start: t.start,
		span: n
	};
	let a = t.now, o = a !== void 0 && a >= t.start && a < t.end ? Math.min(t.end, a + ke * i) : t.end;
	return {
		start: Math.max(t.start, Math.min(e.start, o - i)),
		span: i
	};
}
function Me(e, t, n, r) {
	return I({
		start: n - (n - e.start) / e.span * t,
		span: t
	}, r);
}
function Ne(e, t) {
	let n = e * .01;
	return t > 0 ? F.find((t) => t < e - n) : [...F].reverse().find((t) => t > e + n);
}
function L(e, t, n) {
	return I({
		start: t - e.span / 2,
		span: e.span
	}, n);
}
function Pe(e, t, n) {
	if (e.span >= n.end - n.start) return e;
	let r = (t - e.start) / e.span;
	return r < 0 || r > 1.2 ? L(e, t, n) : r > .8 || r < .2 ? I({
		start: t - .2 * e.span,
		span: e.span
	}, n) : e;
}
var R = [
	M,
	2 * M,
	5 * M,
	10 * M,
	15 * M,
	30 * M,
	N,
	2 * N,
	3 * N,
	6 * N
];
function Fe(e, t, n = 72) {
	for (let r of R) if (r / e.span * t >= n) return r;
	return R[R.length - 1] ?? 36e5;
}
function Ie(e, t, n, r = 72) {
	let i = Fe(e, t, r), a = [], o = e.start + e.span, s = n(e.start), c = Math.ceil((e.start + s) / i) * i - s;
	for (let e = 0; c <= o && e < 500; e += 1) a.push(c), c += i;
	return a;
}
function Le(e, t, n, r = 1) {
	let i = r / n * t.span, a = t.start + t.span, o = [];
	for (let n of e) {
		if (n.end < t.start || n.start > a) continue;
		let e = o.at(-1);
		e && n.start - e.end <= i ? e.end = Math.max(e.end, n.end) : o.push({
			start: n.start,
			end: n.end
		});
	}
	return o;
}
function z(e, t) {
	let n = 0, r = e.length - 1, i;
	for (; n <= r;) {
		let a = n + r >> 1, o = e.at(a);
		if (!o) break;
		o.start <= t ? (t < o.end && (i = o), n = a + 1) : r = a - 1;
	}
	return i;
}
function Re(e, t) {
	return e.find((e) => e.start > t);
}
function ze(e, t) {
	let n = z(e, t);
	if (n) return {
		segment: n,
		offset: t - n.start
	};
	let r = Re(e, t);
	return r ? {
		segment: r,
		offset: 0
	} : void 0;
}
function Be(e, t) {
	return t.size === 0 ? e : e.filter((e) => K(e.types).some((e) => t.has(e)));
}
function B(e) {
	let t = K(e.types);
	return t.length === 1 && t[0] === "MOTION";
}
function Ve(e, t, n) {
	let r = Be(e, t);
	return n && !t.has("MOTION") ? r.filter((e) => !B(e)) : r;
}
var V = 10 * M;
function He(e) {
	return e.some((e) => e.end - e.start >= V);
}
function Ue(e, t) {
	return e.find((e) => e.start > t + 500);
}
function We(e, t) {
	let n;
	for (let r of e) if (r.start < t - 1500) n = r;
	else break;
	return n;
}
function Ge(e, t, n = Ke) {
	let r;
	for (let i of e) {
		if (i.start > t) break;
		t < i.end + n && (r = i);
	}
	return r;
}
var Ke = 15e3, H = [
	{
		type: "PERSON",
		label: "Person"
	},
	{
		type: "VEHICLE",
		label: "Vehicle"
	},
	{
		type: "ANIMAL",
		label: "Animal"
	},
	{
		type: "CROSSLINE",
		label: "Line crossing"
	},
	{
		type: "INTRUSION",
		label: "Intrusion"
	},
	{
		type: "LINGER",
		label: "Loitering"
	},
	{
		type: "FACE",
		label: "Face"
	},
	{
		type: "DOORBELL",
		label: "Doorbell"
	},
	{
		type: "PACKAGE",
		label: "Package"
	},
	{
		type: "FORGOTTEN_ITEM",
		label: "Item left"
	},
	{
		type: "TAKEN_ITEM",
		label: "Item taken"
	},
	{
		type: "CRYING",
		label: "Crying"
	},
	{
		type: "IO",
		label: "Alarm input"
	},
	{
		type: "MOTION",
		label: "Motion"
	},
	{
		type: "TIMER",
		label: "Scheduled"
	}
], U = new Map(H.map((e, t) => [e.type, t]));
function qe(e) {
	let t;
	for (let n of e) (t === void 0 || (U.get(n) ?? 99) < (U.get(t) ?? 99)) && (t = n);
	return t ?? "MOTION";
}
function W(e) {
	return H[U.get(e) ?? -1]?.label ?? e.toLowerCase();
}
function G(e) {
	return [...e].sort((e, t) => (U.get(e) ?? 99) - (U.get(t) ?? 99));
}
function K(e) {
	let t = e.filter((e) => e !== "MOTION");
	return G(t.length ? t : e.length ? e : ["MOTION"]);
}
function Je(e) {
	return G(new Set(e.flatMap((e) => K(e.types))));
}
function Ye(e) {
	if (e >= 36e5) {
		let t = Math.round(e / N);
		return `${String(t)} ${t === 1 ? "hour" : "hours"}`;
	}
	let t = Math.round(e / M);
	return `${String(t)} ${t === 1 ? "minute" : "minutes"}`;
}
function Xe(e) {
	return e >= 36e5 ? `${String(Math.round(e / N))} h` : `${String(Math.round(e / M))} min`;
}
function Ze(e) {
	return e >= 216e5 ? 300 : e >= 36e5 ? 60 : e >= 9e5 ? 10 : 5;
}
function Qe(e, t, n) {
	let r = new Date(Date.UTC(e, t - 1, 1)).getUTCDay(), i = new Date(Date.UTC(e, t, 0)).getUTCDate(), a = (r - n % 7 + 7) % 7, o = [...Array.from({ length: a }, () => null), ...Array.from({ length: i }, (e, t) => t + 1)];
	for (; o.length % 7;) o.push(null);
	let s = [];
	for (let e = 0; e < o.length; e += 7) s.push(o.slice(e, e + 7));
	return s;
}
function $e(e, t, n) {
	let r = e * 12 + (t - 1) + n;
	return [Math.floor(r / 12), r % 12 + 1];
}
function et(e, t, n) {
	return `${String(e).padStart(4, "0")}-${String(t).padStart(2, "0")}-${String(n).padStart(2, "0")}`;
}
var tt = {
	person: "PERSON",
	vehicle: "VEHICLE",
	animal: "ANIMAL",
	doorbell: "DOORBELL",
	package: "PACKAGE",
	face: "FACE",
	crying: "CRYING",
	forgotten_item: "FORGOTTEN_ITEM",
	taken_item: "TAKEN_ITEM",
	motion: "MOTION"
};
function q(e) {
	return tt[e] ?? e.toUpperCase();
}
function J(e) {
	return `${e.camera_id}:${String(e.start)}`;
}
function Y(e, t, n, r) {
	let i = /* @__PURE__ */ new Map();
	for (let t of e) i.set(t.camera_id, [...i.get(t.camera_id) ?? [], t]);
	let a = /* @__PURE__ */ new Map(), o = [];
	for (let e of t) {
		let t = q(e.kind);
		for (let s of e.members ?? [{
			camera: e.camera,
			start: e.start,
			end: e.end
		}]) {
			let c = s.end ?? s.start, l = (i.get(s.camera) ?? []).filter((e) => e.start <= c + 3e4 && e.end >= s.start - 3e4), u = l.filter((e) => e.types.includes(t)), d = u.length ? u : l;
			if (d.length) for (let t of d) a.set(J(t), e);
			else if (s.start >= n && s.start < r) {
				let n = {
					camera_id: s.camera,
					start: s.start,
					end: Math.max(c, s.start),
					types: [t],
					segment: null,
					new: !1,
					journal: !0
				};
				o.push(n), a.set(J(n), e);
			}
		}
	}
	return {
		marks: a,
		journal: o
	};
}
var nt = {
	kind: "What it was",
	clock: "Time of day",
	solar: "Light",
	duration: "How long",
	predecessor: "What came before",
	weekend: "Day"
};
function rt(e) {
	return e.name === "signal" ? e.subject || "Signal" : nt[e.name] ?? e.name;
}
function it(e) {
	let t = e.replace(/_/g, " ").trim();
	return t.charAt(0).toUpperCase() + t.slice(1);
}
function at(e) {
	if (e.name === "signal") return it(e.label);
	if (e.name !== "duration") return e.label;
	if (e.label === "open") return "Still going";
	if (e.label === "instant") return "An instant";
	let t = Number(e.label.replace(/^~/, "").replace(/s$/, ""));
	if (!Number.isFinite(t)) return e.label;
	if (t < 90) return `About ${String(t)} s`;
	let n = Math.round(t / 60);
	return n >= 2 ? `About ${String(n)} min` : "About a minute";
}
function ot(e) {
	return e.contribution > .05 ? "rarer than chance" : e.contribution < -.05 ? "more usual" : "as by chance";
}
//#endregion
//#region src/components/unusual-reason.ts
var st = 4, ct = class extends t {
	static properties = { mark: { attribute: !1 } };
	render() {
		let t = this.mark;
		return t ? e`<p class="sentence">${t.reason}</p>
      <ul class="terms" aria-label="Each signal">
        ${t.terms.map((t) => {
			let n = Math.abs(t.contribution), r = n > .05 ? Math.min(1, n / st) * 50 : 0, i = t.contribution >= 0 ? "rarer" : "usual";
			return e`<li>
            <span class="name">${rt(t)}</span>
            <span class="value">${at(t)}</span>
            <span class="way">${ot(t)}</span>
            <span class="bar" aria-hidden="true">
              <span
                class="fill ${i}"
                style="width: ${r.toFixed(1)}%"
              ></span>
            </span>
          </li>`;
		})}
      </ul>` : r;
	}
	static styles = [u, n`
      :host {
        display: block;
      }
      .sentence {
        margin: 0 0 10px;
        font-size: 15px;
      }
      .terms {
        list-style: none;
        margin: 0;
        padding: 0;
        display: grid;
        grid-template-columns:
          max-content minmax(0, max-content) max-content
          minmax(120px, 200px);
        justify-content: start;
        column-gap: 14px;
        row-gap: 6px;
        align-items: center;
        font-size: 14px;
      }
      li {
        display: contents;
      }
      .name {
        color: var(--rv-muted);
      }
      .value {
        overflow-wrap: anywhere;
      }
      .way {
        color: var(--rv-muted);
      }
      /* A centre line; a signal's bar grows right (rarer) or left (more usual). */
      .bar {
        position: relative;
        height: 10px;
        background: linear-gradient(
            var(--rv-rule-strong),
            var(--rv-rule-strong)
          )
          center / 1px 100% no-repeat;
      }
      .fill {
        position: absolute;
        top: 1px;
        bottom: 1px;
        background: var(--rv-text);
      }
      .fill.rarer {
        left: 50%;
        border-radius: 0 4px 4px 0;
      }
      .fill.usual {
        right: 50%;
        border-radius: 4px 0 0 4px;
        background: var(--rv-muted);
      }
      @container (max-width: 640px) {
        .terms {
          grid-template-columns: minmax(0, 1fr) minmax(80px, 120px);
          justify-content: stretch;
        }
        .name {
          grid-column: 1 / -1;
          margin-top: 4px;
        }
        .way {
          display: none;
        }
      }
    `];
};
customElements.get("rv-unusual-reason") || customElements.define("rv-unusual-reason", ct);
var lt = 12e4, ut = 3600, dt = 10, ft = "rv-timetable-feed", pt = "rv-timetable-marks";
function mt(t, n) {
	return e`<div class="now"><b>${re(t, n)} now</b></div>`;
}
var X = n`
  .now {
    display: flex;
    align-items: center;
    gap: 12px;
    height: 30px;
    color: var(--rv-red);
  }
  .now b {
    font-family: var(--rv-font-cond);
    font-size: 15px;
    font-weight: 600;
  }
  .now::after {
    content: "";
    flex: 1;
    height: 2px;
    background: var(--rv-red);
  }
`, ht = class extends t {
	static properties = {
		hass: { attribute: !1 },
		cameras: { attribute: !1 },
		date: { attribute: !1 },
		heading: { attribute: !1 },
		limit: { attribute: !1 },
		cameraFilter: { attribute: !1 },
		typeFilter: { attribute: !1 },
		unusualOnly: { attribute: !1 },
		filters: { attribute: !1 },
		_feed: { state: !0 },
		_marks: { state: !0 },
		_pick: { state: !0 },
		_error: { state: !0 },
		_all: { state: !0 },
		_thumbs: { state: !0 },
		_now: { state: !0 }
	};
	_seq = 0;
	_refresh;
	_clock;
	_thumbsAsked = /* @__PURE__ */ new Set();
	_newestBefore;
	constructor() {
		super(), this.cameras = [], this.heading = "Today", this.limit = 8, this.cameraFilter = /* @__PURE__ */ new Set(), this.typeFilter = /* @__PURE__ */ new Set(), this.unusualOnly = !1, this.filters = !1, this._pick = /* @__PURE__ */ new Set(), this._all = !1, this._thumbs = /* @__PURE__ */ new Map(), this._now = Date.now();
	}
	connectedCallback() {
		super.connectedCallback(), document.addEventListener("visibilitychange", this._onVisibility), this._refresh = setInterval(() => {
			document.visibilityState !== "hidden" && this._isToday && this._load(!0);
		}, lt), this._tick();
	}
	disconnectedCallback() {
		super.disconnectedCallback(), document.removeEventListener("visibilitychange", this._onVisibility), clearInterval(this._refresh), clearTimeout(this._clock);
	}
	_onVisibility = () => {
		document.visibilityState !== "hidden" && this._feed && this._isToday && this._load(!0);
	};
	_tick() {
		this._now = Date.now(), clearTimeout(this._clock), this._clock = setTimeout(() => {
			this._tick();
		}, 6e4 - this._now % 6e4 + 50);
	}
	get _isToday() {
		return this.date === void 0 || this.date === f(this._now, this.hass?.config?.time_zone);
	}
	willUpdate(e) {
		e.has("date") && e.get("date") !== void 0 && (this._feed = void 0, this._marks = void 0, this._error = void 0, this._all = !1, this._newestBefore = void 0);
	}
	updated(e) {
		let t = e.has("hass") && this.hass && !this._feed && this._seq === 0, n = e.has("date") && e.get("date") !== void 0;
		(t || n) && this._load(!1).then(() => this._isToday ? this._load(!0) : void 0), (e.has("cameraFilter") || e.has("typeFilter") || e.has("_pick")) && this._loadThumbs();
	}
	async _load(e) {
		let t = this.hass;
		if (!t) return;
		let n = ++this._seq, r = this.date;
		try {
			let i = await ee(t, {
				...r === void 0 ? {} : { date: r },
				...e ? { background: e } : { maxAge: ut }
			});
			if (n !== this._seq || r !== this.date) return;
			this._newestBefore = e ? this._feed?.events[0]?.start : void 0, this._feed = i, this._error = void 0, this.dispatchEvent(new CustomEvent(ft, { detail: { feed: i } })), this._loadMarks(t, i, n), this._loadThumbs();
		} catch (e) {
			n === this._seq && (this._error = d(e).message);
		}
	}
	async _loadMarks(e, t, n) {
		try {
			let r = e.config?.time_zone, [i, a] = ie(this.date ?? f(t.now, r), r), o = await c(e, i, a);
			if (n !== this._seq) return;
			this._marks = Y(t.events, o.marks, i, a), this.dispatchEvent(new CustomEvent(pt, { detail: { marks: o } }));
		} catch {}
	}
	get _rows() {
		let e = this._feed?.events ?? [], t = this._marks?.journal ?? [];
		return t.length ? [...e, ...t].sort((e, t) => t.start - e.start) : e;
	}
	_markOf(e) {
		return this._marks?.marks.get(J(e));
	}
	get _matching() {
		let e = this.cameraFilter.size ? this.cameraFilter : this._pick, t = this.typeFilter;
		return this._rows.filter((n) => (!e.size || e.has(n.camera_id)) && (!t.size || K(n.types).some((e) => t.has(e))) && (!this.unusualOnly || this._markOf(n) !== void 0));
	}
	get _shown() {
		let e = this._matching;
		return this._all ? e : e.slice(0, this.limit);
	}
	async _loadThumbs() {
		let e = this.hass;
		if (!e) return;
		let t = /* @__PURE__ */ new Map();
		for (let e of this._shown) {
			let n = _t(e);
			this._thumbsAsked.has(n) || (this._thumbsAsked.add(n), t.set(e.camera_id, [...t.get(e.camera_id) ?? [], e.start]));
		}
		await Promise.all([...t].map(async ([t, n]) => {
			try {
				let { urls: r } = await s(e, t, n, dt), i = new Map(this._thumbs);
				r.forEach((e, r) => i.set(`${t}:${String(n[r] ?? e.time)}`, e.url)), this._thumbs = i;
			} catch {}
		}));
	}
	_open(e) {
		let t = this.hass;
		t && e.new && (this._markOpened(e), a(t, e.camera_id, e.start).catch(() => void 0)), T(this, {
			view: "playback",
			id: e.camera_id,
			at: e.start
		});
	}
	_markOpened(e) {
		let t = this._feed;
		t && (this._feed = {
			...t,
			events: t.events.map((t) => t === e ? {
				...t,
				new: !1
			} : t)
		});
	}
	async _allSeen() {
		let e = this.hass, t = this._feed;
		if (e && t) {
			this._feed = {
				...t,
				events: t.events.map((e) => ({
					...e,
					new: !1
				}))
			};
			try {
				await ae(e);
			} catch (e) {
				this._error = d(e).message;
			}
		}
	}
	render() {
		let t = this._feed, n = this._matching, i = this.hass?.config?.time_zone, a = new Set(n.map((e) => e.camera_id)).size, o = this.cameraFilter.size > 0 || this.typeFilter.size > 0 || this._pick.size > 0 || this.unusualOnly, s = this._isToday ? "today's" : "this day's";
		return e`<div class="head">
        ${this.heading ? e`<h2>${this.heading}</h2>` : r}
        ${t ? e`<p class="count">
              ${n.length ? `${String(n.length)} ${n.length === 1 ? "event" : "events"} on ${String(a)} ${a === 1 ? "camera" : "cameras"}` : o ? "None match" : this._isToday ? "No events yet" : "No events"}
            </p>` : r}
        ${(t?.events ?? []).some((e) => e.new) ? e`<button
              class="text all-seen"
              @click=${() => void this._allSeen()}
            >
              Mark all seen
            </button>` : r}
        ${this.filters ? e`<button
              class="text with-icon all-events"
              @click=${() => {
			T(this, { view: "events" });
		}}
            >
              All events${p("chevron")}
            </button>` : r}
      </div>
      ${this.filters && t ? this._renderPick(t) : r}
      ${this._error ? v(h(this._error, this._isToday ? "Today's events" : "This day's events"), this._error, {
			action: e`<button @click=${() => void this._load(!1)}>
                Try again
              </button>`,
			help: "loading"
		}) : r}
      ${t ? this._renderTable(t, i) : this._error ? r : e`<p class="muted">Reading ${s} events…</p>`}`;
	}
	_renderPick(t) {
		let n = new Set(t.events.map((e) => e.camera_id)), i = this.cameras.filter((e) => n.has(e.id) || this._pick.has(e.id));
		return i.length < 2 ? r : e`<div class="pick" role="group" aria-label="Cameras">
      ${i.map((t) => e`<button
            class="chip"
            aria-pressed=${this._pick.has(t.id) ? "true" : "false"}
            @click=${() => {
			let e = new Set(this._pick);
			e.delete(t.id) || e.add(t.id), this._pick = e;
		}}
          >
            <span class="plat" aria-hidden="true">${t.number}</span>${t.name}
          </button>`)}
    </div>`;
	}
	_renderTable(t, n) {
		let i = this._matching, a = new Map(this.cameras.map((e) => [e.id, e])), o = i.length - this._shown.length, s = this._isToday, c = this.unusualOnly && !this._rows.some((e) => this._markOf(e)) ? s ? "Nothing unusual today." : "Nothing unusual on this day." : t.events.length ? "No events match these filters." : s ? "Nothing recorded an event since midnight." : "Nothing recorded an event on this day.";
		return e`<div class="cols" aria-hidden="true">
        <span>Time</span><span>Event</span><span>Camera</span
        ><span class="right">Length</span><span></span>
      </div>
      ${s ? mt(this._now, n) : r}
      ${i.length ? e`<ol class="rows">
            ${this._shown.map((e) => this._renderRow(e, a.get(e.camera_id), n))}
          </ol>` : e`<p class="muted empty">${c}</p>`}
      ${o > 0 ? e`<button
            class="text more"
            @click=${() => {
			this._all = !0, this.updateComplete.then(() => this._loadThumbs());
		}}
          >
            Show all ${i.length} events
          </button>` : r}
      ${t.failed.length ? e`<p class="failed">
            ${gt(t.failed.map((e) => a.get(e.camera_id)?.name ?? "A camera"), s)}
          </p>` : r}`;
	}
	_renderRow(t, n, i) {
		let a = yt(t.types), o = re(t.start, i), s = n?.name ?? "Camera", c = this._thumbs.get(_t(t)), l = this._newestBefore !== void 0 && t.start > this._newestBefore, u = this._markOf(t);
		return e`<li class=${l ? "arrived" : ""}>
      <button
        class="row ${t.new ? "new" : ""}"
        @click=${() => {
			this._open(t);
		}}
      >
        <span class="t">${o}</span>
        <span class="ev">
          ${p(bt(t.types))}<span>${a}</span>${t.new ? e`<span class="tag">New</span>` : r}${u ? e`<span class="badge unusual">Unusual</span>` : r}
        </span>
        <span class="cam"
          >${vt(n)}<span class="name">${s}</span></span
        >
        <span class="len">${Z(t.end - t.start)}</span>
        <span class="thumb"
          >${c ? e`<img src=${c} alt="" loading="lazy" />` : r}</span
        >
        <span class="meta"
          >${vt(n)}${s} ·
          ${Z(t.end - t.start)}</span
        >
      </button>
      ${u ? e`<details class="why">
            <summary>Why it is unusual${p("chevronDown")}</summary>
            <rv-unusual-reason .mark=${u}></rv-unusual-reason>
            ${t.journal ? e`<p class="muted small">
                  Seen by Home Assistant's sensors; the camera's own events do
                  not list it.
                </p>` : r}
          </details>` : r}
    </li>`;
	}
	static styles = [
		u,
		X,
		n`
      :host {
        display: block;
        padding: 18px 24px 40px;
        container-type: inline-size;
      }
      .head {
        display: flex;
        align-items: baseline;
        gap: 14px;
        margin-bottom: 12px;
      }
      h2 {
        margin: 0;
        font-size: 26px;
      }
      .count {
        margin: 0;
        color: var(--rv-muted);
        font-size: 15px;
      }
      .all-seen {
        margin-left: auto;
      }
      .all-events {
        gap: 2px;
      }
      /* The arrow's point, and the last button's words, at the page's edge. */
      button.all-events {
        margin-right: -5px;
        padding-right: 0;
      }
      .head .all-seen:last-child {
        padding-right: 0;
      }
      .all-seen + .all-events {
        margin-left: 8px;
      }
      .count + .all-events {
        margin-left: auto;
      }
      .all-events svg {
        width: 18px;
        height: 18px;
      }
      .pick {
        display: flex;
        gap: 6px;
        margin: -2px 0 14px;
        overflow-x: auto;
        scrollbar-width: none;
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
      .chip .plat {
        min-width: 22px;
        height: 22px;
        font-size: 14px;
      }
      .chip[aria-pressed="true"] {
        background: var(--rv-text);
        border-color: var(--rv-text);
        color: var(--rv-ground);
      }
      .chip[aria-pressed="true"]:hover {
        background: var(--rv-text);
      }
      .cols,
      .row {
        display: grid;
        grid-template-columns: 96px minmax(0, 1.3fr) minmax(0, 1fr) 80px 96px;
        column-gap: 20px;
        align-items: center;
      }
      .cols {
        padding: 0 0 6px;
        border-bottom: 1px solid var(--rv-rule-strong);
        color: var(--rv-muted);
        font-size: 13px;
        font-weight: 500;
      }
      .right {
        text-align: right;
      }
      ol {
        list-style: none;
        margin: 0;
        padding: 0;
      }
      li {
        border-bottom: 1px solid var(--rv-rule);
      }
      .row {
        /* Its words line up with the page; its hover fill stands 8 px out. */
        width: calc(100% + 16px);
        margin: 0 -8px;
        min-height: 68px;
        padding: 0 8px;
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
      .t {
        font-family: var(--rv-font-cond);
        font-size: 32px;
        font-weight: 600;
        line-height: 1;
      }
      .new .t {
        color: var(--rv-red);
      }
      .ev {
        display: flex;
        align-items: center;
        gap: 10px;
        min-width: 0;
        font-size: 17px;
        font-weight: 500;
      }
      .ev svg {
        width: 22px;
        height: 22px;
        flex: none;
      }
      .tag {
        color: var(--rv-red);
        font-size: 13px;
        font-weight: 600;
      }
      .ev .badge {
        flex: none;
      }
      /* Why a row is unusual: a disclosure under it, in line with its event. */
      .why {
        padding: 0 0 10px 116px;
      }
      .why > summary {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        min-height: 32px;
        color: var(--rv-action);
        font-size: 14px;
        font-weight: 500;
      }
      .why rv-unusual-reason {
        margin-top: 6px;
        max-width: 720px;
      }
      .why p {
        margin: 8px 0 0;
      }
      .cam {
        display: flex;
        align-items: center;
        gap: 10px;
        min-width: 0;
        font-size: 16px;
      }
      .name {
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .plat {
        flex: none;
        min-width: 26px;
        height: 26px;
        padding: 0 4px;
        box-sizing: border-box;
        display: grid;
        place-items: center;
        background: var(--rv-platform);
        color: var(--rv-on-rail);
        font-family: var(--rv-font-cond);
        font-size: 16px;
        font-weight: 600;
        line-height: 1;
      }
      .len {
        text-align: right;
        color: var(--rv-muted);
        font-size: 16px;
      }
      .thumb {
        width: 96px;
        height: 54px;
        background: var(--rv-ground-2);
        overflow: hidden;
      }
      .thumb img {
        display: block;
        width: 100%;
        height: 100%;
        object-fit: cover;
      }
      .meta {
        display: none;
      }
      .arrived {
        animation: arrive 0.5s cubic-bezier(0.16, 1, 0.3, 1);
      }
      @keyframes arrive {
        from {
          opacity: 0;
          transform: translateY(-8px);
        }
      }
      .more {
        margin: 10px 0 0 -4px;
      }
      .empty {
        padding: 14px 0;
      }
      .failed {
        margin: 12px 0 0;
        padding: 8px 12px;
        background: var(--rv-fault);
        color: var(--rv-on-fault);
        font-size: 14px;
      }
      @container (max-width: 640px) {
        h2 {
          font-size: 22px;
        }
        /* The count under the title, so the buttons keep to one line. */
        .head {
          flex-wrap: wrap;
          row-gap: 0;
        }
        .head button {
          white-space: nowrap;
        }
        .count {
          order: 1;
          flex-basis: 100%;
        }
        .cols {
          display: none;
        }
        .row {
          grid-template-columns: 58px minmax(0, 1fr) 84px;
          column-gap: 12px;
          width: calc(100% + 8px);
          margin: 0 -4px;
          padding: 8px 4px;
          grid-template-areas: "t ev thumb" "t meta thumb";
        }
        .t {
          grid-area: t;
          font-size: 24px;
        }
        .ev {
          grid-area: ev;
          font-size: 15px;
        }
        .ev svg {
          width: 18px;
          height: 18px;
        }
        .cam,
        .len {
          display: none;
        }
        .why {
          padding: 0 0 10px 70px;
        }
        .thumb {
          grid-area: thumb;
          width: 84px;
          height: 47px;
        }
        .meta {
          grid-area: meta;
          display: flex;
          align-items: center;
          gap: 8px;
          min-width: 0;
          color: var(--rv-muted);
          font-size: 14px;
        }
        .meta .plat {
          min-width: 20px;
          height: 20px;
          font-size: 13px;
        }
      }
      @media (max-width: 600px) {
        :host {
          padding: 14px 12px 32px;
        }
      }
      @media (prefers-reduced-motion: reduce) {
        .arrived {
          animation: none;
        }
      }
    `
	];
};
function gt(e, t) {
	return `${e.join(", ")}: ${t ? "today's" : "this day's"} recordings could not be searched, so some events may be missing.`;
}
function _t(e) {
	return `${e.camera_id}:${String(e.start)}`;
}
function vt(t) {
	return t ? e`<span class="plat" aria-hidden="true">${t.number}</span>` : r;
}
function yt(e) {
	return K(e).map(W).join(" · ");
}
function bt(e) {
	if (e.includes("DOORBELL")) return "visitor";
	switch (qe(e)) {
		case "PERSON":
		case "FACE": return "person";
		case "VEHICLE": return "vehicle";
		case "ANIMAL": return "animal";
		case "PACKAGE":
		case "FORGOTTEN_ITEM":
		case "TAKEN_ITEM": return "package";
		default: return "motion";
	}
}
function Z(e) {
	let t = Math.max(0, Math.round(e / 1e3)), n = Math.floor(t / 3600), r = Math.floor(t % 3600 / 60), i = String(t % 60).padStart(2, "0");
	return n ? `${String(n)}:${String(r).padStart(2, "0")}:${i}` : `${String(r)}:${i}`;
}
customElements.get("rv-timetable") || customElements.define("rv-timetable", ht);
var Q = (e) => i(`${String(e)}px`), xt = i("(min-width: 900px)"), St = i("(max-width: 899px)");
function Ct(e, t = 226, r = 158) {
	let a = i(e), o = Q(78);
	return n`
    ${a} {
      --head: ${Q(56)};
      --deck: ${Q(t)};
      --cap: max(200px, calc(100vh - ${o} - var(--head) - var(--deck)));
      --col: clamp(${Q(380)}, calc(100cqw - var(--cap) * 16 / 9 - 48px), ${Q(640)});
    }
    /* Two columns, not yet wide (900 to 1039): a narrower events column, so the picture leads. */
    @container (max-width: ${Q(1039)}) {
      ${a} {
        --col: clamp(${Q(320)}, calc(100cqw - var(--cap) * 16 / 9 - 48px), ${Q(380)});
      }
    }
    @supports (height: 100dvh) {
      ${a} {
        --cap: max(200px, calc(100dvh - ${o} - var(--head) - var(--deck)));
      }
    }
    @media (max-height: ${Q(760)}) {
      ${a} {
        --head: ${Q(50)};
        --deck: ${Q(r)};
        --cap: max(240px, 42vh, calc(100vh - ${o} - var(--head) - var(--deck)));
      }
      @supports (height: 100dvh) {
        ${a} {
          --cap: max(240px, 42dvh, calc(100dvh - ${o} - var(--head) - var(--deck)));
        }
      }
    }
    /* The phone: the picker's chips a finger's size. */
    @container (max-width: 600px) {
      ${a} {
        --head: ${Q(60)};
      }
    }
  `;
}
//#endregion
//#region src/playback/timeline-style.ts
var wt = "reolink-viewer-timeline";
function Tt() {
	try {
		return localStorage.getItem(wt) === "moving" ? "moving" : "centred";
	} catch {
		return "centred";
	}
}
function Et(e) {
	try {
		localStorage.setItem(wt, e);
	} catch {}
}
//#endregion
//#region src/views.ts
var Dt = {
	events: () => import("./events-view-owohxQFf.js"),
	playback: () => import("./playback-view-D_f1maQf.js").then((e) => e.t),
	list: () => import("./device-list-D5nSTd-m.js"),
	device: () => import("./device-page-D-nR-YWH.js"),
	"live-check": () => import("./live-check-CUpE7LUI.js"),
	wall: () => import("./wall-D0tLL-BY.js")
}, $ = /* @__PURE__ */ new Map();
function Ot(e) {
	let t = Dt[e];
	if (!t) return Promise.resolve();
	let n = $.get(e);
	return n || (n = t().catch((t) => {
		throw $.delete(e), t;
	}), $.set(e, n)), n;
}
//#endregion
export { Se as $, Je as A, Ie as B, Ge as C, B as D, Qe as E, G as F, Me as G, W as H, Xe as I, A as J, O as K, Ye as L, He as M, z as N, Ue as O, K as P, w as Q, Ne as R, I as S, et as T, Ve as U, Ae as V, je as W, S as X, ve as Y, C as Z, M as _, xt as a, _e as at, Le as b, Z as c, he as ct, bt as d, _ as dt, T as et, q as f, g as ft, P as g, V as h, ce as ht, St as i, be as it, We as j, ze as k, mt as l, y as lt, J as m, oe as mt, Et as n, Ce as nt, Ct as o, x as ot, Y as p, h as pt, k as q, Tt as r, xe as rt, yt as s, ge as st, Ot as t, ye as tt, X as u, v as ut, F as v, Pe as w, L as x, $e as y, Ze as z };
