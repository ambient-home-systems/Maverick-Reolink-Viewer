import { i as e, n as t, o as n, r, s as i } from "./lit-xoJTt6H1.js";
import { A as a, B as o, Bt as s, F as c, H as l, M as u, Mt as d, N as f, R as p, Tt as m, V as h, et as g, it as _, jt as v, kt as ee, wt as te, z as ne } from "./live-BL_bHC4M.js";
//#region src/integration.ts
function re(e) {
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
		technical: oe(e.compat)
	};
}
function ie(e, t) {
	let n = (e) => e.split(".").map((e) => Number.parseInt(e, 10) || 0), [r, i] = [n(e), n(t)];
	for (let e = 0; e < Math.max(r.length, i.length); e += 1) {
		let t = (r[e] ?? 0) - (i[e] ?? 0);
		if (t) return t > 0;
	}
	return !1;
}
function ae(e, t) {
	if (!e) return;
	let n = e.version;
	if (n !== t) return n === void 0 || ie(t, n) ? {
		text: `This page is Reolink Viewer ${t}, but Home Assistant is still running ${n ?? "an older version"}: it has not restarted since the update.`,
		advice: "Restart Home Assistant (Settings > System > Restart), then reload this page."
	} : {
		text: `Home Assistant runs Reolink Viewer ${n}, but this page is still ${t}, from the browser's cache.`,
		advice: "Reload this page: Ctrl+F5 on a computer; in the Home Assistant app, pull down on the page."
	};
}
function oe(e) {
	return [...e.errors, ...e.reolink_aio_version ? [`reolink-aio ${e.reolink_aio_version}`] : []].join("\n");
}
function y(e, t) {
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
var se = /* @__PURE__ */ new Set([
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
function b(e) {
	let t = e.composedPath();
	return t.some((e) => e instanceof HTMLElement && (/^(INPUT|TEXTAREA|SELECT)$/.test(e.tagName) || e.isContentEditable)) ? !0 : t.some((e) => e instanceof HTMLElement && /^(RV-TIMELINE|RV-CALENDAR)$/.test(e.tagName)) && se.has(e.key);
}
//#endregion
//#region src/live/board-layout.ts
var x = 9 / 16, ce = {
	tall: [1, 2],
	wide: [2, 1],
	big: [2, 2],
	huge: [3, 3],
	full: [2, 4]
}, S = (e) => e ? ce[e] : [1, 1], le = 800, ue = 2, de = .7, fe = 12;
function pe(e) {
	return e >= 1100 ? 5 : e >= 800 ? 4 : e >= 540 ? 3 : 2;
}
function me(e, t) {
	let n = [], r = (e, t, r, i) => {
		for (let a = e; a < e + i; a += 1) for (let e = t; e < t + r; e += 1) if (n[a]?.[e]) return !1;
		return !0;
	}, i = 0, a = 0, o = -1;
	for (let s of e) {
		let [e, c] = S(s);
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
function he(e, t, n = [], r = 1 / x) {
	let { width: i, height: a, gap: o } = t;
	if (e.length === 1) {
		let e = i >= le ? Math.min(i, a * r) : i;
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
		let r = (n - (e - 1) * o) / e * x;
		return {
			row: r,
			tall: t * r + (t - 1) * o
		};
	}, c = e.flatMap((e, t) => e ? [] : [t]), l = c.filter((e) => n.at(e) !== !1), u = [...l, ...c.filter((e) => n.at(e) === !1)], d, f = ge(2, pe(i)).map((t) => ({
		cols: t,
		base: e
	}));
	pe(i) === 2 && e.includes("tall") && f.push({
		cols: 2,
		base: e.map((e) => e === "tall" ? "full" : e)
	});
	for (let { cols: e, base: t } of f) {
		let n = t.reduce((e, t) => e + S(t)[0] * S(t)[1], 0);
		for (let r of e > 3 && u.length > 1 ? [0, 1] : [0]) for (let o = 0; o + r <= Math.min(u.length, fe); o += 1) {
			let c = r + o;
			for (let f = 0; f <= (c ? Math.max(0, l.length - c) : 0); f += 1) {
				let l = [...t];
				u.slice(f, f + c).forEach((e, t) => {
					l[e] = t < r ? "huge" : "big";
				});
				let { rows: p, holes: m, jumps: h } = me(l, e), { row: g, tall: _ } = s(e, p, i), v = {
					cols: e,
					rows: p,
					sizes: l,
					holes: m,
					jumps: h,
					width: i,
					row: g,
					tall: _,
					fits: _ <= a
				};
				if ((!d || _e(v, d)) && (d = v), (n + 8 * r + 3 * o) % e) break;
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
	return !d.fits && e.length <= ue && i >= le && m >= de && (p.width = Math.round(i * m), p.row = s(p.cols, p.rows, p.width).row), p;
}
var ge = (e, t) => Array.from({ length: t - e + 1 }, (t, n) => e + n);
function _e(e, t) {
	return e.holes === t.holes ? e.fits === t.fits ? Math.abs(e.tall - t.tall) > 1 ? e.fits ? e.tall > t.tall : e.tall < t.tall : e.jumps < t.jumps : e.fits : e.holes < t.holes;
}
//#endregion
//#region src/version.ts
var C = "0.83.0", ve = "https://github.com/ambient-home-systems/Maverick-Reolink-Viewer", ye = {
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
function w(e) {
	let [t, n] = ye[e];
	return `${ve}/blob/v${C}/docs/${t}.md${n ? `#${n}` : ""}`;
}
//#endregion
//#region src/problem.ts
function T(t, n, i = {}) {
	return e`<div class="banner ${i.kind ?? "error"} problem" role="alert">
    <strong>${t.text}</strong>${t.advice ? e` ${t.advice}` : r}
    ${i.action ? e`<span class="acts">${i.action}${i.help ? E(i.help) : r}</span>` : i.help ? e` ${E(i.help)}` : r}
    ${n ? e`<details>
          <summary>Details</summary>
          <span class="technical">${n}</span>
        </details>` : r}
  </div>`;
}
function E(t, n = "More help") {
	return e`<a class="help-link" href=${w(t)} target="_blank" rel="noopener noreferrer"
    >${n}${g("external")}</a
  >`;
}
//#endregion
//#region src/wall/remember.ts
var be = "rv-live-mode", xe = "rv-wall-layout";
function Se(e) {
	try {
		return window.localStorage.getItem(e);
	} catch {
		return null;
	}
}
function Ce(e, t) {
	try {
		t === void 0 ? window.localStorage.removeItem(e) : window.localStorage.setItem(e, t);
	} catch {}
}
function we() {
	return Se(be) === "wall" ? "wall" : "board";
}
function Te(e) {
	Ce(be, e);
}
function Ee() {
	return Se(xe) ?? void 0;
}
function De(e) {
	Ce(xe, e);
}
//#endregion
//#region src/components/navigation.ts
var D = "rv-navigate", O = "rv-replace-route", Oe = "rv-toast", ke = "rv-day";
function k(e, t) {
	e.dispatchEvent(new CustomEvent(D, {
		detail: t,
		bubbles: !0,
		composed: !0
	}));
}
function Ae(e, t) {
	e.dispatchEvent(new CustomEvent(O, {
		detail: t,
		bubbles: !0,
		composed: !0
	}));
}
function je(e, t, n = "info") {
	e.dispatchEvent(new CustomEvent(Oe, {
		detail: {
			message: t,
			kind: n
		},
		bubbles: !0,
		composed: !0
	}));
}
function Me(e) {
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
var Ne = /^#device\/([^/]+)\/playback(?:\/(\d+))?$/;
function Pe(e) {
	return Ne.test(e);
}
function Fe(e) {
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
	let r = /^#playback\/([^/]+)(?:\/(\d+))?$/.exec(e) ?? Ne.exec(e);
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
//#region src/playback/timeline-math.ts
var A = 6e4, j = 60 * A, Ie = 24 * j, M = [
	Ie,
	6 * j,
	j,
	15 * A,
	5 * A
], Le = .05;
function Re(e, t, n) {
	return (e - t.start) / t.span * n;
}
function ze(e, t, n) {
	return t.start + e / n * t.span;
}
function N(e, t) {
	let n = t.end - t.start, r = M[M.length - 1] ?? 6e4, i = Math.min(Math.max(e.span, r), Math.max(n, r));
	if (i >= n) return {
		start: t.start,
		span: n
	};
	let a = t.now, o = a !== void 0 && a >= t.start && a < t.end ? Math.min(t.end, a + Le * i) : t.end;
	return {
		start: Math.max(t.start, Math.min(e.start, o - i)),
		span: i
	};
}
function Be(e, t, n, r) {
	return N({
		start: n - (n - e.start) / e.span * t,
		span: t
	}, r);
}
function Ve(e, t) {
	let n = e * .01;
	return t > 0 ? M.find((t) => t < e - n) : [...M].reverse().find((t) => t > e + n);
}
function He(e, t, n) {
	return N({
		start: t - e.span / 2,
		span: e.span
	}, n);
}
function Ue(e, t, n) {
	if (e.span >= n.end - n.start) return e;
	let r = (t - e.start) / e.span;
	return r < 0 || r > 1.2 ? He(e, t, n) : r > .8 || r < .2 ? N({
		start: t - .2 * e.span,
		span: e.span
	}, n) : e;
}
var P = [
	A,
	2 * A,
	5 * A,
	10 * A,
	15 * A,
	30 * A,
	j,
	2 * j,
	3 * j,
	6 * j
];
function We(e, t, n = 72) {
	for (let r of P) if (r / e.span * t >= n) return r;
	return P[P.length - 1] ?? 36e5;
}
function Ge(e, t, n, r = 72) {
	let i = We(e, t, r), a = [], o = e.start + e.span, s = n(e.start), c = Math.ceil((e.start + s) / i) * i - s;
	for (let e = 0; c <= o && e < 500; e += 1) a.push(c), c += i;
	return a;
}
function Ke(e, t, n, r = 1) {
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
function F(e, t) {
	let n = 0, r = e.length - 1, i;
	for (; n <= r;) {
		let a = n + r >> 1, o = e.at(a);
		if (!o) break;
		o.start <= t ? (t < o.end && (i = o), n = a + 1) : r = a - 1;
	}
	return i;
}
function qe(e, t) {
	return e.find((e) => e.start > t);
}
function Je(e, t) {
	let n = F(e, t);
	if (n) return {
		segment: n,
		offset: t - n.start
	};
	let r = qe(e, t);
	return r ? {
		segment: r,
		offset: 0
	} : void 0;
}
function Ye(e, t) {
	return t.size === 0 ? e : e.filter((e) => H(e.types).some((e) => t.has(e)));
}
function I(e) {
	let t = H(e.types);
	return t.length === 1 && t[0] === "MOTION";
}
function Xe(e, t, n) {
	let r = Ye(e, t);
	return n && !t.has("MOTION") ? r.filter((e) => !I(e)) : r;
}
var L = 10 * A;
function Ze(e) {
	return e.some((e) => e.end - e.start >= L);
}
function Qe(e, t) {
	return e.find((e) => e.start > t + 500);
}
function $e(e, t) {
	let n;
	for (let r of e) if (r.start < t - 1500) n = r;
	else break;
	return n;
}
function et(e, t, n = tt) {
	let r;
	for (let i of e) {
		if (i.start > t) break;
		t < i.end + n && (r = i);
	}
	return r;
}
var tt = 15e3, R = [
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
], z = new Map(R.map((e, t) => [e.type, t]));
function nt(e) {
	let t;
	for (let n of e) (t === void 0 || (z.get(n) ?? 99) < (z.get(t) ?? 99)) && (t = n);
	return t ?? "MOTION";
}
function B(e) {
	return R[z.get(e) ?? -1]?.label ?? e.toLowerCase();
}
function V(e) {
	return [...e].sort((e, t) => (z.get(e) ?? 99) - (z.get(t) ?? 99));
}
function H(e) {
	let t = e.filter((e) => e !== "MOTION");
	return V(t.length ? t : e.length ? e : ["MOTION"]);
}
function rt(e) {
	return V(new Set(e.flatMap((e) => H(e.types))));
}
function it(e) {
	if (e >= 36e5) {
		let t = Math.round(e / j);
		return `${String(t)} ${t === 1 ? "hour" : "hours"}`;
	}
	let t = Math.round(e / A);
	return `${String(t)} ${t === 1 ? "minute" : "minutes"}`;
}
function at(e) {
	return e >= 36e5 ? `${String(Math.round(e / j))} h` : `${String(Math.round(e / A))} min`;
}
function ot(e) {
	return e >= 216e5 ? 300 : e >= 36e5 ? 60 : e >= 9e5 ? 10 : 5;
}
function st(e, t, n) {
	let r = new Date(Date.UTC(e, t - 1, 1)).getUTCDay(), i = new Date(Date.UTC(e, t, 0)).getUTCDate(), a = (r - n % 7 + 7) % 7, o = [...Array.from({ length: a }, () => null), ...Array.from({ length: i }, (e, t) => t + 1)];
	for (; o.length % 7;) o.push(null);
	let s = [];
	for (let e = 0; e < o.length; e += 7) s.push(o.slice(e, e + 7));
	return s;
}
function ct(e, t, n) {
	let r = e * 12 + (t - 1) + n;
	return [Math.floor(r / 12), r % 12 + 1];
}
function lt(e, t, n) {
	return `${String(e).padStart(4, "0")}-${String(t).padStart(2, "0")}-${String(n).padStart(2, "0")}`;
}
var ut = {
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
function U(e) {
	return ut[e] ?? e.toUpperCase();
}
function W(e) {
	return `${e.camera_id}:${String(e.start)}`;
}
function dt(e, t, n, r) {
	let i = /* @__PURE__ */ new Map();
	for (let t of e) i.set(t.camera_id, [...i.get(t.camera_id) ?? [], t]);
	let a = /* @__PURE__ */ new Map(), o = [];
	for (let e of t) {
		let t = U(e.kind);
		for (let s of e.members ?? [{
			camera: e.camera,
			start: e.start,
			end: e.end
		}]) {
			let c = s.end ?? s.start, l = (i.get(s.camera) ?? []).filter((e) => e.start <= c + 3e4 && e.end >= s.start - 3e4), u = l.filter((e) => e.types.includes(t)), d = u.length ? u : l;
			if (d.length) for (let t of d) a.set(W(t), e);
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
				o.push(n), a.set(W(n), e);
			}
		}
	}
	return {
		marks: a,
		journal: o
	};
}
var ft = {
	kind: "What it was",
	clock: "Time of day",
	solar: "Light",
	duration: "How long",
	predecessor: "What came before",
	weekend: "Day"
};
function pt(e) {
	return e.name === "signal" ? e.subject || "Signal" : ft[e.name] ?? e.name;
}
function mt(e) {
	let t = e.replace(/_/g, " ").trim();
	return t.charAt(0).toUpperCase() + t.slice(1);
}
function ht(e) {
	if (e.name === "signal") return mt(e.label);
	if (e.name !== "duration") return e.label;
	if (e.label === "open") return "Still going";
	if (e.label === "instant") return "An instant";
	let t = Number(e.label.replace(/^~/, "").replace(/s$/, ""));
	if (!Number.isFinite(t)) return e.label;
	if (t < 90) return `About ${String(t)} s`;
	let n = Math.round(t / 60);
	return n >= 2 ? `About ${String(n)} min` : "About a minute";
}
function gt(e) {
	return e.contribution > .05 ? "rarer than chance" : e.contribution < -.05 ? "more usual" : "as by chance";
}
//#endregion
//#region src/components/unusual-reason.ts
var _t = 4, vt = class extends t {
	static properties = { mark: { attribute: !1 } };
	render() {
		let t = this.mark;
		return t ? e`<p class="sentence">${t.reason}</p>
      <ul class="terms" aria-label="Each signal">
        ${t.terms.map((t) => {
			let n = Math.abs(t.contribution), r = n > .05 ? Math.min(1, n / _t) * 50 : 0, i = t.contribution >= 0 ? "rarer" : "usual";
			return e`<li>
            <span class="name">${pt(t)}</span>
            <span class="value">${ht(t)}</span>
            <span class="way">${gt(t)}</span>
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
	static styles = [a, n`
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
customElements.get("rv-unusual-reason") || customElements.define("rv-unusual-reason", vt);
var yt = 12e4, bt = 3600, xt = 10, St = "rv-timetable-feed", Ct = "rv-timetable-marks";
function wt(t, n) {
	return e`<div class="now"><b>${c(t, n)} now</b></div>`;
}
var Tt = n`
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
`, Et = class extends t {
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
		}, yt), this._tick();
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
		return this.date === void 0 || this.date === u(this._now, this.hass?.config?.time_zone);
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
			let i = await te(t, {
				...r === void 0 ? {} : { date: r },
				...e ? { background: e } : { maxAge: bt }
			});
			if (n !== this._seq || r !== this.date) return;
			this._newestBefore = e ? this._feed?.events[0]?.start : void 0, this._feed = i, this._error = void 0, this.dispatchEvent(new CustomEvent(St, { detail: { feed: i } })), this._loadMarks(t, i, n), this._loadThumbs();
		} catch (e) {
			n === this._seq && (this._error = s(e).message);
		}
	}
	async _loadMarks(e, t, n) {
		try {
			let r = e.config?.time_zone, [i, a] = f(this.date ?? u(t.now, r), r), o = await ee(e, i, a);
			if (n !== this._seq) return;
			this._marks = dt(t.events, o.marks, i, a), this.dispatchEvent(new CustomEvent(Ct, { detail: { marks: o } }));
		} catch {}
	}
	get _rows() {
		let e = this._feed?.events ?? [], t = this._marks?.journal ?? [];
		return t.length ? [...e, ...t].sort((e, t) => t.start - e.start) : e;
	}
	_markOf(e) {
		return this._marks?.marks.get(W(e));
	}
	get _matching() {
		let e = this.cameraFilter.size ? this.cameraFilter : this._pick, t = this.typeFilter;
		return this._rows.filter((n) => (!e.size || e.has(n.camera_id)) && (!t.size || H(n.types).some((e) => t.has(e))) && (!this.unusualOnly || this._markOf(n) !== void 0));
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
			let n = Ot(e);
			this._thumbsAsked.has(n) || (this._thumbsAsked.add(n), t.set(e.camera_id, [...t.get(e.camera_id) ?? [], e.start]));
		}
		await Promise.all([...t].map(async ([t, n]) => {
			try {
				let { urls: r } = await m(e, t, n, xt), i = new Map(this._thumbs);
				r.forEach((e, r) => i.set(`${t}:${String(n[r] ?? e.time)}`, e.url)), this._thumbs = i;
			} catch {}
		}));
	}
	_open(e) {
		let t = this.hass;
		t && e.new && (this._markOpened(e), d(t, e.camera_id, e.start).catch(() => void 0)), k(this, {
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
			}, this.dispatchEvent(new CustomEvent(St, { detail: { feed: this._feed } }));
			try {
				await v(e);
			} catch (e) {
				this._error = s(e).message;
			}
		}
	}
	render() {
		let t = this._feed, n = this._matching, i = this.hass?.config?.time_zone, a = new Set(n.map((e) => e.camera_id)).size, o = n.filter((e) => e.new).length, s = this.cameraFilter.size > 0 || this.typeFilter.size > 0 || this._pick.size > 0 || this.unusualOnly, c = this._isToday ? "today's" : "this day's";
		return e`<div class="head">
        ${this.heading ? e`<h2>${this.heading}</h2>` : r}
        ${t ? e`<p class="count">
              ${o ? e`<b class="fresh">${o} new</b> · ` : r}${n.length ? `${String(n.length)} ${n.length === 1 ? "event" : "events"} on ${String(a)} ${a === 1 ? "camera" : "cameras"}` : s ? "None match" : this._isToday ? "No events yet" : "No events"}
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
			k(this, { view: "events" });
		}}
            >
              All events${g("chevron")}
            </button>` : r}
      </div>
      ${this.filters && t ? this._renderPick(t) : r}
      ${this._error ? T(y(this._error, this._isToday ? "Today's events" : "This day's events"), this._error, {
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
		let i = this._matching, a = new Map(this.cameras.map((e) => [e.id, e])), o = i.length - this._shown.length, s = this._isToday, c = this.unusualOnly && !this._rows.some((e) => this._markOf(e)) ? s ? "Nothing unusual today." : "Nothing unusual on this day." : t.events.length ? "No events match these filters." : s ? "Nothing recorded an event since midnight." : "Nothing recorded an event on this day.";
		return e`<div class="cols" aria-hidden="true">
        <span>Time</span><span>Event</span><span>Camera</span
        ><span class="right">Length</span><span></span>
      </div>
      ${s ? wt(this._now, n) : r}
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
            ${Dt(t.failed.map((e) => a.get(e.camera_id)?.name ?? "A camera"), s)}
          </p>` : r}`;
	}
	_renderRow(t, n, i) {
		let a = G(t.types), o = c(t.start, i), s = n?.name ?? "Camera", l = this._thumbs.get(Ot(t)), u = this._newestBefore !== void 0 && t.start > this._newestBefore, d = this._markOf(t);
		return e`<li class=${u ? "arrived" : ""}>
      <button
        class="row ${t.new ? "new" : ""}"
        @click=${() => {
			this._open(t);
		}}
      >
        <span class="t">${o}</span>
        <span class="ev">
          ${g(K(t.types))}<span>${a}</span>${t.new ? e`<span class="tag">New</span>` : r}${d ? e`<span class="badge unusual">Unusual</span>` : r}
        </span>
        <span class="cam"
          >${kt(n)}<span class="name">${s}</span></span
        >
        <span class="len">${q(t.end - t.start)}</span>
        <span class="thumb"
          >${l ? e`<img src=${l} alt="" loading="lazy" />` : r}</span
        >
        <span class="meta"
          >${kt(n)}${s} ·
          ${q(t.end - t.start)}</span
        >
      </button>
      ${d ? e`<details class="why">
            <summary>Why it is unusual${g("chevronDown")}</summary>
            <rv-unusual-reason .mark=${d}></rv-unusual-reason>
            ${t.journal ? e`<p class="muted small">
                  Seen by Home Assistant's sensors; the camera's own events do
                  not list it.
                </p>` : r}
          </details>` : r}
    </li>`;
	}
	static styles = [
		a,
		Tt,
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
function Dt(e, t) {
	return `${e.join(", ")}: ${t ? "today's" : "this day's"} recordings could not be searched, so some events may be missing.`;
}
function Ot(e) {
	return `${e.camera_id}:${String(e.start)}`;
}
function kt(t) {
	return t ? e`<span class="plat" aria-hidden="true">${t.number}</span>` : r;
}
function G(e) {
	return H(e).map(B).join(" · ");
}
function K(e) {
	if (e.includes("DOORBELL")) return "visitor";
	switch (nt(e)) {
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
customElements.get("rv-timetable") || customElements.define("rv-timetable", Et);
//#endregion
//#region src/components/live-grid.ts
var J = 8, At = 236, jt = 92, Mt = 120, Nt = "rv-board", Pt = class extends t {
	static properties = {
		hass: { attribute: !1 },
		events: { attribute: !1 },
		_full: { state: !0 },
		_boardFull: { state: !0 },
		_width: { state: !0 },
		_height: { state: !0 },
		_live: { state: !0 }
	};
	_data = new p(this);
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
		this._boardFull = _(this);
	};
	_onResize = () => {
		Math.abs(window.innerHeight - this._height) >= Mt && (this._height = window.innerHeight);
	};
	_tiles() {
		return [...this.renderRoot.querySelectorAll("rv-live-tile")];
	}
	_onKey = (e) => {
		if (e.defaultPrevented || e.repeat || e.altKey || e.ctrlKey || e.metaKey || b(e)) return;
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
		_(this) ? document.exitFullscreen().catch(() => void 0) : this.requestFullscreen().catch(() => void 0);
	}
	willUpdate() {
		this._data.hass = this.hass;
	}
	updated() {
		let e = this._data.cameras;
		if (e && e !== this._announced) {
			this._announced = e;
			let t = Lt(e);
			this.dispatchEvent(new CustomEvent(Nt, {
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
              ${Ft(n, this._live, n.filter((e) => l(this.hass, h(e)) !== void 0).length)}
            </p>
            <p class="keys">Press a camera's number to fill the screen</p>` : r}
        ${n?.length ? e`<button
              class="text with-icon wall"
              title="Saved layouts for a screen that is always on"
              @click=${() => {
			Te("wall"), k(this, { view: "wall" });
		}}
            >
              ${g("wall")}Wall
            </button>` : r}
        ${i && n?.length ? e`<button class="text with-icon full" title=${this._boardFull ? "Exit full screen (F)" : "Full screen (F)"} aria-keyshortcuts="f" @click=${() => {
			this._toggleBoardFull();
		}}>
              ${g(this._boardFull ? "exitFull" : "enterFull")}${this._boardFull ? "Exit full screen" : "Full screen"}
            </button>` : r}
      </div>
      ${t.error ? T(y(t.error, "Live view"), t.error, {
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
		let n = this._data, r = Y(t), i = r.map((e) => X(h(e))), { cols: a, sizes: s, row: c, width: l } = this._layoutFor(r), u = l ? (l - (a - 1) * J) / a : 0, d = It(this.events);
		return e`<div
      class="grid"
      style=${`--cols: ${a}; --row: ${c > 0 ? `${c.toFixed(1)}px` : "auto"}; --board-w: ${l && l < this._width ? `${l.toFixed(0)}px` : "none"}`}
      @rv-live-event=${(e) => {
			let t = d.get(e.detail.cameraId);
			t && this._openEvent(t);
		}}
      @rv-live-open=${(e) => {
			k(this, {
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
            class=${s[r] ?? ""}
            fill
            .fit=${a === 1 ? "contain" : Rt(h(t), i[r], u)}
            .last=${this._tileEvent(d.get(t.id))}
            .number=${r + 1}
            .hass=${this.hass}
            .camera=${t}
            .connection=${h(t)}
            .image=${n.images[t.id]}
            .iceServers=${n.iceServers}
            .warm=${o(this.hass, t)}
            .suspended=${this._full !== void 0 && this._full !== t.id}
            .controls=${t.controls}
            openable
          ></rv-live-tile>`)}
    </div>`;
	}
	_layoutFor(e) {
		let t = e.map((e) => h(e)), n = t.map(X), r = e.map((e, n) => e.records && t[n]?.is_battery !== !0), i = e.length === 1 ? Z(t[0]) : void 0, a = Math.max(240, this._height - (this._boardFull ? jt : At)), o = JSON.stringify([
			n,
			r,
			i,
			this._width,
			a
		]);
		return this._layout?.key !== o && (this._layout = {
			key: o,
			layout: he(n, {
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
			time: c(e.start, this.hass?.config?.time_zone),
			isNew: e.new
		};
	}
	_openEvent(e) {
		this.hass && e.new && d(this.hass, e.camera_id, e.start).catch(() => void 0), k(this, {
			view: "playback",
			id: e.camera_id,
			at: e.start
		});
	}
	static styles = [a, n`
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
function Ft(e, t, n = 0) {
	let r = e.filter((e) => t.has(e.id)).length, i = r ? `${String(r)} of ${String(e.length)} playing` : `${String(e.length)} ${e.length === 1 ? "camera" : "cameras"}`;
	return n ? `${i} · ${String(n)} offline` : i;
}
function It(e) {
	let t = /* @__PURE__ */ new Map();
	for (let n of e) t.has(n.camera_id) || t.set(n.camera_id, n);
	return t;
}
function Lt(e) {
	return Y(e).map((e, t) => {
		let n = Z(h(e));
		return {
			id: e.id,
			name: e.name,
			number: t + 1,
			...n ? { ratio: n } : {}
		};
	});
}
function Y(e) {
	let t = e.filter((e) => X(h(e)) === "tall");
	return [...t, ...e.filter((e) => !t.includes(e))];
}
function Rt(e, t, n) {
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
var zt = class extends t {
	static properties = {
		hass: { attribute: !1 },
		deviceId: { attribute: !1 },
		_error: { state: !0 }
	};
	_data = new p(this);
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
		let n = ne(t.cameras, this.deviceId);
		return n ? e`<div class="board">
        <rv-live-tile
          .hass=${this.hass}
          .camera=${n}
          .connection=${h(n)}
          .image=${t.images[n.id]}
          .iceServers=${t.iceServers}
          .warm=${o(this.hass, n)}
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
				this._error = s(e).message;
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
	static styles = [a, n`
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
customElements.get("rv-live-grid") || customElements.define("rv-live-grid", Pt), customElements.get("rv-live-camera") || customElements.define("rv-live-camera", zt);
var Q = (e) => i(`${String(e)}px`), Bt = i("(min-width: 900px)"), Vt = i("(max-width: 899px)");
function Ht(e, t = 226, r = 158) {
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
var Ut = "reolink-viewer-timeline";
function Wt() {
	try {
		return localStorage.getItem(Ut) === "moving" ? "moving" : "centred";
	} catch {
		return "centred";
	}
}
function Gt(e) {
	try {
		localStorage.setItem(Ut, e);
	} catch {}
}
//#endregion
//#region src/views.ts
var Kt = {
	events: () => import("./events-view-D9o1Yqoy.js"),
	playback: () => import("./playback-view-zfZ9nBEZ.js").then((e) => e.t),
	list: () => import("./device-list-DZxsZPlq.js"),
	device: () => import("./device-page-BsSZ7iXQ.js"),
	"live-check": () => import("./live-check-DvMp2PiQ.js"),
	wall: () => import("./wall-Da0fEtks.js")
}, $ = /* @__PURE__ */ new Map();
function qt(e) {
	let t = Kt[e];
	if (!t) return Promise.resolve();
	let n = $.get(e);
	return n || (n = t().catch((t) => {
		throw $.delete(e), t;
	}), $.set(e, n)), n;
}
//#endregion
export { Pe as $, I as A, it as B, Ke as C, Ue as D, et as E, Ze as F, B as G, ot as H, F as I, Be as J, Xe as K, H as L, Je as M, rt as N, lt as O, $e as P, Oe as Q, V as R, ct as S, N as T, Ge as U, Ve as V, Re as W, D as X, ke as Y, O as Z, W as _, Bt as a, De as at, A as b, Y as c, we as ct, q as d, w as dt, k as et, wt as f, C as ft, dt as g, ae as gt, U as h, re as ht, Vt as i, je as it, Qe as j, st as k, X as l, E as lt, K as m, y as mt, Gt as n, Fe as nt, Ht as o, Te as ot, Tt as p, b as pt, ze as q, Wt as r, Me as rt, Lt as s, Ee as st, qt as t, Ae as tt, G as u, T as ut, L as v, He as w, M as x, Ie as y, at as z };
