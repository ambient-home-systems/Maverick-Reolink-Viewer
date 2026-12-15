// Drawn icons: one 24 × 24 grid, rounded ends, and a stroke that stays 1.5 px
// whatever the icon's size (styles.ts's iconStyles). Pictograms
// for the camera's detections, and the controls' glyphs.
import { html, svg, type TemplateResult } from "lit";

const PATHS = {
  person: svg`<circle cx="12" cy="7" r="3.2" /><path d="M5.5 20.5v-1.8a6.5 6.5 0 0 1 13 0v1.8" />`,
  visitor: svg`<path d="M6.2 16.5v-5.3a5.8 5.8 0 0 1 11.6 0v5.3l1.7 1.8H4.5z" /><path d="M10 21a2.1 2.1 0 0 0 4 0" />`,
  vehicle: svg`<path d="M3.5 16.5v-3.8l2.1-5a1.6 1.6 0 0 1 1.5-1h9.8a1.6 1.6 0 0 1 1.5 1l2.1 5v3.8z" /><path d="M3.8 12.5h16.4" /><circle cx="7.6" cy="16.6" r="1.9" /><circle cx="16.4" cy="16.6" r="1.9" />`,
  animal: svg`<circle cx="5.2" cy="11.2" r="1" fill="currentColor" /><circle cx="9.4" cy="6.2" r="1" fill="currentColor" /><circle cx="14.6" cy="6.2" r="1" fill="currentColor" /><circle cx="18.8" cy="11.2" r="1" fill="currentColor" /><path d="M7.6 17.4c0-3 2-5.6 4.4-5.6s4.4 2.6 4.4 5.6c0 1.8-1.5 2.4-2.6 2a5 5 0 0 0-3.6 0c-1.1.4-2.6-.2-2.6-2z" />`,
  package: svg`<path d="M4 7.6 12 3.6l8 4v8.8l-8 4-8-4z" /><path d="m4 7.6 8 4 8-4M12 11.6v8.8M8 5.6l8 4" />`,
  motion: svg`<path d="M3 12.5h3.6l2.3-5.6 4.2 11 2.4-5.4H21" />`,
  picture: svg`<rect x="3.5" y="5.5" width="17" height="13" rx="1.5" /><circle cx="9" cy="10" r="1.6" /><path d="m4 17 5-4.5 3.5 3 3-2.5 4.5 4" />`,
  back: svg`<path d="M19 12H5.5M11 5.5 4.5 12l6.5 6.5" />`,
  chevron: svg`<path d="m9.5 5.5 6.5 6.5-6.5 6.5" />`,
  chevronBack: svg`<path d="m14.5 5.5-6.5 6.5 6.5 6.5" />`,
  chevronDown: svg`<path d="m5.5 9.5 6.5 6.5 6.5-6.5" />`,
  close: svg`<path d="M6 6l12 12M18 6 6 18" />`,
  info: svg`<circle cx="12" cy="12" r="9" /><path d="M12 11v6M12 7.5v.5" />`,
  enterFull: svg`<path d="M4.5 9V4.5H9M15 4.5h4.5V9M19.5 15v4.5H15M9 19.5H4.5V15" />`,
  wall: svg`<rect x="3.5" y="4.5" width="10.5" height="9" rx="1" /><rect x="17" y="4.5" width="3.5" height="9" rx="1" /><rect x="3.5" y="16.5" width="4.5" height="3" rx="1" /><rect x="11" y="16.5" width="9.5" height="3" rx="1" />`,
  exitFull: svg`<path d="M9 4.5V9H4.5M15 4.5V9h4.5M19.5 15H15v4.5M4.5 15H9v4.5" />`,
  play: svg`<path d="M8 5.5v13l10.5-6.5z" fill="currentColor" />`,
  pause: svg`<rect x="7" y="5.5" width="3.5" height="13" rx="0.5" fill="currentColor" /><rect x="13.5" y="5.5" width="3.5" height="13" rx="0.5" fill="currentColor" />`,
  previous: svg`<path d="M6 5.5v13" /><path d="M18.5 5.5 9 12l9.5 6.5z" fill="currentColor" />`,
  next: svg`<path d="M18 5.5v13" /><path d="M5.5 5.5 15 12l-9.5 6.5z" fill="currentColor" />`,
  bookmark: svg`<path d="M7 4.5h10v15l-5-3.7-5 3.7z" />`,
  more: svg`<circle cx="5.5" cy="12" r="1.3" fill="currentColor" /><circle cx="12" cy="12" r="1.3" fill="currentColor" /><circle cx="18.5" cy="12" r="1.3" fill="currentColor" />`,
  plus: svg`<path d="M12 5v14M5 12h14" />`,
  minus: svg`<path d="M5 12h14" />`,
  refresh: svg`<path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3" /><path d="M19.5 4.5v4h-4" />`,
  download: svg`<path d="M12 4v11M7 10.5l5 5 5-5M5 19.5h14" />`,
  recordings: svg`<rect x="3.5" y="5.5" width="17" height="13" rx="1.5" /><path d="m10 9.2 5 2.8-5 2.8z" />`,
  pip: svg`<rect x="3.5" y="5.5" width="17" height="13" rx="1.5" /><rect x="11.5" y="11.5" width="6" height="4.5" fill="currentColor" />`,
  external: svg`<path d="M13.5 4.5h6v6M19.5 4.5l-8 8" /><path d="M17.5 13.5v5a1 1 0 0 1-1 1h-11a1 1 0 0 1-1-1v-11a1 1 0 0 1 1-1h5" />`,
  sound: svg`<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" /><path d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a7.8 7.8 0 0 1 0 11" />`,
  soundOff: svg`<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" /><path d="m15.5 9.5 5 5M20.5 9.5l-5 5" />`,
  check: svg`<path d="m5 12.5 4.5 4.5L19 7.5" />`,
  arrow: svg`<path d="M5 12h13.5M13 5.5l6.5 6.5-6.5 6.5" />`,
  mic: svg`<rect x="9" y="3.5" width="6" height="11" rx="3" /><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v2.5" />`,
} as const;

