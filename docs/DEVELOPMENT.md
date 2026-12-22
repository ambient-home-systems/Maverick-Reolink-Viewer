# Development

## Layout

```
custom_components/reolink_viewer/
  manifest.json      # depends on reolink, ffmpeg, frontend, http, panel_custom, websocket_api
  __init__.py        # setup and unload, as a short list of named steps
  services.py        # builds the runtime data's services; prepares and shuts them down
  panel.py           # static path, sidebar panel, the dashboard card's module
  models.py          # runtime data of the config entry
  config_flow.py     # single instance, needs the Reolink integration; options in sections
  const.py
  bridge.py          # ONLY module that touches the Reolink integration's internals
  devices.py         # device model: hosts, cameras (duplicates merged), entities
  catalog.py         # loads catalog/*.json; catalog keys for entities
  catalog/           # categories.json, settings-catalog.json (keyed by domain, key)
  factory.py         # each setting's factory value, for Settings' "changed" marks
  scheduler.py       # per-host queue: concurrency limit, priorities, de-duplication
  timeconv.py        # camera-local time -> UTC (device DST rules, repeated-hour hints)
  timeline.py        # day/month timelines: permanent cache for past days, 60 s for today
  events.py          # a day's events across cameras (the timetables), the days with
                     # recordings (events/days) and, per Home Assistant user, which are
                     # new (events/recent, events/seen)
  # Recordings
  vodcache.py        # disk cache of recordings: fills under the stream budget, LRU
  mp4.py             # minimal MP4 box reader (layout from a few Range requests)
  mp4index.py        # writes a sidx index into cached recordings (fast browser seeks)
  fmp4.py            # indexes a cached recording's fragments as it grows; makes each MSE-ready
  remux.py           # rewrites cached recordings as plain MP4 with ffmpeg (the file player)
  baichuan_client.py # a minimal, read-only client of the Reolink protocol (download cuts)
  baichuan_media.py  # the protocol's media blocks: reassembly, parameter sets
  baichuan_mux.py    # those blocks to fragmented MP4 for Media Source Extensions
  baichuan_source.py # deep starts and scrub cuts over the Reolink protocol (an option)
  cutstream.py       # a recording read as a cut over Home Assistant's session (Doorbell)
  scrub.py           # scrubbing that shows the picture: key frames from the server
  clips.py           # "Save event": an MP4 of an event, kept a quarter of an hour
  thumbnails.py      # recording thumbnails: time buckets, de-duplication, disk LRU
  views.py           # /mse (HA auth) and signed, short-lived /vod, /clip, /thumb URLs (no camera URLs)
  # Unusual activity
  journal.py         # the detection journal (SQLite) while "Learn what is normal" is on
  backup.py          # writes the journal's log into its file before a backup
  unusual/           # the model (ported from Reolink Stamina, MIT; see each file):
    events.py        #   state changes to the events a person would recognise
    rates.py         #   what each camera normally sees, by counting
    score.py         #   how unusual an event is, and the sentence that says why
    shapes.py        #   a learned profile in words
    model.py         #   the model built from the journal, kept and scored against
    live.py          #   scoring as detections happen: the event and the sensors
    check.py         #   the learning check (notifications against marks, over days)
    const.py         #   the model's numbers
  # Everything else
  wall.py            # each user's saved Wall layouts
  checks.py          # saved check reports, playback and live (a phone's run, read on a desktop)
  leftovers.py       # deletes what removed features left on disk
  websocket_api/     # the panel's websocket commands (async_register_commands):
    common.py        #   error codes, the loaded entry, a camera's playback source
    device_info.py   #   status, devices, a device, factory values, the catalog
    history.py       #   timeline/*, events/*
    playback.py      #   playback/*, thumbnail/*, media info, the playback check
    reports.py       #   the checks' saved reports
    learning.py      #   journal and unusual/*
    wall_layouts.py  #   wall/* (each user's Wall layouts)
  live/              # live view:
    binary.py        #   go2rtc: HA's binary, else a pinned download (SHA-256 checked)
    go2rtc.py        #   our go2rtc: config (no secrets), supervision, its API
    streams.py       #   camera streams registered at runtime, held against the stream budget
    relay.py         #   the key-frame cache: one shared MSE feed per stream; keep warm
    h26x.py          #   H.264/H.265 parameter sets: compare, picture size, rebuild an init
    images.py        #   each camera's last picture, taken while a live page watches
    warm.py          #   keeps warm what the cameras' keep-warm switches ask for
    webrtc.py        #   one WebRTC session with go2rtc, relayed through Home Assistant
    service.py       #   the above per entry; WebRTC sessions
    views.py         #   signed MSE websocket (from the cache), frames and pictures
    websocket.py     #   live/* commands (WebRTC signaling, pictures, keep warm)
  discovery.py       # one discovery of the cameras for every platform; stale entities
  switch.py          # "Keep live view warm", per mains-powered camera, on its device
  binary_sensor.py   # "Unusual activity", per camera, while learning is on
  camera.py          # "<camera> Fast live view" camera entities (an option)
  sensor.py          # the recording cache's size (diagnostic, off by default)
  device_trigger.py  # "Something unusual seen on <camera>", on Reolink Viewer's device
  diagnostics.py     # Download diagnostics (redacted; no camera I/O)
  issues.py          # repair issues: needs an update, live view unavailable
  icons.json
  translations/en.json
  frontend_dist/     # built panel bundle (committed; CI checks it matches the source)
frontend/            # Lit + TypeScript panel, built with Vite
  src/styles.ts      # the Timetable's tokens (light and dark) and shared element styles
  src/icons.ts       # drawn icons; src/fonts.ts loads Barlow from public/fonts (OFL)
  src/plain.ts       # what a check found, in plain words ("In short"), shown by
                     # components/findings.ts and written at the top of each report
  src/views.ts       # the views loaded on demand (the home view is the only one in
                     # the first download; see Performance budget)
  src/pip.ts         # picture-in-picture (the standard API, else WebKit's)
  src/network.ts     # where the page is (home or away) and HD in full screen there
  src/integration.ts # when Reolink Viewer cannot reach the cameras, in plain words,
                     # and why a view's data could not load
  src/problem.ts     # a problem banner: plain words, what to do, More help, Details
  src/keys.ts        # whether a key belongs to what has the focus, not a page's shortcuts
  src/full-screen.ts # full screen for a picture: the browser's, else the window
  src/help.ts        # links to the user docs of this release (src/version.ts)
  scripts/bundle-budget.mjs  # the home view's size against its budget (npm run budget)
  preview/           # the design preview: the panel on a fake hass (see Design preview)
  src/components/    # device list, device page, overview, settings,
                     # the Playback tab (playback-view.ts: the camera picker, and which
                     # page a camera gets) with a camera's recordings (playback.ts), or
                     # the pictures of its events (event-pictures.ts); the day control
                     # Playback and Events share (day-control.ts);
                     # live grid and Live tab (live-grid.ts) with their tiles (live-tile.ts),
                     # the timetable of a day's events (timetable.ts), under the board and
                     # in the Events view (events-view.ts)
                     # and the camera's controls (live-controls.ts) and debug view
                     # (live-debug.ts) over them
  src/playback/      # timeline canvas + math (timeline.ts, its tests in timeline.test.ts),
                     # calendar, event list, player (MSE feeder in
                     # mse-feeder.ts, else a file URL), codec checks, the playback check
                     # (check.ts) and its MSE probe (mse-probe.ts, mse-sample.ts); why
                     # recordings cannot be read or played, in plain words (explain.ts);
                     # what a camera's Playback shows and why (source.ts); the Playback
                     # page's frame, shared by its two pages (frame.ts)
  src/live/          # the live sessions: WebRTC (ours and HA's), MSE over the signed
                     # websocket (session.ts); the player that keeps one playing
                     # (player.ts); what the live views share (data.ts); which stream
                     # full screen plays in HD (hd.ts); a tile's debug text
                     # (debug.ts); why video cannot play, in plain words (explain.ts);
                     # the live check
  src/card/          # the dashboard cards: Reolink camera (camera-card.ts) and Reolink
                     # Wall (wall-card.ts), their editors, and the wall tablet's sleep
                     # (tablet.ts); one module (index.ts) loaded on every page
  src/wall/          # the Wall's layout maths (geometry.ts), arranging (arrange.ts),
                     # HD in the large tiles (hd.ts) and each device's choice (remember.ts)
  src/api.ts         # the websocket commands, typed (src/types.ts)
  src/unusual.ts     # the incidents marked unusual, joined to the timetable's rows
tests/               # pytest-homeassistant-custom-component; test_mse_browser.py and
                     # test_live_browser.py drive Playwright's Chromium (mse_append.cjs,
                     # live_browser.cjs, live_grid_browser.cjs: the panel's grid);
                     # go2rtc_fixtures.py runs go2rtc and a fake camera
scripts/             # setup_dev.sh, make_mse_sample.py (writes mse-sample.ts),
                     # build_release.py (the release package), bump_version.py,
                     # ha_requirements.py (what a Home Assistant release pins for us),
                     # fetch_go2rtc.py (the pinned go2rtc for the tests);
                     # playback_check.js and inspect_recording.js (paste into the browser console);
                     # desktop-check/ runs the playback check in Chrome without clicking;
                     # baichuan/ turns a Wireshark capture of the Reolink client into a
                     # redacted Baichuan message log (see its README);
                     # scrub_check.cjs drags the preview's timeline and counts long
                     # tasks, then pinches it with touch on a phone-sized page;
                     # a11y_check.cjs checks every view with axe-core and the keyboard;
                     # preview_capture.cjs takes the docs' pictures from the preview;
                     # install_check.py installs the release in a clean Home Assistant
```

