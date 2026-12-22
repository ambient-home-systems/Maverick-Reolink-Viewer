import { o as e, s as t, t as n } from "./display-DtBOM9DL.js";
//#region src/card/config.ts
var r = "reolink-viewer-camera", i = `custom:${r}`, a = "reolink-viewer-camera-editor", o = "https://github.com/ambient-home-systems/Maverick-Reolink-Viewer/blob/main/docs/user-guide.md#a-camera-on-a-dashboard", s = {
	quality: "sd",
	tap_action: "full_screen",
	show_name: !0,
	show_state: !0,
	fit: "cover",
	ring_full_screen: 0
}, c = {
	quality: ["sd", "hd"],
	tap_action: [
		"full_screen",
		"open_panel",
		"none"
	],
	fit: ["cover", "contain"]
}, l = ["show_name", "show_state"];
function u(t) {
	if (typeof t != "object" || !t) throw Error("The card needs its settings.");
	let r = t, a = r.camera;
	if (a != null && typeof a != "string") throw Error("camera: the camera's id, as the card's editor chooses it.");
	let o = {
		...s,
		...e(r, n),
		type: typeof r.type == "string" ? r.type : i,
		...a ? { camera: a } : {}
	};
	for (let e of Object.keys(c)) {
		let t = r[e];
		if (t === void 0) continue;
		let n = c[e];
		if (typeof t != "string" || !n.includes(t)) throw Error(`${e}: one of ${n.join(", ")}.`);
		Object.assign(o, { [e]: t });
	}
	for (let e of l) {
		let t = r[e];
		if (t !== void 0) {
			if (typeof t != "boolean") throw Error(`${e}: true or false.`);
			o[e] = t;
		}
	}
	let u = r.ring_full_screen;
	if (u !== void 0) {
		if (typeof u != "number" || !Number.isInteger(u) || u !== 0 && (u < 5 || u > 600)) throw Error("ring_full_screen: seconds, 5 to 600 (0: not).");
		o.ring_full_screen = u;
	}
	return o;
}
function d(e, n) {
	let r = {
		...e,
		...n,
		type: e.type ?? "custom:reolink-viewer-camera"
	};
	for (let [e, t] of Object.entries(s)) r[e] === t && Reflect.deleteProperty(r, e);
	return t(r), r.camera || Reflect.deleteProperty(r, "camera"), r;
}
var f = /* @__PURE__ */ new Map();
function p(e, t) {
	f.set(e, t);
}
function m(e) {
	let t = (e ? f.get(e) : void 0) ?? 16 / 9;
	return Math.max(2, Math.round(380 / t / 50));
}
var h = {
	columns: 12,
	rows: "auto",
	min_columns: 3,
	min_rows: 2
};
//#endregion
export { u as a, d as c, h as i, r as n, m as o, a as r, p as s, o as t };
