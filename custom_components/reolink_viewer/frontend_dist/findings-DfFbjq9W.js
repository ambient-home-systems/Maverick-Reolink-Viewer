import { a as e, n as t, r as n, t as r } from "./lit-DdRjbP0M.js";
import { M as i } from "./live-ePbjRVU3.js";
//#region src/plain.ts
var a = {
	good: "Good",
	fine: "Fine",
	slow: "Slow",
	problem: "Problem",
	note: "Note",
	pending: "Not yet"
}, o = {
	good: "as it should be",
	fine: "a little slower, nothing to do",
	slow: "works, but worth a look",
	problem: "something is wrong",
	note: "for your information",
	pending: "still to come"
}, s = " What to do: ";
function c(e) {
	if (e < 100) return "under 0.1 s";
	let t = e / 1e3;
	return t < 10 ? `${t.toFixed(1)} s` : `${String(Math.round(t))} s`;
}
function l(e, t, n) {
	return e === void 0 ? "problem" : e < t ? "good" : e < n ? "fine" : "slow";
}
function u(e) {
	return [
		"problem",
		"slow",
		"fine",
		"good",
		"pending",
		"note"
	].find((t) => e.includes(t)) ?? "note";
}
function d(e) {
	if (e.length) return [...e].sort((e, t) => e - t)[Math.floor((e.length - 1) / 2)];
}
function f(e, t, n = `${t}s`) {
	return `${String(e)} ${e === 1 ? t : n}`;
}
function p(e) {
	return [`In short: ${e.headline}`, ...e.findings.map((e) => `- ${a[e.grade]}: ${e.text}${e.advice ? `${s}${e.advice}` : ""}`)];
}
function m(e) {
	let t = e.split("\n"), n = t.findIndex((e) => e.startsWith("In short: "));
	if (n < 0) return;
	let r = new Map(Object.entries(a).map(([e, t]) => [t, e])), i = [];
	for (let e of t.slice(n + 1)) {
		let t = /^- (Good|Fine|Slow|Problem|Note|Not yet): (.*)$/.exec(e);
		if (!t) break;
		let [, n, a] = t, [o = "", c] = a.split(s);
		i.push({
			grade: r.get(n) ?? "note",
			text: o,
			...c ? { advice: c } : {}
		});
	}
	return {
		headline: t[n]?.slice(10) ?? "",
		findings: i
	};
}
//#endregion
//#region src/playback/check-util.ts
var h = (e) => /iPhone|iPad|iPod/.test(e);
function g(e) {
	return h(e) ? "iPhone app, Wi-Fi (local)" : "Desktop Chrome, LAN";
}
var _ = (e) => /Macintosh/.test(e) && /Version\/[\d.]+.* Safari\//.test(e) && !/Chrome|Chromium|Edg|Firefox|FxiOS/.test(e);
function v(e) {
	return _(e) ? "Mac Safari, LAN" : g(e);
}
function y(e, t) {
	return e.startsWith("iPhone") ? !h(t) : e.startsWith("Desktop") ? h(t) : e.startsWith("Mac Safari") ? !_(t) : !1;
}
function b(e) {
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
var x = (e) => e === void 0 ? "–" : `${Math.round(e)} ms`, S = (e) => e === void 0 ? "–" : Math.abs(e) >= 1e9 ? `${(e / 1e9).toFixed(2)} GB` : `${(e / 1e6).toFixed(1)} MB`;
function C(e) {
	return e < 6e4 ? `${Math.round(e / 1e3)} s` : `${(e / 6e4).toFixed(1)} min`;
}
function w(e, t, n, r, i) {
	let a = e.end - e.start, o = e.start + a * n, s = e.start + a * r, c = t.filter((e) => e.start >= o && e.start <= s).at(-1);
	return {
		time: c ? c.start : Math.round(e.start + a * i),
		event: c
	};
}
function ee(e, t) {
	return e.filter((e) => e.end - e.start >= 12e5 && t - e.end > 6e4).sort((e, t) => t.start - e.start);
}
function T(e) {
	let t = [];
	return e.forEach((n, r) => {
		let i = e.at(r + 1);
		i && i.start - n.end < 2e3 && t.push([n, i]);
	}), t.sort((e, t) => e[0].end - e[0].start - (t[0].end - t[0].start));
}
function E(e) {
	let t = e.find((e) => e.rate === 1 && e.focused && !e.ended);
	if (!t) return;
	let n = M(t) ? O(t) : void 0;
	return n === void 0 ? t.frameS !== void 0 && t.frameS > 0 ? 1 / t.frameS : void 0 : n;
}
function D(e) {
	if (!e.length) return;
	let t = [...e].sort((e, t) => e - t), n = t[Math.floor(t.length / 2)] ?? 0, r = t.filter((e) => e <= n * 1.8);
	return r.length ? r.reduce((e, t) => e + t, 0) / r.length : void 0;
}
function O(e, t) {
	return t !== void 0 && !M(e) ? t : e.decoded && e.mediaS > 0 ? e.decoded / e.mediaS : void 0;
}
function k(e) {
	return e < 10 ? e.toFixed(1) : e.toFixed(0);
}
function A(e, t) {
	let n = [`${(e.wallMs > 0 ? e.mediaS * 1e3 / e.wallMs : 0).toFixed(2)}× effective`];
	e.applied !== e.rate && n.push(`browser set ${e.applied}×`);
	let r = O(e, t);
	if (e.painted !== void 0) {
		let t = `${k(e.painted * 1e3 / e.wallMs)} fps painted`;
		n.push(r ? `${t} of ${k(r * e.rate)}` : t);
	}
	if (e.maxGapMs !== void 0 && n.push(`longest frame gap ${Math.round(e.maxGapMs)} ms`), e.decoded !== void 0 && e.dropped !== void 0) {
		let t = e.decoded ? (e.dropped * 100 / e.decoded).toFixed(1) : "0.0";
		n.push(`dropped ${e.dropped} of ${e.decoded} frames (${t} %)`);
	}
	return n.push(`${e.stalls} stalls${e.stalls ? ` (${Math.round(e.stalledMs)} ms)` : ""}`), e.ended && n.push("the file ended"), M(e) || n.push("the dropped-frame counter disagrees with the frames painted: judged by those"), e.focused || n.push("PAGE NOT IN FRONT"), `${String(e.rate).padStart(3)}×: ${n.join(", ")}`;
}
var j = "on pace (±10 %), stalls under 100 ms, no frame gap over 2.5 frames (250 ms at least); below 50 fps to show, ≤ 2 % (or 1 frame) dropped, or 90 % painted where the dropped-frame counter disagrees with the frames painted";
function M(e) {
	if (e.painted === void 0 || e.decoded === void 0 || e.dropped === void 0) return !0;
	let t = e.decoded - e.dropped;
	return Math.abs(t - e.painted) <= Math.max(3, e.decoded * .1);
}
function N(e) {
	let t = E(e), n = e.filter((e) => e.focused && !e.ended), r = e.filter((e) => !e.focused), i = e.filter((e) => e.focused && e.ended), a = n.filter((e) => !P(e, t)), o = (e) => e.map((e) => `${String(e.rate)}×`).join(", "), s = [];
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
function P(e, t) {
	let n = e.wallMs > 0 ? e.mediaS * 1e3 / e.wallMs : 0;
	if (Math.abs(n - e.rate) > e.rate * .1 || e.stalledMs >= 100) return !1;
	let r = O(e, t), i = r === void 0 ? void 0 : r * e.rate;
	if (i !== void 0 && e.maxGapMs !== void 0) {
		let t = Math.max(250, 2500 / Math.min(i, 60));
		if (e.maxGapMs > t) return !1;
	}
	if (i === void 0 || i > 50) return !0;
	if (!M(e) && e.painted !== void 0) {
		let t = e.maxGapMs !== void 0 && e.maxGapMs <= 1500 / i;
		return e.painted * 1e3 / e.wallMs >= i * .9 || t;
	}
	return !e.decoded || (e.dropped ?? 0) <= Math.max(1, e.decoded * .02);
}
function F(e) {
	if (e.length < 2) return;
	let t = e.length, n = e.reduce((e, [t]) => e + t, 0) / t, r = e.reduce((e, [, t]) => e + t, 0) / t, i = 0, a = 0;
	for (let [t, o] of e) i += (t - n) * (o - r), a += (t - n) ** 2;
	return a ? i / a : void 0;
}
function I(e) {
	let t = 0;
	for (let n = 0; n < e.length; n += 1) t += e.end(n) - e.start(n);
	return t;
}
var L = (e, t) => e === void 0 ? "not measured" : `${x(e)} ${e < t ? "✓" : "✗"}`;
function R(e) {
	return e === "cut" ? "the Reolink protocol cut" : e === "file" ? "the recording's download" : "?";
}
function z(e) {
	let t = [];
	typeof e.first_fragment_ms == "number" && t.push(`first fragment ${Math.round(e.first_fragment_ms)} ms`), typeof e.slot_ms == "number" && t.push(`slot ${Math.round(e.slot_ms)} ms${e.borrowed ? " (the download's)" : ""}`), e.login === "new" ? t.push(`login (an extra user)${typeof e.login_ms == "number" ? ` ${Math.round(e.login_ms)} ms` : ""}`) : e.login && t.push("login shared"), typeof e.reply_ms == "number" && t.push(`reply ${Math.round(e.reply_ms)} ms`), e.gave_way && t.push(`gave way to another viewer ${String(e.gave_way)}×`), t.push(`${e.fragments ?? 0} fragments, ${((e.bytes ?? 0) / 1e6).toFixed(1)} MB`), typeof e.mbit_s == "number" && t.push(`${e.mbit_s} Mbit/s`), t.push(e.error ? `error ${e.error}` : e.complete ? "complete" : e.running ? "running" : "stopped");
	let n = e.mux;
	if (n) {
		let e = n.rate_source ?? (n.rate_learned ? "learned" : "nominal");
		t.push(`placed by ${n.anchor ?? "?"}, counter ${n.counter_rate ?? "?"}/s${e === "nominal" ? "" : ` (${e})`}`), n.foreign_skipped && t.push(`${String(n.foreign_skipped)} blocks of another cut skipped`);
	}
	return typeof e.mux_ms == "number" && t.push(`mux ${Math.round(e.mux_ms)} ms`), `Reolink protocol cut: ${t.join(", ")}`;
}
function B(e) {
	return e ? e.enabled ? `Reolink protocol: ${e.logged_in} host(s) logged in now, ${e.logins} logins, ${e.logouts} logouts, ${e.cuts_running} cuts running` + (e.unsupported?.length ? `; not supported by ${String(e.unsupported.length)} device(s): ${e.unsupported.join("; ")}` : "") : "Reolink protocol: off (turned off in the options)" : "Reolink protocol: no statistics";
}
function V(e, t) {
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
function H(e, t) {
	let n = e.find((e) => e.start <= t && t < e.end);
	if (!n) return "in no recording";
	let r = t - n.start, i = n.end - t, a = (e) => e < 1e4 ? `${(e / 1e3).toFixed(1)} s` : C(e), o = C(n.end - n.start);
	return r <= i ? `${a(r)} into a ${o} recording` : `${a(i)} before the end of a ${o} recording`;
}
function U(e) {
	let t = e.answered.length + e.missed.length, n = e.answered.map((e) => e.ms).sort((e, t) => e - t), r = n.length ? n[Math.floor((n.length - 1) / 2)] : void 0, i = /* @__PURE__ */ new Map();
	for (let t of e.answered) i.set(t.source, (i.get(t.source) ?? 0) + 1);
	let a = [...i].map(([e, t]) => `${e} ${String(t)}`).join(", "), o = /* @__PURE__ */ new Map();
	for (let t of e.missed) o.set(t, (o.get(t) ?? 0) + 1);
	let s = [...o].map(([e, t]) => `${String(t)}: ${e}`).join("; ");
	return `${String(e.answered.length)} of ${String(t)}` + (r === void 0 ? "" : `, median ${x(r)}${a ? ` (${a})` : ""}`) + (s ? ` · none for ${s}` : "");
}
var W = (e) => {
	if (!e.length) return;
	let t = [...e].sort((e, t) => e - t);
	return t[Math.floor((t.length - 1) / 2)];
};
function G(e) {
	let t = e.paints, n = t.find((e) => e.interval !== void 0)?.interval ?? 4e3, r = t.filter((t) => t.wall <= e.movedMs), i = r.slice(1).map((e, t) => e.wall - (r[t]?.wall ?? e.wall)), a = t.map((e) => e.at - e.time), o = t.at(-1), s = {};
	for (let e of t) s[e.source] = (s[e.source] ?? 0) + 1;
	let c = {
		pictures: t.length,
		onTime: a.filter((e) => e >= -500 && e <= n + 500).length,
		interval: n,
		sources: s
	}, l = W(i), u = W(r.map((e) => e.pointer - e.time));
	return t[0] && (c.firstMs = t[0].wall), l !== void 0 && (c.gapMs = l), a.length && (c.before = [Math.min(...a) / 1e3, Math.max(...a) / 1e3]), u !== void 0 && (c.lagMs = u), o && (c.restMs = Math.abs(e.rest - o.time)), c;
}
var K = (e) => e.restMs !== void 0 && e.restMs <= e.interval + 500;
function q(e, t) {
	if (!e.pictures) return `no picture in ${String(t.asked)} asked${t.missed ? ` (${String(t.missed)} missed${t.lastMiss ? `, last: ${t.lastMiss}` : ""})` : ""}` + (t.paintFailure ? `; they could not be shown: ${t.paintFailure}` : "");
	let n = Object.entries(e.sources).map(([e, t]) => `${e} ${String(t)}`).join(", ");
	return f(e.pictures, "picture") + (e.firstMs === void 0 ? "" : `, the first after ${(e.firstMs / 1e3).toFixed(2)} s`) + (e.gapMs === void 0 ? "" : `, a new one every ${(e.gapMs / 1e3).toFixed(2)} s (median)`) + `, ${String(e.onTime)} of ${String(e.pictures)} within the camera's ${(e.interval / 1e3).toFixed(1)} s of their moment` + (e.before ? ` (${e.before[0].toFixed(1)} to ${e.before[1].toFixed(1)} s before)` : "") + (e.lagMs === void 0 ? "" : `, ${(e.lagMs / 1e3).toFixed(1)} s behind the moving pointer`) + (e.restMs === void 0 ? "" : `; at rest, ${(e.restMs / 1e3).toFixed(1)} s from the pointer`) + ` · ${n}` + (t.missed ? ` · ${String(t.missed)} of ${String(t.asked)} asked missed${t.lastMiss ? ` (last: ${t.lastMiss})` : ""}` : "");
}
function J(e, t = 250) {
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
function Y(e, t, n) {
	let r = [...e].reverse().find((e) => e.start <= n && e.end > t);
	return !r || n < r.end ? n : Math.max(t, Math.min(n, r.end - 2e3));
}
var X = [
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
function Z(e) {
	return !/Tailscale|Nabu Casa/.test(e);
}
var Q = "reolink-viewer-check-running";
function $() {
	try {
		return window.localStorage;
	} catch {
		return;
	}
}
async function te(e) {
	let t;
	try {
		let e = $()?.getItem(Q);
		if (!e) return;
		t = JSON.parse(e), $()?.removeItem(Q);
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
var ne = (e) => e.callWS({ type: "reolink_viewer/playback/check_reports" }), re = class extends r {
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
                <span class="grade">${a[e.grade]}</span>
                <span class="what">
                  <span>${e.text}</span>
                  ${e.advice ? n`<span class="advice">${e.advice}</span>` : t}
                </span>
              </li>`)}
          </ul>
          ${r.length > 1 ? n`<p class="key">${r.map((e) => `${a[e]}: ${o[e]}`).join(" · ")}</p>` : t}` : t}`;
	}
	static styles = [i, e`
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
customElements.get("rv-findings") || customElements.define("rv-findings", re);
//#endregion
export { R as A, m as B, N as C, y as D, J as E, T as F, l as H, L as I, f as L, V as M, $ as N, F as O, G as P, p as R, H as S, Y as T, u as U, c as V, B as _, I as a, x as b, z as c, U as d, A as f, Z as g, D as h, b as i, C as j, P as k, w as l, ne as m, X as n, K as o, g as p, j as r, v as s, Q as t, q as u, ee as v, E as w, te as x, S as y, d as z };
