import { i as e, o as t, s as n } from "./display-DtBOM9DL.js";
//#region src/card/wall-config.ts
var r = "reolink-viewer-wall", i = `custom:${r}`, a = "reolink-viewer-wall-editor", o = "https://github.com/ambient-home-systems/Maverick-Reolink-Viewer/blob/main/docs/user-guide.md#the-wall-on-a-dashboard", s = { show_bar: !0 };
function c(n) {
	if (typeof n != "object" || !n) throw Error("The card needs its settings.");
	let r = n, a = r.layout;
	if (a != null && typeof a != "string") throw Error("layout: a saved layout's id, as the card's editor chooses it (none: every camera).");
	let o = r.show_bar;
	if (o !== void 0 && typeof o != "boolean") throw Error("show_bar: true or false.");
	return {
		type: typeof r.type == "string" ? r.type : i,
		...a ? { layout: a } : {},
		show_bar: o ?? s.show_bar,
		...t(r, e)
	};
}
function l(e, t) {
	let r = {
		...e,
		...t,
		type: e.type ?? "custom:reolink-viewer-wall"
	};
	return r.show_bar === s.show_bar && Reflect.deleteProperty(r, "show_bar"), r.layout || Reflect.deleteProperty(r, "layout"), n(r), r;
}
var u = {
	columns: 12,
	rows: 8,
	min_columns: 6,
	min_rows: 4
};
//#endregion
export { l as a, u as i, r as n, c as o, a as r, o as t };
