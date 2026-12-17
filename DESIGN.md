---
name: Reolink Viewer
description: A Home Assistant sidebar panel for Reolink cameras, built as a railway timetable with a live departure board.
colors:
  rail-blue: "#1b2a6e"
  on-rail: "#f4f4f1"
  on-rail-muted: "#b4bbd3"
  platform-navy-dark: "#3349a8"
  recording-blue-dark: "#5a6cb4"
  board-ink: "#111418"
  board-ink-dark: "#05070b"
  on-board: "#f4f4f1"
  on-board-muted: "#a9b0c4"
  paper: "#f4f4f1"
  paper-2: "#e9e9e4"
  paper-text: "#111418"
  paper-muted: "#5d6370"
  paper-rule: "rgba(17, 20, 24, 0.14)"
  paper-rule-strong: "#111418"
  departure-navy: "#0e1530"
  departure-navy-2: "#18224a"
  navy-text: "#eef0f6"
  navy-muted: "#9aa3c0"
  navy-rule: "rgba(238, 240, 246, 0.16)"
  navy-rule-strong: "#eef0f6"
  signal-red: "#e10600"
  signal-red-dark: "#ff4a3d"
  action-blue: "#2140c4"
  on-action: "#ffffff"
  action-blue-dark: "#8fa6ff"
  on-action-dark: "#0e1530"
  fault-amber: "#f2b100"
  on-fault: "#111418"
  fault-ink: "#8a5a00"
typography:
  display:
    fontFamily: "Barlow Semi Condensed, Barlow Semi Condensed Fallback, Barlow, system-ui, sans-serif"
    fontSize: "32px"
    fontWeight: 600
    lineHeight: 1
    fontFeature: "\"tnum\""
  clock:
    fontFamily: "Barlow Semi Condensed, Barlow Semi Condensed Fallback, Barlow, system-ui, sans-serif"
    fontSize: "28px"
    fontWeight: 600
    lineHeight: 1
    fontFeature: "\"tnum\""
  headline:
    fontFamily: "Barlow Semi Condensed, Barlow Semi Condensed Fallback, Barlow, system-ui, sans-serif"
    fontSize: "28px"
    fontWeight: 600
    lineHeight: 1.1
  title:
    fontFamily: "Barlow Semi Condensed, Barlow Semi Condensed Fallback, Barlow, system-ui, sans-serif"
    fontSize: "22px"
    fontWeight: 600
    lineHeight: 1.15
  subtitle:
    fontFamily: "Barlow, Barlow Fallback, system-ui, sans-serif"
    fontSize: "17px"
    fontWeight: 600
  body:
    fontFamily: "Barlow, Barlow Fallback, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    fontFeature: "\"tnum\""
  label:
    fontFamily: "Barlow, Barlow Fallback, system-ui, sans-serif"
    fontSize: "13px"
    fontWeight: 500
    lineHeight: "20px"
  platform:
    fontFamily: "Barlow Semi Condensed, Barlow Semi Condensed Fallback, Barlow, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 600
    lineHeight: 1
  mono:
    fontFamily: "ui-monospace, SF Mono, Menlo, Consolas, monospace"
    fontSize: "13px"
    lineHeight: 1.55
rounded:
  none: "0px"
  knob: "1px"
  sm: "2px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "14px"
  lg: "20px"
  xl: "24px"
  page-bottom: "40px"
