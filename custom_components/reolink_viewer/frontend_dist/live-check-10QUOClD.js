import { a as e, n as t, r as n, t as r } from "./lit-DdRjbP0M.js";
import { Bt as i, C as a, G as o, Ht as s, J as c, K as l, O as u, P as d, Q as f, Rt as p, T as m, U as h, V as g, Vt as _, W as ee, X as v, Y as te, Z as y, ct as ne, dt as b, et as x, g as re, gt as ie, ht as S, k as ae, m as C, n as w, q as T, v as E, vt as D, w as oe, yt as O } from "./live-gOWIgM1B.js";
import { $ as se, st as ce } from "./home-D1B1CO9f.js";
import { a as k, i as le, n as ue, o as A, r as j, t as M } from "./findings-Boh1MIbT.js";
import { d as de, m as fe, p as pe, r as me } from "./check-Bv1wnAuT.js";
//#region src/live/check.ts
var N = [
	"Desktop Chrome, LAN",
	"Desktop Chrome, Tailscale",
	"Desktop Chrome, Nabu Casa",
	"iPhone app, Wi-Fi (local)",
	"iPhone app, Tailscale",
	"iPhone app, Nabu Casa",
	"Other"
], P = 2e4, F = 12e3, I = 1e4, L = 2e3, R = 15e3, z = 1e3, he = 1e4, B = class extends Error {}, ge = 2e3, _e = 4e3, V = (e) => new Promise((t) => setTimeout(t, e)), ve = class {
	_hass;
	options;
	_stage;
	_onChange;
	id;
	lines = [];
	running = !1;
	status = "";
	plainStatus = "";
	afterFrameMs = 300;
	_stopped = !1;
	_session;
	_lastSave = 0;
	_saving = Promise.resolve();
	_ice = [];
	_measured = [];
	_posters = [];
	_capacity = [];
	_capacityFailed = [];
	_chosen = [];
	constructor(e, t, n, r = () => void 0) {
		this._hass = e, this.options = t, this._stage = n, this._onChange = r, this.id = `live-${(/* @__PURE__ */ new Date()).toISOString().slice(0, 19)}-${Math.random().toString(36).slice(2, 6)}`;
	}
	get text() {
		return this.lines.join("\n");
	}
	stop() {
		this._stopped = !0, this._session?.close();
	}
	async run() {
		this.running = !0;
		try {
			this.plainStatus = "Getting ready", await this._header();
			let e = await this._cameras();
			this._chosen = e, this.plainStatus = "Loading a still picture of each camera", await this._ourImages(e), await this._hdChoices(e);
			for (let [t, n] of e.entries()) {
				this.plainStatus = `Measuring ${n.name}, camera ${String(t + 1)} of ${String(e.length)}`;
				for (let e of n.connections) for (let t of this.options.streams) await this._measureStream(n, e, t);
			}
			this.options.capacity && (this.plainStatus = "Testing how many streams each NVR serves at once", await this._capacityTests()), this._summary(e);
		} catch (e) {
			this._log(e instanceof B ? "Stopped." : `Check failed: ${s(e).message}`);
		} finally {
			this._session?.close(), await this._go2rtcLog(), this.running = !1, this.status = "", this.plainStatus = "", this._log(`Done at ${(/* @__PURE__ */ new Date()).toLocaleTimeString()}.`), await this._save(!0);
		}
		return this.text;
	}
	async _go2rtcLog() {
		let e = (await O(this._hass).catch(() => void 0))?.go2rtc.log;
		if (e?.length) {
			this._log(""), this._log(`go2rtc log (last ${String(e.length)} lines):`);
			for (let t of e) this._log(`  ${t}`);
		}
	}
	_log(e) {
		this.lines.push(e), this._onChange(), performance.now() - this._lastSave > he && this._save(!1);
	}
	_status(e) {
		this.status = e, this._onChange();
	}
	_save(e) {
		return this._lastSave = performance.now(), this._saving = this._saving.then(() => this._hass.callWS({
			type: "reolink_viewer/playback/check_report",
			report_id: this.id,
			setup: `${h}${this.options.setup}`,
			text: this.text,
			done: e
		})).then(() => void 0).catch(() => void 0), this._saving;
	}
	_checkStopped() {
		if (this._stopped) throw new B();
	}
	async _header() {
		let e = this._hass.user?.is_admin === !0;
		this._log(`Reolink Viewer live check v${ce} · ${this.options.setup} · ${(/* @__PURE__ */ new Date()).toLocaleString()}`), this._log(`Browser: ${de(navigator.userAgent)} · page ${E(location.hostname)} over ${location.protocol.replace(":", "")} · screen ${screen.width}×${screen.height} @${window.devicePixelRatio}x`), this._log(`User agent: ${navigator.userAgent}`);
		let t = u(), n = t ? window[t] : void 0;
		this._log(`MSE: ${t ?? "none"}${n ? `, takes ${c((e) => n.isTypeSupported(e)) || "none of go2rtc's codecs"}` : ""}`), this._log(`WebRTC receives: ${xe()}`);
		let r = await b(this._hass).catch(() => []);
		this._ice = v(r), this._log(`ICE servers (Home Assistant's): ${l(r)}`);
		let i = this.options;
		this._log(`Streams: ${i.streams.join(", ")} · warm: ${i.warm && e ? "yes" : e ? "no" : "no (not an admin)"} · Home Assistant's view: ${i.stock ? "yes" : "no"} · capacity test: ${i.capacity && e ? `yes${(i.capacityMains ?? 1) > 1 ? ` (${String(i.capacityMains)} mains)` : ""}` : "no"}`);
		let a = performance.now(), o = (await O(this._hass)).go2rtc;
		this._log(`go2rtc: ${o.state}${o.version ? ` ${o.version}` : ""}${o.binary ? ` (${o.binary === "system" ? "Home Assistant's binary" : "downloaded, checksum verified"})` : ""}${o.error ? ` · error: ${o.error}` : ""} · restarts ${o.restarts} · WebRTC port ${o.webrtc_port} · status in ${Math.round(performance.now() - a)} ms`);
	}
	async _cameras() {
		let { cameras: e } = await S(this._hass), t = this.options.cameraIds?.length ? new Set(this.options.cameraIds) : void 0, n = e.filter((e) => !t || t.has(e.id));
		return this._log(`Cameras: ${n.map((e) => `${e.name}${e.connections.length > 1 ? ` (${e.connections.map((e) => e.via).join(" + ")})` : ""}`).join(", ")}`), n;
	}
	async _ourImages(e) {
		this._checkStopped(), this._status("our pictures");
		let t = /* @__PURE__ */ new Map(), n, r = () => void 0, i = performance.now(), a;
		this._log("");
		try {
			a = await _(this._hass, (e) => {
				n ??= performance.now() - i;
				for (let [n, r] of Object.entries(e.images)) t.set(n, r);
				r();
			});
		} catch (e) {
			this._log(`First images (ours): failed (${s(e).message})`);
			return;
		}
		let o = () => new Promise((e) => {
			r = e, setTimeout(e, 100);
		});
		try {
			let r = i + R;
			for (; n === void 0 && performance.now() < r;) await o();
			if (n === void 0) {
				this._log(`First images (ours): no list in ${y(R)}`);
				return;
			}
			this._log(`First images (ours, kept on the server): listed in ${Math.round(n)} ms`);
			for (let r of e) {
				this._checkStopped();
				let e = performance.now();
				for (; !t.has(r.id) && performance.now() < e + R;) await o();
				let i = t.get(r.id);
				if (!i) {
					this._log(`  ${r.name}: none in ${y(R)}`);
					continue;
				}
				let a = performance.now() - e, s = await U(i.url);
				s.ms !== void 0 && this._posters.push({
					kind: "ours",
					ms: n + a + s.ms,
					cameraId: r.id
				});
				let c = Math.max(0, Date.now() - i.taken) / 1e3;
				this._log(`  ${r.name}: ${s.text}, taken ${c < 100 ? c.toFixed(1) : Math.round(c)} s before` + (a >= 50 ? ` (none kept: waited ${Math.round(a)} ms for it)` : ""));
			}
		} finally {
			await a().catch(() => void 0);
		}
	}
	async _hdChoices(e) {
		this._log(""), this._log("Full screen (HD), in this browser:");
		for (let t of e) {
			let e = g(t);
			e && this._log(`  ${t.name}: ${(await ae(e)).reason}`);
		}
	}
	async _measureStream(e, t, n) {
		this._checkStopped();
		let r = {
			connectionId: t.connection_id,
			stream: n
		}, i = t.streams[n], a = t.via === "nvr" ? `via ${t.entry_title}` : "direct";
		if (this._log(""), !i) {
			this._log(`${e.name}${e.model ? ` (${e.model})` : ""} · ${a} · ${n}: not served by this connection`);
			return;
		}
		this._log(`${e.name}${e.model ? ` (${e.model})` : ""} · ${a} · ${f(n, i.encoding)}`);
		let o = `${e.name} ${a} ${n}`, c = (r, i, a) => {
			this._measured.push({
				cameraId: e.id,
				camera: e.name,
				connection: t,
				stream: n,
				phase: r,
				transport: i,
				result: a
			});
		}, l = [], u = (e.keep_warm_entity ? this._hass.states[e.keep_warm_entity]?.state === "on" : !1) && n === "sub" && g(e) === t, d = u ? "kept warm by its switch; turn it off to measure cold" : "a viewer kept it running";
		for (let e of ["WebRTC", "MSE"]) {
			this._status(`${o}: cold ${e}`);
			let t = !u && await this._waitCold(r), n = await this._session_(e, r, P);
			c("cold", e, n), l.push(`${e} ${H(n)}${t ? "" : ` (${d}: not cold)`}`), e === "MSE" && l.push(...await this._videoOnly(n, r, P, o));
		}
		if (this._log(`  cold: ${l.join(" · ")}`), this.options.stock) {
			let e = i.entity_id;
			if (!e) this._log(`  Home Assistant's view: no enabled camera entity for ${n}`);
			else {
				this._status(`${o}: Home Assistant's view`);
				let t = await this._stockPoster(e), n = await this._stock(e);
				c("stock", "WebRTC", n), this._log(`  Home Assistant's view (${e}): snapshot ${t} · WebRTC ${H(n)}`);
			}
		}
		if (this.options.warm && this._hass.user?.is_admin) {
			if (t.is_battery) {
				this._log("  warm: not measured (battery camera: never kept warm)");
				return;
			}
			this._status(`${o}: keeping it warm`);
			let e = performance.now(), n;
			try {
				({key_frame: n} = await p(this._hass, r, !0));
			} catch (e) {
				this._log(`  warm: keeping it warm failed: ${s(e).message}`);
				return;
			}
			let i = performance.now() - e;
			try {
				await this._pause(L);
				let e = await this._frame(r), t = [];
				for (let e of ["WebRTC", "MSE"]) {
					this._status(`${o}: warm ${e}`);
					let n = await this._session_(e, r, F);
					c("warm", e, n), t.push(`${e} ${H(n)}`), e === "MSE" && t.push(...await this._videoOnly(n, r, F, o));
				}
				let a = (await D(this._hass, r).catch(() => void 0))?.cache, s = n ? `key frame cached in ${y(i)}` : `no key frame in ${y(i)}`;
				this._log(`  warm (${s}${ee(a)}): frame ${e} · ${t.join(" · ")}`);
			} finally {
				await p(this._hass, r, !1).catch(() => void 0);
			}
		}
	}
	async _waitCold(e) {
		let t = performance.now() + I;
		for (; performance.now() < t;) {
			if (this._checkStopped(), !(await D(this._hass, e).catch(() => void 0))?.state?.active) return !0;
			await V(250);
		}
		return !1;
	}
	async _pause(e) {
		let t = performance.now() + e;
		for (; performance.now() < t;) this._checkStopped(), await V(Math.min(250, t - performance.now()));
	}
	async _session_(e, t, n) {
		return this._watch((r) => e === "WebRTC" ? new oe(this._hass, r, t, this._ice, n) : new a(this._hass, r, t, n));
	}
	async _videoOnly(e, t, n, r) {
		return !e.ok || e.firstFrameMs === void 0 || !("appended" in e.steps) || e.firstFrameMs - e.steps.appended <= z ? [] : (this._status(`${r}: MSE video only`), [`MSE video only ${H(await this._watch((e) => new a(this._hass, e, t, n, location.href, !0)))}`]);
	}
	_stock(e) {
		return this._watch((t) => new m(this._hass, t, e, P));
	}
	async _watch(e) {
		this._checkStopped();
		let t = document.createElement("video");
		this._stage.replaceChildren(t);
		let n = e(t);
		this._session = n;
		try {
			let e = await n.done;
			return e.ok && await V(this.afterFrameMs), e;
		} finally {
			n.close(), this._session = void 0, t.remove();
		}
	}
	async _stockPoster(e) {
		let t = this._hass.states[e]?.attributes.entity_picture;
		if (typeof t != "string") return "no picture";
		let n = await U(`${t}${t.includes("?") ? "&" : "?"}_=${Date.now()}`);
		return n.ms !== void 0 && this._posters.push({
			kind: "HA snapshot",
			ms: n.ms
		}), n.text;
	}
	async _frame(e) {
		try {
			let { path: t } = await ie(this._hass, e), n = await U(t);
			return n.ms !== void 0 && this._posters.push({
				kind: "go2rtc frame",
				ms: n.ms
			}), n.text;
		} catch (e) {
			return `failed (${s(e).message})`;
		}
	}
	async _capacityTests() {
		if (!this._hass.user?.is_admin) {
			this._log(""), this._log("Capacity test: not run (admins only).");
			return;
		}
		let e = await ne(this._hass);
		for (let t of e.hosts) {
			this._checkStopped();
			let e = t.name ?? t.id;
			this._log("");
			let n = this.options.capacityMains ?? 1;
			this._log(`Capacity test: ${e} (sub streams one by one, then ${n > 1 ? `${String(n)} mains` : "a main"}, then a recording download)`), this._status(`capacity test: ${e}`);
			let r = await this._capacity_(t.id, (t) => {
				this._status(`capacity test: ${e}: ${t}`);
			});
			if ("message" in r) this._log(`  failed: ${r.message}${r.advice ? ` ${r.advice}` : ""}`), this._capacityFailed.push({
				host: e,
				...r
			});
			else {
				this._capacity.push({
					host: e,
					report: r
				});
				for (let e of o(r)) this._log(e);
			}
		}
	}
	_capacity_(e, t) {
		return new Promise((n) => {
			let r, a = !1, o = (e) => {
				a || (a = !0, r?.().catch(() => void 0), n(e));
			}, c = this.options.capacityMains ?? 1;
			i(this._hass, e, (e) => {
				e.type === "progress" ? t(e.message) : e.type === "result" ? o(e.report) : o(e.advice ? {
					message: e.message,
					advice: e.advice
				} : { message: e.message });
			}, c > 1 ? { mains: c } : {}).then((e) => {
				r = e, a && e().catch(() => void 0);
			}).catch((e) => {
				o({ message: s(e).message });
			});
		});
	}
	inShort(e = !this.running) {
		let t = [], n = [], r = [], i = 0, a = 0, o = (e) => {
			let t = e.filter((e) => e.result.ok).map((e) => e.result.firstFrameMs ?? 0);
			return t.length ? Math.min(...t) : void 0;
		};
		for (let e of this._chosen) {
			let s = g(e), c = this._measured.filter((t) => t.cameraId === e.id && t.connection === s), l = c.filter((e) => e.phase === "cold");
			if (!l.length) continue;
			i += 1;
			let u = l.filter((e) => e.stream === "sub"), d = o(u.length ? u : l);
			if (d === void 0) {
				a += 1, t.push({
					grade: "problem",
					text: `${e.name}: live video did not start.`,
					advice: "Check that the camera is online (for example in the Reolink app), then run the check again."
				});
				continue;
			}
			n.push(d);
			let f = u.length ? o(l.filter((e) => e.stream !== "sub")) : void 0, p = o(c.filter((e) => e.phase === "warm" && e.stream === "sub")), m = A(d, ge, _e);
			m === "slow" && r.push(e.name);
			let h = [`live video starts in ${k(d)}`];
			f !== void 0 && h.push(`full screen in HD in ${k(f)}`), p !== void 0 && h.push(`kept warm, in ${k(p)}`);
			let _;
			m !== "good" && s?.is_battery ? _ = "Battery cameras wake up before they stream, so a few seconds is normal." : m !== "good" && e.keep_warm_entity && this._hass.states[e.keep_warm_entity]?.state !== "on" && (_ = "Turn on its “keep live view warm” switch in Home Assistant to make it start faster" + (p === void 0 ? "." : ` (about ${k(p)} here).`)), t.push({
				grade: m,
				text: `${e.name}: ${h.join("; ")}.`,
				..._ ? { advice: _ } : {}
			});
		}
		let s = this._posters.filter((e) => e.kind === "ours").map((e) => e.ms), c = j(s);
		c !== void 0 && t.push({
			grade: A(c, 1e3, 2500),
			text: `A still picture of each camera shows in ${c < 100 ? "" : "about "}${k(c)}, while its live video starts.`
		});
		let l = this._measured.filter((e) => e.phase === "stock"), u = [];
		for (let e of l) {
			let t = o(this._measured.filter((t) => t.connection === e.connection && t.stream === e.stream && t.phase !== "stock"));
			t !== void 0 && e.result.ok && u.push([t, e.result.firstFrameMs ?? 0]);
		}
		if (u.length) {
			let e = u.filter(([e, t]) => e < t).length, n = j(u.map(([e]) => e)) ?? 0, r = j(u.map(([, e]) => e)) ?? 0;
			t.push({
				grade: "note",
				text: `Compared with Home Assistant's own camera view: this viewer was quicker on ${String(e)} of ${M(u.length, "stream")} (typically ${k(n)} against ${k(r)}).`
			});
		}
		let d = this._measured.filter((e) => e.transport === "WebRTC" && e.phase !== "stock"), f = this._measured.some((e) => e.transport === "MSE" && e.result.ok);
		d.length && !d.some((e) => "connected" in e.result.steps) && f && t.push({
			grade: "note",
			text: "WebRTC could not connect from this device, so live video used the viewer's other way of streaming (MSE), which worked."
		});
		for (let { host: e, report: n } of this._capacity) {
			let r = n.verdict.first_failing_level, i = new Set(n.no_video ?? []);
			if (r === null) {
				let r = Math.max(0, ...n.levels.map((e) => e.streams.filter((e) => !i.has(e.stream)).length));
				t.push({
					grade: "good",
					text: `${e} kept up with ${M(r, "video stream")} at once.`
				});
			} else {
				let i = n.levels.find((e) => e.level === r)?.streams.length;
				t.push({
					grade: "slow",
					text: `${e} struggled with ${i === void 0 ? "several streams" : M(i, "video stream")} at once.`,
					advice: "Keep fewer of its cameras warm, or watch fewer of them in full screen at the same time."
				});
			}
			for (let n of i) {
				let [, r = n, i] = /^(.*) (main|ext|sub)$/.exec(n) ?? [], a = i === "main" ? "full-resolution stream" : i === "sub" ? "lighter stream" : "stream";
				t.push({
					grade: "note",
					text: `${r}'s ${a} sent no video in ${e}'s capacity test, while a stream added after it played: the camera's, not ${e}'s limit.`,
					advice: "If its picture does not play in the Reolink app either, restart the camera."
				});
			}
			let a = (n.main_left_out ?? []).map((e) => e.camera);
			a.length && t.push({
				grade: "note",
				text: a.length === 1 ? `${e}'s capacity test left out ${a.join("")}'s full-resolution stream: it sent no video, even on its own.` : `${e}'s capacity test left out the full-resolution streams of ${ye(a)}: they sent no video, even on their own.`,
				advice: `If ${a.length === 1 ? "its full picture does" : "their full pictures do"} not play in the Reolink app either, restart ${a.length === 1 ? "the camera" : "those cameras"}.`
			});
		}
		for (let { host: e, message: n, advice: r } of this._capacityFailed) t.push({
			grade: "note",
			text: `${e}'s capacity test could not run${/^[A-Z]/.test(n) ? "." : ":"} ${n}${/[.!?]$/.test(n) ? "" : "."}`,
			...r ? { advice: r } : {}
		});
		let p = j(n), m = i - a, h = a ? `${String(m)} of ${M(i, "camera")} started live video; ${String(a)} did not` : `${i === 1 ? "The camera" : i === 2 ? "Both cameras" : `All ${M(i, "camera")}`} started live video` + (p === void 0 ? "" : `, typically in ${k(p)}`), _ = r.length ? `; ${String(r.length)} ${r.length === 1 ? "is" : "are"} slow: ${r.join(", ")}` : "";
		return {
			headline: i ? `${e ? "" : "So far: "}${h}${_}.` : e ? "No camera was measured." : "Measuring…",
			findings: t
		};
	}
	_summary(e) {
		let t = this._measured;
		this._log("");
		for (let e of ue(this.inShort(!0))) this._log(e);
		this._log(""), this._log("Summary:");
		let n = t.filter((e) => e.transport === "WebRTC" && e.phase !== "stock"), r = n.filter((e) => "connected" in e.result.steps), i = be(r.map((e) => `${e.result.pair?.local ?? "?"} ↔ ${e.result.pair?.remote ?? "?"}`));
		this._log(`- WebRTC connected ${r.length} of ${n.length} sessions${i ? ` (${i})` : ""}`);
		for (let e of ["cold", "warm"]) for (let n of ["WebRTC", "MSE"]) for (let r of [["sub"], ["main", "ext"]]) {
			let i = t.filter((t) => t.phase === e && t.transport === n && r.includes(t.stream)).filter((e) => e.result.ok).map((e) => e.result.firstFrameMs ?? 0), a = t.filter((t) => t.phase === e && t.transport === n && r.includes(t.stream)).length;
			a && this._log(`- ${e} ${n}, ${r.join("/")}: median ${y(T(i))}, ${i.length} of ${a} played` + (i.length ? ` (${y(Math.min(...i))}–${y(Math.max(...i))})` : ""));
		}
		let a = t.filter((e) => e.phase === "stock");
		if (a.length) {
			let e = 0, n = 0;
			for (let r of a) {
				let i = t.filter((e) => e.connection === r.connection && e.stream === r.stream && e.phase !== "stock" && e.result.ok), a = i.length ? Math.min(...i.map((e) => e.result.firstFrameMs ?? Infinity)) : void 0;
				a !== void 0 && r.result.ok && (n += 1, a < (r.result.firstFrameMs ?? Infinity) && (e += 1));
			}
			let r = a.filter((e) => e.result.ok).map((e) => e.result.firstFrameMs ?? 0);
			this._log(`- Home Assistant's view: median ${y(T(r))}, ${r.length} of ${a.length} played; ours (best of cold/warm) faster on ${e} of ${n}`);
		}
		for (let e of [
			"ours",
			"HA snapshot",
			"go2rtc frame"
		]) {
			let t = this._posters.filter((t) => t.kind === e).map((e) => e.ms);
			t.length && this._log(`- first image, ${e}: median ${y(T(t))} (${t.length}), slowest ${y(Math.max(...t))}`);
		}
		for (let n of e.filter((e) => e.connections.length > 1)) {
			let e = n.connections.map((e) => {
				let n = t.filter((t) => t.connection === e && t.stream === "sub" && t.phase === "cold" && t.result.ok), r = T(n.map((e) => e.result.firstFrameMs ?? 0));
				return `${e.via === "nvr" ? "via NVR" : "direct"} cold sub ${y(r)}`;
			});
			this._log(`- ${n.name}: ${e.join(" vs ")}`);
		}
		for (let { host: e, report: t } of this._capacity) {
			let n = t.verdict;
			this._log(`- capacity ${e}: ${n.first_failing_level === null ? `kept up at every level (${t.levels.length})` : `level ${n.first_failing_level} fails or slows down (${n.reasons.join("; ")})`}`);
		}
	}
};
function H(e) {
	let t = Object.entries(e.steps).filter(([e]) => [
		"answer",
		"connected",
		"url",
		"open",
		"mime",
		"first data",
		"appended"
	].includes(e)).sort(([, e], [, t]) => e - t).map(([e, t]) => `${e} ${t} ms`), n = e.pair, r = n?.local ? `${n.local} ↔ ${n.remote ?? "?"}${n.rttMs === void 0 ? "" : `, rtt ${n.rttMs} ms`}` : void 0, i = [n?.codec ?? e.mse?.mime.replace(/^video\/mp4; codecs=/, "").replace(/"/g, ""), e.width ? `${e.width}×${e.height}` : void 0].filter(Boolean).join(" "), a = [
		t.join(", "),
		r,
		i
	].filter(Boolean).join("; ");
	return e.ok ? `${y(e.firstFrameMs)}${a ? ` (${a})` : ""}` : `✗ ${e.error ?? "failed"}${a ? ` (${a})` : ""}`;
}
function ye(e) {
	return e.length < 2 ? e.join("") : `${e.slice(0, -1).join(", ")} and ${e.at(-1) ?? ""}`;
}
function be(e) {
	let t = /* @__PURE__ */ new Map();
	for (let n of e) t.set(n, (t.get(n) ?? 0) + 1);
	return [...t].map(([e, t]) => `${t}× ${e}`).join(", ");
}
function xe() {
	let e = typeof RTCRtpReceiver < "u" ? RTCRtpReceiver.getCapabilities("video") : null;
	return e ? [...new Set(e.codecs.map((e) => e.mimeType.replace(/^video\//, "")).filter((e) => !/rtx|red|ulpfec|flexfec/i.test(e)))].join(", ") : "unknown";
}
function U(e) {
	return new Promise((t) => {
		let n = performance.now(), r = new Image(), i = setTimeout(() => {
			t({ text: "timed out" });
		}, R);
		r.onload = () => {
			clearTimeout(i);
			let e = performance.now() - n;
			t({
				ms: e,
				text: `${Math.round(e)} ms (${r.naturalWidth}×${r.naturalHeight})`
			});
		}, r.onerror = () => {
			clearTimeout(i), t({ text: "failed" });
		}, r.src = e;
	});
}
//#endregion
//#region src/types.ts
var W = [
	"sub",
	"main",
	"ext"
], Se = [
	1,
	3,
	5,
	10
], Ce = `${h}Picture integrity`;
function we(e) {
	return e === "ext" ? "HTTP-FLV" : "RTSP";
}
function Te(e) {
	return e !== "ext";
}
var G = 8;
function K(e, t) {
	return e.failed ? `not decoded (${e.failed})` : `${String(e.errors)} decoder error${e.errors === 1 ? "" : "s"} in ${String(e.windows_with_errors)} of ${String(e.windows)} ${String(t)}-second windows (${String(e.frames)} frames, ${e.seconds.toFixed(0)} s)`;
}
function q(e) {
	return `${(e.bytes / 1e6).toFixed(1)} MB, ${e.fps === null ? "?" : e.fps.toFixed(1)} fps${e.error ? `; ended early: ${e.error}` : ""}`;
}
function J(e) {
	return e.length ? `; errors at ${e.slice(0, G).map((e) => e.slice(11, 19)).join(", ")}${e.length > G ? ", …" : ""} UTC` : "";
}
function Y(e) {
	let t = e.against === "flv", n = e.live, r = [
		`Picture integrity · ${e.camera} · ${e.stream} (${e.protocol.toUpperCase()})${t ? " against HTTP-FLV" : ""} via ${e.via} · ${String(e.minutes)} min · ${e.started}`,
		`Verdict: ${e.verdict}`,
		`${t ? "RTSP" : "Live"}: ${K(n.decoded, e.window_s)}; ${q(n)}${J(n.error_at)}`,
		...n.decoded.lines.map((e) => `  ${e}`)
	], i = e.reference, a = `${t ? "HTTP-FLV" : "Recording"} (${i.stream})`;
	if (i.decoded) {
		let t = i.capture ? q(i.capture) : `${(i.bytes / 1e6).toFixed(1)} MB`;
		r.push(`${a}: ${K(i.decoded, e.window_s)}; ${t}${J(i.error_at)}`), r.push(...i.decoded.lines.map((e) => `  ${e}`));
	} else r.push(`${a}: none (${i.why_none ?? "?"})`);
	let o = e.strips.filter((e) => e.image).length, s = e.strips.filter((e) => e.error), c = e.strips.some((e) => e.with_reference);
	return r.push(`Frames: ${String(o)} compared${c ? t ? " (RTSP above HTTP-FLV)" : " (live above the recording)" : t ? " (RTSP only)" : " (live only)"}${s.length ? `; ${String(s.length)} not taken (${s[0]?.error ?? ""})` : ""}`), r.join("\n");
}
var Ee = class {
	hass;
	progress;
	_unsub;
	_stopped = !1;
	constructor(e, t) {
		this.hass = e, this.progress = t;
	}
	run(e, t, n, r = "recording") {
		return new Promise((i, a) => {
			let o = () => {
				let e = this._unsub;
				this._unsub = void 0, e && e().catch(() => void 0);
			};
			this.hass.connection.subscribeMessage((e) => {
				e.type === "progress" ? this.progress(e.message) : e.type === "result" ? (o(), i(e.report)) : (o(), a(Error(e.message)));
			}, {
				type: "reolink_viewer/live/integrity",
				connection_id: e,
				stream: t,
				minutes: n,
				against: r
			}).then((e) => {
				this._unsub = e, this._stopped && o();
			}, (e) => {
				a(e instanceof Error ? e : Error(String(e.message ?? e)));
			});
		});
	}
	stop() {
		this._stopped = !0;
		let e = this._unsub;
		this._unsub = void 0, e && e().catch(() => void 0);
	}
};
function X(e, t) {
	return e.callWS({
		type: "reolink_viewer/playback/check_report",
		report_id: `integrity-${t.started.replace(/[^0-9]/g, "").slice(0, 14)}`,
		setup: Ce,
		text: Y(t),
		done: !0
	});
}
//#endregion
//#region src/components/integrity-check.ts
var De = {
	sub: "Low",
	ext: "Medium",
	main: "High"
};
function Oe(e) {
	let t = [];
	for (let n of e) for (let e of n.connections) {
		let r = [
			"sub",
			"ext",
			"main"
		].filter((t) => e.streams[t]);
		if (!r.length) continue;
		let i = n.connections.length > 1 ? ` (${e.via === "nvr" ? "through the NVR" : "direct"})` : "";
		t.push({
			connectionId: e.connection_id,
			label: `${n.name}${i}`,
			streams: r,
			flv: !!e.streams.ext
		});
	}
	return t;
}
var ke = class extends r {
	static properties = {
		hass: { attribute: !1 },
		cameras: { attribute: !1 },
		_connection: { state: !0 },
		_stream: { state: !0 },
		_minutes: { state: !0 },
		_against: { state: !0 },
		_running: { state: !0 },
		_progress: { state: !0 },
		_report: { state: !0 },
		_error: { state: !0 },
		_copied: { state: !0 }
	};
	_run;
	constructor() {
		super(), this._connection = "", this._stream = "sub", this._minutes = 3, this._against = "flv", this._running = !1, this._progress = "", this._copied = !1;
	}
	disconnectedCallback() {
		super.disconnectedCallback(), this._run?.stop();
	}
	get _choices() {
		return Oe(this.cameras ?? []);
	}
	get _choice() {
		let e = this._choices;
		return e.find((e) => e.connectionId === this._connection) ?? e[0];
	}
	_streamOf(e) {
		return e.streams.includes(this._stream) ? this._stream : e.streams[0] ?? "sub";
	}
	_againstChoices(e) {
		return e ? e.flv && Te(this._streamOf(e)) ? ["flv", "recording"] : ["recording"] : [];
	}
	_againstOf(e) {
		let t = this._againstChoices(e);
		return t.includes(this._against) ? this._against : t[0] ?? "recording";
	}
	async run() {
		let e = this.hass, t = this._choice;
		if (!e || !t || this._running) return;
		let n = this._streamOf(t), r = this._againstOf(t), i = new Ee(e, (e) => {
			this._progress = e;
		});
		this._run = i, this._running = !0, this._report = void 0, this._error = void 0, this._copied = !1, this._progress = "starting";
		try {
			let a = await i.run(t.connectionId, n, this._minutes, r);
			return this._report = a, await X(e, a).catch(() => void 0), this.dispatchEvent(new CustomEvent("rv-integrity-saved", {
				bubbles: !0,
				composed: !0
			})), a;
		} catch (e) {
			this._error = s(e).message;
			return;
		} finally {
			this._running = !1, this._run = void 0;
		}
	}
	render() {
		let e = this._choices, r = this._choice, i = this._againstOf(r);
		return n`<h3>Picture integrity</h3>
      <p class="muted">
        Whether a camera's live picture arrives intact: a few minutes of one of its streams, as live view plays it,
        compared with the same stream read over HTTP-FLV at the same time, or with the recorder's recording of the same
        minutes (decoder errors, and frames side by side). It takes the minutes chosen and up to about two more.
      </p>
      <div class="form">
        <span class="label" id="integrity-camera">Camera</span>
        <div class="field">
          <select
            aria-labelledby="integrity-camera"
            ?disabled=${this._running || !e.length}
            @change=${(e) => {
			this._connection = e.target.value;
		}}
          >
            ${e.map((e) => n`<option value=${e.connectionId} ?selected=${e.connectionId === r?.connectionId}>
                  ${e.label}
                </option>`)}
          </select>
        </div>
        <span class="label" id="integrity-stream">Stream</span>
        <div class="field">
          <select
            aria-labelledby="integrity-stream"
            ?disabled=${this._running || !r}
            @change=${(e) => {
			this._stream = e.target.value;
		}}
          >
            ${(r?.streams ?? []).map((e) => n`<option value=${e} ?selected=${e === this._stream}>
                  ${De[e]} (${e}, ${we(e)})
                </option>`)}
          </select>
        </div>
        <span class="label" id="integrity-minutes">Minutes</span>
        <div class="field">
          <select
            aria-labelledby="integrity-minutes"
            ?disabled=${this._running}
            @change=${(e) => {
			this._minutes = Number(e.target.value);
		}}
          >
            ${Se.map((e) => n`<option value=${String(e)} ?selected=${e === this._minutes}>${String(e)}</option>`)}
          </select>
        </div>
        <span class="label" id="integrity-against">Compare with</span>
        <div class="field">
          <select
            aria-labelledby="integrity-against"
            ?disabled=${this._running || !r}
            @change=${(e) => {
			this._against = e.target.value;
		}}
          >
            ${this._againstChoices(r).map((e) => n`<option value=${e} ?selected=${e === i}>
                  ${e === "flv" ? "The same stream over HTTP-FLV, at the same time" : "The recording of the same minutes"}
                </option>`)}
          </select>
        </div>
      </div>
      <div class="actions">
        ${this._running ? n`<button @click=${() => this._run?.stop()}>Stop</button>` : n`<button
              class="primary"
              ?disabled=${!r}
              @click=${() => {
			this.run();
		}}
            >
              Check the picture
            </button>`}
      </div>
      ${this._running ? n`<p class="progress" aria-live="polite">${this._progress}…</p>` : t}
      ${this._error ? n`<div class="banner error" role="alert">${this._error}</div>` : t}
      ${this._report ? this._renderReport(this._report) : t}`;
	}
	_renderReport(e) {
		let t = this.hass?.config?.time_zone, r = Y(e), [i, a] = e.against === "flv" ? ["RTSP", "HTTP-FLV"] : ["live", "recording"];
		return n`<div class="result">
      <p class="verdict">${e.verdict}</p>
      <pre class="report">${r}</pre>
      <div class="actions">
        <button
          @click=${async () => {
			this._copied = await w(r);
		}}
        >
          ${this._copied ? "Copied" : "Copy report"}
        </button>
      </div>
      <div class="strips">
        ${e.strips.map((r) => n`<figure>
              ${r.image ? n`<img
                    src=${r.image}
                    alt=${`${e.camera} at ${C(Date.parse(r.at), t, !0)}: ${r.with_reference ? `${i} above, ${a} below` : i}`}
                  />` : n`<p class="muted">${r.error ?? "no frame"}</p>`}
              <figcaption class="small">
                ${C(Date.parse(r.at), t, !0)}${r.with_reference ? ` · ${i} (top), ${a} (bottom)` : ` · ${i}`}
              </figcaption>
            </figure>`)}
      </div>
      <p class="muted small">
        Look for smears, grey or green blocks, or frozen parts in the ${i} frames that the ${a} ones do not have.
        ${x("info")} The decoder can count no error on visibly broken video.
      </p>
    </div>`;
	}
	static styles = [d, e`
      :host {
        display: flex;
        flex-direction: column;
        gap: 10px;
        border-top: 2px solid var(--rv-rule-strong);
        padding-top: 10px;
      }
      h3,
      p {
        margin: 0;
      }
      .progress {
        font-family: var(--rv-font-cond);
        font-size: 19px;
        font-weight: 600;
      }
      .verdict {
        font-size: 17px;
        font-weight: 600;
      }
      .result {
        display: flex;
        flex-direction: column;
        gap: 10px;
      }
      .strips {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
        gap: 10px;
      }
      figure {
        margin: 0;
      }
      figure img {
        display: block;
        width: 100%;
        height: auto;
        background: var(--rv-board);
      }
      .small svg {
        width: 14px;
        height: 14px;
        vertical-align: -2px;
      }
    `];
};
customElements.get("rv-integrity-check") || customElements.define("rv-integrity-check", ke);
//#endregion
//#region src/components/live-check.ts
var Z = "reolink-viewer-live-check-setup", Ae = {
	sub: "Low (the live board)",
	ext: "Medium",
	main: "High (full screen)"
};
function Q(e) {
	return !/Tailscale|Nabu Casa/.test(e);
}
var $ = class extends r {
	static properties = {
		hass: { attribute: !1 },
		_status: { state: !0 },
		_cameras: { state: !0 },
		_setup: { state: !0 },
		_streams: { state: !0 },
		_warm: { state: !0 },
		_stock: { state: !0 },
		_capacity: { state: !0 },
		_mains: { state: !0 },
		_camera: { state: !0 },
		_check: { state: !0 },
		_checkText: { state: !0 },
		_checkStatus: { state: !0 },
		_reports: { state: !0 },
		_error: { state: !0 },
		_copied: { state: !0 },
		_shown: { state: !0 }
	};
	_loaded = !1;
	constructor() {
		super(), this._setup = je(), this._streams = [...W], this._warm = !0, this._stock = !0, this._capacity = !0, this._mains = 1, this._camera = "", this._checkText = "", this._checkStatus = "";
	}
	disconnectedCallback() {
		super.disconnectedCallback(), this._check?.stop();
	}
	updated() {
		this.hass && !this._loaded && (this._loaded = !0, this._load());
	}
	async _load() {
		let e = this.hass;
		if (e) {
			try {
				let [t, n] = await Promise.all([O(e), S(e)]);
				this._status = t, this._cameras = n.cameras;
			} catch (e) {
				this._error = s(e).message;
			}
			this._loadReports();
		}
	}
	async _loadReports() {
		if (this.hass) try {
			let { reports: e } = await me(this.hass);
			this._reports = e.filter((e) => e.setup.startsWith(h));
		} catch {
			this._reports = [];
		}
	}
	get _admin() {
		return this.hass?.user?.is_admin === !0;
	}
	async runCheck(e) {
		let t = this.hass, n = this.renderRoot.querySelector(".stage");
		if (!t || !n) throw Error("the page is not ready");
		if (this._check?.running) throw Error("a check is running");
		let r = new ve(t, {
			setup: e.setup,
			streams: e.streams ?? this._streams,
			warm: e.warm ?? this._warm,
			stock: e.stock ?? this._stock,
			capacity: e.capacity ?? (this._capacity && Q(e.setup)),
			capacityMains: e.capacityMains ?? this._mains,
			cameraIds: e.cameraIds ?? (this._camera ? [this._camera] : [])
		}, n, () => {
			this._checkText = r.text, this._checkStatus = r.plainStatus;
		});
		this._check = r, this._copied = void 0;
		try {
			return await r.run();
		} finally {
			this._checkStatus = "", this._loadReports(), this._refreshStatus();
		}
	}
	async _refreshStatus() {
		this.hass && (this._status = await O(this.hass).catch(() => this._status));
	}
	async _copy(e, t) {
		await w(e) ? this._copied = t : (this._copied = void 0, this._shown = t, se(this, "Copying is blocked here: select the text instead, or copy it from Saved reports on a computer", "error"));
	}
	render() {
		let e = this._check?.running === !0;
		return n`<p class="intro">
        How quickly each camera's live video starts on this device. The check plays each camera in turn
        for a few seconds, so it takes a few minutes: keep this page open and in front. It only watches;
        it changes no camera setting.
      </p>
      <p class="muted">
        Run it on each device you use, at home and away, and compare. Each run is saved, so you can read
        it later on any device.
      </p>
      ${this._renderStatus()}
      <div class="form">
        <span class="label" id="setup">This device and network</span>
        <div class="field">
          <select
            aria-labelledby="setup"
            .value=${this._setup}
            ?disabled=${e}
            @change=${(e) => {
			this._setup = e.target.value, Me(this._setup);
		}}
          >
            ${N.map((e) => n`<option value=${e} ?selected=${e === this._setup}>${e}</option>`)}
          </select>
        </div>
        <span class="label" id="cameras">Cameras</span>
        <div class="field">
          <select
            aria-labelledby="cameras"
            ?disabled=${e}
            @change=${(e) => {
			this._camera = e.target.value;
		}}
          >
            <option value="">All cameras</option>
            ${(this._cameras ?? []).map((e) => n`<option value=${e.id} ?selected=${e.id === this._camera}>${e.name}</option>`)}
          </select>
        </div>
        <span class="label">Video quality</span>
        <div class="field" role="group" aria-label="Video quality">
          ${W.map((t) => n`<label class="option"
              ><input
                type="checkbox"
                .checked=${this._streams.includes(t)}
                ?disabled=${e}
                @change=${(e) => {
			let n = e.target.checked;
			this._streams = W.filter((e) => e === t ? n : this._streams.includes(e));
		}}
              />${Ae[t]}</label
            >`)}
        </div>
        <span class="label">Also</span>
        <div class="field stack">
          <label class="option"
            ><input
              type="checkbox"
              .checked=${this._stock}
              ?disabled=${e}
              @change=${(e) => {
			this._stock = e.target.checked;
		}}
            />Compare with Home Assistant's own camera view</label
          >
          ${this._admin ? n`<label class="option"
                  ><input
                    type="checkbox"
                    .checked=${this._warm}
                    ?disabled=${e}
                    @change=${(e) => {
			this._warm = e.target.checked;
		}}
                  />Kept warm too: how fast cameras start when their connection is kept open</label
                >
                <label class="option"
                  ><input
                    type="checkbox"
                    .checked=${this._capacity}
                    ?disabled=${e}
                    @change=${(e) => {
			this._capacity = e.target.checked;
		}}
                  />NVR capacity test: how many streams each NVR serves at once (at home only)</label
                >
                ${this._capacity ? n`<label class="option nested"
                      >Full-resolution streams in it
                      <select
                        .value=${String(this._mains)}
                        ?disabled=${e}
                        @change=${(e) => {
			this._mains = Number(e.target.value);
		}}
                      >
                        <option value="1">1 (full screen)</option>
                        <option value="2">2</option>
                        <option value="3">3 (HD in the Wall's tiles)</option>
                      </select></label
                    >` : t}` : t}
        </div>
      </div>
      ${fe(this._setup, navigator.userAgent) ? n`<div class="banner warning" role="alert">
            “${this._setup}” is for another kind of device: pick the one for this device, so the report is
            filed under it.
          </div>` : t}
      <div class="actions run">
        ${e ? n`<button @click=${() => this._check?.stop()}>Stop</button>` : n`<button
              class="primary"
              ?disabled=${!this._streams.length || !this._cameras}
              @click=${() => {
			this.runCheck({ setup: this._setup }).catch((e) => {
				this._error = s(e).message;
			});
		}}
            >
              ${this._check ? "Run it again" : "Run live check"}
            </button>`}
      </div>
      ${e && this._checkStatus ? n`<p class="progress" aria-live="polite">${this._checkStatus}…</p>` : t}
      ${this._error ? n`<div class="banner error" role="alert">${this._error}</div>` : t}
      <div class="stage" ?hidden=${!e} aria-label="Live video being measured"></div>
      ${this._check ? n`<rv-findings class="result" .summary=${this._check.inShort()}></rv-findings>` : t}
      ${this._checkText ? n`<details class="support">
            <summary>Details for support${x("chevronDown")}</summary>
            <p class="muted small">Every measurement, for a bug report or to compare devices.</p>
            <div class="actions">
              <button @click=${() => void this._copy(this._checkText, "current")}>
                ${this._copied === "current" ? "Copied" : "Copy report"}
              </button>
            </div>
            <pre class="report">${this._checkText}</pre>
          </details>` : t}
      ${this._admin ? n`<rv-integrity-check
            .hass=${this.hass}
            .cameras=${this._cameras}
            @rv-integrity-saved=${() => void this._loadReports()}
          ></rv-integrity-check>` : t}
      ${this._renderReports()}`;
	}
	_renderStatus() {
		let e = this._status;
		if (!e) return t;
		let r = e.go2rtc;
		return n`<p class="small service">
        <span class="muted">Video service (go2rtc):</span>
        ${r.state}${r.version ? `, version ${r.version}` : ""}${r.error ? n` · <span class="error">${r.error}</span>` : t}
        ${r.state === "stopped" ? n`<span class="muted">(it starts with the first live video)</span>` : t}
      </p>
      ${r.log?.length ? n`<details>
            <summary class="small">Its log${x("chevronDown")}</summary>
            <pre class="report">${r.log.join("\n")}</pre>
          </details>` : t}`;
	}
	_renderReports() {
		let e = this._reports;
		return e?.length ? n`<details class="saved">
      <summary>Saved reports (${e.length})${x("chevronDown")}</summary>
      <ul class="reports">
        ${e.map((e) => n`<li>
            <div class="report-row">
              <span class="when"
                >${[
			re(Date.parse(e.updated), this.hass?.config?.time_zone),
			e.setup.slice(h.length),
			te(e.text)
		].filter(Boolean).join(" · ")}${e.done ? "" : " (not finished)"}</span
              >
              <button class="text" @click=${() => void this._copy(e.text, e.id)}>
                ${this._copied === e.id ? "Copied" : "Copy"}
              </button>
              <button
                class="text"
                aria-expanded=${this._shown === e.id ? "true" : "false"}
                @click=${() => {
			this._shown = this._shown === e.id ? void 0 : e.id;
		}}
              >
                ${this._shown === e.id ? "Hide" : "Show"}
              </button>
            </div>
            ${this._shown === e.id ? this._renderSaved(e.text) : t}
          </li>`)}
      </ul>
    </details>` : t;
	}
	_renderSaved(e) {
		let t = le(e);
		return t ? n`<rv-findings .summary=${t}></rv-findings>
      <details>
        <summary class="small">Details for support${x("chevronDown")}</summary>
        <pre class="report">${e}</pre>
      </details>` : n`<pre class="report">${e}</pre>`;
	}
	static styles = [d, e`
      :host {
        display: flex;
        flex-direction: column;
        gap: 14px;
      }
      p {
        margin: 0;
      }
      .intro {
        font-size: 17px;
      }
      .service {
        display: flex;
        flex-wrap: wrap;
        gap: 0 6px;
      }
      .run {
        margin-top: 4px;
      }
      .progress {
        font-family: var(--rv-font-cond);
        font-size: 19px;
        font-weight: 600;
      }
      .stage[hidden] {
        display: none;
      }
      .stage {
        width: 100%;
        max-width: 480px;
        aspect-ratio: 16 / 9;
        background: var(--rv-board);
        overflow: hidden;
      }
      .stage video {
        width: 100%;
        height: 100%;
        object-fit: contain;
      }
      .result {
        margin-top: 6px;
      }
      details.support,
      details.saved {
        border-top: 2px solid var(--rv-rule-strong);
        padding-top: 6px;
      }
      details > p,
      details > .actions {
        margin: 6px 0 10px;
      }
      .reports {
        list-style: none;
        margin: 6px 0 0;
        padding: 0;
      }
      .reports li {
        display: flex;
        flex-direction: column;
        gap: 10px;
        padding: 6px 0;
        border-bottom: 1px solid var(--rv-rule);
      }
      .report-row {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 4px 12px;
      }
      .when {
        flex: 1;
        min-width: 14em;
        font-size: 15px;
      }
      .error {
        color: var(--rv-fault-ink);
        font-weight: 600;
      }
    `];
};
function je() {
	try {
		let e = window.localStorage.getItem(Z);
		if (e && N.includes(e)) return e;
	} catch {}
	return pe(navigator.userAgent);
}
function Me(e) {
	try {
		window.localStorage.setItem(Z, e);
	} catch {}
}
customElements.get("rv-live-check") || customElements.define("rv-live-check", $);
//#endregion
export { $ as RvLiveCheck, Q as capacityByDefault };
