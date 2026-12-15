// The panel's own look, the Timetable (PRODUCT.md; the direction contract is
// in .impeccable/surfaces). The panel sets these tokens on its host, light or
// dark with Home Assistant's dark mode, and maps Home Assistant's theme
// variables onto them, so every view inside follows without reading HA's
// colours: the band is railway blue, the live board ink, the timetable paper
// (departure-board navy in the dark). Signal red means only "now" and "new";
// the action blue marks only what can be pressed; faults are amber.
import { css, unsafeCSS } from "lit";

/** A mark drawn on the icons' 24 × 24 grid, for a background (which cannot take a colour from a token). */
const mark = (path: string, colour: string, width: number) =>
  unsafeCSS(
    `url("data:image/svg+xml,${encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="${colour}" stroke-width="${String(width)}" stroke-linecap="round" stroke-linejoin="round"><path d="${path}"/></svg>`,
    )}")`,
  );
/** A select's arrow (icons.ts's chevronDown), its stroke 1.5 px at 16 px. */
const arrow = (colour: string) => mark("m5.5 9.5 6.5 6.5 6.5-6.5", colour, 2.25);
/** A ticked checkbox's tick (icons.ts's check, heavier at its size). */
const tick = (colour: string) => mark("m5 12.5 4.5 4.5L19 7.5", colour, 2.8);

/** The panel's own colours and fonts, light and dark (a dashboard card uses them too). */
export const rvTokens = css`
  :host {
    --rv-rail: #1b2a6e;
    --rv-on-rail: #f4f4f1;
    --rv-platform: #1b2a6e;
    --rv-recording: #1b2a6e;
    --rv-on-rail-muted: #b4bbd3;
    --rv-board: #111418;
    --rv-on-board: #f4f4f1;
    --rv-on-board-muted: #a9b0c4;
    /* Red on the board's ink (always dark): now, a detection going on. */
    --rv-on-board-red: #ff4a3d;
    /* On the board's ink: a hairline, and the ink alphas of chrome over video
       (a state label, a corner button, a message over the picture). */
    --rv-board-rule: rgba(244, 244, 241, 0.16);
    --rv-board-veil: rgba(17, 20, 24, 0.74);
    --rv-board-button: rgba(17, 20, 24, 0.6);
    --rv-board-scrim: rgba(17, 20, 24, 0.7);
    --rv-board-button-hover: rgba(17, 20, 24, 0.85);
    /* Under a name at the foot of a picture. */
    --rv-board-shade: rgba(0, 0, 0, 0.72);
    /* The board's edge against the page: nothing on the light ground; in the
       dark, the on-ink hairline (and a deeper ink), so ink and navy read as
       two surfaces. */
    --rv-board-edge: transparent;
    /* What floats over the page (a dialog, the calendar's panel): its shadow. */
    --rv-elevation: 0 12px 40px rgba(0, 0, 0, 0.35);
    --rv-ground: #f4f4f1;
    --rv-ground-2: #e9e9e4;
    --rv-text: #111418;
    --rv-muted: #5d6370;
    --rv-rule: rgba(17, 20, 24, 0.14);
    --rv-rule-strong: #111418;
    --rv-red: #e10600;
    --rv-action: #2140c4;
    --rv-on-action: #ffffff;
    --rv-fault: #f2b100;
    --rv-on-fault: #111418;
    --rv-fault-ink: #8a5a00;
    /* A checkbox or radio that is off, and the marks drawn on controls. */
    --rv-box: transparent;
    --rv-box-rule: #111418;
    --rv-tick: ${tick("#ffffff")};
    --rv-arrow: ${arrow("#111418")};
    --rv-on-board-tick: ${tick("#111418")};
    --rv-on-board-arrow: ${arrow("#f4f4f1")};
    /* Until Barlow has come: local faces sized to its width and line (fonts.ts). */
    --rv-font: Barlow, "Barlow Fallback", "Barlow Fallback Roboto", system-ui, sans-serif;
    --rv-font-cond: "Barlow Semi Condensed", "Barlow Semi Condensed Fallback", "Barlow Semi Condensed Fallback Roboto", Barlow, system-ui, sans-serif;
    --rv-mono: ui-monospace, "SF Mono", Menlo, Consolas, monospace;
    /* The type scale is 13, 15, 17, 22, 28 and 32 px (DESIGN.md, held by
       type-scale.test.ts): words with no size of their own are 15, whatever
       Home Assistant's page is set in. */
    font-size: 15px;
    line-height: normal;
    color-scheme: light;
  }
  :host([dark]) {
    --rv-ground: #0e1530;
    --rv-ground-2: #18224a;
    --rv-text: #eef0f6;
    --rv-muted: #9aa3c0;
    --rv-rule: rgba(238, 240, 246, 0.16);
    --rv-rule-strong: #eef0f6;
    --rv-red: #ff4a3d;
    --rv-action: #8fa6ff;
    --rv-on-action: #0e1530;
    --rv-fault-ink: #f2b100;
    --rv-platform: #3349a8;
    --rv-recording: #5a6cb4;
    --rv-board: #05070b;
    --rv-box: #18224a;
    --rv-box-rule: #9aa3c0;
    --rv-tick: ${tick("#0e1530")};
    --rv-arrow: ${arrow("#eef0f6")};
    --rv-board-edge: rgba(244, 244, 241, 0.16);
    color-scheme: dark;
  }
`;

