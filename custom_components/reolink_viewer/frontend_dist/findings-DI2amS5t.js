import { a as e, n as t, r as n, t as r } from "./lit-DdRjbP0M.js";
import { $ as i, Ft as a, M as o, Pt as s, Tt as c, Y as l, _ as u, pt as d, vt as f, yt as p } from "./live-BLh1Wilv.js";
import { st as m, ut as h } from "./home-DpAWd1kh.js";
//#region src/plain.ts
var g = {
	good: "Good",
	fine: "Fine",
	slow: "Slow",
	problem: "Problem",
	note: "Note",
	pending: "Not yet"
}, _ = {
	good: "as it should be",
	fine: "a little slower, nothing to do",
	slow: "works, but worth a look",
	problem: "something is wrong",
	note: "for your information",
	pending: "still to come"
}, v = " What to do: ";
function y(e) {
	if (e < 100) return "under 0.1 s";
	let t = e / 1e3;
	return t < 10 ? `${t.toFixed(1)} s` : `${String(Math.round(t))} s`;
}
function b(e, t, n) {
	return e === void 0 ? "problem" : e < t ? "good" : e < n ? "fine" : "slow";
}
function x(e) {
	return [
		"problem",
		"slow",
		"fine",
		"good",
		"pending",
		"note"
	].find((t) => e.includes(t)) ?? "note";
}
function S(e) {
	if (e.length) return [...e].sort((e, t) => e - t)[Math.floor((e.length - 1) / 2)];
}
function C(e, t, n = `${t}s`) {
	return `${String(e)} ${e === 1 ? t : n}`;
}
function w(e) {
	return [`In short: ${e.headline}`, ...e.findings.map((e) => `- ${g[e.grade]}: ${e.text}${e.advice ? `${v}${e.advice}` : ""}`)];
}
function T(e) {
	let t = e.split("\n"), n = t.findIndex((e) => e.startsWith("In short: "));
	if (n < 0) return;
	let r = new Map(Object.entries(g).map(([e, t]) => [t, e])), i = [];
	for (let e of t.slice(n + 1)) {
		let t = /^- (Good|Fine|Slow|Problem|Note|Not yet): (.*)$/.exec(e);
		if (!t) break;
		let [, n, a] = t, [o = "", s] = a.split(v);
		i.push({
			grade: r.get(n) ?? "note",
			text: o,
			...s ? { advice: s } : {}
		});
	}
	return {
		headline: t[n]?.slice(10) ?? "",
		findings: i
	};
}
//#endregion
//#region src/playback/check-util.ts
var E = (e) => /iPhone|iPad|iPod/.test(e);
function D(e) {
	return E(e) ? "iPhone app, Wi-Fi (local)" : "Desktop Chrome, LAN";
}
var ee = (e) => /Macintosh/.test(e) && /Version\/[\d.]+.* Safari\//.test(e) && !/Chrome|Chromium|Edg|Firefox|FxiOS/.test(e);
function O(e) {
	return ee(e) ? "Mac Safari, LAN" : D(e);
}
function k(e, t) {
	return e.startsWith("iPhone") ? !E(t) : e.startsWith("Desktop") ? E(t) : e.startsWith("Mac Safari") ? !ee(t) : !1;
}
function A(e) {
	let t = /Home ?Assistant\/([\d.]+)/i.exec(e), n = /(?:iPhone|iPad|iPod).*? OS (\d+)[_.](\d+)/.exec(e), r = /;\s*iOS (\d+)\.(\d+)/.exec(e);
	if (n) {
		let i = r ? `${r[1]}.${r[2]}` : `${n[1]}.${n[2]}`;
		return t ? `iOS ${i}, Companion app ${t[1]}` : /CriOS/.test(e) ? `iOS ${i}, Chrome` : /Safari\//.test(e) ? `iOS ${i}, Safari` : `iOS ${i}, web view`;
	}
	let i = /Mac OS X/.test(e) ? "macOS" : /Windows/.test(e) ? "Windows" : /Android/.test(e) ? "Android" : /Linux/.test(e) ? "Linux" : "?", a = /Edg\/(\d+)/.exec(e);
	if (a) return `Edge ${a[1]} (${i})`;
	let o = /(?:Chrome|Chromium)\/(\d+)/.exec(e);
	if (o) return `${/HeadlessChrome/.test(e) ? "Headless Chrome" : "Chrome"} ${o[1]} (${i})`;
	let s = /Firefox\/(\d+)/.exec(e);
	if (s) return `Firefox ${s[1]} (${i})`;
	let c = /Version\/([\d.]+).*Safari/.exec(e);
	return c ? `Safari ${c[1]} (${i})` : t ? `Companion app ${t[1]} (${i})` : `unknown browser (${i})`;
}
var j = (e) => e === void 0 ? "–" : `${Math.round(e)} ms`, M = (e) => e === void 0 ? "–" : Math.abs(e) >= 1e9 ? `${(e / 1e9).toFixed(2)} GB` : `${(e / 1e6).toFixed(1)} MB`;
function N(e) {
	return e < 6e4 ? `${Math.round(e / 1e3)} s` : `${(e / 6e4).toFixed(1)} min`;
}
function te(e, t, n, r, i) {
	let a = e.end - e.start, o = e.start + a * n, s = e.start + a * r, c = t.filter((e) => e.start >= o && e.start <= s).at(-1);
	return {
		time: c ? c.start : Math.round(e.start + a * i),
		event: c
	};
}
function ne(e, t) {
	return e.filter((e) => e.end - e.start >= 12e5 && t - e.end > 6e4).sort((e, t) => t.start - e.start);
}
function P(e) {
	let t = [];
	return e.forEach((n, r) => {
		let i = e.at(r + 1);
		i && i.start - n.end < 2e3 && t.push([n, i]);
	}), t.sort((e, t) => e[0].end - e[0].start - (t[0].end - t[0].start));
}
function F(e) {
	let t = e.find((e) => e.rate === 1 && e.focused && !e.ended);
	if (!t) return;
	let n = B(t) ? L(t) : void 0;
	return n === void 0 ? t.frameS !== void 0 && t.frameS > 0 ? 1 / t.frameS : void 0 : n;
}
function I(e) {
	if (!e.length) return;
	let t = [...e].sort((e, t) => e - t), n = t[Math.floor(t.length / 2)] ?? 0, r = t.filter((e) => e <= n * 1.8);
	return r.length ? r.reduce((e, t) => e + t, 0) / r.length : void 0;
}
function L(e, t) {
	return t !== void 0 && !B(e) ? t : e.decoded && e.mediaS > 0 ? e.decoded / e.mediaS : void 0;
}
function R(e) {
	return e < 10 ? e.toFixed(1) : e.toFixed(0);
}
function re(e, t) {
	let n = [`${(e.wallMs > 0 ? e.mediaS * 1e3 / e.wallMs : 0).toFixed(2)}× effective`];
	e.applied !== e.rate && n.push(`browser set ${e.applied}×`);
	let r = L(e, t);
	if (e.painted !== void 0) {
		let t = `${R(e.painted * 1e3 / e.wallMs)} fps painted`;
		n.push(r ? `${t} of ${R(r * e.rate)}` : t);
	}
	if (e.maxGapMs !== void 0 && n.push(`longest frame gap ${Math.round(e.maxGapMs)} ms`), e.decoded !== void 0 && e.dropped !== void 0) {
		let t = e.decoded ? (e.dropped * 100 / e.decoded).toFixed(1) : "0.0";
		n.push(`dropped ${e.dropped} of ${e.decoded} frames (${t} %)`);
	}
	return n.push(`${e.stalls} stalls${e.stalls ? ` (${Math.round(e.stalledMs)} ms)` : ""}`), e.ended && n.push("the file ended"), B(e) || n.push("the dropped-frame counter disagrees with the frames painted: judged by those"), e.focused || n.push("PAGE NOT IN FRONT"), `${String(e.rate).padStart(3)}×: ${n.join(", ")}`;
}
var z = "on pace (±10 %), stalls under 100 ms, no frame gap over 2.5 frames (250 ms at least); below 50 fps to show, ≤ 2 % (or 1 frame) dropped, or 90 % painted where the dropped-frame counter disagrees with the frames painted";
function B(e) {
	if (e.painted === void 0 || e.decoded === void 0 || e.dropped === void 0) return !0;
	let t = e.decoded - e.dropped;
	return Math.abs(t - e.painted) <= Math.max(3, e.decoded * .1);
}
function ie(e) {
	let t = F(e), n = e.filter((e) => e.focused && !e.ended), r = e.filter((e) => !e.focused), i = e.filter((e) => e.focused && e.ended), a = n.filter((e) => !ae(e, t)), o = (e) => e.map((e) => `${String(e.rate)}×`).join(", "), s = [];
	return n.length && s.push(a.length ? {
		grade: "slow",
		text: `Playback stutters at ${o(a)} speed.`
	} : {
		grade: "good",
		text: `Slow motion and fast forward (${String(n[0]?.rate)}× to ${String(n.at(-1)?.rate)}×) play smoothly.`
	}), r.length && s.push({
		grade: "note",
		text: `Playback at ${o(r)} was not measured: the page was not in front.`,
		advice: "Keep the page in front, and the screen on, while the check runs."
	}), i.length && s.push({
		grade: "note",
		text: `Playback at ${o(i)} was not measured: the recording ran out.`,
		advice: "Run the check later in the day, when the camera has a recording of 2 minutes or more."
	}), s;
}
function ae(e, t) {
	let n = e.wallMs > 0 ? e.mediaS * 1e3 / e.wallMs : 0;
	if (Math.abs(n - e.rate) > e.rate * .1 || e.stalledMs >= 100) return !1;
	let r = L(e, t), i = r === void 0 ? void 0 : r * e.rate;
	if (i !== void 0 && e.maxGapMs !== void 0) {
		let t = Math.max(250, 2500 / Math.min(i, 60));
		if (e.maxGapMs > t) return !1;
	}
	if (i === void 0 || i > 50) return !0;
	if (!B(e) && e.painted !== void 0) {
		let t = e.maxGapMs !== void 0 && e.maxGapMs <= 1500 / i;
		return e.painted * 1e3 / e.wallMs >= i * .9 || t;
	}
	return !e.decoded || (e.dropped ?? 0) <= Math.max(1, e.decoded * .02);
}
function oe(e) {
	if (e.length < 2) return;
	let t = e.length, n = e.reduce((e, [t]) => e + t, 0) / t, r = e.reduce((e, [, t]) => e + t, 0) / t, i = 0, a = 0;
	for (let [t, o] of e) i += (t - n) * (o - r), a += (t - n) ** 2;
	return a ? i / a : void 0;
}
function se(e) {
	let t = 0;
	for (let n = 0; n < e.length; n += 1) t += e.end(n) - e.start(n);
	return t;
}
var V = (e, t) => e === void 0 ? "not measured" : `${j(e)} ${e < t ? "✓" : "✗"}`;
function ce(e) {
	return e === "cut" ? "the Reolink protocol cut" : e === "file" ? "the recording's download" : "?";
}
function le(e) {
	let t = [];
	typeof e.first_fragment_ms == "number" && t.push(`first fragment ${Math.round(e.first_fragment_ms)} ms`), typeof e.slot_ms == "number" && t.push(`slot ${Math.round(e.slot_ms)} ms${e.borrowed ? " (the download's)" : ""}`), e.login === "new" ? t.push(`login (an extra user)${typeof e.login_ms == "number" ? ` ${Math.round(e.login_ms)} ms` : ""}`) : e.login && t.push("login shared"), typeof e.reply_ms == "number" && t.push(`reply ${Math.round(e.reply_ms)} ms`), e.gave_way && t.push(`gave way to another viewer ${String(e.gave_way)}×`), t.push(`${e.fragments ?? 0} fragments, ${((e.bytes ?? 0) / 1e6).toFixed(1)} MB`), typeof e.mbit_s == "number" && t.push(`${e.mbit_s} Mbit/s`), t.push(e.error ? `error ${e.error}` : e.complete ? "complete" : e.running ? "running" : "stopped");
	let n = e.mux;
	if (n) {
		let e = n.rate_source ?? (n.rate_learned ? "learned" : "nominal");
		t.push(`placed by ${n.anchor ?? "?"}, counter ${n.counter_rate ?? "?"}/s${e === "nominal" ? "" : ` (${e})`}`), n.foreign_skipped && t.push(`${String(n.foreign_skipped)} blocks of another cut skipped`);
	}
	return typeof e.mux_ms == "number" && t.push(`mux ${Math.round(e.mux_ms)} ms`), `Reolink protocol cut: ${t.join(", ")}`;
}
function ue(e) {
	return e ? e.enabled ? `Reolink protocol: ${e.logged_in} host(s) logged in now, ${e.logins} logins, ${e.logouts} logouts, ${e.cuts_running} cuts running` + (e.unsupported?.length ? `; not supported by ${String(e.unsupported.length)} device(s): ${e.unsupported.join("; ")}` : "") : "Reolink protocol: off (turned off in the options)" : "Reolink protocol: no statistics";
}
function de(e, t) {
	let n = e.reduce((e, t) => e + Math.max(0, t.end - t.start), 0);
	if (!n || t <= 0) return [];
	let r = [];
	for (let i = 0; i < t; i += 1) {
		let a = (i + .5) / t * n;
		for (let t of e) {
			let e = Math.max(0, t.end - t.start);
			if (a < e) {
				r.push(Math.round(t.start + a));
				break;
			}
			a -= e;
		}
	}
	return r;
}
function fe(e, t) {
	let n = e.find((e) => e.start <= t && t < e.end);
	if (!n) return "in no recording";
	let r = t - n.start, i = n.end - t, a = (e) => e < 1e4 ? `${(e / 1e3).toFixed(1)} s` : N(e), o = N(n.end - n.start);
	return r <= i ? `${a(r)} into a ${o} recording` : `${a(i)} before the end of a ${o} recording`;
}
function pe(e) {
	let t = e.answered.length + e.missed.length, n = e.answered.map((e) => e.ms).sort((e, t) => e - t), r = n.length ? n[Math.floor((n.length - 1) / 2)] : void 0, i = /* @__PURE__ */ new Map();
	for (let t of e.answered) i.set(t.source, (i.get(t.source) ?? 0) + 1);
	let a = [...i].map(([e, t]) => `${e} ${String(t)}`).join(", "), o = /* @__PURE__ */ new Map();
	for (let t of e.missed) o.set(t, (o.get(t) ?? 0) + 1);
	let s = [...o].map(([e, t]) => `${String(t)}: ${e}`).join("; ");
	return `${String(e.answered.length)} of ${String(t)}` + (r === void 0 ? "" : `, median ${j(r)}${a ? ` (${a})` : ""}`) + (s ? ` · none for ${s}` : "");
}
var me = (e) => {
	if (!e.length) return;
	let t = [...e].sort((e, t) => e - t);
	return t[Math.floor((t.length - 1) / 2)];
};
function he(e) {
	let t = e.paints, n = t.find((e) => e.interval !== void 0)?.interval ?? 4e3, r = t.filter((t) => t.wall <= e.movedMs), i = r.slice(1).map((e, t) => e.wall - (r[t]?.wall ?? e.wall)), a = t.map((e) => e.at - e.time), o = t.at(-1), s = {};
	for (let e of t) s[e.source] = (s[e.source] ?? 0) + 1;
	let c = {
		pictures: t.length,
		onTime: a.filter((e) => e >= -500 && e <= n + 500).length,
		interval: n,
		sources: s
	}, l = me(i), u = me(r.map((e) => e.pointer - e.time));
	return t[0] && (c.firstMs = t[0].wall), l !== void 0 && (c.gapMs = l), a.length && (c.before = [Math.min(...a) / 1e3, Math.max(...a) / 1e3]), u !== void 0 && (c.lagMs = u), o && (c.restMs = Math.abs(e.rest - o.time)), c;
}
var ge = (e) => e.restMs !== void 0 && e.restMs <= e.interval + 500;
function _e(e, t) {
	if (!e.pictures) return `no picture in ${String(t.asked)} asked${t.missed ? ` (${String(t.missed)} missed${t.lastMiss ? `, last: ${t.lastMiss}` : ""})` : ""}` + (t.paintFailure ? `; they could not be shown: ${t.paintFailure}` : "");
	let n = Object.entries(e.sources).map(([e, t]) => `${e} ${String(t)}`).join(", ");
	return C(e.pictures, "picture") + (e.firstMs === void 0 ? "" : `, the first after ${(e.firstMs / 1e3).toFixed(2)} s`) + (e.gapMs === void 0 ? "" : `, a new one every ${(e.gapMs / 1e3).toFixed(2)} s (median)`) + `, ${String(e.onTime)} of ${String(e.pictures)} within the camera's ${(e.interval / 1e3).toFixed(1)} s of their moment` + (e.before ? ` (${e.before[0].toFixed(1)} to ${e.before[1].toFixed(1)} s before)` : "") + (e.lagMs === void 0 ? "" : `, ${(e.lagMs / 1e3).toFixed(1)} s behind the moving pointer`) + (e.restMs === void 0 ? "" : `; at rest, ${(e.restMs / 1e3).toFixed(1)} s from the pointer`) + ` · ${n}` + (t.missed ? ` · ${String(t.missed)} of ${String(t.asked)} asked missed${t.lastMiss ? ` (last: ${t.lastMiss})` : ""}` : "");
}
function ve(e, t = 250) {
	let n = performance.now(), r = e(), i = r, a = n, o = 0, s = setInterval(() => {
		let t = performance.now(), n = e();
		n !== void 0 && i !== void 0 && n > i ? a = t : o = Math.max(o, t - a), i = n;
	}, t);
	return { stop: () => {
		clearInterval(s);
		let t = e();
		return {
			wallMs: performance.now() - n,
			playedMs: r !== void 0 && t !== void 0 ? Math.max(0, (t - r) * 1e3) : 0,
			longestStallMs: o
		};
	} };
}
function ye(e, t, n) {
	let r = [...e].reverse().find((e) => e.start <= n && e.end > t);
	return !r || n < r.end ? n : Math.max(t, Math.min(n, r.end - 2e3));
}
var be = "custom_components/reolink_viewer";
function xe(e) {
	if (!e) return;
	if (e === be) return "Reolink Viewer itself";
	if (e === "homeassistant") return "Home Assistant's own code";
	if (e === "system") return "the computer Home Assistant runs on (none of its threads was running)";
	let t = e.startsWith("custom_components/"), n = e.startsWith("homeassistant/components/");
	if (!t && !n) return;
	let r = e.slice(e.lastIndexOf("/") + 1);
	if (!r) return;
	let i = r.split("_").map((e) => e && e.charAt(0).toUpperCase() + e.slice(1)).join(" ");
	return t ? `the ${i} integration` : `Home Assistant's ${i} integration`;
}
var Se = (e) => e === be;
function Ce(e, t, n) {
	let r = e.filter((e) => e.ago_s <= t + .25 && e.ago_s + e.seen_ms / 1e3 >= n), i = r.reduce((e, t) => e && e.seen_ms >= t.seen_ms ? e : t, void 0);
	return {
		totalMs: r.reduce((e, t) => e + t.seen_ms, 0),
		longest: i
	};
}
//#endregion
//#region src/playback/keyframes.ts
var we = 65536;
function* H(e, t, n) {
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
function U(e, t, n, r = 0) {
	for (let i of H(e, t.body + r, t.end)) if (i.type === n) return i;
}
function Te(e, t, ...n) {
	let r = t;
	for (let t of n) {
		if (!r) return;
		r = U(e, r, t);
	}
	return r;
}
function Ee(e) {
	let t = new DataView(e.buffer, e.byteOffset, e.byteLength), n = [...H(e, 0, e.length)].find((e) => e.type === "moov");
	if (n) for (let r of H(e, n.body, n.end)) {
		if (r.type !== "trak") continue;
		let i = Te(e, r, "mdia", "hdlr");
		if (!i || String.fromCharCode(...e.subarray(i.body + 8, i.body + 12)) !== "vide") continue;
		let a = U(e, r, "tkhd"), o = Te(e, r, "mdia", "mdhd"), s = Te(e, r, "mdia", "minf", "stbl", "stsd");
		if (!a || !o || !s) continue;
		let c = t.getUint32(a.body + (e[a.body] === 1 ? 20 : 12)), l = t.getUint32(o.body + (e[o.body] === 1 ? 20 : 12)), u;
		for (let t of H(e, s.body + 8, s.end)) {
			u = t;
			break;
		}
		if (!u) continue;
		let d = [...H(e, u.body + 78, u.end)].find((e) => e.type === "avcC" || e.type === "hvcC"), f = {
			trackId: c,
			timescale: l,
			entry: u.type,
			description: d ? e.slice(d.body, d.end) : void 0,
			width: t.getUint16(u.body + 24),
			height: t.getUint16(u.body + 26),
			defaultDuration: 0,
			defaultSize: 0,
			defaultFlags: 0
		}, p = U(e, n, "mvex");
		for (let n of p ? H(e, p.body, p.end) : []) n.type === "trex" && t.getUint32(n.body + 4) === c && (f.defaultDuration = t.getUint32(n.body + 12), f.defaultSize = t.getUint32(n.body + 16), f.defaultFlags = t.getUint32(n.body + 20));
		return f;
	}
}
function De(e, t) {
	let n = new DataView(e.buffer, e.byteOffset, e.byteLength), r = [];
	for (let i of H(e, 0, e.length)) if (i.type === "moof") for (let a of H(e, i.body, i.end)) {
		if (a.type !== "traf") continue;
		let o = U(e, a, "tfhd");
		if (!o || n.getUint32(o.body + 4) !== t.trackId) continue;
		let s = n.getUint32(o.body) & 16777215;
		if (s & 1) continue;
		let c = o.body + 8;
		s & 2 && (c += 4);
		let l = t.defaultDuration, u = t.defaultSize, d = t.defaultFlags;
		s & 8 && (l = n.getUint32((c += 4) - 4)), s & 16 && (u = n.getUint32((c += 4) - 4)), s & 32 && (d = n.getUint32(c));
		let f = U(e, a, "tfdt"), p = f ? e[f.body] === 1 ? Number(n.getBigUint64(f.body + 4)) : n.getUint32(f.body + 4) : 0, m = i.start;
		for (let o of H(e, a.body, a.end)) {
			if (o.type !== "trun") continue;
			let a = n.getUint32(o.body) & 16777215, s = n.getUint32(o.body + 4), c = o.body + 8;
			a & 1 && (m = i.start + n.getInt32((c += 4) - 4));
			let f;
			a & 4 && (f = n.getUint32((c += 4) - 4));
			for (let i = 0; i < s; i += 1) {
				let o = a & 256 ? n.getUint32((c += 4) - 4) : l, s = a & 512 ? n.getUint32((c += 4) - 4) : u, h = a & 1024 ? n.getUint32((c += 4) - 4) : d;
				a & 2048 && (c += 4), i === 0 && f !== void 0 && (h = f), !(h & we) && m + s <= e.length && r.push({
					timeS: p / t.timescale,
					data: e.subarray(m, m + s)
				}), m += s, p += o;
			}
		}
	}
	return r;
}
function Oe(e) {
	return (/codecs="([^"]*)"/.exec(e)?.[1] ?? "").split(",").map((e) => e.trim()).find((e) => /^(avc|hev|hvc)/.test(e));
}
var ke = 3e3;
function Ae() {
	let e = window;
	return {
		VideoDecoder: typeof e.VideoDecoder == "function" ? e.VideoDecoder : void 0,
		EncodedVideoChunk: e.EncodedVideoChunk
	};
}
function je() {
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
async function Me(e, t, n, r = je()) {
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
					n(/* @__PURE__ */ Error(`no frame within ${String(ke)} ms`));
				}, ke);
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
var W = (e) => `${e.toFixed(1)} ms`;
function Ne(e) {
	if (!e.length) return;
	let t = [...e].sort((e, t) => e - t), n = Math.floor(t.length / 2);
	return t.length % 2 ? t[n] : ((t[n - 1] ?? 0) + (t[n] ?? 0)) / 2;
}
var Pe = (e) => `${String(Math.round(e / 1024))} KB`;
function Fe(e, t, n, r, i) {
	let a = r.map((e) => e.data.length), o = Ne(r.slice(1).map((e, t) => e.timeS - (r[t]?.timeS ?? e.timeS)).filter((e) => e > 0)), s = r.length > 1 ? (r.at(-1)?.timeS ?? 0) - (r[0]?.timeS ?? 0) : 0, c = `${e} ${t} ${String(n.width)}×${String(n.height)}: ${String(r.length)} key frame${r.length === 1 ? "" : "s"}` + (r.length > 1 ? ` in ${s.toFixed(1)} s of media, every ${(o ?? 0).toFixed(1)} s` : "") + (a.length ? `, ${Pe(Math.min(...a))}–${Pe(Math.max(...a))} (median ${Pe(Ne(a) ?? 0)})` : "");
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
	let [l, ...u] = i.decodeMs, d = Ne(u.length ? u : i.decodeMs), f = Ne(i.drawMs), p = d !== void 0 && d <= 30;
	return {
		text: `${c} · ${d === void 0 ? `VideoDecoder decoded none${i.error ? ` (${i.error})` : ""}` : `VideoDecoder: one in ${W(d)} (median of ${String(u.length || i.decodeMs.length)}${u.length ? `; the first ${W(l)}` : ""})` + (f === void 0 ? "" : `, drawn on a canvas in ${W(f)}`) + (i.width ? ` at ${String(i.width)}×${String(i.height ?? 0)}` : "") + (i.error ? ` · then failed: ${i.error}` : "") + ` · gate 30 ms: ${p ? "passes" : "fails"}`}`,
		short: d === void 0 ? `${e}: none decoded` : `${e} ${W(d)} to decode (VideoDecoder)${o ? `, every ${o.toFixed(1)} s` : ""}`,
		decodeMs: d
	};
}
//#endregion
//#region src/playback/scrub-client.ts
var Ie = (e) => "data" in e, Le = 1;
function Re(e, t) {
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
var ze = 5e3, Be = class {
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
	async ask(e, t = ze) {
		let n = Math.round(e);
		await this._ready;
		let r = this._now();
		if (this._closed || this._socket.readyState !== Le) return {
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
			let { seq: r, ...i } = Re(e, n);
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
}, Ve = {
	h264: {
		codec: "avc1.42C00A",
		init: "AAAAHGZ0eXBpc281AAACAGlzbzVpc282bXA0MQAAAuhtb292AAAAbG12aGQAAAAAAAAAAAAAAAAAAAPoAAAAAAABAAABAAAAAAAAAAAAAAAAAQAAAAAAAAAAAAAAAAAAAAEAAAAAAAAAAAAAAAAAAEAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACAAAB6nRyYWsAAABcdGtoZAAAAAMAAAAAAAAAAAAAAAEAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAQAAAAAAAAAAAAAAAAAAAAEAAAAAAAAAAAAAAAAAAEAAAAAAQAAAAEAAAAAAAYZtZGlhAAAAIG1kaGQAAAAAAAAAAAAAAAAAACgAAAAAAFXEAAAAAAAtaGRscgAAAAAAAAAAdmlkZQAAAAAAAAAAAAAAAFZpZGVvSGFuZGxlcgAAAAExbWluZgAAABR2bWhkAAAAAQAAAAAAAAAAAAAAJGRpbmYAAAAcZHJlZgAAAAAAAAABAAAADHVybCAAAAABAAAA8XN0YmwAAAClc3RzZAAAAAAAAAABAAAAlWF2YzEAAAAAAAAAAQAAAAAAAAAAAAAAAAAAAAAAQABAAEgAAABIAAAAAAAAAAEVTGF2YzYwLjMxLjEwMiBsaWJ4MjY0AAAAAAAAAAAAAAAY//8AAAAvYXZjQwFCwAr/4QAXZ0LACtkEJsBEAAADAAQAAAMAUDxImSABAAVoy4PLIAAAABBwYXNwAAAAAQAAAAEAAAAQc3R0cwAAAAAAAAAAAAAAEHN0c2MAAAAAAAAAAAAAABRzdHN6AAAAAAAAAAAAAAAAAAAAEHN0Y28AAAAAAAAAAAAAAChtdmV4AAAAIHRyZXgAAAAAAAAAAQAAAAEAAAAAAAAAAAAAAAAAAABidWR0YQAAAFptZXRhAAAAAAAAACFoZGxyAAAAAAAAAABtZGlyYXBwbAAAAAAAAAAAAAAAAC1pbHN0AAAAJal0b28AAAAdZGF0YQAAAAEAAAAATGF2ZjYwLjE2LjEwMA==",
		mdat: "AAAC+G1kYXQAAAJvBgX//2vcRem95tlIt5Ys2CDZI+7veDI2NCAtIGNvcmUgMTY0IHIzMTA4IDMxZTE5ZjkgLSBILjI2NC9NUEVHLTQgQVZDIGNvZGVjIC0gQ29weWxlZnQgMjAwMy0yMDIzIC0gaHR0cDovL3d3dy52aWRlb2xhbi5vcmcveDI2NC5odG1sIC0gb3B0aW9uczogY2FiYWM9MCByZWY9MyBkZWJsb2NrPTE6MDowIGFuYWx5c2U9MHgxOjB4MTExIG1lPWhleCBzdWJtZT03IHBzeT0xIHBzeV9yZD0xLjAwOjAuMDAgbWl4ZWRfcmVmPTEgbWVfcmFuZ2U9MTYgY2hyb21hX21lPTEgdHJlbGxpcz0xIDh4OGRjdD0wIGNxbT0wIGRlYWR6b25lPTIxLDExIGZhc3RfcHNraXA9MSBjaHJvbWFfcXBfb2Zmc2V0PS0yIHRocmVhZHM9MiBsb29rYWhlYWRfdGhyZWFkcz0xIHNsaWNlZF90aHJlYWRzPTAgbnI9MCBkZWNpbWF0ZT0xIGludGVybGFjZWQ9MCBibHVyYXlfY29tcGF0PTAgY29uc3RyYWluZWRfaW50cmE9MCBiZnJhbWVzPTAgd2VpZ2h0cD0wIGtleWludD0xMCBrZXlpbnRfbWluPTEgc2NlbmVjdXQ9NDAgaW50cmFfcmVmcmVzaD0wIHJjX2xvb2thaGVhZD0xMCByYz1jcmYgbWJ0cmVlPTEgY3JmPTIzLjAgcWNvbXA9MC42MCBxcG1pbj0wIHFwbWF4PTY5IHFwc3RlcD00IGlwX3JhdGlvPTEuNDAgYXE9MToxLjAwAIAAAAAfZYiED/EYoAAlRxwABGYjgACJPJycnXXXXXXXXXXXXgAAAAZBmjgf4RgAAAAGQZpUB/hGAAAABkGaYD/CMAAAAAZBmoA/wjAAAAAGQZqgP8IwAAAABkGawD/CMAAAAAZBmuA/wjAAAAAGQZsAO8IwAAAABkGbIDfCMA==",
		normalized: "AAAAkG1vb2YAAAAQbWZoZAAAAAAAAAABAAAAeHRyYWYAAAAcdGZoZAACADgAAAABAAAEAAAAApYBAQAAAAAAFHRmZHQBAAAAAAAAAAAAAAAAAABAdHJ1bgAAAgUAAAAKAAAAmAIAAAAAAAKWAAAACgAAAAoAAAAKAAAACgAAAAoAAAAKAAAACgAAAAoAAAAK",
		absolute: "AAAAmG1vb2YAAAAQbWZoZAAAAAAAAAABAAAAgHRyYWYAAAAkdGZoZAAAADkAAAABAAAAAAAAAwQAAAQAAAAClgEBAAAAAAAUdGZkdAEAAAAAAAAAAAAAAAAAAEB0cnVuAAACBQAAAAoAAACgAgAAAAAAApYAAAAKAAAACgAAAAoAAAAKAAAACgAAAAoAAAAKAAAACgAAAAo=",
		noTfdt: "AAAAfG1vb2YAAAAQbWZoZAAAAAAAAAABAAAAZHRyYWYAAAAcdGZoZAACADgAAAABAAAEAAAAApYBAQAAAAAAQHRydW4AAAIFAAAACgAAAIQCAAAAAAAClgAAAAoAAAAKAAAACgAAAAoAAAAKAAAACgAAAAoAAAAKAAAACg==",
		nvr: "AAAAhG1vb2YAAAAQbWZoZAAAAAAAAAABAAAAbHRyYWYAAAAkdGZoZAAAADkAAAABAAAAAAAAAwQAAAQAAAAClgEBAAAAAABAdHJ1bgAAAgUAAAAKAAAAjAIAAAAAAAKWAAAACgAAAAoAAAAKAAAACgAAAAoAAAAKAAAACgAAAAoAAAAK"
	},
	vp9: {
		codec: "vp09.00.10.08",
		init: "AAAAHGZ0eXBpc281AAACAGlzbzVpc282bXA0MQAAAuttb292AAAAbG12aGQAAAAAAAAAAAAAAAAAAAPoAAAAAAABAAABAAAAAAAAAAAAAAAAAQAAAAAAAAAAAAAAAAAAAAEAAAAAAAAAAAAAAAAAAEAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACAAAB7XRyYWsAAABcdGtoZAAAAAMAAAAAAAAAAAAAAAEAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAQAAAAAAAAAAAAAAAAAAAAEAAAAAAAAAAAAAAAAAAEAAAAAAQAAAAEAAAAAAAYltZGlhAAAAIG1kaGQAAAAAAAAAAAAAAAAAACgAAAAAAFXEAAAAAAAtaGRscgAAAAAAAAAAdmlkZQAAAAAAAAAAAAAAAFZpZGVvSGFuZGxlcgAAAAE0bWluZgAAABR2bWhkAAAAAQAAAAAAAAAAAAAAJGRpbmYAAAAcZHJlZgAAAAAAAAABAAAADHVybCAAAAABAAAA9HN0YmwAAACoc3RzZAAAAAAAAAABAAAAmHZwMDkAAAAAAAAAAQAAAAAAAAAAAAAAAAAAAAAAQABAAEgAAABIAAAAAAAAAAEYTGF2YzYwLjMxLjEwMiBsaWJ2cHgtdnA5AAAAAAAAAAAY//8AAAAUdnBjQwEAAAAACoICAgIAAAAAAApmaWVsAQAAAAAQcGFzcAAAAAEAAAABAAAAFGJ0cnQAAAAAAABOIAAATiAAAAAQc3R0cwAAAAAAAAAAAAAAEHN0c2MAAAAAAAAAAAAAABRzdHN6AAAAAAAAAAAAAAAAAAAAEHN0Y28AAAAAAAAAAAAAAChtdmV4AAAAIHRyZXgAAAAAAAAAAQAAAAEAAAAAAAAAAAAAAAAAAABidWR0YQAAAFptZXRhAAAAAAAAACFoZGxyAAAAAAAAAABtZGlyYXBwbAAAAAAAAAAAAAAAAC1pbHN0AAAAJal0b28AAAAdZGF0YQAAAAEAAAAATGF2ZjYwLjE2LjEwMA==",
		mdat: "AAAAuG1kYXSCSYNCAAPwA/YAOCQcGEIAADBgAAB4uf/+btv////RJ////Lkc/S6IAIYAQJKcAElAAAMgAABUcIYAQJKcAErAAAMgAABUcIYAQJKcAEnAAAMgAABUcIYAQJKcAEigAAMgAABUcIYAQJKcAEeAAAMgAABUcIYAQJKcAEbgAAMgAABUcIYAQJKcAEZAAAMgAABUcIYAQJKcAEXAAAMgAABUcIYAQJKcAEVAAAMgAABUcA==",
		normalized: "AAAAkG1vb2YAAAAQbWZoZAAAAAAAAAABAAAAeHRyYWYAAAAcdGZoZAACADgAAAABAAAEAAAAACkBAQAAAAAAFHRmZHQBAAAAAAAAAAAAAAAAAABAdHJ1bgAAAgUAAAAKAAAAmAIAAAAAAAApAAAADwAAAA8AAAAPAAAADwAAAA8AAAAPAAAADwAAAA8AAAAP",
		absolute: "AAAAmG1vb2YAAAAQbWZoZAAAAAAAAAABAAAAgHRyYWYAAAAkdGZoZAAAADkAAAABAAAAAAAAAwcAAAQAAAAAKQEBAAAAAAAUdGZkdAEAAAAAAAAAAAAAAAAAAEB0cnVuAAACBQAAAAoAAACgAgAAAAAAACkAAAAPAAAADwAAAA8AAAAPAAAADwAAAA8AAAAPAAAADwAAAA8=",
		noTfdt: "AAAAfG1vb2YAAAAQbWZoZAAAAAAAAAABAAAAZHRyYWYAAAAcdGZoZAACADgAAAABAAAEAAAAACkBAQAAAAAAQHRydW4AAAIFAAAACgAAAIQCAAAAAAAAKQAAAA8AAAAPAAAADwAAAA8AAAAPAAAADwAAAA8AAAAPAAAADw==",
		nvr: "AAAAhG1vb2YAAAAQbWZoZAAAAAAAAAABAAAAbHRyYWYAAAAkdGZoZAAAADkAAAABAAAAAAAAAwcAAAQAAAAAKQEBAAAAAABAdHJ1bgAAAgUAAAAKAAAAjAIAAAAAAAApAAAADwAAAA8AAAAPAAAADwAAAA8AAAAPAAAADwAAAA8AAAAP"
	}
}, He = [
	{
		shape: "normalized",
		label: "MSE-ready fragment"
	},
	{
		shape: "absolute",
		label: "absolute offsets"
	},
	{
		shape: "noTfdt",
		label: "no tfdt"
	},
	{
		shape: "nvr",
		label: "NVR shape (both)"
	}
];
function Ue(e) {
	let t = window[e];
	return typeof t == "function" ? t : void 0;
}
function We(e, t) {
	let n = Ue(e);
	if (n) try {
		return n.isTypeSupported(`video/mp4; codecs="${t}"`);
	} catch {
		return !1;
	}
}
function Ge(e) {
	for (let [t, n] of Object.entries(Ve)) if (We(e, n.codec)) return {
		name: t,
		sample: n
	};
}
var Ke = (e) => Uint8Array.from(atob(e), (e) => e.charCodeAt(0));
function qe(e, t) {
	let n = new Uint8Array(e.length + t.length);
	return n.set(e), n.set(t, e.length), n;
}
function Je(e, t) {
	return new Promise((n, r) => {
		let i = () => {
			e.removeEventListener("updateend", i), e.removeEventListener("error", a), n();
		}, a = () => {
			e.removeEventListener("updateend", i), e.removeEventListener("error", a), r(/* @__PURE__ */ Error("append error"));
		};
		e.addEventListener("updateend", i), e.addEventListener("error", a), e.appendBuffer(t);
	});
}
async function Ye(e, t, n, r = 5e3) {
	let i = Ue(e);
	if (!i) return "not available";
	let a = performance.now(), o = document.createElement("video");
	o.muted = !0, o.playsInline = !0, o.disableRemotePlayback = !0, o.style.cssText = "position:fixed;left:-10px;top:-10px;width:2px;height:2px;opacity:0", document.body.append(o);
	let s = new i(), c = URL.createObjectURL(s), l;
	try {
		let e = new Promise((e) => {
			l = setTimeout(() => {
				e(s.readyState === "open" ? "timed out" : "timed out (source never opened)");
			}, r), s.addEventListener("sourceopen", () => {
				(async () => {
					let i;
					try {
						i = s.addSourceBuffer(`video/mp4; codecs="${t.codec}"`);
					} catch (t) {
						e(`addSourceBuffer failed (${String(t)})`);
						return;
					}
					try {
						await Je(i, Ke(t.init)), await Je(i, qe(Ke(t[n]), Ke(t.mdat)));
					} catch {
						e("append error");
						return;
					}
					if (!i.buffered.length) e("appended, nothing buffered");
					else {
						try {
							s.endOfStream();
						} catch {}
						e(await Xe(o, r) ? `plays (${Math.round(performance.now() - a)} ms)` : "buffered, does not play");
					}
				})();
			}, { once: !0 });
		});
		return o.src = c, await e;
	} finally {
		clearTimeout(l), o.removeAttribute("src"), o.load(), o.remove(), URL.revokeObjectURL(c);
	}
}
function Xe(e, t) {
	return new Promise((n) => {
		let r = setTimeout(() => {
			n(e.currentTime > 0);
		}, t), i = () => {
			e.currentTime > .05 && (clearTimeout(r), e.removeEventListener("timeupdate", i), n(!0));
		};
		e.addEventListener("timeupdate", i), e.play().catch(() => void 0);
	});
}
//#endregion
//#region src/playback/check.ts
var Ze = "0.9.1", Qe = [
	"Desktop Chrome, LAN",
	"Desktop Chrome, Tailscale",
	"Desktop Chrome, Nabu Casa",
	"Mac Safari, LAN",
	"Mac Safari, Tailscale",
	"Mac Safari, Nabu Casa",
	"iPhone app, Wi-Fi (local)",
	"iPhone app, Tailscale",
	"iPhone app, Nabu Casa",
	"Other"
];
function $e(e) {
	return !/Tailscale|Nabu Casa/.test(e);
}
var et = [
	.5,
	1,
	2,
	4,
	8
], tt = 6e3, nt = 1e3, rt = 12e4, it = 6e4, at = 33554432, ot = 3e3, st = 3e5, ct = 1e4, lt = [
	-10,
	-5,
	3,
	8,
	15
], ut = 6e5, dt = 2e4, ft = 8388608, pt = 10, mt = 50, ht = 5e3, G = {
	spanMs: 3e4,
	ms: 1e4
}, gt = {
	spanMs: 3e5,
	ms: 5e3
}, _t = 2e3, vt = 2e4, yt = 5, bt = .37, xt = 300, St = 100, Ct = 1e3, wt = 2e3, Tt = 500, Et = 5e3, Dt = 8e3, Ot = 5e3, kt = 75e3, K = 1500, At = 3e5, jt = 15, Mt = 7, q = "reolink-viewer-check-running", Nt = class extends Error {}, J = (e) => new Promise((t) => setTimeout(t, e)), Pt = (e) => e.where.slice(0, 2).join(" ← "), Ft = (e) => {
	let t = xe(e.by);
	return e.thread ? `${t ?? "code of no integration"}, in another thread (${e.thread})` : t;
}, It = (e, t, n) => e !== void 0 && e >= t && n !== void 0, Lt = (e, t, n) => It(e, t, n) ? `${j(e ?? 0)} (slowed by ${n.who})` : V(e, t), Rt = (e) => e.time;
function zt(e, t, n) {
	return new Promise((r) => {
		let i = setTimeout(() => {
			e.removeEventListener(t, a), r(!1);
		}, n), a = () => {
			clearTimeout(i), r(!0);
		};
		e.addEventListener(t, a, { once: !0 });
	});
}
var Y = (e) => new Date(e).toLocaleTimeString(), Bt = class {
	_t;
	options;
	_onChange;
	id;
	lines = [];
	running = !1;
	_stopped = !1;
	_lastSave = 0;
	_saving = Promise.resolve();
	_long;
	_monthDays;
	_hdPlayed = !1;
	_summary = [];
	_plain = [];
	_busyNote;
	_busiest = 0;
	_busyRows = /* @__PURE__ */ new Set();
	_busiestBy;
	_rowName = "";
	_releaseBusy;
	timeScale = 1;
	constructor(e, t, n = () => void 0) {
		this._t = e, this.options = t, this._onChange = n, this.id = `${(/* @__PURE__ */ new Date()).toISOString().slice(0, 19)}-${Math.random().toString(36).slice(2, 6)}`;
	}
	get text() {
		return this.lines.join("\n");
	}
	stop() {
		this._stopped = !0;
	}
	async _row(e, t) {
		this._rowName = e;
		try {
			await t();
		} catch (t) {
			if (t instanceof Nt) throw t;
			let n = s(t).message;
			this._log(`${e}  FAILED: ${n}`), this._plain.push({
				grade: "problem",
				text: `The check's ${e} row could not finish: ${n}.`
			});
		}
	}
	async run() {
		this.running = !0, $t(this.id, this.options.setup);
		try {
			await this._header(), this._sd(), await this._stats(), await this._row("A", () => this._timelines()), await this._row("B", () => this._events()), await this._row("D", () => this._deep()), await this._row("C", () => this._advance()), await this._row("R", () => this._rates()), await this._row("S", () => this._scrub()), await this._row("K", () => this._keyFrames()), await this._row("F", () => this._serverPictures()), await this._row("P", () => this._drag()), await this._row("H", () => this._switchHd()), await this._row("L", () => this._link()), await this._row("MSE", () => this._capabilities()), this.options.soakMinutes > 0 && await this._row("Soak", () => this._soak()), await this._row("V", () => this._viewers());
			for (let e of w(this.inShort(!0))) this._log(e);
			this._log(""), this._log("Summary:");
			for (let e of this._summary) this._log(`- ${e}`);
		} catch (e) {
			this._log(e instanceof Nt ? "Stopped." : `Check failed: ${s(e).message}`);
		} finally {
			this._t.player?.pause(), this.running = !1, this._log(`Done at ${(/* @__PURE__ */ new Date()).toLocaleTimeString()}.`), await this._save(!0), en(this.id);
		}
		return this.text;
	}
	inShort(e = !this.running) {
		let t = [...this._plain], n = t.filter((e) => e.grade === "problem").length, r = t.filter((e) => e.grade === "slow").length, i = this._t.cameraName;
		return {
			headline: t.length ? `${e ? "" : "So far: "}${n ? `${C(n, "problem")} found with ${i}'s recordings on this device.` : r ? `${i}'s recordings play on this device, but ${C(r, "thing")} ${r === 1 ? "is" : "are"} slow.` : `${i}'s recordings play well on this device.`}` : e ? "Nothing was measured." : "Measuring…",
			findings: t
		};
	}
	_log(e) {
		this.lines.push(e), this._onChange(), performance.now() - this._lastSave > ct && this._save(!1);
	}
	_save(e) {
		return this._lastSave = performance.now(), this._saving = this._saving.then(() => this._t.hass.callWS({
			type: "reolink_viewer/playback/check_report",
			report_id: this.id,
			setup: this.options.setup,
			text: this.text,
			done: e
		})).then(() => void 0).catch(() => void 0), this._saving;
	}
	_checkStopped() {
		if (this._stopped) throw new Nt();
	}
	async _wait(e, t) {
		let n = performance.now() + t;
		for (; performance.now() < n;) {
			if (this._checkStopped(), e()) return !0;
			await J(100);
		}
		return e();
	}
	async _pause(e) {
		let t = performance.now() + e;
		for (; performance.now() < t;) this._checkStopped(), await J(Math.min(250, t - performance.now()));
	}
	async _header() {
		let e = this._t, t = navigator.connection;
		this._log(`Reolink Viewer playback check v${Ze} · ${this.options.setup} · ${e.cameraName} · ${(/* @__PURE__ */ new Date()).toLocaleString()}`), this._log(`Browser: ${A(navigator.userAgent)} · page ${u(location.hostname)} over ${location.protocol.replace(":", "")} · screen ${screen.width}×${screen.height} @${window.devicePixelRatio}x` + (t?.effectiveType ? ` · network ${t.effectiveType}, ${t.downlink ?? "?"} Mbit/s (browser estimate)` : ""));
		let n = performance.getEntriesByType("navigation")[0];
		this._log(`User agent: ${navigator.userAgent}`), this._log(`Connection: page loaded over ${n?.nextHopProtocol || "? (from the app's cache)"}; each video request line gives its own (h2/h3 share one connection; http/1.1 allows 6 at once)`), this._log(`Player: ${e.mode} · file player delivery: ${e.progressive ? "progressive" : "whole file first (WebKit)"}`), this._summary.push(`Player: ${e.mode}`);
		let r = await e.hass.callWS({ type: "reolink_viewer/devices" }).catch(() => void 0), i = h(r, m);
		this._log(`Reolink Viewer: this page ${m}, Home Assistant ${r ? r.version ?? "older than 0.61.1" : "not read"}` + (i ? ` · NOT THE SAME: ${i.advice ?? ""}` : "")), i && this._plain.push({
			grade: "problem",
			text: i.text,
			...i.advice ? { advice: i.advice } : {}
		}), await this._wait(() => !!e.day && !e.loading, 3e4);
	}
	async _recordingDays() {
		if (this._monthDays) return this._monthDays;
		let e = this._t, t = e.monthDays;
		try {
			let n = await p(e.hass, e.deviceId, Number(e.today.slice(0, 4)), Number(e.today.slice(5, 7)));
			t = /* @__PURE__ */ new Set([...n.days, ...e.monthDays]);
		} catch {}
		return this._monthDays = t, t;
	}
	async _loadDay(e) {
		let t = this._t, n = t.metrics.timelineMs;
		return t.selectDate(e), await this._wait(() => !t.loading && t.day?.date === e && t.metrics.timelineMs !== n, 6e4), t.metrics;
	}
	async _timelines() {
		let e = this._t, t = e.today;
		e.date !== t && await this._loadDay(t);
		let n = e.metrics;
		this._log(`A1 Time to timeline, today (as the tab opened): ${j(n.timelineMs)} (server: ${Q(n.timelineServer)})${Qt(e.day)}`);
		let r = Number(t.slice(8, 10)), i = [...await this._recordingDays()].filter((e) => e < r).sort((e, t) => t - e), a = i.at(Math.min(2, i.length - 1));
		if (a === void 0) {
			this._log("A2/A3 skipped: no earlier recording day this month"), this._summary.push(`Timeline: today ${V(n.timelineMs, 1e3)}`), this._plain.push(n.timelineMs === void 0 ? {
				grade: "problem",
				text: "Today's recordings did not load."
			} : {
				grade: b(n.timelineMs, 1e3, 3e3),
				text: `Today's recordings appear on the timeline in ${y(n.timelineMs)}.`
			});
			return;
		}
		let o = `${t.slice(0, 8)}${String(a).padStart(2, "0")}`, s = await this._loadDay(o);
		this._log(`A2 Time to timeline, ${o}: ${j(s.timelineMs)} (server: ${Q(s.timelineServer)})${Qt(e.day)}`), await this._loadDay(t);
		let c = await this._loadDay(o);
		this._log(`A3 Time to timeline, ${o} again: ${j(c.timelineMs)} (server: ${Q(c.timelineServer)})${Qt(e.day)}`);
		let l = await this._loadDay(t);
		this._log(`A4 Time to timeline, today again: ${j(l.timelineMs)} (server: ${Q(l.timelineServer)})${Qt(e.day)}`);
		let u = s.timelineServer?.cache === "fresh", d = [
			b(n.timelineMs, 1e3, 3e3),
			b(s.timelineMs, u ? 3e3 : 1e3, u ? 6e3 : 3e3),
			b(c.timelineMs, 1e3, 3e3)
		];
		this._plain.push(n.timelineMs === void 0 || s.timelineMs === void 0 || c.timelineMs === void 0 ? {
			grade: "problem",
			text: "The timeline of recordings did not always load."
		} : {
			grade: x(d),
			text: `Recordings appear on the timeline in ${y(n.timelineMs)} for today; an earlier day takes ${y(s.timelineMs)} the first time and ${y(c.timelineMs)} after that.`
		}), this._summary.push(`Timeline: today ${V(n.timelineMs, 1e3)}, past day first ${V(s.timelineMs, u ? 3e3 : 1e3)} (${u ? "cold, < 3 s" : "cached, < 1 s"}), again ${V(c.timelineMs, 1e3)}`);
	}
	async _play(e) {
		let t = this._t;
		performance.clearResourceTimings(), performance.setResourceTimingBufferSize(1e3);
		let n = performance.now(), r = Yt(t.player, n), i = t.playing;
		await t.playAt(e, n);
		let a = t.playing === i ? void 0 : t.playing?.cache, o = await this._wait(() => t.metrics.firstFrameMs !== void 0 || !!t.playFailure, 12e4);
		r.stop();
		let s = t.metrics, { text: c, heldMs: l, slowed: u } = await this._busy({
			began: n,
			firstMs: s.firstFrameMs
		}), d = t.player?.time, f = d === void 0 ? void 0 : d - e, p = f === void 0 || Math.abs(f) <= 2e3 ? "" : ` · STARTED AT ${Y(d ?? 0)}, ${N(Math.abs(f))} ${f < 0 ? "before" : "after"} the time asked`, m = t.playing?.file ? ` · ${t.playing.file} file` : "", h = t.player?.mseStats?.atSource, g = h ? ` · from ${ce(h)}` : "", _ = a === void 0 ? void 0 : t.playing?.timing?.total_ms, v = `first frame ${o && !t.playFailure ? j(s.firstFrameMs) : "none"} [URL ${j(s.urlMs)}${_ === void 0 ? "" : ` (server ${j(_)})`} · metadata ${j(r.seen.loadedmetadata)} · seeked ${j(r.seen.seeked)} · playing ${j(r.seen.playing)}] ${s.delivery ?? "?"}${m}${g} · ${s.stream ?? "?"} ${s.codec ?? ""}${p}${t.playFailure ? ` FAILED: ${t.playFailure}` : ""}` + (l !== void 0 && l >= Tt ? ` · HOME ASSISTANT HELD UP ${j(l)}${u ? ` (by ${u.who})` : ""}` : "");
		return {
			ok: o && !t.playFailure && !p,
			line: v,
			served: h,
			began: n,
			source: t.playing?.base ?? t.playing?.url,
			held: a,
			busy: c,
			slowed: u
		};
	}
	async _events() {
		let e = this._t, t = e.day, n = t?.events_error;
		if (t && n) {
			let r;
			try {
				r = await f(e.hass, e.deviceId, t.date);
			} catch {
				r = void 0;
			}
			if (!r || r.events_error) {
				let e = r?.events_error ?? n;
				this._log(`B  skipped: today's event search failed (${n}), and again when asked once more (${e})`), this._summary.push(`Events: today's event search failed (${e})`), this._plain.push({
					grade: "problem",
					text: `Today's events could not be listed: the camera's event search failed (${e}), so the timeline shows no events for today.`,
					advice: "The timeline searches again by itself; if today's events stay missing, run the check again and include the details below in a report."
				});
				return;
			}
			t = r, this._log(`B  today's event search had failed (${n}); asked once more, it found ${C(t.events.length, "event")} (server: ${Q(t.timing)})`), this._plain.push({
				grade: "note",
				text: `Today's event search failed at first (${n}); asked again, it found ${C(t.events.length, "event")}.`
			});
		}
		let r = (t?.events ?? []).slice(-3).reverse();
		if (!t || !r.length) {
			this._log("B  skipped: no events today"), this._plain.push({
				grade: "note",
				text: "There were no events today to try opening."
			});
			return;
		}
		let i = [], a = [], o = [], s;
		for (let n of r) {
			let r = t.segments.find((e) => n.start >= e.start && n.start < e.end), c = r ? `${N(n.start - r.start)} into a ${N(r.end - r.start)} recording` : "no recording", l = await this._play(n.start);
			l.ok && e.metrics.firstFrameMs !== void 0 && (i.push(`${Lt(e.metrics.firstFrameMs, 2e3, l.slowed)}${l.held?.complete === !1 ? " (not cached)" : ""}`), It(e.metrics.firstFrameMs, 2e3, l.slowed) ? (o.push(e.metrics.firstFrameMs), s = l.slowed) : a.push(e.metrics.firstFrameMs)), this._log(`B  ${n.types.join("+")} at ${Y(n.start)} (${c}): ${l.line}`), await J(300), this._log(`     ${Xt(l.began, l.source)}`), this._log(`     ${l.busy}`), r && this._log(`     ${await this._fillReport()}`), await this._pause(1500);
		}
		this._summary.push(`Events → first frame (sub): ${i.join(", ") || "none played"}`);
		let c = S(a), l = a.length + o.length, u = l < r.length ? `; ${String(r.length - l)} of ${C(r.length, "event")} did not play` : "", d = S(o);
		this._plain.push(c === void 0 && (d === void 0 || !s) ? {
			grade: "problem",
			text: "Events would not play.",
			advice: "Run the check again; if it happens again, include the details below in a report."
		} : c === void 0 && d !== void 0 && s ? {
			grade: "note",
			text: `Opening an event starts its video in ${o.length > 1 ? "about " : ""}${y(d)}, but ${s.who} held Home Assistant up meanwhile (not judged)${u}.`
		} : {
			grade: b(c ?? 0, 2e3, 4e3),
			text: `Opening an event starts its video in ${a.length > 1 ? "about " : ""}${y(c ?? 0)}${u}` + (s ? ` (not counting ${C(o.length, "start")} ${s.who} held Home Assistant up during)` : "") + "."
		});
	}
	async _peek(e, t) {
		let n = this._t;
		try {
			return await n.hass.callWS({
				type: "reolink_viewer/playback/peek",
				device_id: n.deviceId,
				date: e,
				segment_id: t,
				stream: "sub"
			});
		} catch {
			return;
		}
	}
	async _fillReport(e, t = 90) {
		let n = this._t.playing, r = e?.token ?? a(n?.base ?? n?.url ?? "");
		if (!r) return "server: nothing played";
		let o = e ? e.plain : n?.file === "plain", s = null;
		for (let e = 0; e < t; e += 1) {
			try {
				s = (await i(this._t.hass, r)).cache;
			} catch {
				s = null;
			}
			if (!s || s.error || s.complete && (!o || s.flat !== void 0) || typeof s.stopped_ms == "number") break;
			await this._pause(1e3);
		}
		if (!s) return "server: not cached (or its URL expired)";
		let c = [s.cache === "disk" ? "from disk" : `fill (${Ht(s.priority)})`];
		for (let [e, t] of [
			["wait_ms", "queue"],
			["headers_ms", "NVR headers"],
			["ttfb_ms", "NVR first byte"],
			["fill_ms", "download"]
		]) typeof s[e] == "number" && c.push(`${t} ${j(s[e])}`);
		typeof s.mbit_s == "number" && c.push(`${s.mbit_s} Mbit/s`), c.push(M(s.bytes)), typeof s.stopped_ms == "number" && c.push(`stopped at ${N(s.stopped_ms)} (the cut has the rest)`), typeof s.yields == "number" && c.push(`gave its slot to the cut ${String(s.yields)}×`), typeof s.cut_offset_ms == "number" && c.push(`cut ${s.cut_offset_ms >= 0 ? "+" : ""}${String(Math.round(s.cut_offset_ms))} ms from the copy`), s.indexed !== void 0 && c.push(`index ${Ht(s.indexed)}`), (o || s.flat !== void 0) && c.push(`plain MP4 ${s.flat === void 0 ? "not yet" : Ht(s.flat)}`), typeof s.flat_ms == "number" && c.push(`rewrite ${j(s.flat_ms)}`), typeof s.flat_moov_bytes == "number" && c.push(`moov ${M(s.flat_moov_bytes)}`), s.error && c.push(`error ${s.error}`), typeof s.cut_error == "string" && c.push(`cut not used: ${s.cut_error}`);
		let l = s.cut;
		return `server: ${c.join(", ")}${l ? ` | ${le(l)}` : ""}`;
	}
	async _findLong() {
		let e = this._t, t = e.today, n = Number(t.slice(8, 10)), r = [t, ...[...await this._recordingDays()].filter((e) => e < n).sort((e, t) => t - e).slice(0, Mt).map((e) => `${t.slice(0, 8)}${String(e).padStart(2, "0")}`)], i = 0, a;
		for (let t of r) {
			let n;
			try {
				n = t === e.date && e.day ? e.day : await f(e.hass, e.deviceId, t);
			} catch {
				continue;
			}
			for (let e of ne(n.segments, n.now)) {
				if (i >= jt) return a;
				i += 1;
				let r = await this._peek(t, e.id);
				if (r && !r.cache) return {
					date: t,
					day: n,
					segment: e,
					cached: !1
				};
				r?.cache?.complete && !a && (a = {
					date: t,
					day: n,
					segment: e,
					cached: !0
				});
			}
		}
		return a;
	}
	_sd() {
		let e = this._t;
		e.stream !== "sub" && (e.player?.pause(), e.setStream("sub"), this._log("The tab was on HD: switched to SD for the check (H checks HD)."));
	}
	async _deep() {
		let e = this._t, t = await this._findLong();
		if (this._long = t, !t) {
			this._log("D  skipped: no recording of 20 min or more in the last 7 days (events-only camera?)");
			return;
		}
		e.date !== t.date && await this._loadDay(t.date);
		let n = t.segment, r = N(n.end - n.start), i = (e) => `${N(e.time - n.start)} into a ${r} recording of ${t.date}` + (e.event ? ` (event ${e.event.types.join("+")} at ${Y(e.event.start)})` : " (no event there: a point)"), a, o, s;
		if (t.cached) this._log("D1 skipped: every long recording looked at is cached already (try again after other recordings were viewed)");
		else {
			let r = te(n, t.day.events, .5, .95, .75), c = await this._play(r.time), l = c.held;
			c.ok && l?.complete === !1 && (a = e.metrics.firstFrameMs, o = c.served, s = c.slowed);
			let u = l?.complete ? "Not cached when chosen, but on disk when played (not counted)" : l?.bytes ? `Not cached (${M(l.bytes)} already fetched when played)` : "Not cached";
			this._log(`D1 ${u}, ${i(r)}: ${c.line}`), await J(300), this._log(`     ${Xt(c.began, c.source)}`), this._log(`     ${c.busy}`), this._log(`     ${await this._fillReport()}`), this._log(`     ${ue((await this._stats())?.vod.baichuan)}`);
		}
		await this._pause(1500);
		let c = te(n, t.day.events, .1, .45, .4), l = await this._play(c.time), u = l.held?.complete === !1, d = l.ok && !u ? e.metrics.firstFrameMs : void 0, f = t.cached ? "Cached when chosen, but not on disk when played" : "Still being copied when played";
		this._log(`D2 ${u ? `${f} (not counted)` : "Cached"}, ${i(c)}: ${l.line}`), await J(300), this._log(`     ${Xt(l.began, l.source)}`);
		let p = (e) => It(a, 2e3, e) ? ` (slowed by ${e.who})` : "";
		this._summary.push(`Deep start (sub, ${r} recording): not cached ${a === void 0 ? "not measured" : `${j(a)}${o ? ` from ${ce(o)}` : ""}${p(s)}`}, cached ${Lt(d, 2e3, l.slowed)}`);
		let m = a === void 0 ? "." : `; the first time, ${y(a)}, while the recorder sends it over${p(s)}.`, h = d === void 0 ? void 0 : b(d, 2e3, 4e3);
		this._plain.push(d === void 0 ? l.ok ? {
			grade: "fine",
			text: `Jumping into the middle of a long recording starts in ${y(e.metrics.firstFrameMs ?? 0)} (not judged: its copy was still being made).`
		} : {
			grade: "problem",
			text: "Jumping into the middle of a long recording did not play."
		} : It(d, 2e3, l.slowed) ? {
			grade: "note",
			text: `Jumping into the middle of a long recording starts in ${y(d)}, but ${l.slowed.who} held Home Assistant up ${y(l.slowed.heldMs)} meanwhile (not judged)${m}`
		} : {
			grade: h ?? "good",
			text: `Jumping into the middle of a long recording starts in ${y(d)}${m}`
		});
	}
	async _advance() {
		let e = this._t, t = P(e.day?.segments ?? []);
		!t.length && e.date !== e.today && (await this._loadDay(e.today), t = P(e.day?.segments ?? []));
		let n = this._long, r = (n && n.date === e.day?.date ? t.find(([e]) => e.id === n.segment.id) : void 0) ?? t.at(0);
		if (!r) {
			this._log(`C  skipped: no two touching recordings on ${e.date}`);
			return;
		}
		let [i, a] = r, o = [], s = e.player, c = () => o.push("advanced"), l = () => o.push("ended"), u = 0, d = () => u += 1;
		s?.addEventListener("rv-advanced", c), s?.addEventListener("rv-ended", l), s?.addEventListener("rv-nudged", d);
		try {
			await e.playAt(Math.max(i.start, i.end - 8e3), performance.now()), await this._wait(() => e.metrics.firstFrameMs !== void 0 || !!e.playFailure, 12e4);
			let t = await this._wait(() => e.player?.current?.segmentId === a.id && o.length > 0, 45e3);
			t && !o.includes("advanced") && await this._wait(() => e.metrics.firstFrameMs !== void 0 || !!e.playFailure, 6e4);
			let n = e.player, r;
			r = t ? o.includes("advanced") ? `yes (preloaded) · gap ${j(e.metrics.gapMs)}` : `yes, by reloading (the next file was not preloaded) · first frame ${j(e.metrics.firstFrameMs)}` : `no: on ${n?.current?.segmentId === i.id ? "the first" : n?.current ? "another" : "no"} recording at ${n?.time === void 0 ? "?" : Y(n.time)}, ${n?.paused ? "paused" : "playing"}, next ${n?.preloaded ? "preloaded" : "not preloaded"}, events [${o.join(", ")}]`, u && (r += ` · it stood still and was nudged on ${String(u)}×`), this._log(`C  Moved on by itself at ${Y(i.end)} (from a ${N(i.end - i.start)} recording): ${r}` + (e.playFailure ? ` FAILED: ${e.playFailure}` : "")), t || this._log(`     ${qt(e.player)}`), this._summary.push(`Auto-advance: ${t && o.includes("advanced") ? `gap ${j(e.metrics.gapMs)}` : r}`);
			let s = e.metrics.gapMs ?? 0;
			this._plain.push(t ? o.includes("advanced") ? {
				grade: s < 500 ? "good" : s < 2e3 ? "fine" : "slow",
				text: `It plays straight on from one recording to the next${s < 100 ? ", without a noticeable pause" : `, with a pause of ${y(s)}`}.`
			} : {
				grade: "fine",
				text: `It moves on to the next recording by itself, after ${y(e.metrics.firstFrameMs ?? 0)} to load it.`
			} : {
				grade: "problem",
				text: "It did not move on to the next recording by itself.",
				advice: "Press Next, or tap the timeline, to carry on."
			});
		} finally {
			s?.removeEventListener("rv-advanced", c), s?.removeEventListener("rv-ended", l), s?.removeEventListener("rv-nudged", d);
		}
	}
	async _rates() {
		let e = this._t, t = e.day?.segments ?? [], n = this._long, r = n && n.date === e.day?.date ? n.segment : [...t].sort((e, t) => t.end - t.start - (e.end - e.start)).at(0), i = "";
		if (!r || r.end - r.start < rt) {
			let t = await this._rateRecording();
			if (t) {
				let n = r ? `${e.date}'s longest is ${N(r.end - r.start)}` : `${e.date} has none`;
				t.date !== e.date && await this._loadDay(t.date), r = t.segment, i = ` on ${t.date} (${n})`;
			}
		}
		if (!r) {
			this._log("R  skipped: no recording on this day");
			return;
		}
		let a = await this._play(r.start + (r.end - r.start) * .05);
		if (!a.ok) {
			this._log(`R  skipped: the recording did not play (${a.line})`);
			return;
		}
		this._log(`R  Playback rates, ${N(r.end - r.start)} recording${i}, ${tt / 1e3} s each (sub stream):`);
		let o = [];
		try {
			for (let t of et) {
				let n = Z(e.player);
				if (!n) break;
				let r = await this._measureRate(n, t);
				if (o.push(r), r.ended) break;
			}
		} finally {
			let t = Z(e.player);
			t && (t.playbackRate = 1);
		}
		let s = F(o);
		for (let e of o) this._log(`     ${re(e, s)}`);
		this._summary.push(`Rates: ${o.map((e) => `${e.rate}× ${e.focused ? e.ended ? "– (the recording ran out)" : ae(e, s) ? "✓" : "✗" : "– (not in front)"}`).join(" ") || "not measured"} (smooth = ${z})`), this._plain.push(...ie(o));
	}
	async _rateRecording() {
		let e = this._t, t = e.today, n = Number(t.slice(8, 10)), r = [
			e.date,
			t,
			...[...await this._recordingDays()].filter((e) => e < n).sort((e, t) => t - e).slice(0, Mt).map((e) => `${t.slice(0, 8)}${String(e).padStart(2, "0")}`)
		].filter((e, t, n) => n.indexOf(e) === t);
		for (let t of r) {
			this._checkStopped();
			let n;
			try {
				n = t === e.date && e.day ? e.day : await f(e.hass, e.deviceId, t);
			} catch {
				continue;
			}
			let r = n.segments.filter((e) => e.end - e.start >= rt && n.now - e.end > 6e4).sort((e, t) => t.end - t.start - (e.end - e.start)).at(0);
			if (r) return {
				date: t,
				segment: r
			};
		}
	}
	async _scrub() {
		let e = this._t.player, t = e?.current, n = Z(e);
		if (!e || !t || !n || e.time === void 0) {
			this._log("S  skipped: nothing playing");
			return;
		}
		await this._pause(3e3);
		let r = Rt(e) ?? t.start, i = [], a = [], o = 0;
		for (let s of lt) {
			let c = r + s * 1e3;
			if (c < t.start || c > t.end) continue;
			let l = performance.now(), u = zt(n, "seeked", 3e3);
			e.preview(c) ? await u && (i.push(performance.now() - l), o = Math.max(o, Math.abs((Rt(e) ?? c) - c))) : a.push(s);
		}
		let s = r + ut, c = s < t.end ? ` · ${N(ut)} ahead: ${e.preview(s) ? "buffered, shown" : "not buffered (the thumbnail shows instead)"}` : "", l = i.length + a.length, u = i.length ? [...i].sort((e, t) => e - t)[Math.floor(i.length / 2)] : void 0;
		this._log(`S  Scrub preview (frames from the buffer while dragging): ${i.length} of ${l} points shown` + (u === void 0 ? "" : `, median ${j(u)}, each within ${(o / 1e3).toFixed(2)} s of its point`) + (a.length ? ` · not buffered: ${a.map((e) => `${e > 0 ? "+" : ""}${e} s`).join(", ")}` : "") + c), this._summary.push(`Scrub: ${i.length} of ${l} points in the buffer shown${u === void 0 ? "" : ` (median ${j(u)})`}`), l && this._plain.push(i.length === l ? {
			grade: b(u, 500, 1500),
			text: `Dragging along the timeline shows the video at once (in about ${y(u ?? 0)}).`
		} : {
			grade: "fine",
			text: `Dragging along the timeline shows the video at ${String(i.length)} of ${String(l)} points; elsewhere a thumbnail shows instead.`
		}), e.resume();
	}
	async _keyFrames() {
		let e = await this._keyLine("SD");
		this._log(`K  ${e.text}`), this._summary.push(`Key frames: ${e.short}`);
	}
	async _serverPictures() {
		let e = this._t, t = de(e.day?.segments ?? [], pt);
		if (!t.length) {
			this._log("F  skipped: no recording on this day");
			return;
		}
		let n;
		try {
			let { url: t } = await c(e.hass, e.deviceId, e.date);
			n = new Be(new WebSocket(l(t, location.href))), await n.ready();
		} catch (e) {
			this._log(`F  the scrub session did not open: ${s(e).message}`), this._summary.push("Pictures from the server: the session did not open");
			return;
		}
		try {
			let r = [], i = await this._askPass(n, t, r), a = await this._askPass(n, t, []), o = await this._decodePictures(r), s = r.map((e) => (e.at - e.time) / 1e3), c = s.length ? ` · each ${Math.min(...s).toFixed(1)} to ${Math.max(...s).toFixed(1)} s before its moment` : "";
			this._log(`F  Pictures from the server (scrub, ${String(t.length)} moments over the day): first ${pe(i)} · again ${pe(a)}${c}${o}`);
			let l = e.day?.segments ?? [];
			(i.missedAt ?? []).forEach((e, t) => {
				this._log(`   no picture at ${Y(e)}, ${fe(l, e)}: ${i.missed[t] ?? "?"}`);
			}), this._summary.push(`Pictures from the server: first ${pe(i)}; again ${pe(a)}`);
		} finally {
			n.close();
		}
	}
	async _drag() {
		let e = this._t, t = e.scrubView, n = e.day;
		if (!t || !e.timeline || !e.player || !n?.segments.length) {
			this._log("P  skipped: no timeline or recording on screen");
			return;
		}
		let r = t.path, i = `painted with ${r.how}${r.why ? ` (${r.why})` : ""}`;
		if (r.how === "none") {
			this._log(`P  Pictures while dragging: not here (${r.why ?? "no way to paint"})`), this._summary.push("Dragging: no pictures in this browser"), this._plain.push({
				grade: "problem",
				text: "Dragging along the timeline cannot show pictures in this browser: it has neither WebCodecs nor MSE."
			});
			return;
		}
		let a = (await this._stats())?.vod.baichuan?.logins, o = await this._dragBuffered(), { stretch: s, other: c, cached: l } = await this._dragStretch();
		if (!s) {
			this._log("P  skipped: no recording to drag over on this day");
			return;
		}
		let u = this.timeScale, d = s.end - s.start, f = Math.min(G.spanMs, Math.max(5e3, (d - 15e3) / 2)), p = s.start + Math.min(5e3, d / 10), m = e.player.current !== void 0, h = await this._dragPass(p, f, G.ms * u), g = e.hover?.bare === !0, _ = Z(e.player)?.paused !== !1, v = await this._dragPass(p, f, G.ms * u), x = p + f + ht, S = c ? await this._dragBeside(c, x, f) : void 0, w = x + f, T = ye(n.segments, w, w + gt.spanMs), E = await this._dragPass(w, T - w, gt.ms * u), D = await this._dragRelease(E.rest), ee = (await this._stats())?.vod.baichuan?.logins, O = a !== void 0 && ee !== void 0 ? ee - a : void 0, k = he(h), A = he(v), M = he(E), te = l ? St : xt, ne = this._dragGrade(k, te), P = this._dragGrade(A, St), F = ge(M), I = S?.pass ? he(S.pass) : void 0, L = S?.played ? S.played.longestStallMs < Ct : void 0, R = (e) => e === void 0 ? "" : e ? " ✓" : " ✗", re = (e) => e === "good" || e === "fine";
		this._log(`P  Pictures while dragging (Phase 10): ${i} · over ${Y(p)}, a recording ${l ? "already cached" : "not cached"}` + (e.scrub?.unavailable ? " · THE SCRUB SESSION DID NOT OPEN" : "")), this._log(`   slow (${N(f)} of recording in ${N(G.ms)}): ${_e(k, h)}${R(re(ne))}`), m && this._log(`   this tab's video while dragging: ${_ ? "paused" : "PLAYED ON"}${R(_)}`), this._log(`   again over the same stretch: ${_e(A, v)}${R(re(P))}`), this._log(`   ${this._besideText(S, I)}${R(L)}`), S?.server && this._log(`     the viewer's ${S.server}`), this._log(`   fast (${((e) => `${(e / 6e4).toFixed(1)} min`)(T - w)} in ${N(gt.ms)}): ${_e(M, E)}${R(F)}`), this._log(`   release: ${D.text}${R(D.ok)}`);
		for (let e of D.detail ?? []) this._log(`     ${e}`);
		if (D.firstMs !== void 0 || D.detail) {
			let t = e.metrics, n = e.player.mseStats?.atSource, r = t.urlMs ? e.playing?.timing?.total_ms : void 0;
			this._log(`     [URL ${j(t.urlMs)}${r === void 0 ? "" : ` (server ${j(r)})`}] ${t.delivery ?? "?"}${n ? ` · from ${ce(n)}` : ""} · ${t.stream ?? "?"} ${t.codec ?? ""}`), this._releaseBusy && this._log(`     ${this._releaseBusy}`), this._log(`     ${await this._fillReport()}`);
		}
		this._log(`   over what the video has buffered: ${o.text}${R(o.ok)}`), this._log(`   hovering while dragging: ${g ? "the time alone, no thumbnail" : "a thumbnail was fetched"}${R(g)}`), O !== void 0 && this._log(`   the NVR: ${C(O, "more login")} while dragging${R(O <= 1)}`);
		let z = (e) => e.gapMs === void 0 ? "–" : y(e.gapMs);
		if (this._summary.push(`Dragging (${r.how}): slow ${String(k.pictures)} pictures every ${z(k)}; again every ${z(A)}; ` + (I && S?.played ? `beside another viewer every ${z(I)}, its longest stall ${N(S.played.longestStallMs)}; ` : "") + `fast ${F ? "caught up" : "did not catch up"}; release ${D.ok ? "held the picture" : "NOT CLEAN"}`), this._plain.push({
			grade: "note",
			text: r.how === "WebCodecs" ? "While dragging, pictures are decoded with WebCodecs." : `While dragging, pictures are played through MSE: ${r.why ?? ""}.`
		}), this._plain.push(k.pictures ? {
			grade: ne,
			text: `Dragging over a recording ${l ? "already cached" : "not cached yet"} shows a new picture every ${z(k)}, ${String(k.onTime)} of ${String(k.pictures)} within the camera's key-frame interval of their moment.`
		} : {
			grade: "problem",
			text: `Dragging over a recording showed no picture (${String(h.asked)} asked, ${String(h.missed)} missed)` + (h.paintFailure ? `: the pictures came, but this browser could not show them (${h.paintFailure}).` : ".")
		}), A.pictures && this._plain.push({
			grade: P,
			text: `Dragging over the same stretch again shows a new picture every ${z(A)}.`
		}), this._plain.push({
			grade: F ? "good" : "slow",
			text: F ? `A fast drag catches up when the pointer stops (the last picture ${y(M.restMs ?? 0)} from it).` : "A fast drag did not catch up with the pointer when it stopped."
		}), this._plain.push({
			grade: D.ok ? b(D.firstMs, 1e3, 2500) : "problem",
			text: D.plain
		}), o.ok !== void 0 && this._plain.push({
			grade: o.ok ? "good" : "problem",
			text: o.ok ? "Over what the video has loaded, the video itself shows the moment." : "Over what the video has loaded, the server was asked anyway."
		}), m && !_ && this._plain.push({
			grade: "problem",
			text: "The video played on while dragging (a drag pauses it)."
		}), S?.played) {
			let e = I?.pictures ? ` (a new picture every ${z(I)} meanwhile)` : "";
			this._plain.push({
				grade: L ? "good" : "problem",
				text: L ? `Another viewer of this camera played on while dragging${e}.` : `Another viewer of this camera stalled ${y(S.played.longestStallMs)} while dragging${e}.`
			});
		}
		O !== void 0 && O > 1 && this._plain.push({
			grade: "problem",
			text: `Dragging logged in to the NVR ${String(O)} more times (at most 1 expected).`
		});
	}
	_dragGrade(e, t) {
		return e.pictures ? x([b(e.gapMs, t, t * 2), e.onTime >= e.pictures * .8 ? "good" : "slow"]) : "problem";
	}
	async _dragPass(e, t, n) {
		let r = this._t, i = r.timeline, a = r.scrubView;
		if (!i || !a) return {
			movedMs: 0,
			rest: e,
			paints: [],
			asked: 0,
			missed: 0
		};
		let o = r.scrub?.counts, s = [], c = e, l = performance.now(), u = (e) => {
			let t = e.detail;
			s.push({
				wall: performance.now() - l,
				pointer: c,
				time: t.time,
				at: t.at,
				source: t.source,
				...t.interval === void 0 ? {} : { interval: t.interval }
			});
		};
		a.addEventListener("rv-scrub-painted", u);
		let d = Math.max(1, Math.round(n / (mt * this.timeScale))), f = i.clientWidth / 2, p;
		try {
			for (let r = 0; r <= d; r += 1) this._checkStopped(), c = e + t * r / d + bt, i.dispatchEvent(new CustomEvent("rv-scrub", { detail: { time: c } })), r % yt === 0 && i.dispatchEvent(new CustomEvent("rv-hover", { detail: {
				time: c,
				x: f
			} })), await J(n / d);
			p = performance.now() - l, await this._pause(_t * this.timeScale);
		} finally {
			a.removeEventListener("rv-scrub-painted", u);
		}
		let m = r.scrub?.counts, h = (m?.asked ?? 0) - (o?.asked ?? 0), g = (m?.missed ?? 0) - (o?.missed ?? 0), _ = r.metrics.scrub?.last, v = !s.length && h > g ? a.paintFailure : void 0;
		return {
			movedMs: p,
			rest: c,
			paints: s,
			asked: h,
			missed: g,
			...g && !s.length && _ ? { lastMiss: _ } : {},
			...v ? { paintFailure: v } : {}
		};
	}
	async _dragBeside(e, t, n) {
		let r = this._t.openViewer(), i = e;
		try {
			let a;
			try {
				a = await r.playAt(e.start + (e.end - e.start) * .6);
			} catch (e) {
				return {
					startMs: void 0,
					source: r.source,
					recording: i,
					why: s(e).message,
					...await this._viewerServer(r)
				};
			}
			if (a === void 0) return {
				startMs: a,
				source: r.source,
				recording: i,
				...await this._viewerServer(r)
			};
			let o = ve(() => r.position), c = await this._dragPass(t, n, G.ms * this.timeScale), l = o.stop(), u = a > wt ? await this._viewerServer(r) : {};
			return {
				startMs: a,
				source: r.source,
				recording: i,
				pass: c,
				played: l,
				...u
			};
		} finally {
			r.close();
		}
	}
	async _viewerServer(e) {
		let t = a(e.url ?? "");
		return t ? { server: await this._fillReport({
			token: t,
			plain: !1
		}, 5) } : {};
	}
	_besideText(e, t) {
		if (!e) return "beside another viewer: none (no second recording not cached on this day)";
		let n = e.source ? `, from ${ce(e.source)}` : "", r = e.recording, i = r ? `the ${Y(r.start)} recording, ${N(r.end - r.start)} long` : "another recording";
		if (!e.pass || !e.played || !t) return `beside another viewer: it did not start, playing ${i}${n}${e.why ? ` (${e.why})` : ""}`;
		let { played: a } = e;
		return `beside another viewer (playing ${i}${n}, started in ${j(e.startMs)}): ${_e(t, e.pass)}; the viewer played ${N(a.playedMs)} in ${N(a.wallMs)}, longest stall ${N(a.longestStallMs)}`;
	}
	async _dragBuffered() {
		let e = this._t, t = e.player, n = e.timeline, r = e.scrubView, i = t?.time;
		if (!t || !n || !r || !t.current || i === void 0) return {
			text: "skipped, nothing playing",
			ok: void 0
		};
		let a = e.scrub?.counts.asked ?? 0, o = 0, s = 0;
		for (let e = 0; e < 8; e += 1) {
			this._checkStopped();
			let a = i - 3e3 + e * 750 + bt;
			t.buffers(a) && (o += 1, n.dispatchEvent(new CustomEvent("rv-scrub", { detail: { time: a } })), await J(120 * this.timeScale), r.showing || (s += 1));
		}
		n.dispatchEvent(new CustomEvent("rv-hover-end"));
		let c = (e.scrub?.counts.asked ?? 0) - a;
		return o ? {
			text: `${String(s)} of ${String(o)} moments shown by the video, ${C(c, "picture")} asked of the server`,
			ok: s === o && c === 0
		} : {
			text: "skipped, the video had nothing buffered around its time",
			ok: void 0
		};
	}
	async _dragStretch() {
		let e = this._t, t = e.player?.current?.segmentId, n = [...e.day?.segments ?? []].filter((e) => e.id !== t).sort((e, t) => t.end - t.start - (e.end - e.start)).slice(0, jt), r = [];
		for (let t of n) {
			this._checkStopped();
			let n = await this._peek(e.date, t.id);
			if (n && !n.cache?.complete && r.push(t), r.length >= 2) break;
		}
		let i = r.at(0) ?? n.at(0);
		return {
			stretch: i,
			other: r.find((e) => e !== i),
			cached: i !== void 0 && !r.includes(i)
		};
	}
	async _dragRelease(e) {
		let t = this._t, n = t.timeline, r = t.scrubView, i = t.player;
		if (!n || !r || !i) return {
			text: "skipped",
			plain: "Letting go was not measured.",
			ok: !1
		};
		let a = r.showing, o = r.shown, s = !1, c, l = performance.now(), u = new Promise((e) => {
			let t = setTimeout(() => {
				e(!1);
			}, vt);
			i.addEventListener("rv-first-frame", () => {
				s = !0, clearTimeout(t), e(!0);
			}, { once: !0 });
		}), d = setInterval(() => {
			!s && c === void 0 && !r.showing && (c = performance.now() - l);
		}, 25), f = 0, p = () => f += 1;
		i.addEventListener("rv-nudged", p), n.dispatchEvent(new CustomEvent("rv-seek", { detail: { time: e } }));
		let m = await u;
		clearInterval(d), i.removeEventListener("rv-nudged", p);
		let h = f ? ` (it stood still and was nudged on ${String(f)}×)` : "", g = performance.now() - l, _ = i.time;
		n.dispatchEvent(new CustomEvent("rv-hover-end"));
		let v = await this._busy();
		if (this._releaseBusy = v.text + (v.heldMs !== void 0 && v.heldMs >= Tt ? " · HOME ASSISTANT HELD UP" : ""), !m) return {
			...await this._releaseStuck(i, l, e),
			ok: !1
		};
		if (!a) return {
			text: `the video's first frame after ${y(g)} (no picture was on screen at the release)`,
			plain: `Letting go starts the video in ${y(g)}.`,
			ok: !0,
			firstMs: g
		};
		if (c !== void 0) return {
			text: `the picture went ${y(g - c)} before the video's first frame (${y(g)})`,
			plain: `Letting go left the screen without a picture for ${y(g - c)} before the video started.`,
			ok: !1,
			firstMs: g
		};
		let b = o && _ !== void 0 ? `; it began ${y(Math.abs(_ - o.time))} from the picture's own time (${((e, t) => `${y(Math.abs(e - t))} ${e <= t ? "before" : "after"}`)(o.time, e)} the pointer)` : "";
		return {
			text: `the picture stayed until the video's first frame, ${y(g)} after letting go${b}${h}`,
			plain: `Letting go plays from there in ${y(g)}, the picture staying until the video shows.`,
			ok: !0,
			firstMs: g
		};
	}
	async _releaseStuck(e, t, n) {
		let r = e.lastRefusal, i = r && r.at >= t ? `; its play() was refused: ${r.text}` : "", a = e.time, o = a === void 0 ? 0 : Math.abs(a - n), s = `then: ${a === void 0 ? "" : `${o < 1e3 ? y(o) : N(o)} ${a <= n ? "before" : "after"} where it was let go; `}${qt(e)}${i}`, c = performance.now(), l = await e.tryPlay(Et), u = `no first frame in ${N(vt)}`;
		return l === void 0 ? {
			text: u,
			plain: "Letting go did not start the video until play was pressed: the browser held it back.",
			detail: [s, `pressing play then: it played after ${y(performance.now() - c)}`]
		} : l === "no answer" ? {
			text: u,
			plain: "Letting go did not start the video: it waited for video it did not get, and pressing play did not help.",
			detail: [s, `pressing play then: still nothing after ${N(Et)} (it waits for video)`]
		} : {
			text: u,
			plain: `Letting go did not start the video: the browser refused to play it (${l}).`,
			detail: [s, `pressing play then: refused (${l})`]
		};
	}
	async _viewers() {
		let e = this._t;
		if (!e.day?.segments.length || !e.player) {
			this._log("V  skipped: no recording on screen");
			return;
		}
		let t = await this._uncached(2), n = t.at(0);
		if (!n) {
			this._log("V  skipped: no recording to play on this day");
			return;
		}
		let r = this.timeScale, i = await this._onlineUsers(), a = (e, t) => e.start + (e.end - e.start) * t, o = await this._play(a(n, .5)), s = await this._onlineUsers(), c = e.openViewer(), l, u, d, f, p;
		try {
			let i = ve(() => Z(e.player)?.currentTime), o = t.at(1);
			l = await c.playAt(o ? a(o, .5) : a(n, .2)), await this._pause(Dt * r), d = await this._onlineUsers();
			let s = c.position;
			u = await c.playAt(a(n, .85)), await this._pause(Dt * r), p = c.position !== void 0 && (s === void 0 || c.position !== s), f = i.stop();
		} finally {
			c.close();
		}
		e.player.stop();
		let m = await this._backAtRest(i, kt * r), h = (e) => e.count === void 0 ? `? (${e.error ?? "not said"})` : String(e.count), g = (e) => e !== void 0 && e < K * 2, _ = f.longestStallMs < Ct, v = (e) => e === void 0 ? "" : e ? " ✓" : " ✗";
		this._log(`V  Two viewers on one camera (Phase 5): the NVR's users at rest ${h(i)}, with one viewer ${h(s)}, with two ${h(d)}`), this._log(`   the first viewer (this tab, ${Y(a(n, .5))}): ${o.line}${v(o.ok)}`), this._log(`   the second viewer: first frame ${l === void 0 ? "none" : j(l)}${v(g(l))}; then far into the first one's recording: ${u === void 0 ? "none" : j(u)}${v(g(u) && p)}`), this._log(`   the first viewer meanwhile: played ${N(f.playedMs)} in ${N(f.wallMs)}, longest stall ${N(f.longestStallMs)}${v(_)}`), this._log(`   both stopped (the second as a closed tab): ${m.text}${v(m.ok)}`), this._summary.push(`Two viewers: first viewer's longest stall ${N(f.longestStallMs)}; second started in ${l === void 0 ? "–" : j(l)}, jumped in ${u === void 0 ? "–" : j(u)}; ${m.ok === void 0 ? "the NVR's list not read" : m.ok ? "the NVR back at rest" : "the NVR NOT back at rest"}`), this._plain.push({
			grade: _ ? "good" : "problem",
			text: _ ? "Two viewers on one camera play on: the first did not stall while the second started and jumped into its recording." : `With two viewers on one camera, the first stalled ${y(f.longestStallMs)} while the second started.`
		}), this._plain.push({
			grade: g(l) && g(u) ? x([b(l, K, K * 2), b(u, K, K * 2)]) : "problem",
			text: l === void 0 || u === void 0 ? "A second viewer of the same camera did not start." : `A second viewer of the same camera starts in ${y(l)}, and in ${y(u)} far into the first one's recording.`
		}), this._plain.push({
			grade: m.ok === void 0 ? "note" : m.ok ? "good" : "problem",
			text: m.plain
		});
	}
	async _uncached(e) {
		let t = this._t, n = t.player?.current?.segmentId, r = [...t.day?.segments ?? []].filter((e) => e.id !== n).sort((e, t) => t.end - t.start - (e.end - e.start)).slice(0, jt), i = [];
		for (let n of r) {
			this._checkStopped();
			let r = await this._peek(t.date, n.id);
			if (r && !r.cache?.complete && i.push(n), i.length >= e) break;
		}
		return i.length ? i : r.slice(0, e);
	}
	async _onlineUsers() {
		let e = this._t;
		try {
			let t = await e.hass.callWS({
				type: "reolink_viewer/playback/online_users",
				device_id: e.deviceId
			});
			return t.count === null ? { error: t.error ?? "not said" } : { count: t.count };
		} catch (e) {
			return { error: s(e).message };
		}
	}
	async _backAtRest(e, t) {
		let n = performance.now(), r, i;
		for (;;) {
			r = await this._onlineUsers(), i = (await this._stats())?.vod.baichuan?.logged_in;
			let a = e.count === void 0 || r.count !== void 0 && r.count <= e.count, o = i === void 0 || i === 0, s = performance.now() - n;
			if (e.count === void 0 && o) {
				let t = /unknown command/i.test(e.error ?? "") ? "Home Assistant runs an older Reolink Viewer than this page: restart it, then run the check again" : e.error ?? "not said";
				return {
					ok: void 0,
					text: `no Reolink protocol login left after ${y(s)}, but the NVR's list of users could not be read (${t})`,
					plain: `When both viewers stopped, no Reolink protocol login was left, but the NVR's list of users could not be read (${t}).`
				};
			}
			if (a && o) {
				let e = y(s);
				return {
					ok: !0,
					text: `back at rest after ${e} (the NVR lists ${r.count === void 0 ? "?" : String(r.count)}, no Reolink protocol login left)`,
					plain: `When both viewers stop, the NVR is back at rest within ${e}.`
				};
			}
			if (s >= t) break;
			await this._pause(Math.min(Ot * this.timeScale, t - s));
		}
		let a = `the NVR lists ${r.count === void 0 ? "?" : String(r.count)} (${e.count === void 0 ? "?" : String(e.count)} at rest), ${i === void 0 ? "?" : String(i)} Reolink protocol login(s) left`;
		return {
			ok: !1,
			text: `NOT back at rest after ${N(t)}: ${a}`,
			plain: `When both viewers stopped, the NVR was not back at rest after ${y(t)}: ${a}.`
		};
	}
	async _askPass(e, t, n) {
		let r = {
			answered: [],
			missed: [],
			missedAt: []
		};
		for (let i of t) {
			this._checkStopped();
			let t = await e.ask(i);
			Ie(t) ? (r.answered.push({
				ms: t.ms,
				source: t.source,
				offsetMs: t.at - t.time
			}), n.push(t)) : (r.missed.push(t.error), r.missedAt?.push(i));
		}
		return r;
	}
	async _decodePictures(e) {
		let t = e.filter((e) => e.kind === "fmp4");
		if (!t.length) return "";
		let n = [], r = !0;
		for (let e of t) {
			let t = Ee(e.init), i = e.codec ?? void 0, a = t ? De(e.data, t) : [];
			if (!t || !i || !a.length) continue;
			let o = await Me(i, t, a);
			if (r = o.available, !r) break;
			n.push(...o.decodeMs.slice(0, 1));
		}
		if (!r) return " · VideoDecoder absent";
		let i = [...n].sort((e, t) => e - t), a = i.length ? i[Math.floor((i.length - 1) / 2)] : void 0;
		return ` · VideoDecoder: ${String(n.length)} of ${String(t.length)} decode` + (a === void 0 ? "" : `, median ${a.toFixed(1)} ms each with its own decoder`);
	}
	async _keyLine(e) {
		let t = this._t.player, n = t?.current, r = n?.mse;
		if (!t || !n || !r) return {
			text: `${e} skipped: nothing playing through MSE (the file player has no fragments to read)`,
			short: `${e} skipped`
		};
		let i = Math.round(Math.max(0, (t.time ?? n.start) - n.start));
		try {
			let t = await r.fetch(`${r.base}/frags?at=${String(i)}&ms=${String(dt)}&bytes=${String(ft)}`), n = t.headers.get("X-RV-Source") ?? "file", a = await r.fetch(`${r.base}/init?source=${n}`);
			if (!t.ok || !a.ok) return {
				text: `${e}: the fragments did not come (HTTP ${String(t.status)}, init ${String(a.status)})`,
				short: `${e} not read`
			};
			let o = Ee(new Uint8Array(await a.arrayBuffer())), s = Oe(a.headers.get("X-RV-Mime") ?? "");
			if (!o || !s) return {
				text: `${e}: no video track in the init segment`,
				short: `${e} not read`
			};
			let c = De(new Uint8Array(await t.arrayBuffer()), o);
			if (!c.length) return {
				text: `${e}: no key frame in ${N(dt)} of fragments`,
				short: `${e}: none`
			};
			this._checkStopped();
			let l = Fe(e, s, o, c, await Me(s, o, c));
			return {
				text: `${l.text} · from the ${n}`,
				short: l.short
			};
		} catch (t) {
			if (t instanceof Nt) throw t;
			return {
				text: `${e}: ${s(t).message}`,
				short: `${e} failed`
			};
		}
	}
	async _switchHd() {
		let e = this._t;
		if (!this.options.hd) {
			this._log("H  skipped: not asked for (tick \"with HD\")");
			return;
		}
		if (!e.hd.main) {
			this._log(`H  skipped: HD not offered (${e.hd.reason})`);
			return;
		}
		let t = e.player, n = t?.current;
		if (!t || !n || e.stream !== "sub") {
			this._log("H  skipped: nothing playing on the sub stream");
			return;
		}
		let r = e.day?.segments.find((e) => e.id === n.segmentId), i = r ? ` (${N((t.time ?? r.start) - r.start)} into a ${N(r.end - r.start)} recording)` : "", a = await this._switchTo("main");
		if (!a.ok) {
			this._log(`H  HD at ${Y(a.at)}${i}: ${a.line}`), this._summary.push(`HD switch: ${a.line}`), this._plain.push({
				grade: "problem",
				text: "HD did not play; the viewer went back to SD.",
				advice: "SD still works. Include the details below if you report it."
			});
			return;
		}
		this._hdPlayed = !0, this._log(`H  HD at ${Y(a.at)}${i}: ${a.line} · ${e.metrics.stream ?? "?"} ${e.metrics.codec ?? "?"} · ${e.metrics.delivery ?? "?"}`), this._log(`     ${await this._fillReport()}`);
		let o = await this._keyLine("HD");
		this._log(`     K ${o.text}`), this._summary.push(`Key frames: ${o.short}`), await this._pause(5e3);
		let s = await this._switchTo("sub");
		this._log(`     Back to SD at ${Y(s.at)}: ${s.line}`), s.ok || this._log(`     ${qt(e.player)}`), this._summary.push(`HD switch: to HD ${a.short}; back to SD ${s.short}`), s.ok || this._plain.push({
			grade: "problem",
			text: `Going back from HD to SD failed (${s.line.replace(/^FAILED: /, "").replace(/ \(back on the sub stream\)$/, "")}).`,
			advice: "Pressing SD again, or playing another moment, plays it. Include the details below if you report it."
		}), this._plain.push({
			grade: x([b(a.ms, 3e3, 8e3), a.kept ? "good" : "fine"]),
			text: `Switching to HD takes ${y(a.ms ?? 0)}${a.kept ? " and keeps your place" : ", but starts at another moment"}${s.ok ? `; back to SD, ${y(s.ms ?? 0)}` : ""}.`
		});
	}
	async _switchTo(e) {
		let t = this._t, n = t.player, r = n?.time ?? 0, i = t.metrics.hdFailures ?? 0, a = () => (t.metrics.hdFailures ?? 0) > i;
		t.setStream(e);
		let o = await this._wait(() => t.metrics.stream === e && t.metrics.firstFrameMs !== void 0 || a() || !!t.playFailure, At), s = a() ? t.metrics.lastHdFailure ?? "HD failed" : t.playFailure;
		if (!o || s) {
			let e = s ? `FAILED: ${s} (back on the sub stream)` : `no first frame within ${N(At)}`;
			return {
				ok: !1,
				at: r,
				line: e,
				short: e
			};
		}
		let c = t.metrics.firstFrameMs ?? 0, l = ((n?.time ?? r) - r) / 1e3, u = Math.abs(l) <= 1.5 ? "kept the moment" : "MOVED";
		return {
			ok: !0,
			at: r,
			ms: c,
			kept: u === "kept the moment",
			line: `first frame ${j(c)}, started ${l.toFixed(2)} s from where ${e === "main" ? "SD" : "HD"} was (${u})`,
			short: `${j(c)}, ${u} (${l.toFixed(2)} s)`
		};
	}
	async _measureRate(e, t) {
		e.playbackRate = t;
		let n = e.playbackRate;
		await this._pause(nt);
		let r = X(), i = setInterval(() => {
			r &&= X();
		}, 250), a = Gt(e), o = e.currentTime, s = performance.now(), c = 0, l, u = 0, d = !1, f = () => {
			c += 1, l ??= performance.now();
		}, p = () => {
			l !== void 0 && (u += performance.now() - l), l = void 0;
		}, m = () => {
			d = !0;
		};
		e.addEventListener("waiting", f), e.addEventListener("playing", p), e.addEventListener("ended", m);
		let h = Jt(e);
		try {
			await this._pause(tt);
		} finally {
			clearInterval(i), h.stop(), e.removeEventListener("waiting", f), e.removeEventListener("playing", p), e.removeEventListener("ended", m);
		}
		l !== void 0 && (u += performance.now() - l);
		let g = Gt(e);
		return {
			rate: t,
			applied: n,
			wallMs: performance.now() - s,
			mediaS: Math.max(0, e.currentTime - o),
			painted: h.painted,
			maxGapMs: h.maxGap,
			frameS: I(h.steps),
			decoded: a && g ? g.totalVideoFrames - a.totalVideoFrames : void 0,
			dropped: a && g ? g.droppedVideoFrames - a.droppedVideoFrames : void 0,
			stalls: c,
			stalledMs: u,
			ended: d,
			focused: r && X()
		};
	}
	async _link() {
		let e = this._t, t = e.playing, n = e.hass.fetchWithAuth?.bind(e.hass), r = t?.base, i = t?.url ?? t?.clip_url, a, o = "of the cached recording";
		if (r && n ? (o = "of fragments", a = (e) => n(`${r}/frags?first=0&ms=${String(st)}&bytes=${String(at)}`, {
			cache: "no-store",
			signal: e
		})) : i && (a = (e) => fetch(i, {
			headers: { Range: "bytes=0-33554431" },
			cache: "no-store",
			signal: e
		})), !a) {
			this._log("L  skipped: nothing played");
			return;
		}
		let c = performance.now(), l = new AbortController(), u = setTimeout(() => {
			l.abort();
		}, ot);
		try {
			let e = await a(l.signal), t = performance.now() - c, n = 0, r = e.body?.getReader();
			try {
				for (;;) {
					let e = await r?.read();
					if (!e || e.done) break;
					n += e.value.byteLength;
				}
			} catch {}
			let i = performance.now() - c, s = n * 8 / ((i - t) * 1e3);
			this._log(`L  Link to Home Assistant: ${M(n)} ${o} in ${j(i - t)} after the answer = ${s.toFixed(1)} Mbit/s (answer ${j(t)}, HTTP ${e.status})`), this._summary.push(`Link: ${s.toFixed(1)} Mbit/s`), this._plain.push({
				grade: s >= 16 ? "good" : s >= 4 ? "fine" : "slow",
				text: `Recordings come from Home Assistant at ${s.toFixed(0)} Mbit/s: ` + (s >= 16 ? "plenty for HD." : s >= 4 ? "enough for SD; HD may pause to load." : "SD may pause to load.")
			});
		} catch (e) {
			this._log(`L  Link test failed: ${s(e).message}`);
		} finally {
			clearTimeout(u);
		}
	}
	async _capabilities() {
		let e = this._t, t = {};
		try {
			t = await d(e.hass, e.deviceId);
		} catch {}
		let n = t.sub?.codec, r = t.main?.codec, i = (e) => [["sub", n], ["main", r]].map(([t, n]) => n ? `${t} ${n} ${Vt(We(e, n))}` : `${t} codec unknown (not cached yet)`).join(", "), a = ["MediaSource", "ManagedMediaSource"];
		this._log(`MSE: ${a.map((e) => Ue(e) ? `${e} present (${i(e)})` : `${e} absent`).join(" · ")}`);
		let o = [];
		for (let e of a) {
			if (!Ue(e)) continue;
			let t = Ge(e);
			if (!t) {
				this._log(`MSE probe (${e}): no sample codec supported`);
				continue;
			}
			let n = [];
			for (let { shape: r, label: i } of He) this._checkStopped(), n.push(`${i} ${await Ye(e, t.sample, r)}`);
			this._log(`MSE probe (${e}, ${t.name} sample): ${n.join(" · ")}`), o.push(`${e} ${n[0]?.includes("plays") ? "plays MSE-ready fragments" : "fails"}`);
		}
		this._summary.push(`MSE: ${o.join(", ") || "neither MediaSource nor ManagedMediaSource"}`);
		let s = document.createElement("video"), c = (e) => e ? `"${s.canPlayType(`video/mp4; codecs="${e}"`)}"` : "unknown";
		this._log(`Video: canPlayType sub ${c(n)}, main ${c(r)} · getVideoPlaybackQuality ${Vt("getVideoPlaybackQuality" in s)} · requestVideoFrameCallback ${Vt("requestVideoFrameCallback" in s)} · performance.memory ${Vt(Ut() !== void 0)}`), this._log(`HD as the tab opened: ${e.hd.reason}${this._hdPlayed ? " (played in H above)" : ""}`), t.main?.width && t.main.height && r && this._log(`HD decodingInfo for ${r} at ${t.main.width}×${t.main.height}: ${await Zt(r, t.main.width, t.main.height)}`), this._hdPlayed || this._summary.push(`HD: ${e.hd.main ? "offered" : "not offered"} (${e.hd.reason})`), e.hd.main || this._plain.push({
			grade: "note",
			text: `HD is not offered on this device: ${e.hd.reason}.`
		});
	}
	async _soak() {
		let e = this._t, t = this.options.soakMinutes, n = this._long, r = n?.date ?? e.date;
		e.date !== r && await this._loadDay(r);
		let i = n?.segment ?? e.day?.segments[0];
		if (!i) {
			this._log("M  skipped: no recording to play");
			return;
		}
		this._log(`M  One-hour session: playing from ${Y(i.start)} on ${r} for ${t} min, a sample a minute`);
		let a = e.player, o = 0, s = 0, c = [], l = () => {
			o += 1;
		}, u = (e) => {
			s += 1, c.push(e.detail.gapMs);
		}, d = [...a?.renderRoot.querySelectorAll("video") ?? []], f = [], p = [], m = 0, h = new Wt(), g = { minute: !0 }, _ = setInterval(() => {
			g.minute &&= X();
		}, 1e3), v = performance.now();
		try {
			await this._play(i.start), d.forEach((e) => {
				e.addEventListener("waiting", l);
			}), a?.addEventListener("rv-advanced", u);
			for (let n = 1; n <= t; n += 1) {
				if (await this._pause(it), e.player?.paused && document.visibilityState === "visible") {
					let t = e.day?.segments[0];
					this._log(`M  ${n} min: playback had stopped${e.playFailure ? ` (${e.playFailure})` : ""}; starting again from the day's first recording`), t && await e.playAt(t.start, performance.now());
				}
				let t = Z(e.player), r = h.update(d), i = g.minute && X();
				g.minute = !0;
				let a = t ? Math.max(0, Kt(t) - t.currentTime) : 0;
				m = Math.max(m, a);
				let c = Ut();
				c !== void 0 && f.push([(performance.now() - v) / 36e5, c]);
				let l = await this._stats();
				l?.vod.disk_bytes !== void 0 && p.push(l.vod.disk_bytes);
				let u = d.reduce((e, t) => e + se(t.buffered), 0);
				this._log(`M  ${n} min: ${e.player?.time === void 0 ? "?" : Y(e.player.time)} ${e.player?.paused ? "paused" : "playing"}` + (document.visibilityState === "visible" ? "" : " (page hidden: the system pauses video)") + (i ? "" : " · PAGE NOT IN FRONT this minute") + ` · heap ${c === void 0 ? "n/a" : M(c)} · ${a.toFixed(0)} s ahead, ${u.toFixed(0)} s buffered in both videos · dropped ${r} this minute, ${h.dropped} of ${h.decoded} in all · ${o} stalls · ${s} file changes` + (e.metrics.recoveries ? ` · ${e.metrics.recoveries} reloads mid-way` : "") + (l ? ` · cache ${M(l.vod.disk_bytes)} on disk + ${M(l.vod.reserved_bytes)} reserved, ${l.vod.leased ?? "?"} leased` : "")), $t(this.id, this.options.setup, n);
			}
		} finally {
			clearInterval(_), d.forEach((e) => {
				e.removeEventListener("waiting", l);
			}), a?.removeEventListener("rv-advanced", u);
		}
		let y = oe(f), b = f.length ? `heap ${M(f[0]?.[1])} → ${M(f.at(-1)?.[1])} (max ${M(Math.max(...f.map(([, e]) => e)))}${y === void 0 ? "" : `, ${y >= 0 ? "+" : ""}${M(y)}/h`})` : "heap not measurable in this browser (the page was not reloaded)", x = (await this._stats())?.vod.max_bytes, S = p.length ? `cache ${M(Math.min(...p))}–${M(Math.max(...p))} on disk (cap ${M(x)})` : "cache use unknown", w = `${t} min: ${b}, at most ${m.toFixed(0)} s buffered ahead, ${h.dropped} of ${h.decoded} frames dropped, ${o} stalls, ${s} file changes${c.length ? ` (gaps ${c.map((e) => j(e)).join(", ")})` : ""}, ${e.metrics.recoveries ?? 0} reloads mid-way, ${S}`;
		this._log(`M  Summary: ${w}`), this._summary.push(`Session: ${w}`);
		let T = h.decoded ? h.dropped / h.decoded : 0, E = e.metrics.recoveries ?? 0;
		this._plain.push({
			grade: !o && !E && T < .005 ? "good" : o <= 2 && T < .02 ? "fine" : "slow",
			text: `Played for ${C(t, "minute")}: ` + [
				o ? `it paused to load ${C(o, "time")}` : "it never paused to load",
				h.decoded ? `${T < .001 ? "no" : `${(T * 100).toFixed(1)}% of`} frames skipped` : void 0,
				E ? `reloaded ${C(E, "time")}` : void 0
			].filter(Boolean).join(", ") + "."
		});
	}
	async _busy(e) {
		let t = performance.now(), n = await this._stats(), r = n?.loop, i = r?.held_10s_ms ?? void 0, a = n?.vod, o = r?.held_10s_count ?? 0, s = o > 1 && r?.held_10s_total_ms !== void 0 ? ` (${String(o)} holds, ${j(r.held_10s_total_ms)} in all)` : "", c = [i === void 0 ? "its event loop not measured (Home Assistant runs an older Reolink Viewer)" : `its event loop held up to ${j(i)} in the last 10 s${s}`];
		a?.filling !== void 0 && c.push(`${C(a.filling, "download")} from the recorder` + (a.prefetching ? ` (${String(a.prefetching)} for no viewer: next files, warm hours)` : "")), a?.rewriting && c.push(C(a.rewriting, "plain-copy rewrite"));
		let l = (r?.held_by ?? []).filter((e) => e.ago_s <= 10 && e.where.length), u = l.reduce((e, t) => e && e.seen_ms >= t.seen_ms ? e : t, void 0);
		if (u) {
			let e = Ft(u);
			c.push(`held by ${e ? `${e}: ` : ""}${Pt(u)}`);
		}
		i !== void 0 && i >= Tt && this._noteBusy(i, u);
		let d;
		if (e) {
			let n = (t - e.began) / 1e3, r = Ce(l, n, e.firstMs === void 0 ? 0 : Math.max(0, n - e.firstMs / 1e3)), i = r.longest ? Ft(r.longest) : void 0;
			i && r.totalMs >= Tt && !Se(r.longest?.by) && (d = {
				who: i,
				heldMs: r.totalMs
			});
		}
		return {
			text: `Home Assistant: ${c.join(" · ")}`,
			heldMs: i,
			slowed: d
		};
	}
	_noteBusy(e, t) {
		this._rowName && this._busyRows.add(this._rowName), e > this._busiest && (this._busiest = e, this._busiestBy = t);
		let n = [...this._busyRows], r = n.length ? ` in ${n.length === 1 ? "row" : "rows"} ${n.join(", ")}` : "", i = this._busiestBy, a = i ? Ft(i) : void 0, o = Se(i?.by), s = i ? a ? `, by ${a}${o ? "" : ", not Reolink Viewer"} (${Pt(i)})` : `, by ${Pt(i)}` : "", c = `Home Assistant itself was busy during starts${r}: its event loop was held up to ${y(this._busiest)}${s}, so it answered late.`, l = o ? "problem" : "note";
		this._busyNote ? (this._busyNote.text = c, this._busyNote.grade = l) : (this._busyNote = {
			grade: l,
			text: c
		}, this._plain.push(this._busyNote));
	}
	async _stats() {
		try {
			return await this._t.hass.callWS({ type: "reolink_viewer/playback/stats" });
		} catch {
			return;
		}
	}
}, Vt = (e) => e === void 0 ? "n/a" : e ? "yes" : "no", X = () => document.visibilityState === "visible" && document.hasFocus(), Ht = (e) => typeof e == "string" || typeof e == "number" ? String(e) : "?";
function Ut() {
	return performance.memory?.usedJSHeapSize;
}
var Wt = class {
	decoded = 0;
	dropped = 0;
	_last = /* @__PURE__ */ new Map();
	update(e) {
		let t = this.dropped;
		for (let t of e) {
			let e = Gt(t);
			if (!e) continue;
			let n = this._last.get(t), r = !n || e.totalVideoFrames < n.totalVideoFrames;
			this.decoded += r ? e.totalVideoFrames : e.totalVideoFrames - n.totalVideoFrames, this.dropped += r ? e.droppedVideoFrames : e.droppedVideoFrames - n.droppedVideoFrames, this._last.set(t, e);
		}
		return this.dropped - t;
	}
};
function Gt(e) {
	return typeof e.getVideoPlaybackQuality == "function" ? e.getVideoPlaybackQuality() : void 0;
}
function Kt(e) {
	let t = e.buffered;
	for (let n = 0; n < t.length; n += 1) if (t.start(n) <= e.currentTime + .5 && t.end(n) >= e.currentTime) return t.end(n);
	return e.currentTime;
}
function qt(e) {
	let t = Z(e);
	if (!t) return "video: none on screen";
	let n = [];
	for (let e = 0; e < t.buffered.length; e += 1) n.push(`${t.buffered.start(e).toFixed(1)}–${t.buffered.end(e).toFixed(1)} s`);
	let r = t.error ? `, error ${String(t.error.code)}${t.error.message ? ` (${t.error.message})` : ""}` : "", i = e?.mseStats;
	return `video: at ${t.currentTime.toFixed(1)} s of ${Number.isFinite(t.duration) ? t.duration.toFixed(1) : String(t.duration)} s, ready state ${String(t.readyState)}, network ${String(t.networkState)}, ${t.paused ? "paused" : "not paused"}${t.ended ? ", ended" : ""}${t.seeking ? ", seeking" : ""}, buffered [${n.join(", ") || "nothing"}]${r}` + (i ? ` · MSE (${i.api}): ${String(i.windows)} windows, ${M(i.bytes)}, from the ${i.source}, ${i.fetching ? "fetching" : "not fetching"}, ${i.ahead.toFixed(1)} s ahead` + (i.streaming === !1 ? ", the browser asked to pause fetching" : "") + (i.nudges ? `, stood still and nudged on ${String(i.nudges)}×` : "") : " · not through MSE");
}
function Z(e) {
	return e?.renderRoot.querySelector("video.active") ?? null;
}
function Jt(e) {
	if (typeof e.requestVideoFrameCallback != "function") return {
		painted: void 0,
		maxGap: void 0,
		steps: [],
		stop: () => void 0
	};
	let t, n, r = 0, i = !1, a = {
		painted: 0,
		maxGap: 0,
		steps: [],
		stop: () => {
			i = !0, e.cancelVideoFrameCallback(r);
		}
	}, o = (s, c) => {
		if (i) return;
		a.painted = (a.painted ?? 0) + 1, t !== void 0 && (a.maxGap = Math.max(a.maxGap ?? 0, s - t)), t = s;
		let l = n === void 0 ? 0 : c.mediaTime - n;
		l > 0 && a.steps.push(l), n = c.mediaTime, r = e.requestVideoFrameCallback(o);
	};
	return r = e.requestVideoFrameCallback(o), a;
}
function Yt(e, t) {
	let n = {}, r = [...e?.renderRoot.querySelectorAll("video") ?? []], i = [
		"loadedmetadata",
		"seeked",
		"playing"
	].map((e) => {
		let i = (r) => {
			r.target.classList.contains("active") && (n[e] ??= performance.now() - t);
		};
		return r.forEach((t) => {
			t.addEventListener(e, i);
		}), [e, i];
	});
	return {
		seen: n,
		stop: () => {
			for (let [e, t] of i) for (let n of r) n.removeEventListener(e, t);
		}
	};
}
function Xt(e, t) {
	let n = t ? new URL(t, location.href).pathname : "", r = performance.getEntriesByType("resource").filter((t) => (t.initiatorType === "video" || t.initiatorType === "fetch" && t.name.includes("/api/reolink_viewer/mse/")) && t.startTime >= e - 5);
	if (!r.length) return "requests: none reported (this browser may not report video requests)";
	let i = r.filter((e) => e.requestStart > 0), a = i.slice(0, 10).map((t, r) => {
		let i = n && new URL(t.name).pathname.startsWith(n) ? "" : " (other file)", a = t.encodedBodySize ? ` · ${M(t.encodedBodySize)}` : "", o = t.serverTiming?.find((e) => e.name === "rv")?.duration;
		return `#${r + 1}${i} +${Math.round(t.startTime - e)} ms: wait ${Math.round(t.requestStart - t.startTime)} · answer ${Math.round(t.responseStart - t.requestStart)}${o === void 0 ? "" : ` (server ${Math.round(o)})`} · ran ${Math.round(t.responseEnd - t.responseStart)} ms${a}`;
	}), o = i.length > 10 ? ` | … ${i.length - 10} more` : "", s = r.length - i.length, c = [...new Set(i.map((e) => e.nextHopProtocol).filter(Boolean))].join("/");
	return `requests${c ? ` (${c})` : ""}: ${i.length} sent${s ? `, ${s} cancelled before sending` : ""}: ${a.join(" | ")}${o}`;
}
async function Zt(e, t, n) {
	let r = navigator.mediaCapabilities;
	if (!r?.decodingInfo) return "MediaCapabilities absent";
	let i = [];
	for (let a of ["file", "media-source"]) try {
		let o = await r.decodingInfo({
			type: a,
			video: {
				contentType: `video/mp4; codecs="${e}"`,
				width: t,
				height: n,
				bitrate: 8e6,
				framerate: 25
			}
		});
		i.push(`${a}: ${o.supported ? "supported" : "not supported"}${o.supported ? `, ${o.smooth ? "smooth" : "not smooth"}, ${o.powerEfficient ? "power efficient" : "not power efficient"}` : ""}`);
	} catch (e) {
		i.push(`${a}: ${s(e).message}`);
	}
	return i.join(" · ");
}
function Q(e) {
	if (!e) return "?";
	let t = [e.cache ?? "?"];
	e.age_s !== void 0 && t.push(`${Ht(e.age_s)} s old`);
	for (let [n, r] of [
		["queue_ms", "queue"],
		["files_ms", "recordings"],
		["events_ms", "events"],
		["total_ms", "total"]
	]) {
		let i = e[n];
		typeof i == "number" && t.push(`${r} ${j(i)}`);
	}
	typeof e.warm == "string" && t.push(`background fetch: ${e.warm}`);
	let n = Math.max(...[
		"search_ms",
		"files_ms",
		"events_ms"
	].map((t) => {
		let n = e[t];
		return typeof n == "number" ? n : 0;
	}));
	return typeof e.total_ms == "number" && n > e.total_ms + 100 && t.push("joined a search already running"), t.join(", ");
}
function Qt(e) {
	return e?.events_error ? ` · event search failed (${e.events_error})` : "";
}
function $() {
	try {
		return window.localStorage;
	} catch {
		return;
	}
}
function $t(e, t, n) {
	try {
		let r = $()?.getItem(q), i = {
			id: e,
			setup: t,
			started: r ? JSON.parse(r).started : (/* @__PURE__ */ new Date()).toISOString(),
			updated: (/* @__PURE__ */ new Date()).toISOString(),
			...n ? { minute: n } : {}
		};
		$()?.setItem(q, JSON.stringify(i));
	} catch {}
}
function en(e) {
	try {
		let t = $()?.getItem(q);
		t && JSON.parse(t).id === e && $()?.removeItem(q);
	} catch {}
}
async function tn(e) {
	let t;
	try {
		let e = $()?.getItem(q);
		if (!e) return;
		t = JSON.parse(e), $()?.removeItem(q);
	} catch {
		return;
	}
	let n = t.minute ? ` in minute ${t.minute} of the one-hour session` : "", r = `The playback check started ${new Date(t.started).toLocaleString()} (${t.setup}) stopped without finishing${n}: the page was reloaded or closed after ${new Date(t.updated).toLocaleTimeString()}. In the iOS app this usually means the app ran out of memory.`;
	try {
		let { reports: n } = await e.callWS({ type: "reolink_viewer/playback/check_reports" }), i = n.find((e) => e.id === t.id);
		i && !i.done && await e.callWS({
			type: "reolink_viewer/playback/check_report",
			report_id: i.id,
			setup: i.setup,
			text: `${i.text}\nINTERRUPTED: ${r}`,
			done: !0
		});
	} catch {}
	return r;
}
var nn = (e) => e.callWS({ type: "reolink_viewer/playback/check_reports" }), rn = class extends r {
	static properties = { summary: { attribute: !1 } };
	render() {
		let e = this.summary;
		if (!e) return t;
		let r = [
			"good",
			"fine",
			"slow",
			"problem",
			"pending"
		].filter((t) => e.findings.some((e) => e.grade === t));
		return n`<p class="headline">${e.headline}</p>
      ${e.findings.length ? n`<ul>
            ${e.findings.map((e) => n`<li class=${e.grade}>
                <span class="grade">${g[e.grade]}</span>
                <span class="what">
                  <span>${e.text}</span>
                  ${e.advice ? n`<span class="advice">${e.advice}</span>` : t}
                </span>
              </li>`)}
          </ul>
          ${r.length > 1 ? n`<p class="key">${r.map((e) => `${g[e]}: ${_[e]}`).join(" · ")}</p>` : t}` : t}`;
	}
	static styles = [o, e`
      :host {
        display: block;
      }
      .headline {
        margin: 0 0 10px;
        max-width: none;
        font-family: var(--rv-font-cond);
        font-size: 22px;
        font-weight: 600;
        line-height: 1.2;
      }
      ul {
        list-style: none;
        margin: 0;
        padding: 0;
        border-top: 1px solid var(--rv-rule-strong);
      }
      li {
        display: grid;
        grid-template-columns: 86px minmax(0, 1fr);
        column-gap: 14px;
        align-items: baseline;
        padding: 10px 0;
        border-bottom: 1px solid var(--rv-rule);
        font-size: 16px;
      }
      .grade {
        justify-self: start;
        font-family: var(--rv-font-cond);
        font-size: 16px;
        font-weight: 600;
      }
      /* What needs a look stands out: a problem in the fault colour, slow ruled in it. */
      .problem .grade,
      .slow .grade {
        padding: 0 6px;
        border: 1.5px solid var(--rv-fault);
      }
      .problem .grade {
        background: var(--rv-fault);
        color: var(--rv-on-fault);
      }
      .slow .grade {
        color: var(--rv-fault-ink);
      }
      .note .grade,
      .pending .grade {
        color: var(--rv-muted);
      }
      .what {
        display: flex;
        flex-direction: column;
        gap: 3px;
        max-width: 72ch;
      }
      .advice {
        color: var(--rv-muted);
        font-size: 15px;
      }
      .key {
        margin: 8px 0 0;
        max-width: none;
        color: var(--rv-muted);
        font-size: 13px;
      }
      @media (max-width: 600px) {
        li {
          grid-template-columns: 72px minmax(0, 1fr);
          column-gap: 10px;
          font-size: 15px;
        }
        .headline {
          font-size: 20px;
        }
      }
    `];
};
customElements.get("rv-findings") || customElements.define("rv-findings", rn);
//#endregion
export { S as _, tn as a, b, De as c, A as d, O as f, w as g, C as h, $e as i, Ee as l, k as m, Qe as n, Be as o, D as p, nn as r, Ie as s, Bt as t, Ae as u, T as v, y };
