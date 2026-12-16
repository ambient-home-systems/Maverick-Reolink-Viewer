import { i as e, n as t, o as n, r } from "./lit-xoJTt6H1.js";
import { $ as i, A as a, Gt as o, I as s, Nt as c, R as l, at as u, it as d, nt as f, r as p, tt as m, yt as h } from "./live-BrpDV0X_.js";
import { at as g, tt as _ } from "./home-nflbsay8.js";
import { n as v } from "./format-PkS7ugEv.js";
//#region src/components/learning-check.ts
var y = (e, t) => `${e.toLocaleString("en-US")} ${t}${e === 1 ? "" : "s"}`, b = (e) => e.replace(/_/g, " ");
function x(e, t, n) {
	if (!e.enabled) return [{
		ok: !1,
		text: "Learning is off: turn on Learn what is normal in Reolink Viewer's options."
	}];
	let r = (e) => s(e, t), i = (e) => n.get(e) ?? e, a = [];
	if (a.push(e.built ? {
		ok: !0,
		text: "Learning is on, and it has learned from the journal."
	} : { text: "Learning is on; it has not learned yet (a minute or so after Home Assistant starts)." }), !e.signals.length) a.push({ text: "No context from your home is chosen (optional: Reolink Viewer's options > Unusual activity > Context from your home)." });
	else for (let t of e.signals) {
		let e = t.state === null || t.state === "unavailable" || t.state === "unknown";
		a.push({
			ok: !e && t.changes > 0,
			text: `House-wide signal ${t.name}: ${e ? `${t.state ?? "not found"} now` : `${t.state} now`}, ${y(t.changes, "change")} learned with`
		});
	}
	let o = `since ${r(e.since)}`, c = e.marks;
	if (!c.length) a.push({ text: `No mark ${o}: nothing to compare yet. Each mark from now on is compared with the event fired for it; open this again in a few days.` });
	else {
		let t = c.filter((e) => e.fired === 1), n = e.built_at ?? void 0, s = c.filter((e) => e.fired === 0 && (e.quiet ?? 0) > 0), l = c.filter((e) => e.fired === 0 && !(e.quiet ?? 0)), u = l.filter((e) => n === void 0 || e.start >= n), d = l.filter((e) => n !== void 0 && e.start < n), f = c.filter((e) => e.fired > 1), p = (e) => `${r(e.start)}, ${b(e.kind)} on ${(e.cameras ?? []).join(", ") || i(e.camera)}`;
		a.push({
			ok: t.length + d.length + s.length === c.length,
			text: `${y(c.length, "mark")} ${o}: ${String(t.length)} of ${String(c.length)} fired its event once`,
			details: [
				...u.map((e) => `not fired: ${p(e)}`),
				...f.map((e) => `fired ${String(e.fired)} times: ${p(e)}`),
				...d.map((e) => `not fired, marked since by the nightly relearn: ${p(e)}`),
				...s.map((e) => `kept quiet, its camera's visit had fired already (one alert per visit): ${p(e)}`)
			]
		});
		let m = c.filter((e) => e.fired > 0);
		if (m.length) {
			let t = m.filter((e) => e.when === "start"), n = m.filter((e) => e.when === "end"), r = m.filter((e) => e.when === "late");
			a.push({
				ok: r.length === 0,
				text: `${String(t.length)} of ${String(m.length)} fired within ${String(e.prompt_s)} s of the detection's start` + (n.length ? `, ${String(n.length)} at its end (it stood out by its length)` : ""),
				details: r.map((e) => `late, after ${String(e.delay ?? "?")} s: ${p(e)}`)
			});
		}
	}
	let l = e.unmarked.filter((e) => !e.relearned), u = e.unmarked.filter((e) => e.relearned), d = (e) => `${r(e.start)}, ${b(e.kind)} on ${i(e.camera)}`;
	if (l.length ? a.push({
		ok: !1,
		text: `${y(l.length, "event")} fired for no mark`,
		details: l.map(d)
	}) : c.length && a.push({
		ok: !0,
		text: "No event fired that is not marked"
	}), u.length && a.push({
		text: `${y(u.length, "event")} fired before the last nightly relearn, and not marked since: the relearn judged them again with what it had learned since (expected now and then)`,
		details: u.map(d)
	}), !e.automations.length) a.push({
		ok: !1,
		text: "No automation listens for unusual activity, so nothing is notified: make the user guide's example (Settings > Automations & scenes, triggered by Reolink Viewer's Unusual activity)."
	});
	else {
		let t = c.filter((e) => e.fired > 0);
		for (let n of e.automations) {
			let e = t.filter((e) => e.automations.includes(n.entity_id)).length;
			a.push({
				ok: n.on && e === t.length,
				text: `Automation ${n.name} (by ${n.how})${n.on ? "" : ", turned off"}: ` + (t.length ? `ran on ${String(e)} of ${y(t.length, "event")} fired` : "no event fired yet to run on") + (n.last_triggered ? `; last ran ${r(Date.parse(n.last_triggered))}` : "")
			});
		}
	}
	return a;
}
function S(e, t, n) {
	let r = (e) => e === void 0 ? "·" : e ? "✓" : "✗", i = e.filter((e) => e.ok === !1).length;
	return [
		`Reolink Viewer learning check · ${s(t, n)}`,
		i ? `${y(i, "thing")} to look at.` : "Everything checked is as it should be.",
		...e.flatMap((e) => [`${r(e.ok)} ${e.text}`, ...(e.details ?? []).map((e) => `    ${e}`)])
	].join("\n");
}
//#endregion
//#region src/components/learning.ts
var C = class extends t {
	static properties = {
		hass: { attribute: !1 },
		_state: { state: !0 },
		_check: { state: !0 }
	};
	_read = !1;
	constructor() {
		super(), this._state = "loading", this._check = "idle";
	}
	updated() {
		!this._read && this.hass && this._load(this.hass);
	}
	async _load(e) {
		this._read = !0;
		try {
			this._state = await h(e);
		} catch (e) {
			this._state = { error: o(e).message };
		}
	}
	render() {
		let t = this._state !== "loading" && !("error" in this._state) && this._state.enabled;
		return e`<section class="card">
      <h2>Learning what is normal</h2>
      ${this._renderState()} ${t ? this._renderCheck() : r}
    </section>`;
	}
	async runCheck() {
		let e = this.hass;
		if (e) {
			this._check = "running";
			try {
				let t = await c(e), n = e.config?.time_zone, r = this._state, i = x(t, n, new Map(r !== "loading" && !("error" in r) && r.enabled ? r.cameras.map((e) => [e.id, e.name]) : []));
				this._check = {
					lines: i,
					report: S(i, Date.now(), n)
				};
			} catch (e) {
				this._check = { error: o(e).message };
			}
		}
	}
	_renderCheck() {
		let t = this._check;
		return e`<details>
      <summary>The learning check${u("chevronDown")}</summary>
      <p class="muted small">
        Compares each mark since the check began keeping its record with the event
        fired for it (once, within 2 s), and says which automations listen and
        whether each ran. It reads what Home Assistant kept: nothing to watch.
      </p>
      <div class="actions">
        <button class="text" ?disabled=${t === "running"} @click=${() => void this.runCheck()}>
          ${t === "running" ? "Checking…" : "Run the check"}
        </button>
        ${typeof t == "object" && "report" in t ? e`<button
              class="text"
              @click=${async () => {
			g(this, await p(t.report) ? "Report copied" : "Could not copy the report", "info");
		}}
            >
              Copy the report
            </button>` : r}
      </div>
      ${typeof t == "object" && "error" in t ? e`<p class="muted">The check could not run: ${t.error}</p>` : r}
      ${typeof t == "object" && "lines" in t ? e`<ul class="check">
            ${t.lines.map((t) => e`<li class=${t.ok === void 0 ? "said" : t.ok ? "pass" : "fail"}>
                  <span class="mark"
                    >${t.ok === void 0 ? e`<span aria-label="noted" role="img">·</span>` : d(t.ok ? "check" : "close", t.ok ? "yes" : "no")}</span
                  >
                  <span>${t.text}</span>
                  ${t.details?.length ? e`<ul>
                        ${t.details.map((t) => e`<li>${t}</li>`)}
                      </ul>` : r}
                </li>`)}
          </ul>` : r}
    </details>`;
	}
	_renderState() {
		let t = this._state;
		if (t === "loading") return e`<p class="muted">Reading the journal…</p>`;
		if ("error" in t) return e`<p class="muted">
        Could not read the journal: ${t.error}
      </p>`;
		if (!t.enabled) return e`<p class="muted">
        Off. Turn on <strong>Learn what is normal</strong> in Reolink Viewer's
        options (Settings &gt; Devices &amp; services &gt; Reolink Viewer &gt;
        Configure), and Reolink Viewer keeps a journal of what each camera
        detects and when, so it can learn what is normal for each and, later,
        mark what is unusual. The journal stays on this Home Assistant.
      </p>
      ${this.hass?.user?.is_admin ? e`<p><a href=${m} @click=${f}>Open Reolink Viewer's options</a></p>` : r}`;
		let n = this.hass?.config?.time_zone, i = t.cameras, a = t.unusual, o = new Map(i.map((e) => [e.id, e.name]));
		return e`${a ? this._renderUnusual(a, n) : r}
      <details ?open=${!a}>
        <summary>What it has learned from${u("chevronDown")}</summary>
      <p>
        On since ${s(t.created, n)}:
        ${w(t.detections, "detection")} from
        ${w(i.length, "camera")} so far
        (${A(t.bytes)}).${t.imported ? ` It started with ${w(t.imported, "change")} from Home Assistant's history.` : ""}
      </p>
      ${i.length ? e`<ul>
            ${i.map((t) => e`<li>
                  <span class="name">${t.name}</span>:
                  <span class="muted"
                    >${w(t.detections, "detection")}, since
                    ${s(t.first, n)}</span
                  >${a?.built ? e`. ${O(a.cameras[t.id])}` : r}
                </li>`)}
          </ul>` : r}
      ${t.signals?.length ? e`<p>
            Learned with
            ${t.signals.map((r, i) => e`${i ? i === (t.signals?.length ?? 0) - 1 ? " and " : ", " : ""}<span
                    class="name"
                    >${r.name}</span
                  >
                  <span class="muted"
                    >(${w(r.changes, "change")} since ${s(r.first, n)})</span
                  >`)}.
          </p>` : r}
      </details>
      ${a?.built ? this._renderNumbers(a, n, o) : r}`;
	}
	_renderUnusual(t, n) {
		if (!t.built) return e`<p class="muted small">
        It is learning from the journal; what it makes of each camera shows here
        once it has (a minute or so after Home Assistant starts).
      </p>`;
		let i = Object.values(t.cameras).some((e) => e.marking), a = t.marks / t.days;
		return e`<h3>Unusual in the last ${t.days} days</h3>
      ${i ? e`<p>
            ${w(t.marks, "mark")}, about
            ${a < 10 ? a.toFixed(1) : Math.round(a)} a day, of
            ${w(t.events, "event")}, at
            <strong>${T[t.sensitivity]}</strong>.
          </p>` : e`<p class="muted">
            None yet: no camera has a week of history and 200 detections.
          </p>`}
      ${t.latest.length ? e`<ol class="marks">
            ${t.latest.map((t) => e`<li>
                  <button
                    class="mark-row"
                    title="Play this recording"
                    @click=${() => {
			_(this, {
				view: "playback",
				id: t.camera,
				at: t.start
			});
		}}
                  >
                    <span class="when">${s(t.start, n)}</span>
                    <span>${t.reason}</span>
                    ${u("chevron")}
                  </button>
                </li>`)}
          </ol>` : r}`;
	}
	_renderNumbers(t, n, r) {
		return t.built ? e`<details>
        <summary>The numbers behind it${u("chevronDown")}</summary>
        <dl>
          <dt>Without the daily cap</dt>
          <dd>
            ${w(t.uncapped, "mark")} (the cap keeps a busy property to
            about its sensitivity's number a day)
          </dd>
          <dt>The line a score must pass</dt>
          <dd>
            ${t.cap === null ? `the floor, ${t.floor}` : `${t.cap} (the daily cap; the floor is ${t.floor})`}
          </dd>
          <dt>Marks by kind</dt>
          <dd>${k(t.by_kind, (e) => e.replace(/_/g, " "))}</dd>
          <dt>What stood out most</dt>
          <dd>${k(t.by_reason, (e) => D[e] ?? e)}</dd>
          <dt>Each camera's own line</dt>
          <dd>
            ${Object.entries(t.cameras).filter(([, e]) => e.line !== null).map(([e, t]) => `${r.get(e) ?? e} ${t.line}`).join(", ") || "none yet"}
          </dd>
          <dt>Compared with</dt>
          <dd>${E[t.scope]}</dd>
          <dt>Learned</dt>
          <dd>
            ${s(t.built, n)}, in ${t.built_in_s}
            s${t.computed_s === void 0 ? "" : `, ${t.computed_s} s of it computing`}
          </dd>
        </dl>
      <p class="muted small">
        Unusual means rare for that camera, never dangerous. Motion is learned
        from, never marked, and the same thing seen on several cameras within a
        minute is one mark. It learns again each night at 03:17, and scores what
        it has seen since against that.
      </p>
      </details>` : e``;
	}
	static styles = [a, n`
      :host {
        display: block;
      }
      ul {
        margin: 0 0 8px;
        padding-left: 20px;
      }
      li {
        line-height: 1.45;
      }
      li .name {
        font-weight: 500;
      }
      h3 {
        margin: 16px 0 8px;
        font-size: 15px;
        font-weight: 500;
      }
      /* The latest, newest first: each opens its recording. */
      ol.marks {
        list-style: none;
        margin: 10px 0 8px;
        padding: 0;
        border-top: 1px solid var(--rv-rule-strong);
      }
      .mark-row {
        display: grid;
        grid-template-columns: 150px minmax(0, 1fr) 18px;
        align-items: center;
        column-gap: 14px;
        width: 100%;
        min-height: 52px;
        padding: 6px 4px;
        border: 0;
        border-radius: 0;
        background: transparent;
        color: inherit;
        font-weight: 400;
        line-height: 1.35;
        text-align: left;
      }
      .mark-row:focus-visible {
        outline-offset: -2px;
      }
      .mark-row svg {
        width: 18px;
        height: 18px;
        color: var(--rv-muted);
      }
      @container panel (max-width: 600px) {
        .mark-row {
          grid-template-columns: minmax(0, 1fr) 18px;
        }
        .mark-row .when {
          grid-column: 1;
        }
        .mark-row svg {
          grid-column: 2;
          grid-row: 1 / span 2;
        }
      }
      .actions {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        margin: 8px 0;
      }
      ul.check {
        list-style: none;
        padding-left: 0;
      }
      ul.check > li {
        display: grid;
        grid-template-columns: 20px 1fr;
        margin-bottom: 4px;
      }
      ul.check > li > ul {
        grid-column: 2;
        margin: 2px 0 0;
        padding-left: 16px;
        color: var(--secondary-text-color);
      }
      ul.check .mark {
        font-weight: 600;
      }
      ul.check .pass .mark {
        color: var(--rv-text);
      }
      /* What needs a look, in the fault colour (as the playback check's findings). */
      ul.check .fail .mark,
      ul.check .fail > span:nth-child(2) {
        color: var(--rv-fault-ink);
      }
      ul.check .said .mark {
        color: var(--rv-muted);
      }
      ol.marks li {
        border-bottom: 1px solid var(--rv-rule);
      }
      ol.marks .when {
        color: var(--secondary-text-color);
      }
      details {
        margin: 4px 0;
      }
      dl {
        display: grid;
        grid-template-columns: max-content 1fr;
        gap: 4px 12px;
        margin: 8px 0 0;
      }
      dt {
        color: var(--secondary-text-color);
      }
      dd {
        margin: 0;
      }
      @media (max-width: 600px) {
        dl {
          grid-template-columns: 1fr;
        }
        dd {
          margin-bottom: 6px;
        }
      }
    `];
}, w = (e, t) => `${e.toLocaleString("en-US")} ${t}${e === 1 ? "" : "s"}`, T = {
	few: "Only the strangest",
	balanced: "Balanced",
	many: "More, including borderline ones"
}, E = {
	together: "All cameras together",
	host: "Each NVR, Home Hub or camera on its own connection",
	camera: "Each camera on its own"
}, D = {
	kind: "what it was",
	clock: "the time of day",
	solar: "the light (time from sunset)",
	duration: "how long it lasted",
	predecessor: "what fired before it",
	weekend: "the day of the week",
	signal: "a house-wide signal"
};
function O(e) {
	return e ? e.marking ? "Marks what is unusual" : `Learning: ${[e.needs_days ? w(e.needs_days, "more day") : "", e.needs_events ? w(e.needs_events, "more detection") : ""].filter(Boolean).join(" and ") || "almost there"}` : "Learning";
}
function k(e, t) {
	let n = Object.entries(e).sort((e, t) => t[1] - e[1]);
	return n.length ? n.map(([e, n]) => `${t(e)} ${n}`).join(", ") : "none";
}
function A(e) {
	return e < 1e6 ? `${Math.max(1, Math.round(e / 1e3))} KB` : `${(e / 1e6).toFixed(1)} MB`;
}
customElements.get("rv-learning") || customElements.define("rv-learning", C);
//#endregion
//#region src/components/device-list.ts
var j = class extends t {
	static properties = {
		hass: { attribute: !1 },
		devices: { attribute: !1 },
		cameras: { attribute: !1 },
		hostId: { attribute: !1 }
	};
	constructor() {
		super(), this.cameras = [];
	}
	_live = new l(this);
	shouldUpdate(e) {
		return e.size !== 1 || !e.has("hass") || e.get("hass") === void 0;
	}
	willUpdate() {
		this.devices && !this.devices.degraded && (this._live.hass = this.hass);
	}
	render() {
		let t = this.devices;
		if (!t) return e`<p class="muted">Loading devices…</p>`;
		if (!t.hosts.length && !t.cameras.length) return e`<section class="card">
        <h2>No Reolink devices</h2>
        <p class="muted">
          Set up your cameras, NVRs or Home Hubs in the Reolink integration first; they appear
          here once loaded.
        </p>
        ${this.hass?.user?.is_admin ? e`<p><a href=${i} @click=${f}>Add Reolink devices</a></p>` : r}
      </section>`;
		let n = new Map(t.cameras.map((e) => [e.id, e]));
		if (this.hostId !== void 0) {
			let r = t.hosts.find((e) => e.id === this.hostId);
			return r ? this._renderCameras(r, n) : e``;
		}
		let a = t.cameras.filter((e) => e.host_id === null);
		return e`
      ${t.hosts.map((e) => this._renderHost(e, n))}
      ${a.length ? e`<section class="card">
            <div class="head"><h2>Cameras added directly</h2></div>
            ${this._renderTable(a.map((e) => this._renderCamera(e)))}
          </section>` : r}
    `;
	}
	_renderHost(t, n) {
		let r = v(t.kind);
		return e`<section class="card">
      <div class="head">
        <h2>
          <button class="link host" @click=${() => {
			_(this, {
				view: "device",
				id: t.id,
				tab: "overview"
			});
		}}>${t.name ?? t.entry_title}</button>
        </h2>
        <p class="muted">
          ${[
			r,
			t.model,
			t.sw_version && `firmware ${t.sw_version}`
		].filter(Boolean).join(" · ")}
        </p>
      </div>
      ${this._renderCameras(t, n)}
    </section>`;
	}
	_renderCameras(t, n) {
		let r = t.camera_ids.map((e) => n.get(e)).filter((e) => e !== void 0);
		return r.length ? this._renderTable(r.map((e) => this._renderCamera(e, t))) : e`<p class="muted">No cameras on this ${v(t.kind)}.</p>`;
	}
	_renderTable(t) {
		return e`<div class="cols" aria-hidden="true">
        <span></span><span></span><span>Camera</span><span>Channel</span><span class="model">Model</span><span>State</span><span></span>
      </div>
      <ul class="devices">
        ${t}
      </ul>`;
	}
	_renderCamera(t, n) {
		let i = n ? t.connections.find((e) => e.host_id === n.id)?.channel : void 0, a = n !== void 0 && t.connections.some((e) => e.via === "direct"), o = this.cameras.find((e) => e.id === t.id)?.number, s = t.id in this._live.images ? this._live.images[t.id].url : void 0, c = [a ? "Also added directly" : void 0, t.primary_view === "snapshot" ? "Snapshots only" : void 0].filter((e) => e !== void 0);
		return e`<li>
      <button
        class="row"
        @click=${() => {
			_(this, {
				view: "device",
				id: t.id,
				tab: "overview"
			});
		}}
      >
        <span class="plat-cell">${o === void 0 ? r : e`<span class="plat" aria-hidden="true">${o}</span>`}</span>
        <span class="picture">${s ? e`<img src=${s} alt="" loading="lazy" />` : r}</span>
        <span class="name">${t.name ?? "Camera"}</span>
        <span class="ch muted">${i == null ? "Direct" : `Ch ${String(i + 1)}`}</span>
        <span class="model muted">${t.model ?? ""}</span>
        <span class="state">${M(t)}${c.length ? e`<span class="flags muted">${c.join(" · ")}</span>` : r}</span>
        ${u("chevron")}
      </button>
    </li>`;
	}
	static styles = [a, n`
      :host {
        display: flex;
        flex-direction: column;
        gap: 28px;
        container-type: inline-size;
      }
      .head {
        display: flex;
        align-items: baseline;
        flex-wrap: wrap;
        gap: 4px 14px;
        margin-bottom: 10px;
      }
      .head h2 {
        margin: 0;
      }
      .head p {
        margin: 0;
        font-size: 15px;
      }
      .host {
        font: inherit;
      }
      .cols,
      .row {
        display: grid;
        grid-template-columns: 34px 96px minmax(0, 2fr) 72px minmax(0, 1.2fr) minmax(0, 1.6fr) 20px;
        column-gap: 14px;
        align-items: center;
      }
      .cols {
        padding: 0 4px 6px;
        border-bottom: 1px solid var(--rv-rule-strong);
        color: var(--rv-muted);
        font-size: 13px;
        font-weight: 500;
      }
      ul.devices {
        list-style: none;
        margin: 0;
        padding: 0;
      }
      li {
        border-bottom: 1px solid var(--rv-rule);
      }
      .row {
        width: 100%;
        min-height: 68px;
        padding: 6px 4px;
        border: none;
        border-radius: 0;
        background: transparent;
        color: inherit;
        text-align: left;
        font-weight: 400;
      }
      .row:focus-visible {
        outline-offset: -2px;
      }
      .picture {
        display: block;
        width: 96px;
        height: 54px;
        background: var(--rv-board);
      }
      .picture img {
        display: block;
        width: 100%;
        height: 100%;
        object-fit: cover;
      }
      .plat {
        width: max-content;
        min-width: 26px;
        height: 26px;
        padding: 0 4px;
        box-sizing: border-box;
        display: grid;
        place-items: center;
        background: var(--rv-platform);
        color: var(--rv-on-rail);
        font-family: var(--rv-font-cond);
        font-size: 15px;
        font-weight: 600;
        line-height: 1;
      }
      .name {
        font-size: 17px;
        font-weight: 500;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .row .ch,
      .row .model {
        font-size: 15px;
      }
      .state {
        display: flex;
        flex-direction: column;
        font-size: 15px;
      }
      .offline {
        color: var(--rv-fault-ink);
        font-weight: 600;
      }
      .flags {
        font-size: 13px;
      }
      .row svg {
        width: 18px;
        height: 18px;
        color: var(--rv-muted);
      }
      @container (max-width: 640px) {
        .cols {
          display: none;
        }
        .row {
          grid-template-columns: 80px minmax(0, 1fr) auto 18px;
          column-gap: 12px;
        }
        .model {
          display: none;
        }
        /* The number on the picture's corner, as on the board. */
        .plat-cell {
          grid-column: 1;
          grid-row: 1 / span 2;
          align-self: start;
          z-index: 1;
        }
        .plat {
          min-width: 22px;
          height: 22px;
          font-size: 13px;
        }
        .picture {
          grid-column: 1;
          grid-row: 1 / span 2;
          width: 80px;
          height: 45px;
        }
        .name {
          grid-column: 2;
          align-self: end;
          line-height: 1.2;
          white-space: normal;
          grid-row: 1;
        }
        .ch {
          grid-column: 2;
          align-self: start;
          grid-row: 2;
          font-size: 13px;
        }
        .state {
          grid-column: 3;
          grid-row: 1 / span 2;
          text-align: right;
        }
        .row svg {
          grid-column: 4;
          grid-row: 1 / span 2;
        }
      }
    `];
};
function M(t) {
	let n = t.status;
	return n.online === !1 ? e`<span class="offline">Offline</span>` : n.sleeping ? e`<span>Asleep</span>` : n.online ? e`<span>Online</span>` : r;
}
customElements.get("rv-device-list") || customElements.define("rv-device-list", j);
//#endregion
export { j as RvDeviceList };
