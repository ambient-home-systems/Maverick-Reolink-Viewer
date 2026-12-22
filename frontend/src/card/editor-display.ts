// The "Controls" and "Overlays" groups of the cards' editors (the camera card's
// and the Wall card's): when the camera's controls show, which of them, and
// which of the tile's other overlays. Options in ./display.ts.
import { css, html, nothing, type TemplateResult } from "lit";

import {
  CONTROL_SWITCHES,
  tileDisplay,
  type ControlSwitch,
  type ControlsMode,
  type DisplayConfig,
  type OverlaySwitch,
} from "./display";

type Change = (change: Partial<DisplayConfig>) => void;

/** The modes but auto, whose words are the card's own (what it does there). */
const MODES: { mode: Exclude<ControlsMode, "auto">; label: string }[] = [
  { mode: "full_screen", label: "Only in full screen" },
  { mode: "always", label: "Always, over the picture too" },
  { mode: "never", label: "Never" },
];

const CONTROLS: { key: ControlSwitch; label: string }[] = [
  { key: "show_light", label: "Floodlight" },
  { key: "show_siren", label: "Siren (it asks before it sounds)" },
  { key: "show_talk", label: "Talk" },
  { key: "show_presets", label: "Presets" },
  { key: "show_ptz", label: "Pan and tilt" },
  { key: "show_zoom", label: "Zoom and focus" },
];

const OVERLAYS: Record<OverlaySwitch, string> = {
  show_hd: "The HD button, in full screen",
  show_pip: "The picture-in-picture button",
  show_hint: "“Tap to watch live”, on a camera that waits for a tap",
  show_detection: "What a camera detects now: its label and red border",
};

/** When the controls show (`auto`: as the card says), all of them at once, and each one. */
export function renderControls(config: DisplayConfig, change: Change, auto: string): TemplateResult {
  const shown = tileDisplay(config);
  const off = config.controls_mode === "never";
  const each: Record<ControlSwitch, boolean> = {
    show_light: shown.light,
    show_siren: shown.siren,
    show_talk: shown.talk,
    show_presets: shown.presets,
    show_ptz: shown.ptz,
    show_zoom: shown.zoom,
  };
  const all = CONTROL_SWITCHES.every((key) => each[key]);
  const none = CONTROL_SWITCHES.every((key) => !each[key]);
  return html`<fieldset>
    <legend class="name">Controls</legend>
    <label class="field">
      <span>Show the camera's controls</span>
      <select
        @change=${(e: Event) => {
          change({ controls_mode: (e.target as HTMLSelectElement).value as ControlsMode });
        }}
      >
        <option value="auto" ?selected=${config.controls_mode === "auto"}>${auto}</option>
        ${MODES.map((m) => html`<option value=${m.mode} ?selected=${m.mode === config.controls_mode}>${m.label}</option>`)}
      </select>
    </label>
    <label class="check">
      <input
        type="checkbox"
        .checked=${all}
        .indeterminate=${!all && !none}
        ?disabled=${off}
        @change=${(e: Event) => {
          // All of them, each switch following it again.
          const on = (e.target as HTMLInputElement).checked;
          change({ show_controls: on, ...Object.fromEntries(CONTROL_SWITCHES.map((key) => [key, undefined])) });
        }}
      />
      <span>All of them <span class="note">A camera shows only the controls it has.</span></span>
    </label>
    <div class="each">
      ${CONTROLS.map(
        ({ key, label }) => html`<label class="check">
          <input
            type="checkbox"
            .checked=${each[key]}
            ?disabled=${off}
            @change=${(e: Event) => {
              change({ [key]: (e.target as HTMLInputElement).checked });
            }}
          />
          <span>${label}</span>
        </label>`,
      )}
    </div>
  </fieldset>`;
}

/** The tile's other overlays, after the card's own (its name and state, say). */
export function renderOverlays(
  config: DisplayConfig,
  change: Change,
  overlays: readonly OverlaySwitch[],
  before: TemplateResult | typeof nothing = nothing,
): TemplateResult {
  return html`<fieldset>
    <legend class="name">Overlays</legend>
    ${before}
    ${overlays.map(
      (key) => html`<label class="check">
        <input
          type="checkbox"
          .checked=${config[key] ?? true}
          @change=${(e: Event) => {
            change({ [key]: (e.target as HTMLInputElement).checked });
          }}
        />
        <span>${OVERLAYS[key]}</span>
      </label>`,
    )}
  </fieldset>`;
}

/** What the groups need beside the editors' own styles. */
export const displayEditorStyles = css`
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
`;