/** The panel: its tokens, and Home Assistant's theme variables mapped onto them for what is inside. */
export const themeTokens = css`
  ${rvTokens}
  :host {
    --primary-color: var(--rv-action);
    --accent-color: var(--rv-action);
    --primary-text-color: var(--rv-text);
    --secondary-text-color: var(--rv-muted);
    --text-primary-color: var(--rv-on-action);
    --primary-background-color: var(--rv-ground);
    --secondary-background-color: var(--rv-ground-2);
    --card-background-color: var(--rv-ground);
    --divider-color: var(--rv-rule);
    --error-color: var(--rv-fault-ink);
    --warning-color: var(--rv-fault);
    --disabled-color: var(--rv-muted);
    --ha-card-border-radius: 2px;
    --ha-card-box-shadow: none;
    --code-font-family: var(--rv-mono);
    --switch-checked-track-color: var(--rv-action);
    --switch-checked-button-color: var(--rv-action);
  }
`;

/** Every drawn icon's stroke: 1.5 px on the screen, at 15 px or at 26. */
export const iconStyles = css`
  svg.icon {
    stroke-width: 1.5px;
  }
  svg.icon > * {
    vector-effect: non-scaling-stroke;
  }
`;

// Shared element styles, for every view.
export const sharedStyles = css`
  ${iconStyles}
  :host {
    color: var(--rv-text);
    font-family: var(--rv-font);
    font-variant-numeric: tabular-nums;
  }
  ::selection {
    background: var(--rv-action);
    color: var(--rv-on-action);
  }
  /* Bold is the scale's 600, not the browser's 700 (a face Barlow does not load). */
  strong,
  b {
    font-weight: 600;
  }
  /* A section of a page: ruled at the top, no box. */
  .card {
    overflow-wrap: anywhere;
    border-top: 2px solid var(--rv-rule-strong);
    padding: 14px 0 4px;
  }
  h2 {
    margin: 0 0 6px;
    font-family: var(--rv-font-cond);
    font-size: 22px;
    font-weight: 600;
    line-height: 1.15;
  }
  h3 {
    margin: 0 0 4px;
    font-size: 17px;
    font-weight: 600;
  }
  p {
    max-width: 72ch;
  }
  /* Running text: open leading. Labels, rows and buttons keep the face's own. */
  p,
  .muted.small,
  .banner,
  dl.facts dd {
    line-height: 1.45;
  }
  .muted {
    color: var(--rv-muted);
  }
  .small {
    font-size: 13px;
  }
  .badge {
    display: inline-block;
    font-size: 13px;
    font-weight: 500;
    line-height: 20px;
    padding: 0 7px;
    border: 1px solid var(--rv-rule);
    color: var(--rv-text);
    white-space: nowrap;
  }
  .badge.accent {
    background: var(--rv-action);
    border-color: var(--rv-action);
    color: var(--rv-on-action);
  }
  .badge.warning {
    background: var(--rv-fault);
    border-color: var(--rv-fault);
    color: var(--rv-on-fault);
  }
  /* Something to know before pressing, not a fault: amber drawn, not filled. */
  .badge.caution {
    border-color: var(--rv-fault);
    color: var(--rv-fault-ink);
  }
  button {
    font: inherit;
    font-weight: 500;
    min-height: 36px;
    padding: 6px 14px;
    border-radius: 2px;
    border: 1px solid var(--rv-rule-strong);
    background: transparent;
    color: var(--rv-text);
    cursor: var(--rv-pointer, pointer);
  }
  /* Hover fills only where there is hover: a tap leaves none behind. */
  @media (hover: hover) {
    button:hover:not(:disabled) {
      background: var(--rv-ground-2);
    }
  }
  button.primary {
    background: var(--rv-action);
    border-color: var(--rv-action);
    color: var(--rv-on-action);
  }
  @media (hover: hover) {
    button.primary:hover:not(:disabled) {
      background: var(--rv-action);
      filter: brightness(1.1);
    }
  }
  button.danger {
    background: var(--rv-fault);
    border-color: var(--rv-fault);
    color: var(--rv-on-fault);
  }
  button.text,
  button.link {
    min-height: 0;
    background: transparent;
    border: none;
    color: var(--rv-action);
  }
  button.text {
    padding: 6px 4px;
  }
  button.link {
    padding: 0;
    text-align: left;
  }
  @media (hover: hover) {
    button.text:hover:not(:disabled),
    button.link:hover:not(:disabled) {
      background: transparent;
      text-decoration: underline;
      text-underline-offset: 3px;
    }
  }
  button:disabled {
    opacity: 0.45;
    cursor: default;
  }
  button svg {
    display: block;
    width: 20px;
    height: 20px;
  }
  button.with-icon {
    display: inline-flex;
    align-items: center;
    gap: 6px;
  }
  :focus-visible {
    outline: 2px solid var(--rv-action);
    outline-offset: 2px;
  }
  input,
  select,
  textarea {
    font: inherit;
    color: var(--rv-text);
    background: var(--rv-ground);
    border: 1px solid var(--rv-rule-strong);
    border-radius: 2px;
    padding: 5px 8px;
    accent-color: var(--rv-action);
    caret-color: var(--rv-action);
  }
  select {
    appearance: none;
    padding-right: 30px;
    background-image: var(--rv-arrow);
    background-position: right 8px center;
    background-size: 16px;
    background-repeat: no-repeat;
  }
  input[type="checkbox"],
  input[type="radio"] {
    appearance: none;
    box-sizing: border-box;
    width: 18px;
    height: 18px;
    padding: 0;
    vertical-align: -6px;
    border-color: var(--rv-box-rule);
    background: var(--rv-box) center / 16px no-repeat;
  }
  input[type="checkbox"]:checked {
    border-color: var(--rv-action);
    background-color: var(--rv-action);
    background-image: var(--rv-tick);
  }
  /* One of several: round, as everywhere, so it is not taken for a checkbox. */
  input[type="radio"] {
    border-radius: 50%;
  }
  input[type="radio"]:checked {
    border: 5px solid var(--rv-action);
    background-color: var(--rv-on-action);
  }
  input:disabled,
  select:disabled {
    opacity: 0.45;
  }
  /* A phone zooms the page into a field whose type is under 16 px. */
  @media (pointer: coarse) {
    input,
    select,
    textarea {
      font-size: 17px;
    }
  }
  /* The system's own colours (Windows' contrast themes) need its own controls. */
  @media (forced-colors: active) {
    select,
    input[type="checkbox"],
    input[type="radio"] {
      appearance: auto;
      background-image: none;
    }
  }
  a {
    color: var(--rv-action);
    text-underline-offset: 3px;
  }
  code,
  pre {
    font-family: var(--rv-mono);
  }
  .banner {
    padding: 12px 16px;
  }
  /* Notes, advice and banners: lines that end evenly, no word left alone. */
  .note,
  .advice,
  .banner,
  .problem {
    text-wrap: pretty;
  }
  .banner.warning,
  .banner.error {
    background: var(--rv-fault);
    color: var(--rv-on-fault);
  }
  .banner.warning button,
  .banner.error button {
    border-color: var(--rv-on-fault);
    color: var(--rv-on-fault);
  }
  .banner.warning a,
  .banner.error a {
    color: var(--rv-on-fault);
  }
  .banner.info {
    background: var(--rv-ground-2);
  }
  /* More help in the docs, which open in a new tab. */
  .help-link {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    white-space: nowrap;
  }
  .help-link svg {
    width: 15px;
    height: 15px;
  }
  .problem .help-link {
    margin-left: 10px;
  }
  /* An action (Try again) and More help: a row of their own under the words. */
  .problem .acts {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px 14px;
    margin-top: 8px;
  }
  .problem .acts .help-link {
    margin-left: 0;
  }
  /* A problem's technical text, for support, under its plain words. */
  .problem details {
    margin-top: 6px;
    font-size: 13px;
  }
  .problem summary {
    cursor: var(--rv-pointer, pointer);
    font-weight: 500;
  }
  .problem .technical {
    display: block;
    margin-top: 4px;
    font-family: var(--rv-mono);
    white-space: pre-wrap;
    overflow-wrap: anywhere;
  }
  /* Facts as ruled rows: a label, then its value. */
  dl.facts {
    display: grid;
    grid-template-columns: minmax(0, 10em) minmax(0, 1fr);
    margin: 8px 0;
    font-size: 15px;
  }
  dl.facts dt,
  dl.facts dd {
    margin: 0;
    padding: 8px 0;
    border-bottom: 1px solid var(--rv-rule);
  }
  dl.facts dt {
    padding-right: 20px;
    color: var(--rv-muted);
  }
  /* A form: each setting's label in a column, then its controls. */
  .form {
    display: grid;
    grid-template-columns: minmax(0, 12em) minmax(0, 1fr);
    border-top: 1px solid var(--rv-rule);
  }
  .form > .label {
    padding: 13px 16px 13px 0;
    border-bottom: 1px solid var(--rv-rule);
    color: var(--rv-muted);
    font-size: 15px;
  }
  .form > .field {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 2px 22px;
    min-width: 0;
    padding: 8px 0;
    border-bottom: 1px solid var(--rv-rule);
  }
  .form > .field.stack {
    flex-direction: column;
    align-items: flex-start;
  }
  .form select {
    min-height: 36px;
    max-width: 100%;
  }
  label.option {
    display: inline-flex;
    align-items: flex-start;
    gap: 10px;
    min-height: 32px;
    padding: 4px 0;
    box-sizing: border-box;
    line-height: 1.45;
  }
  label.option input {
    flex: none;
    margin: 0;
  }
  label.option.nested {
    margin-left: 28px;
  }
  @media (max-width: 600px) {
    .form {
      grid-template-columns: minmax(0, 1fr);
    }
    .form > .label {
      padding: 12px 0 0;
      border-bottom: none;
    }
  }
  .actions {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
  }
  /* A report to read and copy: a sheet under a rule. */
  pre.report {
    margin: 0;
    padding: 14px 16px;
    max-height: 480px;
    overflow: auto;
    background: var(--rv-ground-2);
    border-top: 2px solid var(--rv-rule-strong);
    font-size: 13px;
    line-height: 1.55;
    white-space: pre-wrap;
    overflow-wrap: anywhere;
    user-select: text;
    -webkit-user-select: text;
  }
  /* A disclosure: its drawn arrow turns when open. */
  summary {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    min-height: 32px;
    cursor: var(--rv-pointer, pointer);
    list-style: none;
    font-weight: 500;
  }
  summary::-webkit-details-marker {
    display: none;
  }
  summary svg {
    flex: none;
    width: 16px;
    height: 16px;
  }
  details[open] > summary svg {
    transform: rotate(180deg);
  }
  * {
    scrollbar-width: thin;
    scrollbar-color: var(--rv-rule) transparent;
  }
`;

