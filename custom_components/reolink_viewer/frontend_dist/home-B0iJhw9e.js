import { i as e, n as t, o as n, r, s as i } from "./lit-xoJTt6H1.js";
import { $ as a, A as o, At as s, B as c, F as l, Gt as u, H as d, It as f, Lt as p, M as m, N as ee, Pt as te, R as h, V as g, at as _, et as ne, kt as re, lt as ie, z as ae } from "./live-DI8AnHgN.js";
//#region src/integration.ts
function oe(e) {
	if (e?.degraded) return e.compat.ok ? !e.hosts.length && !e.cameras.length ? {
		kind: "none",
		title: "No Reolink devices yet",
		text: "Set up your cameras or NVR in Home Assistant's Reolink integration first.",
		advice: "Settings > Devices & services > Add integration > Reolink. They appear here once it has loaded them.",
		page: {
			label: "Add Reolink devices",
			path: a
		}
	} : {
		kind: "stopped",
		title: "The Reolink integration is not running",
		text: "Home Assistant's Reolink integration has not loaded your cameras or NVR, so Reolink Viewer cannot reach them.",
		advice: "Check it under Settings > Devices & services > Reolink: it may be waiting for a camera or NVR to come back online. Live view, recordings and events come back once it runs.",
		page: {
			label: "Open the Reolink integration",
			path: ne
		}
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
function v(e, t) {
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
//#region src/keys.ts
var ue = /* @__PURE__ */ new Set([
	"ArrowLeft",
	"ArrowRight",
	"ArrowUp",
	"ArrowDown",
	"Home",
	"End",
	"PageUp",
	"PageDown",
	"+",
	"=",
	"-",
	"Enter",
	" "
]);
function de(e) {
	let t = e.composedPath();
	return t.some((e) => e instanceof HTMLElement && (/^(INPUT|TEXTAREA|SELECT)$/.test(e.tagName) || e.isContentEditable)) ? !0 : t.some((e) => e instanceof HTMLElement && /^(RV-TIMELINE|RV-CALENDAR)$/.test(e.tagName)) && ue.has(e.key);
}
//#endregion
//#region src/live/board-layout.ts
var y = 9 / 16, fe = {
	tall: [1, 2],
	wide: [2, 1],
	big: [2, 2],
	huge: [3, 3],
	full: [2, 4]
}, b = (e) => e ? fe[e] : [1, 1], pe = 800, me = 2, he = .7, ge = 12;
function _e(e) {
	return e >= 1100 ? 5 : e >= 800 ? 4 : e >= 540 ? 3 : 2;
}
function ve(e, t) {
	let n = [], r = (e, t, r, i) => {
		for (let a = e; a < e + i; a += 1) for (let e = t; e < t + r; e += 1) if (n[a]?.[e]) return !1;
		return !0;
	}, i = 0, a = 0, o = -1;
	for (let s of e) {
		let [e, c] = b(s);
		i += e * c;
		for (let i = 0;; i += 1) {
			let s = Math.floor(i / t), l = i % t;
			if (!(l + e > t || !r(s, l, e, c))) {
				for (let t = s; t < s + c; t += 1) {
					let r = n[t] ??= [];
					for (let t = l; t < l + e; t += 1) r[t] = !0;
				}
				i < o && (a += 1), o = Math.max(o, i);
				break;
			}
		}
	}
	return {
		rows: n.length,
		holes: n.length * t - i,
		jumps: a
	};
}
function ye(e, t, n = [], r = 1 / y) {
	let { width: i, height: a, gap: o } = t;
	if (e.length === 1) {
		let e = i >= pe ? Math.min(i, a * r) : i;
		return {
			cols: 1,
			rows: 1,
			sizes: [void 0],
			holes: 0,
			width: e,
			row: e / r
		};
	}
	let s = (e, t, n) => {
		let r = (n - (e - 1) * o) / e * y;
		return {
			row: r,
			tall: t * r + (t - 1) * o
		};
	}, c = e.flatMap((e, t) => e ? [] : [t]), l = c.filter((e) => n.at(e) !== !1), u = [...l, ...c.filter((e) => n.at(e) === !1)], d, f = be(2, _e(i)).map((t) => ({
		cols: t,
		base: e
	}));
	_e(i) === 2 && e.includes("tall") && f.push({
		cols: 2,
		base: e.map((e) => e === "tall" ? "full" : e)
	});
	for (let { cols: e, base: t } of f) {
		let n = t.reduce((e, t) => e + b(t)[0] * b(t)[1], 0);
		for (let r of e > 3 && u.length > 1 ? [0, 1] : [0]) for (let o = 0; o + r <= Math.min(u.length, ge); o += 1) {
			let c = r + o;
			for (let f = 0; f <= (c ? Math.max(0, l.length - c) : 0); f += 1) {
				let l = [...t];
				u.slice(f, f + c).forEach((e, t) => {
					l[e] = t < r ? "huge" : "big";
				});
				let { rows: p, holes: m, jumps: ee } = ve(l, e), { row: te, tall: h } = s(e, p, i), g = {
					cols: e,
					rows: p,
					sizes: l,
					holes: m,
					jumps: ee,
					width: i,
					row: te,
					tall: h,
					fits: h <= a
				};
				if ((!d || xe(g, d)) && (d = g), (n + 8 * r + 3 * o) % e) break;
			}
		}
	}
	if (!d) return {
		cols: 2,
		rows: 0,
		sizes: [],
		holes: 0,
		width: i,
		row: 0
	};
	let p = {
		cols: d.cols,
		rows: d.rows,
		sizes: d.sizes,
		holes: d.holes,
		width: i,
		row: d.row
	}, m = a / d.tall;
	return !d.fits && e.length <= me && i >= pe && m >= he && (p.width = Math.round(i * m), p.row = s(p.cols, p.rows, p.width).row), p;
}
var be = (e, t) => Array.from({ length: t - e + 1 }, (t, n) => e + n);
function xe(e, t) {
	return e.holes === t.holes ? e.fits === t.fits ? Math.abs(e.tall - t.tall) > 1 ? e.fits ? e.tall > t.tall : e.tall < t.tall : e.jumps < t.jumps : e.fits : e.holes < t.holes;
}
//#endregion
//#region src/playback/timeline-math.ts
var x = 6e4, S = 60 * x, Se = 24 * S, C = [
	Se,
	6 * S,
	S,
	15 * x,
	5 * x
], Ce = .05;
function we(e, t, n) {
	return (e - t.start) / t.span * n;
}
function Te(e, t, n) {
	return t.start + e / n * t.span;
}
function w(e, t) {
	let n = t.end - t.start, r = C[C.length - 1] ?? 6e4, i = Math.min(Math.max(e.span, r), Math.max(n, r));
	if (i >= n) return {
		start: t.start,
		span: n
	};
	let a = t.now, o = a !== void 0 && a >= t.start && a < t.end ? Math.min(t.end, a + Ce * i) : t.end;
	return {
		start: Math.max(t.start, Math.min(e.start, o - i)),
		span: i
	};
}
function Ee(e, t, n, r) {
	return w({
		start: n - (n - e.start) / e.span * t,
		span: t
	}, r);
}
function De(e, t) {
	let n = e * .01;
	return t > 0 ? C.find((t) => t < e - n) : [...C].reverse().find((t) => t > e + n);
}
function Oe(e, t, n) {
	return w({
		start: t - e.span / 2,
		span: e.span
	}, n);
}
function ke(e, t, n) {
	if (e.span >= n.end - n.start) return e;
	let r = (t - e.start) / e.span;
	return r < 0 || r > 1.2 ? Oe(e, t, n) : r > .8 || r < .2 ? w({
		start: t - .2 * e.span,
		span: e.span
	}, n) : e;
}
var T = [
	x,
	2 * x,
	5 * x,
	10 * x,
	15 * x,
	30 * x,
	S,
	2 * S,
	3 * S,
	6 * S
];
function Ae(e, t, n = 72) {
	for (let r of T) if (r / e.span * t >= n) return r;
	return T[T.length - 1] ?? 36e5;
}
function je(e, t, n, r = 72) {
	let i = Ae(e, t, r), a = [], o = e.start + e.span, s = n(e.start), c = Math.ceil((e.start + s) / i) * i - s;
	for (let e = 0; c <= o && e < 500; e += 1) a.push(c), c += i;
	return a;
}
function Me(e, t, n, r = 1) {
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
function Ne(e, t) {
	let n = 0, r = e.length - 1, i;
	for (; n <= r;) {
		let a = n + r >> 1, o = e.at(a);
		if (!o) break;
		o.start <= t ? (t < o.end && (i = o), n = a + 1) : r = a - 1;
	}
	return i;
}
function Pe(e, t) {
	return e.find((e) => e.start > t);
}
function Fe(e, t) {
	let n = Ne(e, t);
	if (n) return {
		segment: n,
		offset: t - n.start
	};
	let r = Pe(e, t);
	return r ? {
		segment: r,
		offset: 0
	} : void 0;
}
function Ie(e, t) {
	return t.size === 0 ? e : e.filter((e) => O(e.types).some((e) => t.has(e)));
}
function Le(e) {
	let t = O(e.types);
	return t.length === 1 && t[0] === "MOTION";
}
function Re(e, t, n) {
	let r = Ie(e, t);
	return n && !t.has("MOTION") ? r.filter((e) => !Le(e)) : r;
}
var ze = 10 * x;
function Be(e) {
	return e.some((e) => e.end - e.start >= ze);
}
function Ve(e, t) {
	return e.find((e) => e.start > t + 500);
}
function He(e, t) {
	let n;
	for (let r of e) if (r.start < t - 1500) n = r;
	else break;
	return n;
}
function Ue(e, t, n = We) {
	let r;
	for (let i of e) {
		if (i.start > t) break;
		t < i.end + n && (r = i);
	}
	return r;
}
var We = 15e3, Ge = [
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
], E = new Map(Ge.map((e, t) => [e.type, t]));
function Ke(e) {
	let t;
	for (let n of e) (t === void 0 || (E.get(n) ?? 99) < (E.get(t) ?? 99)) && (t = n);
	return t ?? "MOTION";
}
function qe(e) {
	return Ge[E.get(e) ?? -1]?.label ?? e.toLowerCase();
}
function D(e) {
	return [...e].sort((e, t) => (E.get(e) ?? 99) - (E.get(t) ?? 99));
}
function O(e) {
	let t = e.filter((e) => e !== "MOTION");
	return D(t.length ? t : e.length ? e : ["MOTION"]);
}
function Je(e) {
	return D(new Set(e.flatMap((e) => O(e.types))));
}
function Ye(e) {
	if (e >= 36e5) {
		let t = Math.round(e / S);
		return `${String(t)} ${t === 1 ? "hour" : "hours"}`;
	}
	let t = Math.round(e / x);
	return `${String(t)} ${t === 1 ? "minute" : "minutes"}`;
}
function Xe(e) {
	return e >= 36e5 ? `${String(Math.round(e / S))} h` : `${String(Math.round(e / x))} min`;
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
//#endregion
//#region src/version.ts
var tt = "0.85.0", nt = "https://github.com/ambient-home-systems/Maverick-Reolink-Viewer", rt = {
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
function it(e) {
	let [t, n] = rt[e];
	return `${nt}/blob/v${tt}/docs/${t}.md${n ? `#${n}` : ""}`;
}
//#endregion
//#region src/problem.ts
function k(t, n, i = {}) {
	return e`<div class="banner ${i.kind ?? "error"} problem" role="alert">
    <strong>${t.text}</strong>${t.advice ? e` ${t.advice}` : r}
    ${i.action ? e`<span class="acts">${i.action}${i.help ? A(i.help) : r}</span>` : i.help ? e` ${A(i.help)}` : r}
    ${n ? e`<details>
          <summary>Details</summary>
          <span class="technical">${n}</span>
        </details>` : r}
  </div>`;
}
function A(t, n = "More help") {
	return e`<a class="help-link" href=${it(t)} target="_blank" rel="noopener noreferrer"
    >${n}${_("external")}</a
  >`;
}
//#endregion
//#region src/wall/remember.ts
var j = "rv-live-mode", M = "rv-wall-layout";
function N(e) {
	try {
		return window.localStorage.getItem(e);
	} catch {
		return null;
	}
}
function P(e, t) {
	try {
		t === void 0 ? window.localStorage.removeItem(e) : window.localStorage.setItem(e, t);
	} catch {}
}
function at() {
	return N(j) === "wall" ? "wall" : "board";
}
function F(e) {
	P(j, e);
}
function ot() {
	return N(M) ?? void 0;
}
function st(e) {
	P(M, e);
}
//#endregion
//#region src/components/navigation.ts
var I = "rv-navigate", L = "rv-replace-route", R = "rv-toast", ct = "rv-day";
function z(e, t) {
	e.dispatchEvent(new CustomEvent(I, {
		detail: t,
		bubbles: !0,
		composed: !0
	}));
}
function lt(e, t) {
	e.dispatchEvent(new CustomEvent(L, {
		detail: t,
		bubbles: !0,
		composed: !0
	}));
}
function ut(e, t, n = "info") {
	e.dispatchEvent(new CustomEvent(R, {
		detail: {
			message: t,
			kind: n
		},
		bubbles: !0,
		composed: !0
	}));
}
function dt(e) {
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
var ft = /^#device\/([^/]+)\/playback(?:\/(\d+))?$/;
function pt(e) {
	return ft.test(e);
}
function mt(e) {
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
	let r = /^#playback\/([^/]+)(?:\/(\d+))?$/.exec(e) ?? ft.exec(e);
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
var ht = {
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
function gt(e) {
	return ht[e] ?? e.toUpperCase();
}
function B(e) {
	return `${e.camera_id}:${String(e.start)}`;
}
function _t(e, t, n, r) {
	let i = /* @__PURE__ */ new Map();
	for (let t of e) i.set(t.camera_id, [...i.get(t.camera_id) ?? [], t]);
	let a = /* @__PURE__ */ new Map(), o = [];
	for (let e of t) {
		let t = gt(e.kind);
		for (let s of e.members ?? [{
			camera: e.camera,
			start: e.start,
			end: e.end
		}]) {
			let c = s.end ?? s.start, l = (i.get(s.camera) ?? []).filter((e) => e.start <= c + 3e4 && e.end >= s.start - 3e4), u = l.filter((e) => e.types.includes(t)), d = u.length ? u : l;
			if (d.length) for (let t of d) a.set(B(t), e);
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
				o.push(n), a.set(B(n), e);
			}
		}
	}
	return {
		marks: a,
		journal: o
	};
}
var vt = {
	kind: "What it was",
	clock: "Time of day",
	solar: "Light",
	duration: "How long",
	predecessor: "What came before",
	weekend: "Day"
};
function yt(e) {
	return e.name === "signal" ? e.subject || "Signal" : vt[e.name] ?? e.name;
}
function bt(e) {
	let t = e.replace(/_/g, " ").trim();
	return t.charAt(0).toUpperCase() + t.slice(1);
}
function xt(e) {
	if (e.name === "signal") return bt(e.label);
	if (e.name !== "duration") return e.label;
	if (e.label === "open") return "Still going";
	if (e.label === "instant") return "An instant";
	let t = Number(e.label.replace(/^~/, "").replace(/s$/, ""));
	if (!Number.isFinite(t)) return e.label;
	if (t < 90) return `About ${String(t)} s`;
	let n = Math.round(t / 60);
	return n >= 2 ? `About ${String(n)} min` : "About a minute";
}
function St(e) {
	return e.contribution > .05 ? "rarer than chance" : e.contribution < -.05 ? "more usual" : "as by chance";
}
//#endregion
//#region src/components/unusual-reason.ts
var Ct = 4, wt = class extends t {
	static properties = { mark: { attribute: !1 } };
	render() {
		let t = this.mark;
		return t ? e`<p class="sentence">${t.reason}</p>
      <ul class="terms" aria-label="Each signal">
        ${t.terms.map((t) => {
			let n = Math.abs(t.contribution), r = n > .05 ? Math.min(1, n / Ct) * 50 : 0, i = t.contribution >= 0 ? "rarer" : "usual";
			return e`<li>
            <span class="name">${yt(t)}</span>
            <span class="value">${xt(t)}</span>
            <span class="way">${St(t)}</span>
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
	static styles = [o, n`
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
        font-size: 13px;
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
customElements.get("rv-unusual-reason") || customElements.define("rv-unusual-reason", wt);
var Tt = 12e4, Et = 3600, Dt = 10, Ot = "rv-timetable-feed", kt = "rv-timetable-marks";
function V(t, n) {
	return e`<div class="now"><b>${l(t, n)} now</b></div>`;
}
var At = n`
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
`, jt = (e) => O(e.types)[0] === "MOTION";
function Mt(e, t) {
	if (e.every(jt)) return e.map((e) => ({ event: e }));
	let n = [], r = [], i = () => {
		if (r.length > 1) n.push({ fold: r });
		else for (let e of r) n.push({
			event: e,
			quiet: !0
		});
		r = [];
	};
	for (let a of e) jt(a) && !t(a) ? r.push(a) : (i(), n.push({ event: a }));
	return i(), n;
}
var H = (e) => {
	let t = e.at(-1);
	return t ? U(t) : "";
}, Nt = class extends t {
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
		single: {
			type: Boolean,
			reflect: !0
		},
		_opened: { state: !0 },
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
		super(), this.cameras = [], this.heading = "Today", this.limit = 8, this.cameraFilter = /* @__PURE__ */ new Set(), this.typeFilter = /* @__PURE__ */ new Set(), this.unusualOnly = !1, this.filters = !1, this.single = !1, this._opened = /* @__PURE__ */ new Set(), this._pick = /* @__PURE__ */ new Set(), this._all = !1, this._thumbs = /* @__PURE__ */ new Map(), this._now = Date.now();
	}
	connectedCallback() {
		super.connectedCallback(), document.addEventListener("visibilitychange", this._onVisibility), this._refresh = setInterval(() => {
			document.visibilityState !== "hidden" && this._isToday && this._load(!0);
		}, Tt), this._tick();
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
		return this.date === void 0 || this.date === m(this._now, this.hass?.config?.time_zone);
	}
	willUpdate(e) {
		e.has("date") && e.get("date") !== void 0 && (this._feed = void 0, this._marks = void 0, this._error = void 0, this._all = !1, this._opened = /* @__PURE__ */ new Set(), this._newestBefore = void 0);
	}
	updated(e) {
		let t = e.has("hass") && this.hass && !this._feed && this._seq === 0, n = e.has("date") && e.get("date") !== void 0;
		(t || n) && this._load(!1).then(() => this._isToday ? this._load(!0) : void 0), (e.has("cameraFilter") || e.has("typeFilter") || e.has("_pick") || e.has("_opened")) && this._loadThumbs();
	}
	async _load(e) {
		let t = this.hass;
		if (!t) return;
		let n = ++this._seq, r = this.date;
		try {
			let i = await re(t, {
				...r === void 0 ? {} : { date: r },
				...e ? { background: e } : { maxAge: Et }
			});
			if (n !== this._seq || r !== this.date) return;
			this._newestBefore = e ? this._feed?.events[0]?.start : void 0, this._feed = i, this._error = void 0, this.dispatchEvent(new CustomEvent(Ot, { detail: { feed: i } })), this._loadMarks(t, i, n), this._loadThumbs();
		} catch (e) {
			n === this._seq && (this._error = u(e).message);
		}
	}
	async _loadMarks(e, t, n) {
		try {
			let r = e.config?.time_zone, [i, a] = ee(this.date ?? m(t.now, r), r), o = await te(e, i, a);
			if (n !== this._seq) return;
			this._marks = _t(t.events, o.marks, i, a), this.dispatchEvent(new CustomEvent(kt, { detail: { marks: o } }));
		} catch {}
	}
	get _rows() {
		let e = this._feed?.events ?? [], t = this._marks?.journal ?? [];
		return t.length ? [...e, ...t].sort((e, t) => t.start - e.start) : e;
	}
	_markOf(e) {
		return this._marks?.marks.get(B(e));
	}
	get _matching() {
		let e = this.cameraFilter.size ? this.cameraFilter : this._pick, t = this.typeFilter;
		return this._rows.filter((n) => (!e.size || e.has(n.camera_id)) && (!t.size || O(n.types).some((e) => t.has(e))) && (!this.unusualOnly || this._markOf(n) !== void 0));
	}
	get _lines() {
		let e = this._matching;
		return this.typeFilter.size || this.unusualOnly ? e.map((e) => ({ event: e })) : Mt(e, (e) => this._markOf(e) !== void 0);
	}
	get _shownLines() {
		let e = this._lines;
		return this._all ? e : e.slice(0, this.limit);
	}
	get _shown() {
		return this._shownLines.flatMap((e) => "event" in e ? e.quiet ? [] : [e.event] : this._opened.has(H(e.fold)) ? e.fold : []);
	}
	_toggleFold(e) {
		let t = new Set(this._opened);
		t.delete(e) || t.add(e), this._opened = t;
	}
	async _loadThumbs() {
		let e = this.hass;
		if (!e) return;
		let t = /* @__PURE__ */ new Map();
		for (let e of this._shown) {
			let n = U(e);
			this._thumbsAsked.has(n) || (this._thumbsAsked.add(n), t.set(e.camera_id, [...t.get(e.camera_id) ?? [], e.start]));
		}
		await Promise.all([...t].map(async ([t, n]) => {
			try {
				let { urls: r } = await s(e, t, n, Dt), i = new Map(this._thumbs);
				r.forEach((e, r) => i.set(`${t}:${String(n[r] ?? e.time)}`, e.url)), this._thumbs = i;
			} catch {}
		}));
	}
	_open(e) {
		let t = this.hass;
		t && e.new && (this._markOpened(e), p(t, e.camera_id, e.start).catch(() => void 0)), z(this, {
			view: "playback",
			id: e.camera_id,
			at: e.start
		});
	}
	async find(e) {
		let t = U(e), n = this._lines.find((t) => "fold" in t && t.fold.includes(e));
		n && "fold" in n && !this._opened.has(H(n.fold)) && (this._toggleFold(H(n.fold)), await this.updateComplete);
		let r = [...this.renderRoot.querySelectorAll("li")].find((e) => e.dataset.key === t);
		if (!r) return;
		let i = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
		r.scrollIntoView({
			block: "center",
			behavior: i ? "auto" : "smooth"
		}), r.classList.remove("found"), r.getBoundingClientRect(), r.classList.add("found");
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
			}, this.dispatchEvent(new CustomEvent(Ot, { detail: { feed: this._feed } }));
			try {
				await f(e);
			} catch (e) {
				this._error = u(e).message;
			}
		}
	}
	render() {
		let t = this._feed, n = this._matching, i = this.hass?.config?.time_zone, a = new Set(n.map((e) => e.camera_id)).size, o = n.filter((e) => e.new).length, s = this.cameraFilter.size > 0 || this.typeFilter.size > 0 || this._pick.size > 0 || this.unusualOnly, c = this._isToday ? "today's" : "this day's";
		return e`<div class="head ${this.heading ? "" : "untitled"}">
        ${this.heading ? e`<h2>${this.heading}</h2>` : r}
        ${t ? e`<p class="count">
              ${o ? e`<b class="fresh">${o} new</b> · ` : r}${n.length ? `${String(n.length)} ${n.length === 1 ? "event" : "events"}${this.single ? "" : ` on ${String(a)} ${a === 1 ? "camera" : "cameras"}`}` : s && !this.single ? "None match" : this._isToday ? "No events yet" : "No events"}
            </p>` : r}
        ${!this.single && (t?.events ?? []).some((e) => e.new) ? e`<button
              class="text all-seen"
              @click=${() => void this._allSeen()}
            >
              Mark all seen
            </button>` : r}
        ${this.filters ? e`<button
              class="text with-icon all-events"
              @click=${() => {
			z(this, { view: "events" });
		}}
            >
              All events${_("chevron")}
            </button>` : r}
      </div>
      ${this.filters && t ? this._renderPick(t) : r}
      ${this._error ? k(v(this._error, this._isToday ? "Today's events" : "This day's events"), this._error, {
			action: e`<button @click=${() => void this._load(!1)}>
                Try again
              </button>`,
			help: "loading"
		}) : r}
      ${t ? this._renderTable(t, i) : this._error ? r : e`<p class="muted">Reading ${c} events…</p>`}`;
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
		let i = this._matching, a = new Map(this.cameras.map((e) => [e.id, e])), o = this._shownLines, s = this._lines.length - o.length, c = this.single ? t.failed.filter((e) => this.cameraFilter.has(e.camera_id)) : t.failed, l = this._isToday, u = this.unusualOnly && !this._rows.some((e) => this._markOf(e)) ? l ? "Nothing unusual today." : "Nothing unusual on this day." : t.events.length && !this.single ? "No events match these filters." : l ? "Nothing recorded an event since midnight." : "Nothing recorded an event on this day.";
		return e`<div class="cols" aria-hidden="true">
        <span>Time</span><span></span><span>Event</span><span>Camera</span
        ><span class="right">Length</span>
      </div>
      ${l ? V(this._now, n) : r}
      ${i.length ? e`<ol class="rows">
            ${o.map((e) => "event" in e ? this._renderRow(e.event, a.get(e.event.camera_id), n, e.quiet) : this._renderFold(e.fold, a, n))}
          </ol>` : e`<p class="muted empty">${u}</p>`}
      ${s > 0 ? e`<button
            class="text more"
            @click=${() => {
			this._all = !0, this.updateComplete.then(() => this._loadThumbs());
		}}
          >
            Show all ${i.length} events
          </button>` : r}
      ${c.length ? e`<p class="failed">
            ${Pt(c.map((e) => a.get(e.camera_id)?.name ?? "A camera"), l)}
          </p>` : r}`;
	}
	_renderFold(t, n, i) {
		let a = H(t), o = this._opened.has(a), s = t.filter((e) => e.new).length, c = l(t.at(-1)?.start ?? 0, i), u = l(t[0]?.start ?? 0, i), d = this.cameras.filter((e) => t.some((t) => t.camera_id === e.id));
		return e`<li class="fold">
      <button
        class="run"
        aria-expanded=${o ? "true" : "false"}
        @click=${() => {
			this._toggleFold(a);
		}}
      >
        <span class="span">${c === u ? c : `${c}–${u}`}</span>
        <span class="what">${_("motion")}<span>Motion only</span><span class="muted">${t.length} events</span>${s ? e`<span class="tag">${s} new</span>` : r}</span>
        ${this.single ? r : e`<span class="where" aria-label=${`On ${d.map((e) => e.name).join(", ")}`} role="img">${d.map((e) => W(e))}</span>`}
        ${_("chevronDown")}
      </button>
      ${o ? e`<ol class="rows">
            ${t.map((e) => this._renderRow(e, n.get(e.camera_id), i))}
          </ol>` : r}
    </li>`;
	}
	_renderRow(t, n, i, a = !1) {
		let o = G(t.types), s = l(t.start, i), c = n?.name ?? "Camera", u = this._thumbs.get(U(t)), d = this._newestBefore !== void 0 && t.start > this._newestBefore, f = this._markOf(t);
		return e`<li class=${d ? "arrived" : ""} data-key=${U(t)}>
      <button
        class="row ${t.new ? "new" : ""} ${a ? "quiet" : ""}"
        @click=${() => {
			this._open(t);
		}}
      >
        <span class="t">${s}</span>
        <span class="thumb"
          >${u && !a ? e`<img src=${u} alt="" loading="lazy" />` : r}</span
        >
        <span class="ev">
          ${_(K(t.types))}<span>${o}</span>${t.new ? e`<span class="tag">New</span>` : r}${f ? e`<span class="badge unusual">Unusual</span>` : r}
        </span>
        <span class="cam"
          >${W(n)}<span class="name">${c}</span></span
        >
        <span class="len">${q(t.end - t.start)}</span>
        <span class="meta"
          >${this.single ? r : e`${W(n)}${c} ·`}
          ${q(t.end - t.start)}</span
        >
      </button>
      ${f ? e`<details class="why">
            <summary>${Ft(f.reason)}${_("chevronDown")}</summary>
            <rv-unusual-reason .mark=${f}></rv-unusual-reason>
            ${t.journal ? e`<p class="muted small">
                  Seen by Home Assistant's sensors; the camera's own events do
                  not list it.
                </p>` : r}
          </details>` : r}
    </li>`;
	}
	static styles = [
		o,
		At,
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
        font-size: 22px;
      }
      .count {
        margin: 0;
        color: var(--rv-muted);
        font-size: 15px;
      }
      .fresh {
        color: var(--rv-red);
        font-weight: 600;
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
        font-size: 13px;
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
        grid-template-columns: 84px 112px minmax(0, 1.3fr) minmax(0, 1fr) 72px;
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
      /* One camera's own list: no column for it. */
      :host([single]) .cols,
      :host([single]) .row {
        grid-template-columns: 84px 112px minmax(0, 1fr) 72px;
      }
      :host([single]) .cam,
      :host([single]) .cols > :nth-child(4) {
        display: none;
      }
      /* A run of motion: one low line between the events that say more. */
      .run {
        display: flex;
        align-items: center;
        gap: 20px;
        width: calc(100% + 16px);
        min-height: 44px;
        margin: 0 -8px;
        padding: 0 8px;
        border: 0;
        border-radius: 0;
        background: transparent;
        color: inherit;
        font-size: 15px;
        font-weight: 400;
        text-align: left;
      }
      .run:hover:not(:disabled) {
        background: var(--rv-ground-2);
      }
      .run:focus-visible {
        outline-offset: -2px;
      }
      .row.quiet {
        min-height: 44px;
      }
      .quiet .t {
        font-size: 17px;
      }
      .quiet:not(.new) .t,
      .quiet .ev svg {
        color: var(--rv-muted);
      }
      .quiet .ev {
        font-size: 15px;
        font-weight: 400;
      }
      .quiet .thumb {
        visibility: hidden;
        height: 0;
      }
      .run .span {
        flex: none;
        width: 216px;
        color: var(--rv-muted);
        font-family: var(--rv-font-cond);
        font-size: 17px;
        font-weight: 600;
      }
      .run .what,
      .run .where {
        display: flex;
        align-items: center;
        gap: 10px;
        min-width: 0;
      }
      .run .where {
        gap: 4px;
        margin-left: auto;
      }
      .run .what svg {
        width: 22px;
        height: 22px;
        flex: none;
        color: var(--rv-muted);
      }
      .run > svg {
        flex: none;
        width: 18px;
        height: 18px;
        color: var(--rv-muted);
      }
      :host([single]) .run > svg {
        margin-left: auto;
      }
      .run[aria-expanded="true"] > svg {
        transform: rotate(180deg);
      }
      .run .plat {
        min-width: 20px;
        height: 20px;
        font-size: 13px;
      }
      .fold > .rows {
        border-top: 1px solid var(--rv-rule);
      }
      .fold > .rows > li:last-child {
        border-bottom: 0;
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
        min-height: 76px;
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
        margin-top: -12px;
        padding: 0 0 8px 236px;
      }
      .why > summary {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        min-height: 32px;
        color: var(--rv-action);
        font-size: 13px;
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
        font-size: 15px;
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
        font-size: 15px;
        font-weight: 600;
        line-height: 1;
      }
      .len {
        text-align: right;
        color: var(--rv-muted);
        font-size: 15px;
      }
      .thumb {
        width: 112px;
        height: 63px;
        background: var(--rv-board);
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
      .found {
        animation: found 1.6s ease-out;
      }
      @keyframes found {
        0%,
        40% {
          background: var(--rv-ground-2);
          box-shadow: inset 3px 0 0 var(--rv-text);
        }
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
        font-size: 15px;
      }
      @container (max-width: 640px) {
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
        .untitled .count {
          order: 0;
          flex: 1;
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
        :host([single]) .row {
          grid-template-columns: 58px minmax(0, 1fr) 84px;
        }
        .run {
          gap: 12px;
          width: calc(100% + 8px);
          margin: 0 -4px;
          padding: 0 4px;
        }
        /* The times over two lines would stand taller than the line is worth: only the last. */
        .run .span {
          width: 58px;
          overflow: hidden;
          font-size: 15px;
        }
        .run .what {
          gap: 8px;
          font-size: 13px;
          white-space: nowrap;
        }
        .run .what svg {
          width: 18px;
          height: 18px;
        }
        .run .where {
          display: none;
        }
        /* One line here too: what, then where. */
        .row.quiet {
          grid-template-areas: "t ev meta";
          grid-template-columns: 58px auto minmax(0, 1fr);
          padding: 0 4px;
        }
        .quiet .thumb {
          display: none;
        }
        .quiet .ev {
          font-size: 13px;
        }
        .row.quiet .t {
          font-size: 15px;
        }
        .run > svg {
          margin-left: auto;
        }
        .t {
          grid-area: t;
          font-size: 22px;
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
          margin-top: -8px;
          padding: 0 0 8px 70px;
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
          font-size: 13px;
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
function Pt(e, t) {
	return `${e.join(", ")}: ${t ? "today's" : "this day's"} recordings could not be searched, so some events may be missing.`;
}
function Ft(e) {
	let t = e.split(" — ")[1]?.replace(/\.$/, "");
	return t ? t.charAt(0).toUpperCase() + t.slice(1) : "Why it is unusual";
}
function U(e) {
	return `${e.camera_id}:${String(e.start)}`;
}
function W(t) {
	return t ? e`<span class="plat" aria-hidden="true">${t.number}</span>` : r;
}
function G(e) {
	return O(e).map(qe).join(" · ");
}
function K(e) {
	if (e.includes("DOORBELL")) return "visitor";
	switch (Ke(e)) {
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
function q(e) {
	let t = Math.max(0, Math.round(e / 1e3)), n = Math.floor(t / 3600), r = Math.floor(t % 3600 / 60), i = String(t % 60).padStart(2, "0");
	return n ? `${String(n)}:${String(r).padStart(2, "0")}:${i}` : `${String(r)}:${i}`;
}
customElements.get("rv-timetable") || customElements.define("rv-timetable", Nt);
//#endregion
//#region src/components/live-grid.ts
var J = 8, It = 236, Lt = 92, Rt = 120, zt = "rv-board", Bt = class extends t {
	static properties = {
		hass: { attribute: !1 },
		events: { attribute: !1 },
		_full: { state: !0 },
		_boardFull: { state: !0 },
		_width: { state: !0 },
		_height: { state: !0 },
		_live: { state: !0 }
	};
	_data = new h(this);
	_resize;
	_announced;
	_layout;
	constructor() {
		super(), this.events = [], this._boardFull = !1, this._width = 0, this._height = window.innerHeight, this._live = /* @__PURE__ */ new Set();
	}
	connectedCallback() {
		super.connectedCallback(), document.addEventListener("fullscreenchange", this._onFullscreen), window.addEventListener("resize", this._onResize), window.addEventListener("keydown", this._onKey), typeof ResizeObserver < "u" && (this._resize = new ResizeObserver((e) => {
			let t = e.at(-1);
			t && Math.abs(t.contentRect.width - this._width) >= 1 && (this._width = t.contentRect.width);
		}), this._resize.observe(this));
	}
	disconnectedCallback() {
		super.disconnectedCallback(), document.removeEventListener("fullscreenchange", this._onFullscreen), window.removeEventListener("resize", this._onResize), window.removeEventListener("keydown", this._onKey), this._resize?.disconnect(), this._resize = void 0;
	}
	_onFullscreen = () => {
		this._boardFull = ie(this);
	};
	_onResize = () => {
		Math.abs(window.innerHeight - this._height) >= Rt && (this._height = window.innerHeight);
	};
	_tiles() {
		return [...this.renderRoot.querySelectorAll("rv-live-tile")];
	}
	_onKey = (e) => {
		if (e.defaultPrevented || e.repeat || e.altKey || e.ctrlKey || e.metaKey || de(e)) return;
		let t = this._tiles(), n = t.findIndex((e) => e.full), r = t.find((e) => e.full);
		if (/^[1-9]$/.test(e.key)) {
			let n = t.at(Number(e.key) - 1);
			if (!n) return;
			n === r ? n.exitFull() : this._fill(n, r);
		} else if (r && !r.zoomed && (e.key === "ArrowLeft" || e.key === "ArrowRight")) {
			let i = e.key === "ArrowLeft" ? t.length - 1 : 1, a = t.at((n + i) % t.length);
			if (!a || a === r) return;
			this._fill(a, r);
		} else if (e.key.toLowerCase() === "f") {
			if (r) r.exitFull();
			else if (document.fullscreenEnabled) this._toggleBoardFull();
			else return;
		} else return;
		e.preventDefault();
	};
	_fill(e, t) {
		t?.passFull(), e.enterFull();
	}
	_toggleBoardFull() {
		ie(this) ? document.exitFullscreen().catch(() => void 0) : this.requestFullscreen().catch(() => void 0);
	}
	willUpdate() {
		this._data.hass = this.hass;
	}
	updated() {
		let e = this._data.cameras;
		if (e && e !== this._announced) {
			this._announced = e;
			let t = Ut(e);
			this.dispatchEvent(new CustomEvent(zt, {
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
              ${Vt(n, this._live, n.filter((e) => d(this.hass, g(e)) !== void 0).length)}
            </p>
            <p class="keys">Press a camera's number to fill the screen</p>` : r}
        ${n?.length ? e`<button
              class="text with-icon wall"
              title="Saved layouts for a screen that is always on"
              @click=${() => {
			F("wall"), z(this, { view: "wall" });
		}}
            >
              ${_("wall")}Wall
            </button>` : r}
        ${i && n?.length ? e`<button class="text with-icon full" title=${this._boardFull ? "Exit full screen (F)" : "Full screen (F)"} aria-keyshortcuts="f" @click=${() => {
			this._toggleBoardFull();
		}}>
              ${_(this._boardFull ? "exitFull" : "enterFull")}${this._boardFull ? "Exit full screen" : "Full screen"}
            </button>` : r}
      </div>
      ${t.error ? k(v(t.error, "Live view"), t.error, {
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
		let n = this._data, r = Y(t), i = r.map((e) => X(g(e))), { cols: a, sizes: o, row: s, width: l } = this._layoutFor(r), u = l ? (l - (a - 1) * J) / a : 0, d = Ht(this.events);
		return e`<div
      class="grid"
      style=${`--cols: ${a}; --row: ${s > 0 ? `${s.toFixed(1)}px` : "auto"}; --board-w: ${l && l < this._width ? `${l.toFixed(0)}px` : "none"}`}
      @rv-live-event=${(e) => {
			let t = d.get(e.detail.cameraId);
			t && this._openEvent(t);
		}}
      @rv-live-open=${(e) => {
			z(this, {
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
            class=${o[r] ?? ""}
            fill
            .fit=${a === 1 ? "contain" : Wt(g(t), i[r], u)}
            .last=${this._tileEvent(d.get(t.id))}
            .number=${r + 1}
            .hass=${this.hass}
            .camera=${t}
            .connection=${g(t)}
            .image=${n.images[t.id]}
            .iceServers=${n.iceServers}
            .warm=${c(this.hass, t)}
            .suspended=${this._full !== void 0 && this._full !== t.id}
            .controls=${t.controls}
            openable
          ></rv-live-tile>`)}
    </div>`;
	}
	_layoutFor(e) {
		let t = e.map((e) => g(e)), n = t.map(X), r = e.map((e, n) => e.records && t[n]?.is_battery !== !0), i = e.length === 1 ? Z(t[0]) : void 0, a = Math.max(240, this._height - (this._boardFull ? Lt : It)), o = JSON.stringify([
			n,
			r,
			i,
			this._width,
			a
		]);
		return this._layout?.key !== o && (this._layout = {
			key: o,
			layout: ye(n, {
				width: this._width,
				height: a,
				gap: J
			}, r, i)
		}), this._layout.layout;
	}
	_tileEvent(e) {
		return e && {
			label: G(e.types),
			icon: K(e.types),
			time: l(e.start, this.hass?.config?.time_zone),
			isNew: e.new
		};
	}
	_openEvent(e) {
		this.hass && e.new && p(this.hass, e.camera_id, e.start).catch(() => void 0), z(this, {
			view: "playback",
			id: e.camera_id,
			at: e.start
		});
	}
	static styles = [o, n`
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
        font-size: 28px;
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
      /* Where there is a keyboard, and room to say so. */
      .keys {
        display: none;
        margin: 0;
        color: var(--rv-on-board-muted);
        font-size: 13px;
      }
      @media (hover: hover) and (pointer: fine) and (min-width: 900px) {
        .keys {
          display: block;
        }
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
        gap: ${J}px;
        max-width: var(--board-w, none);
        margin: 0 auto;
      }
      rv-live-tile.tall {
        grid-row: span 2;
      }
      rv-live-tile.wide {
        grid-column: span 2;
      }
      rv-live-tile.big {
        grid-area: span 2 / span 2;
      }
      rv-live-tile.huge {
        grid-area: span 3 / span 3;
      }
      rv-live-tile.full {
        grid-area: span 4 / span 2;
      }
      @media (max-width: 600px) {
        :host {
          padding: 12px 12px 20px;
        }
      }
    `];
};
function Vt(e, t, n = 0) {
	let r = e.filter((e) => t.has(e.id)).length, i = r ? `${String(r)} of ${String(e.length)} playing` : `${String(e.length)} ${e.length === 1 ? "camera" : "cameras"}`;
	return n ? `${i} · ${String(n)} offline` : i;
}
function Ht(e) {
	let t = /* @__PURE__ */ new Map(), n = (e) => O(e.types)[0] === "MOTION";
	for (let r of e) {
		let e = t.get(r.camera_id);
		(!e || n(e) && !n(r)) && t.set(r.camera_id, r);
	}
	return t;
}
function Ut(e) {
	return Y(e).map((e, t) => {
		let n = Z(g(e));
		return {
			id: e.id,
			name: e.name,
			number: t + 1,
			...n ? { ratio: n } : {}
		};
	});
}
function Y(e) {
	let t = e.filter((e) => X(g(e)) === "tall");
	return [...t, ...e.filter((e) => !t.includes(e))];
}
function Wt(e, t, n) {
	let r = Z(e);
	if (!r) return "cover";
	let i = n ? J / n : 0, a = 9 / 16;
	return r > (t === "tall" ? 1 / (2 * a + i) : t === "wide" ? (2 + i) / a : 1 / a) * 1.02 ? "contain" : "cover";
}
function X(e) {
	let t = Z(e);
	if (t) {
		if (t < 1.2) return "tall";
		if (t > 2.4) return "wide";
	}
}
function Z(e) {
	let t = e?.streams.sub?.encoding, n = t?.width, r = t?.height;
	return n && r ? n / r : void 0;
}
var Gt = class extends t {
	static properties = {
		hass: { attribute: !1 },
		deviceId: { attribute: !1 },
		bare: { attribute: !1 },
		_error: { state: !0 }
	};
	_data = new h(this);
	constructor() {
		super(), this.bare = !1;
	}
	willUpdate() {
		this._data.hass = this.hass;
	}
	render() {
		let t = this._data;
		if (this.bare && (t.error || t.cameras && !ae(t.cameras, this.deviceId))) return r;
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
		let n = ae(t.cameras, this.deviceId);
		return n ? e`<div class="board">
        <rv-live-tile
          .hass=${this.hass}
          .camera=${n}
          .connection=${g(n)}
          .image=${t.images[n.id]}
          .iceServers=${t.iceServers}
          .warm=${c(this.hass, n)}
          ?compact=${this.bare}
          .controls=${this.bare ? void 0 : n.controls}
        ></rv-live-tile>
      </div>
      ${this.bare ? r : this._renderKeepWarm(n)}` : e`<p class="muted">This camera cannot be watched live.</p>`;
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
				this._error = u(e).message;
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
	static styles = [o, n`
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
      /* No taller than leaves "Today", under it, in sight. */
      .board rv-live-tile {
        display: block;
        max-width: max(480px, calc((100svh - 400px) * 16 / 9));
        margin: 0 auto;
      }
      .keep-warm {
        display: flex;
        gap: 8px;
        align-items: flex-start;
      }
      .keep-warm input {
        flex: none;
      }
      .keep-warm > span {
        display: flex;
        flex-direction: column;
      }
    `];
};
customElements.get("rv-live-grid") || customElements.define("rv-live-grid", Bt), customElements.get("rv-live-camera") || customElements.define("rv-live-camera", Gt);
var Q = (e) => i(`${String(e)}px`), Kt = i("(min-width: 900px)"), qt = i("(max-width: 899px)");
function Jt(e, t = 226, r = 158) {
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
var Yt = "reolink-viewer-timeline";
function Xt() {
	try {
		return localStorage.getItem(Yt) === "moving" ? "moving" : "centred";
	} catch {
		return "centred";
	}
}
function Zt(e) {
	try {
		localStorage.setItem(Yt, e);
	} catch {}
}
//#endregion
//#region src/views.ts
var Qt = {
	events: () => import("./events-view-lWypT5cz.js"),
	playback: () => import("./playback-view-R-oAyYMZ.js").then((e) => e.t),
	list: () => import("./device-list-CxTEFSdR.js"),
	device: () => import("./device-page-Do97pDdI.js"),
	"live-check": () => import("./live-check-Da9v2FJK.js"),
	wall: () => import("./wall-BmBhrq-0.js")
}, $ = /* @__PURE__ */ new Map();
function $t(e) {
	let t = Qt[e];
	if (!t) return Promise.resolve();
	let n = $.get(e);
	return n || (n = t().catch((t) => {
		throw $.delete(e), t;
	}), $.set(e, n)), n;
}
//#endregion
export { He as $, ot as A, C as B, z as C, ut as D, dt as E, tt as F, Ue as G, Me as H, ze as I, Qe as J, ke as K, Se as L, A as M, k as N, st as O, it as P, Je as Q, S as R, pt as S, mt as T, Oe as U, $e as V, w as W, Ve as X, Le as Y, Fe as Z, B as _, ce as _t, Kt as a, Ye as at, L as b, Y as c, je as ct, q as d, Re as dt, Be as et, V as f, Te as ft, _t as g, oe as gt, gt as h, v as ht, qt as i, Xe as it, at as j, F as k, X as l, we as lt, K as m, de as mt, Zt as n, O as nt, Jt as o, De as ot, At as p, Ee as pt, et as q, Xt as r, D as rt, Ut as s, Ze as st, $t as t, Ne as tt, G as u, qe as ut, ct as v, lt as w, R as x, I as y, x as z };
