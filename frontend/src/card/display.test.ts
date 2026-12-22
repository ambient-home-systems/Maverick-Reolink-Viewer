import { describe, expect, it } from "vitest";

import type { LiveControls } from "../types";
import {
  CARD_OVERLAYS,
  FULL_DISPLAY,
  WALL_OVERLAYS,
  controlsShown,
  displayConfig,
  pruneDisplay,
  shownControls,
  tileDisplay,
} from "./display";

const LAUNDRY: LiveControls = {
  zoom: "number.zoom",
  focus: "number.focus",
  preset: "select.preset",
  siren: "siren.siren",
  ptz: { left: "button.left", right: "button.right", stop: "button.stop" },
};
const PTZ_ZOOM: LiveControls = {
  ptz: { left: "button.left", zoom_in: "button.zoom_in", zoom_out: "button.zoom_out", stop: "button.stop" },
};

describe("a card's display options", () => {
  it("shows everything by default, as the panel does", () => {
    expect(tileDisplay(displayConfig({}, CARD_OVERLAYS))).toEqual(FULL_DISPLAY);
    expect(tileDisplay(displayConfig({}, WALL_OVERLAYS))).toEqual(FULL_DISPLAY);
    expect(shownControls(LAUNDRY, FULL_DISPLAY)).toEqual(LAUNDRY);
  });

  it("turns all six controls off with show_controls: false, a control's own switch winning", () => {
    const off = tileDisplay(displayConfig({ show_controls: false }, CARD_OVERLAYS));
    expect([off.light, off.siren, off.talk, off.presets, off.ptz, off.zoom]).toEqual([false, false, false, false, false, false]);
    // The overlays are not controls: they stay.
    expect([off.hd, off.pip, off.hint]).toEqual([true, true, true]);
    expect(shownControls(LAUNDRY, off)).toBeUndefined();

    const ptz = tileDisplay(displayConfig({ show_controls: false, show_ptz: true }, CARD_OVERLAYS));
    expect(shownControls(LAUNDRY, ptz)).toEqual({ ptz: LAUNDRY.ptz });
    const noSiren = tileDisplay(displayConfig({ show_siren: false }, CARD_OVERLAYS));
    const withoutSiren: LiveControls = { ...LAUNDRY };
    delete withoutSiren.siren;
    expect(shownControls(LAUNDRY, noSiren)).toStrictEqual(withoutSiren);
  });

  it("splits a PTZ camera's zoom buttons from its pad", () => {
    const noZoom = tileDisplay(displayConfig({ show_zoom: false }, CARD_OVERLAYS));
    expect(shownControls(PTZ_ZOOM, noZoom)).toEqual({ ptz: { left: "button.left", stop: "button.stop" } });
    const noPad = tileDisplay(displayConfig({ show_ptz: false }, CARD_OVERLAYS));
    expect(shownControls(PTZ_ZOOM, noPad)).toEqual({
      ptz: { zoom_in: "button.zoom_in", zoom_out: "button.zoom_out", stop: "button.stop" },
    });
    const neither = tileDisplay(displayConfig({ show_ptz: false, show_zoom: false }, CARD_OVERLAYS));
    expect(shownControls(PTZ_ZOOM, neither)).toBeUndefined();
  });

  it("says when the controls show, in each mode", () => {
    // [full screen, own view] → shown
    const cases: [boolean, boolean][] = [
      [false, false],
      [false, true],
      [true, false],
      [true, true],
    ];
    expect(cases.map(([full, own]) => controlsShown("auto", full, own))).toEqual([false, true, true, true]);
    expect(cases.map(([full, own]) => controlsShown("full_screen", full, own))).toEqual([false, false, true, true]);
    expect(cases.map(([full, own]) => controlsShown("always", full, own))).toEqual([true, true, true, true]);
    expect(cases.map(([full, own]) => controlsShown("never", full, own))).toEqual([false, false, false, false]);
  });

  it("keeps the camera card's overlays to its own, and the Wall's with what a camera detects now", () => {
    expect(displayConfig({ show_detection: false }, CARD_OVERLAYS)).not.toHaveProperty("show_detection");
    expect(displayConfig({ show_detection: false }, WALL_OVERLAYS).show_detection).toBe(false);
  });

  it("writes only what says something to the dashboard", () => {
    const keep = (raw: Record<string, unknown>) => {
      const next = { ...raw };
      pruneDisplay(next);
      return next;
    };
    expect(keep({ controls_mode: "auto", show_controls: true, show_light: true, show_hd: true })).toEqual({});
    expect(keep({ show_controls: false, show_light: false, show_ptz: true, show_hint: false })).toEqual({
      show_controls: false,
      show_ptz: true,
      show_hint: false,
    });
    expect(keep({ show_light: false, show_talk: undefined, controls_mode: "never" })).toEqual({
      show_light: false,
      controls_mode: "never",
    });
  });
});
