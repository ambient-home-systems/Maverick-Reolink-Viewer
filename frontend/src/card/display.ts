// Which of a live tile's controls and overlays a dashboard card shows: the
// camera card (custom:reolink-viewer-camera) and the Wall card
// (custom:reolink-viewer-wall) take the same options. Plain and small: the
// cards' module, loaded on every Home Assistant page, imports it. The panel
// passes no display to its tiles, so it shows everything, as before.
import type { LiveControls } from "../types";

/**
 * When the camera's controls show over its picture.
 * - auto: in full screen; always on a tile a tap does not open (as before).
 * - full_screen: only in full screen.
 * - always: in full screen and on the tile.
 * - never: not at all.
 */
export type ControlsMode = "auto" | "full_screen" | "always" | "never";
export const CONTROLS_MODES = ["auto", "full_screen", "always", "never"] as const satisfies readonly ControlsMode[];

/** One switch per control. Unset, each follows show_controls. */
export const CONTROL_SWITCHES = [
  "show_light",
  "show_siren",
  "show_talk",
  "show_presets",
  "show_ptz",
  "show_zoom",
] as const;
export type ControlSwitch = (typeof CONTROL_SWITCHES)[number];

/** The tile's other overlays a dashboard may leave out. show_detection is the Wall's (a camera card has none). */
export const OVERLAY_SWITCHES = ["show_hd", "show_pip", "show_hint", "show_detection"] as const;
export type OverlaySwitch = (typeof OVERLAY_SWITCHES)[number];
/** The camera card's overlays. */
export const CARD_OVERLAYS = ["show_hd", "show_pip", "show_hint"] as const satisfies readonly OverlaySwitch[];
/** The Wall card's: the same, and what a camera detects now. */
export const WALL_OVERLAYS = OVERLAY_SWITCHES;

export type DisplayConfig = {
  controls_mode: ControlsMode;
  /** All six controls at once; a control's own switch, given, wins. */
  show_controls: boolean;
} & Partial<Record<ControlSwitch, boolean>> &
  Partial<Record<OverlaySwitch, boolean>>;

export const DISPLAY_DEFAULTS = {
  controls_mode: "auto",
  show_controls: true,
  show_hd: true,
  show_pip: true,
  show_hint: true,
  show_detection: true,
} as const;

/** The display options from what the dashboard has; throws, in plain words, on a wrong value. */
export function displayConfig(given: Record<string, unknown>, overlays: readonly OverlaySwitch[]): DisplayConfig {
  const mode = given.controls_mode;
  if (mode !== undefined && (typeof mode !== "string" || !(CONTROLS_MODES as readonly string[]).includes(mode))) {
    throw new Error(`controls_mode: one of ${CONTROLS_MODES.join(", ")}.`);
  }
  const config: DisplayConfig = {
    controls_mode: (mode as ControlsMode | undefined) ?? DISPLAY_DEFAULTS.controls_mode,
    show_controls: flag(given, "show_controls") ?? DISPLAY_DEFAULTS.show_controls,
  };
  // A control's switch stays unset unless given: unset, it follows show_controls.
  for (const key of CONTROL_SWITCHES) {
    const value = flag(given, key);
    if (value !== undefined) config[key] = value;
  }
  for (const key of overlays) config[key] = flag(given, key) ?? DISPLAY_DEFAULTS[key];
  return config;
}

function flag(given: Record<string, unknown>, key: string): boolean | undefined {
  const value = given[key];
  if (value === undefined) return undefined;
  if (typeof value !== "boolean") throw new Error(`${key}: true or false.`);
  return value;
}

/**
 * Keep the display options short in the dashboard's YAML: drop each one that
 * says what it would without it (a control's switch equal to show_controls).
 */
export function pruneDisplay(next: Record<string, unknown>): void {
  const all = next.show_controls !== false;
  for (const key of CONTROL_SWITCHES) {
    if (next[key] === undefined || next[key] === all) Reflect.deleteProperty(next, key);
  }
  for (const [key, value] of Object.entries(DISPLAY_DEFAULTS)) {
    if (next[key] === undefined || next[key] === value) Reflect.deleteProperty(next, key);
  }
}

/** What a live tile shows, every option resolved. */
export interface TileDisplay {
  mode: ControlsMode;
  light: boolean;
  siren: boolean;
  talk: boolean;
  presets: boolean;
  ptz: boolean;
  zoom: boolean;
  hd: boolean;
  pip: boolean;
  hint: boolean;
  detection: boolean;
}

/** Everything, as the panel shows it. */
export const FULL_DISPLAY: TileDisplay = Object.freeze({
  mode: "auto",
  light: true,
  siren: true,
  talk: true,
  presets: true,
  ptz: true,
  zoom: true,
  hd: true,
  pip: true,
  hint: true,
  detection: true,
});

/** The tile's display from a card's options. */
export function tileDisplay(config: DisplayConfig): TileDisplay {
  const control = (key: ControlSwitch) => config[key] ?? config.show_controls;
  return {
    mode: config.controls_mode,
    light: control("show_light"),
    siren: control("show_siren"),
    talk: control("show_talk"),
    presets: control("show_presets"),
    ptz: control("show_ptz"),
    zoom: control("show_zoom"),
    hd: config.show_hd ?? true,
    pip: config.show_pip ?? true,
    hint: config.show_hint ?? true,
    detection: config.show_detection ?? true,
  };
}

/** Whether a tile's controls show now: in full screen or not, on its own view (not openable, not compact) or not. */
export function controlsShown(mode: ControlsMode, full: boolean, own: boolean): boolean {
  switch (mode) {
    case "auto":
      return full || own;
    case "full_screen":
      return full;
    case "always":
      return true;
    case "never":
      return false;
  }
}

/**
 * The camera's controls a tile hands its control bar: those its display leaves
 * out are not there at all, so the bar neither draws nor reads their entities.
 * Nothing left: undefined (no bar).
 */
export function shownControls(controls: LiveControls | undefined, display: TileDisplay): LiveControls | undefined {
  if (!controls) return undefined;
  const shown: LiveControls = {};
  if (display.light && controls.floodlight) shown.floodlight = controls.floodlight;
  if (display.siren && controls.siren) shown.siren = controls.siren;
  if (display.presets && controls.preset) shown.preset = controls.preset;
  if (display.zoom && controls.zoom) shown.zoom = controls.zoom;
  if (display.zoom && controls.focus) shown.focus = controls.focus;
  const ptz = controls.ptz;
  if (ptz?.stop) {
    // The pad's moves, and the zoom buttons PTZ cameras have: each with its switch; stop for either.
    const kept = Object.fromEntries(
      Object.entries(ptz).filter(([move]) =>
        move === "zoom_in" || move === "zoom_out" ? display.zoom : move === "stop" ? false : display.ptz,
      ),
    );
    if (Object.keys(kept).length) shown.ptz = { ...kept, stop: ptz.stop };
  }
  return Object.keys(shown).length ? shown : undefined;
}
