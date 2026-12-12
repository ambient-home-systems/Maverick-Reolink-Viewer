// Barlow and Barlow Semi Condensed (SIL Open Font License, fonts/OFL.txt;
// their source in fonts/SOURCE.md), served by the integration beside the
// panel's module: the panel needs no font CDN, so it works without internet
// access. @font-face only takes effect in the document, not in a shadow root.
//
// Each face in two files by `unicode-range`: the latin subset, and the
// latin-ext subset (Polish, Czech, Turkish... names), fetched only for a name
// that uses its letters. Until a face has come, its text is set in a local
// face (Arial or its metric twins, else Roboto) sized and spaced to Barlow's
// width and line, so nothing rewraps or moves when Barlow arrives.

/** [family, weight, latin file, latin-ext file] (named in full: the release checks each is built). */
type Face = [family: string, weight: number, file: string, extFile: string];

const FACES: Face[] = [
  ["Barlow", 400, "barlow-400.woff2", "barlow-latin-ext-400.woff2"],
  ["Barlow", 500, "barlow-500.woff2", "barlow-latin-ext-500.woff2"],
  ["Barlow", 600, "barlow-600.woff2", "barlow-latin-ext-600.woff2"],
  ["Barlow Semi Condensed", 500, "barlow-semi-condensed-500.woff2", "barlow-semi-condensed-latin-ext-500.woff2"],
  ["Barlow Semi Condensed", 600, "barlow-semi-condensed-600.woff2", "barlow-semi-condensed-latin-ext-600.woff2"],
];

/** The latin subset's letters (as @fontsource gives them). */
export const LATIN_RANGE =
  "U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD";
/** The latin-ext subset's letters (as @fontsource gives them). */
export const LATIN_EXT_RANGE =
  "U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF";

/** The files fetched as the module runs: the weights every page shows first. */
export const PRELOADED = ["barlow-400.woff2", "barlow-500.woff2", "barlow-semi-condensed-600.woff2"];

// The stand-ins: local faces scaled to Barlow's width over the panel's own
// words (size-adjust; figures and the colon apart), and given Barlow's line (ascent 1.0, descent 0.2, no
// gap, each divided by the scale). Arial, Helvetica, Liberation Sans and
// Arimo share their widths; Roboto (Android) has its own. Barlow has no
// regular-width 500 or 600 in those faces: 500 is set in the regular, 600
// in the bold, each scaled to that weight of Barlow.
const ARIAL = ["Arial", "ArialMT", "Helvetica", "Liberation Sans", "LiberationSans", "Arimo"];
const ARIAL_BOLD = ["Arial Bold", "Arial-BoldMT", "Helvetica Bold", "Helvetica-Bold", "Liberation Sans Bold", "LiberationSans-Bold", "Arimo Bold"];
const ROBOTO = ["Roboto", "Roboto-Regular", "Roboto Regular"];
const ROBOTO_MEDIUM = ["Roboto Medium", "Roboto-Medium"];
const ROBOTO_BOLD = ["Roboto Bold", "Roboto-Bold"];

/**
 * [family, weight, local faces, size-adjust % for letters, for figures, for
 * the colon]. Figures and the colon have their own: Barlow's tabular figures
 * are narrower than Arial's, its colon wider, and a clock is all of them.
 */
type Fallback = [family: string, weight: number, locals: string[], letters: number, figures: number, colon: number];

export const FALLBACKS: Fallback[] = [
  ["Barlow Fallback", 400, ARIAL, 95.04, 94.76, 122.01],
  ["Barlow Fallback", 500, ARIAL, 96.06, 95.84, 125.25],
  ["Barlow Fallback", 600, ARIAL_BOLD, 91.07, 96.74, 106.6],
  ["Barlow Semi Condensed Fallback", 500, ARIAL, 86.55, 89, 104.74],
  ["Barlow Semi Condensed Fallback", 600, ARIAL_BOLD, 82.35, 91.16, 91.29],
  ["Barlow Fallback Roboto", 400, ROBOTO, 96.25, 93.77, 139.97],
  ["Barlow Fallback Roboto", 500, ROBOTO_MEDIUM, 96.49, 93.78, 131.98],
  ["Barlow Fallback Roboto", 600, ROBOTO_BOLD, 96.67, 93.77, 126],
  ["Barlow Semi Condensed Fallback Roboto", 500, ROBOTO_MEDIUM, 86.94, 87.09, 110.36],
  ["Barlow Semi Condensed Fallback Roboto", 600, ROBOTO_BOLD, 87.41, 88.37, 107.9],
];

/** Barlow's line, as a share of the em: its ascent and descent (no line gap). */
const ASCENT = 1;
const DESCENT = 0.2;

const pct = (value: number): string => `${(value * 100).toFixed(2)}%`;

/**
 * A stand-in's @font-face rules: Barlow's width and line from a local face,
 * the letters, then the figures and the colon each scaled to their own
 * (a later rule wins for the characters in its range). Each keeps Barlow's
 * line: the overrides are divided by the rule's own scale.
 */
export function fallbackFace([family, weight, locals, letters, figures, colon]: Fallback): string {
  const src = locals.map((name) => `local("${name}")`).join(",");
  const rule = (sizeAdjust: number, range?: string): string => {
    const scale = sizeAdjust / 100;
    return (
      `@font-face{font-family:"${family}";font-style:normal;font-weight:${String(weight)};src:${src};` +
      `size-adjust:${sizeAdjust.toFixed(2)}%;ascent-override:${pct(ASCENT / scale)};descent-override:${pct(DESCENT / scale)};line-gap-override:0%;` +
      `${range ? `unicode-range:${range};` : ""}}`
    );
  };
  return [rule(letters), rule(figures, "U+0030-0039"), rule(colon, "U+003A")].join("\n");
}

const STYLE_ID = "reolink-viewer-fonts";
const PRELOAD_CLASS = "reolink-viewer-font-preload";

/** Add the faces and their stand-ins to the document, once; `moduleUrl` is the panel module's URL. */
export function loadFonts(moduleUrl: string, doc: Document = document): void {
  if (doc.getElementById(STYLE_ID)) return;
  const style = doc.createElement("style");
  style.id = STYLE_ID;
  const face = (family: string, weight: number, file: string, range: string): string => {
    const url = new URL(`fonts/${file}`, moduleUrl).href;
    return `@font-face{font-family:"${family}";font-style:normal;font-weight:${String(weight)};font-display:swap;src:url("${url}") format("woff2");unicode-range:${range};}`;
  };
  style.textContent = [
    ...FACES.flatMap(([family, weight, file, ext]) => [face(family, weight, ext, LATIN_EXT_RANGE), face(family, weight, file, LATIN_RANGE)]),
    ...FALLBACKS.map(fallbackFace),
  ].join("\n");
  doc.head.appendChild(style);
}

/** Ask for the first faces at once, before the panel renders; once per document. */
export function preloadFonts(moduleUrl: string, doc: Document = document): void {
  if (doc.querySelector(`link.${PRELOAD_CLASS}`)) return;
  for (const file of PRELOADED) {
    const link = doc.createElement("link");
    link.className = PRELOAD_CLASS;
    link.rel = "preload";
    link.as = "font";
    link.type = "font/woff2";
    link.crossOrigin = "anonymous";
    link.href = new URL(`fonts/${file}`, moduleUrl).href;
    doc.head.appendChild(link);
  }
}