/**
 * A camera's number on the board's ink (a tile, the Playback picker): a paper
 * square with ink numerals, the platform chip's shape.
 */
/**
 * What a picture on the board says over itself (a live tile, the recording
 * player): a state label, its name over a shade at the foot, and its square
 * buttons. Each host places them.
 */
export const boardChromeStyles = css`
  .state {
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 3px 8px;
    background: var(--rv-board-veil);
    color: var(--rv-on-board);
    font-size: 13px;
    font-weight: 500;
    line-height: 18px;
    white-space: nowrap;
  }
  .label {
    display: flex;
    flex-direction: column;
    padding: 26px 48px 8px 10px;
    background: linear-gradient(to top, var(--rv-board-shade), transparent);
    color: var(--rv-on-board);
    pointer-events: none;
  }
  .name {
    font-size: 15px;
    font-weight: 500;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .corner-button {
    width: 34px;
    height: 34px;
    min-height: 0;
    padding: 6px;
    border: none;
    border-radius: 2px;
    background: var(--rv-board-button);
    color: var(--rv-on-board);
  }
  @media (hover: hover) {
    .corner-button:hover:not(:disabled) {
      background: var(--rv-board-button-hover);
    }
  }
  .corner-button:focus-visible {
    outline: 2px solid var(--rv-on-board);
    outline-offset: 2px;
  }
  .corner-button svg {
    width: 22px;
    height: 22px;
  }
`;

export const boardNumberStyles = css`
  .board-num {
    min-width: 26px;
    height: 26px;
    padding: 0 5px;
    box-sizing: border-box;
    display: grid;
    place-items: center;
    background: var(--rv-on-board);
    color: var(--rv-board);
    font-family: var(--rv-font-cond);
    font-size: 15px;
    font-weight: 600;
    line-height: 1;
  }
`;
