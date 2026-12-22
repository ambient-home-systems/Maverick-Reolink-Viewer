import { a as e, i as t, n, o as r, r as i, s as a } from "./lit-xoJTt6H1.js";
import { a as o, c as s, r as c } from "./display-DtBOM9DL.js";
//#region src/api.ts
var l = (e) => e.callWS({ type: "reolink_viewer/devices" }), u = (e, t) => e.callWS({
	type: "reolink_viewer/device",
	device_id: t
}), d = (e, t) => e.callWS({
	type: "reolink_viewer/settings/factory",
	device_id: t
}), f = /* @__PURE__ */ new WeakMap();
function p(e) {
	let t = f.get(e.connection);
	return t || (t = e.callWS({ type: "reolink_viewer/catalog" }), f.set(e.connection, t), t.catch(() => f.delete(e.connection))), t;
}
var ee = (e, t) => e.callWS({
	type: "config/entity_registry/update",
	entity_id: t,
	disabled_by: null
});
function m(e) {
	if (e instanceof Error) return e;
	if (typeof e == "object" && e) {
		if ("message" in e && typeof e.message == "string") return Error(e.message);
		if ("error" in e && typeof e.error == "object" && e.error !== null && "message" in e.error) return Error(String(e.error.message));
		try {
			return Error(JSON.stringify(e));
		} catch {
			return Error(Object.prototype.toString.call(e));
		}
	}
	return Error(String(e));
}
var te = (e, t, n, r) => e.callWS({
	type: "reolink_viewer/timeline/days",
	device_id: t,
	year: n,
	month: r
}), ne = (e, t, n, r = 0, i = {}) => e.callWS({
	type: "reolink_viewer/timeline/day",
	device_id: t,
	date: n,
	...r > 0 ? { max_age: r } : {},
	...i.stream && i.stream !== "sub" ? { stream: i.stream } : {},
	...i.background ? { background: !0 } : {}
}), re = (e, t = {}) => e.callWS({
	type: "reolink_viewer/events/recent",
	...t.date ? { date: t.date } : {},
	...t.maxAge ? { max_age: t.maxAge } : {},
	...t.background ? { background: !0 } : {}
}), ie = (e, t = {}) => e.callWS({
	type: "reolink_viewer/events/latest",
	...t.maxAge ? { max_age: t.maxAge } : {},
	...t.background ? { background: !0 } : {}
}), ae = (e, t, n) => e.callWS({
	type: "reolink_viewer/events/days",
	year: t,
	month: n
}), oe = (e, t, n) => e.callWS({
	type: "reolink_viewer/events/seen",
	camera_id: t,
	start: n
}), se = (e) => e.callWS({
	type: "reolink_viewer/events/seen",
	all: !0
}), ce = (e) => e.callWS({ type: "reolink_viewer/timeline/warm" }), le = (e, t, n, r, i = !1) => e.callWS({
	type: "reolink_viewer/playback/url",
	device_id: t.deviceId,
	date: t.date,
	segment_id: t.segmentId,
	stream: t.stream,
	progressive: n,
	...r === void 0 ? {} : { at: Math.round(r) },
	...i ? { preload: i } : {}
}), ue = (e, t, n, r = !1) => e.callWS({
	type: "reolink_viewer/playback/mse",
	device_id: t.deviceId,
	date: t.date,
	segment_id: t.segmentId,
	stream: t.stream,
	...n === void 0 ? {} : { at: Math.round(n) },
	...r ? { preload: r } : {}
}), de = (e, t, n, r, i) => e.callWS({
	type: "reolink_viewer/playback/save_event",
	device_id: t.deviceId,
	date: t.date,
	segment_id: t.segmentId,
	stream: t.stream,
	start: Math.round(n),
	end: Math.round(r),
	label: i
});
function fe(e) {
	return e.split("?")[0]?.split("/").at(-1) ?? "";
}
var pe = (e, t) => e.callWS({
	type: "reolink_viewer/playback/release",
	tokens: t
}), me = (e, t) => e.callWS({
	type: "reolink_viewer/playback/cache_status",
	token: t
}), he = (e, t) => e.callWS({
	type: "reolink_viewer/playback/prefetch",
	device_id: t.deviceId,
	date: t.date,
	segment_id: t.segmentId,
	stream: t.stream
}), ge = (e, t, n, r) => e.callWS({
	type: "reolink_viewer/thumbnail/urls",
	device_id: t,
	times: n,
	bucket: r
}), _e = (e, t) => e.callWS({
	type: "reolink_viewer/playback/media_info",
	device_id: t
}), ve = (e, t, n) => e.callWS({
	type: "reolink_viewer/playback/scrub",
	device_id: t,
	date: n
}), ye = (e) => e.callWS({ type: "reolink_viewer/live/status" }), be = (e) => e.callWS({ type: "reolink_viewer/journal/status" }), xe = (e) => e.callWS({ type: "reolink_viewer/unusual/check" }), Se = (e, t, n) => e.callWS({
	type: "reolink_viewer/unusual/marks",
	since: t,
	until: n
}), Ce = (e, t) => e.callWS({
	type: "reolink_viewer/unusual/profile",
	camera_id: t
}), we = (e) => e.callWS({ type: "reolink_viewer/live/cameras" }), h = (e) => ({
	connection_id: e.connectionId,
	stream: e.stream
}), g = (e) => ({
	...h(e),
	...e.spare ? { spare: !0 } : {}
}), Te = (e, t) => e.callWS({
	type: "reolink_viewer/live/mse",
	...g(t)
}), Ee = (e, t) => e.callWS({
	type: "reolink_viewer/live/frame",
	...h(t)
}), De = (e, t) => e.callWS({
	type: "reolink_viewer/live/state",
	...h(t)
}), Oe = (e, t, n) => e.callWS({
	type: "reolink_viewer/live/preload",
	...h(t),
	enabled: n
}), ke = (e) => e.callWS({ type: "web_rtc/ice_servers" }), Ae = (e, t, n, r) => e.connection.subscribeMessage(r, {
	type: "reolink_viewer/live/webrtc",
	...g(t),
	offer: n
}), je = (e, t, n) => e.callWS({
	type: "reolink_viewer/live/candidate",
	session_id: t,
	candidate: n
}), Me = (e, t, n) => e.connection.subscribeMessage(t, {
	type: "reolink_viewer/live/images",
	...n ? { camera_ids: [...n] } : {}
}), Ne = (e) => e.callWS({ type: "reolink_viewer/wall/layouts" }), Pe = (e, t) => {
	let { id: n, ...r } = t;
	return e.callWS({
		type: "reolink_viewer/wall/layouts/save",
		...r,
		...n ? { layout_id: n } : {}
	});
}, Fe = (e, t) => e.callWS({
	type: "reolink_viewer/wall/layouts/delete",
	layout_id: t
});
//#endregion
//#region src/full-screen.ts
function Ie(e, t) {
	return document.fullscreenEnabled && typeof e.requestFullscreen == "function" ? e.requestFullscreen().then(() => t() ? "native" : (document.exitFullscreen().catch(() => void 0), "none"), () => t() && ze(e) ? "window" : "none") : Promise.resolve(ze(e) ? "window" : "none");
}
function Le(e) {
	return e.getRootNode().fullscreenElement === e && !e.shadowRoot?.fullscreenElement;
}
function Re(e, t) {
	t === "native" && document.fullscreenElement && document.exitFullscreen().catch(() => void 0), t === "window" && _(e);
}
function ze(e) {
	if (typeof e.showPopover != "function") return !1;
	try {
		return e.popover = "manual", e.showPopover(), !0;
	} catch {
		return e.removeAttribute("popover"), !1;
	}
}
function _(e) {
	try {
		e.hidePopover();
	} catch {}
	e.removeAttribute("popover");
}
//#endregion
//#region src/icons.ts
var v = {
	person: e`<circle cx="12" cy="7" r="3.2" /><path d="M5.5 20.5v-1.8a6.5 6.5 0 0 1 13 0v1.8" />`,
	visitor: e`<path d="M6.2 16.5v-5.3a5.8 5.8 0 0 1 11.6 0v5.3l1.7 1.8H4.5z" /><path d="M10 21a2.1 2.1 0 0 0 4 0" />`,
	vehicle: e`<path d="M3.5 16.5v-3.8l2.1-5a1.6 1.6 0 0 1 1.5-1h9.8a1.6 1.6 0 0 1 1.5 1l2.1 5v3.8z" /><path d="M3.8 12.5h16.4" /><circle cx="7.6" cy="16.6" r="1.9" /><circle cx="16.4" cy="16.6" r="1.9" />`,
	animal: e`<circle cx="5.2" cy="11.2" r="1" fill="currentColor" /><circle cx="9.4" cy="6.2" r="1" fill="currentColor" /><circle cx="14.6" cy="6.2" r="1" fill="currentColor" /><circle cx="18.8" cy="11.2" r="1" fill="currentColor" /><path d="M7.6 17.4c0-3 2-5.6 4.4-5.6s4.4 2.6 4.4 5.6c0 1.8-1.5 2.4-2.6 2a5 5 0 0 0-3.6 0c-1.1.4-2.6-.2-2.6-2z" />`,
	package: e`<path d="M4 7.6 12 3.6l8 4v8.8l-8 4-8-4z" /><path d="m4 7.6 8 4 8-4M12 11.6v8.8M8 5.6l8 4" />`,
	motion: e`<path d="M3 12.5h3.6l2.3-5.6 4.2 11 2.4-5.4H21" />`,
	picture: e`<rect x="3.5" y="5.5" width="17" height="13" rx="1.5" /><circle cx="9" cy="10" r="1.6" /><path d="m4 17 5-4.5 3.5 3 3-2.5 4.5 4" />`,
	back: e`<path d="M19 12H5.5M11 5.5 4.5 12l6.5 6.5" />`,
	chevron: e`<path d="m9.5 5.5 6.5 6.5-6.5 6.5" />`,
	chevronBack: e`<path d="m14.5 5.5-6.5 6.5 6.5 6.5" />`,
	chevronDown: e`<path d="m5.5 9.5 6.5 6.5 6.5-6.5" />`,
	close: e`<path d="M6 6l12 12M18 6 6 18" />`,
	info: e`<circle cx="12" cy="12" r="9" /><path d="M12 11v6M12 7.5v.5" />`,
	enterFull: e`<path d="M4.5 9V4.5H9M15 4.5h4.5V9M19.5 15v4.5H15M9 19.5H4.5V15" />`,
	wall: e`<rect x="3.5" y="4.5" width="10.5" height="9" rx="1" /><rect x="17" y="4.5" width="3.5" height="9" rx="1" /><rect x="3.5" y="16.5" width="4.5" height="3" rx="1" /><rect x="11" y="16.5" width="9.5" height="3" rx="1" />`,
	exitFull: e`<path d="M9 4.5V9H4.5M15 4.5V9h4.5M19.5 15H15v4.5M4.5 15H9v4.5" />`,
	play: e`<path d="M8 5.5v13l10.5-6.5z" fill="currentColor" />`,
	pause: e`<rect x="7" y="5.5" width="3.5" height="13" rx="0.5" fill="currentColor" /><rect x="13.5" y="5.5" width="3.5" height="13" rx="0.5" fill="currentColor" />`,
	previous: e`<path d="M6 5.5v13" /><path d="M18.5 5.5 9 12l9.5 6.5z" fill="currentColor" />`,
	next: e`<path d="M18 5.5v13" /><path d="M5.5 5.5 15 12l-9.5 6.5z" fill="currentColor" />`,
	bookmark: e`<path d="M7 4.5h10v15l-5-3.7-5 3.7z" />`,
	more: e`<circle cx="5.5" cy="12" r="1.3" fill="currentColor" /><circle cx="12" cy="12" r="1.3" fill="currentColor" /><circle cx="18.5" cy="12" r="1.3" fill="currentColor" />`,
	plus: e`<path d="M12 5v14M5 12h14" />`,
	minus: e`<path d="M5 12h14" />`,
	refresh: e`<path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3" /><path d="M19.5 4.5v4h-4" />`,
	download: e`<path d="M12 4v11M7 10.5l5 5 5-5M5 19.5h14" />`,
	recordings: e`<rect x="3.5" y="5.5" width="17" height="13" rx="1.5" /><path d="m10 9.2 5 2.8-5 2.8z" />`,
	pip: e`<rect x="3.5" y="5.5" width="17" height="13" rx="1.5" /><rect x="11.5" y="11.5" width="6" height="4.5" fill="currentColor" />`,
	external: e`<path d="M13.5 4.5h6v6M19.5 4.5l-8 8" /><path d="M17.5 13.5v5a1 1 0 0 1-1 1h-11a1 1 0 0 1-1-1v-11a1 1 0 0 1 1-1h5" />`,
	sound: e`<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" /><path d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a7.8 7.8 0 0 1 0 11" />`,
	soundOff: e`<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" /><path d="m15.5 9.5 5 5M20.5 9.5l-5 5" />`,
	check: e`<path d="m5 12.5 4.5 4.5L19 7.5" />`,
	arrow: e`<path d="M5 12h13.5M13 5.5l6.5 6.5-6.5 6.5" />`,
	mic: e`<rect x="9" y="3.5" width="6" height="11" rx="3" /><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v2.5" />`
};
function Be(e, n) {
	return t`<svg class="glyph icon" role="img" aria-label=${n} viewBox="0 0 24 24" width="1em" height="1em" style="vertical-align: -0.125em" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">${v[e]}</svg>`;
}
function y(e) {
	return t`<svg class="icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">${v[e]}</svg>`;
}
var Ve = /* @__PURE__ */ new Map();
function He(e) {
	if (typeof Path2D > "u") return;
	let t = Ve.get(e);
	if (t) return t;
	let n = new Path2D();
	for (let [, t = "", r = ""] of v[e].strings.join("").matchAll(/<(path|circle|rect)\b([^>]*)>/g)) {
		let e = (e) => RegExp(`\\b${e}="([^"]*)"`).exec(r)?.[1] ?? "", i = (t) => Number(e(t)) || 0;
		t === "path" ? n.addPath(new Path2D(e("d"))) : t === "circle" ? (n.moveTo(i("cx") + i("r"), i("cy")), n.arc(i("cx"), i("cy"), i("r"), 0, 2 * Math.PI)) : n.rect(i("x"), i("y"), i("width"), i("height"));
	}
	return Ve.set(e, n), n;
}
//#endregion
//#region src/ha-link.ts
var Ue = "/config/integrations/dashboard/add?domain=reolink", We = "/config/integrations/integration/reolink", Ge = "/config/integrations/integration/reolink_viewer";
function Ke(e) {
	history.pushState(null, "", e), window.dispatchEvent(new CustomEvent("location-changed", { detail: { replace: !1 } }));
}
function qe(e) {
	if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
	let t = e.currentTarget.getAttribute("href");
	t && (e.preventDefault(), Ke(t));
}
//#endregion
//#region src/live/check-util.ts
var Je = "Live check · ", Ye = [
	"avc1.640029",
	"avc1.64002A",
	"avc1.640033",
	"hvc1.1.6.L153.B0",
	"mp4a.40.2",
	"mp4a.40.5",
	"flac",
	"opus"
];
function Xe(e, t = !1) {
	return Ye.filter((n) => (!t || /^(avc1|hvc1)\./.test(n)) && e(`video/mp4; codecs="${n}"`)).join(",");
}
function Ze(e) {
	return [/live check (v[\w.-]+)/.exec(e)?.[1], /^Browser: (.+?)(?: · |$)/m.exec(e)?.[1]].filter((e) => e !== void 0).join(" · ");
}
function Qe(e) {
	let t = 0, n = 0, r = !1;
	for (let i of e) for (let e of Array.isArray(i.urls) ? i.urls : [i.urls]) /^turns?:/i.test(e) ? n += 1 : /^stun:/i.test(e) && (t += 1), /nabucasa|nabu\.casa/i.test(e) && (r = !0);
	return [`${t} STUN`, `${n} TURN${r && n ? " (Nabu Casa)" : ""}`].join(", ");
}
function $e(e) {
	return e.map((e) => ({
		urls: e.urls,
		...e.username ? { username: e.username } : {},
		...e.credential ? { credential: e.credential } : {}
	}));
}
function et(e) {
	let t = /* @__PURE__ */ new Map();
	e.forEach((e) => {
		t.set(String(e.id), e);
	});
	let n;
	for (let e of t.values()) e.type === "transport" && typeof e.selectedCandidatePairId == "string" && (n = t.get(e.selectedCandidatePairId));
	n ??= [...t.values()].find((e) => e.type === "candidate-pair" && e.nominated && e.state === "succeeded");
	let r = {}, i = (e) => {
		let n = t.get(String(e));
		if (n) return `${typeof n.candidateType == "string" ? n.candidateType : "?"}/${typeof n.protocol == "string" ? n.protocol : "?"}${typeof n.relayProtocol == "string" ? ` (TURN over ${n.relayProtocol})` : ""}`;
	};
	if (n) {
		let e = i(n.localCandidateId), t = i(n.remoteCandidateId);
		e && (r.local = e), t && (r.remote = t), typeof n.currentRoundTripTime == "number" && (r.rttMs = Math.round(n.currentRoundTripTime * 1e3));
	}
	for (let e of t.values()) if (e.type === "inbound-rtp" && e.kind === "video") {
		let n = t.get(String(e.codecId));
		n && typeof n.mimeType == "string" && (r.codec = n.mimeType.replace(/^video\//, "").toLowerCase()), typeof e.frameWidth == "number" && (r.width = e.frameWidth), typeof e.frameHeight == "number" && (r.height = e.frameHeight), typeof e.framesDecoded == "number" && (r.framesDecoded = e.framesDecoded);
	}
	return r;
}
function b(e) {
	return e === void 0 ? "–" : `${(e / 1e3).toFixed(2)} s`;
}
function tt(e) {
	if (!e.length) return;
	let t = [...e].sort((e, t) => e - t), n = Math.floor(t.length / 2);
	return t.length % 2 ? t[n] : ((t[n - 1] ?? 0) + (t[n] ?? 0)) / 2;
}
function nt(e) {
	if (!e) return "";
	let t = [
		e.key_interval_ms === null ? void 0 : `key frames every ${b(e.key_interval_ms)}`,
		e.parameter_sets === null ? void 0 : `parameter sets: ${e.parameter_sets}`,
		e.frame_order ? `frame order: ${e.frame_order}` : void 0,
		e.ends ? `feed ended ${String(e.ends)}× (${e.last_end ?? "?"})` : void 0,
		`feed opened ${b(e.age_ms)} before`
	].filter(Boolean);
	return t.length ? `; ${t.join("; ")}` : "";
}
function rt(e, t) {
	if (!t) return e;
	let n = [
		t.codec,
		t.width && t.height ? `${t.width}×${t.height}` : void 0,
		t.frame_rate ? `${t.frame_rate} fps` : void 0,
		t.bit_rate ? `${t.bit_rate} kbps` : void 0
	].filter(Boolean);
	return n.length ? `${e} (${n.join(", ")})` : e;
}
function x(e, t) {
	let n = new URL(e, t);
	return n.protocol = n.protocol === "https:" ? "wss:" : "ws:", n.toString();
}
//#endregion
//#region src/live/data.ts
var it = class {
	_host;
	cameraIds;
	cameras;
	images = {};
	iceServers;
	error;
	_hass;
	_connected = !1;
	_started = !1;
	_run = 0;
	_unsubscribe;
	constructor(e) {
		this._host = e, e.addController(this);
	}
	set hass(e) {
		this._hass = e, this._maybeLoad();
	}
	hostConnected() {
		this._connected = !0, this._maybeLoad();
	}
	hostDisconnected() {
		this._connected = !1, this._reset();
	}
	reload() {
		this._reset(), this.error = void 0, this._maybeLoad();
	}
	_reset() {
		this._started = !1, this._run += 1, this._unsubscribe?.().catch(() => void 0), this._unsubscribe = void 0;
	}
	_maybeLoad() {
		this._hass && this._connected && !this._started && (this._started = !0, this._load(this._hass, this._run));
	}
	async _load(e, t) {
		let n = Me(e, (e) => {
			t === this._run && (this.images = {
				...this.images,
				...e.images
			}, this._host.requestUpdate());
		}, this.cameraIds), r = ke(e).then($e, () => []);
		try {
			let [i, { cameras: a }, o] = await Promise.all([
				n,
				we(e),
				r
			]);
			if (t !== this._run) {
				i().catch(() => void 0);
				return;
			}
			this._unsubscribe = i, this.cameras = a, this.iceServers = o, this.error = void 0;
		} catch (e) {
			if (n.then((e) => e()).catch(() => void 0), t !== this._run) return;
			this.error = m(e).message;
		}
		this._host.requestUpdate();
	}
};
function at(e, t) {
	let n = t.keep_warm_entity;
	return n && e?.states[n]?.state === "on" ? !0 : ot(t)?.streams.sub?.warm === !0;
}
function S(e, t) {
	let n = t?.status_entity, r = n ? e?.states[n] : void 0;
	if (r?.state !== "unavailable") return;
	let i = Date.parse(r.last_changed);
	return Number.isNaN(i) ? Date.now() : i;
}
function ot(e) {
	return e.connections.find((e) => e.via === "nvr") ?? e.connections[0];
}
function st(e, t) {
	return e.find((e) => e.id === t || e.connections.some((e) => e.connection_id === t));
}
//#endregion
//#region src/playback/time.ts
var ct = /* @__PURE__ */ new Map();
function C(e, t) {
	let n = `${e ?? ""}|${JSON.stringify(t)}`, r = ct.get(n);
	if (!r) {
		try {
			r = new Intl.DateTimeFormat(void 0, {
				...t,
				...e ? { timeZone: e } : {}
			});
		} catch {
			r = new Intl.DateTimeFormat(void 0, t);
		}
		ct.set(n, r);
	}
	return r;
}
function lt(e, t) {
	return C(t, {
		day: "numeric",
		month: "short",
		year: "numeric",
		hour: "2-digit",
		minute: "2-digit",
		hourCycle: "h23"
	}).format(e);
}
function w(e, t, n = !1) {
	return C(t, {
		hour: "2-digit",
		minute: "2-digit",
		...n ? { second: "2-digit" } : {},
		hourCycle: "h23"
	}).format(e);
}
function ut(e, t) {
	let n = C(t, {
		year: "numeric",
		month: "2-digit",
		day: "2-digit"
	}).formatToParts(e), r = (e) => n.find((t) => t.type === e)?.value ?? "";
	return `${r("year")}-${r("month")}-${r("day")}`;
}
function T(e, t) {
	let n = C(t, {
		year: "numeric",
		month: "2-digit",
		day: "2-digit",
		hour: "2-digit",
		minute: "2-digit",
		second: "2-digit",
		hourCycle: "h23"
	}).formatToParts(e), r = (e) => Number(n.find((t) => t.type === e)?.value ?? 0);
	return Date.UTC(r("year"), r("month") - 1, r("day"), r("hour"), r("minute"), r("second")) - Math.floor(e / 1e3) * 1e3;
}
function dt(e, t) {
	let [n, r, i] = e.split("-").map(Number), a = (e, n, r) => {
		let i = Date.UTC(e, n - 1, r);
		return i - T(i - T(i, t), t);
	}, o = new Date(Date.UTC(n, r - 1, i + 1));
	return [a(n, r, i), a(o.getUTCFullYear(), o.getUTCMonth() + 1, o.getUTCDate())];
}
function ft(e) {
	try {
		let t = new Intl.Locale(e ?? navigator.language), n = t.getWeekInfo?.() ?? t.weekInfo;
		if (n) return n.firstDay % 7;
	} catch {}
	return +!/^en-(US|CA)|^ja|^he/.test(e ?? navigator.language);
}
//#endregion
//#region src/styles.ts
var pt = (e, t, n) => a(`url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="${t}" stroke-width="${String(n)}" stroke-linecap="round" stroke-linejoin="round"><path d="${e}"/></svg>`)}")`), E = (e) => pt("m5.5 9.5 6.5 6.5 6.5-6.5", e, 2.25), D = (e) => pt("m5 12.5 4.5 4.5L19 7.5", e, 2.8), mt = r`
  :host {
    --rv-rail: #1b2a6e;
    --rv-on-rail: #f4f4f1;
    --rv-platform: #1b2a6e;
    --rv-recording: #1b2a6e;
    --rv-on-rail-muted: #b4bbd3;
    --rv-board: #111418;
    --rv-on-board: #f4f4f1;
    --rv-on-board-muted: #a9b0c4;
    /* Red on the board's ink (always dark): now, a detection going on. */
    --rv-on-board-red: #ff4a3d;
    /* On the board's ink: a hairline, and the ink alphas of chrome over video
       (a state label, a corner button, a message over the picture). */
    --rv-board-rule: rgba(244, 244, 241, 0.16);
    --rv-board-veil: rgba(17, 20, 24, 0.74);
    --rv-board-button: rgba(17, 20, 24, 0.6);
    --rv-board-scrim: rgba(17, 20, 24, 0.7);
    --rv-board-button-hover: rgba(17, 20, 24, 0.85);
    /* Under a name at the foot of a picture. */
    --rv-board-shade: rgba(0, 0, 0, 0.72);
    /* The board's edge against the page: nothing on the light ground; in the
       dark, the on-ink hairline (and a deeper ink), so ink and navy read as
       two surfaces. */
    --rv-board-edge: transparent;
    /* What floats over the page (a dialog, the calendar's panel): its shadow. */
    --rv-elevation: 0 12px 40px rgba(0, 0, 0, 0.35);
    --rv-ground: #f4f4f1;
    --rv-ground-2: #e9e9e4;
    --rv-text: #111418;
    --rv-muted: #5d6370;
    --rv-rule: rgba(17, 20, 24, 0.14);
    --rv-rule-strong: #111418;
    --rv-red: #e10600;
    --rv-action: #2140c4;
    --rv-on-action: #ffffff;
    --rv-fault: #f2b100;
    --rv-on-fault: #111418;
    --rv-fault-ink: #8a5a00;
    /* A checkbox or radio that is off, and the marks drawn on controls. */
    --rv-box: transparent;
    --rv-box-rule: #111418;
    --rv-tick: ${D("#ffffff")};
    --rv-arrow: ${E("#111418")};
    --rv-on-board-tick: ${D("#111418")};
    --rv-on-board-arrow: ${E("#f4f4f1")};
    /* Until Barlow has come: local faces sized to its width and line (fonts.ts). */
    --rv-font: Barlow, "Barlow Fallback", "Barlow Fallback Roboto", system-ui, sans-serif;
    --rv-font-cond: "Barlow Semi Condensed", "Barlow Semi Condensed Fallback", "Barlow Semi Condensed Fallback Roboto", Barlow, system-ui, sans-serif;
    --rv-mono: ui-monospace, "SF Mono", Menlo, Consolas, monospace;
    /* The type scale is 13, 15, 17, 22, 28 and 32 px (DESIGN.md, held by
       type-scale.test.ts): words with no size of their own are 15, whatever
       Home Assistant's page is set in. */
    font-size: 15px;
    line-height: normal;
    color-scheme: light;
  }
  :host([dark]) {
    --rv-ground: #0e1530;
    --rv-ground-2: #18224a;
    --rv-text: #eef0f6;
    --rv-muted: #9aa3c0;
    --rv-rule: rgba(238, 240, 246, 0.16);
    --rv-rule-strong: #eef0f6;
    --rv-red: #ff4a3d;
    --rv-action: #8fa6ff;
    --rv-on-action: #0e1530;
    --rv-fault-ink: #f2b100;
    --rv-platform: #3349a8;
    --rv-recording: #5a6cb4;
    --rv-board: #05070b;
    --rv-box: #18224a;
    --rv-box-rule: #9aa3c0;
    --rv-tick: ${D("#0e1530")};
    --rv-arrow: ${E("#eef0f6")};
    --rv-board-edge: rgba(244, 244, 241, 0.16);
    color-scheme: dark;
  }
`, ht = r`
  ${mt}
  :host {
    --primary-color: var(--rv-action);
    --accent-color: var(--rv-action);
    --primary-text-color: var(--rv-text);
    --secondary-text-color: var(--rv-muted);
    --text-primary-color: var(--rv-on-action);
    --primary-background-color: var(--rv-ground);
    --secondary-background-color: var(--rv-ground-2);
    --card-background-color: var(--rv-ground);
    --divider-color: var(--rv-rule);
    --error-color: var(--rv-fault-ink);
    --warning-color: var(--rv-fault);
    --disabled-color: var(--rv-muted);
    --ha-card-border-radius: 2px;
    --ha-card-box-shadow: none;
    --code-font-family: var(--rv-mono);
    --switch-checked-track-color: var(--rv-action);
    --switch-checked-button-color: var(--rv-action);
  }
`, gt = r`
  svg.icon {
    stroke-width: 1.5px;
  }
  svg.icon > * {
    vector-effect: non-scaling-stroke;
  }
`, O = r`
  ${gt}
  :host {
    color: var(--rv-text);
    font-family: var(--rv-font);
    font-variant-numeric: tabular-nums;
  }
  ::selection {
    background: var(--rv-action);
    color: var(--rv-on-action);
  }
  /* Bold is the scale's 600, not the browser's 700 (a face Barlow does not load). */
  strong,
  b {
    font-weight: 600;
  }
  /* A section of a page: ruled at the top, no box. */
  .card {
    overflow-wrap: anywhere;
    border-top: 2px solid var(--rv-rule-strong);
    padding: 14px 0 4px;
  }
  h2 {
    margin: 0 0 6px;
    font-family: var(--rv-font-cond);
    font-size: 22px;
    font-weight: 600;
    line-height: 1.15;
  }
  h3 {
    margin: 0 0 4px;
    font-size: 17px;
    font-weight: 600;
  }
  p {
    max-width: 72ch;
  }
  /* Running text: open leading. Labels, rows and buttons keep the face's own. */
  p,
  .muted.small,
  .banner,
  dl.facts dd {
    line-height: 1.45;
  }
  .muted {
    color: var(--rv-muted);
  }
  .small {
    font-size: 13px;
  }
  .badge {
    display: inline-block;
    font-size: 13px;
    font-weight: 500;
    line-height: 20px;
    padding: 0 7px;
    border: 1px solid var(--rv-rule);
    color: var(--rv-text);
    white-space: nowrap;
  }
  .badge.accent {
    background: var(--rv-action);
    border-color: var(--rv-action);
    color: var(--rv-on-action);
  }
  .badge.warning {
    background: var(--rv-fault);
    border-color: var(--rv-fault);
    color: var(--rv-on-fault);
  }
  /* Something to know before pressing, not a fault: amber drawn, not filled. */
  .badge.caution {
    border-color: var(--rv-fault);
    color: var(--rv-fault-ink);
  }
  button {
    font: inherit;
    font-weight: 500;
    min-height: 36px;
    padding: 6px 14px;
    border-radius: 2px;
    border: 1px solid var(--rv-rule-strong);
    background: transparent;
    color: var(--rv-text);
    cursor: var(--rv-pointer, pointer);
  }
  /* Hover fills only where there is hover: a tap leaves none behind. */
  @media (hover: hover) {
    button:hover:not(:disabled) {
      background: var(--rv-ground-2);
    }
  }
  button.primary {
    background: var(--rv-action);
    border-color: var(--rv-action);
    color: var(--rv-on-action);
  }
  @media (hover: hover) {
    button.primary:hover:not(:disabled) {
      background: var(--rv-action);
      filter: brightness(1.1);
    }
  }
  button.danger {
    background: var(--rv-fault);
    border-color: var(--rv-fault);
    color: var(--rv-on-fault);
  }
  button.text,
  button.link {
    min-height: 0;
    background: transparent;
    border: none;
    color: var(--rv-action);
  }
  button.text {
    padding: 6px 4px;
  }
  button.link {
    padding: 0;
    text-align: left;
  }
  @media (hover: hover) {
    button.text:hover:not(:disabled),
    button.link:hover:not(:disabled) {
      background: transparent;
      text-decoration: underline;
      text-underline-offset: 3px;
    }
  }
  button:disabled {
    opacity: 0.45;
    cursor: default;
  }
  button svg {
    display: block;
    width: 20px;
    height: 20px;
  }
  button.with-icon {
    display: inline-flex;
    align-items: center;
    gap: 6px;
  }
  :focus-visible {
    outline: 2px solid var(--rv-action);
    outline-offset: 2px;
  }
  input,
  select,
  textarea {
    font: inherit;
    color: var(--rv-text);
    background: var(--rv-ground);
    border: 1px solid var(--rv-rule-strong);
    border-radius: 2px;
    padding: 5px 8px;
    accent-color: var(--rv-action);
    caret-color: var(--rv-action);
  }
  select {
    appearance: none;
    padding-right: 30px;
    background-image: var(--rv-arrow);
    background-position: right 8px center;
    background-size: 16px;
    background-repeat: no-repeat;
  }
  input[type="checkbox"],
  input[type="radio"] {
    appearance: none;
    box-sizing: border-box;
    width: 18px;
    height: 18px;
    padding: 0;
    vertical-align: -6px;
    border-color: var(--rv-box-rule);
    background: var(--rv-box) center / 16px no-repeat;
  }
  input[type="checkbox"]:checked {
    border-color: var(--rv-action);
    background-color: var(--rv-action);
    background-image: var(--rv-tick);
  }
  /* One of several: round, as everywhere, so it is not taken for a checkbox. */
  input[type="radio"] {
    border-radius: 50%;
  }
  input[type="radio"]:checked {
    border: 5px solid var(--rv-action);
    background-color: var(--rv-on-action);
  }
  input:disabled,
  select:disabled {
    opacity: 0.45;
  }
  /* A phone zooms the page into a field whose type is under 16 px. */
  @media (pointer: coarse) {
    input,
    select,
    textarea {
      font-size: 17px;
    }
  }
  /* The system's own colours (Windows' contrast themes) need its own controls. */
  @media (forced-colors: active) {
    select,
    input[type="checkbox"],
    input[type="radio"] {
      appearance: auto;
      background-image: none;
    }
  }
  a {
    color: var(--rv-action);
    text-underline-offset: 3px;
  }
  code,
  pre {
    font-family: var(--rv-mono);
  }
  .banner {
    padding: 12px 16px;
  }
  /* Notes, advice and banners: lines that end evenly, no word left alone. */
  .note,
  .advice,
  .banner,
  .problem {
    text-wrap: pretty;
  }
  .banner.warning,
  .banner.error {
    background: var(--rv-fault);
    color: var(--rv-on-fault);
  }
  .banner.warning button,
  .banner.error button {
    border-color: var(--rv-on-fault);
    color: var(--rv-on-fault);
  }
  .banner.warning a,
  .banner.error a {
    color: var(--rv-on-fault);
  }
  .banner.info {
    background: var(--rv-ground-2);
  }
  /* More help in the docs, which open in a new tab. */
  .help-link {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    white-space: nowrap;
  }
  .help-link svg {
    width: 15px;
    height: 15px;
  }
  .problem .help-link {
    margin-left: 10px;
  }
  /* An action (Try again) and More help: a row of their own under the words. */
  .problem .acts {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px 14px;
    margin-top: 8px;
  }
  .problem .acts .help-link {
    margin-left: 0;
  }
  /* A problem's technical text, for support, under its plain words. */
  .problem details {
    margin-top: 6px;
    font-size: 13px;
  }
  .problem summary {
    cursor: var(--rv-pointer, pointer);
    font-weight: 500;
  }
  .problem .technical {
    display: block;
    margin-top: 4px;
    font-family: var(--rv-mono);
    white-space: pre-wrap;
    overflow-wrap: anywhere;
  }
  /* Facts as ruled rows: a label, then its value. */
  dl.facts {
    display: grid;
    grid-template-columns: minmax(0, 10em) minmax(0, 1fr);
    margin: 8px 0;
    font-size: 15px;
  }
  dl.facts dt,
  dl.facts dd {
    margin: 0;
    padding: 8px 0;
    border-bottom: 1px solid var(--rv-rule);
  }
  dl.facts dt {
    padding-right: 20px;
    color: var(--rv-muted);
  }
  /* A form: each setting's label in a column, then its controls. */
  .form {
    display: grid;
    grid-template-columns: minmax(0, 12em) minmax(0, 1fr);
    border-top: 1px solid var(--rv-rule);
  }
  .form > .label {
    padding: 13px 16px 13px 0;
    border-bottom: 1px solid var(--rv-rule);
    color: var(--rv-muted);
    font-size: 15px;
  }
  .form > .field {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 2px 22px;
    min-width: 0;
    padding: 8px 0;
    border-bottom: 1px solid var(--rv-rule);
  }
  .form > .field.stack {
    flex-direction: column;
    align-items: flex-start;
  }
  .form select {
    min-height: 36px;
    max-width: 100%;
  }
  label.option {
    display: inline-flex;
    align-items: flex-start;
    gap: 10px;
    min-height: 32px;
    padding: 4px 0;
    box-sizing: border-box;
    line-height: 1.45;
  }
  label.option input {
    flex: none;
    margin: 0;
  }
  label.option.nested {
    margin-left: 28px;
  }
  @media (max-width: 600px) {
    .form {
      grid-template-columns: minmax(0, 1fr);
    }
    .form > .label {
      padding: 12px 0 0;
      border-bottom: none;
    }
  }
  .actions {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
  }
  /* A report to read and copy: a sheet under a rule. */
  pre.report {
    margin: 0;
    padding: 14px 16px;
    max-height: 480px;
    overflow: auto;
    background: var(--rv-ground-2);
    border-top: 2px solid var(--rv-rule-strong);
    font-size: 13px;
    line-height: 1.55;
    white-space: pre-wrap;
    overflow-wrap: anywhere;
    user-select: text;
    -webkit-user-select: text;
  }
  /* A disclosure: its drawn arrow turns when open. */
  summary {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    min-height: 32px;
    cursor: var(--rv-pointer, pointer);
    list-style: none;
    font-weight: 500;
  }
  summary::-webkit-details-marker {
    display: none;
  }
  summary svg {
    flex: none;
    width: 16px;
    height: 16px;
  }
  details[open] > summary svg {
    transform: rotate(180deg);
  }
  * {
    scrollbar-width: thin;
    scrollbar-color: var(--rv-rule) transparent;
  }
`, _t = r`
  .state {
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 3px 8px;
    background: var(--rv-board-veil);
    color: var(--rv-on-board);
    font-size: 13px;
    font-weight: 500;
    line-height: 18px;
    white-space: nowrap;
  }
  .label {
    display: flex;
    flex-direction: column;
    padding: 26px 48px 8px 10px;
    background: linear-gradient(to top, var(--rv-board-shade), transparent);
    color: var(--rv-on-board);
    pointer-events: none;
  }
  .name {
    font-size: 15px;
    font-weight: 500;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .corner-button {
    width: 34px;
    height: 34px;
    min-height: 0;
    padding: 6px;
    border: none;
    border-radius: 2px;
    background: var(--rv-board-button);
    color: var(--rv-on-board);
  }
  @media (hover: hover) {
    .corner-button:hover:not(:disabled) {
      background: var(--rv-board-button-hover);
    }
  }
  .corner-button:focus-visible {
    outline: 2px solid var(--rv-on-board);
    outline-offset: 2px;
  }
  .corner-button svg {
    width: 22px;
    height: 22px;
  }
`, vt = r`
  .board-num {
    min-width: 26px;
    height: 26px;
    padding: 0 5px;
    box-sizing: border-box;
    display: grid;
    place-items: center;
    background: var(--rv-on-board);
    color: var(--rv-board);
    font-family: var(--rv-font-cond);
    font-size: 15px;
    font-weight: 600;
    line-height: 1;
  }
`, yt = {
	text: "Too many cameras are streaming from this recorder at once.",
	advice: "Close live view on another screen, or keep fewer cameras warm."
}, bt = {
	text: "Live view's video service is not running.",
	advice: "Restart Home Assistant. If it stays, run the live check."
}, xt = {
	text: "This browser cannot play this camera's video.",
	advice: "Try Chrome or Safari, or set the camera's video to H.264 in the Reolink app."
}, St = {
	text: "The camera refused Home Assistant's login.",
	advice: "Check its password in the Reolink integration."
}, Ct = {
	text: "It could not be woken.",
	advice: "It may be out of Wi-Fi range or low on battery. Try again in a moment."
}, wt = {
	text: "The camera did not answer.",
	advice: "Check that it is powered and connected. It tries again by itself."
}, Tt = {
	text: "No connection for live video could be made from here.",
	advice: "It tries again by itself. If it stays, run the live check on this device."
}, Et = {
	text: "The camera sent no picture in time.",
	advice: "It may be busy, or far from its Wi-Fi. It tries again by itself."
}, Dt = {
	text: "The camera's video stopped.",
	advice: "It starts again by itself."
}, k = /did not give its stream address|i\/o timeout|timed? ?out|connection refused|no route to host|unreachable|dial tcp|\bEOF\b/i;
function A(e, t = !1) {
	return /every stream slot|slots? .*in use/i.test(e) ? yt : /go2rtc (is not running|is not installed|did not start)|did not start within|exited with code/i.test(e) ? bt : /refused (video|audio)|MSE refused|codec|no MediaSource|append failed|not supported/i.test(e) ? xt : /\b401\b|unauthori[sz]ed|wrong (user|password)|password/i.test(e) ? St : t && (k.test(e) || /no frame|closed the stream/i.test(e)) ? Ct : k.test(e) ? wt : /ICE failed|no path/i.test(e) ? Tt : /no frame within|no new frame/i.test(e) ? Et : /closed the stream|stream ended/i.test(e) ? Dt : {
		text: "Live video stopped.",
		advice: "It tries again by itself. The tile's debug info has the details."
	};
}
//#endregion
//#region src/playback/codec.ts
function j() {
	let e = navigator.mediaCapabilities, t = e?.decodingInfo;
	return t ? t.bind(e) : void 0;
}
async function Ot(e, t = j()) {
	if (!e) return {
		main: !0,
		reason: "not tried yet: falls back to SD if this browser cannot play it"
	};
	if (!e.width || !e.height) return {
		main: !1,
		reason: "main stream size unknown"
	};
	let n = `${e.codec} at ${e.width}×${e.height}`;
	if (!t) return {
		main: !1,
		reason: "this browser cannot report what it decodes"
	};
	try {
		let r = await t({
			type: "file",
			video: {
				contentType: `video/mp4; codecs="${e.codec}"`,
				width: e.width,
				height: e.height,
				bitrate: 8e6,
				framerate: 25
			}
		});
		return r.supported ? r.smooth ? {
			main: !0,
			reason: `${n} is supported`
		} : {
			main: !1,
			reason: `${n} would not play smoothly here`
		} : {
			main: !1,
			reason: `this browser cannot decode ${n}`
		};
	} catch {
		return {
			main: !1,
			reason: `this browser cannot check ${n}`
		};
	}
}
function kt(e = navigator.userAgent) {
	return !(/AppleWebKit/.test(e) && !/Chrome|Chromium|CriOS|Edg|Android|FxiOS/.test(e));
}
//#endregion
//#region src/live/hd.ts
var At = 4096, jt = Ye.find((e) => e.startsWith("hvc1.")) ?? "hvc1.1.6.L153.B0", M = "This browser cannot play this camera's HD video.";
async function N(e, t = j()) {
	let n = (t, n) => e.streams.ext ? {
		stream: "ext",
		reason: `ext: ${t}`
	} : {
		stream: null,
		reason: `SD only: ${t}, and there is no ext stream`,
		note: n
	}, r = e.streams.main;
	if (!r) return n("no main stream", "This camera sends no HD video here.");
	let i = r.encoding, a = i?.width ?? void 0, o = i?.height ?? void 0, s = a && o ? `${a}×${o}` : void 0;
	if (a && a > 4096) return n(`the main stream's ${s ?? `${a} pixels`} is wider than ${At} pixels`, "This camera's HD video is too large to play in a browser.");
	let c = i?.codec?.toLowerCase();
	if (c === "h264") return {
		stream: "main",
		reason: `main: H.264${s ? ` at ${s}` : ""}`
	};
	if (c !== "h265" && c !== "hevc") return n(`the main stream's codec is ${c ?? "unknown"}`, M);
	if (!a || !o || !s) return n("the main stream is H.265 at an unknown size", M);
	if (!t) return n("this browser cannot say whether it decodes H.265", M);
	try {
		let e = await t({
			type: "media-source",
			video: {
				contentType: `video/mp4; codecs="${jt}"`,
				width: a,
				height: o,
				bitrate: (i?.bit_rate ?? 8e3) * 1e3,
				framerate: i?.frame_rate ?? 25
			}
		});
		return e.supported ? e.smooth ? {
			stream: "main",
			reason: `main: H.265 at ${s}, smooth here`
		} : n(`H.265 at ${s} would not play smoothly here`, "This camera's HD video would stutter on this device.") : n(`this browser cannot decode H.265 at ${s}`, M);
	} catch {
		return n(`this browser cannot check H.265 at ${s}`, M);
	}
}
//#endregion
//#region src/playback/mse-feeder.ts
var P = class extends Error {}, F = 4e3, Mt = 2e4, Nt = 12e4, Pt = 16777216, Ft = 50331648, It = 1e3, Lt = 500, Rt = .1;
function I() {
	let e = window;
	if (typeof e.ManagedMediaSource == "function") return "ManagedMediaSource";
	if (typeof e.MediaSource == "function") return "MediaSource";
}
function zt(e) {
	return window[e];
}
function L(e) {
	let t = [];
	for (let n = 0; n < e.length; n += 1) {
		let r = {
			start: e.start(n),
			end: e.end(n)
		}, i = t.at(-1);
		i && r.start - i.end < .5 ? i.end = Math.max(i.end, r.end) : t.push(r);
	}
	return t;
}
function Bt(e, t) {
	let n = Math.min(30 * Math.max(1, e), 240);
	return t > 0 ? Math.max(4, Math.min(n, Ft / t)) : n;
}
function Vt(e) {
	return e.aborted;
}
function Ht(e) {
	return e instanceof DOMException && e.name === "QuotaExceededError";
}
var Ut = class {
	_video;
	_src;
	_onError;
	stats;
	_source;
	_buffer;
	_url;
	_pending;
	_next;
	_runStartS;
	_endS;
	_bytesPerSecond = 0;
	_ready = !1;
	_closed = !1;
	_offTarget = 0;
	_stallTimer;
	_stillAt;
	_nudgedTo;
	_nudgesHere = 0;
	_leftAt;
	_listeners = [];
	constructor(e, t, n) {
		this._video = e, this._src = t, this._onError = n, this.stats = {
			api: "MediaSource",
			mime: "",
			source: "file",
			firstSource: void 0,
			atSource: void 0,
			switches: 0,
			windows: 0,
			bytes: 0,
			lastWaitMs: void 0,
			trims: 0,
			fetching: !1,
			nudges: 0
		};
	}
	get closed() {
		return this._closed;
	}
	get streaming() {
		return this._source?.streaming;
	}
	get around() {
		let e = this._video.currentTime, t = this._buffer ? this._rangeAt(e) : void 0;
		return t ? {
			ahead: t.end - e,
			behind: e - t.start
		} : {
			ahead: 0,
			behind: 0
		};
	}
	async start(e) {
		let t = I();
		if (!t) throw new P("this browser has no MediaSource");
		this.stats.api = t;
		let n = zt(t), r = this._get(`init?at=${Math.round(e)}`), i = new AbortController(), a = this._ask({ at: e }, F, i);
		r.catch(() => void 0), a.catch(() => void 0);
		let o = !1;
		try {
			let t = new n();
			this._source = t, this._video.disableRemotePlayback = !0, this._url = URL.createObjectURL(t);
			let s = new Promise((e) => {
				t.addEventListener("sourceopen", () => {
					e();
				}, { once: !0 });
			});
			if (this._video.src = this._url, await s, this._gone()) return;
			let c = await r, l = c.headers.get("X-RV-Mime") ?? "";
			if (this.stats.mime = l, this.stats.source = c.headers.get("X-RV-Source") ?? "file", !l || !n.isTypeSupported(l)) throw new P(`MSE cannot play ${l || "this recording"}`);
			let u = new Uint8Array(await c.arrayBuffer());
			if (this._gone()) return;
			this._buffer = t.addSourceBuffer(l), this._src.durationMs > 0 && (t.duration = this._src.durationMs / 1e3);
			for (let e of [
				"timeupdate",
				"seeking",
				"ratechange",
				"progress"
			]) this._listen(this._video, e, this._pump);
			this._listen(this._video, "waiting", this._jumpGap), this._listen(t, "startstreaming", this._pump), this._listen(this._buffer, "updateend", this._pump), this._listen(this._buffer, "bufferedchange", this._pump), await this._append(u), o = !0, await this._fetch({ at: e }, F, !0, {
				asked: a,
				controller: i
			});
		} finally {
			o || i.abort();
		}
		e > 0 && this._video.currentTime === 0 && (this._video.currentTime = e / 1e3), this._ready = !0, this._pump(), this._closed || (this._stallTimer = setInterval(this._watchStall, Lt));
	}
	destroy() {
		this._closed = !0, clearInterval(this._stallTimer), this._pending?.controller.abort(), this._pending = void 0;
		for (let [e, t, n] of this._listeners) e.removeEventListener(t, n);
		this._listeners.length = 0, this._url && URL.revokeObjectURL(this._url);
	}
	_gone() {
		return this._closed;
	}
	_settle(e) {
		this._pending && this._pending.controller === e && (this._pending = void 0), this.stats.fetching = this._pending !== void 0;
	}
	_listen(e, t, n) {
		e.addEventListener(t, n), this._listeners.push([
			e,
			t,
			n
		]);
	}
	async _get(e, t) {
		let n = await this._src.fetch(`${this._src.base}/${e}`, t ? { signal: t } : {});
		if (!n.ok) {
			let e = await n.text().catch(() => "");
			throw e.startsWith("not playable as fragments") ? new P(e) : Error(`HTTP ${n.status}${e ? `: ${e}` : ""}`);
		}
		return n;
	}
	_pump = () => {
		let e = this._buffer;
		if (this._closed || !this._ready || !e) return;
		let t = this._video.currentTime, n = this._rangeAt(t);
		if (!n && this._endS !== void 0 && t >= this._endS - .5) return;
		let r = this._pending;
		if (r) {
			if (n || t >= r.fromS - .1 && t < r.toS) return;
			r.controller.abort(), this._pending = void 0;
		}
		if (e.updating) return;
		if (!n) {
			let e = this._next, n = this._runStartS;
			e && n !== void 0 && t >= e.atS - .5 && t < e.atS + .5 ? this._fetch({ first: e.index }, F, !1) : this._fetch({ at: t * 1e3 }, F, !1);
			return;
		}
		if (this._trim(t, n)) return;
		if (this._endS !== void 0 && n.end >= this._endS - .5) {
			this._endOfStream();
			return;
		}
		if (this._source?.streaming === !1 || n.end - t >= Bt(this._video.playbackRate, this._bytesPerSecond)) return;
		let i = this._next, a = i && Math.abs(i.atS - n.end) < .5 ? { first: i.index } : { at: n.end * 1e3 }, o = Math.min(Mt * Math.max(1, this._video.playbackRate), Nt);
		this._fetch(a, o, !1);
	};
	async _ask(e, t, n) {
		let r = performance.now(), i = e.first === void 0 ? `at=${Math.round(e.at ?? 0)}` : `first=${e.first}`, a = this._buffer ? `&have=${encodeURIComponent(this.stats.source)}` : "", o = await this._get(`frags?${i}&ms=${Math.round(t)}&bytes=${Pt}${a}`, n.signal);
		return {
			response: o,
			data: new Uint8Array(await o.arrayBuffer()),
			began: r
		};
	}
	async _fetch(e, t, n, r) {
		let i = r?.controller ?? new AbortController(), a = e.at === void 0 ? this._next?.atS ?? 0 : e.at / 1e3;
		this._pending = {
			controller: i,
			fromS: a,
			toS: a + t / 1e3
		}, this.stats.fetching = !0;
		try {
			let { response: n, data: a, began: o } = await (r?.asked ?? this._ask(e, t, i));
			if (this._closed || i.signal.aborted) return;
			let s = (e) => Number(n.headers.get(`X-RV-${e}`)), [c, l, u, d] = [
				s("First"),
				s("Count"),
				s("Start"),
				s("End")
			];
			if (this.stats.windows += 1, this.stats.bytes += a.length, this.stats.lastWaitMs = performance.now() - o, l > 0) {
				let t = n.headers.get("X-RV-Source") ?? "file", r = Math.min(s("Init") || 0, a.length), o = r > 0 ? {
					mime: n.headers.get("X-RV-Mime") ?? "",
					data: a.subarray(0, r)
				} : void 0, f = o ? a.subarray(r) : a;
				if (t !== this.stats.source && (await this._switch(t, i.signal, o), this._gone() || Vt(i.signal))) return;
				await this._append(f), e.at !== void 0 && this._onTarget(e.at / 1e3), this.stats.firstSource ??= t, e.at !== void 0 && (this.stats.atSource = t), (e.first === void 0 || this._runStartS === void 0) && (this._runStartS = u / 1e3), this._next = {
					index: c + l,
					atS: d / 1e3
				}, d > u && (this._bytesPerSecond = f.length * 1e3 / (d - u));
			}
			if (n.headers.get("X-RV-Last") === "1") {
				let t = e.first === void 0 ? void 0 : this._next?.atS;
				this._endS = l > 0 ? d / 1e3 : t ?? this._video.duration, this._endOfStream();
			}
			if (l === 0) {
				this._settle(i), setTimeout(this._pump, It);
				return;
			}
		} catch (e) {
			if (this._closed || i.signal.aborted) return;
			if (n) throw e;
			this._closed = !0, this._onError(e instanceof Error ? e : Error(String(e)));
			return;
		} finally {
			this._settle(i);
		}
		this._pump();
	}
	async _switch(e, t, n) {
		let r = n;
		if (!r) {
			let n = await this._get(`init?source=${e}`, t);
			r = {
				mime: n.headers.get("X-RV-Mime") ?? "",
				data: new Uint8Array(await n.arrayBuffer())
			};
		}
		let { mime: i, data: a } = r;
		if (this._gone() || Vt(t)) return;
		let o = this._buffer;
		i && i !== this.stats.mime && o && typeof o.changeType == "function" && (o.changeType(i), this.stats.mime = i), await this._append(a), this.stats.source = e, this.stats.switches += 1;
	}
	async _append(e) {
		let t = this._buffer;
		if (t) {
			await this._idle(t);
			try {
				t.appendBuffer(e);
			} catch (n) {
				if (!Ht(n)) throw n;
				await this._removeAllBut(t, 2), t.appendBuffer(e);
			}
			await this._idle(t);
		}
	}
	_idle(e) {
		return e.updating ? new Promise((t, n) => {
			let r = () => {
				e.removeEventListener("error", i), t();
			}, i = () => {
				e.removeEventListener("updateend", r), n(new P("append error"));
			};
			e.addEventListener("updateend", r, { once: !0 }), e.addEventListener("error", i, { once: !0 });
		}) : Promise.resolve();
	}
	async _removeAllBut(e, t) {
		let n = this._video.currentTime;
		for (let r of L(e.buffered)) {
			let i = Math.max(r.start, n - t), a = Math.min(r.end, n + t);
			a <= i ? (this._remove(e, r.start, r.end), await this._idle(e)) : (i > r.start && (this._remove(e, r.start, i), await this._idle(e)), r.end > a && (this._remove(e, a, r.end), await this._idle(e)));
		}
		this.stats.trims += 1;
	}
	_trim(e, t) {
		let n = this._buffer;
		if (!n) return !1;
		for (let r of L(n.buffered)) if (r.start !== t.start && (r.end < e - 30 || r.start > e + 240)) return this._remove(n, r.start, r.end), this.stats.trims += 1, !0;
		return e - t.start > 40 && (this._remove(n, t.start, e - 30), this.stats.trims += 1, !0);
	}
	_remove(e, t, n) {
		e.remove(t, n);
		let r = this._runStartS, i = this._next;
		r === void 0 || !i || n <= r || t >= i.atS || (this._runStartS = n >= i.atS - .5 ? void 0 : n);
	}
	_endOfStream() {
		let e = this._source, t = this._buffer;
		if (e && t && e.readyState === "open") {
			if (t.updating) t.addEventListener("updateend", () => {
				this._endOfStream();
			}, { once: !0 });
			else try {
				e.endOfStream();
			} catch {}
		}
	}
	_rangeAt(e) {
		let t = this._buffer;
		if (t) return L(t.buffered).find((t) => e >= t.start - .05 && e < t.end);
	}
	_onTarget(e) {
		let t = this._buffer;
		if (!t || L(t.buffered).some((t) => e >= t.start - .5 && e < t.end)) this._offTarget = 0;
		else if (this._offTarget += 1, this._offTarget >= 3) throw Error(`the recording's fragments do not hold the time asked (${e.toFixed(1)} s), 3 windows in a row`);
	}
	_watchStall = () => {
		let e = this._video;
		if (this._closed || !this._buffer || e.paused || e.seeking || e.ended || e.readyState < 3) {
			this._stillAt = void 0;
			return;
		}
		let t = e.currentTime, n = this._rangeAt(t);
		if (!n || n.end - t < .5 || t === this._leftAt) {
			this._stillAt = void 0;
			return;
		}
		let r = performance.now();
		if (this._stillAt?.t !== t) {
			this._stillAt = {
				t,
				since: r
			};
			return;
		}
		if (r - this._stillAt.since < 1500) return;
		this._stillAt = void 0;
		let i = this._nudgedTo !== void 0 && Math.abs(t - this._nudgedTo) < .01;
		if (this._nudgesHere = i ? this._nudgesHere + 1 : 1, this._nudgesHere > 3) {
			this._leftAt = t, this._nudgedTo = void 0;
			return;
		}
		let a = Math.min(t + Rt * this._nudgesHere, n.end - .05);
		this._nudgedTo = a, this.stats.nudges += 1, e.currentTime = a, e.dispatchEvent(new CustomEvent("rv-nudge", { detail: {
			from: t,
			to: a
		} }));
	};
	_jumpGap = () => {
		let e = this._buffer;
		if (this._closed || !e) return;
		let t = this._video.currentTime, n = e.buffered;
		for (let e = 0; e < n.length; e += 1) {
			let r = n.start(e);
			if (r > t && r - t < .5) {
				this._video.currentTime = r + .001;
				return;
			}
		}
	};
}, Wt = 10, Gt = 2, Kt = .5, qt = 1e4;
function Jt(e) {
	return new Promise((t) => {
		let n = !1, r = () => {
			n || (n = !0, t(performance.now()));
		};
		typeof e.requestVideoFrameCallback == "function" ? e.requestVideoFrameCallback(() => {
			r();
		}) : e.addEventListener("playing", r, { once: !0 });
	});
}
var Yt = class {
	video;
	done;
	onEnd;
	t0 = performance.now();
	steps = {};
	closed = !1;
	_resolve;
	_timer;
	_playing = !1;
	_ended = !1;
	_lastFrame = 0;
	_stallTimer;
	constructor(e, t) {
		this.video = e, this.done = new Promise((e) => {
			this._resolve = e;
		}), this._timer = setTimeout(() => {
			this.fail(`no frame within ${Math.round(t / 1e3)} s`);
		}, t), e.muted = !0, e.playsInline = !0, e.autoplay = !0, Jt(e).then(async (t) => {
			if (this.closed) return;
			clearTimeout(this._timer), this._playing = !0, this._watchFrames();
			let n = await this.describe().catch(() => ({}));
			this._resolve({
				ok: !0,
				firstFrameMs: t - this.t0,
				steps: this.steps,
				...e.videoWidth ? {
					width: e.videoWidth,
					height: e.videoHeight
				} : {},
				...n
			});
		}, () => void 0);
	}
	step(e) {
		this.steps[e] ??= Math.round(performance.now() - this.t0);
	}
	fail(e, t = !1) {
		if (clearTimeout(this._timer), this._playing) {
			if (this._ended || this.closed) return;
			this._ended = !0, clearInterval(this._stallTimer), this.onEnd?.(e, t);
		} else this.describe().catch(() => ({})).then((t) => {
			this._resolve({
				ok: !1,
				error: e,
				steps: this.steps,
				...t
			});
		});
	}
	describe() {
		return Promise.resolve({});
	}
	play() {
		this.video.play().catch(() => void 0);
	}
	_watchFrames() {
		let e = this.video;
		this._lastFrame = performance.now();
		let t = () => {
			this._lastFrame = performance.now();
		};
		if (typeof e.requestVideoFrameCallback == "function") {
			let n = () => {
				t(), !this.closed && !this._ended && e.requestVideoFrameCallback(n);
			};
			e.requestVideoFrameCallback(n);
		} else e.addEventListener("timeupdate", t);
		this._stallTimer = setInterval(() => {
			performance.now() - this._lastFrame > 1e4 && this.fail(`no new frame for ${Math.round(qt / 1e3)} s`);
		}, 1e3);
	}
	close() {
		this.closed = !0, clearTimeout(this._timer), clearInterval(this._stallTimer);
		let e = this.video;
		e.pause(), e.srcObject = null, e.removeAttribute("src"), e.load();
	}
}, Xt = class extends Yt {
	pc;
	async connect(e) {
		let t = new RTCPeerConnection({ iceServers: e });
		this.pc = t, t.addTransceiver("video", { direction: "recvonly" }), t.addTransceiver("audio", { direction: "recvonly" }), t.addEventListener("track", (e) => {
			this.step("track"), this.video.srcObject || (this.video.srcObject = e.streams[0] ?? new MediaStream([e.track]), this.play());
		}), t.addEventListener("iceconnectionstatechange", () => {
			let e = t.iceConnectionState;
			(e === "connected" || e === "completed") && this.step("connected"), e === "failed" && this.fail("ICE failed: no path between the browser and the server");
		}), t.addEventListener("icegatheringstatechange", () => {
			t.iceGatheringState === "complete" && this.step("gathered");
		});
		let n = await t.createOffer();
		return await t.setLocalDescription(n), this.step("offer"), n;
	}
	async describe() {
		return this.pc ? { pair: et(await this.pc.getStats()) } : {};
	}
	close() {
		super.close(), this.pc?.close();
	}
}, Zt = class extends Xt {
	_hass;
	_unsubscribe;
	_session;
	_early = [];
	constructor(e, t, n, r, i) {
		super(t, i), this._hass = e, this._start(n, r);
	}
	async _start(e, t) {
		try {
			let n = await this.connect(t);
			this.pc?.addEventListener("icecandidate", (e) => {
				let t = e.candidate?.candidate;
				t && (this._session ? this._send(t) : this._early.push(t));
			}), this._unsubscribe = await Ae(this._hass, e, n.sdp ?? "", (e) => {
				this._signal(e);
			}), this.closed && this._unsubscribe();
		} catch (e) {
			this.fail(m(e).message);
		}
	}
	async _send(e) {
		this._session && !this.closed && await je(this._hass, this._session, e).catch(() => void 0);
	}
	async _signal(e) {
		let t = this.pc;
		if (t && !this.closed) try {
			switch (e.type) {
				case "session":
					this._session = e.session_id;
					for (let e of this._early.splice(0)) this._send(e);
					return;
				case "answer":
					this.step("answer"), await t.setRemoteDescription({
						type: "answer",
						sdp: e.sdp
					});
					return;
				case "candidate":
					e.candidate && await t.addIceCandidate({
						candidate: e.candidate,
						sdpMid: "0"
					});
					return;
				case "error":
					this.fail(e.message);
					return;
				case "closed":
					this.step("closed");
					return;
			}
		} catch (e) {
			this.fail(m(e).message);
		}
	}
	close() {
		super.close(), this._unsubscribe?.().catch(() => void 0);
	}
}, Qt = class extends Xt {
	_hass;
	_entityId;
	_unsubscribe;
	_session;
	_early = [];
	constructor(e, t, n, r) {
		super(t, r), this._hass = e, this._entityId = n, this._start();
	}
	async _start() {
		try {
			let e = await this._hass.callWS({
				type: "camera/webrtc/get_client_config",
				entity_id: this._entityId
			});
			this.step("config");
			let t = await this.connect(e.configuration.iceServers ?? []);
			this.pc?.addEventListener("icecandidate", (e) => {
				if (!e.candidate) return;
				let t = e.candidate.toJSON();
				this._session ? this._send(t) : this._early.push(t);
			}), this._unsubscribe = await this._hass.connection.subscribeMessage((e) => {
				this._signal(e);
			}, {
				type: "camera/webrtc/offer",
				entity_id: this._entityId,
				offer: t.sdp ?? ""
			}), this.closed && this._unsubscribe();
		} catch (e) {
			this.fail(m(e).message);
		}
	}
	async _send(e) {
		this._session && !this.closed && await this._hass.callWS({
			type: "camera/webrtc/candidate",
			entity_id: this._entityId,
			session_id: this._session,
			candidate: e
		}).catch(() => void 0);
	}
	async _signal(e) {
		let t = this.pc;
		if (t && !this.closed) try {
			switch (e.type) {
				case "session":
					this._session = e.session_id;
					for (let e of this._early.splice(0)) this._send(e);
					return;
				case "answer":
					this.step("answer"), await t.setRemoteDescription({
						type: "answer",
						sdp: e.answer
					});
					return;
				case "candidate":
					await t.addIceCandidate(e.candidate);
					return;
				case "error":
					this.fail(`${e.code}: ${e.message}`);
					return;
			}
		} catch (e) {
			this.fail(m(e).message);
		}
	}
	close() {
		super.close(), this._unsubscribe?.().catch(() => void 0);
	}
}, $t = class extends Yt {
	_hass;
	_base;
	_videoOnly;
	_ws;
	_buffer;
	_url;
	_queue = [];
	_api;
	_mime = "";
	_started = !1;
	constructor(e, t, n, r, i = location.href, a = !1) {
		super(t, r), this._hass = e, this._base = i, this._videoOnly = a, this._start(n);
	}
	async _start(e) {
		let t = I();
		if (!t) {
			this.fail("this browser has no MediaSource");
			return;
		}
		this._api = t;
		let n = window[t];
		try {
			let { path: t } = await Te(this._hass, e);
			if (this.step("url"), this.closed) return;
			let r = new WebSocket(x(t, this._base));
			r.binaryType = "arraybuffer", this._ws = r, r.addEventListener("open", () => {
				this.step("open");
				let e = Xe((e) => n.isTypeSupported(e), this._videoOnly);
				r.send(JSON.stringify({
					type: "mse",
					value: e
				}));
			}), r.addEventListener("message", (e) => {
				typeof e.data == "string" ? this._text(e.data, n) : this._media(e.data);
			}), r.addEventListener("close", () => {
				this.closed || this.fail("the server closed the stream", !0);
			});
		} catch (e) {
			this.fail(m(e).message);
		}
	}
	_text(e, t) {
		let n;
		try {
			n = JSON.parse(e);
		} catch {
			return;
		}
		if (n.type === "error") {
			this.fail(n.value ?? "error");
			return;
		}
		if (n.type !== "mse" || !n.value) return;
		this.step("mime"), this._mime = n.value;
		let r = new t();
		this.video.disableRemotePlayback = !0, this._url = URL.createObjectURL(r), r.addEventListener("sourceopen", () => {
			try {
				this._buffer = r.addSourceBuffer(n.value ?? ""), this._buffer.mode = "segments", this._buffer.addEventListener("updateend", () => {
					this._appended();
				}), this._next();
			} catch (e) {
				this.fail(`MSE refused ${n.value ?? ""}: ${m(e).message}`);
			}
		}, { once: !0 }), this.video.src = this._url;
	}
	_media(e) {
		this.step("first data"), this._queue.push(e), this._next();
	}
	_next() {
		let e = this._buffer;
		if (!e || e.updating || this.closed) return;
		let t = this._queue.shift();
		if (t) try {
			e.appendBuffer(t);
		} catch (e) {
			this.fail(`append failed: ${m(e).message}`);
		}
	}
	_appended() {
		let e = this._buffer, t = this.video;
		if (!e || this.closed) return;
		let n = e.buffered;
		if (n.length) {
			let r = n.start(0), i = n.end(n.length - 1);
			if (!this._started && i > r ? (this._started = !0, this.step("appended"), t.currentTime = Math.max(r, i - Kt), this.play()) : i - t.currentTime > Gt && (t.currentTime = i - .3), t.currentTime - r > 20 && !e.updating) {
				e.remove(r, t.currentTime - Wt);
				return;
			}
		}
		this._next();
	}
	describe() {
		return Promise.resolve(this._api ? { mse: {
			api: this._api,
			mime: this._mime
		} } : {});
	}
	close() {
		this._ws?.close(), super.close(), this._url && URL.revokeObjectURL(this._url);
	}
}, en = {
	WebRTC: 15e3,
	MSE: 12e3
}, R = [
	1,
	2,
	5,
	10,
	30
], tn = 12e5, nn = 36e5, z = new class {
	_cuts = [];
	until = 0;
	note(e = Date.now()) {
		let t = this._cuts.at(-1);
		return t !== void 0 && e - t < 1e4 || (this._cuts = [...this._cuts.filter((t) => e - t < tn), e], this._cuts.length < 2 || this.preferWebRtc(e)) ? !1 : (this.until = e + nn, this._cuts = [], !0);
	}
	preferWebRtc(e = Date.now()) {
		return e < this.until;
	}
	giveUp() {
		this.until = 0;
	}
}(), rn = 6048e5, an = "reolink-viewer.webrtc-blocked", B = new class {
	_host;
	_storage;
	_until = 0;
	constructor(e = location.host, t = () => localStorage) {
		this._host = e, this._storage = t;
	}
	get until() {
		let e = this._read()[this._host];
		return Math.max(this._until, typeof e == "number" ? e : 0);
	}
	preferMse(e = Date.now()) {
		return e < this.until;
	}
	note(e = Date.now()) {
		return !this.preferMse(e) && (this._keep(e + rn), !0);
	}
	works() {
		this.until && this._keep(0);
	}
	_keep(e) {
		this._until = e;
		try {
			let t = Object.fromEntries(Object.entries(this._read()).filter(([e]) => e !== this._host));
			e && (t[this._host] = e), this._storage()?.setItem(an, JSON.stringify(t));
		} catch {}
	}
	_read() {
		try {
			let e = JSON.parse(this._storage()?.getItem(an) ?? "{}");
			return e && typeof e == "object" ? e : {};
		} catch {
			return {};
		}
	}
}(), on = (e, t, n, r, i, a) => e === "MSE" ? new $t(t, n, r, a) : new Zt(t, n, r, i, a), sn = class {
	_hass;
	_video;
	ref;
	options;
	_onState;
	_factory;
	_cuts;
	_webRtc;
	state = { kind: "idle" };
	events = [];
	_session;
	_timer;
	_failures = 0;
	_switchNoted = !1;
	_blockedNoted = !1;
	_run = 0;
	constructor(e, t, n, r, i = () => void 0, a = on, o = z, s = B) {
		this._hass = e, this._video = t, this.ref = n, this.options = r, this._onState = i, this._factory = a, this._cuts = o, this._webRtc = s;
	}
	get running() {
		return this.state.kind !== "idle";
	}
	start() {
		this.running || (this._failures = 0, this._attempt(this._run));
	}
	retryNow() {
		this.state.kind === "waiting" && (clearTimeout(this._timer), this._attempt(this._run));
	}
	stop() {
		this._run += 1, clearTimeout(this._timer), this._session?.close(), this._session = void 0, this.state.kind !== "idle" && this._note("stopped"), this._set({ kind: "idle" });
	}
	async _attempt(e) {
		let t = this._webRtc.preferMse(), n = t || this.options.warm && !this._cuts.preferWebRtc(), r = this.options.warm && !n;
		r && !this._switchNoted && this._note("WebRTC first: this network cuts MSE's connections"), this._switchNoted = r;
		let i = t && !this.options.warm;
		i && !this._blockedNoted && this._note("MSE first: WebRTC does not connect from here"), this._blockedNoted = i;
		let a = n ? ["MSE", "WebRTC"] : ["WebRTC", "MSE"], o = "failed", s = !1, c;
		for (let t of a) {
			this._note(`${t}: starting`), this._set({
				kind: "starting",
				transport: t,
				...c ? { after: c } : {}
			});
			let n = this._factory(t, this._hass, this._video, this.ref, this.options.iceServers, en[t]);
			this._session = n;
			let i = Date.now();
			n.onEnd = (r, a) => {
				this._ended(e, n, i, r, t === "MSE" && a);
			};
			let a = await n.done;
			if (e !== this._run || this._session !== n) return;
			if (a.ok) {
				let e = a.firstFrameMs;
				this._note(`${t}: playing${e === void 0 ? "" : `, first frame in ${(e / 1e3).toFixed(2)} s`}`), t === "WebRTC" ? this._webRtc.works() : s && this._webRtc.note() && this._note(`WebRTC could not connect but MSE played: MSE goes first from here for ${rn / 864e5} days`), this._set({
					kind: "playing",
					transport: t,
					result: a
				});
				return;
			}
			n.close(), this._session = void 0, o = `${t}: ${a.error ?? "failed"}`, c = o, this._note(o), t === "WebRTC" && "answer" in a.steps && !("connected" in a.steps) && (s = !0), r && t === "WebRTC" && this._cuts.preferWebRtc() && (this._cuts.giveUp(), this._note("WebRTC could not start either: MSE goes first again"));
		}
		this._failures += 1, this._wait(e, o);
	}
	_ended(e, t, n, r, i) {
		if (e !== this._run || this._session !== t) return;
		t.close(), this._session = void 0;
		let a = Date.now() - n;
		this._note(`ended after ${Math.round(a / 1e3)} s: ${r}`), i && a >= 6e4 && this._cuts.note() && this._note(`this page's MSE connections were cut twice within ${tn / 6e4} min: WebRTC goes first for ${nn / 6e4} min`), a >= 3e4 ? (this._failures = 0, this._attempt(e)) : (this._failures += 1, this._wait(e, r));
	}
	_wait(e, t) {
		let n = R[Math.min(this._failures, R.length) - 1] ?? R[0];
		this._note(`next try in ${n} s`), this._set({
			kind: "waiting",
			error: t,
			retryAt: Date.now() + n * 1e3
		}), this._timer = setTimeout(() => {
			e === this._run && this._attempt(e);
		}, n * 1e3);
	}
	_note(e) {
		this.events.push({
			at: Date.now(),
			text: e
		}), this.events.length > 20 && this.events.splice(0, this.events.length - 20);
	}
	_set(e) {
		this.state = e, this._onState(e);
	}
};
//#endregion
//#region src/network.ts
function V(e) {
	let t = e.toLowerCase();
	if (t.endsWith(".ui.nabu.casa")) return "Nabu Casa";
	if (t.endsWith(".ts.net")) return "Tailscale";
	let n = /^(\d+)\.(\d+)\.(\d+)\.(\d+)$/.exec(t);
	if (n) {
		let [e = 0, t = 0] = n.slice(1, 3).map(Number);
		return e === 100 && t >= 64 && t < 128 ? "Tailscale" : e === 10 || e === 127 || e === 192 && t === 168 || e === 172 && t >= 16 && t < 32 ? "local" : "remote";
	}
	return t === "localhost" || t.endsWith(".local") || t.endsWith(".lan") || !t.includes(".") ? "local" : "own domain";
}
var cn = () => navigator.connection;
function ln(e = location.hostname, t = cn()) {
	if (t?.saveData) return {
		where: "away",
		why: "with data saver on"
	};
	if (t?.type === "cellular") return {
		where: "away",
		why: "on mobile data"
	};
	if (t?.effectiveType && /2g|3g/.test(t.effectiveType)) return {
		where: "away",
		why: "on a slow connection"
	};
	switch (V(e)) {
		case "Nabu Casa": return {
			where: "away",
			why: "through Nabu Casa"
		};
		case "Tailscale": return {
			where: "away",
			why: "through Tailscale"
		};
		case "remote": return {
			where: "away",
			why: "away from home"
		};
		default: return {
			where: "home",
			why: "at home"
		};
	}
}
var un = "reolink-viewer.full-screen-hd";
function dn() {
	try {
		let e = JSON.parse(localStorage.getItem(un) ?? "{}");
		return e && typeof e == "object" ? e : {};
	} catch {
		return {};
	}
}
function H(e) {
	let t = dn()[e.where];
	return typeof t == "boolean" ? {
		hd: t,
		chosen: !0
	} : {
		hd: e.where === "home",
		chosen: !1
	};
}
function fn(e, t) {
	try {
		localStorage.setItem(un, JSON.stringify({
			...dn(),
			[e]: t
		}));
	} catch {}
}
var pn = "reolink-viewer.full-screen-keep-taps";
function mn() {
	try {
		return localStorage.getItem(pn) !== "off";
	} catch {
		return !0;
	}
}
function hn(e) {
	try {
		localStorage.setItem(pn, e ? "on" : "off");
	} catch {}
}
var U = 1.25, gn = 2.5, _n = "--rv-zoom-transform", vn = "button, a[href], input, select, textarea, [role='button'], [role='slider']", yn = 300, bn = 30, W = {
	scale: 1,
	x: 0,
	y: 0
};
function xn(e, t) {
	if (!t || t.w <= 0 || t.h <= 0 || e.w <= 0 || e.h <= 0) return {
		x: 0,
		y: 0,
		w: e.w,
		h: e.h
	};
	let n = Math.min(e.w / t.w, e.h / t.h), r = t.w * n, i = t.h * n;
	return {
		x: (e.w - r) / 2,
		y: (e.h - i) / 2,
		w: r,
		h: i
	};
}
function Sn(e, t, n, r, i) {
	let a = r * t;
	if (a <= i) return (i - a) / 2 - n * t;
	let o = -n * t, s = i - (n + r) * t;
	return Math.min(o, Math.max(s, e));
}
function G(e, t, n) {
	let r = Math.min(8, Math.max(1, e.scale));
	if (r <= 1.0001) return W;
	let i = xn(t, n);
	return {
		scale: r,
		x: Sn(e.x, r, i.x, i.w, t.w) || 0,
		y: Sn(e.y, r, i.y, i.h, t.h) || 0
	};
}
function K(e, t, n, r, i, a) {
	let o = Math.min(8, Math.max(1, t)), s = (n - e.x) / e.scale, c = (r - e.y) / e.scale;
	return G({
		scale: o,
		x: n - s * o,
		y: r - c * o
	}, i, a);
}
function Cn(e) {
	return e.scale === 1 ? "" : `translate(${e.x.toFixed(2)}px, ${e.y.toFixed(2)}px) scale(${e.scale.toFixed(4)})`;
}
var wn = class {
	_host;
	_options;
	zoom = W;
	_surface;
	_layer;
	_resize;
	_pointers = /* @__PURE__ */ new Map();
	_pinch;
	_pan;
	_lastTap;
	_moved = !1;
	_gestured = !1;
	_gestureFrom;
	constructor(e, t) {
		this._host = e, this._options = t, e.addController(this);
	}
	get zoomed() {
		return this.zoom.scale > 1;
	}
	get gestured() {
		return this._gestured;
	}
	hostDisconnected() {
		this.unbind();
	}
	bind(e, t) {
		t !== this._layer && (this._layer = t ?? void 0, this._apply()), e !== this._surface && (this.unbind(), e && (this._surface = e, this._apply(), e.addEventListener("pointerdown", this._onDown), e.addEventListener("pointermove", this._onMove), e.addEventListener("pointerup", this._onUp), e.addEventListener("pointercancel", this._onUp), e.addEventListener("wheel", this._onWheel, { passive: !1 }), e.addEventListener("gesturestart", this._onGestureStart), e.addEventListener("gesturechange", this._onGestureChange), e.addEventListener("gestureend", this._onGestureEnd), e.addEventListener("keydown", this._onKey), typeof ResizeObserver == "function" && (this._resize = new ResizeObserver(() => {
			this._set(this.zoom);
		}), this._resize.observe(e))));
	}
	unbind() {
		let e = this._surface;
		e && (e.removeEventListener("pointerdown", this._onDown), e.removeEventListener("pointermove", this._onMove), e.removeEventListener("pointerup", this._onUp), e.removeEventListener("pointercancel", this._onUp), e.removeEventListener("wheel", this._onWheel), e.removeEventListener("gesturestart", this._onGestureStart), e.removeEventListener("gesturechange", this._onGestureChange), e.removeEventListener("gestureend", this._onGestureEnd), e.removeEventListener("keydown", this._onKey), e.style.removeProperty(_n), this._resize?.disconnect(), this._resize = void 0, this._surface = void 0, this._pointers.clear(), this._pinch = void 0, this._pan = void 0, this._gestureFrom = void 0);
	}
	reset() {
		let e = this.zoomed;
		this._set(W), e && this._options.onReset?.();
	}
	step(e) {
		let t = this._box();
		t && this._set(K(this.zoom, this.zoom.scale * e, t.w / 2, t.h / 2, t, this._options.content()));
	}
	_box() {
		let e = this._surface;
		if (!e) return;
		if (this._options.box) return this._options.box(e);
		let t = e.getBoundingClientRect();
		return {
			w: t.width,
			h: t.height
		};
	}
	_point(e) {
		let t = this._surface?.getBoundingClientRect();
		return {
			x: e.clientX - (t?.left ?? 0),
			y: e.clientY - (t?.top ?? 0)
		};
	}
	_set(e) {
		let t = this._box(), n = t ? G(e, t, this._options.content()) : e, r = n.scale !== this.zoom.scale || n.x !== this.zoom.x || n.y !== this.zoom.y;
		this.zoom = n, this._apply(), r && this._host.requestUpdate();
	}
	_apply() {
		let e = Cn(this.zoom), t = this._layer;
		t && (t.style.transformOrigin = "0 0", t.style.transform = e), this._surface?.style.setProperty(_n, e || "none");
	}
	_onControl(e) {
		for (let t of e.composedPath()) {
			if (t === this._surface) return !1;
			if (t instanceof Element && t.matches(vn)) return !0;
		}
		return !1;
	}
	_onDown = (e) => {
		if (this._options.enabled() && !this._onControl(e)) {
			if (this._pointers.size === 0 && (this._gestured = !1), this._pointers.set(e.pointerId, this._point(e)), this._moved = !1, this._pointers.size === 2) {
				let [t, n] = [...this._pointers.values()];
				this._pinch = {
					distance: Math.hypot(t.x - n.x, t.y - n.y) || 1,
					zoom: this.zoom,
					mid: {
						x: (t.x + n.x) / 2,
						y: (t.y + n.y) / 2
					}
				}, this._pan = void 0, e.preventDefault();
			} else if (this._pointers.size === 1 && this.zoomed) {
				let t = this._point(e);
				this._pan = {
					x: t.x,
					y: t.y,
					zoom: this.zoom
				}, e.pointerType !== "touch" && e.preventDefault();
			}
			if (this._pinch || this._pan) try {
				this._surface?.setPointerCapture(e.pointerId);
			} catch {}
		}
	};
	_onMove = (e) => {
		if (!this._pointers.has(e.pointerId)) return;
		let t = this._point(e);
		this._pointers.set(e.pointerId, t);
		let n = this._box();
		if (!n) return;
		let r = this._options.content();
		if (this._pinch && this._pointers.size >= 2) {
			let [t, i] = [...this._pointers.values()], a = Math.hypot(t.x - i.x, t.y - i.y) || 1, o = {
				x: (t.x + i.x) / 2,
				y: (t.y + i.y) / 2
			}, s = this._pinch.zoom, c = Math.min(8, Math.max(1, s.scale * a / this._pinch.distance)), l = (this._pinch.mid.x - s.x) / s.scale, u = (this._pinch.mid.y - s.y) / s.scale;
			this._moved = !0, this._gestured = !0, this._set(G({
				scale: c,
				x: o.x - l * c,
				y: o.y - u * c
			}, n, r)), e.preventDefault();
		} else if (this._pan) {
			let n = t.x - this._pan.x, r = t.y - this._pan.y;
			Math.abs(n) + Math.abs(r) > 3 && (this._moved = !0, this._gestured = !0), this._set({
				...this._pan.zoom,
				x: this._pan.zoom.x + n,
				y: this._pan.zoom.y + r
			}), e.preventDefault();
		}
	};
	_onUp = (e) => {
		if (!this._pointers.has(e.pointerId)) return;
		let t = this._point(e), n = this._pinch !== void 0;
		if (this._pointers.delete(e.pointerId), this._pointers.size < 2 && (this._pinch = void 0), this._pointers.size === 0 && (this._pan = void 0), this._pointers.size === 1 && n && this.zoomed) {
			let [e] = [...this._pointers.values()];
			this._pan = {
				x: e.x,
				y: e.y,
				zoom: this.zoom
			};
		}
		if (e.type !== "pointerup" || e.pointerType !== "touch" || n || this._moved) {
			(n || this._moved) && (this._lastTap = void 0);
			return;
		}
		let r = this._lastTap;
		if (r && e.timeStamp - r.at < yn && Math.hypot(t.x - r.x, t.y - r.y) < bn) {
			this._lastTap = void 0;
			let n = this._box();
			if (!n) return;
			this._gestured = !0, this.zoomed ? this.reset() : this._set(K(this.zoom, gn, t.x, t.y, n, this._options.content())), e.preventDefault();
		} else this._lastTap = {
			at: e.timeStamp,
			x: t.x,
			y: t.y
		};
	};
	_onWheel = (e) => {
		if (!this._options.enabled()) return;
		let t = this._box();
		if (t) {
			if (e.ctrlKey || e.metaKey) {
				if (e.preventDefault(), this._gestureFrom !== void 0) return;
				let n = this._point(e);
				this._set(K(this.zoom, this.zoom.scale * Dn(e), n.x, n.y, t, this._options.content()));
			} else this.zoomed && (this._set({
				...this.zoom,
				x: this.zoom.x - e.deltaX,
				y: this.zoom.y - e.deltaY
			}), e.preventDefault());
		}
	};
	_onGestureStart = (e) => {
		!this._options.enabled() || this._pointers.size > 0 || (this._gestureFrom = this.zoom.scale, e.preventDefault());
	};
	_onGestureChange = (e) => {
		let t = this._gestureFrom;
		if (t === void 0) return;
		e.preventDefault();
		let n = e, r = this._box();
		if (!r || typeof n.scale != "number") return;
		let i = this._point({
			clientX: n.clientX ?? 0,
			clientY: n.clientY ?? 0
		});
		this._set(K(this.zoom, t * n.scale, i.x, i.y, r, this._options.content()));
	};
	_onGestureEnd = (e) => {
		this._gestureFrom !== void 0 && (this._gestureFrom = void 0, e.preventDefault());
	};
	_onKey = (e) => {
		if (!(!this._options.enabled() || e.altKey || e.ctrlKey || e.metaKey)) {
			if (e.key === "+" || e.key === "=") this.step(U);
			else if (e.key === "-" || e.key === "_") this.step(1 / U);
			else if (e.key === "0" && this.zoomed) this.reset();
			else return;
			e.preventDefault(), e.stopPropagation();
		}
	};
}, Tn = r`
  .zoom-pill {
    position: absolute;
    top: 8px;
    left: 50%;
    transform: translateX(-50%);
    z-index: 3;
    display: inline-flex;
    align-items: center;
    gap: 8px;
    padding: 2px 4px 2px 8px;
    border-radius: 0;
    background: var(--rv-board-veil);
    color: var(--rv-on-board);
    font-family: var(--rv-font-cond);
    font-size: 15px;
    font-weight: 600;
    line-height: 1;
    font-variant-numeric: tabular-nums;
  }
  .zoom-pill button {
    min-height: 28px;
    padding: 0 8px;
    border: 1px solid var(--rv-board-rule);
    border-radius: 2px;
    background: transparent;
    color: var(--rv-on-board);
    font-family: var(--rv-font);
    font-size: 13px;
    font-weight: 500;
    cursor: pointer;
  }
  @media (hover: hover) {
    .zoom-pill button:hover:not(:disabled) {
      background: var(--rv-board-button-hover);
    }
  }
  .zoom-pill button:focus-visible {
    outline: 2px solid var(--rv-on-board);
    outline-offset: 2px;
  }
`, En = Math.log(U) * 100;
function Dn(e) {
	if (e.deltaMode !== 0) return e.deltaY < 0 ? U : e.deltaY > 0 ? 1 / U : 1;
	let t = Math.max(-En, Math.min(En, e.deltaY));
	return Math.exp(-t / 100);
}
function On(e) {
	return `${e.scale.toFixed(1)}×`;
}
//#endregion
//#region src/pip.ts
var q = "picture-in-picture";
function kn() {
	return document.pictureInPictureEnabled && typeof HTMLVideoElement.prototype.requestPictureInPicture == "function";
}
function An(e = document.createElement("video")) {
	if (kn()) return !0;
	let t = e;
	return typeof t.webkitSupportsPresentationMode == "function" && t.webkitSupportsPresentationMode(q);
}
function J(e) {
	return e ? document.pictureInPictureElement === e || e.webkitPresentationMode === q : !1;
}
async function Y(e) {
	if (kn()) {
		await e.requestPictureInPicture();
		return;
	}
	let t = e;
	if (typeof t.webkitSetPresentationMode != "function") throw Error("this browser has no picture-in-picture");
	t.webkitSetPresentationMode(q);
}
async function X(e) {
	if (!e) return;
	if (document.pictureInPictureElement === e) {
		await document.exitPictureInPicture();
		return;
	}
	let t = e;
	t.webkitPresentationMode === q && t.webkitSetPresentationMode?.("inline");
}
async function jn(e, t) {
	if (!J(e)) return !1;
	try {
		return await Y(t), !0;
	} catch {
		return await X(e).catch(() => void 0), !1;
	}
}
//#endregion
//#region src/components/live-controls.ts
var Mn = 5e3, Nn = [
	"left_up",
	"up",
	"right_up",
	"left",
	null,
	"right",
	"left_down",
	"down",
	"right_down"
], Pn = {
	left: 0,
	left_up: 45,
	up: 90,
	right_up: 135,
	right: 180,
	right_down: 225,
	down: 270,
	left_down: 315
}, Fn = {
	left: "Move left",
	right: "Move right",
	up: "Move up",
	down: "Move down",
	left_up: "Move left and up",
	left_down: "Move left and down",
	right_up: "Move right and up",
	right_down: "Move right and down",
	zoom_in: "Zoom in",
	zoom_out: "Zoom out"
}, In = class extends n {
	static properties = {
		hass: { attribute: !1 },
		controls: { attribute: !1 },
		cameraName: { attribute: !1 },
		_moving: { state: !0 },
		_confirmSiren: { state: !0 },
		_error: { state: !0 }
	};
	_movement;
	_errorTimer;
	constructor() {
		super(), this.cameraName = "Camera", this._confirmSiren = !1;
	}
	disconnectedCallback() {
		super.disconnectedCallback(), this.release(), clearTimeout(this._errorTimer);
	}
	press(e) {
		let t = this.controls?.ptz?.[e];
		!this._moving && t && this._usable(t) && (this._moving = e, this._movement = this._call("button", "press", t, Fn[e].toLowerCase()));
	}
	release() {
		if (!this._moving) return;
		this._moving = void 0;
		let e = this.controls?.ptz?.stop, t = this._movement ?? Promise.resolve();
		this._movement = void 0, e && t.finally(() => this._call("button", "press", e, "stop moving"));
	}
	_state(e) {
		return e ? this.hass?.states[e] : void 0;
	}
	_usable(e) {
		let t = this._state(e)?.state;
		return t !== void 0 && t !== "unavailable";
	}
	async _call(e, t, n, r, i = {}) {
		try {
			await this.hass?.callService(e, t, i, { entity_id: n }, !1);
		} catch (e) {
			this._showError(`Could not ${r}: ${m(e).message}`);
		}
	}
	_showError(e) {
		this._error = e, clearTimeout(this._errorTimer), this._errorTimer = setTimeout(() => {
			this._error = void 0;
		}, Mn);
	}
	_step(e, t, n) {
		let r = this._state(e), i = Number(r?.state);
		if (!r || !Number.isFinite(i)) return;
		let a = r.attributes, o = a.min ?? 0, s = a.max ?? 100, c = Math.max(a.step ?? 1, Math.round((s - o) / 10)), l = Math.min(s, Math.max(o, i + t * c));
		l !== i && this._call("number", "set_value", e, n, { value: l });
	}
	render() {
		let e = this.controls ?? {};
		return t`${this._renderTop(e)} ${this._renderPad(e)} ${this._renderZoom(e)}
    ${this._confirmSiren ? this._renderConfirm() : i}
    ${this._error ? t`<div class="error" role="alert">${this._error}</div>` : i}`;
	}
	_renderTop(e) {
		let { preset: n, floodlight: r, siren: a } = e;
		if (!n && !r && !a) return i;
		let o = this._state(n)?.attributes?.options ?? [], s = this._state(r)?.state === "on", c = this._state(a)?.state === "on";
		return t`<div class="top">
      ${n && o.length ? t`<select
            aria-label="Go to a preset"
            ?disabled=${!this._usable(n)}
            @change=${(e) => {
			let t = e.target, r = t.value;
			t.value = "", r && this._call("select", "select_option", n, "go to the preset", { option: r });
		}}
          >
            <option value="">Preset…</option>
            ${o.map((e) => t`<option value=${e}>${e}</option>`)}
          </select>` : i}
      ${r ? t`<button
            class="toggle ${s ? "on" : ""}"
            aria-pressed=${s ? "true" : "false"}
            ?disabled=${!this._usable(r)}
            @click=${() => {
			this._call("light", s ? "turn_off" : "turn_on", r, "switch the floodlight");
		}}
          >
            Light
          </button>` : i}
      ${a ? t`<button
            class="toggle siren ${c ? "on" : ""}"
            aria-pressed=${c ? "true" : "false"}
            ?disabled=${!this._usable(a)}
            @click=${() => {
			c ? this._call("siren", "turn_off", a, "stop the siren") : this._confirmSiren = !0;
		}}
          >
            ${c ? "Stop siren" : "Siren"}
          </button>` : i}
    </div>`;
	}
	updated(e) {
		if (!e.has("_confirmSiren")) return;
		let t = this._confirmSiren ? ".confirm button" : "button.siren";
		(this._confirmSiren || e.get("_confirmSiren") === !0) && this.renderRoot.querySelector(t)?.focus();
	}
	_renderConfirm() {
		let e = this.controls?.siren;
		return t`<div
      class="confirm"
      role="alertdialog"
      aria-labelledby="siren-title"
      @keydown=${(e) => {
			e.key === "Escape" && (e.stopPropagation(), this._confirmSiren = !1);
		}}
    >
      <strong id="siren-title">Sound the siren on ${this.cameraName}?</strong>
      <span class="small">It is loud, and keeps sounding until you stop it.</span>
      <span class="actions">
        <button
          @click=${() => {
			this._confirmSiren = !1;
		}}
        >
          Cancel
        </button>
        <button
          class="danger"
          @click=${() => {
			this._confirmSiren = !1, e && this._call("siren", "turn_on", e, "sound the siren");
		}}
        >
          Sound it
        </button>
      </span>
    </div>`;
	}
	_renderPad(n) {
		let r = n.ptz;
		return !r?.stop || !Nn.some((e) => e && r[e]) ? i : t`<div class="pad" role="group" aria-label="Move the camera">
      ${Nn.map((n) => n && r[n] ? this._holdButton(n, t`<svg class="icon" viewBox="0 0 24 24" aria-hidden="true" style="transform: rotate(${Pn[n] ?? 0}deg)">
              ${e`<path d="M15 6l-6 6 6 6" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" />`}
            </svg>`) : t`<span></span>`)}
    </div>`;
	}
	_renderZoom(e) {
		let n = e.ptz, r = n?.stop && n.zoom_in && n.zoom_out, a = r ? void 0 : e.zoom, o = e.focus;
		if (!r && !a && !o) return i;
		let s = (e, n, r) => t`<span class="stepper" role="group" aria-label=${r}>
        <button
          aria-label=${`${r} out`}
          ?disabled=${!this._usable(e)}
          @click=${() => {
			this._step(e, -1, n);
		}}
        >
          ${y("minus")}
        </button>
        <span class="small">${r}</span>
        <button
          aria-label=${`${r} in`}
          ?disabled=${!this._usable(e)}
          @click=${() => {
			this._step(e, 1, n);
		}}
        >
          ${y("plus")}
        </button>
      </span>`;
		return t`<div class="zoom">
      ${o ? s(o, "focus", "Focus") : i}
      ${r ? t`<span class="stepper" role="group" aria-label="Zoom">
            ${this._holdButton("zoom_out", y("minus"))}<span class="small">Zoom</span>${this._holdButton("zoom_in", y("plus"))}
          </span>` : a ? s(a, "zoom", "Zoom") : i}
    </div>`;
	}
	_holdButton(e, n) {
		let r = this.controls?.ptz?.[e];
		return t`<button
      class="hold ${this._moving === e ? "held" : ""}"
      aria-label=${Fn[e]}
      ?disabled=${!this._usable(r)}
      @pointerdown=${(t) => {
			t.preventDefault();
			try {
				t.currentTarget.setPointerCapture(t.pointerId);
			} catch {}
			this.press(e);
		}}
      @pointerup=${() => {
			this.release();
		}}
      @pointercancel=${() => {
			this.release();
		}}
      @lostpointercapture=${() => {
			this.release();
		}}
      @keydown=${(t) => {
			(t.key === "Enter" || t.key === " ") && !t.repeat && (t.preventDefault(), this.press(e));
		}}
      @keyup=${(e) => {
			(e.key === "Enter" || e.key === " ") && this.release();
		}}
      @blur=${() => {
			this.release();
		}}
      @contextmenu=${(e) => {
			e.preventDefault();
		}}
    >
      ${n}
    </button>`;
	}
	static styles = [O, r`
      :host {
        position: absolute;
        inset: 0;
        /* Over the shade under the camera's name. */
        z-index: 2;
        pointer-events: none;
        color: var(--rv-on-board);
      }
      /* Too small a tile to aim at them: they are there in full screen. */
      @container (max-width: 300px) {
        .top,
        .pad,
        .zoom {
          display: none !important;
        }
      }
      .top,
      .pad,
      .zoom,
      .confirm,
      .error {
        position: absolute;
        pointer-events: auto;
      }
      /* Square controls in the board's ink over the video. */
      button,
      select {
        border: none;
        border-radius: 2px;
        background-color: rgba(17, 20, 24, 0.72);
        color: var(--rv-on-board);
        min-height: 32px;
      }
      button:disabled {
        opacity: 0.4;
      }
      .top {
        top: 8px;
        right: 36px;
        display: flex;
        gap: 6px;
        align-items: center;
      }
      .top select {
        padding: 4px 28px 4px 8px;
        background-image: var(--rv-on-board-arrow);
        max-width: 140px;
      }
      .toggle {
        padding: 4px 12px;
      }
      .toggle.on {
        background: var(--rv-on-board);
        color: var(--rv-board);
      }
      .toggle.siren.on {
        background: var(--rv-fault);
        color: var(--rv-on-fault);
      }
      .pad {
        left: 8px;
        /* Clear of the name and the line under it. */
        bottom: 56px;
        display: grid;
        grid-template-columns: repeat(3, 32px);
        grid-template-rows: repeat(3, 32px);
        gap: 2px;
      }
      .hold {
        width: 32px;
        height: 32px;
        padding: 4px;
        touch-action: none;
        user-select: none;
        -webkit-user-select: none;
        -webkit-touch-callout: none;
      }
      .hold.held {
        background: var(--rv-on-board);
        color: var(--rv-board);
      }
      .hold svg {
        display: block;
        width: 24px;
        height: 24px;
      }
      .zoom {
        right: 48px;
        bottom: 6px;
        display: flex;
        flex-direction: column;
        gap: 4px;
        align-items: flex-end;
      }
      .stepper {
        display: flex;
        gap: 4px;
        align-items: center;
        text-shadow: 0 0 3px #000;
      }
      .stepper button {
        width: 32px;
        padding: 0;
        font-size: 17px;
      }
      .confirm {
        left: 50%;
        top: 50%;
        transform: translate(-50%, -50%);
        display: flex;
        flex-direction: column;
        gap: 6px;
        max-width: min(320px, 90%);
        padding: 12px 16px;
        border-top: 2px solid var(--rv-fault);
        background: var(--rv-board);
      }
      .confirm .actions {
        display: flex;
        gap: 8px;
        justify-content: flex-end;
      }
      .confirm button {
        padding: 4px 12px;
      }
      .confirm button.danger {
        background: var(--rv-fault);
        color: var(--rv-on-fault);
      }
      .error {
        left: 50%;
        top: 44px;
        transform: translateX(-50%);
        max-width: 90%;
        padding: 6px 12px;
        font-size: 13px;
        background: var(--rv-fault);
        color: var(--rv-on-fault);
      }
    `];
};
customElements.get("rv-live-controls") || customElements.define("rv-live-controls", In);
//#endregion
//#region src/live/talk.ts
var Ln = /* @__PURE__ */ new Map();
function Rn(e, t) {
	let n = Ln.get(t);
	return n || (n = e.callWS({
		type: "camera/capabilities",
		entity_id: t
	}).then((e) => e.two_way_audio === !0).catch(() => !1), Ln.set(t, n)), n;
}
async function zn(e, t) {
	let n = [], r = [...t.connections].sort((e, t) => Number(e.via !== "direct") - Number(t.via !== "direct"));
	for (let e of r) for (let t of ["sub", "main"]) {
		let r = e.streams[t]?.entity_id;
		r && !n.includes(r) && n.push(r);
	}
	for (let t of n) if (await Rn(e, t)) return t;
}
function Bn(e, t) {
	e.dispatchEvent(new CustomEvent("hass-more-info", {
		detail: { entityId: t },
		bubbles: !0,
		composed: !0
	}));
}
//#endregion
//#region src/components/talk-button.ts
var Vn = class extends n {
	static properties = {
		hass: { attribute: !1 },
		camera: { attribute: !1 },
		cameraName: { attribute: !1 },
		_entityId: { state: !0 }
	};
	_askedFor;
	constructor() {
		super(), this.cameraName = "Camera";
	}
	willUpdate(e) {
		let t = this.camera, n = this.hass;
		n && t && (e.has("camera") || e.has("hass")) && this._askedFor !== t.id && (this._askedFor = t.id, this._entityId = void 0, zn(n, t).then((e) => {
			this.camera?.id === t.id && (this._entityId = e);
		}));
	}
	render() {
		let e = this._entityId;
		return e ? t`<button
      class="talk"
      aria-label=${`Talk through ${this.cameraName}`}
      title="Talk through the camera: opens Home Assistant's view of it, with Start talking"
      @click=${() => {
			Bn(this, e);
		}}
    >
      ${y("mic")}<span>Talk</span>
    </button>` : i;
	}
	static styles = [O, r`
      :host {
        position: absolute;
        left: 50%;
        bottom: 8px;
        transform: translateX(-50%);
        pointer-events: none;
        color: var(--rv-on-board);
      }
      .talk {
        pointer-events: auto;
        display: flex;
        gap: 6px;
        align-items: center;
        min-height: 40px;
        padding: 6px 16px;
        border: none;
        border-radius: 20px;
        background: rgba(17, 20, 24, 0.72);
        color: var(--rv-on-board);
      }
      .talk svg {
        width: 20px;
        height: 20px;
      }
    `];
};
customElements.get("rv-talk") || customElements.define("rv-talk", Vn);
//#endregion
//#region src/clipboard.ts
async function Hn(e) {
	let t = navigator.clipboard;
	try {
		if (window.isSecureContext && t) return await t.writeText(e), !0;
	} catch {}
	let n = document.createElement("textarea");
	n.value = e, n.setAttribute("readonly", ""), n.style.cssText = `position:absolute;left:-9999px;top:${window.scrollY}px;font-size:12pt;border:0;padding:0;margin:0`, document.body.append(n), n.select(), n.setSelectionRange(0, e.length);
	try {
		return document.execCommand("copy");
	} catch {
		return !1;
	} finally {
		n.remove();
	}
}
//#endregion
//#region src/live/debug.ts
var Z = (e) => `${(e / 1e3).toFixed(e < 1e4 ? 2 : 0)} s`;
function Un(e, t, n = Date.now()) {
	let r = e.connection, i = [`${e.camera}${r ? ` · ${r.via === "nvr" ? "through the NVR" : "direct"} (${r.entry_title})${r.is_battery ? " · on battery" : ""}` : ""}`];
	for (let r of e.players) {
		if (i.push(`${r.label} (${r.stream}, ${r.warm ? "kept warm" : "cold"}): ${Wn(r.state, n)}`), r.state.kind === "playing") {
			let e = r.state.result.pair;
			e?.local && i.push(`  path: ${e.local} <-> ${e.remote ?? "?"}${e.rttMs === void 0 ? "" : `, rtt ${e.rttMs} ms`}`);
		}
		i.push(`  server: ${Gn(t[r.label])}`);
	}
	if (e.hd && i.push(`HD choice: ${e.hd}`), e.tile?.length) {
		i.push(`Wall tile: ${e.tile[0] ?? ""}`);
		for (let t of e.tile.slice(1)) i.push(`  ${t}`);
	}
	e.webRtcFirstUntil !== void 0 && e.webRtcFirstUntil > n && i.push(`Network: it cut MSE's connections twice, so WebRTC goes first until ${Kn(e.webRtcFirstUntil)}`), e.mseFirstUntil !== void 0 && e.mseFirstUntil > n && i.push(`Network: WebRTC does not connect from here, so MSE goes first until ${qn(e.mseFirstUntil)}`);
	for (let t of e.players) if (t.events.length) {
		i.push(`Events (${t.label}):`);
		for (let e of t.events) i.push(`  ${Kn(e.at)} ${e.text}`);
	}
	return i.join("\n");
}
function Wn(e, t) {
	switch (e.kind) {
		case "idle": return "stopped";
		case "starting": return `starting over ${e.transport}`;
		case "waiting": return `${e.error}; next try in ${Z(Math.max(0, e.retryAt - t))}`;
		case "playing": {
			let t = e.result, n = t.width ?? t.pair?.width, r = t.height ?? t.pair?.height, i = t.pair?.codec ?? /codecs="?([^"]+)/.exec(t.mse?.mime ?? "")?.[1];
			return [
				`playing over ${e.transport}`,
				t.firstFrameMs === void 0 ? void 0 : `first frame in ${Z(t.firstFrameMs)}`,
				n && r ? `${n}×${r}` : void 0,
				i
			].filter((e) => e !== void 0).join(" · ");
		}
	}
}
function Gn(e) {
	if (e === void 0) return "…";
	if (typeof e == "string") return `cannot read: ${e}`;
	let t = [e.state ? `go2rtc ${e.state.active ? "streaming" : "idle"}, ${e.state.consumers} consumer${e.state.consumers === 1 ? "" : "s"}` : "not in go2rtc", `held ${e.holds}×`], n = e.cache;
	return n ? (t.push(`${n.warm ? "warm feed" : "feed"} ${Z(n.age_ms)} old, ${n.viewers} viewer${n.viewers === 1 ? "" : "s"}`), n.key_frame_age_ms !== null && t.push(`key frame ${Z(n.key_frame_age_ms)} ago${n.key_interval_ms === null ? "" : `, every ${Z(n.key_interval_ms)}`}`), n.parameter_sets && t.push(`parameter sets ${n.parameter_sets}`), n.ends && t.push(`${n.ends} feed${n.ends === 1 ? "" : "s"} dropped (last: ${n.last_end ?? "?"})`)) : t.push("no MSE feed"), t.join(", ");
}
function Kn(e) {
	return new Date(e).toLocaleTimeString([], {
		hour: "2-digit",
		minute: "2-digit",
		second: "2-digit"
	});
}
function qn(e) {
	return new Date(e).toLocaleString([], {
		weekday: "short",
		hour: "2-digit",
		minute: "2-digit"
	});
}
//#endregion
//#region src/components/live-debug.ts
var Jn = 2e3, Yn = "rv-live-debug-close", Xn = class extends n {
	static properties = {
		hass: { attribute: !1 },
		info: { attribute: !1 },
		_states: { state: !0 },
		_copied: { state: !0 }
	};
	_timer;
	constructor() {
		super(), this._states = {};
	}
	connectedCallback() {
		super.connectedCallback(), this._poll(), this._timer = setInterval(() => {
			this._poll();
		}, Jn);
	}
	disconnectedCallback() {
		super.disconnectedCallback(), clearInterval(this._timer);
	}
	async _poll() {
		let e = this.hass, t = this.info, n = t?.connection;
		if (!e || !t || !n) return;
		let r = async (t) => {
			try {
				return await De(e, {
					connectionId: n.connection_id,
					stream: t
				});
			} catch (e) {
				return m(e).message;
			}
		}, i = await Promise.all(t.players.map(async (e) => [e.label, await r(e.stream)]));
		this._states = Object.fromEntries(i);
	}
	firstUpdated() {
		this.renderRoot.querySelector(".panel")?.focus();
	}
	_close() {
		this.dispatchEvent(new CustomEvent(Yn, {
			bubbles: !0,
			composed: !0
		}));
	}
	render() {
		let e = this.info, n = e ? Un(e, this._states) : "";
		return t`<div
      class="panel"
      role="dialog"
      tabindex="-1"
      aria-label=${`${e?.camera ?? "Camera"}: debug`}
      @keydown=${(e) => {
			e.key === "Escape" && (e.stopPropagation(), this._close());
		}}
    >
      <pre tabindex="0" aria-label="Debug text">${n}</pre>
      <div class="actions">
        <button
          @click=${() => {
			Hn(n).then((e) => {
				this._copied = e;
			});
		}}
        >
          ${this._copied === void 0 ? "Copy" : this._copied ? "Copied" : "Could not copy"}
        </button>
        <button
          @click=${() => {
			this._close();
		}}
        >
          Close
        </button>
      </div>
    </div>`;
	}
	static styles = [O, r`
      :host {
        position: absolute;
        inset: 0;
        color: #fff;
      }
      .panel {
        position: absolute;
        inset: 0;
        display: flex;
        flex-direction: column;
        background: rgba(0, 0, 0, 0.85);
        border-radius: inherit;
      }
      pre {
        flex: 1;
        margin: 0;
        padding: 8px;
        overflow: auto;
        font-size: 13px;
        line-height: 1.4;
        white-space: pre-wrap;
        overflow-wrap: anywhere;
      }
      .actions {
        display: flex;
        gap: 8px;
        justify-content: flex-end;
        padding: 6px 8px;
      }
      .actions button {
        padding: 4px 12px;
      }
    `];
};
customElements.get("rv-live-debug") || customElements.define("rv-live-debug", Xn);
//#endregion
//#region src/components/live-tile.ts
var Zn = 3e3, Qn = 6e4, $n = "rv-live-open", er = "rv-live-full", tr = "rv-live-event", nr = "rv-live-state", rr = class extends n {
	static properties = {
		hass: { attribute: !1 },
		camera: { attribute: !1 },
		connection: { attribute: !1 },
		stream: { attribute: !1 },
		image: { attribute: !1 },
		iceServers: { attribute: !1 },
		warm: { attribute: !1 },
		openable: { type: Boolean },
		compact: { type: Boolean },
		tapLabel: { attribute: !1 },
		hideName: { attribute: !1 },
		hideState: {
			type: Boolean,
			reflect: !0,
			attribute: "hide-state"
		},
		fill: {
			type: Boolean,
			reflect: !0
		},
		fit: { reflect: !0 },
		number: { attribute: !1 },
		suspended: { attribute: !1 },
		controls: { attribute: !1 },
		tileHd: { attribute: !1 },
		detecting: { attribute: !1 },
		last: { attribute: !1 },
		display: { attribute: !1 },
		_state: { state: !0 },
		_onScreen: { state: !0 },
		_pageVisible: { state: !0 },
		_wanted: { state: !0 },
		_full: { state: !0 },
		_hd: { state: !0 },
		_hdState: { state: !0 },
		_debug: { state: !0 },
		_pip: { state: !0 },
		_hdWanted: { state: !0 }
	};
	_link = {
		where: "home",
		why: "at home",
		chosen: !1
	};
	_player;
	_hdPlayer;
	_tileLink = {
		hd: !0,
		why: "at home"
	};
	_tileHdUntil = 0;
	_tileHdError;
	_tileHdTimer;
	_hdChoosing;
	_native = !1;
	_topLayer = !1;
	_observer;
	_offscreenTimer;
	constructor() {
		super(), this.stream = "sub", this.openable = !1, this.compact = !1, this.hideName = !1, this.hideState = !1, this.fill = !1, this.fit = "cover", this.suspended = !1, this._state = { kind: "idle" }, this._hdState = { kind: "idle" }, this._onScreen = typeof IntersectionObserver > "u", this._pageVisible = document.visibilityState !== "hidden", this._wanted = !0, this._full = !1, this._debug = !1, this._hdWanted = !0;
	}
	connectedCallback() {
		super.connectedCallback(), document.addEventListener("visibilitychange", this._onVisibility), document.addEventListener("fullscreenchange", this._onFullscreenChange), document.addEventListener("keydown", this._onKeydown), typeof IntersectionObserver < "u" && (this._observer = new IntersectionObserver((e) => {
			this._onScreen = e.some((e) => e.isIntersecting);
		}, { rootMargin: "100px" }), this._observer.observe(this)), this.requestUpdate();
	}
	disconnectedCallback() {
		super.disconnectedCallback(), document.removeEventListener("visibilitychange", this._onVisibility), document.removeEventListener("fullscreenchange", this._onFullscreenChange), document.removeEventListener("keydown", this._onKeydown), this._observer?.disconnect(), this._observer = void 0, clearTimeout(this._offscreenTimer), clearTimeout(this._tileHdTimer), X(this._pipVideo).catch(() => void 0), this._pip = void 0, this._player?.stop(), this._hdPlayer?.stop(), this.exitFull();
	}
	_video(e) {
		return this.renderRoot.querySelector(`video.${e}`);
	}
	get _pipVideo() {
		return this._pip ? this._video(this._pip) : null;
	}
	_onPipChange = () => {
		this._pip = J(this._video("sub")) ? "sub" : J(this._video("hd")) ? "hd" : void 0;
	};
	async _togglePip() {
		try {
			if (this._pip) await X(this._pipVideo);
			else {
				let e = this._video(this.hdShown ? "hd" : "sub");
				e && await Y(e);
			}
		} catch {}
	}
	_onVisibility = () => {
		this._pageVisible = document.visibilityState !== "hidden";
	};
	_onFullscreenChange = () => {
		!this._full && Le(this) ? document.exitFullscreen().catch(() => void 0) : this._native && !document.fullscreenElement && (this._native = !1, this.exitFull());
	};
	_onKeydown = (e) => {
		e.key === "Escape" && this._full && !this._native && this.exitFull(), !(!this._full || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) && (e.key === "+" || e.key === "=" ? this._zoom.step(U) : e.key === "-" || e.key === "_" ? this._zoom.step(1 / U) : e.key === "0" && this._zoom.reset());
	};
	_zoom = new wn(this, {
		enabled: () => this._full,
		content: () => {
			let e = this.renderRoot.querySelector(this.hdShown ? "video.hd" : "video.sub");
			return e?.videoWidth ? {
				w: e.videoWidth,
				h: e.videoHeight
			} : void 0;
		}
	});
	get _detecting() {
		return (this.display ?? c).detection ? this.detecting : void 0;
	}
	get shouldPlay() {
		return this.isConnected && this._wanted && !this.suspended && this._pageVisible && this._onScreen && this.offlineSince === void 0 && this.connection?.streams[this.stream] !== void 0;
	}
	get offlineSince() {
		return S(this.hass, this.connection);
	}
	get waitsForTap() {
		return this.connection?.is_battery === !0 || this.camera?.records === !1;
	}
	get playsHd() {
		return this.stream !== "sub";
	}
	get hdShown() {
		return (this._full || this._hdInTile) && this._hdState.kind === "playing";
	}
	get _hdInTile() {
		return this.tileHd?.hd === !0 && !this._full && !this.playsHd && !this.waitsForTap && this.shouldPlay && this._tileLink.hd && Date.now() >= this._tileHdUntil;
	}
	get full() {
		return this._full;
	}
	get zoomed() {
		return this._zoom.zoomed;
	}
	enterFull() {
		if (this._full) return;
		let e = ln(), t = H(e);
		this._link = {
			...e,
			chosen: t.chosen
		}, this._hdWanted = t.hd, this._full = !0, this._wanted = !0, this._goFull(), this._fullChanged();
	}
	_goFull() {
		Ie(this, () => this._full).then((e) => {
			e === "native" ? this._native = !0 : e === "window" && this._full ? this._topLayer = !0 : e === "window" && _(this);
		});
	}
	passFull() {
		this._full && (this._zoom.reset(), this._full = !1, this._native = !1, this._leaveTopLayer(), this._fullChanged());
	}
	_leaveTopLayer() {
		this._topLayer && (this._topLayer = !1, _(this));
	}
	exitFull() {
		this._full && (this._zoom.reset(), this._full = !1, this._native && document.fullscreenElement && document.exitFullscreen().catch(() => void 0), this._native = !1, this._leaveTopLayer(), this._fullChanged());
	}
	_fullChanged() {
		this.dispatchEvent(new CustomEvent(er, {
			detail: {
				cameraId: this.camera?.id,
				full: this._full
			},
			bubbles: !0,
			composed: !0
		}));
	}
	willUpdate(e) {
		if ((e.has("connection") || e.has("stream")) && (this._player?.stop(), this._player = void 0, this._hdPlayer?.stop(), this._hdPlayer = void 0, this._hd = void 0, this._hdChoosing = void 0, this._wanted = this._full || !this.waitsForTap, this._tileHdUntil = 0, this._tileHdError = void 0), e.has("tileHd") && this.tileHd?.hd) {
			let e = ln(), t = H(e);
			this._tileLink = {
				hd: t.hd,
				why: t.chosen ? `${t.hd ? "HD" : "SD"}, as chosen on this device` : e.why
			};
		}
		this.toggleAttribute("full", this._full), this.toggleAttribute("detecting", this._detecting !== void 0);
	}
	updated() {
		this._driveSub(), this._driveHd(), this._zoom.bind(this.renderRoot.querySelector(".tile"), this.renderRoot.querySelector(".zoom"));
	}
	_driveSub() {
		let e = this._ensurePlayer();
		e && (e.options.warm = this.warm ?? this.connection?.streams[this.stream]?.warm === !0, this.shouldPlay && !this.hdShown || this._pip === "sub" ? (clearTimeout(this._offscreenTimer), this._offscreenTimer = void 0, this._start(e)) : e.running && (!this._pageVisible || !this._wanted || this.suspended || this.hdShown ? e.stop() : this._offscreenTimer ??= setTimeout(() => {
			this._offscreenTimer = void 0, this.shouldPlay || (this._pip !== "sub" && this._player?.stop(), this._pip !== "hd" && this._hdPlayer?.stop());
		}, Zn)));
	}
	_toggleHd() {
		this._hdWanted = !this._hdWanted, this._link = {
			...this._link,
			chosen: !0
		}, mn() && fn(this._link.where, this._hdWanted);
	}
	_driveHd() {
		if (this.playsHd) return;
		let e = this.connection, t = this._full && this.shouldPlay, n = this._hdInTile, r = t && this._hdWanted || this._pip === "hd" || n;
		(t || n) && e && !this._hd && this._hdChoosing !== e && (this._hdChoosing = e, N(e).then((t) => {
			this.connection === e && (this._hd = t);
		}));
		let i = this._ensureHdPlayer();
		if (i) {
			if (r) {
				let e = !t && this._pip !== "hd";
				i.running && e && !i.ref.spare && i.stop(), i.running || (e ? i.ref.spare = !0 : delete i.ref.spare), this._start(i);
			} else i.running && (!this._full || !this._pageVisible || this.suspended || !this._wanted || !this._hdWanted) && i.stop();
		}
	}
	_start(e) {
		!e.running && (e.options.warm || this.iceServers) && (e.options.iceServers = this.iceServers ?? [], e.start());
	}
	_ensurePlayer() {
		if (this._player) return this._player;
		let e = this.renderRoot.querySelector("video.sub"), t = this.connection;
		if (this.hass && e && t) return this._player = new sn(this.hass, e, {
			connectionId: t.connection_id,
			stream: this.stream
		}, {
			warm: !1,
			iceServers: []
		}, (e) => {
			let t = e.kind === "playing";
			t !== (this._state.kind === "playing") && this.dispatchEvent(new CustomEvent(nr, {
				detail: {
					cameraId: this.camera?.id ?? "",
					live: t
				},
				bubbles: !0
			})), this._state = e;
		}), this._player;
	}
	_ensureHdPlayer() {
		if (this._hdPlayer) return this._hdPlayer;
		let e = this._hd?.stream, t = this.renderRoot.querySelector("video.hd"), n = this.connection;
		if (!this.hass || !e || !t || !n) return;
		let r = {
			connectionId: n.connection_id,
			stream: e
		};
		return this._hdPlayer = new sn(this.hass, t, r, {
			warm: n.streams[e]?.warm === !0,
			iceServers: []
		}, (e) => {
			if (this._hdState = e, e.kind === "playing" && (this._tileHdError = void 0), e.kind === "waiting") {
				if (this._full || this._pip === "hd") delete r.spare;
				else if (r.spare) {
					let t = e.error;
					queueMicrotask(() => {
						this._holdTileHd(t);
					});
				}
			}
		}), this._hdPlayer;
	}
	_holdTileHd(e) {
		this._full || this._pip === "hd" || (this._hdPlayer?.stop(), this._tileHdError = e, this._tileHdUntil = Date.now() + Qn, clearTimeout(this._tileHdTimer), this._tileHdTimer = setTimeout(() => {
			this.requestUpdate();
		}, Qn), this.requestUpdate());
	}
	_activate() {
		this._full || (this._wanted ? this.openable && this.camera && this.dispatchEvent(new CustomEvent($n, {
			detail: { cameraId: this.camera.id },
			bubbles: !0,
			composed: !0
		})) : this._wanted = !0);
	}
	render() {
		let e = this._state, n = e.kind === "playing", r = this.camera?.name ?? "Camera", a = !this._full && (this.openable || !this._wanted), l = !this.openable && !this.compact, u = this.display ?? c, d = o(u.mode, this._full, l), f = d ? s(this.controls, u) : void 0, p = this._detecting;
		return t`<div class="frame">
      <div
        class="tile ${n ? "playing" : ""} ${this.hdShown ? "hd-on" : ""} ${a ? "interactive" : ""}"
        @click=${() => {
			this._activate();
		}}
      >
        <div class="zoom">
          ${this.image ? t`<img class="poster" src=${this.image.url} alt="" />` : i}
          <video
            class="sub"
            muted
            playsinline
            aria-label=${`${r} live`}
            @enterpictureinpicture=${this._onPipChange}
            @leavepictureinpicture=${this._onPipChange}
            @webkitpresentationmodechanged=${this._onPipChange}
          ></video>
          ${this._hd?.stream ? t`<video
                class="hd"
                muted
                playsinline
                aria-label=${`${r} live in HD`}
                @enterpictureinpicture=${this._onPipChange}
                @leavepictureinpicture=${this._onPipChange}
                @webkitpresentationmodechanged=${this._onPipChange}
              ></video>` : i}
        </div>
        ${this._full && this._zoom.zoomed ? t`<div class="zoom-pill" role="status">
              ${On(this._zoom.zoom)}
              <button
                aria-label="Reset zoom"
                @click=${(e) => {
			e.stopPropagation(), this._zoom.reset();
		}}
              >
                Reset
              </button>
            </div>` : i}
        ${a ? t`<button
              class="open"
              aria-label=${this._wanted ? this.tapLabel ?? `Open ${r}` : `Watch ${r}`}
              aria-describedby="state status"
            ></button>` : i}
        ${this.number !== void 0 && !this._full ? t`<span class="num board-num" aria-hidden="true">${this.number}</span>` : i}
        <div class="label">
          ${p ? t`<span class="detecting">${y(p.icon)}${p.label}</span>` : i}
          ${this.hideName ? i : t`<span class="name">${r}</span>`}
          ${this._wanted || !u.hint ? i : t`<span class="hint">
                ${this.connection?.is_battery ? "Tap to wake it and watch" : "Tap to watch live"}
              </span>`}
          ${this.last && u.detection && !this._full ? this._renderLast(this.last, r) : i}
        </div>
        ${this.hdShown && this._full ? i : this._renderStatus(this.hdShown ? this._hdState : e)}
        ${u.hd ? this._renderHd() : i}
      </div>
      ${this.hass?.user?.is_admin ? this._renderDebug(r) : i}
      ${f ? t`<rv-live-controls
            .hass=${this.hass}
            .controls=${f}
            .cameraName=${r}
          ></rv-live-controls>` : i}
      ${this.camera && d && u.talk ? t`<rv-talk .hass=${this.hass} .camera=${this.camera} .cameraName=${r}></rv-talk>` : i}
      ${(this._full || l) && u.pip && (n || this.hdShown || this._pip) && An() ? t`<button
            class="corner-button pip"
            aria-label=${this._pip ? "Leave picture in picture" : `${r} in picture in picture`}
            aria-pressed=${this._pip ? "true" : "false"}
            title=${this._pip ? "Leave picture in picture" : "Picture in picture: keep watching in a small window"}
            @click=${() => void this._togglePip()}
          >
            ${y("pip")}
          </button>` : i}
      <button
        class="corner-button full"
        aria-label=${this._full ? "Exit full screen" : `${r} full screen`}
        title=${this._full ? "Exit full screen" : this.openable && this.number !== void 0 && this.number < 10 ? `Full screen (${String(this.number)})` : "Full screen (HD)"}
        @click=${() => {
			this._full ? this.exitFull() : this.enterFull();
		}}
      >
        ${y(this._full ? "exitFull" : "enterFull")}
      </button>
    </div>`;
	}
	_renderLast(e, n) {
		let [r = "", ...a] = e.label.split(" · ");
		return t`<button
      class="last ${e.isNew ? "new" : ""}"
      aria-label=${`${e.time} ${e.label}${e.isNew ? ", new" : ""}: play it (${n})`}
      title="Play this recording"
      @click=${(e) => {
			e.stopPropagation(), this.dispatchEvent(new CustomEvent(tr, {
				detail: { cameraId: this.camera?.id ?? "" },
				bubbles: !0,
				composed: !0
			}));
		}}
    >
      ${y(e.icon)}<b>${e.time}</b> <span class="what">${r}${a.length ? t`<span class="rest"> · ${a.join(" · ")}</span>` : i}</span>
    </button>`;
	}
	_renderDebug(e) {
		return t`${this._debug ? t`<rv-live-debug
            .hass=${this.hass}
            .info=${this._debugInfo(e)}
            @rv-live-debug-close=${() => {
			this._debug = !1, this.updateComplete.then(() => {
				this.renderRoot.querySelector(".corner-button.info")?.focus();
			});
		}}
          ></rv-live-debug>` : i}
      <button
        class="corner-button info"
        aria-label=${`${e} debug info`}
        aria-pressed=${this._debug ? "true" : "false"}
        title="What this tile plays, and how"
        @click=${() => {
			this._debug = !this._debug;
		}}
      >
        ${y("info")}
      </button>`;
	}
	_debugInfo(e) {
		let t = [], n = (e, n, r, i) => {
			r && t.push({
				label: e,
				stream: n,
				warm: r.options.warm,
				state: i,
				events: [...r.events]
			});
		};
		return n("SD", this.stream, this._player, this._state), this._hd?.stream && n("HD", this._hd.stream, this._hdPlayer, this._hdState), {
			camera: e,
			connection: this.connection,
			players: t,
			hd: this._hd?.reason,
			tile: this._tileDebug(),
			webRtcFirstUntil: z.preferWebRtc() ? z.until : void 0,
			mseFirstUntil: B.preferMse() ? B.until : void 0
		};
	}
	_tileDebug() {
		let e = this.tileHd;
		if (!e) return;
		let t = [e.reason];
		return e.hd && (this._tileLink.hd || t.push(`but SD here: ${this._tileLink.why}`), this._tileHdError && Date.now() < this._tileHdUntil && t.push(`HD not given: ${this._tileHdError}; asks again at ${w(this._tileHdUntil, this.hass?.config?.time_zone, !0)}`)), t;
	}
	_renderHd() {
		if (!this._full) return i;
		if (this.playsHd) return t`<div class="hd-status"><span class="badge">HD</span></div>`;
		let e = this._hd;
		if (!e?.stream) return t`<div class="hd-status" title=${e?.reason ?? i}>
        <span class="badge">SD</span>
        ${this.compact || this._zoom.zoomed ? i : t`<span class="small">${e ? e.note ?? e.reason : "Choosing the HD stream…"}</span>`}
      </div>`;
		let n = this._hdState, r;
		return r = this._hdWanted ? this.hdShown ? void 0 : n.kind === "waiting" ? `HD cannot play: ${A(n.error).text}` : "HD starting…" : this._link.chosen ? "SD, as chosen on this device. Tap HD for full quality." : `Lighter SD ${this._link.why}. Tap HD for full quality.`, t`<div class="hd-status" title=${e.reason}>
      <button
        class="hd-toggle"
        aria-pressed=${this._hdWanted ? "true" : "false"}
        aria-label=${this._hdWanted ? "HD on: switch to the lighter SD" : "HD off: switch to HD"}
        @click=${(e) => {
			e.stopPropagation(), this._toggleHd();
		}}
      >
        HD
      </button>
      ${r && !this._zoom.zoomed ? t`<span class="small">${r}</span>` : i}
    </div>`;
	}
	_renderStatus(e) {
		let n = this.offlineSince;
		if (n !== void 0) {
			let e = this.hass?.config?.time_zone, r = Date.now() - n < 432e5 ? w(n, e) : lt(n, e);
			return t`${Q("Offline", t`<i class="dot fault"></i>`)}
        <div class="status center offline" id="status" role="status">
          <span class="what">Offline since ${r}</span>
          <span class="small">Home Assistant cannot reach this camera. It plays again when it is back.</span>
        </div>`;
		}
		if (!this._wanted) {
			if (this.connection?.is_battery) return Q("Asleep");
			let e = this.image ? w(this.image.taken, this.hass?.config?.time_zone) : void 0;
			return Q(e ? `Picture ${e}` : "No picture yet", y("picture"));
		}
		if (!this.connection?.streams[this.stream]) return Q(`No ${this.stream} stream`);
		switch (e.kind) {
			case "playing": return this.hdShown ? Q("Live HD", t`<i class="dot"></i>`) : Q("Live", t`<i class="dot"></i>`, "live");
			case "starting": return Q("Starting", void 0, "starting");
			case "waiting": {
				let n = A(e.error, this.connection.is_battery);
				return t`${Q("Retrying")}
          <div class="status center" id="status" role="status">
            <span class="what">${n.text}</span>
            ${n.advice ? t`<span class="small">${n.advice}</span>` : i}
            <button
              aria-label=${`Retry now: ${this.camera?.name ?? "camera"}`}
              @click=${(e) => {
					e.stopPropagation(), this._player?.retryNow();
				}}
            >
              Retry now
            </button>
          </div>`;
			}
			default: return i;
		}
	}
	static styles = [
		O,
		vt,
		_t,
		Tn,
		r`
      :host {
        display: block;
        container-type: inline-size;
      }
      /* On the board: fill the cell. */
      :host([fill]),
      :host([fill]) .frame,
      :host([fill]) .tile {
        height: 100%;
      }
      :host([fill]) .tile {
        aspect-ratio: auto;
      }
      /* A board cell is as tall as the board makes it: what it says fits that. */
      :host([fill]:not([full])) .tile {
        container: board-tile / size;
      }
      /* On the board, never in full screen: there the whole picture shows, SD too. */
      :host([fill][fit="cover"]:not([full])) .poster,
      :host([fill][fit="cover"]:not([full])) video.sub,
      :host([fill][fit="cover"]:not([full])) video.hd {
        object-fit: cover;
      }
      /* A doorbell's square picture, in a cell a little taller: at its top, so the
         number and the state are on it and the name is on the ink under it. */
      :host(:is(.tall, .full, .top)[fill][fit="contain"]:not([full])) .poster,
      :host(:is(.tall, .full, .top)[fill][fit="contain"]:not([full])) video {
        object-position: top;
      }
      /* Full screen: the browser's, or filling the window (the iPhone). The
         picture and its buttons stay clear of a phone's rounded corners, notch
         and home bar (its safe area); black fills the rest. */
      :host([full]) {
        position: fixed;
        inset: 0;
        /* Over a popover's own look, in the top layer. */
        width: auto;
        height: auto;
        max-width: none;
        max-height: none;
        margin: 0;
        border: 0;
        overflow: hidden;
        color: inherit;
        z-index: 10000;
        box-sizing: border-box;
        padding: env(safe-area-inset-top, 0px) env(safe-area-inset-right, 0px) env(safe-area-inset-bottom, 0px)
          env(safe-area-inset-left, 0px);
        background: #000;
        overscroll-behavior: contain;
      }
      .frame {
        position: relative;
      }
      :host([full]) .frame,
      :host([full]) .tile {
        height: 100%;
      }
      :host([full]) .tile {
        --bars: #000;
        aspect-ratio: auto;
        /* A pinch and a pan are the zoom's. */
        touch-action: none;
      }
      .zoom {
        position: absolute;
        inset: 0;
      }
      /* Below the top row: HD, and the camera's light, siren and presets. */
      .zoom-pill {
        top: 48px;
      }
      :host([full]) .poster,
      :host([full]) video {
        object-fit: contain;
      }
      .tile {
        position: relative;
        aspect-ratio: 16 / 9;
        /* Beside a picture that does not fill it: the board's ink; in full screen, black. */
        background: var(--bars, var(--rv-board));
        border-radius: 2px;
        overflow: hidden;
        color: #f4f4f1;
      }
      .tile.interactive {
        cursor: var(--rv-pointer, pointer);
      }
      /* Over the picture, under what the tile says: the tile as a button. */
      .open {
        position: absolute;
        inset: 0;
        width: 100%;
        min-height: 0;
        margin: 0;
        padding: 0;
        border: none;
        border-radius: 0;
        background: transparent;
        cursor: var(--rv-pointer, pointer);
      }
      .open:hover:not(:disabled) {
        background: transparent;
      }
      .open:focus-visible {
        outline: 2px solid #f4f4f1;
        outline-offset: -4px;
      }
      /* What the tile says lets a press through to it, but for its own buttons. */
      .num,
      .state,
      .status {
        pointer-events: none;
      }
      .status button {
        pointer-events: auto;
      }
      .poster,
      video {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        object-fit: contain;
      }
      video {
        opacity: 0;
        transition: opacity 0.3s;
      }
      .playing video.sub {
        opacity: 1;
      }
      /* HD replaces the sub stream at once, on its first frame. */
      video.hd {
        transition: none;
        background: var(--bars, var(--rv-board));
      }
      .hd-on video.hd {
        opacity: 1;
      }
      .num {
        position: absolute;
        top: 8px;
        left: 8px;
      }
      .state {
        position: absolute;
        top: 8px;
        right: 8px;
      }
      /* A camera's own view has its controls top right, and no number. */
      :host(:not([fill])) .state {
        left: 8px;
        right: auto;
      }
      /* Live there is its mark alone, in the corner beside the controls: on the left
         it would cover the date the camera writes on its picture. The word is said aloud. */
      :host(:not([fill])) .state.live {
        top: 12px;
        right: 8px;
        left: auto;
        gap: 0;
        background: transparent;
      }
      :host(:not([fill])) .state.live .word {
        width: 1px;
        overflow: hidden;
        clip-path: inset(50%);
        white-space: nowrap;
      }
      /* Full screen says SD or HD, top left. */
      :host([full]) .state {
        display: none;
      }
      /* A card that hides its state still says it to a screen reader. */
      :host([hide-state]) .state {
        width: 1px;
        height: 1px;
        padding: 0;
        overflow: hidden;
        clip-path: inset(50%);
        white-space: nowrap;
      }
      .state .dot {
        width: 7px;
        height: 7px;
        background: currentColor;
      }
      /* Amber is a fault: a camera Home Assistant cannot reach. */
      .state .dot.fault {
        background: var(--rv-fault);
      }
      .state svg {
        width: 16px;
        height: 16px;
      }
      /* On the board, playing is how a tile should be: "Live" is said as it
         begins, then only its mark stays (the word again under the pointer,
         and always to a screen reader). What is not live keeps its words. */
      :host([fill]:not([full])) .state.live {
        gap: 0;
        background: transparent;
        animation: live-veil 4s;
        transition: background 0.2s;
      }
      .state.live .dot {
        outline: 1px solid var(--rv-board-veil);
      }
      :host([fill]:not([full])) .state.live .word {
        max-width: 0;
        padding-left: 0;
        overflow: hidden;
        opacity: 0;
        animation: live-said 4s cubic-bezier(0.16, 1, 0.3, 1);
        transition:
          max-width 0.2s cubic-bezier(0.16, 1, 0.3, 1),
          padding-left 0.2s cubic-bezier(0.16, 1, 0.3, 1),
          opacity 0.2s;
      }
      @media (hover: hover) {
        :host([fill]:not([full])) .frame:hover .state.live {
          background: var(--rv-board-veil);
        }
        :host([fill]:not([full])) .frame:hover .state.live .word {
          max-width: 40px;
          padding-left: 6px;
          opacity: 1;
        }
      }
      @keyframes live-veil {
        0%,
        90% {
          background: var(--rv-board-veil);
        }
      }
      @keyframes live-said {
        0%,
        90% {
          max-width: 40px;
          padding-left: 6px;
          opacity: 1;
        }
      }
      /* A start is usually over before it can be read: said from a second on. */
      :host([fill]:not([full])) .state.starting {
        animation: starting-said 1s step-end backwards;
      }
      @keyframes starting-said {
        from {
          visibility: hidden;
        }
      }
      .label {
        position: absolute;
        left: 0;
        right: 0;
        bottom: 0;
      }
      /* A detection now (a Wall tile): red, as now is. */
      :host([detecting]:not([full])) .tile::after {
        content: "";
        position: absolute;
        inset: 0;
        border: 3px solid var(--rv-on-board-red);
        pointer-events: none;
        z-index: 2;
      }
      .detecting {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        align-self: flex-start;
        margin-bottom: 4px;
        padding: 0 6px;
        background: var(--rv-on-board-red);
        color: #111418;
        font-size: 13px;
        font-weight: 600;
        line-height: 22px;
      }
      .detecting svg {
        width: 16px;
        height: 16px;
      }
      .hint {
        font-size: 13px;
        color: #c9cede;
      }
      /* The last event: the time, then what. Red until it has been opened. */
      .last {
        display: flex;
        align-items: center;
        align-self: flex-start;
        gap: 5px;
        max-width: 100%;
        min-height: 0;
        margin: 1px 0 -2px -3px;
        padding: 1px 4px 1px 3px;
        border: 0;
        border-radius: 2px;
        background: transparent;
        color: var(--rv-on-board);
        font-size: 13px;
        font-weight: 400;
        line-height: 20px;
        text-align: left;
        white-space: nowrap;
      }
      .last b {
        font-family: var(--rv-font-cond);
        font-size: 15px;
        font-weight: 600;
      }
      .last svg {
        flex: none;
        width: 16px;
        height: 16px;
      }
      .last .what {
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .last.new {
        background: var(--rv-on-board-red);
        color: #111418;
        font-weight: 500;
      }
      /* A small tile names the first thing seen; the rest is in its row under the board. */
      @container (max-width: 260px) {
        .last .rest {
          display: none;
        }
      }
      /* Under a finger the tile is one target; the same event is a row under the board. */
      @media (hover: hover) {
        .last {
          pointer-events: auto;
          cursor: var(--rv-pointer, pointer);
        }
        .last:hover:not(:disabled) {
          background: var(--rv-on-board);
          color: #111418;
        }
      }
      .last:focus-visible {
        outline: 2px solid var(--rv-on-board);
        outline-offset: 1px;
      }
      .hd-status {
        position: absolute;
        top: 8px;
        left: 8px;
        display: flex;
        gap: 6px;
        align-items: center;
        max-width: calc(100% - 64px);
        text-shadow: 0 0 3px #000;
      }
      .hd-status .badge {
        color: #f4f4f1;
        border-color: rgba(244, 244, 241, 0.5);
      }
      .hd-toggle {
        min-height: 32px;
        padding: 0 10px;
        border: 1.5px solid rgba(244, 244, 241, 0.6);
        border-radius: 2px;
        background: rgba(17, 20, 24, 0.6);
        color: #f4f4f1;
        font-family: var(--rv-font-cond);
        font-size: 15px;
        font-weight: 600;
        text-shadow: none;
      }
      .hd-toggle:hover:not(:disabled) {
        background: rgba(17, 20, 24, 0.85);
      }
      .hd-toggle[aria-pressed="true"] {
        border-color: var(--rv-action);
        background: var(--rv-action);
        color: var(--rv-on-action);
      }
      .hd-toggle:focus-visible {
        outline-color: #f4f4f1;
      }
      .corner-button {
        position: absolute;
        right: 6px;
        bottom: 6px;
        z-index: 2;
      }
      /* In a Wall tile: under the state label, and with a mouse only while it is pointed at. */
      :host([fill]:not([full])) rv-live-controls {
        top: 32px;
      }
      @media (hover: hover) {
        :host([fill]:not([full])) rv-live-controls {
          opacity: 0;
          transition: opacity 0.15s;
        }
        :host([fill]:not([full])) .frame:hover rv-live-controls,
        :host([fill]:not([full])) rv-live-controls:focus-within {
          opacity: 1;
        }
      }
      .corner-button.info {
        bottom: 44px;
        opacity: 0.85;
      }
      .corner-button.info[aria-pressed="true"] {
        background: var(--rv-action);
        color: var(--rv-on-action);
        opacity: 1;
      }
      .corner-button.pip {
        right: 44px;
      }
      .corner-button.pip[aria-pressed="true"] {
        background: var(--rv-action);
        color: var(--rv-on-action);
      }
      /* On the board, its buttons show on hover; a touch screen has full screen only. */
      @media (hover: hover) {
        :host([fill]:not([full])) .corner-button {
          opacity: 0;
          transition: opacity 0.15s;
        }
        :host([fill]:not([full])) .frame:hover .corner-button,
        :host([fill]:not([full])) .corner-button:focus-visible,
        :host([fill]:not([full])) .corner-button[aria-pressed="true"] {
          opacity: 1;
        }
      }
      @media (hover: none) {
        :host([fill]:not([full])) .corner-button.info {
          display: none;
        }
      }
      .status.center {
        position: absolute;
        inset: 0;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 8px;
        text-align: center;
        /* Clear of the number and state above, and the name below. */
        padding: 36px 12px 34px;
        background: rgba(17, 20, 24, 0.55);
      }
      .status.center .what {
        max-width: 34ch;
        color: #f4f4f1;
        font-family: var(--rv-font-cond);
        font-size: 17px;
        font-weight: 600;
        line-height: 1.25;
      }
      .status.center .small {
        max-width: 42ch;
        color: rgba(244, 244, 241, 0.85);
      }
      .status.center.offline {
        background: rgba(17, 20, 24, 0.7);
      }
      /* The tile's number, state and name stay readable over a message. */
      .num,
      .state,
      .label {
        z-index: 1;
      }
      .status.center button {
        color: #f4f4f1;
        border-color: #f4f4f1;
      }
      .status.center button:hover:not(:disabled) {
        background: rgba(244, 244, 241, 0.12);
      }
      @container (max-width: 260px) {
        .num {
          top: 6px;
          left: 6px;
          min-width: 22px;
          height: 22px;
          font-size: 13px;
        }
        .state {
          top: 6px;
          right: 6px;
          padding: 2px 6px;
          font-size: 13px;
        }
        .label {
          padding: 20px 44px 6px 8px;
        }
        .name {
          font-size: 13px;
        }
        .hint {
          font-size: 13px;
        }
        .corner-button.info {
          display: none;
        }
        /* A small tile says what happened; what to do is on the camera's own view. */
        .status.center {
          padding: 30px 8px 26px;
          gap: 6px;
        }
        .status.center .what {
          font-size: 15px;
        }
        .status.center .small {
          display: none;
        }
      }
      /* A short board tile says what happened; what to do is on the camera's own view. */
      @container board-tile (max-height: 220px) {
        .status.center .small {
          display: none;
        }
      }
      /* Too short for a button as well: tapping it opens the camera's view, which has it. */
      @container board-tile (max-height: 130px) {
        .status.center button {
          display: none;
        }
        /* Nor for the words: they would run into the camera's name. Its corner says
           "Retrying" or "Offline"; what is said aloud stays. */
        .status.center .what {
          position: absolute;
          width: 1px;
          height: 1px;
          overflow: hidden;
          clip-path: inset(50%);
        }
      }
      @media (prefers-reduced-motion: reduce) {
        video,
        .corner-button,
        :host([fill]:not([full])) .state.live,
        :host([fill]:not([full])) .state.live .word {
          transition: none;
        }
        :host([fill]:not([full])) .state.live,
        :host([fill]:not([full])) .state.live .word {
          animation-timing-function: step-end;
        }
      }
    `
	];
};
function Q(e, n, r = "") {
	return t`<span class="state ${r}" id="state">${n ?? i}<span class="word">${e}</span></span>`;
}
customElements.get("rv-live-tile") || customElements.define("rv-live-tile", rr);
//#endregion
//#region src/fonts.ts
var ir = [
	[
		"Barlow",
		400,
		"barlow-400.woff2",
		"barlow-latin-ext-400.woff2"
	],
	[
		"Barlow",
		500,
		"barlow-500.woff2",
		"barlow-latin-ext-500.woff2"
	],
	[
		"Barlow",
		600,
		"barlow-600.woff2",
		"barlow-latin-ext-600.woff2"
	],
	[
		"Barlow Semi Condensed",
		500,
		"barlow-semi-condensed-500.woff2",
		"barlow-semi-condensed-latin-ext-500.woff2"
	],
	[
		"Barlow Semi Condensed",
		600,
		"barlow-semi-condensed-600.woff2",
		"barlow-semi-condensed-latin-ext-600.woff2"
	]
], ar = "U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD", or = "U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF", sr = [
	"barlow-400.woff2",
	"barlow-500.woff2",
	"barlow-semi-condensed-600.woff2"
], $ = [
	"Arial",
	"ArialMT",
	"Helvetica",
	"Liberation Sans",
	"LiberationSans",
	"Arimo"
], cr = [
	"Arial Bold",
	"Arial-BoldMT",
	"Helvetica Bold",
	"Helvetica-Bold",
	"Liberation Sans Bold",
	"LiberationSans-Bold",
	"Arimo Bold"
], lr = [
	"Roboto",
	"Roboto-Regular",
	"Roboto Regular"
], ur = ["Roboto Medium", "Roboto-Medium"], dr = ["Roboto Bold", "Roboto-Bold"], fr = [
	[
		"Barlow Fallback",
		400,
		$,
		95.04,
		94.76,
		122.01
	],
	[
		"Barlow Fallback",
		500,
		$,
		96.06,
		95.84,
		125.25
	],
	[
		"Barlow Fallback",
		600,
		cr,
		91.07,
		96.74,
		106.6
	],
	[
		"Barlow Semi Condensed Fallback",
		500,
		$,
		86.55,
		89,
		104.74
	],
	[
		"Barlow Semi Condensed Fallback",
		600,
		cr,
		82.35,
		91.16,
		91.29
	],
	[
		"Barlow Fallback Roboto",
		400,
		lr,
		96.25,
		93.77,
		139.97
	],
	[
		"Barlow Fallback Roboto",
		500,
		ur,
		96.49,
		93.78,
		131.98
	],
	[
		"Barlow Fallback Roboto",
		600,
		dr,
		96.67,
		93.77,
		126
	],
	[
		"Barlow Semi Condensed Fallback Roboto",
		500,
		ur,
		86.94,
		87.09,
		110.36
	],
	[
		"Barlow Semi Condensed Fallback Roboto",
		600,
		dr,
		87.41,
		88.37,
		107.9
	]
], pr = 1, mr = .2, hr = (e) => `${(e * 100).toFixed(2)}%`;
function gr([e, t, n, r, i, a]) {
	let o = n.map((e) => `local("${e}")`).join(","), s = (n, r) => {
		let i = n / 100;
		return `@font-face{font-family:"${e}";font-style:normal;font-weight:${String(t)};src:${o};size-adjust:${n.toFixed(2)}%;ascent-override:${hr(pr / i)};descent-override:${hr(mr / i)};line-gap-override:0%;${r ? `unicode-range:${r};` : ""}}`;
	};
	return [
		s(r),
		s(i, "U+0030-0039"),
		s(a, "U+003A")
	].join("\n");
}
var _r = "reolink-viewer-fonts", vr = "reolink-viewer-font-preload";
function yr(e, t = document) {
	if (t.getElementById(_r)) return;
	let n = t.createElement("style");
	n.id = _r;
	let r = (t, n, r, i) => {
		let a = new URL(`fonts/${r}`, e).href;
		return `@font-face{font-family:"${t}";font-style:normal;font-weight:${String(n)};font-display:swap;src:url("${a}") format("woff2");unicode-range:${i};}`;
	};
	n.textContent = [...ir.flatMap(([e, t, n, i]) => [r(e, t, i, or), r(e, t, n, ar)]), ...fr.map(gr)].join("\n"), t.head.appendChild(n);
}
function br(e, t = document) {
	if (!t.querySelector(`link.${vr}`)) for (let n of sr) {
		let r = t.createElement("link");
		r.className = vr, r.rel = "preload", r.as = "font", r.type = "font/woff2", r.crossOrigin = "anonymous", r.href = new URL(`fonts/${n}`, e).href, t.head.appendChild(r);
	}
}
//#endregion
export { Ue as $, O as A, ge as At, at as B, pe as Bt, N as C, Ee as Ct, vt as D, ue as Dt, _t as E, _e as Et, w as F, Ne as Ft, Qe as G, m as Gt, S as H, Pe as Ht, lt as I, se as It, Ze as J, tt as K, fe as Kt, T as L, oe as Lt, ut as M, te as Mt, dt as N, xe as Nt, gt as O, le as Ot, ft as P, Se as Pt, x as Q, it as R, ve as Rt, I as S, we as St, kt as T, ye as Tt, Je as U, Oe as Ut, ot as V, de as Vt, nt as W, Me as Wt, b as X, $e as Y, rt as Z, $t as _, d as _t, X as a, y as at, Ut as b, ie as bt, An as c, Re as ct, Tn as d, ee as dt, We as et, V as f, me as ft, hn as g, ae as gt, fn as h, l as ht, Y as i, Be as it, ht as j, ne as jt, mt as k, re as kt, wn as l, Le as lt, mn as m, u as mt, br as n, qe as nt, J as o, He as ot, H as p, p as pt, Xe as q, ce as qt, Hn as r, Ke as rt, jn as s, Ie as st, yr as t, Ge as tt, On as u, Fe as ut, Zt as v, ke as vt, Ot as w, De as wt, P as x, Ce as xt, Qt as y, be as yt, st as z, he as zt };