export type IconName = keyof typeof PATHS;

/**
 * An icon in a line of text, the text's size, said as `label` ("to", "yes"):
 * a mark the type itself does not draw (Barlow is basic Latin and accents).
 */
export function glyph(name: IconName, label: string): TemplateResult {
  return html`<svg class="glyph icon" role="img" aria-label=${label} viewBox="0 0 24 24" width="1em" height="1em" style="vertical-align: -0.125em" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">${PATHS[name]}</svg>`;
}

/** An icon; the CSS sizes it (a button's is 20 px), and iconStyles draws its stroke. */
export function icon(name: IconName): TemplateResult {
  return html`<svg class="icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">${PATHS[name]}</svg>`;
}

const canvasPaths = new Map<IconName, Path2D>();

/**
 * An icon's shapes as one canvas path on its 24 × 24 grid, from the same
 * markup `icon` draws (stroke it as `icon` does). Undefined without Path2D.
 */
export function iconPath(name: IconName): Path2D | undefined {
  if (typeof Path2D === "undefined") return undefined;
  const cached = canvasPaths.get(name);
  if (cached) return cached;
  const path = new Path2D();
  for (const [, tag = "", attrs = ""] of PATHS[name].strings.join("").matchAll(/<(path|circle|rect)\b([^>]*)>/g)) {
    const attr = (key: string): string => new RegExp(`\\b${key}="([^"]*)"`).exec(attrs)?.[1] ?? "";
    const num = (key: string): number => Number(attr(key)) || 0;
    if (tag === "path") path.addPath(new Path2D(attr("d")));
    else if (tag === "circle") {
      path.moveTo(num("cx") + num("r"), num("cy"));
      path.arc(num("cx"), num("cy"), num("r"), 0, 2 * Math.PI);
    } else path.rect(num("x"), num("y"), num("width"), num("height"));
  }
  canvasPaths.set(name, path);
  return path;
}
