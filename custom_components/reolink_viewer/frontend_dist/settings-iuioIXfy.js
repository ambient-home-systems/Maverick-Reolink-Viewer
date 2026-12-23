import { i as e, n as t, o as n, r } from "./lit-xoJTt6H1.js";
import { A as i, Gt as a, _t as o, at as s, dt as c, it as l, mt as u } from "./live-DCNJaEAH.js";
import { D as d } from "./home-KRSJuPr6.js";
import { i as f, t as p } from "./format-PkS7ugEv.js";
//#region src/catalog.ts
var m = {
	id: "other",
	title: "Other",
	description: "Entities this version of Reolink Viewer does not know yet."
};
function h(e, t, n) {
	if (e && n !== null) return e.entities[t]?.[n];
}
function ee(e, t) {
	let n = t.indexOf(".");
	if (!(n < 0)) return h(e, t.slice(0, n), t.slice(n + 1));
}
function g(e) {
	return [...e?.categories ?? [], m];
}
function _(e, t) {
	if (e?.impact !== "disruptive") return null;
	let n = e.disruptive_when ?? "any", r;
	return r = Array.isArray(n) ? typeof t == "object" && n.includes(t.option) : n === "any" || t === n, r ? e.impact_note ?? "This action can disrupt the camera." : null;
}
function v(e, t) {
	return e.name ?? t?.title ?? e.entity_id;
}
var y = (e) => e.toLowerCase();
function b(e, t, n) {
	let r = y(n).split(/\s+/).filter(Boolean);
	if (!r.length) return !0;
	let i = y([
		e.name ?? "",
		e.entity_id,
		e.sub_device ?? "",
		t?.title ?? "",
		t?.summary ?? "",
		t?.what_it_does ?? ""
	].join(" "));
	return r.every((e) => i.includes(e));
}
//#endregion
//#region src/factory.ts
function x(e, t, n) {
	if (t.state === "unavailable" || t.state === "unknown") return !1;
	if (e === "number") {
		let e = Number(t.state);
		return typeof n == "number" && Number.isFinite(e) && Math.abs(e - n) > 1e-6;
	}
	return t.state !== String(n);
}
function te(e, t, n) {
	if (e === "switch") return n === "on" ? "On" : "Off";
	if (e === "select") return f(String(n));
	let r = t.attributes.unit_of_measurement;
	return typeof r == "string" && r ? `${String(n)} ${r}` : String(n);
}
function ne(e, t, n) {
	switch (e) {
		case "switch": return n === "on" || n === "off" ? {
			value: n === "on",
			action: n
		} : null;
		case "select": {
			let e = Array.isArray(t.attributes.options) ? t.attributes.options.map(String) : [], r = String(n);
			return e.includes(r) ? {
				value: r,
				action: { option: r }
			} : null;
		}
		case "number": {
			if (typeof n != "number") return null;
			let { min: e, max: r } = t.attributes;
			return typeof e == "number" && n < e || typeof r == "number" && n > r ? null : {
				value: n,
				action: "any"
			};
		}
		default: return null;
	}
}
//#endregion
//#region src/services.ts
function S(e, t) {
	switch (e) {
		case "switch":
		case "light":
		case "siren": return {
			domain: e,
			service: t === !0 ? "turn_on" : "turn_off",
			data: {}
		};
		case "number": return {
			domain: e,
			service: "set_value",
			data: { value: t }
		};
		case "select": return {
			domain: e,
			service: "select_option",
			data: { option: t }
		};
		case "time": return {
			domain: e,
			service: "set_value",
			data: { time: t }
		};
		case "button": return {
			domain: e,
			service: "press",
			data: {}
		};
		case "update": return {
			domain: e,
			service: "install",
			data: {}
		};
		default: throw Error(`${e} entities cannot be changed`);
	}
}
function C(e) {
	return {
		domain: "light",
		service: "turn_on",
		data: { brightness_pct: e }
	};
}
//#endregion
//#region src/writes.ts
var w = 1e4, T = class {
	_now;
	_pending = /* @__PURE__ */ new Map();
	constructor(e = () => Date.now()) {
		this._now = e;
	}
	begin(e, t, n) {
		let r = {
			value: t,
			base: n,
			confirmedAt: null
		};
		return this._pending.set(e, r), r;
	}
	confirm(e, t) {
		this._pending.get(e) === t && (t.confirmedAt = this._now());
	}
	fail(e, t) {
		return this._pending.get(e) === t && (this._pending.delete(e), !0);
	}
	isPending(e) {
		return this._pending.get(e)?.confirmedAt === null;
	}
	valueFor(e) {
		return this._pending.get(e)?.value;
	}
	settle(e) {
		let t = !1, n = this._now();
		for (let [r, i] of this._pending) {
			let a = i.confirmedAt !== null && n - i.confirmedAt > 1e4;
			(e[r] !== i.base || a) && (this._pending.delete(r), t = !0);
		}
		return t;
	}
	get size() {
		return this._pending.size;
	}
}, E = [
	"detection",
	"smart_zones",
	"image",
	"lighting",
	"streams",
	"recording",
	"notifications",
	"audio",
	"siren",
	"power"
], D = /* @__PURE__ */ new Set([
	"switch",
	"number",
	"select",
	"light",
	"time"
]), O = {
	"switch.manual_record": "starts a recording now",
	"select.play_quick_reply_message": "plays a message now",
	"light.floodlight": "turns the light on now"
};
function re(e) {
	return e.domain === "text" || /(^|_)(osd|name)(_|$)/.test(e.key ?? "");
}
var k = /* @__PURE__ */ new Set(["unavailable", "unknown"]);
function ie(e) {
	return e.key !== null && e.sub_device === null && e.disabled_by === null && e.entity_category !== "diagnostic" && D.has(e.domain) && E.includes(e.category) && !(`${e.domain}.${e.key}` in O) && !re(e);
}
var A = (e) => `${e.domain}.${e.key ?? ""}`;
function j(e) {
	let t = /* @__PURE__ */ new Map(), n = /* @__PURE__ */ new Set();
	for (let r of e) {
		if (r.key === null || r.sub_device !== null) continue;
		let e = A(r);
		t.has(e) && n.add(e), t.set(e, r);
	}
	for (let e of n) t.delete(e);
	return t;
}
function M(e, t, n) {
	let r = j(e), i = [];
	for (let e of r.values()) {
		if (!ie(e) || !n.has(e.category)) continue;
		let r = t[e.entity_id];
		r && !k.has(r.state) && (e.domain !== "switch" && e.domain !== "light" || ["on", "off"].includes(r.state)) && i.push({
			entity: e,
			value: r.state
		});
	}
	return i;
}
function N(e, t) {
	let n = /* @__PURE__ */ new Map();
	for (let r of M(e, t, new Set(E))) n.set(r.entity.category, (n.get(r.entity.category) ?? 0) + 1);
	return n;
}
function P(e, t) {
	let n = e.attributes[t];
	return typeof n == "number" && Number.isFinite(n) ? n : void 0;
}
var F = (e) => e.length === 5 ? `${e}:00` : e;
function I(e, t, n) {
	return e === "number" ? Number(t) === Number(n) : e === "time" ? F(t) === F(n) : t === n;
}
function L(e, t, n) {
	if (e === "select") {
		let e = n.attributes.options;
		if (Array.isArray(e) && !e.includes(t)) return `It does not offer “${t}”`;
	}
	if (e === "number") {
		let e = Number(t), r = P(n, "min"), i = P(n, "max"), a = P(n, "step");
		if (!Number.isFinite(e)) return "Not a number";
		if (r !== void 0 && e < r || i !== void 0 && e > i) return `It takes ${String(r ?? "…")} to ${String(i ?? "…")}`;
		if (a !== void 0 && a > 0) {
			let t = (e - (r ?? 0)) / a;
			if (Math.abs(t - Math.round(t)) > 1e-6) return `It takes steps of ${String(a)}`;
		}
	}
}
function R(e, t, n) {
	let r = j(t);
	return e.map((e) => {
		let t = r.get(A(e.entity)), i = e.entity.domain, a, o = t ? n[t.entity_id] : void 0;
		if (!t) a = {
			kind: "cannot",
			reason: "This camera has no such setting"
		};
		else if (t.disabled_by !== null) a = {
			kind: "cannot",
			reason: "Turned off in Home Assistant on this camera"
		};
		else if (!o || k.has(o.state)) a = {
			kind: "cannot",
			reason: "Not available now"
		};
		else if (I(i, o.state, e.value)) a = { kind: "same" };
		else {
			let t = L(i, e.value, o);
			a = t ? {
				kind: "cannot",
				reason: t
			} : {
				kind: "change",
				from: o.state
			};
		}
		return {
			setting: e,
			target: t,
			verdict: a
		};
	});
}
function z(e, t) {
	return e === "switch" || e === "light" ? S(e, t === "on") : e === "number" ? S(e, Number(t)) : S(e, t);
}
function B(e, t, n) {
	return n !== void 0 && I(e, n.state, t);
}
function V(e, t) {
	return e === "switch" || e === "light" ? t === "on" ? "on" : "off" : e === "select" ? { option: t } : "any";
}
//#endregion
//#region src/components/copy-settings.ts
function H(e) {
	let t;
	for (let n of e) (!t || n.entities.length > t.entities.length) && (t = n);
	return t;
}
var U = class extends t {
	static properties = {
		hass: { attribute: !1 },
		source: { attribute: !1 },
		sourceId: { attribute: !1 },
		sourceName: { attribute: !1 },
		sourceModel: { attribute: !1 },
		cameras: { attribute: !1 },
		catalog: { attribute: !1 },
		_stage: { state: !0 },
		_categories: { state: !0 },
		_targets: { state: !0 },
		_plans: { state: !0 },
		_sent: { state: !0 }
	};
	_settleTimer;
	constructor() {
		super(), this.sourceId = "", this.sourceName = "", this.sourceModel = null, this.cameras = [], this._stage = "choose", this._categories = /* @__PURE__ */ new Set(), this._targets = /* @__PURE__ */ new Set(), this._sent = /* @__PURE__ */ new Map();
	}
	connectedCallback() {
		super.connectedCallback(), document.addEventListener("keydown", this._onKey);
	}
	disconnectedCallback() {
		super.disconnectedCallback(), document.removeEventListener("keydown", this._onKey), clearTimeout(this._settleTimer);
	}
	firstUpdated() {
		this.renderRoot.querySelector("h2")?.focus();
	}
	_onKey = (e) => {
		e.key === "Escape" && this._stage !== "applying" && this._close();
	};
	_close() {
		this.dispatchEvent(new CustomEvent("rv-close", {
			bubbles: !0,
			composed: !0
		}));
	}
	get _otherCameras() {
		let e = (e) => this.sourceModel !== null && e.model === this.sourceModel ? 0 : 1;
		return this.cameras.filter((e) => e.id !== this.sourceId && e.connections.length > 0).sort((t, n) => e(t) - e(n) || (t.name ?? "").localeCompare(n.name ?? ""));
	}
	_label(e) {
		let t = h(this.catalog, e.domain, e.key);
		return t?.title ?? v(e, t);
	}
	_value(e, t) {
		if (e.domain === "switch" || e.domain === "light") return t === "on" ? "On" : "Off";
		if (e.domain === "select") return f(t);
		if (e.domain === "time") return t.slice(0, 5);
		let n = this.hass?.states[e.entity_id]?.attributes.unit_of_measurement;
		return typeof n == "string" && n ? `${t} ${n}` : t;
	}
	async _preview() {
		let e = this.hass, t = this.source;
		if (!e || !t) return;
		this._stage = "preview", this._plans = void 0;
		let n = M(t.entities, e.states, this._categories), r = this._otherCameras.filter((e) => this._targets.has(e.id));
		this._plans = await Promise.all(r.map(async (t) => {
			try {
				let r = H((await u(e, t.id)).connections);
				return {
					camera: t,
					items: R(n, r?.entities ?? [], this.hass?.states ?? e.states)
				};
			} catch (e) {
				return {
					camera: t,
					items: [],
					error: a(e).message
				};
			}
		}));
	}
	async _apply() {
		let e = this.hass, t = this._plans;
		if (e && t) {
			this._stage = "applying";
			for (let n of t) for (let t of n.items) {
				if (t.verdict.kind !== "change" || !t.target) continue;
				let n = z(t.target.domain, t.setting.value), r;
				try {
					await e.callService(n.domain, n.service, n.data, { entity_id: t.target.entity_id }, !1), r = { at: performance.now() };
				} catch (e) {
					r = { refused: a(e).message };
				}
				this._sent = new Map([...this._sent, [t.target.entity_id, r]]);
			}
			this._stage = "done", this._settleTimer = setTimeout(() => {
				this.requestUpdate();
			}, w + 100);
		}
	}
	render() {
		return e`<div class="scrim">
      <div class="dialog card" role="dialog" aria-modal="true" aria-labelledby="copy-title">
        <h2 id="copy-title" tabindex="-1">Copy settings from ${this.sourceName}</h2>
        ${this._stage === "choose" ? this._renderChoose() : this._renderPlans()}
      </div>
    </div>`;
	}
	_renderChoose() {
		let t = this.hass && this.source ? N(this.source.entities, this.hass.states) : /* @__PURE__ */ new Map(), n = g(this.catalog).filter((e) => E.includes(e.id) && t.get(e.id)), i = this._otherCameras, a = (e, t, n) => {
			let r = new Set(e);
			return n ? r.add(t) : r.delete(t), r;
		};
		return e`
      <p class="muted small">Choose what to copy, and to which cameras. Nothing changes until you have seen what will.</p>
      <fieldset>
        <legend>What</legend>
        ${n.length ? n.map((n) => e`<label class="choice">
                <input
                  type="checkbox"
                  .checked=${this._categories.has(n.id)}
                  @change=${(e) => {
			this._categories = a(this._categories, n.id, e.target.checked);
		}}
                />
                <span>${n.title} <span class="muted">${t.get(n.id)}</span></span>
              </label>`) : e`<p class="muted small">This camera has no settings that can be copied.</p>`}
      </fieldset>
      <fieldset>
        <legend>To</legend>
        ${i.length ? i.map((t) => e`<label class="choice">
                <input
                  type="checkbox"
                  .checked=${this._targets.has(t.id)}
                  @change=${(e) => {
			this._targets = a(this._targets, t.id, e.target.checked);
		}}
                />
                <span
                  >${t.name ?? t.id}
                  ${t.model ? e`<span class="muted small">${t.model}</span>` : r}
                  ${this.sourceModel !== null && t.model === this.sourceModel ? e`<span class="badge">Same model</span>` : r}</span
                >
              </label>`) : e`<p class="muted small">There is no other camera to copy to.</p>`}
      </fieldset>
      <p class="muted small">
        Never copied: the camera's name and on-screen text, and its pan, tilt and zoom, privacy and system settings.
      </p>
      <div class="actions">
        <button @click=${() => {
			this._close();
		}}>Cancel</button>
        <button
          class="primary"
          ?disabled=${!this._categories.size || !this._targets.size}
          @click=${() => void this._preview()}
        >
          Preview
        </button>
      </div>
    `;
	}
	_renderPlans() {
		let t = this._plans;
		if (!t) return e`<p class="muted" role="status">Reading the other cameras' settings…</p>`;
		let n = t.reduce((e, t) => e + t.items.filter((e) => e.verdict.kind === "change").length, 0), r = this._stage;
		return e`
      ${r === "preview" ? e`<p class="muted small">
            ${n ? `${String(n)} ${n === 1 ? "setting changes" : "settings change"}, each through Home Assistant, one at a time.` : "Nothing to change: these cameras already have these settings, or cannot take them."}
          </p>` : this._renderSummary(t)}
      <div class="plans">${t.map((e) => this._renderPlan(e))}</div>
      <div class="actions">
        ${r === "preview" ? e`<button @click=${() => {
			this._stage = "choose";
		}}>Back</button>
              <button class="primary" ?disabled=${!n} @click=${() => void this._apply()}>
                ${n ? `Copy ${String(n)} ${n === 1 ? "change" : "changes"}` : "Nothing to copy"}
              </button>` : e`<button class="primary" ?disabled=${r === "applying"} @click=${() => {
			this._close();
		}}>Done</button>`}
      </div>
    `;
	}
	_renderSummary(t) {
		let n = 0, r = 0, i = 0;
		for (let e of t) for (let t of e.items) {
			if (t.verdict.kind !== "change" || !t.target) continue;
			let e = this._status(t);
			e.kind === "changed" ? n += 1 : e.kind === "refused" || e.kind === "unchanged" ? r += 1 : i += 1;
		}
		let a = [`${String(n)} changed`];
		return r && a.push(`${String(r)} not`), i && a.push(`${String(i)} waiting for the camera`), e`<p class="small" role="status">${this._stage === "applying" ? "Copying… " : ""}${a.join(", ")}.</p>`;
	}
	_status(e) {
		let t = e.target;
		if (!t) return { kind: "pending" };
		let n = this._sent.get(t.entity_id);
		if (!n) return { kind: this._stage === "applying" ? "sending" : "pending" };
		if ("refused" in n) return {
			kind: "refused",
			reason: n.refused
		};
		let r = this.hass?.states[t.entity_id];
		return B(t.domain, e.setting.value, r) ? { kind: "changed" } : performance.now() - n.at < 1e4 ? { kind: "sending" } : {
			kind: "unchanged",
			shows: r ? this._value(t, r.state) : "nothing"
		};
	}
	_renderPlan(t) {
		let n = t.items.filter((e) => e.verdict.kind === "change"), i = t.items.filter((e) => e.verdict.kind === "same").length, a = t.items.filter((e) => e.verdict.kind === "cannot"), o = this.sourceModel !== null && t.camera.model === this.sourceModel;
		return e`<section class="plan">
      <h3>
        ${t.camera.name ?? t.camera.id}
        ${o ? e`<span class="badge">Same model</span>` : r}
      </h3>
      ${t.error ? e`<p class="small fault">Its settings could not be read: ${t.error}</p>` : e`
            ${n.length ? e`<ul class="changes">
                  ${n.map((e) => this._renderChange(e))}
                </ul>` : r}
            ${i ? e`<p class="muted small">${i} already the same.</p>` : r}
            ${a.length ? e`<p class="small cannot-head">Cannot take</p>
                  <ul class="cannot">
                    ${a.map((t) => e`<li class="small">
                        ${this._label(t.setting.entity)}:
                        <span class="muted">${t.verdict.kind === "cannot" ? t.verdict.reason : ""}</span>
                      </li>`)}
                  </ul>` : r}
          `}
    </section>`;
	}
	_renderChange(t) {
		let n = t.setting.entity, i = t.verdict.kind === "change" ? t.verdict.from : "", a = _(h(this.catalog, n.domain, n.key), V(n.domain, t.setting.value)), o = this._stage === "preview" ? void 0 : this._status(t);
		return e`<li data-entity-id=${t.target?.entity_id ?? ""}>
      <span class="what">${this._label(n)}</span>
      <span class="values">
        <span class="muted">${this._value(n, i)}</span> ${l("arrow", "to")} <strong>${this._value(n, t.setting.value)}</strong>
      </span>
      ${o ? e`<span class="status ${o.kind}">${W(o)}</span>` : r}
      ${a ? e`<span class="warning small">${a}</span>` : r}
    </li>`;
	}
	static styles = [i, n`
      .scrim {
        position: fixed;
        inset: 0;
        z-index: 10;
        display: flex;
        align-items: center;
        justify-content: center;
        background: rgba(17, 20, 24, 0.55);
      }
      .dialog {
        width: min(640px, calc(100vw - 32px));
        max-height: calc(100vh - 32px);
        overflow: auto;
        margin: 16px;
        padding: 20px 22px;
        background: var(--rv-ground);
        box-shadow: 0 12px 40px rgba(0, 0, 0, 0.35);
      }
      h2 {
        margin: 0 0 6px;
        font-family: var(--rv-font-cond);
        font-size: 22px;
        font-weight: 600;
      }
      h2:focus {
        outline: none;
      }
      fieldset {
        margin: 12px 0 0;
        padding: 0;
        border: 0;
      }
      legend {
        margin-bottom: 4px;
        font-weight: 600;
      }
      .choice {
        display: flex;
        align-items: center;
        gap: 10px;
        min-height: 36px;
      }
      .choice input {
        width: 18px;
        height: 18px;
        margin: 0;
      }
      .badge {
        margin-left: 6px;
      }
      .plans {
        display: grid;
        gap: 14px;
        margin-top: 10px;
      }
      h3 {
        margin: 0 0 6px;
        font-size: 17px;
      }
      ul {
        margin: 0;
        padding: 0;
        list-style: none;
      }
      .changes li {
        display: grid;
        grid-template-columns: minmax(0, 1fr) auto;
        gap: 2px 12px;
        padding: 6px 0;
        border-top: 1px solid var(--rv-rule);
      }
      .changes .status,
      .changes .warning {
        grid-column: 1 / -1;
      }
      .status.changed {
        color: var(--rv-good, inherit);
      }
      .status.refused,
      .status.unchanged,
      .fault {
        color: var(--rv-fault);
      }
      .warning {
        color: var(--rv-muted);
      }
      .cannot-head {
        margin: 8px 0 2px;
        font-weight: 600;
      }
      .actions {
        display: flex;
        justify-content: flex-end;
        gap: 8px;
        margin-top: 16px;
      }
    `];
};
function W(e) {
	switch (e.kind) {
		case "pending": return "Not sent";
		case "sending": return "Sending…";
		case "changed": return "Changed";
		case "refused": return `Refused: ${e.reason}`;
		case "unchanged": return `Sent, but it still shows ${e.shows}`;
	}
}
customElements.get("rv-copy-settings") || customElements.define("rv-copy-settings", U);
//#endregion
//#region src/components/settings.ts
var G = 860, K = "image", q = 1, J = class extends t {
	static properties = {
		hass: { attribute: !1 },
		device: { attribute: !1 },
		catalog: { attribute: !1 },
		cameras: { attribute: !1 },
		live: { attribute: !1 },
		_wide: { state: !0 },
		_connection: { state: !0 },
		_copying: { state: !0 },
		_search: { state: !0 },
		_showDisabled: { state: !0 },
		_open: { state: !0 },
		_confirm: { state: !0 },
		_enabling: { state: !0 },
		_factory: { state: !0 },
		_onlyChanged: { state: !0 }
	};
	writes = new T();
	renderMs;
	_created = performance.now();
	_resize;
	_settleTimer;
	_factoryFor;
	constructor() {
		super(), this._search = "", this.cameras = [], this.live = !1, this._wide = !1, this._copying = !1, this._showDisabled = !1, this._onlyChanged = !1, this._open = /* @__PURE__ */ new Set(), this._enabling = /* @__PURE__ */ new Set();
	}
	connectedCallback() {
		super.connectedCallback(), typeof ResizeObserver < "u" && (this._resize = new ResizeObserver((e) => {
			this._wide = (e.at(-1)?.contentRect.width ?? 0) >= G;
		}), this._resize.observe(this));
	}
	disconnectedCallback() {
		super.disconnectedCallback(), this._resize?.disconnect(), clearTimeout(this._settleTimer), this._confirm?.resolve(!1), this._confirm = void 0;
	}
	willUpdate(e) {
		e.has("hass") && this.hass && this.writes.settle(this.hass.states);
		let t = this.device?.node.kind === "camera" ? this.connection?.device_id : void 0;
		this.hass && t !== void 0 && t !== this._factoryFor && (this._factoryFor = t, this._factory = void 0, this._loadFactory(this.hass, t));
	}
	async _loadFactory(e, t) {
		let n;
		try {
			n = await o(e, t);
		} catch (e) {
			console.debug("Reolink Viewer: no factory values", e);
		}
		this._factoryFor === t && (this._factory = n ?? void 0);
	}
	_changedFrom(e) {
		let t = this._factory?.values[e.entity_id], n = this.hass?.states[e.entity_id];
		if (t !== void 0 && n && e.disabled_by === null) return x(e.domain, n, t) ? t : void 0;
	}
	firstUpdated() {
		this.renderMs = performance.now() - this._created, this.dataset.renderMs = this.renderMs.toFixed(1);
	}
	get connection() {
		let e = this.device?.connections ?? [];
		if (this._connection !== void 0) return e[this._connection];
		let t;
		for (let n of e) (!t || n.entities.length > t.entities.length) && (t = n);
		return t;
	}
	_rows(e) {
		let t = /* @__PURE__ */ new Map();
		for (let n of e.entities) {
			if (n.disabled_by !== null && !this._showDisabled) continue;
			let e = h(this.catalog, n.domain, n.key);
			if (!b(n, e, this._search) || this._onlyChanged && this._changedFrom(n) === void 0) continue;
			let r = t.get(n.category) ?? [];
			r.push({
				entity: n,
				entry: e,
				label: v(n, e)
			}), t.set(n.category, r);
		}
		for (let e of t.values()) e.sort((e, t) => e.label.localeCompare(t.label));
		return t;
	}
	render() {
		let t = this.connection;
		if (!this.device || !t) return e`<p class="muted">No settings.</p>`;
		let n = this._rows(t), i = t.entities.filter((e) => e.disabled_by !== null).length, a = t.entities.filter((e) => this._changedFrom(e) !== void 0).length, o = g(this.catalog).filter((e) => n.has(e.id)), s = this._renderPicture(), c = this._wide && (s !== r || o.length > 1);
		return e`
      <div class="toolbar">
        <input
          class="search"
          type="search"
          placeholder="Search settings"
          aria-label="Search settings"
          .value=${this._search}
          @input=${(e) => {
			this._search = e.target.value;
		}}
        />
        ${i || this._showDisabled ? e`<label class="small">
          <input
            type="checkbox"
            .checked=${this._showDisabled}
            @change=${(e) => {
			this._showDisabled = e.target.checked;
		}}
          />
          Show turned-off settings (${i})
        </label>` : r}
        ${a || this._onlyChanged ? e`<label class="small">
              <input
                type="checkbox"
                .checked=${this._onlyChanged}
                @change=${(e) => {
			this._onlyChanged = e.target.checked;
		}}
              />
              Only changed from factory (${a})
            </label>` : r}
        ${this._factory?.skipped ? e`<span class="small muted">Factory values not asked: ${this._factory.skipped}.</span>` : r}
        ${this._canCopy() ? e`<button class="copy" @click=${() => {
			this._copying = !0;
		}}>Copy to…</button>` : r}
      </div>
      ${this._renderConnections()}
      ${this._showDisabled ? e`<p class="banner info small">
            Home Assistant creates some Reolink entities disabled.
            ${this.hass?.user?.is_admin ? "Enabling one makes Home Assistant reload the Reolink integration entry for this device after about 30 seconds; its entities are briefly unavailable and the new one appears then." : "An administrator can enable them."}
          </p>` : r}
      <div class="body ${c ? "wide" : ""}">
        <div class="groups">
      ${o.length ? o.map((t) => e`<section class="category" id=${`group-${t.id}`} tabindex="-1">
              <h2>${t.title}</h2>
              <p class="muted small">${t.description}</p>
              ${!c && t.id === K ? s : r}
              <ul class="rows">
                ${(n.get(t.id) ?? []).map((e) => this._renderRow(e))}
              </ul>
            </section>`) : e`<p class="muted">
            ${this._onlyChanged && !this._search ? "No setting differs from factory." : `No settings match “${this._search}”.`}
          </p>`}
        </div>
        ${c ? e`<aside>
              ${s}
              ${o.length > 1 ? e`<nav aria-label="Groups of settings">
                    ${o.map((t) => e`<button class="text" @click=${() => {
			this._goTo(t.id);
		}}>${t.title}<span class="n" aria-hidden="true">${n.get(t.id)?.length ?? 0}</span></button>`)}
                  </nav>` : r}
            </aside>` : r}
      </div>
      ${this._renderConfirm()}
      ${this._copying && this.device.node.kind === "camera" ? e`<rv-copy-settings
            .hass=${this.hass}
            .source=${t}
            .sourceId=${this.device.node.id}
            .sourceName=${this.device.node.name ?? "this camera"}
            .sourceModel=${this.device.node.model}
            .cameras=${this.cameras}
            .catalog=${this.catalog}
            @rv-close=${() => {
			this._copying = !1;
		}}
          ></rv-copy-settings>` : r}
    `;
	}
	_renderPicture() {
		let t = this.device?.node;
		return !this.live || t?.kind !== "camera" ? r : e`<div class="picture"><rv-live-camera .hass=${this.hass} .deviceId=${t.id} .bare=${!0}></rv-live-camera></div>`;
	}
	_goTo(e) {
		let t = this.renderRoot.querySelector(`#group-${e}`);
		if (!t) return;
		let n = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
		t.scrollIntoView({
			block: "start",
			behavior: n ? "auto" : "smooth"
		}), t.focus({ preventScroll: !0 });
	}
	_canCopy() {
		let e = this.device?.node;
		return e?.kind === "camera" && this.cameras.some((t) => t.id !== e.id && t.connections.length > 0);
	}
	_renderConnections() {
		let t = this.device?.connections ?? [];
		if (t.length < 2) return r;
		let n = this.connection;
		return e`<div class="connections" role="radiogroup" aria-label="Settings through">
      <span class="small muted">Settings through</span>
      ${t.map((t, r) => e`<button
          role="radio"
          aria-checked=${t === n ? "true" : "false"}
          class=${t === n ? "primary" : ""}
          @click=${() => {
			this._connection = r;
		}}
        >
          ${p(t)} · ${t.entities.length} settings
        </button>`)}
      <span class="small muted">
        Both connections reach the same camera; a change made through either applies to it.
      </span>
    </div>`;
	}
	_renderRow(t) {
		let { entity: n, entry: i, label: a } = t, o = this._open.has(n.entity_id);
		return e`<li class="row" data-entity-id=${n.entity_id}>
      <div class="info">
        <div class="label">
          <span class="name">${a}${i ? e`<button
                class="about"
                title="About this setting"
                aria-label=${`About this setting: ${a}`}
                aria-expanded=${o ? "true" : "false"}
                @click=${() => {
			this._setOpen(n.entity_id, !o);
		}}
              >${s("info")}</button>` : r}</span>
          ${n.sub_device ? e`<span class="badge">${n.sub_device}</span>` : r}
          ${n.disabled_by === null ? r : e`<span class="badge">Turned off</span>`}
          ${n.hidden_by === null ? r : e`<span class="badge">Hidden</span>`}
          ${n.entity_category === "diagnostic" ? e`<span class="badge">Read only</span>` : r}
          ${i?.impact === "disruptive" ? e`<span class="badge caution" title=${i.impact_note ?? ""}>Asks first</span>` : r}
        </div>
        ${i ? e`<div class="muted small">${i.summary}</div>` : r}
        ${this._renderFactory(n, a)}
      </div>
      <div class="control">${this._renderControl(n, a)}</div>
      ${i && o ? this._renderAbout(i) : r}
    </li>`;
	}
	_renderFactory(t, n) {
		let i = this._changedFrom(t), a = this.hass?.states[t.entity_id];
		if (i === void 0 || !a) return r;
		let o = ne(t.domain, a, i);
		return e`<div class="factory small">
      <span class="badge">Changed from factory</span>
      <span class="muted">Factory value: ${te(t.domain, a, i)}</span>
      ${o ? e`<button
            class="link"
            aria-label=${`Back to factory: ${n}`}
            ?disabled=${this.writes.isPending(t.entity_id)}
            @click=${() => void this._write(t, n, o.value, o.action)}
          >
            Back to factory
          </button>` : r}
    </div>`;
	}
	_setOpen(e, t) {
		if (this._open.has(e) === t) return;
		let n = new Set(this._open);
		t ? n.add(e) : n.delete(e), this._open = n;
	}
	_renderAbout(t) {
		let n = t.related.map((e) => ee(this.catalog, e)?.title).filter((e) => e !== void 0);
		return e`<div class="about-body small">
      ${t.verification === "unverified" ? e`<p class="unverified">
            <span class="badge warning">unverified</span> Reolink does not document exactly what
            this does; the text says only what is known.
          </p>` : r}
      <p>${t.what_it_does}</p>
      ${t.tradeoffs ? e`<p><strong>Trade-offs:</strong> ${t.tradeoffs}</p>` : r}
      ${t.impact === "disruptive" ? e`<p><strong>Impact:</strong> ${t.impact_note}</p>` : r}
      <p><strong>Requires:</strong> ${t.requires}</p>
      ${t.notes ? e`<p>${t.notes}</p>` : r}
      ${n.length ? e`<p><strong>Related:</strong> ${n.join(", ")}</p>` : r}
      <p>
        <strong>Sources:</strong>
        ${t.sources.map((t, n) => e`${n ? ", " : ""}<a href=${t.url} target="_blank" rel="noreferrer"
              >${t.title}</a
            >`)}
      </p>
    </div>`;
	}
	_renderControl(t, n) {
		if (t.disabled_by !== null) {
			if (!this.hass?.user?.is_admin) return e`<span class="muted small">Disabled</span>`;
			let r = this._enabling.has(t.entity_id);
			return e`<button ?disabled=${r} @click=${() => void this._enable(t, n)}>
        ${r ? "Enabling…" : "Enable"}
      </button>`;
		}
		let r = this.hass?.states[t.entity_id];
		if (!r) return e`<span class="muted small">Not loaded yet</span>`;
		let i = t.entity_id, a = this.writes.isPending(i), o = this.writes.valueFor(i), s = r.state === "unavailable" || a;
		switch (t.domain) {
			case "switch":
			case "siren": return this._toggle(t, n, o ?? r.state === "on", s && !a);
			case "light": return this._light(t, n, r, o, s && !a);
			case "number": return this._number(t, n, r, o, s);
			case "select": return this._select(t, n, r, o, s);
			case "time": return e`<input
          type="time"
          step="1"
          aria-label=${n}
          .value=${String(o ?? (/^\d\d:\d\d/.test(r.state) ? r.state : ""))}
          ?disabled=${s}
          @change=${(e) => {
				let r = e.target.value;
				r && this._write(t, n, r, "any");
			}}
        />`;
			case "button": return e`<button
          ?disabled=${s}
          @click=${() => void this._write(t, n, "press", "any")}
        >
          ${a ? "Working…" : n}
        </button>`;
			case "update": return this._update(t, n, r, a);
			default: return e`<span class="value">${$(r, t.domain)}</span>`;
		}
	}
	_toggle(t, n, r, i) {
		let a = r === !0;
		return e`<button
      class="toggle ${a ? "on" : ""}"
      role="switch"
      aria-label=${n}
      aria-checked=${a ? "true" : "false"}
      ?disabled=${i}
      @click=${() => void this._write(t, n, !a, a ? "off" : "on")}
    >
      <span class="knob"></span>
    </button>`;
	}
	_light(t, n, i, a, o) {
		let s = i.attributes.supported_color_modes, c = Array.isArray(s) && s.some((e) => e !== "onoff"), l = i.attributes.brightness, u = typeof l == "number" ? Math.round(l / 255 * 100) : 0, d = typeof a == "boolean" ? a : i.state === "on";
		return e`<span class="light">
      ${c && d ? e`<input
            type="range"
            min="1"
            max="100"
            aria-label="${n} brightness"
            style=${X(typeof a == "number" ? a : u, 1, 100)}
            .value=${String(typeof a == "number" ? a : u)}
            ?disabled=${o}
            @input=${(e) => {
			Z(e.target, 1, 100);
		}}
            @change=${(e) => {
			let r = Number(e.target.value);
			this._write(t, n, r, "on", C(r));
		}}
          />` : r}
      ${this._toggle(t, n, d, o)}
    </span>`;
	}
	_number(t, n, i, a, o) {
		let s = i.attributes, c = Q(s.min, 0), l = Q(s.max, 100), u = Q(s.step, 1), d = typeof s.unit_of_measurement == "string" ? s.unit_of_measurement : "", f = Number(i.state), p = typeof a == "number" ? a : f, m = Number.isFinite(p) ? String(p) : "", h = (e) => {
			let r = e.target, i = Number(r.value);
			r.value === "" || !Number.isFinite(i) || i < c || i > l ? r.value = m : i !== p && this._write(t, n, i, "any");
		};
		return e`<span class="number">
      ${s.mode === "box" ? r : e`<input
            type="range"
            min=${c}
            max=${l}
            step=${u}
            aria-label=${n}
            style=${X(p, c, l)}
            .value=${m}
            ?disabled=${o}
            @input=${(e) => {
			Z(e.target, c, l);
			let t = e.target.nextElementSibling;
			t && (t.value = e.target.value);
		}}
            @change=${h}
          />`}
      <input
        class="box"
        type="number"
        min=${c}
        max=${l}
        step=${u}
        aria-label="${n} value"
        .value=${m}
        ?disabled=${o}
        @change=${h}
      />
      ${d ? e`<span class="unit muted small">${d}</span>` : r}
    </span>`;
	}
	_select(t, n, i, a, o) {
		let s = Array.isArray(i.attributes.options) ? i.attributes.options.map(String) : [], c = typeof a == "string" ? a : i.state;
		return e`<select
      aria-label=${n}
      ?disabled=${o}
      @change=${(e) => {
			let r = e.target, i = r.value;
			r.value = c, this._write(t, n, i, { option: i });
		}}
    >
      ${s.includes(c) ? r : e`<option value="" selected>—</option>`}
      ${s.map((t) => e`<option value=${t} ?selected=${t === c}>${f(t)}</option>`)}
    </select>`;
	}
	_update(t, n, i, a) {
		let o = i.attributes, s = typeof o.installed_version == "string" ? o.installed_version : "?", c = typeof o.latest_version == "string" ? o.latest_version : null, u = typeof o.supported_features == "number" ? o.supported_features : 0, d = o.in_progress === !0 || a, f = i.state === "on" && (u & q) !== 0;
		return e`<span class="update small">
      <span>
        ${s}${c && c !== s ? e` ${l("arrow", "to")} <strong>${c}</strong>` : r}
        ${i.state === "off" ? e`<span class="muted">(up to date)</span>` : r}
      </span>
      ${f || d ? e`<button
            ?disabled=${d}
            @click=${() => void this._write(t, n, "install", "any")}
          >
            ${d ? "Installing…" : "Install"}
          </button>` : r}
    </span>`;
	}
	async _write(e, t, n, r, i) {
		let o = this.hass;
		if (!o) return;
		let s = _(h(this.catalog, e.domain, e.key), r);
		if (s !== null && !await this.confirm(t, s)) return;
		let c = i ?? S(e.domain, e.domain === "button" ? "press" : e.domain === "update" ? "install" : n), l = e.entity_id, u = this.writes.begin(l, n, o.states[l]);
		this.requestUpdate();
		try {
			await o.callService(c.domain, c.service, c.data, { entity_id: l }, !1), this.writes.confirm(l, u), this._scheduleSettle();
		} catch (e) {
			this.writes.fail(l, u) && d(this, `Could not change ${t}: ${a(e).message}`, "error");
		}
		this.requestUpdate();
	}
	_scheduleSettle() {
		clearTimeout(this._settleTimer), this._settleTimer = setTimeout(() => {
			this.hass && this.writes.settle(this.hass.states) && this.requestUpdate(), this.writes.size && this._scheduleSettle();
		}, w + 100);
	}
	confirm(e, t) {
		return this._confirm?.resolve(!1), new Promise((n) => {
			this._confirm = {
				title: e,
				message: t,
				resolve: (e) => {
					this._confirm = void 0, n(e);
				}
			};
		});
	}
	_renderConfirm() {
		let t = this._confirm;
		return t ? e`<div class="scrim" @click=${() => {
			t.resolve(!1);
		}}>
      <div
        class="dialog card"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
        @click=${(e) => {
			e.stopPropagation();
		}}
      >
        <h2 id="confirm-title">${t.title}</h2>
        <p>${t.message}</p>
        <p class="muted small">Do you want to continue?</p>
        <div class="actions">
          <button @click=${() => {
			t.resolve(!1);
		}}>Cancel</button>
          <button class="danger" @click=${() => {
			t.resolve(!0);
		}}>Continue</button>
        </div>
      </div>
    </div>` : r;
	}
	async _enable(e, t) {
		let n = this.hass;
		if (n) {
			this._enabling = /* @__PURE__ */ new Set([...this._enabling, e.entity_id]);
			try {
				let r = (await c(n, e.entity_id)).reload_delay;
				d(this, `${t} enabled. Home Assistant reloads the Reolink entry${r ? ` in about ${r} seconds` : ""}; the entity becomes available after that.`), this.dispatchEvent(new CustomEvent("rv-entity-enabled", {
					bubbles: !0,
					composed: !0
				}));
			} catch (e) {
				d(this, `Could not enable ${t}: ${a(e).message}`, "error");
			} finally {
				let t = new Set(this._enabling);
				t.delete(e.entity_id), this._enabling = t;
			}
		}
	}
	static styles = [i, n`
      :host {
        display: flex;
        flex-direction: column;
        gap: 12px;
      }
      .toolbar {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 12px;
      }
      .search {
        flex: 1;
        min-width: 180px;
        padding: 8px 10px;
      }
      .connections {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 8px;
      }
      .connections button {
        min-height: 34px;
        padding: 0 12px;
        border: 1px solid var(--rv-rule);
        font-size: 15px;
      }
      .connections button[aria-checked="true"],
      .connections button[aria-checked="true"]:hover {
        background: var(--rv-text);
        border-color: var(--rv-text);
        color: var(--rv-ground);
      }
      .category {
        margin-top: 16px;
        padding-top: 14px;
        border-top: 2px solid var(--rv-rule-strong);
      }
      .category h2 {
        margin: 0 0 2px;
        font-family: var(--rv-font-cond);
        font-size: 22px;
        font-weight: 600;
      }
      .category > p {
        margin: 0;
      }
      ul.rows {
        list-style: none;
        margin: 10px 0 0;
        padding: 0;
      }
      .row {
        display: grid;
        grid-template-columns: minmax(0, 1fr) auto;
        gap: 4px 16px;
        align-items: center;
        padding: 10px 0;
        border-top: 1px solid var(--rv-rule);
      }
      .label {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
        align-items: center;
        font-size: 17px;
        font-weight: 500;
      }
      .control {
        justify-self: end;
      }
      .factory {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 4px 8px;
        margin-top: 4px;
      }
      .factory button {
        min-height: 28px;
      }
      .label .name {
        display: inline-flex;
        align-items: center;
      }
      /* What a setting does, in full: an (i) by its name. */
      .about {
        display: grid;
        place-items: center;
        width: 32px;
        height: 28px;
        min-height: 0;
        margin: -4px 0;
        padding: 0;
        border: 0;
        background: transparent;
        color: var(--rv-muted);
      }
      .about svg {
        width: 17px;
        height: 17px;
      }
      .about[aria-expanded="true"] {
        color: var(--rv-action);
      }
      .about-body {
        grid-column: 1 / -1;
        max-width: 72ch;
        margin: 4px 0 6px;
        padding-left: 14px;
        border-left: 3px solid var(--rv-rule);
      }
      /* The picture and the groups stay in sight while the settings scroll. */
      .body.wide {
        display: grid;
        grid-template-columns: minmax(0, 1fr) 340px;
        column-gap: 32px;
        align-items: start;
      }
      aside {
        position: sticky;
        top: 14px;
        margin-top: 16px;
      }
      nav {
        display: flex;
        flex-direction: column;
        margin-top: 12px;
      }
      nav button {
        justify-content: space-between;
        display: flex;
        align-items: center;
        min-height: 32px;
        padding: 0 4px;
        border-bottom: 1px solid var(--rv-rule);
        border-radius: 0;
        text-align: left;
      }
      nav .n {
        color: var(--rv-muted);
        font-family: var(--rv-font-cond);
        font-weight: 600;
      }
      .groups > :first-child {
        margin-top: 16px;
      }
      .category:focus {
        outline: none;
      }
      /* On a phone the picture stays over the settings that change it. */
      .category .picture {
        position: sticky;
        top: 0;
        z-index: 1;
        max-width: 420px;
        margin: 10px 0 0;
      }
      /* Too short for both: the picture scrolls away. */
      @media (max-height: 600px) {
        .category .picture,
        aside {
          position: static;
        }
      }
      .about-body p {
        margin: 6px 0;
      }
      .number,
      .light,
      .update {
        display: inline-flex;
        align-items: center;
        gap: 8px;
      }
      /* A slider: a square knob on a ruled track, the action colour up to it. */
      input[type="range"] {
        appearance: none;
        width: 160px;
        height: 28px;
        padding: 0;
        border: none;
        background: transparent;
        cursor: var(--rv-pointer, pointer);
        --track: linear-gradient(var(--rv-action), var(--rv-action)) 0 / calc(5px + (100% - 10px) * var(--fill, 0)) 100%
          no-repeat var(--rv-muted);
      }
      input[type="range"]:disabled {
        cursor: default;
      }
      input[type="range"]::-webkit-slider-runnable-track {
        height: 2px;
        background: var(--track);
      }
      input[type="range"]::-moz-range-track {
        height: 2px;
        background: var(--track);
      }
      input[type="range"]::-webkit-slider-thumb {
        appearance: none;
        width: 10px;
        height: 20px;
        margin-top: -9px;
        border: none;
        border-radius: 1px;
        background: var(--rv-action);
      }
      input[type="range"]::-moz-range-thumb {
        width: 10px;
        height: 20px;
        border: none;
        border-radius: 1px;
        background: var(--rv-action);
      }
      @media (forced-colors: active) {
        input[type="range"],
        input[type="range"]::-webkit-slider-thumb {
          appearance: auto;
        }
      }
      .box {
        width: 72px;
      }
      /* A switch: a square knob on a rail, the action colour when on. */
      .toggle {
        position: relative;
        width: 46px;
        min-height: 0;
        height: 26px;
        padding: 0;
        border-radius: 2px;
        border: 1px solid var(--rv-rule-strong);
        background: transparent;
      }
      .toggle:hover:not(:disabled) {
        background: var(--rv-ground-2);
      }
      .toggle .knob {
        position: absolute;
        top: 3px;
        left: 3px;
        width: 18px;
        height: 18px;
        border-radius: 1px;
        background: var(--rv-muted);
        transition: left 0.15s cubic-bezier(0.16, 1, 0.3, 1);
      }
      .toggle.on,
      .toggle.on:hover:not(:disabled) {
        border-color: var(--rv-action);
        background: var(--rv-action);
      }
      .toggle.on .knob {
        left: 23px;
        background: var(--rv-on-action);
      }
      .value {
        font-size: 15px;
      }
      .scrim {
        position: fixed;
        inset: 0;
        z-index: 10;
        display: flex;
        align-items: center;
        justify-content: center;
        background: rgba(17, 20, 24, 0.55);
      }
      .dialog {
        max-width: 440px;
        margin: 16px;
        padding: 20px 22px;
        border-top: 6px solid var(--rv-fault);
        background: var(--rv-ground);
        box-shadow: 0 12px 40px rgba(0, 0, 0, 0.35);
      }
      .dialog h2 {
        font-family: var(--rv-font-cond);
        font-size: 22px;
      }
      .actions {
        display: flex;
        justify-content: flex-end;
        gap: 8px;
      }
      @media (max-width: 600px) {
        .row {
          grid-template-columns: 1fr;
        }
        .control {
          justify-self: start;
        }
        .number input[type="range"] {
          width: 120px;
        }
      }
      @media (prefers-reduced-motion: reduce) {
        .toggle .knob {
          transition: none;
        }
      }
    `];
};
function Y(e, t, n) {
	return !Number.isFinite(e) || n <= t ? 0 : Math.min(1, Math.max(0, (e - t) / (n - t)));
}
function X(e, t, n) {
	return `--fill: ${String(Y(e, t, n))}`;
}
function Z(e, t, n) {
	e.style.setProperty("--fill", String(Y(Number(e.value), t, n)));
}
function Q(e, t) {
	return typeof e == "number" && Number.isFinite(e) ? e : t;
}
function $(e, t) {
	if (e.state === "unavailable") return "Unavailable";
	if (e.state === "unknown") return "Unknown";
	if (t === "binary_sensor") {
		let t = [
			"motion",
			"occupancy",
			"presence"
		].includes(String(e.attributes.device_class));
		if (e.state === "on") return t ? "Detected" : "On";
		if (e.state === "off") return t ? "Clear" : "Off";
	}
	let n = e.attributes.unit_of_measurement;
	return typeof n == "string" && n ? `${e.state} ${n}` : e.state;
}
customElements.get("rv-settings") || customElements.define("rv-settings", J);
//#endregion
export { J as RvSettings, p as connectionLabel, Y as fillOf, $ as formatState, f as optionLabel };
