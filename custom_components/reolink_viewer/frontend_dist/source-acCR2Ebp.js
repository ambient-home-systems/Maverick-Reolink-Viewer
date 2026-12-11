import { i as e } from "./lit-Bq4i85ev.js";
//#region src/render-filter.ts
function t(e, t, n) {
	if (e === t) return !1;
	if (!e || !t) return !0;
	for (let r of n) if (e[r] !== t[r]) return !0;
	return !1;
}
//#endregion
//#region src/playback/source.ts
function n(e) {
	if (e.node.kind === "camera") return r(e) ? "playback" : e.node.recordings?.where === "elsewhere" && !e.degraded ? "pictures" : "no-recordings";
}
function r(e) {
	return e.node.kind === "camera" && e.node.connections.some((e) => e.playback_source);
}
function i(e) {
	return (e.node.kind === "camera" ? e.node.connections.find((e) => e.playback_source) : void 0)?.via === "nvr" ? "nvr" : "camera";
}
function a(e) {
	return e.node.kind === "camera" && i(e) === "camera" && e.node.status.online === !1;
}
function o(t) {
	let n = t.node.name ?? "This camera";
	return t.degraded ? e`<div class="empty-tab">
      <h2>Recordings cannot be played right now</h2>
      <p>
        ${t.compat.ok ? `Home Assistant's Reolink integration is not running, so ${n}'s recordings cannot be read.` : `Reolink Viewer needs an update to read ${n}'s recordings since Home Assistant's last update.`}
        Whatever it has recorded plays here again once this is fixed.
      </p>
    </div>` : e`<div class="empty-tab">
    <h2>No recordings to play</h2>
    <p>${n} keeps no recordings: it has no SD card, and it is not on a Reolink NVR in Home Assistant.</p>
    <p class="muted">To record, put a microSD card in it and format it in the Reolink app, or add it to a Reolink NVR. Its live view and pictures work either way.</p>
  </div>`;
}
function s(e) {
	let t = e.connections.flatMap((e) => e.entities.map((e) => e.entity_id));
	return e.node.kind === "camera" && e.node.snapshot_entity_id && t.push(e.node.snapshot_entity_id), t;
}
function c(e, t) {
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
function l(e, t) {
	return t && e.some((e) => e.id === t) ? t : (e.find((e) => e.playable) ?? e.at(0))?.id;
}
var u = "reolink-viewer-playback-camera";
function d() {
	try {
		return localStorage.getItem(u) ?? void 0;
	} catch {
		return;
	}
}
function f(e) {
	try {
		localStorage.setItem(u, e);
	} catch {}
}
//#endregion
export { i as a, n as c, a as i, s as l, o as n, f as o, c as r, d as s, l as t, t as u };
