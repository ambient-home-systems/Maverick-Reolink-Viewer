//#region src/card/display.ts
var e = [
	"auto",
	"full_screen",
	"always",
	"never"
], t = [
	"show_light",
	"show_siren",
	"show_talk",
	"show_presets",
	"show_ptz",
	"show_zoom"
], n = [
	"show_hd",
	"show_pip",
	"show_hint",
	"show_detection"
], r = [
	"show_hd",
	"show_pip",
	"show_hint"
], i = n, a = {
	controls_mode: "auto",
	show_controls: !0,
	show_hd: !0,
	show_pip: !0,
	show_hint: !0,
	show_detection: !0
};
function o(n, r) {
	let i = n.controls_mode;
	if (i !== void 0 && (typeof i != "string" || !e.includes(i))) throw Error(`controls_mode: one of ${e.join(", ")}.`);
	let o = {
		controls_mode: i ?? a.controls_mode,
		show_controls: s(n, "show_controls") ?? a.show_controls
	};
	for (let e of t) {
		let t = s(n, e);
		t !== void 0 && (o[e] = t);
	}
	for (let e of r) o[e] = s(n, e) ?? a[e];
	return o;
}
function s(e, t) {
	let n = e[t];
	if (n !== void 0) {
		if (typeof n != "boolean") throw Error(`${t}: true or false.`);
		return n;
	}
}
function c(e) {
	let n = e.show_controls !== !1;
	for (let r of t) (e[r] === void 0 || e[r] === n) && Reflect.deleteProperty(e, r);
	for (let [t, n] of Object.entries(a)) (e[t] === void 0 || e[t] === n) && Reflect.deleteProperty(e, t);
}
var l = Object.freeze({
	mode: "auto",
	light: !0,
	siren: !0,
	talk: !0,
	presets: !0,
	ptz: !0,
	zoom: !0,
	hd: !0,
	pip: !0,
	hint: !0,
	detection: !0
});
function u(e) {
	let t = (t) => e[t] ?? e.show_controls;
	return {
		mode: e.controls_mode,
		light: t("show_light"),
		siren: t("show_siren"),
		talk: t("show_talk"),
		presets: t("show_presets"),
		ptz: t("show_ptz"),
		zoom: t("show_zoom"),
		hd: e.show_hd ?? !0,
		pip: e.show_pip ?? !0,
		hint: e.show_hint ?? !0,
		detection: e.show_detection ?? !0
	};
}
function d(e, t, n) {
	switch (e) {
		case "auto": return t || n;
		case "full_screen": return t;
		case "always": return !0;
		case "never": return !1;
	}
}
function f(e, t) {
	if (!e) return;
	let n = {};
	t.light && e.floodlight && (n.floodlight = e.floodlight), t.siren && e.siren && (n.siren = e.siren), t.presets && e.preset && (n.preset = e.preset), t.zoom && e.zoom && (n.zoom = e.zoom), t.zoom && e.focus && (n.focus = e.focus);
	let r = e.ptz;
	if (r?.stop) {
		let e = Object.fromEntries(Object.entries(r).filter(([e]) => e === "zoom_in" || e === "zoom_out" ? t.zoom : e !== "stop" && t.ptz));
		Object.keys(e).length && (n.ptz = {
			...e,
			stop: r.stop
		});
	}
	return Object.keys(n).length ? n : void 0;
}
//#endregion
export { d as a, f as c, i, u as l, t as n, o, l as r, c as s, r as t };