## Environment

Python 3.14.2+ (Home Assistant's minimum), [uv](https://docs.astral.sh/uv/) and
Node 22.12+.

```bash
scripts/setup_dev.sh
source .venv/bin/activate
```

`requirements_test.txt` pins `pytest-homeassistant-custom-component` to the newest
Home Assistant release we test against (currently 2026.10.4), plus the requirements of
the HA components we load in tests (the Reolink integration's `reolink-aio`,
`ha-ffmpeg`, the frontend, camera and stream packages) and `habluetooth`, which the
test harness patches in every test, as that release pins them.

## Checks (all run in CI)

```bash
ruff check . && ruff format --check . && mypy
pytest --cov
cd frontend && npm run lint && npm run typecheck && npm test && npm run build && npm run budget
```

`npm run build` writes `custom_components/reolink_viewer/frontend_dist/`. Commit the
result: HACS installs the repository as-is, and CI fails if the committed bundle is
stale. The build is deterministic.

Hassfest runs in CI through `home-assistant/actions/hassfest`. To run it locally,
check out HA core at the tested tag and run, from that checkout, in a venv with its
`requirements.txt` installed:

```bash
python -m script.hassfest --action validate \
  --integration-path /path/to/repo/custom_components/reolink_viewer
```

## Design preview

The panel without Home Assistant or cameras, for designing and checking every view:
`frontend/preview/` mounts the real panel on a fake `hass` with the owner's eight
cameras, every setting and a day of events. Its pictures are synthetic. Add
`?offline=cam-dogs,cam-garage` for cameras Home Assistant cannot reach,
`?disk=cam-door,dev-nvr` for the Doorbell's SD card or the NVR's disk not ready,
`?degraded=changed|stopped|none` for Reolink Viewer unable to reach the cameras,
`?fail=board,events,day,tiles,devices,play` to fail those requests (`play`: a
recording that will not start), `?slow=day` (or `play`) for a request that never
answers (a day being read, a recording starting), and `?empty=day` for a day with
nothing recorded. Every recording plays the same 30-second synthetic clip from
`make-media.sh`. The capture scripts fix the page's clock at the preview's own now
(21:24:13 on 27 October 2026, Chicago time).

```bash
frontend/preview/make-media.sh                     # once: the synthetic pictures and recording (ffmpeg)
cd frontend && npx vite build -c vite.preview.config.ts
node ../scripts/preview_capture.cjs <out-dir> [view ...]   # light and dark, desktop and phone
node ../scripts/preview_capture.cjs <out-dir> errors       # every error state
node ../scripts/preview_capture.cjs ../docs/images guide   # the user docs' pictures
```

The design's direction contract is in `.impeccable/surfaces/`; `PRODUCT.md` holds
who the panel is for.

## Performance budget

Phase 4 step 2 set three limits; the first two run in CI.

- **What the home view downloads stays under 200 KB gzipped.** The entry
  (`reolink-viewer-panel.js`) imports one file holding the home view: the band, the
  live board and today's timetable. Every other view (Events, Devices, a device page
  and each of its tabs, the checks) is its own file, loaded the first time it is
  shown (`src/views.ts`, `TAB_LOADERS` in `components/device-page.ts`). If one fails
  to load, the view says so with **Try again**. `npm run budget` prints the home
  view's size, what each other view adds, and fails over the budget.