components:
  band:
    backgroundColor: "{colors.rail-blue}"
    textColor: "{colors.on-rail}"
    typography: "{typography.title}"
    height: "64px"
    padding: "0 20px"
  band-tab:
    backgroundColor: "{colors.rail-blue}"
    textColor: "{colors.on-rail-muted}"
    typography: "{typography.body}"
    rounded: "{rounded.none}"
    padding: "0 14px"
  band-tab-current:
    textColor: "{colors.on-rail}"
  button-primary:
    backgroundColor: "{colors.action-blue}"
    textColor: "{colors.on-action}"
    rounded: "{rounded.sm}"
    padding: "6px 14px"
    height: "36px"
  button-secondary:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.paper-text}"
    rounded: "{rounded.sm}"
    padding: "6px 14px"
    height: "36px"
  button-secondary-hover:
    backgroundColor: "{colors.paper-2}"
  button-text:
    textColor: "{colors.action-blue}"
    padding: "6px 4px"
  button-danger:
    backgroundColor: "{colors.fault-amber}"
    textColor: "{colors.on-fault}"
    rounded: "{rounded.sm}"
    padding: "6px 14px"
    height: "36px"
  input:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.paper-text}"
    rounded: "{rounded.sm}"
    padding: "5px 8px"
  badge:
    textColor: "{colors.paper-text}"
    typography: "{typography.label}"
    rounded: "{rounded.none}"
    padding: "0 7px"
  badge-accent:
    backgroundColor: "{colors.action-blue}"
    textColor: "{colors.on-action}"
  badge-warning:
    backgroundColor: "{colors.fault-amber}"
    textColor: "{colors.on-fault}"
  badge-caution:
    textColor: "{colors.fault-ink}"
  platform-chip:
    backgroundColor: "{colors.rail-blue}"
    textColor: "{colors.on-rail}"
    typography: "{typography.platform}"
    rounded: "{rounded.none}"
    size: "26px"
  tile-number-chip:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.board-ink}"
    typography: "{typography.platform}"
    rounded: "{rounded.none}"
    size: "26px"
  filter-chip:
    textColor: "{colors.paper-text}"
    rounded: "{rounded.none}"
    padding: "0 12px 0 5px"
    height: "34px"
  filter-chip-pressed:
    backgroundColor: "{colors.paper-text}"
    textColor: "{colors.paper}"
  toggle:
    rounded: "{rounded.sm}"
    width: "46px"
    height: "26px"
  toggle-on:
    backgroundColor: "{colors.action-blue}"
    textColor: "{colors.on-action}"
  live-board:
    backgroundColor: "{colors.board-ink}"
    textColor: "{colors.on-board}"
    padding: "16px 24px 28px"
  timetable-row:
    textColor: "{colors.paper-text}"
    height: "68px"
    padding: "0 8px"
  camera-picker:
    backgroundColor: "{colors.board-ink}"
    textColor: "{colors.on-board}"
    typography: "{typography.body}"
    rounded: "{rounded.none}"
    padding: "0 14px 0 4px"
    height: "34px"
  camera-picker-chosen:
    backgroundColor: "{colors.on-board}"
    textColor: "{colors.board-ink}"
  player-chrome:
    backgroundColor: "{colors.board-ink}"
    textColor: "{colors.on-board}"
    typography: "{typography.label}"
  playback-timeline:
    textColor: "{colors.paper-text}"
    typography: "{typography.label}"
    height: "96px"
  playback-deck:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.paper-text}"
    rounded: "{rounded.sm}"
    height: "40px"
  banner-warning:
    backgroundColor: "{colors.fault-amber}"
    textColor: "{colors.on-fault}"
    padding: "12px 16px"
---

# Design System: Reolink Viewer

## Overview

**Creative North Star: "The House Timetable"**

The panel reads like a Swiss railway station (FORM seed `seed:7a12c38cdc815d8c`). A railway-blue band carries the title, four tabs (Live, Playback, Events, Devices) and a big clock. Below it, the cameras play on an ink departure board, and the day's events run as a timetable on paper: big condensed times, numbered platforms and a red line for "now". Hierarchy comes from scale contrast and from rules between rows. It does not come from boxes, shadows or tinted cards.

The timetable follows Home Assistant's dark mode (paper by day, departure navy by night), but the panel never takes Home Assistant's theme colours. It sets its own tokens on its host and maps HA's variables onto them, so HA's own elements inside the panel fall in line. Video never follows the mode: it always sits on ink. The type is dense and tabular, and every number lines up. Words are plain: tile states, grade words and settings labels each come from a fixed, everyday vocabulary.

The build rejects the card dashboard: soft rounded cards, pill chips, a header in the theme's colour, and grey badges with no meaning.

**Key Characteristics:**
- Three fixed grounds: the rail band, the ink board and the paper (or navy) timetable.
- Ruled rows and ruled sections, with no card boxes. Corners are square or 2px.
- Barlow for words. Barlow Semi Condensed for times, numbers, titles and the clock. Tabular figures everywhere.
- Square platform chips number the cameras in the same way across the board, the timetable, the filters and device pages.
- Every colour has one meaning: red for now and new, blue for what can be pressed, amber for faults.

## Colors

The palette is railway signage: one deep rail blue, an ink board, paper, and three signal colours that each carry one meaning.

### Primary
- **Rail Blue** (rail-blue): the shell band, the platform chips and the recording spans on the playback timeline. It is the panel's identity, and it never marks an action. In dark mode, platform chips lift to **Platform Navy** (platform-navy-dark) and recordings to **Recording Blue** (recording-blue-dark) so they stay readable on navy.
- **Action Blue** (action-blue on paper, action-blue-dark on navy): marks only what can be pressed or is pressed: primary buttons, text and link buttons, focus rings, selection, switches that are on, the accent badge and HA's mapped `--primary-color`.

### Secondary
- **Signal Red** (signal-red, signal-red-dark on navy): means "now" and "new" and nothing else. It is used for the red now line across the timetable and the timeline, for the times of events that have not been opened, and for the "New" tag.

