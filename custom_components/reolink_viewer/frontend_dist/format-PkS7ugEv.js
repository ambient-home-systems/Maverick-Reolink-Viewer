//#region src/format.ts
var e = {
	camera: "Camera",
	nvr: "NVR",
	hub: "Home Hub"
}, t = (t) => e[t];
function n(e) {
	let t = [];
	return e.codec && t.push(r(e.codec)), e.width && e.height && t.push(`${e.width}×${e.height}`), e.frame_rate && t.push(`${e.frame_rate} fps`), e.bit_rate && t.push(`${e.bit_rate} kbps`), t.length ? t.join(" · ") : "unknown";
}
function r(e) {
	switch (e.toLowerCase()) {
		case "h264": return "H.264";
		case "h265":
		case "hevc": return "H.265";
		default: return e;
	}
}
function i(e) {
	return e === null ? "unknown" : e ? "on" : "off";
}
function a(e) {
	return e.via === "nvr" ? `Through ${e.host_name ?? e.entry_title}` : "Added directly";
}
function o(e) {
	let t = e.replace(/_/g, " ").replace(/\s*&\s*/g, " & ").trim();
	return t.charAt(0).toUpperCase() + t.slice(1);
}
//#endregion
export { i as a, o as i, t as n, n as r, a as t };