- **Scrubbing the timeline never blocks the page for more than 50 ms.** With the
  design preview built:

  ```bash
  cd frontend && NODE_PATH="$(npm root -g)" node ../scripts/scrub_check.cjs
  ```

  drags along the Playback timeline and hovers over it in Chromium, and counts the
  long tasks. It fails on any on a desktop (a pass that has some is scrubbed again on
  a fresh page, and fails only if that one has some too: shared CI machines stall a
  single task now and then, a slow timeline blocks every pass); with the processor
  slowed 4× (desktop
  and phone sizes) it reports them only, as shared CI machines vary. Then it pinches
  the timeline with two fingers (Chromium's touch input, phone size) and fails if it
  did not zoom in.
- **Time to first frame** is measured on the owner's hardware by the live check and
  the playback check; the figures are in `docs/IMPLEMENTATION_PLAN.md` (Phase 4,
  "Step 2: the performance budget").

## Accessibility

Every view meets WCAG 2.1 AA and works from the keyboard (Phase 4 step 5); CI checks
it in its own job. With the design preview built:

```bash
cd frontend && NODE_PATH="$(npm root -g)" node ../scripts/a11y_check.cjs [--tabs]
```

runs axe-core (WCAG 2.1 A and AA, through the shadow roots, contrast included) on
every view and state, light and dark, desktop and phone, then presses Tab through
each view: whatever it reaches must have a name and show its focus. `--tabs`
prints each view's Tab order with the names a screen reader reads.
`src/motion.test.ts` fails if a component animates without a
`prefers-reduced-motion` rule that stops it.

## Tests

The live tests run go2rtc itself and a fake camera (go2rtc serving ffmpeg's test
sources). They are skipped without a go2rtc binary; CI fetches the pinned one and
fails instead of skipping (`RV_GO2RTC_TESTS=1`). To run them locally:

```bash
export RV_GO2RTC=$(python -m scripts.fetch_go2rtc .cache/go2rtc)
pytest tests/test_live_go2rtc.py tests/test_live_browser.py
```

Tests set up HA's real Reolink integration on a mocked `reolink_aio.api.Host`.
`tests/ha_reolink_mock.py` is a verbatim copy of `_init_host_mock` from HA core's
`tests/components/reolink/conftest.py` (re-sync it when bumping the HA pin);
`tests/conftest.py` adds what the bridge reads. Media tests run real
ffmpeg against a generated clip when ffmpeg is installed and skip otherwise.

## User docs

`docs/user-guide.md`, `docs/troubleshooting.md` and `docs/cameras.md` are for the
people who use the panel: plain words, no internals. The panel links to them for the
release it belongs to (`src/help.ts`: **Devices → Help**, and **More help** on its
messages). `src/help.test.ts` keeps them in step with the panel:

- every section the panel links to is in the docs;
- every message the panel can show (`live/explain.ts`, `playback/explain.ts`,
  `integration.ts`, the tiles' words and the storage and no-recordings notes) is in
  `troubleshooting.md`, word for word, so a user can search for the one they see;
- every link and picture in the docs leads somewhere.

So a new or reworded message needs its entry in `troubleshooting.md`. When a view
changes, take the docs' pictures again (Design preview, `guide`): they are the
preview with its sample cameras, at 21:30 on its day.

## Home Assistant versions

CI runs the whole test suite against:

- **the pinned release** (`requirements_test.txt`), the newest tested;
- **the oldest supported release** (`hacs.json`'s `homeassistant`, 2026.10.1): its
  `pytest-homeassistant-custom-component` is in the `pytest` job's matrix, and
  `scripts/ha_requirements.py` installs what that release pins for the Reolink,
  ffmpeg, frontend, camera, stream and Bluetooth components (reolink-aio above all);
- **the newest release**, every week, non-blocking: it warns before users meet a
  Home Assistant release that changed the Reolink integration;
- **the next reolink-aio**, blocking: the version Home Assistant's `dev` branch pins
  (`homeassistant/components/reolink/manifest.json`), installed over the pinned
  release (the matrix's `reolink_aio` entry). A bump there often reaches a patch
  release within days, before a harness for it exists: reolink-aio 0.23.0, pinned
  for 2026.11.2, took out a helper the Doorbell's past pictures used (fixed in
  0.61.3). Move the entry on when `dev` pins a newer one; drop it once the pin
  catches up.

To run the suite on another reolink-aio locally: `pip install reolink-aio==<version>`,
`pytest`, then `pip install -r requirements_test.txt` to go back.

To move the pin to a newer release (each `pytest-homeassistant-custom-component`
version names its Home Assistant release on PyPI):

```bash
pip install pytest-homeassistant-custom-component==<version>
pip install $(python -m scripts.ha_requirements)
pytest
```

then put those versions in `requirements_test.txt`, with the release in its first
comment; `tests/test_packaging.py` fails if the two disagree. To raise the oldest
supported release, change `hacs.json`, the README's "Requires Home Assistant" and
the matrix's entry together (the same test checks they agree).

## Releasing

1. Set the version everywhere: `python -m scripts.bump_version 0.33.0` (the
   manifest, `frontend/package.json` and its lockfile, and the panel's
   `src/version.ts`, which its reports and its help links use).
2. Add its entry to `CHANGELOG.md`, in plain words: it becomes the release's notes.
3. `cd frontend && npm run build`, commit, and merge to main once CI is green.
4. On GitHub: **Actions → Release → Run workflow** (tick **Dry run** first to see
   it through without publishing). It runs CI on main, packages the integration
   (`scripts/build_release.py`: the versions agree, the changelog has the entry, the
   built panel is whole), and makes the release `v0.33.0` with
   `reolink_viewer.zip` attached and the changelog entry as its notes. HACS offers
   it as an update from then on.

CI packages the integration on every change too, so a release finds no surprise.

## Settings catalog

`catalog/settings-catalog.json` explains every entity of HA's Reolink integration;
`catalog/categories.json` puts each in a category. Both are keyed by domain, then
translation_key. `tests/test_catalog.py` loads the installed integration's
`strings.json` and entity descriptions and fails on any key missing from either
file, so bumping the HA pin surfaces new settings. Add an entry for each new key,
checked against HA's Reolink docs, the reolink-aio source and Reolink's support
articles; mark it `"verification": "unverified"` if its effect isn't documented.

## Trying it on a real Home Assistant

Copy (or symlink) `custom_components/reolink_viewer` into the HA config directory's
`custom_components/`, restart HA, then add **Reolink Viewer** under
Settings → Devices & services. The sidebar gets a **Reolink** entry.
