import { i as e, r as t } from "./lit-xoJTt6H1.js";
//#region src/render-filter.ts
function n(e, t, n) {
	if (e === t) return !1;
	if (!e || !t) return !0;
	for (let r of n) if (e[r] !== t[r]) return !0;
	return !1;
}
//#endregion
//#region src/playback/source.ts
function r(e) {
	if (e.node.kind === "camera") return i(e) ? "playback" : e.node.recordings?.where === "elsewhere" && !e.degraded ? "pictures" : "no-recordings";
}
function i(e) {
	return e.node.kind === "camera" && e.node.connections.some((e) => e.playback_source);
}
function a(e) {
	return (e.node.kind === "camera" ? e.node.connections.find((e) => e.playback_source) : void 0)?.via === "nvr" ? "nvr" : "camera";
}
function o(e) {
	return e.node.kind === "camera" && a(e) === "camera" && e.node.status.online === !1;
}
function s(n, r) {
	let i = n.node.name ?? "This camera", a = (n) => e`<div class="frame empty-tab">
    ${r ? e`<img src=${r} alt="Latest snapshot of ${i}" />` : t}
    <div class="say" role="status">${n}</div>
  </div>`;
	return n.degraded ? {
		board: a(e`<h2>Recordings cannot be played right now</h2>
        <p class="small">
          ${n.compat.ok ? `Home Assistant's Reolink integration is not running, so ${i}'s recordings cannot be read.` : `Reolink Viewer needs an update to read ${i}'s recordings since Home Assistant's last update.`}
        </p>`),
		advice: e`<p class="advice">Whatever it has recorded plays here again once this is fixed.</p>`
	} : {
		board: a(e`<h2>No recordings to play</h2>
      <p class="small">${i} keeps no recordings: it has no SD card, and it is not on a Reolink NVR in Home Assistant.</p>`),
		advice: e`<p class="advice">
      To record, put a microSD card in it and format it in the Reolink app, or add it to a Reolink NVR. Its live
      view and pictures work either way.
    </p>`
	};
}
function c(e, t) {
	let n = e.node;
	if (n.kind !== "camera" || !n.snapshot_entity_id) return null;
	let r = t?.[n.snapshot_entity_id]?.attributes.entity_picture;
	return typeof r == "string" && r ? r : null;
}
function l(e) {
	let t = e.connections.flatMap((e) => e.entities.map((e) => e.entity_id));
	return e.node.kind === "camera" && e.node.snapshot_entity_id && t.push(e.node.snapshot_entity_id), t;
}
function u(e, t) {
	let n = new Map(e.map((e) => [e.id, e])), r = (e, n) => ({
		id: e.id,
		name: e.name ?? t.find((t) => t.id === e.id)?.name ?? "Camera",
		...n === void 0 ? {} : { number: n },
		playable: e.recordings?.where === "playable"
	}), i = [...t].sort((e, t) => e.number - t.number).flatMap((e) => {
		let t = n.get(e.id);
		return t ? [r(t, e.number)] : [];
	}), a = new Set(i.map((e) => e.id));
	return [...i, ...e.filter((e) => !a.has(e.id)).map((e) => r(e))];
}
function d(e, t) {
	return t && e.some((e) => e.id === t) ? t : (e.find((e) => e.playable) ?? e.at(0))?.id;
}
var f = "reolink-viewer-playback-camera";
function p() {
	try {
		return localStorage.getItem(f) ?? void 0;
	} catch {
		return;
	}
}
function m(e) {
	try {
		localStorage.setItem(f, e);
	} catch {}
}
//#endregion
export { a, r as c, n as d, o as i, c as l, s as n, m as o, u as r, p as s, d as t, l as u };
