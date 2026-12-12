---
version: 1
slug: "frontend-src-reolink-viewer-panel-ts"
primary_target: "frontend/src/reolink-viewer-panel.ts"
related_targets: ["frontend/src/components/live-grid.ts","frontend/src/components/device-list.ts","frontend/src/components/device-page.ts","frontend/src/components/playback-view.ts","frontend/src/components/playback.ts"]
---

# Reolink Viewer panel

Scope: the whole sidebar panel (home view, Playback, events, devices, device
page with overview, live and settings, the live check and soak report).
Mode: Operate.

Audience: Reolink owners on HACS, one camera to several NVRs and hubs, on the
iPhone Companion app and desktop about equally, at home and away.
Jobs, in order: glance at every camera live; review today's events and
recordings. Then settings and camera health.
Constraints: CLAUDE.md rules (camera URLs never reach the browser, HA state is
the truth); initial JS under 200 KB gzipped with other views code-split; no
long task over 50 ms while scrubbing; keyboard and labels throughout; reduced
motion respected. Wrong if it reads as a generic dashboard.

Use scene: in the evening on a phone when the doorbell rings, at a desk in the
day. Video always sits on a dark board; the timetable follows Home
Assistant's light or dark mode (paper by day, departure-board navy by night).
It does not take Home Assistant's theme colours.

## Direction contract

THESIS: The house runs on a timetable. Cameras play on a dark board, and
today's events arrive below as departures: big times, numbered platforms and
a red "now" line. It refuses the card dashboard: soft cards, chips, a
theme-blue header and grey badges.

OWN-WORLD: The shell band is railway blue #1B2A6E. The live board is ink
#111418. The timetable is paper #F4F4F1, or departure navy #0E1530 in dark
mode. Signal red #E10600 means only "now" and "new". One action blue
(#2140C4 on paper, #8FA6FF on navy) marks only what can be pressed.

Type is Barlow, with Barlow Semi Condensed for times and numbers, all in
tabular figures. Square platform chips carry camera numbers. Rows are ruled,
with no cards and no radius over 2px. Hierarchy comes from scale contrast.
Pictograms are drawn per detection type. Tile states use a fixed vocabulary:
Live, Starting, Picture hh:mm, Asleep, Offline, Waiting for a slot.

STORY: The owner opens Reolink and every camera is already playing. Below
the board, today reads like a departure board: what happened, where, and how
long. Events not yet seen stay lit. One tap on a row plays that recording. A
tap on a tile goes full screen. Playback is a tab of its own: pick a camera
by its board number, and its day plays on the same ink board. Devices and
their settings are one tab away.

FIRST VIEWPORT:

- Desktop, 1440:
  - A 64px band holds the title, the Live, Playback, Events and Devices
    tabs, and a 30px clock on the right.
  - The board shows "Live" with playing counts and a Full screen control.
  - Tiles are packed by camera shape on 5 columns: the doorbell runs tall
    and panoramas run wide. Each tile has its number chip at top left, its
    state at top right, and its name at bottom left.
  - Below the board, the paper timetable shows "Today" with its count, a
    camera filter and All events.
  - Then come column labels, the red "21:24 now" line, and rows: a 32px
    time, the pictogram and type, the platform chip and camera, the length,
    and a thumbnail.
- iPhone, 390:
  - A 56px band, with a 44px row of four tabs beneath it.
  - A two-column board.
  - Rows show the time, then type over camera and length, then the
    thumbnail.

Playback's first viewport:

- Desktop, 1440 × 900 (and 1280 × 720, 1920 × 1080: no scroll without the
  admin's details):
  - The band, then the ink board flush under it: the camera picker on one
    row (number chips and names, the chosen one inverted; the others as
    number squares when the names do not fit), then the player in the
    camera's shape (16:9, 4:3, a square doorbell, a wide panorama), no
    taller than the height that leaves the deck on screen, with its number
    chip, state, and sound and full-screen buttons; idle, the newest event's
    picture, a play button and its caption (a panorama's caption at the
    foot-left, its play button 44 × 36 when the frame is under 160px). The camera's name is on the
    picture in full screen only, with an ink rail (previous event, play,
    next event, clock).
  - Under the board, on paper: the day control (‹, "Tue 27 Oct ▾", ›), the
    bare zoom and the 30px position clock ("--:--:--" muted before a time); the 96px timeline, the whole day,
    with the red labelled now line, the hatch after it and the keylined
    playhead; one 40px transport row (bare previous and next around the one
    filled Play; speeds and SD/HD as tabs; picture in picture, the bookmark
    for save event, download), hairlines between the groups. The calendar
    opens as a panel from the day button. Buttons name their keys in
    their tooltips ("Play (Space)"). A problem's Try again is an outlined
    40px button in a row with More help under its words.
  - Beside board and deck, a column of clamp(380px, …, 520px) as tall as the
    window: "Today", the count, the kind filters wrapping, the red
    "21:24 now" rule and the event rows ("New" on the second line), the
    playing one marked by an ink bar.
- A short laptop window, 1366 × 650: the same two columns; the day control
  and the clock join the transport row, the timeline is 88px, and the
  picture is at least 640px wide.
- iPhone, 390:
  - The band and its tab row; the picker as one sideways row (the chosen
    camera named, the others as 44px numbers); the player full width, which
    stays at the top while the page scrolls.
  - The deck: the day control ("Tue 27") and 24px clock, the 88px timeline
    with a 44px zoom column, the transport with the rest under "…"; a
    problem's Try again a full-width 44px button, More help flush left
    under it.
  - The events under a strong rule, the filters one scrolling row faded at
    the cut edge, and at the start once scrolled.
- iPhone held sideways, 844 × 390: the picture fills the window's height and
  stays while the deck and events scroll under it.
- A camera with no recordings, and an address whose camera is gone: the
  board the page's full width, saying so where the picture would be ("This
  camera is no longer in Home Assistant." over "Pick a camera above.").
- Type: Barlow with metric-matched fallback faces, so nothing moves when it
  arrives; Latin Extended files only for names that need them ("Wejście
  główne").

The primary actions are tapping an event row and tapping a tile.

Signature interaction: an unseen event stays lit red until it is opened. The
"now" line follows the clock, and a new event slides in under it. With
reduced motion it appears without sliding.

FORM: Swiss railway timetable and departure board. It is fourth on my
ordered list and was assigned by the roll. seed:7a12c38cdc815d8c.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

## Unresolved

- A cross-camera event feed needs a server command (today the timeline is per
  camera).
- How many cameras before the board pages or scrolls on a phone.
