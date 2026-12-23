import { i as e, n as t, o as n, r } from "./lit-xoJTt6H1.js";
import { A as i, at as a, xt as o } from "./live-DCNJaEAH.js";
import { dt as s, h as c } from "./home-KRSJuPr6.js";
import { a as l, n as u, r as d, t as f } from "./format-PkS7ugEv.js";
import "./device-list-_CFkeB9B.js";
var p = (e) => `${String(e % 24).padStart(2, "0")}:00`, m = (e) => e.toLocaleString("en-US");
function h(e) {
	let t = s(c(e));
	return t.charAt(0).toUpperCase() + t.slice(1);
}
function g(e) {
	let t = e.reduce((e, t) => e + t.events, 0);
	if (!t) return "Not seen at any hour yet.";
	let n = e.reduce((e, t) => t.events > e.events ? t : e), r = e.filter((e) => e.events === 0).length;
	return `Most often ${p(n.hour)} to ${p(n.hour + 1)} (${m(n.events)} of ${m(t)})${r ? `; never in ${String(r)} of the 24 hours` : ""}.`;
}
var _ = class extends t {
	static properties = {
		hass: { attribute: !1 },
		camera: {},
		_profile: { state: !0 }
	};
	_asked;
	updated(e) {
		(e.has("camera") || e.has("hass")) && this.hass && this.camera && this._asked !== this.camera && (this._asked = this.camera, this._load(this.hass, this.camera));
	}
	willUpdate() {
		this.hidden = !this._profile?.enabled;
	}
	async _load(e, t) {
		try {
			let n = await o(e, t);
			t === this.camera && (this._profile = n);
		} catch {}
	}
	render() {
		let t = this._profile;
		if (!t?.enabled) return r;
		let n = t.kinds ?? [], i = t.known_after ?? 10, a = t.state;
		return e`<section class="card">
      <h2>What it has learned</h2>
      ${t.built ? n.length ? e`<p class="intro">
                ${a?.marking ? "It marks what is unusual for this camera." : a ? `Still learning before it marks: ${y(a)}.` : r}
                What it has seen ${i} times is normal here; whatever it has seen less often can
                still make an event stand out.
              </p>
              ${n.map((e, t) => this._renderKind(e, i, t === 0))}` : e`<p class="muted">Nothing yet: this camera has not detected anything since learning began.</p>` : e`<p class="muted">It is learning from the journal; this shows once it has.</p>`}
    </section>`;
	}
	_renderKind(t, n, i) {
		let o = h(t.kind);
		return e`<details class="kind" ?open=${i}>
      <summary>
        <span class="name">${o}</span>
        <span class="muted">${m(t.events)} seen${t.days >= 1 ? ` in ${String(Math.round(t.days))} days` : ""}</span>
        ${a("chevronDown")}
      </summary>
      <div class="charts">
        ${this._renderHours(t)} ${this._renderDays(t)}
      </div>
      <div class="lists">
        ${this._renderList("How long", t.duration, n)}
        ${this._renderList("What fired first", t.predecessor, n)}
        ${(t.signals ?? []).map((e) => this._renderList(e.label, e.values, n))}
      </div>
      ${t.kind === "motion" ? e`<p class="muted small">Motion is learned from, never marked.</p>` : r}
    </details>`;
	}
	_renderHours(t) {
		let n = Math.max(1, ...t.clock.map((e) => e.events));
		return e`<figure class="hours">
      <figcaption>Time of day</figcaption>
      <div class="bars" role="img" aria-label=${g(t.clock)}>
        ${t.clock.map((t) => e`<span
              class="bar"
              title="${p(t.hour)}–${p(t.hour + 1)}: ${m(t.events)}"
              ><span class="fill" style="height: ${(t.events / n * 100).toFixed(1)}%"></span
            ></span>`)}
      </div>
      <div class="axis" aria-hidden="true">
        <span>00</span><span>06</span><span>12</span><span>18</span><span>24</span>
      </div>
    </figure>`;
	}
	_renderDays(t) {
		let n = Math.max(1, ...t.day_of_week.map((e) => e.events)), r = t.day_of_week.map((e) => `${e.label} ${m(e.events)}`).join(", ");
		return e`<figure class="days">
      <figcaption>Day of the week</figcaption>
      <div class="bars" role="img" aria-label=${r}>
        ${t.day_of_week.map((t) => e`<span class="bar" title="${t.label}: ${m(t.events)}"
              ><span class="fill" style="height: ${(t.events / n * 100).toFixed(1)}%"></span
            ></span>`)}
      </div>
      <div class="axis" aria-hidden="true">${t.day_of_week.map((t) => e`<span>${t.label.charAt(0)}</span>`)}</div>
    </figure>`;
	}
	_renderList(t, n, i) {
		let a = n.slice(0, 5), o = n.slice(5), s = o.reduce((e, t) => e + t.share, 0);
		return e`<div class="list">
      <h3>${t}</h3>
      ${a.length ? e`<ul>
            ${a.map((t) => e`<li>
                  <span class="label"
                    >${t.label}${t.events < i ? e` <span class="badge">Can stand out</span>` : r}</span
                  >
                  <span class="share">${v(t.share)}</span>
                  <span class="meter" aria-hidden="true"
                    ><span class="fill" style="width: ${(t.share * 100).toFixed(1)}%"></span
                  ></span>
                </li>`)}
          </ul>` : e`<p class="muted">Nothing yet.</p>`}
      ${o.length ? e`<p class="muted small">
            And ${o.length} more, ${v(s)} between them.
          </p>` : r}
    </div>`;
	}
	static styles = [i, n`
      :host {
        display: block;
        container-type: inline-size;
      }
      /* First under the tabs: their rule is its rule. */
      :host(:first-child) .card {
        border-top: none;
        padding-top: 4px;
      }
      :host([hidden]) {
        display: none;
      }
      h2 {
        margin: 0 0 6px;
      }
      .intro {
        margin: 0 0 12px;
        max-width: 72ch;
      }
      .kind {
        border-top: 1px solid var(--rv-rule);
      }
      .kind > summary {
        display: flex;
        align-items: center;
        gap: 10px;
        min-height: 44px;
        padding: 10px 0;
        cursor: pointer;
      }
      .kind > summary .name {
        font-size: 17px;
        font-weight: 500;
      }
      .kind > summary svg {
        width: 18px;
        height: 18px;
        margin-left: auto;
      }
      .charts {
        display: grid;
        grid-template-columns: minmax(0, 3fr) minmax(0, 1fr);
        gap: 24px;
        margin-bottom: 14px;
      }
      figure {
        margin: 0;
      }
      figcaption,
      .list h3 {
        margin: 0 0 6px;
        color: var(--rv-muted);
        font-size: 13px;
        font-weight: 500;
      }
      .bars {
        display: grid;
        grid-auto-flow: column;
        grid-auto-columns: minmax(0, 1fr);
        gap: 2px;
        align-items: end;
        height: 72px;
        border-bottom: 1px solid var(--rv-rule-strong);
      }
      .bar {
        position: relative;
        height: 100%;
        display: flex;
        align-items: flex-end;
      }
      .bar .fill {
        width: 100%;
        min-height: 0;
        background: var(--rv-text);
        border-radius: 3px 3px 0 0;
      }
      .axis {
        display: flex;
        justify-content: space-between;
        margin-top: 4px;
        color: var(--rv-muted);
        font-size: 13px;
        font-variant-numeric: tabular-nums;
      }
      .days .axis {
        display: grid;
        grid-auto-flow: column;
        grid-auto-columns: minmax(0, 1fr);
        gap: 2px;
        text-align: center;
      }
      .lists {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 24px;
        padding-bottom: 14px;
      }
      ul {
        list-style: none;
        margin: 0;
        padding: 0;
        display: grid;
        grid-template-columns: minmax(0, 1fr) max-content minmax(60px, 120px);
        column-gap: 10px;
        row-gap: 6px;
        align-items: center;
        font-size: 13px;
      }
      li {
        display: contents;
      }
      .label {
        overflow-wrap: anywhere;
      }
      .share {
        font-variant-numeric: tabular-nums;
        text-align: right;
      }
      .meter {
        height: 8px;
        background: var(--rv-rule);
        border-radius: 4px;
        overflow: hidden;
      }
      .meter .fill {
        display: block;
        height: 100%;
        background: var(--rv-text);
        border-radius: 0 4px 4px 0;
      }
      .badge {
        font-size: 13px;
        white-space: nowrap;
      }
      .list p {
        margin: 6px 0 0;
      }
      @container (max-width: 640px) {
        .charts,
        .lists {
          grid-template-columns: minmax(0, 1fr);
          gap: 16px;
        }
        .days {
          max-width: 240px;
        }
        .days .bars {
          height: 48px;
        }
      }
    `];
};
function v(e) {
	let t = e * 100;
	return t > 0 && t < 1 ? "<1%" : `${String(Math.round(t))}%`;
}
function y(e) {
	return [e.needs_days ? `${String(e.needs_days)} more ${e.needs_days === 1 ? "day" : "days"}` : "", e.needs_events ? `${m(e.needs_events)} more detections` : ""].filter(Boolean).join(" and ") || "a little longer";
}
customElements.get("rv-learned") || customElements.define("rv-learned", _);
//#endregion
//#region src/components/overview.ts
var b = 3e4, x = {
	people: "person",
	dog_cat: "animal",
	"non-motor_vehicle": "bicycle"
}, S = class extends t {
	static properties = {
		hass: { attribute: !1 },
		device: { attribute: !1 },
		devices: { attribute: !1 },
		cameras: { attribute: !1 },
		_stamp: { state: !0 }
	};
	_timer;
	constructor() {
		super(), this.cameras = [], this._stamp = 0;
	}
	connectedCallback() {
		super.connectedCallback(), this._startTimer();
	}
	disconnectedCallback() {
		super.disconnectedCallback(), clearInterval(this._timer), this._timer = void 0;
	}
	updated(e) {
		e.has("device") && this._startTimer();
	}
	_startTimer() {
		clearInterval(this._timer), this._timer = void 0;
		let e = this.device?.node;
		e?.kind === "camera" && e.primary_view === "snapshot" && this.isConnected && (this._timer = setInterval(() => {
			document.visibilityState === "visible" && (this._stamp = Date.now());
		}, b));
	}
	snapshotUrl() {
		let e = this.device?.node;
		if (e?.kind !== "camera" || !e.snapshot_entity_id) return null;
		let t = this.hass?.states[e.snapshot_entity_id]?.attributes.entity_picture;
		return typeof t != "string" || !t ? null : this._stamp ? `${t}${t.includes("?") ? "&" : "?"}_=${this._stamp}` : t;
	}
	render() {
		let t = this.device;
		if (!t) return e``;
		let n = t.node;
		return e`
      ${n.kind === "camera" ? t.degraded || n.primary_view === "snapshot" ? this._renderSnapshot(n) : r : this._renderCameras()}
      ${n.kind === "camera" ? e`<rv-learned .hass=${this.hass} .camera=${n.id}></rv-learned>` : r}
      <div class="connections">${t.connections.map((e) => this._renderConnection(e, t))}</div>
    `;
	}
	_renderSnapshot(t) {
		let n = this.snapshotUrl(), i = t.primary_view === "snapshot";
		return e`<figure class="snapshot">
      <div class="frame">
        ${n ? e`<img src=${n} alt="Latest snapshot of ${t.name ?? "the camera"}" />` : e`<p class="none">
              No snapshot: enable one of this camera's stream entities (for example
              <em>Fluent</em>) in the Settings tab.
            </p>`}
      </div>
      <figcaption>
        <span>Latest snapshot</span>
        <button
          class="text with-icon"
          ?disabled=${!n}
          @click=${() => {
			this._stamp = Date.now();
		}}
        >
          ${a("refresh")}Refresh
        </button>
      </figcaption>
      ${i ? e`<p class="muted small">
            This camera does not record, so snapshots are its main view. The picture refreshes
            every ${b / 1e3} seconds while this page is open.
          </p>` : r}
    </figure>`;
	}
	_renderCameras() {
		let t = this.device?.node;
		if (t?.kind === "camera") return r;
		let n = t?.camera_ids.length ?? 0;
		return e`<section class="card">
      <h2>Cameras</h2>
      ${this.devices && t ? e`<rv-device-list .hass=${this.hass} .devices=${this.devices} .cameras=${this.cameras} .hostId=${t.id}></rv-device-list>` : e`<p class="muted">
            ${n} ${n === 1 ? "camera" : "cameras"} on this ${u(t?.kind ?? "nvr")}.
          </p>`}
    </section>`;
	}
	_renderConnection(t, n) {
		let i = t.details, a = n.node.kind === "camera", o = [t.channel !== void 0 && t.channel !== null && t.via === "nvr" ? `channel ${String(t.channel + 1)}` : void 0, t.playback_source ? "playback source" : void 0].filter((e) => e !== void 0);
		return e`<section class="card">
      <div class="header">
        <h2>${a ? f(t) : "Device"}</h2>
        ${o.length ? e`<span class="muted">${o.join(" · ")}</span>` : r}
      </div>
      ${i === null ? e`<p class="muted">
            ${n.degraded ? "Details are unavailable while Reolink Viewer cannot reach the Reolink integration." : "Details are unavailable."}
          </p>` : e`
            ${t.via === "direct" || !a ? E(i.host) : r}
            ${i.channel ? C(i.channel) : r}
            ${t.via === "direct" || !a ? w(i.host) : r}
          `}
      <p class="muted small">
        ${t.entities.length} entities
        (${t.entities.filter((e) => e.disabled_by !== null).length} disabled)
      </p>
    </section>`;
	}
	static styles = [i, n`
      :host {
        display: flex;
        flex-direction: column;
        gap: 28px;
      }
      /* First under the tabs: their rule is its rule. */
      .card:first-child:not(.connections > *),
      .connections:first-child > .card:first-child {
        border-top: none;
        padding-top: 4px;
      }
      .header {
        display: flex;
        align-items: baseline;
        gap: 4px 14px;
        flex-wrap: wrap;
      }
      .header h2 {
        margin: 0;
      }
      .snapshot {
        margin: 0;
      }
      /* The picture sits on the board's ink, with the same margin of it all round. */
      .frame {
        display: grid;
        place-items: center;
        padding: 10px;
        box-sizing: border-box;
        background: var(--rv-board);
        box-shadow: inset 0 0 0 1px var(--rv-board-edge);
        color: var(--rv-on-board-muted);
      }
      .frame img {
        display: block;
        width: 100%;
        aspect-ratio: 16 / 9;
        object-fit: contain;
      }
      /* No picture yet: the message keeps the picture's shape, so nothing moves when it comes. */
      .none {
        box-sizing: border-box;
        display: grid;
        place-content: center;
        width: 100%;
        aspect-ratio: 16 / 9;
        padding: 16px max(16px, calc(50% - 20ch));
        text-align: center;
      }
      figcaption {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 6px 0;
        border-bottom: 1px solid var(--rv-rule);
        color: var(--rv-muted);
        font-size: 13px;
      }
      .connections {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(min(100%, 420px), 1fr));
        gap: 28px;
      }
      .chips {
        display: flex;
        flex-wrap: wrap;
        gap: 4px;
      }
      .connections .banner {
        margin: 8px 0 4px;
      }
      .storage {
        display: block;
      }
      .storage.fault {
        color: var(--rv-fault-ink);
      }
    `];
};
function C(t) {
	let n = t.online ? t.sleeping ? "Asleep" : "Online" : "Offline";
	return e`<dl class="facts">
    <dt>Model</dt>
    <dd>${t.model}${t.model_id ? e` <span class="muted">(${t.model_id})</span>` : r}</dd>
    <dt>Hardware</dt>
    <dd>${t.hardware_version}</dd>
    <dt>Firmware</dt>
    <dd>${t.firmware_version}</dd>
    <dt>Status</dt>
    <dd>${n}</dd>
    <dt>Clear stream</dt>
    <dd>${d(t.encodings.main)}</dd>
    <dt>Fluent stream</dt>
    <dd>${d(t.encodings.sub)}</dd>
    <dt>Network</dt>
    <dd>${D(t.network)}</dd>
    ${t.battery ? e`<dt>Battery</dt>
          <dd>
            ${t.battery.percent ?? "?"}%${t.battery.status ? ` · ${t.battery.status}` : ""}${t.battery.temperature_c === null ? "" : ` · ${t.battery.temperature_c} °C`}${t.wired_power ? " · on wired power" : ""}
          </dd>` : r}
    <dt>Recordings</dt>
    <dd>${t.supports_replay ? "Playback supported" : "No playback"}</dd>
    ${t.ai_types.length ? e`<dt>AI detection</dt>
          <dd>${t.ai_types.map((e) => x[e] ?? e).join(", ")}</dd>` : r}
    ${t.capabilities.length ? e`<dt>Features</dt>
          <dd class="chips">${t.capabilities.map((t) => e`<span class="badge">${t}</span>`)}</dd>` : r}
  </dl>`;
}
function w(t) {
	let n = t.ports;
	return e`<dl class="facts">
    ${t.device_type === "camera" ? r : e`<dt>Model</dt>
          <dd>${t.model ?? "?"}${t.model_id ? e` <span class="muted">(${t.model_id})</span>` : r}</dd>
          <dt>Hardware</dt>
          <dd>${t.hardware_version ?? "?"}</dd>
          <dt>Firmware</dt>
          <dd>${t.firmware_version ?? "?"}</dd>
          <dt>Channels</dt>
          <dd>${t.channels}</dd>`}
    <dt>Connection</dt>
    <dd>
      ${D(t.network)} · ${n.http.https ? "HTTPS" : "HTTP"}${n.http.port ? ` port ${n.http.port}` : ""}${t.baichuan_only ? " · Baichuan only" : ""}
    </dd>
    <dt>Protocols</dt>
    <dd>
      RTSP ${l(n.rtsp.enabled)}${n.rtsp.port ? ` (${n.rtsp.port})` : ""} · RTMP
      ${l(n.rtmp.enabled)}${n.rtmp.port ? ` (${n.rtmp.port})` : ""} · ONVIF
      ${l(n.onvif.enabled)}${n.onvif.port ? ` (${n.onvif.port})` : ""}
    </dd>
    <dt>HA stream protocol</dt>
    <dd>${t.stream_protocol ?? "?"}</dd>
    <dt>Storage</dt>
    <dd>
      ${t.storage.length ? t.storage.map((n) => e`<span class="storage ${n.available === !1 ? "fault" : ""}"
              >${T(n, t.storage.length)}:
              ${n.available === !1 ? "not ready (not formatted, or failed)" : n.used_percent === null ? "in use" : `${String(n.used_percent)}% used`}</span
            >`) : t.device_type === "camera" ? "None: no SD card, so it keeps no recordings of its own" : "None: no hard disk, so it keeps no recordings"}
    </dd>
    ${t.cpu_usage === null ? r : e`<dt>CPU</dt>
          <dd>${t.cpu_usage}%</dd>`}
    ${t.capabilities.length ? e`<dt>Host features</dt>
          <dd class="chips">${t.capabilities.map((t) => e`<span class="badge">${t}</span>`)}</dd>` : r}
  </dl>`;
}
function T(e, t) {
	let n = e.type?.toUpperCase(), r = n === "SD" ? "SD card" : n === "HDD" ? "Hard disk" : "Disk";
	return t > 1 ? `${r} ${String(e.index + 1)}` : r;
}
function E(t) {
	let n = t.storage.filter((e) => e.available === !1);
	if (!n.length) return r;
	let i = n.map((e) => T(e, t.storage.length)).join(" and ");
	return e`<div class="banner warning" role="status">
    <strong>${i} ${n.length === 1 ? "is" : "are"} not ready</strong>: not formatted, or failed, so
    recordings may not be kept. Format ${n.length === 1 ? "it" : "them"} in the Reolink app, or replace
    ${n.length === 1 ? "it" : "them"}.
  </div>`;
}
function D(e) {
	return e.connection === "wifi" ? e.wifi_signal_dbm === null ? "Wi-Fi" : `Wi-Fi, ${e.wifi_signal_dbm} dBm` : "Ethernet";
}
customElements.get("rv-overview") || customElements.define("rv-overview", S);
//#endregion
export { S as RvOverview, b as SNAPSHOT_REFRESH_MS };