### Tertiary
- **Fault Amber** (fault-amber with on-fault text): warning and error banners, the danger button, the warning badge, the failed-search note, the error toast, and the top rule of a confirmation dialog. **Fault Ink** (fault-ink on paper; on navy it becomes fault-amber) is amber used as text: the "Slow" grade, the "Asks first" badge and HA's mapped `--error-color`.

### Neutral
- **Board Ink** (board-ink): the live board, the Playback board (the picker and the player), the Details snapshot frame, the empty player and toasts. In dark mode it deepens to **Board Ink Dark** (board-ink-dark) with a 1px on-ink hairline (`--rv-board-edge`) at its edge, so ink and navy read as two surfaces. (The timeline's hover readout is not board ink: it is a paper-text box with ground text, so it turns over with the page in the dark.) Text on it is **On-Board** (on-board), with **On-Board Muted** (on-board-muted) for counts and notes.
- **Paper** (paper) and **Paper 2** (paper-2): the timetable ground, and the hover, report-sheet and info-banner ground on it. **Paper Text** (paper-text) is ink. **Paper Muted** (paper-muted) is used for secondary text, column labels and fact labels.
- **Departure Navy** (departure-navy) and **Navy 2** (departure-navy-2): the same roles in dark mode, with **Navy Text** (navy-text) and **Navy Muted** (navy-muted).
- **Rules**: hairlines (paper-rule or navy-rule, 1px) between rows, and strong rules (paper-rule-strong or navy-rule-strong, 1-2px) over sections, tables and outlined controls.
- **On Rail** (on-rail) and **On Rail Muted** (on-rail-muted): band text, with the current tab in full and the others muted.

### Named Rules
**The One Meaning Rule.** Red means now or new. Blue means pressable. Amber means a fault; drawn rather than filled, something to know before pressing. A colour is never used for decoration or for any other meaning.

**The Own Theme Rule.** The panel sets its tokens on its host, light, or dark when HA's dark mode adds the `dark` attribute. It maps HA's variables onto those tokens and never the reverse.

**The Ink Board Rule.** Video and camera pictures always sit on board ink: the Live board, the Live tab, the Details snapshot frame, and the Playback board with its player, including when it is empty or says why there is nothing to play. Thumbnails sit on ink while they load. They never sit on paper or navy.

## Typography

**Display Font:** Barlow Semi Condensed (with its metric-matched fallback, Barlow, system-ui, sans-serif)
**Body Font:** Barlow (with its metric-matched fallback, system-ui, sans-serif)
**Label/Mono Font:** ui-monospace, SF Mono, Menlo, Consolas (reports and logs only)

**Character:** Station signage. A sturdy grotesque for words, with its semi-condensed cut for anything you read at a glance: times, numbers, titles. Both faces are self-hosted as woff2 (weights 400/500/600 and condensed 500/600, OFL, Barlow 1.408 from @fontsource 5.3.1, recorded beside OFL.txt), with no CDN. Each face comes in two files chosen by `unicode-range`: Latin, and Latin Extended (Polish, Czech, Turkish and the like), which is fetched only when a name on the page needs it. Barlow 400, Barlow 500 and Barlow Semi Condensed 600 are preloaded when the panel's module runs. Until a file arrives, and wherever it cannot, the text is set in a fallback face: Arial (or Helvetica, Liberation Sans, Arimo), else Roboto, scaled with `size-adjust` and given Barlow's ascent (1.0), descent (0.2) and line gap (0) through the overrides, with its own scale for figures and for the colon, so that a line keeps its width within 2% and nothing moves down when Barlow swaps in (`scripts/font_check.cjs`). The fallbacks sit in `--rv-font` and `--rv-font-cond` before `system-ui`. The host sets `font-variant-numeric: tabular-nums`. `strong` and `b` are 600. Notes, advice and banners wrap with `text-wrap: pretty`; the short messages centred on the board with `balance`. The interface's text is basic Latin plus a short list (· … × – — “ ” ° ± and accented Latin letters): arrows, ticks and other signs are drawn from `icons.ts`, and paths are written with " > " (a test holds this; `pre.report` text is exempt).

### Hierarchy
- **Display** (condensed 600, 32px, line-height 1): the departure times in timetable rows (22px in a narrow container). Times in the playback event list use the same style: 22px in its 380px column, 32px when the list is 640px or wider.
- **Clock** (condensed 600, 28px, line-height 1): the band clock and Playback's position clock (both 22px narrow). On Playback the band clock steps down, to 22px (17px narrow), so the position clock is the one to read.
- **Headline** (condensed 600, 28px, line-height 1.1): page titles (h1). The board's "Live", "Events", "Devices" and a device's name are all this size, on a phone too; a device's number chip is 30px square with a 17px number.
- **Title** (condensed 600, 22px, line-height 1.15): section titles (h2), the timetable's "Today", the band title (22px on a phone too), check headlines and dialog titles.
- **Subtitle** (Barlow 500/600, 17px): h3 and the names in rows (a check, a device, a setting, an event's type).
- **Body** (Barlow 400/500, 15px): everything else: rows, camera names, buttons, tabs, counts, facts, form labels and advice. It is the panel's base size, set on its host (Home Assistant's page is 14px). A field is 17px under a finger, as a phone zooms into smaller type. An event's length in the Playback list, and "Picture 2 of 3" on the board, are condensed 600. Paragraphs stop at 72ch.
- **Label** (Barlow 500, 13px, 20px line): badges, tile states, column labels, small notes and the grade key. Sentence case, no tracking.
- **Platform** (condensed 600, 15px): the numbers in platform and tile chips (13px when small).
- **Mono** (13px, 1.55): `pre.report` support details and logs.

### Named Rules
**The Condensed Numbers Rule.** Every time, count chip, clock and title uses the semi-condensed face at 600. Running words use Barlow.

**The Scale Not Weight Rule.** Hierarchy comes from six size steps (32, 28, 22, 17, 15, 13), and no other size is used (`type-scale.test.ts` holds this; the dashboard cards' editors keep Home Assistant's type). Weights stay between 400 and 600.

**The Open Text Rule.** Running text (paragraphs, notes, advice, banners, lists of sentences) has a line-height of 1.45. Labels, rows, buttons and titles keep a tight line.

## Layout

The page is a vertical stack: the band (64px, or 56px plus a 44px tab row when narrow), then the content. On Live and Events, the ink board and the paper timetable each run the full panel width, padded 24px (12px under 600px). Playback puts its board (the camera picker, then the player) flush under the band, the deck (day control and clock, timeline, transport) under it on paper, and the day's events in a column beside them from a 1040px container, as tall as the window; under 600px the player stays at the top while the events scroll under it, and the side padding is 14px. Playback's proportions are fixed, not measured (`playback/layout.ts`): a 56px board head (the picker), a 226px deck (158px in a short window), the picture's 14px foot, and a picture height cap `--cap` of what the window has left after them, at least 200px (`max(240px, 42dvh)` in a short window). The picture is the camera's shape (`--ratio`: the board's picture ratio, else the poster's or video's own size, else 16:9, kept while it plays), at most `--cap` tall, so a non-admin page does not scroll at 1280 × 720, 1366 × 650, 1440 × 900 or 1920 × 1080. The events column is `clamp(380px, 100cqw − cap × 16/9 − 48px, 520px)`. A short window (`max-height: 760px`, two columns) moves the day control and the clock into the transport row and draws the compact 88px timeline. A phone held sideways (`max-height: 480px`, one column) keeps the picture sticky at the window's full height. Devices and device pages are centred at 1100px max with 20px/24px/40px padding and a 20px gap between sections. The finish review noted this difference and it was left as is.

The live board packs tiles by camera shape on a dense grid: a doorbell or square camera spans two rows, a panorama spans two columns, and tall cameras are placed first. It leaves no empty cell: `live/board-layout.ts` tries 2 to 5 columns and gives some one-cell cameras a 2 × 2 tile (or one of them 3 × 3), and takes the full board with the largest pictures that fits the window's height less 236px, so "Today" stays in sight; of those alike, the one whose numbers read in order. One camera is shown whole, centred, as large as that height allows; on a phone a doorbell may take the full width (2 × 4). Cameras that wait for a tap are the last to grow. A square picture in its taller cell sits at the top, so the name is on the ink under it. Each tile has its number chip at top left, its state at top right, and its name at bottom left over a gradient.

The timetable row is a five-column grid (84px time, 112px picture, 1.3fr event, 1fr camera, 72px length, 20px gaps, 76px rows). **Motion gives way:** events in a row that saw nothing but motion share one 44px line (a muted condensed 17px time range, "Motion only", the count, "N new" in red, the cameras' 20px chips, a chevron) that opens to their rows, and one alone is a 44px line with no picture. A day of nothing but motion keeps its full rows, and so does an unusual event. A live tile's last event follows the same rule, and so does Playback's event list. Its words and thumbnails stand on the page's own edges, under the title and over the rules; only the hover fill runs 8px past them (4px in a narrow container). Under a 640px container it folds to time, type over platform and length, and the thumbnail. Forms and facts are two-column ruled grids (12em or 10em label, then value) and collapse to one column under 600px.

Spacing runs on 4, 8, 14, 20 and 24px, with 40px at page ends. Breakpoints: HA's `narrow`, `600px` media, a `640px` container (timetable and the playback list), a `260px` container (small tiles), and on Playback a `600px` and a `1040px` container (phone, and the events beside the board), a `576px` container (the compact timeline), a `640px` transport container (the compact transport) and two viewport heights, `760px` (a short window) and `480px` (a phone sideways). Width breakpoints are container queries; only heights ask the viewport. In a narrow container every Playback control is at least 44 × 44.

## Elevation & Depth

The system is flat. Depth comes from the three grounds (rail, ink, paper) and from rules. Sections are a 2px strong rule at the top with no box, and rows are separated by hairlines. Shadows appear only on things that float over the page.

### Shadow Vocabulary
- **Toast** (`box-shadow: 0 6px 20px rgba(0, 0, 0, 0.28)`): the bottom-centred ink toast.
- **Dialog** (`box-shadow: 0 12px 40px rgba(0, 0, 0, 0.35)`, `--rv-elevation`): the settings confirmation over an ink scrim (rgba(17, 20, 24, 0.55)), and Playback's calendar panel, which floats from the day button.

### Named Rules
**The Ruled Not Boxed Rule.** A section is a strong top rule and a row is a hairline. Nothing that sits in the flow gets a shadow or a filled card.

## Shapes

Shapes are square and rectilinear. Buttons, inputs, tiles and switches use a 2px radius. Chips, badges, tabs, rows and the band use none. The switch knob is a 1px square, and the tile's Live dot is a square. Tabs mark the current one with a 3px inset underline: on-rail in the band, ink in device tabs. Disclosures use a drawn chevron that turns 180° when open. Icons are drawn on one 24×24 grid with one stroke, 1.5px on the screen at every size (`iconStyles`, a non-scaling stroke; round caps and joins), at 20px in buttons and 22px in rows. A detail too small for the stroke is solid (the paw's toes). The detection pictograms (person, visitor, vehicle, animal, package, motion) are drawn per type.

## Components

### Buttons
- **Shape:** squared (2px), at least 36px tall, 6px 14px padding, weight 500.
- **Primary:** filled action blue with on-action text. Hover brightens it (`filter: brightness(1.1)`).
- **Secondary (default):** transparent with a 1px strong rule border and ink text. Hover fills it with paper 2.
- **Text / Link:** action-blue text with no border. Hover adds an underline (3px offset). Labels name the action.
- **Danger:** filled fault amber with on-fault text.
- **Focus:** a 2px action-blue outline at 2px offset everywhere. Inset on rows and tabs, and on-rail or paper on dark grounds.
- **Disabled:** 0.45 opacity.

### Chips
- **Platform chip:** a solid rail-blue square (26px, or 22/20px) with an on-rail condensed number. It identifies a camera wherever the camera appears.
- **Tile number chip:** the same shape in paper with ink numerals, on the board.
- **Filter chip:** square, a 1px hairline border, 34px tall, often led by a platform chip or pictogram. When pressed (`aria-pressed="true"`) it fills with ink and the text turns paper. The SD/HD segments and the playback type filters follow the same rule.

### Badges
- **Style:** plain hairline-bordered labels (13px/500, 20px line, 0 7px). **Accent** is filled action blue. **Warning** is filled amber. **Caution** ("Asks first") is outlined in amber with fault-ink text: nothing is wrong yet. Plain badges in Settings carry plain words ("Read only", "Turned off", "Through <NVR>", "N settings").

### Cards / Containers
- **Corner Style:** none. A section is `border-top: 2px` strong rule with 14px top padding.
- **Background:** the page ground. The only filled containers are pre.report sheets (paper 2 under a strong rule), info banners (paper 2) and fault banners (amber).
- **Internal Padding:** 14px top, 4px bottom. Banners use 12px 16px.

### Inputs / Fields
- **Style:** a 1px strong rule border, 2px radius, the page ground, 5px 8px padding. Accent and caret use action blue.
- **Select:** the same field with the drawn chevron at its right (`--rv-arrow`; `--rv-on-board-arrow` on ink), never the browser's own arrow.
- **Checkbox and radio:** drawn, 18px, a 1px strong rule (navy-muted on navy-2 in dark mode). A checkbox is square and fills with action blue and a drawn tick; a radio is the one round control, with a thick action-blue ring. On the Wall's ink, a ticked box is paper with an ink tick.
- **Slider:** a 2px muted track, action blue up to the knob, and a 10×20 action-blue knob with a 1px radius.
- **Contrast themes:** under `forced-colors`, selects, checkboxes, radios and sliders go back to the system's own.
- **Switch:** a 46×26 squared rail with an 18px muted square knob. When on, the rail fills with action blue and the knob is on-action. The knob slides 0.15s `cubic-bezier(0.16, 1, 0.3, 1)`, with no movement under reduced motion.
- **Form grid:** a ruled two-column grid, muted 15px labels, and options as `label.option` rows (32px min, nested by 28px).

### Navigation
- **Band:** a rail-blue band (64px) with the condensed 22px title, four tabs (Live, Playback, Events, Devices; 15px, on-rail-muted, then on-rail with a 3px on-rail underline when current) and the condensed clock pushed right. When narrow, the tabs wrap to a full-width 44px row of four equal tabs.
- **Device tabs:** a camera's page has three (Live, Settings, Details: the picture first, what it is made of last); an NVR's has Overview and Settings. A camera's has a **Recordings** text button with the drawn recordings icon beside its name, which opens the camera on Playback.
- **Device tab strip:** muted text over a strong bottom rule. The active tab is ink with a 3px ink underline, 44px tall, and scrolls horizontally.

### Live Board (signature)
An ink field with a condensed "Live" title, a "N of M playing" count (or "N cameras" before any plays) and a Full screen text button. Tiles are board ink, so a picture that does not fill its tile leaves no bars (black only in full screen), 2px corners, 16:9 unless packed tall or wide. The tile state label sits on 74% ink at top right and uses a fixed vocabulary (Live with a square dot, Starting, Retrying, Picture hh:mm, Asleep, Offline with an amber square, Waiting for a slot). A tile that cannot play says why over its picture on 55–70% ink: a condensed 17px line ("Offline since 06:31", "The camera did not answer."), then what to do in small text, which a small tile leaves to the camera's own view; its number, state and name stay above it. On the board "Live" is said for 4s, then only its 7px square stays, without its ground (the word comes back under the pointer, and is always there for a screen reader); "Starting" shows from one second on; every other state keeps its words. Under the name is the camera's last event today: the pictogram, the time in condensed 15px/600 and what was seen in 13px, on-board; on signal red with ink text until this user has opened it (new); it fills with on-board under the pointer. A tile 260px wide or less names only the first thing seen. With a mouse or the keyboard it is a button that plays the recording; under a finger the whole tile is one target. Beside the count, where there is a mouse and room, 13px muted text says "Press a camera's number to fill the screen". Corner buttons are 34px squares on 60% ink and show on hover where the device has hover. Video fades in over 0.3s.

### The Wall
Video only, on board ink, nothing to scroll. A picture fills its cell only where that crops at most 15% of its height (`wall/geometry.ts`, `MAX_CROP`) and never its sides; otherwise it is whole. A whole picture wider than its cell sits at the cell's top, so the number and the state are on it and the name on the ink under it; in a cell much taller than the picture it stays in the middle. The layout form's main button, **Save**, is filled on-board with ink text; the others are outlined or bare in on-board. No control on ink takes its colour from the page's paper.

### Timetable (signature)
A head with "Today", the count (led by "N new" in signal red at 600 while any is), "Mark all seen" and "All events". Below it: a camera filter row of filter chips, muted 13px column labels over a strong rule, then a red "hh:mm now" line (condensed 15px label, then a 2px red rule). Rows show the condensed time, the pictogram and type, the platform chip and camera, the muted length and, beside the time, a 112×63 picture. An unusual row says why in short under it ("Seen twice in 3 weeks"), which opens the whole reason. In a narrow container the count goes under the title, so the buttons keep to one line. An unseen row keeps its time in signal red with a red "New" tag until it is opened. A new row arrives with a 0.5s slide from -8px (`cubic-bezier(0.16, 1, 0.3, 1)`) and appears without moving under reduced motion. The playback event list uses the same rows (hh:mm, no seconds; thumbnails on ink, 84 wide, 104×58 from 640px) and marks the current row with an inset 3px ink bar at its left and a "Selected", "Starting" or "Playing" tag; its row hover fades over 0.15s. On today the same red "hh:mm now" rule sits above the first row.

### Day Chart (signature)
The Events tab's day at a glance, after a railway's graphic timetable: one 28px line per camera that saw something, midnight to midnight, under condensed 13px hours (every 3; every 6 on a phone). The day so far is paper 2, with the red now line at its end and its time over it. A mark is at least 4px wide and stands on its line: 20px in ink for a person, vehicle, animal, package or ring; 8px muted for motion alone; signal red until opened; 20% when the filters leave it out. Pointing at a mark outlines it in action blue and floats its picture on ink (224px, the elevation shadow); pressing it plays the recording. The camera names at the left are the list's camera filter (ink when pressed). The marks are for a pointer only: the list has every event for the keyboard and a screen reader. Under 640px the names are a scrolling row of filter chips and every camera shares one 44px line, whose press brings the nearest event's row into view.

### Settings beside the picture
From 860px a camera's settings have a 340px column that stays in sight: the camera live on ink, then the groups as a ruled list of text buttons with their counts. Narrower, the picture (420px at most) sticks over the Image group only. Where the window is under 600px tall it scrolls away. A setting's full explanation opens under it from an (i) by its name.

### Nothing set up yet
The first start is the board as it will be: ink edge to edge, a headline, one primary link to Home Assistant's own add step, and four empty numbered places. It is never a fault, so never amber.

### Playback Deck
The paper under the Playback board. Every control is one height, 40px (44px in a narrow container). The day line has the day control (‹, the day as "Tue 27 Oct ▾", or "Tue 27" under 600px, ›, and Today), the zoom (bare "−", the span in condensed 13px, "+"; at 45% when it can go no further) and the 28px clock at the right. The transport row has bare Previous and Next event buttons (no border; a paper-2 fill on hover and press) around **Play**, the one filled action-blue button; then the speeds and the quality as tabs (condensed 15px/600, muted, the current one ink with a 3px ink underline); then picture in picture, Save event (the bookmark) and Download as bare icon buttons. 1px hairlines, 8px in from top and bottom, divide the groups. Backgrounds ease over 0.15s (none under reduced motion). The day button opens the calendar as a panel anchored under it (above it beside the events column): ground, a strong rule, the dialog shadow; it takes the focus, and closes on a pick, Escape or a press outside, giving the focus back to the day button. Notices (the storage warning first, then a problem) sit at the top of the deck. A problem's action and "More help" are a row of their own under its words, 8px below them: **Try again** is an outlined 40px button (a day not read reads it again; a start that failed asks for it again), a full-width 44px one under 600px with "More help" under it, flush left. Under 600px a banner's "More help" alone is also on a line of its own, flush left, 8px under the words. Before a time is chosen the clock reads "--:--:--" in the muted colour. The transport's buttons name their key in their tooltip ("Play (Space)", "Previous event (,)", "Next event (.)", and on the picture "Mute (M)" or "Unmute (M)", "Full screen (F)"; the accessible names stay "Sound off" and "Sound on"), and carry it in `aria-keyshortcuts`. The board says what the day control says: "Reading today's recordings…", "Nothing was recorded yesterday.", "Nothing was recorded on Tuesday 27 October.". The event filters scroll sideways in one column and fade over 40px at the end with more past it, and at the start once scrolled. The Events tab keeps its calendar inline.

### Playback Timeline
A canvas strip, 96px tall (88px in a container of 576px or less, or in a short window): a 22px label row, a 36px recording lane on a paper-2 track that runs from the day's start to now and no further, a 24px event lane, then the strong base rule. Recordings are rail-blue spans (recording-blue-dark on navy) at least 3px wide; events are ink marks 16px tall and at least 8px wide; motion alone is an 8px muted mark on the same foot, drawn first, with no pictogram. The one under the playhead is full lane height in ink, and an ink mark 28px or wider carries its detection pictogram (drawn from `icons.ts`). In the dark, a wide mark is an outline with its pictogram. Ticks and their labels run only within the day so far: Barlow Semi Condensed 600 at 13px in ink, at least 72px apart, from 1-minute steps. A tick's hairline starts 4px down, or under the label row where the now label or the hover readout is beside it. The now line is a 2px signal-red rule labelled "21:24 now" in red beside it; nothing after it can be chosen. The time after now is hatched with 8px diagonal rules in the hairline colour. The playhead is a 2px ink line on a 2px ground keyline each side under a 14 × 8 ink flag (a mark's pictogram moves off the line and its keyline, or is left out where there is no room), kept inside the strip; no label sits under the flag, and the now label moves to the other side of the now line, or is left out, rather than touch the flag at any zoom. A day opens on the whole day in both styles, and the 24 h step is always the whole day. The zoom sits on the day line, left of the clock; at 576px and less it is a column of two 44px buttons at the strip's right. A zoom step eases over 120ms, and a picked event glides into view over 200ms (neither under reduced motion, nor while dragging). In the centred style the view is clamped to the day, so near the day's ends the playhead moves; in the moving style, zoomed in, the view moves on when the playhead leaves 20–80% of the strip. Zoomed in on today (moving style), the view ends no more than a twentieth of its span past now, so the hatched future never fills the strip. The hover readout is drawn like the flag, an ink box in the label row with ground text ("20:58:12 · no recording" where nothing was recorded; over an event's mark, "19:40 · Person · 0:30", with the mark drawn at full lane height), kept inside the strip, over a muted 1px guide line; no tick label is drawn under it, and it has no shadow. The slider's value text names the event at the playhead. Ctrl or Cmd with the wheel, or a pinch, zooms; the wheel alone scrolls the page.

### Camera Picker
The first row of the Playback board, on ink: a radio group of square outlined buttons (34px, 1px board rule, 15px/500 on-board), each a paper tile number chip and the camera's name in the board's order. The chosen camera fills with on-board and its text and chip invert. A camera with nothing to play is quiet: a 45% chip and an on-board-muted name. One Tab stop; the arrow keys move between cameras and 1 to 9 choose by number. Every name shows: in one row, else in two (the board head is then 98px, `--picker-row`, and the picture that much lower in its cap). In a short window, or where two rows do not hold them, the cameras not chosen show their number alone (34px squares) in one row. Under 600px it is one row of 44px chips with their names, which scrolls sideways and fades over 40px where it is cut.

### Player Chrome
The Playback player is a frame in the camera's shape (`aspect-ratio: var(--ratio)`), centred on the board, with a 1px on-ink hairline (`--rv-board-edge`) on the board's right and bottom in dark mode where something is beside it (two columns, a phone held sideways); in one column, and on a board the page's full width, there is none, so no stub shows beside a frame narrower than the board. It wears a live tile's chrome on ink: the state at top right from a fixed vocabulary (Starting, Paused) on 74% ink, kept inside the frame with an ellipsis, a 56px board gradient at the foot, and two corner buttons at bottom right (sound and full screen; 34px, 44px under 600px) with an on-board focus ring. Idle, the chosen event's picture shows under a large on-board play button (56 × 44) and a condensed 17px caption on the veil ("20:58 Person · Doorbell · 1:25"). What is true in place of a picture is said in the middle on the scrim: a condensed 17px line, then advice in 13px on-board-muted ("Reading Tuesday's recordings…", "Nothing was recorded on Tuesday 27 October.", why a start failed, a camera with no recordings over its snapshot). The camera's number chip and name are not on the picture (the picker says them, and cameras write their date in that corner) except in full screen. With no picture, the gradient and the corner buttons go. A day with nothing recorded has one outlined on-board button under its line, to the last day with recordings ("Show yesterday"). In full screen a 56px ink rail runs along the foot: Previous event, Play or Pause (filled on-board), Next event and a condensed 22px clock, then the name, with the corner buttons at its right end. The chrome and the rail fade out after 3 still seconds while playing (not while paused) and come back on any pointer move, press or focus. What the board says when something failed is a short title only ("Could not read this day", "Could not start this recording"): why, and what to do, is said once, in the deck's banner, and the event list shows nothing. A camera with no recordings uses the same frame and grid: its snapshot in the frame, a condensed heading over it, and the advice at body size on paper under it. The pictures of a camera's events, where its recordings cannot be played, use the same board: the picture, "Picture 2 of 3" as the state, and the event as the caption.

### Plain Summaries
The checks open with a condensed headline that names the slow camera when there is one. A ruled list follows, with an 86px grade column using fixed grade words: Good, Fine, Slow, Problem, Note, Not yet. **Problem** is filled amber, **Slow** is boxed in amber with fault-ink text, and **Note** and **Not yet** are muted. A 13px muted key sits under each summary, with a "Details for support" disclosure under it that opens a pre.report sheet with 24-hour stamps.

## Do's and Don'ts

### Do:
- **Do** take colours from the `--rv-*` tokens on the host, with light values and the `[dark]` overrides. Never read HA theme colours.
- **Do** put any picture or video on board ink, with a 10px ink margin around snapshots.
- **Do** number cameras with square platform chips, using the board's order everywhere.
- **Do** separate sections with a 2px strong top rule and rows with 1px hairlines.
- **Do** set times, numbers and titles in Barlow Semi Condensed 600 with tabular figures.
- **Do** show a pressed or selected filter by filling it with ink and turning its text paper.
- **Do** use the fixed vocabularies (tile states, grade words, plain settings words) and name buttons for their action.
- **Do** honour reduced motion: the arrival slide, the knob slide, the video fade, the deck's background ease and the timeline's zoom and glide all switch off.
- **Do** make every control a real button or input with a name that contains what it shows, and give each widget one Tab stop with the arrow keys inside it (timeline, calendar, tabs). A dialog takes the focus, closes on Escape and gives the focus back.
- **Do** send people to the user docs with an underlined link and the drawn `external` icon ("More help" on a problem, the Help rows on Devices), opening this release's docs in a new tab. On amber, links take on-fault text.

### Don't:
- **Don't** use signal red for anything except now and new, or action blue for anything that cannot be pressed.
- **Don't** use a radius over 2px on surfaces or controls, and don't use pill chips or soft rounded cards. Round forms belong only inside the drawn icons.
- **Don't** add shadows to anything in the page flow. Shadows are for toasts and dialogs only. (An inset 3px bar, as on the playing row, is a rule, not a shadow.)
- **Don't** use grey badges as decoration. A badge carries a plain word or a meaning colour (accent or warning).
- **Don't** place video on paper or navy, or let it follow light mode.
- **Don't** use icon fonts or text glyphs as icons. Draw them on the 24×24 grid in `icons.ts`, with the 1.5px stroke.
