import { i as e, n as t, o as n, r } from "./lit-xoJTt6H1.js";
import { A as i, D as a, E as o, G as s, H as c, It as l, J as u, K as d, L as f, Lt as p, Q as m, Rt as h, T as g, W as _, X as ee, Y as v, Z as y, _t as b, b as x, dt as S, gt as te, ht as C, j as w, q as T, r as ne, tt as E, v as re, vt as D } from "./live-CB-hkgoH.js";
import { ft as O, it as k } from "./home-ByCCXXSA.js";
import { B as A, D as j, H as M, L as N, R as ie, V as P, i as ae, m as F, p as I, z as L } from "./findings-XVNIAxVY.js";
//#region src/live/check.ts
var R = [
	"Desktop Chrome, LAN",
	"Desktop Chrome, Tailscale",
	"Desktop Chrome, Nabu Casa",
	"iPhone app, Wi-Fi (local)",
	"iPhone app, Tailscale",
	"iPhone app, Nabu Casa",
	"Other"
], z = 2e4, B = 12e3, V = 1e4, H = 2e3, U = 15e3, W = 1e3, G = 1e4, K = class extends Error {}, q = 2e3, oe = 4e3, J = (e) => new Promise((t) => setTimeout(t, e)), se = class {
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
			this._summary(e);
		} catch (e) {
			this._log(e instanceof K ? "Stopped." : `Check failed: ${h(e).message}`);
		} finally {
			this._session?.close(), await this._go2rtcLog(), this.running = !1, this.status = "", this.plainStatus = "", this._log(`Done at ${(/* @__PURE__ */ new Date()).toLocaleTimeString()}.`), await this._save(!0);
		}
		return this.text;
	}
	async _go2rtcLog() {
		let e = (await D(this._hass).catch(() => void 0))?.go2rtc.log;
		if (e?.length) {
			this._log(""), this._log(`go2rtc log (last ${String(e.length)} lines):`);
			for (let t of e) this._log(`  ${t}`);
		}
	}
	_log(e) {
		this.lines.push(e), this._onChange(), performance.now() - this._lastSave > G && this._save(!1);
	}
	_status(e) {
		this.status = e, this._onChange();
	}
	_save(e) {
		return this._lastSave = performance.now(), this._saving = this._saving.then(() => this._hass.callWS({
			type: "reolink_viewer/playback/check_report",
			report_id: this.id,
			setup: `${_}${this.options.setup}`,
			text: this.text,
			done: e
		})).then(() => void 0).catch(() => void 0), this._saving;
	}
	_checkStopped() {
		if (this._stopped) throw new K();
	}
	async _header() {
		let e = this._hass.user?.is_admin === !0;
		this._log(`Reolink Viewer live check v${O} · ${this.options.setup} · ${(/* @__PURE__ */ new Date()).toLocaleString()}`), this._log(`Browser: ${ae(navigator.userAgent)} · page ${x(location.hostname)} over ${location.protocol.replace(":", "")} · screen ${screen.width}×${screen.height} @${window.devicePixelRatio}x`), this._log(`User agent: ${navigator.userAgent}`);
		let t = i(), n = t ? window[t] : void 0;
		this._log(`MSE: ${t ?? "none"}${n ? `, takes ${u((e) => n.isTypeSupported(e)) || "none of go2rtc's codecs"}` : ""}`), this._log(`WebRTC receives: ${le()}`);
		let r = await S(this._hass).catch(() => []);
		this._ice = ee(r), this._log(`ICE servers (Home Assistant's): ${d(r)}`);
		let a = this.options;
		this._log(`Streams: ${a.streams.join(", ")} · warm: ${a.warm && e ? "yes" : e ? "no" : "no (not an admin)"} · Home Assistant's view: ${a.stock ? "yes" : "no"}`);
		let o = performance.now(), s = (await D(this._hass)).go2rtc;
		this._log(`go2rtc: ${s.state}${s.version ? ` ${s.version}` : ""}${s.binary ? ` (${s.binary === "system" ? "Home Assistant's binary" : "downloaded, checksum verified"})` : ""}${s.error ? ` · error: ${s.error}` : ""} · restarts ${s.restarts} · WebRTC port ${s.webrtc_port} · status in ${Math.round(performance.now() - o)} ms`);
	}
	async _cameras() {
		let { cameras: e } = await C(this._hass), t = this.options.cameraIds?.length ? new Set(this.options.cameraIds) : void 0, n = e.filter((e) => !t || t.has(e.id));
		return this._log(`Cameras: ${n.map((e) => `${e.name}${e.connections.length > 1 ? ` (${e.connections.map((e) => e.via).join(" + ")})` : ""}`).join(", ")}`), n;
	}
	async _ourImages(e) {
		this._checkStopped(), this._status("our pictures");
		let t = /* @__PURE__ */ new Map(), n, r = () => void 0, i = performance.now(), a;
		this._log("");
		try {
			a = await p(this._hass, (e) => {
				n ??= performance.now() - i;
				for (let [n, r] of Object.entries(e.images)) t.set(n, r);
				r();
			});
		} catch (e) {
			this._log(`First images (ours): failed (${h(e).message})`);
			return;
		}
		let o = () => new Promise((e) => {
			r = e, setTimeout(e, 100);
		});
		try {
			let r = i + U;
			for (; n === void 0 && performance.now() < r;) await o();
			if (n === void 0) {
				this._log(`First images (ours): no list in ${y(U)}`);
				return;
			}
			this._log(`First images (ours, kept on the server): listed in ${Math.round(n)} ms`);
			for (let r of e) {
				this._checkStopped();
				let e = performance.now();
				for (; !t.has(r.id) && performance.now() < e + U;) await o();
				let i = t.get(r.id);
				if (!i) {
					this._log(`  ${r.name}: none in ${y(U)}`);
					continue;
				}
				let a = performance.now() - e, s = await X(i.url);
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
			let e = c(t);
			e && this._log(`  ${t.name}: ${(await w(e)).reason}`);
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
		this._log(`${e.name}${e.model ? ` (${e.model})` : ""} · ${a} · ${m(n, i.encoding)}`);
		let o = `${e.name} ${a} ${n}`, u = (r, i, a) => {
			this._measured.push({
				cameraId: e.id,
				camera: e.name,
				connection: t,
				stream: n,
				phase: r,
				transport: i,
				result: a
			});
		}, d = [], f = (e.keep_warm_entity ? this._hass.states[e.keep_warm_entity]?.state === "on" : !1) && n === "sub" && c(e) === t, p = f ? "kept warm by its switch; turn it off to measure cold" : "a viewer kept it running";
		for (let e of ["WebRTC", "MSE"]) {
			this._status(`${o}: cold ${e}`);
			let t = !f && await this._waitCold(r), n = await this._session_(e, r, z);
			u("cold", e, n), d.push(`${e} ${Y(n)}${t ? "" : ` (${p}: not cold)`}`), e === "MSE" && d.push(...await this._videoOnly(n, r, z, o));
		}
		if (this._log(`  cold: ${d.join(" · ")}`), this.options.stock) {
			let e = i.entity_id;
			if (!e) this._log(`  Home Assistant's view: no enabled camera entity for ${n}`);
			else {
				this._status(`${o}: Home Assistant's view`);
				let t = await this._stockPoster(e), n = await this._stock(e);
				u("stock", "WebRTC", n), this._log(`  Home Assistant's view (${e}): snapshot ${t} · WebRTC ${Y(n)}`);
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
				({key_frame: n} = await l(this._hass, r, !0));
			} catch (e) {
				this._log(`  warm: keeping it warm failed: ${h(e).message}`);
				return;
			}
			let i = performance.now() - e;
			try {
				await this._pause(H);
				let e = await this._frame(r), t = [];
				for (let e of ["WebRTC", "MSE"]) {
					this._status(`${o}: warm ${e}`);
					let n = await this._session_(e, r, B);
					u("warm", e, n), t.push(`${e} ${Y(n)}`), e === "MSE" && t.push(...await this._videoOnly(n, r, B, o));
				}
				let a = (await b(this._hass, r).catch(() => void 0))?.cache, c = n ? `key frame cached in ${y(i)}` : `no key frame in ${y(i)}`;
				this._log(`  warm (${c}${s(a)}): frame ${e} · ${t.join(" · ")}`);
			} finally {
				await l(this._hass, r, !1).catch(() => void 0);
			}
		}
	}
	async _waitCold(e) {
		let t = performance.now() + V;
		for (; performance.now() < t;) {
			if (this._checkStopped(), !(await b(this._hass, e).catch(() => void 0))?.state?.active) return !0;
			await J(250);
		}
		return !1;
	}
	async _pause(e) {
		let t = performance.now() + e;
		for (; performance.now() < t;) this._checkStopped(), await J(Math.min(250, t - performance.now()));
	}
	async _session_(e, t, n) {
		return this._watch((r) => e === "WebRTC" ? new o(this._hass, r, t, this._ice, n) : new g(this._hass, r, t, n));
	}
	async _videoOnly(e, t, n, r) {
		return !e.ok || e.firstFrameMs === void 0 || !("appended" in e.steps) || e.firstFrameMs - e.steps.appended <= W ? [] : (this._status(`${r}: MSE video only`), [`MSE video only ${Y(await this._watch((e) => new g(this._hass, e, t, n, location.href, !0)))}`]);
	}
	_stock(e) {
		return this._watch((t) => new a(this._hass, t, e, z));
	}
	async _watch(e) {
		this._checkStopped();
		let t = document.createElement("video");
		this._stage.replaceChildren(t);
		let n = e(t);
		this._session = n;
		try {
			let e = await n.done;
			return e.ok && await J(this.afterFrameMs), e;
		} finally {
			n.close(), this._session = void 0, t.remove();
		}
	}
	async _stockPoster(e) {
		let t = this._hass.states[e]?.attributes.entity_picture;
		if (typeof t != "string") return "no picture";
		let n = await X(`${t}${t.includes("?") ? "&" : "?"}_=${Date.now()}`);
		return n.ms !== void 0 && this._posters.push({
			kind: "HA snapshot",
			ms: n.ms
		}), n.text;
	}
	async _frame(e) {
		try {
			let { path: t } = await te(this._hass, e), n = await X(t);
			return n.ms !== void 0 && this._posters.push({
				kind: "go2rtc frame",
				ms: n.ms
			}), n.text;
		} catch (e) {
			return `failed (${h(e).message})`;
		}
	}
	inShort(e = !this.running) {
		let t = [], n = [], r = [], i = 0, a = 0, o = (e) => {
			let t = e.filter((e) => e.result.ok).map((e) => e.result.firstFrameMs ?? 0);
			return t.length ? Math.min(...t) : void 0;
		};
		for (let e of this._chosen) {
			let s = c(e), l = this._measured.filter((t) => t.cameraId === e.id && t.connection === s), u = l.filter((e) => e.phase === "cold");
			if (!u.length) continue;
			i += 1;
			let d = u.filter((e) => e.stream === "sub"), f = o(d.length ? d : u);
			if (f === void 0) {
				a += 1, t.push({
					grade: "problem",
					text: `${e.name}: live video did not start.`,
					advice: "Check that the camera is online (for example in the Reolink app), then run the check again."
				});
				continue;
			}
			n.push(f);
			let p = d.length ? o(u.filter((e) => e.stream !== "sub")) : void 0, m = o(l.filter((e) => e.phase === "warm" && e.stream === "sub")), h = M(f, q, oe);
			h === "slow" && r.push(e.name);
			let g = [`live video starts in ${P(f)}`];
			p !== void 0 && g.push(`full screen in HD in ${P(p)}`), m !== void 0 && g.push(`kept warm, in ${P(m)}`);
			let _;
			h !== "good" && s?.is_battery ? _ = "Battery cameras wake up before they stream, so a few seconds is normal." : h !== "good" && e.keep_warm_entity && this._hass.states[e.keep_warm_entity]?.state !== "on" && (_ = "Turn on its “keep live view warm” switch in Home Assistant to make it start faster" + (m === void 0 ? "." : ` (about ${P(m)} here).`)), t.push({
				grade: h,
				text: `${e.name}: ${g.join("; ")}.`,
				..._ ? { advice: _ } : {}
			});
		}
		let s = this._posters.filter((e) => e.kind === "ours").map((e) => e.ms), l = L(s);
		l !== void 0 && t.push({
			grade: M(l, 1e3, 2500),
			text: `A still picture of each camera shows in ${l < 100 ? "" : "about "}${P(l)}, while its live video starts.`
		});
		let u = this._measured.filter((e) => e.phase === "stock"), d = [];
		for (let e of u) {
			let t = o(this._measured.filter((t) => t.connection === e.connection && t.stream === e.stream && t.phase !== "stock"));
			t !== void 0 && e.result.ok && d.push([t, e.result.firstFrameMs ?? 0]);
		}
		if (d.length) {
			let e = d.filter(([e, t]) => e < t).length, n = L(d.map(([e]) => e)) ?? 0, r = L(d.map(([, e]) => e)) ?? 0;
			t.push({
				grade: "note",
				text: `Compared with Home Assistant's own camera view: this viewer was quicker on ${String(e)} of ${N(d.length, "stream")} (typically ${P(n)} against ${P(r)}).`
			});
		}
		let f = this._measured.filter((e) => e.transport === "WebRTC" && e.phase !== "stock"), p = this._measured.some((e) => e.transport === "MSE" && e.result.ok);
		f.length && !f.some((e) => "connected" in e.result.steps) && p && t.push({
			grade: "note",
			text: "WebRTC could not connect from this device, so live video used the viewer's other way of streaming (MSE), which worked."
		});
		let m = L(n), h = i - a, g = a ? `${String(h)} of ${N(i, "camera")} started live video; ${String(a)} did not` : `${i === 1 ? "The camera" : i === 2 ? "Both cameras" : `All ${N(i, "camera")}`} started live video` + (m === void 0 ? "" : `, typically in ${P(m)}`), _ = r.length ? `; ${String(r.length)} ${r.length === 1 ? "is" : "are"} slow: ${r.join(", ")}` : "";
		return {
			headline: i ? `${e ? "" : "So far: "}${g}${_}.` : e ? "No camera was measured." : "Measuring…",
			findings: t
		};
	}
	_summary(e) {
		let t = this._measured;
		this._log("");
		for (let e of ie(this.inShort(!0))) this._log(e);
		this._log(""), this._log("Summary:");
		let n = t.filter((e) => e.transport === "WebRTC" && e.phase !== "stock"), r = n.filter((e) => "connected" in e.result.steps), i = ce(r.map((e) => `${e.result.pair?.local ?? "?"} ↔ ${e.result.pair?.remote ?? "?"}`));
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
	}
};
function Y(e) {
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
function ce(e) {
	let t = /* @__PURE__ */ new Map();
	for (let n of e) t.set(n, (t.get(n) ?? 0) + 1);
	return [...t].map(([e, t]) => `${t}× ${e}`).join(", ");
}
function le() {
	let e = typeof RTCRtpReceiver < "u" ? RTCRtpReceiver.getCapabilities("video") : null;
	return e ? [...new Set(e.codecs.map((e) => e.mimeType.replace(/^video\//, "")).filter((e) => !/rtx|red|ulpfec|flexfec/i.test(e)))].join(", ") : "unknown";
}
function X(e) {
	return new Promise((t) => {
		let n = performance.now(), r = new Image(), i = setTimeout(() => {
			t({ text: "timed out" });
		}, U);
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
var Z = [
	"sub",
	"main",
	"ext"
], Q = "reolink-viewer-live-check-setup", ue = {
	sub: "Low (the live board)",
	ext: "Medium",
	main: "High (full screen)"
}, $ = class extends t {
	static properties = {
		hass: { attribute: !1 },
		_status: { state: !0 },
		_cameras: { state: !0 },
		_setup: { state: !0 },
		_streams: { state: !0 },
		_warm: { state: !0 },
		_stock: { state: !0 },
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
		super(), this._setup = de(), this._streams = [...Z], this._warm = !0, this._stock = !0, this._camera = "", this._checkText = "", this._checkStatus = "";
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
				let [t, n] = await Promise.all([D(e), C(e)]);
				this._status = t, this._cameras = n.cameras;
			} catch (e) {
				this._error = h(e).message;
			}
			this._loadReports();
		}
	}
	async _loadReports() {
		if (this.hass) try {
			let { reports: e } = await F(this.hass);
			this._reports = e.filter((e) => e.setup.startsWith(_));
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
		let r = new se(t, {
			setup: e.setup,
			streams: e.streams ?? this._streams,
			warm: e.warm ?? this._warm,
			stock: e.stock ?? this._stock,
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
		this.hass && (this._status = await D(this.hass).catch(() => this._status));
	}
	async _copy(e, t) {
		await ne(e) ? this._copied = t : (this._copied = void 0, this._shown = t, k(this, "Copying is blocked here: select the text instead, or copy it from Saved reports on a computer", "error"));
	}
	render() {
		let t = this._check?.running === !0;
		return e`<p class="intro">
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
            ?disabled=${t}
            @change=${(e) => {
			this._setup = e.target.value, fe(this._setup);
		}}
          >
            ${R.map((t) => e`<option value=${t} ?selected=${t === this._setup}>${t}</option>`)}
          </select>
        </div>
        <span class="label" id="cameras">Cameras</span>
        <div class="field">
          <select
            aria-labelledby="cameras"
            ?disabled=${t}
            @change=${(e) => {
			this._camera = e.target.value;
		}}
          >
            <option value="">All cameras</option>
            ${(this._cameras ?? []).map((t) => e`<option value=${t.id} ?selected=${t.id === this._camera}>${t.name}</option>`)}
          </select>
        </div>
        <span class="label">Video quality</span>
        <div class="field" role="group" aria-label="Video quality">
          ${Z.map((n) => e`<label class="option"
              ><input
                type="checkbox"
                .checked=${this._streams.includes(n)}
                ?disabled=${t}
                @change=${(e) => {
			let t = e.target.checked;
			this._streams = Z.filter((e) => e === n ? t : this._streams.includes(e));
		}}
              />${ue[n]}</label
            >`)}
        </div>
        <span class="label">Also</span>
        <div class="field stack">
          <label class="option"
            ><input
              type="checkbox"
              .checked=${this._stock}
              ?disabled=${t}
              @change=${(e) => {
			this._stock = e.target.checked;
		}}
            />Compare with Home Assistant's own camera view</label
          >
          ${this._admin ? e`<label class="option"
                  ><input
                    type="checkbox"
                    .checked=${this._warm}
                    ?disabled=${t}
                    @change=${(e) => {
			this._warm = e.target.checked;
		}}
                  />Kept warm too: how fast cameras start when their connection is kept open</label
                >` : r}
        </div>
      </div>
      ${j(this._setup, navigator.userAgent) ? e`<div class="banner warning" role="alert">
            “${this._setup}” is for another kind of device: pick the one for this device, so the report is
            filed under it.
          </div>` : r}
      <div class="actions run">
        ${t ? e`<button @click=${() => this._check?.stop()}>Stop</button>` : e`<button
              class="primary"
              ?disabled=${!this._streams.length || !this._cameras}
              @click=${() => {
			this.runCheck({ setup: this._setup }).catch((e) => {
				this._error = h(e).message;
			});
		}}
            >
              ${this._check ? "Run it again" : "Run live check"}
            </button>`}
      </div>
      ${t && this._checkStatus ? e`<p class="progress" aria-live="polite">${this._checkStatus}…</p>` : r}
      ${this._error ? e`<div class="banner error" role="alert">${this._error}</div>` : r}
      <div class="stage" ?hidden=${!t} aria-label="Live video being measured"></div>
      ${this._check ? e`<rv-findings class="result" .summary=${this._check.inShort()}></rv-findings>` : r}
      ${this._checkText ? e`<details class="support">
            <summary>Details for support${E("chevronDown")}</summary>
            <p class="muted small">Every measurement, for a bug report or to compare devices.</p>
            <div class="actions">
              <button @click=${() => void this._copy(this._checkText, "current")}>
                ${this._copied === "current" ? "Copied" : "Copy report"}
              </button>
            </div>
            <pre class="report">${this._checkText}</pre>
          </details>` : r}
      ${this._renderReports()}`;
	}
	_renderStatus() {
		let t = this._status;
		if (!t) return r;
		let n = t.go2rtc;
		return e`<p class="small service">
        <span class="muted">Video service (go2rtc):</span>
        ${n.state}${n.version ? `, version ${n.version}` : ""}${n.error ? e` · <span class="error">${n.error}</span>` : r}
        ${n.state === "stopped" ? e`<span class="muted">(it starts with the first live video)</span>` : r}
      </p>
      ${n.log?.length ? e`<details>
            <summary class="small">Its log${E("chevronDown")}</summary>
            <pre class="report">${n.log.join("\n")}</pre>
          </details>` : r}`;
	}
	_renderReports() {
		let t = this._reports;
		return t?.length ? e`<details class="saved">
      <summary>Saved reports (${t.length})${E("chevronDown")}</summary>
      <ul class="reports">
        ${t.map((t) => e`<li>
            <div class="report-row">
              <span class="when"
                >${[
			re(Date.parse(t.updated), this.hass?.config?.time_zone),
			t.setup.slice(_.length),
			v(t.text)
		].filter(Boolean).join(" · ")}${t.done ? "" : " (not finished)"}</span
              >
              <button class="text" @click=${() => void this._copy(t.text, t.id)}>
                ${this._copied === t.id ? "Copied" : "Copy"}
              </button>
              <button
                class="text"
                aria-expanded=${this._shown === t.id ? "true" : "false"}
                @click=${() => {
			this._shown = this._shown === t.id ? void 0 : t.id;
		}}
              >
                ${this._shown === t.id ? "Hide" : "Show"}
              </button>
            </div>
            ${this._shown === t.id ? this._renderSaved(t.text) : r}
          </li>`)}
      </ul>
    </details>` : r;
	}
	_renderSaved(t) {
		let n = A(t);
		return n ? e`<rv-findings .summary=${n}></rv-findings>
      <details>
        <summary class="small">Details for support${E("chevronDown")}</summary>
        <pre class="report">${t}</pre>
      </details>` : e`<pre class="report">${t}</pre>`;
	}
	static styles = [f, n`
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
function de() {
	try {
		let e = window.localStorage.getItem(Q);
		if (e && R.includes(e)) return e;
	} catch {}
	return I(navigator.userAgent);
}
function fe(e) {
	try {
		window.localStorage.setItem(Q, e);
	} catch {}
}
customElements.get("rv-live-check") || customElements.define("rv-live-check", $);
//#endregion
export { $ as RvLiveCheck };
