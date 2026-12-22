# Maverick Reolink Viewer

**Every Reolink camera live the moment you look, what each one last saw, and the
recording one press away.** All in Home Assistant's sidebar.

It works with the cameras you have already added to the built-in
[Reolink integration](https://www.home-assistant.io/integrations/reolink/). No new
account, no passwords to enter, no cloud service.

![The Reolink panel: every camera live on the board, today's events underneath](https://raw.githubusercontent.com/ambient-home-systems/Maverick-Reolink-Viewer/main/docs/images/live-board.jpg)

- **Open it and see.** Each camera shows its last picture at once and fades into live
  video. Kept warm, video starts in about a tenth of a second on the cameras measured
  ([the measurements](docs/hardware-matrix.md)).
- **Know what happened without looking for it.** Each tile says its camera's last event
  ("19:40 Person"), in red until you have opened it. Press it to watch.
- **Press 3, see camera 3.** A camera's number on the keyboard fills the screen with it;
  the arrows go to the next.

[Install it](#install) in three steps.

## What is in it

- **Live:** every camera on one board that fills itself, whether you have one camera or
  twenty; full screen in HD; picture-in-picture; the camera's own controls (pan and tilt, zoom,
  presets, floodlight, siren).
- **The Wall:** the Live page as a security monitor, in saved layouts, with HD in the
  large tiles and a strip of the latest detections.
- **On dashboards:** the **Reolink camera** card shows a camera live on any
  dashboard, as fast as the panel does: on a wall tablet, for instance. As an option,
  other cards can use a camera entity of its own, "Front Door Fast live view",
  whose picture shows at once. It sits on the camera's own device page, with the
  camera's "Keep live view warm" switch.
  The card's options choose which of the camera's controls and overlays it shows
  ([Card options](#card-options)).
- **Events:** today's events from every camera under the board. The Events tab shows any
  day at a glance, a line for each camera with a mark at each event, filtered by camera
  and by what was seen (person, vehicle, animal, package, a doorbell press).
- **Playback:** a tab of its own, with a camera picker numbered as the Live board:
  each day on a timeline with the camera's own detections and thumbnails, from the
  NVR or the camera's SD card, in HD or SD, from half speed to 8×, with sound, full
  screen, picture-in-picture and keyboard shortcuts. A camera's page links to its
  recordings.
- **Unusual activity (optional):** turn on **Learn what is normal**, and Reolink
  Viewer learns each camera's usual detections, marks the unusual ones, and fires an
  event and a sensor that automations can use.
- **Devices and settings:** every detail and setting the Reolink integration has,
  each explained in plain words, with the camera live beside them while you change its
  picture.
- **Checks:** for administrators, a live check and a playback check say in plain words
  how well it works on your devices, and what to do when it does not. For a problem
  report, Home Assistant's **Download diagnostics** gives a file without passwords or
  addresses.
- On a computer and in the Home Assistant app on a phone, light and dark, from the
  keyboard and with a screen reader. No accounts, passwords or cloud service of its
  own: it works through Home Assistant's Reolink integration and Home Assistant's
  login.

Requires Home Assistant 2026.10.1 or newer with the Reolink integration set up.

## Card options

The **Reolink camera** card (`custom:reolink-viewer-camera`) and the **Reolink Wall**
card (`custom:reolink-viewer-wall`) take the same options for what shows over the
video. Each is also in the card's editor, under **Controls** and **Overlays**. All are
on unless you say otherwise, so a card without them is as it always was.

| Option | Default | What it does |
| --- | --- | --- |
| `controls_mode` | `auto` | When the camera's controls show: `auto` (on the camera card, in full screen; on the Wall, on each tile too), `full_screen`, `always` or `never` |
| `show_controls` | `true` | All six controls below at once; a control's own switch, written out, wins |
| `show_light` | `true` | The floodlight's **Light** button |
| `show_siren` | `true` | The **Siren** button and its "Sound it" confirmation |
| `show_talk` | `true` | The **Talk** button (Home Assistant's two-way audio) |
| `show_presets` | `true` | The list of PTZ presets |
| `show_ptz` | `true` | The pan and tilt pad |
| `show_zoom` | `true` | Zoom and focus |
| `show_hd` | `true` | The **HD** button, in full screen |
| `show_pip` | `true` | The picture-in-picture button |
| `show_hint` | `true` | "Tap to watch live", on a camera that waits for a tap |
| `show_detection` | `true` | The Wall card only: what a camera detects now, its label and red border |

A control that is off is not drawn at all, and the card does not read its entity or
ask Home Assistant about Talk. A camera only ever shows the controls it has. The
Reolink panel itself always shows everything.

```yaml
type: custom:reolink-viewer-camera
camera: 0d1f2e3c4b5a69788796a5b4c3d2e1f0
quality: sd
tap_action: full_screen
fit: contain
show_name: false
show_state: true
show_light: false # no floodlight, siren or Talk:
show_siren: false # the pan and tilt pad, presets,
show_talk: false # and zoom and focus stay
```

More in the user guide: [A camera on a dashboard](docs/user-guide.md#a-camera-on-a-dashboard)
and [The Wall on a dashboard](docs/user-guide.md#the-wall-on-a-dashboard).

## Install

1. HACS → ⋮ → **Custom repositories** → add this repository's URL, type
   **Integration**.
2. Install **Reolink Viewer**, restart Home Assistant.
3. Settings → Devices & services → **Add integration** → **Reolink Viewer**.

**Reolink** appears in the sidebar. HACS shows each new release as an update; install
it and restart Home Assistant. Without HACS, download `reolink_viewer.zip` from the
[latest release](https://github.com/ambient-home-systems/Maverick-Reolink-Viewer/releases/latest),
unzip it into `config/custom_components/reolink_viewer`, and restart Home Assistant.

## Help

| Guide | What it covers |
| --- | --- |
| [User guide](docs/user-guide.md) | What each part of the panel does, and how to use it, on a computer and a phone |
| [Troubleshooting](docs/troubleshooting.md) | Every message the panel shows: what it means, and what to do |
| [Cameras and NVRs](docs/cameras.md) | What to expect from each Reolink model tested, and the camera settings that help |
| [Changelog](CHANGELOG.md) | What each release brings |

The panel links to them too: **Devices → Help**, and **More help** on its messages.
Something not working? Open an issue on the
[issues page](https://github.com/ambient-home-systems/Maverick-Reolink-Viewer/issues);
[Troubleshooting](docs/troubleshooting.md#asking-for-help) says what to include.

## Home Assistant versions

Each release is tested on the oldest Home Assistant release it supports, 2026.10.1
(2026.10.0's Reolink library is too old for its recordings), and on the newest of its
day. A weekly check tries each new Home Assistant release. If one changes the Reolink integration in a way Reolink
Viewer cannot read, the panel says so on every page ("Reolink Viewer needs an
update"), and your devices and their settings keep working until an update is out.

## For developers

| Document | What it covers |
| --- | --- |
| [docs/PLAN.md](docs/PLAN.md) | Evaluation: what the Reolink integration and `reolink-aio` already provide, the recommended architecture, live/playback design, the Reolink-app (Baichuan) reverse-engineering assessment, and the second round's evaluation (dashboards, scrubbing, the Wall, the Doorbell, Reolink Stamina and reostream) |
| [DESIGN.md](DESIGN.md) | The panel's design: the Timetable world, its tokens (light and dark), type, components and rules |
| [docs/IMPLEMENTATION_PLAN.md](docs/IMPLEMENTATION_PLAN.md) | Phased implementation plan with tasks, exit criteria, risks and the testing strategy |
| [docs/hardware-matrix.md](docs/hardware-matrix.md) | Measured behavior per camera model (a record) |
| [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md) | Repository layout, dev environment, checks, Home Assistant versions, releasing |
| [CHANGELOG.md](CHANGELOG.md) | What each release brings |
