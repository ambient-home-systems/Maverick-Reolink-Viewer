import { i as e, n as t, o as n, r } from "./lit-xoJTt6H1.js";
import { Dt as i, R as a, nt as o, pt as s, r as c, tt as l, v as u, zt as d } from "./live-CGyJ2Fk7.js";
import { et as f, it as p } from "./home-O2Yj8Alv.js";
import { n as m } from "./format-PkS7ugEv.js";
//#region src/components/learning-check.ts
var h = (e, t) => `${e.toLocaleString("en-US")} ${t}${e === 1 ? "" : "s"}`, g = (e) => e.replace(/_/g, " ");
function _(e, t, n) {
	if (!e.enabled) return [{
		ok: !1,
		text: "Learning is off: turn on Learn what is normal in Reolink Viewer's options."
	}];
	let r = (e) => u(e, t), i = (e) => n.get(e) ?? e, a = [];
	if (a.push(e.built ? {
		ok: !0,
		text: "Learning is on, and it has learned from the journal."
	} : { text: "Learning is on; it has not learned yet (a minute or so after Home Assistant starts)." }), !e.signals.length) a.push({ text: "No context from your home is chosen (optional: Reolink Viewer's options > Unusual activity > Context from your home)." });
	else for (let t of e.signals) {
		let e = t.state === null || t.state === "unavailable" || t.state === "unknown";
		a.push({
			ok: !e && t.changes > 0,
			text: `House-wide signal ${t.name}: ${e ? `${t.state ?? "not found"} now` : `${t.state} now`}, ${h(t.changes, "change")} learned with`
		});
	}
	let o = `since ${r(e.since)}`, s = e.marks;
	if (!s.length) a.push({ text: `No mark ${o}: nothing to compare yet. Each mark from now on is compared with the event fired for it; open this again in a few days.` });
	else {
		let t = s.filter((e) => e.fired === 1), n = e.built_at ?? void 0, c = s.filter((e) => e.fired === 0 && (e.quiet ?? 0) > 0), l = s.filter((e) => e.fired === 0 && !(e.quiet ?? 0)), u = l.filter((e) => n === void 0 || e.start >= n), d = l.filter((e) => n !== void 0 && e.start < n), f = s.filter((e) => e.fired > 1), p = (e) => `${r(e.start)}, ${g(e.kind)} on ${(e.cameras ?? []).join(", ") || i(e.camera)}`;
		a.push({
			ok: t.length + d.length + c.length === s.length,
			text: `${h(s.length, "mark")} ${o}: ${String(t.length)} of ${String(s.length)} fired its event once`,
			details: [
				...u.map((e) => `not fired: ${p(e)}`),
				...f.map((e) => `fired ${String(e.fired)} times: ${p(e)}`),
				...d.map((e) => `not fired, marked since by the nightly relearn: ${p(e)}`),
				...c.map((e) => `kept quiet, its camera's visit had fired already (one alert per visit): ${p(e)}`)
			]
		});
		let m = s.filter((e) => e.fired > 0);
		if (m.length) {
			let t = m.filter((e) => e.when === "start"), n = m.filter((e) => e.when === "end"), r = m.filter((e) => e.when === "late");
			a.push({
				ok: r.length === 0,
				text: `${String(t.length)} of ${String(m.length)} fired within ${String(e.prompt_s)} s of the detection's start` + (n.length ? `, ${String(n.length)} at its end (it stood out by its length)` : ""),
				details: r.map((e) => `late, after ${String(e.delay ?? "?")} s: ${p(e)}`)
			});
		}
	}
	let c = e.unmarked.filter((e) => !e.relearned), l = e.unmarked.filter((e) => e.relearned), d = (e) => `${r(e.start)}, ${g(e.kind)} on ${i(e.camera)}`;
	if (c.length ? a.push({
		ok: !1,
		text: `${h(c.length, "event")} fired for no mark`,
		details: c.map(d)
	}) : s.length && a.push({
		ok: !0,
		text: "No event fired that is not marked"
	}), l.length && a.push({
		text: `${h(l.length, "event")} fired before the last nightly relearn, and not marked since: the relearn judged them again with what it had learned since (expected now and then)`,
		details: l.map(d)
	}), !e.automations.length) a.push({
		ok: !1,
		text: "No automation listens for unusual activity, so nothing is notified: make the user guide's example (Settings > Automations & scenes, triggered by Reolink Viewer's Unusual activity)."
	});
	else {
		let t = s.filter((e) => e.fired > 0);
		for (let n of e.automations) {
			let e = t.filter((e) => e.automations.includes(n.entity_id)).length;
			a.push({
				ok: n.on && e === t.length,
				text: `Automation ${n.name} (by ${n.how})${n.on ? "" : ", turned off"}: ` + (t.length ? `ran on ${String(e)} of ${h(t.length, "event")} fired` : "no event fired yet to run on") + (n.last_triggered ? `; last ran ${r(Date.parse(n.last_triggered))}` : "")
			});
		}
	}
	return a;
}
function v(e, t, n) {
	let r = (e) => e === void 0 ? "·" : e ? "✓" : "✗", i = e.filter((e) => e.ok === !1).length;
	return [
		`Reolink Viewer learning check · ${u(t, n)}`,
		i ? `${h(i, "thing")} to look at.` : "Everything checked is as it should be.",
		...e.flatMap((e) => [`${r(e.ok)} ${e.text}`, ...(e.details ?? []).map((e) => `    ${e}`)])
	].join("\n");
}
//#endregion
//#region src/components/learning.ts
var y = class extends t {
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
			this._state = await s(e);
		} catch (e) {
			this._state = { error: d(e).message };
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
				let t = await i(e), n = e.config?.time_zone, r = this._state, a = _(t, n, new Map(r !== "loading" && !("error" in r) && r.enabled ? r.cameras.map((e) => [e.id, e.name]) : []));
				this._check = {
					lines: a,
					report: v(a, Date.now(), n)
				};
			} catch (e) {
				this._check = { error: d(e).message };
			}
		}
	}
	_renderCheck() {
		let t = this._check;
		return e`<h3>The learning check</h3>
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
			p(this, await c(t.report) ? "Report copied" : "Could not copy the report", "info");
		}}
            >
              Copy the report
            </button>` : r}
      </div>
      ${typeof t == "object" && "error" in t ? e`<p class="muted">The check could not run: ${t.error}</p>` : r}
      ${typeof t == "object" && "lines" in t ? e`<ul class="check">
            ${t.lines.map((t) => e`<li class=${t.ok === void 0 ? "said" : t.ok ? "pass" : "fail"}>
                  <span class="mark"
                    >${t.ok === void 0 ? e`<span aria-label="noted" role="img">·</span>` : l(t.ok ? "check" : "close", t.ok ? "yes" : "no")}</span
                  >
                  <span>${t.text}</span>
                  ${t.details?.length ? e`<ul>
                        ${t.details.map((t) => e`<li>${t}</li>`)}
                      </ul>` : r}
                </li>`)}
          </ul>` : r}`;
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
      </p>`;
		let n = this.hass?.config?.time_zone, i = t.cameras, a = t.unusual;
		return e`<p>
        On since ${u(t.created, n)}:
        ${b(t.detections, "detection")} from
        ${b(i.length, "camera")} so far
        (${E(t.bytes)}).${t.imported ? ` It started with ${b(t.imported, "change")} from Home Assistant's history.` : ""}
      </p>
      ${i.length ? e`<ul>
            ${i.map((t) => e`<li>
                  <span class="name">${t.name}</span>:
                  <span class="muted"
                    >${b(t.detections, "detection")}, since
                    ${u(t.first, n)}</span
                  >${a?.built ? e`. ${w(a.cameras[t.id])}` : r}
                </li>`)}
          </ul>` : r}
      ${t.signals?.length ? e`<p>
            Learned with
            ${t.signals.map((r, i) => e`${i ? i === (t.signals?.length ?? 0) - 1 ? " and " : ", " : ""}<span
                    class="name"
                    >${r.name}</span
                  >
                  <span class="muted"
                    >(${b(r.changes, "change")} since ${u(r.first, n)})</span
                  >`)}.
          </p>` : r}
      ${a ? this._renderUnusual(a, n, new Map(i.map((e) => [e.id, e.name]))) : r}`;
	}
	_renderUnusual(t, n, i) {
		if (!t.built) return e`<p class="muted small">
        It is learning from the journal; what it makes of each camera shows here
        once it has (a minute or so after Home Assistant starts).
      </p>`;
		let a = Object.values(t.cameras).some((e) => e.marking), o = t.marks / t.days;
		return e`<h3>Unusual in the last ${t.days} days</h3>
      ${a ? e`<p>
            ${b(t.marks, "mark")}, about
            ${o < 10 ? o.toFixed(1) : Math.round(o)} a day, of
            ${b(t.events, "event")}, at
            <strong>${x[t.sensitivity]}</strong>.
          </p>` : e`<p class="muted">
            None yet: no camera has a week of history and 200 detections.
          </p>`}
      ${t.latest.length ? e`<ol class="marks">
            ${t.latest.map((t) => e`<li>
                  <span class="when">${u(t.start, n)}</span>
                  <span>${t.reason}</span>
                </li>`)}
          </ol>` : r}
      <details>
        <summary>The numbers behind it</summary>
        <dl>
          <dt>Without the daily cap</dt>
          <dd>
            ${b(t.uncapped, "mark")} (the cap keeps a busy property to
            about its sensitivity's number a day)
          </dd>
          <dt>The line a score must pass</dt>
          <dd>
            ${t.cap === null ? `the floor, ${t.floor}` : `${t.cap} (the daily cap; the floor is ${t.floor})`}
          </dd>
          <dt>Marks by kind</dt>
          <dd>${T(t.by_kind, (e) => e.replace(/_/g, " "))}</dd>
          <dt>What stood out most</dt>
          <dd>${T(t.by_reason, (e) => C[e] ?? e)}</dd>
          <dt>Each camera's own line</dt>
          <dd>
            ${Object.entries(t.cameras).filter(([, e]) => e.line !== null).map(([e, t]) => `${i.get(e) ?? e} ${t.line}`).join(", ") || "none yet"}
          </dd>
          <dt>Compared with</dt>
          <dd>${S[t.scope]}</dd>
          <dt>Learned</dt>
          <dd>
            ${u(t.built, n)}, in ${t.built_in_s}
            s${t.computed_s === void 0 ? "" : `, ${t.computed_s} s of it computing`}
          </dd>
        </dl>
      </details>
      <p class="muted small">
        Unusual means rare for that camera, never dangerous. Motion is learned
        from, never marked, and the same thing seen on several cameras within a
        minute is one mark. It learns again each night at 03:17, and scores what
        it has seen since against that.
      </p>`;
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
      ol.marks {
        margin: 0 0 8px;
        padding-left: 20px;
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
        margin-bottom: 4px;
      }
      ol.marks .when {
        color: var(--secondary-text-color);
        margin-right: 4px;
      }
      details {
        margin: 8px 0;
      }
      summary {
        cursor: pointer;
        min-height: 24px;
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
}, b = (e, t) => `${e.toLocaleString("en-US")} ${t}${e === 1 ? "" : "s"}`, x = {
	few: "Only the strangest",
	balanced: "Balanced",
	many: "More, including borderline ones"
}, S = {
	together: "All cameras together",
	host: "Each NVR, Home Hub or camera on its own connection",
	camera: "Each camera on its own"
}, C = {
	kind: "what it was",
	clock: "the time of day",
	solar: "the light (time from sunset)",
	duration: "how long it lasted",
	predecessor: "what fired before it",
	weekend: "the day of the week",
	signal: "a house-wide signal"
};
function w(e) {
	return e ? e.marking ? "Marks what is unusual" : `Learning: ${[e.needs_days ? b(e.needs_days, "more day") : "", e.needs_events ? b(e.needs_events, "more detection") : ""].filter(Boolean).join(" and ") || "almost there"}` : "Learning";
}
function T(e, t) {
	let n = Object.entries(e).sort((e, t) => t[1] - e[1]);
	return n.length ? n.map(([e, n]) => `${t(e)} ${n}`).join(", ") : "none";
}
function E(e) {
	return e < 1e6 ? `${Math.max(1, Math.round(e / 1e3))} KB` : `${(e / 1e6).toFixed(1)} MB`;
}
customElements.get("rv-learning") || customElements.define("rv-learning", y);
//#endregion
//#region src/components/device-list.ts
var D = class extends t {
	static properties = {
		devices: { attribute: !1 },
		cameras: { attribute: !1 },
		hostId: { attribute: !1 }
	};
	constructor() {
		super(), this.cameras = [];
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
      </section>`;
		let n = new Map(t.cameras.map((e) => [e.id, e]));
		if (this.hostId !== void 0) {
			let r = t.hosts.find((e) => e.id === this.hostId);
			return r ? this._renderCameras(r, n) : e``;
		}
		let i = t.cameras.filter((e) => e.host_id === null);
		return e`
      ${t.hosts.map((e) => this._renderHost(e, n))}
      ${i.length ? e`<section class="card">
            <div class="head"><h2>Cameras added directly</h2></div>
            ${this._renderTable(i.map((e) => this._renderCamera(e)))}
          </section>` : r}
    `;
	}
	_renderHost(t, n) {
		let r = m(t.kind);
		return e`<section class="card">
      <div class="head">
        <h2>
          <button class="link host" @click=${() => {
			f(this, {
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
		return r.length ? this._renderTable(r.map((e) => this._renderCamera(e, t))) : e`<p class="muted">No cameras on this ${m(t.kind)}.</p>`;
	}
	_renderTable(t) {
		return e`<div class="cols" aria-hidden="true">
        <span></span><span>Camera</span><span>Channel</span><span class="model">Model</span><span>State</span><span></span>
      </div>
      <ul class="devices">
        ${t}
      </ul>`;
	}
	_renderCamera(t, n) {
		let i = n ? t.connections.find((e) => e.host_id === n.id)?.channel : void 0, a = n !== void 0 && t.connections.some((e) => e.via === "direct"), s = this.cameras.find((e) => e.id === t.id)?.number, c = [a ? "Also added directly" : void 0, t.primary_view === "snapshot" ? "Snapshots only" : void 0].filter((e) => e !== void 0);
		return e`<li>
      <button
        class="row"
        @click=${() => {
			f(this, {
				view: "device",
				id: t.id,
				tab: "overview"
			});
		}}
      >
        <span class="plat-cell">${s === void 0 ? r : e`<span class="plat" aria-hidden="true">${s}</span>`}</span>
        <span class="name">${t.name ?? "Camera"}</span>
        <span class="ch muted">${i == null ? "Direct" : `Ch ${String(i + 1)}`}</span>
        <span class="model muted">${t.model ?? ""}</span>
        <span class="state">${O(t)}${c.length ? e`<span class="flags muted">${c.join(" · ")}</span>` : r}</span>
        ${o("chevron")}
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
        grid-template-columns: 34px minmax(0, 2fr) 72px minmax(0, 1.2fr) minmax(0, 1.6fr) 20px;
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
        min-height: 52px;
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
          grid-template-columns: 30px minmax(0, 1fr) auto 18px;
        }
        .model {
          display: none;
        }
        .plat-cell {
          grid-row: 1 / span 2;
        }
        .name {
          grid-column: 2;
          grid-row: 1;
        }
        .ch {
          grid-column: 2;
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
function O(t) {
	let n = t.status;
	return n.online === !1 ? e`<span class="offline">Offline</span>` : n.sleeping ? e`<span>Asleep</span>` : n.online ? e`<span>Online</span>` : r;
}
customElements.get("rv-device-list") || customElements.define("rv-device-list", D);
//#endregion
export { D as RvDeviceList };
