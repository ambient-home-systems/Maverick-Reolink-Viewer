import { i as e, o as t, r as n } from "./lit-xoJTt6H1.js";
import { l as r, n as i } from "./display-DtBOM9DL.js";
//#region src/card/editor-display.ts
var a = [
	{
		mode: "full_screen",
		label: "Only in full screen"
	},
	{
		mode: "always",
		label: "Always, over the picture too"
	},
	{
		mode: "never",
		label: "Never"
	}
], o = [
	{
		key: "show_light",
		label: "Floodlight"
	},
	{
		key: "show_siren",
		label: "Siren (it asks before it sounds)"
	},
	{
		key: "show_talk",
		label: "Talk"
	},
	{
		key: "show_presets",
		label: "Presets"
	},
	{
		key: "show_ptz",
		label: "Pan and tilt"
	},
	{
		key: "show_zoom",
		label: "Zoom and focus"
	}
], s = {
	show_hd: "The HD button, in full screen",
	show_pip: "The picture-in-picture button",
	show_hint: "“Tap to watch live”, on a camera that waits for a tap",
	show_detection: "What a camera detects now: its label and red border"
};
function c(t, n, s) {
	let c = r(t), l = t.controls_mode === "never", u = {
		show_light: c.light,
		show_siren: c.siren,
		show_talk: c.talk,
		show_presets: c.presets,
		show_ptz: c.ptz,
		show_zoom: c.zoom
	}, d = i.every((e) => u[e]), f = i.every((e) => !u[e]);
	return e`<fieldset>
    <legend class="name">Controls</legend>
    <label class="field">
      <span>Show the camera's controls</span>
      <select
        @change=${(e) => {
		n({ controls_mode: e.target.value });
	}}
      >
        <option value="auto" ?selected=${t.controls_mode === "auto"}>${s}</option>
        ${a.map((n) => e`<option value=${n.mode} ?selected=${n.mode === t.controls_mode}>${n.label}</option>`)}
      </select>
    </label>
    <label class="check">
      <input
        type="checkbox"
        .checked=${d}
        .indeterminate=${!d && !f}
        ?disabled=${l}
        @change=${(e) => {
		let t = e.target.checked;
		n({
			show_controls: t,
			...Object.fromEntries(i.map((e) => [e, void 0]))
		});
	}}
      />
      <span>All of them <span class="note">A camera shows only the controls it has.</span></span>
    </label>
    <div class="each">
      ${o.map(({ key: t, label: r }) => e`<label class="check">
          <input
            type="checkbox"
            .checked=${u[t]}
            ?disabled=${l}
            @change=${(e) => {
		n({ [t]: e.target.checked });
	}}
          />
          <span>${r}</span>
        </label>`)}
    </div>
  </fieldset>`;
}
function l(t, r, i, a = n) {
	return e`<fieldset>
    <legend class="name">Overlays</legend>
    ${a}
    ${i.map((n) => e`<label class="check">
        <input
          type="checkbox"
          .checked=${t[n] ?? !0}
          @change=${(e) => {
		r({ [n]: e.target.checked });
	}}
        />
        <span>${s[n]}</span>
      </label>`)}
  </fieldset>`;
}
var u = t`
  fieldset {
    display: flex;
    flex-direction: column;
    gap: 8px;
    margin: 0;
    padding: 0;
    border: none;
  }
  legend {
    padding: 0;
    margin-bottom: 6px;
  }
  .each {
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding-left: 24px;
  }
  .check input:disabled + span {
    opacity: 0.6;
  }
`, d = "config-changed";
//#endregion
export { l as i, u as n, c as r, d as t };
