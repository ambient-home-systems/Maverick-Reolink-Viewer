# Changelog

What each release of Reolink Viewer brings. A release's notes on GitHub are its
entry here.

## 0.88.1

**A link that opens.** Nothing in the integration, the panel or the cards has changed.

- The "Card options" link in 0.88.0's notes is now a full web address, so it does not
  depend on where you read them.
- Coming from 0.87.0 or older? See
  [what 0.88.0 brought](https://github.com/ambient-home-systems/Maverick-Reolink-Viewer/releases/tag/v0.88.0): the cards choose which
  controls and overlays they show. Its
  [Card options](https://github.com/ambient-home-systems/Maverick-Reolink-Viewer/blob/v0.88.1/README.md#card-options) are in the README.

## 0.88.0

**Cards that show only what you want.** Choose which buttons sit on a dashboard's video.

- **The Reolink camera card chooses its controls.** Under **Controls** in its editor, or
  in YAML: when they show (`controls_mode`: automatic, only in full screen, always, or
  never), and which of them: the floodlight, the siren, Talk, presets, pan and tilt, and
  zoom and focus (`show_light`, `show_siren`, `show_talk`, `show_presets`, `show_ptz`,
  `show_zoom`). `show_controls: false` turns them all off at once, and a control's own
  switch still wins. A control you turn off is gone, not just hidden, and the card
  stops asking Home Assistant about it.
- **And its overlays.** Under **Overlays**, beside the name and state: the **HD** button,
  the picture-in-picture button, and "Tap to watch live" (`show_hd`, `show_pip`,
  `show_hint`).
- **The Reolink Wall card takes the same options** for every tile, and one more:
  `show_detection` hides the label and red border a tile gets while its camera
  detects something.
- Every option starts on, so your cards look as they did until you change them. The
  Reolink panel itself is unchanged.
- See [Card options](https://github.com/ambient-home-systems/Maverick-Reolink-Viewer/blob/v0.88.0/README.md#card-options).

## 0.87.0

**A Wall you can trust.** The whole picture, buttons you can see, and plain words.

- **Fixed: the Wall's Save buttons could not be seen.** In the **Layout** menu, **Save** and
  **Save as new** were dark on dark, unless you use the dark theme. **Save** is now the
  bright one.
- **The Wall shows the whole picture.** A doorbell in a large tile lost almost half of its
  picture, the doorstep with it. A tile now fills only when that takes no more than a
  sliver off the top and bottom; otherwise the picture is whole, with space beside it.
- **The Wall's tiles are tidier:** the number and state sit on the picture and the name
  under it, instead of half on each.
- **The Wall's strip says the last thing each camera recognized**, as Live does. Motion
  shows only when there was nothing more.
- **Full screen says why it is not in HD in plain words**, such as "This browser cannot play
  this camera's HD video." It used to list video formats.
- **A busy day in Events opens on its latest 40 lines**, with **Show all** for the rest.
  On a phone, tapping the day's line still finds any event.
- On a camera's own page, "Live" no longer covers the date and time the camera writes on
  its picture: a small white square beside the buttons says it.

## 0.86.0

**Playback says which camera, and what matters.** The same care Events got, where you
watch what happened.

- **Every camera by name.** The row above the recording shows names, in two lines when one
  is too short; on a phone, swipe it sideways. It used to show bare numbers as soon as the
  names did not fit. A short window still does.
- **Motion gives way here too.** In the day's list, events with only movement share one
  line, "Motion only: 4 events"; tap it for each one. On the timeline they are low grey
  marks under the black ones for people, vehicles and animals. A day opens on the last
  event that saw something.
- **An empty day is no dead end.** "Nothing was recorded today." now has a button to the
  last day before it with recordings.
- **The picture's corner is clear.** The camera's number no longer covers the date and
  time your camera writes there. In full screen it is still shown.
- Fixed: when cameras did not answer, the message ran into the camera's name on small
  tiles, most of all on a phone. The corner of the tile says it: **Retrying** or
  **Offline**.
- Fixed: on a phone, "Full screen" broke over two lines when a camera was offline.
- Settings no longer offers "Show turned-off settings (0)", and an NVR's settings use the
  whole width.

## 0.85.0

**People before motion.** On a busy day, what matters no longer drowns in what moved.

- **Motion takes one line.** Events in a row where a camera saw only movement are gathered
  as "Motion only: 4 events"; tap it for each one. People, vehicles, animals, packages and
  rings keep their full rows and pictures. A day of nothing but motion looks as before.
- **A tile on the Live page says the last thing its camera recognized**, not the last
  branch in the wind. Motion shows only when there was nothing more.
- **Events says how many** people, vehicles and animals there were, on the buttons that
  show only those.
- **A camera opens on its live picture**, with what it saw today under it. Its tabs are
  now **Live**, **Settings** and **Details**; Details is what **Overview** was.
- Fixed: the camera's name covered the button that moves a camera down, and a shade dimmed
  the zoom and full screen buttons.
- Fixed: on the Wall, **Live** covered the **Siren** button. With a mouse, a tile's
  controls now show when you point at it.

## 0.84.0

**The rest of the panel catches up with Live.** A day you can see at once, settings with
the picture beside them, and a first start that takes you where you need to go.

- **Events shows the whole day at a glance:** a line for each camera, with a mark at each
  event. People, vehicles and animals stand tall, motion alone stays low, and what you have
  not opened is red. Point at a mark to see its picture, and press it to play. A camera's
  name shows only that camera. On a phone, all cameras share one line: tap it to go to that
  time in the list.
- **Larger pictures beside the times**, here and under the board. An unusual event says why
  in its own row ("Seen twice in 3 weeks").
- **See what a setting does as you change it.** The camera plays live beside its settings,
  and on a phone over its image settings. A list of the groups takes you to each one, and
  the fuller explanation is behind the **(i)** by a setting's name.
- **Devices shows your cameras' pictures**, then what you use most. **Learning what is
  normal** starts with the latest unusual events, and each one plays.
- **No cameras yet?** **Add Reolink devices** opens the right page of Home Assistant. When
  the Reolink integration is not running, a button opens that too. Come back to the page
  and it looks again by itself.
- Fixed: on a phone, the **Keep warm** checkbox was squeezed.

## 0.83.0

**A Live page worth opening.** Bigger pictures, what each camera last saw, and a key for
every camera.

- **The board fills itself.** No more empty places after the last camera: some cameras
  get larger tiles so that the rows come out full, with any number of cameras. One
  camera fills the board; on a phone, two are shown at full width. The numbers stay the
  same.
- **Each tile says its camera's last event today**, such as "19:40 Person", in red until
  you have opened it. With a mouse or the keyboard, press it to play that recording.
- **Press a camera's number** (1 to 9) to fill the screen with it. There, another number
  or the arrow keys go to another camera, and the same number or **F** goes back. On the
  board, **F** fills the screen with all of it.
- **Calmer tiles.** **Live** is said for a few seconds, then only its small square stays
  (point at the tile to read it again). **Starting** shows only when a start takes longer
  than a second. What is not live still says so in words.
- **Today** says how many events are new.
- Fixed: on a computer, Playback's picture in picture, save and download buttons were
  drawn over the timeline. They are back in the row under it.
- Fixed: **Full screen** on the board and on the Wall did not change to **Exit full
  screen**, and pressing it again did nothing.

## 0.82.0

**Clearer type and icons.** The second half of the visual polish that began in 0.81.0.
Nothing works differently.

- **Fewer text sizes.** The panel's text comes in six sizes instead of about twenty, so
  titles, names and notes are easy to tell apart. Page titles are all the same size.
  Some text is a little larger or smaller than before.
- **Easier to read.** Notes, advice and messages have more space between their lines.
- **Playback's clock stands out.** The time of day at the top is smaller there, so the
  recording's own time is the one you see first.
- **Even icons.** Every icon's lines are the same thickness, whatever its size, and the
  paw for animals is clear when small.
- **On a phone**, most lists and boxes you type in have larger text, to stop the page
  zooming in when you tap one.

## 0.81.0

**A visual polish of the whole panel.** Nothing works differently; it is tidier to
look at, most of all in dark mode.

- **Controls in the panel's own style.** Sliders, lists, checkboxes and radio buttons
  are drawn to match the rest, instead of looking like the browser's. In dark mode
  they are navy and blue, no longer a muddy grey.
- **Calmer Settings.** **Asks first** is outlined in amber instead of filled, and
  **About this setting** is grey.
- **Dark mode tells the board from the page.** The area behind the cameras is a deeper
  black with a fine line at its edge. The bars beside a doorbell's picture are the same
  colour as the board.
- **Everything lines up.** The title, the times, the headings and the events' pictures
  share the page's edges, with a little more room between events.
- **A camera's Overview** shows its picture at full width, with an even border.
- **On a phone**, the number of events sits under **Today**, so the buttons beside it
  stay on one line, and the lists under **This device** no longer touch the words above.

## 0.80.1

Two finishing touches to 0.80.0.

- In dark mode on a phone, a doorbell's or 4:3 camera's picture no longer has short
  grey lines either side of its bottom edge.
- The sound button's tooltip reads **Mute (M)** (or **Unmute (M)**), as the other
  buttons name their keys.

## 0.80.0

**Playback, finished.** The last of Playback's rough edges: states that broke on a
phone held sideways or in a short window, a steadier layout, type that holds still
while it loads and handles accented names, and a round of small things.

- **A phone held sideways** shows two columns: the picture beside the controls and
  the events. Narrower, one column, and picking an event brings the picture into view.
- **The layout holds still.** The controls under the picture stay in the same place
  whatever the camera or what the picture says. Two columns start at 900 px wide; the
  events column is wider on a large screen. **Show every event** moved to the events'
  heading, and the filters in the column are a tidy grid. The phone's compact controls
  are calmer, and "More" opens upward or downward so the page never grows.
- **Keyboard and focus.** The keyboard stays on the camera you chose. Full screen takes
  the focus and gives it back. The calendar keeps Tab inside it and stays inside the
  window. The timeline's keys stop at now.
- **Type.** Names with Polish, Czech, Turkish and other accented letters
  (**Wejście główne**) show in Barlow; the extra font files load only when a name needs
  them. Until Barlow arrives, a matched stand-in holds every line where it will be, so
  nothing jumps. Arrows, ticks and other signs are drawn, not typed; paths read
  **Settings > Devices & services**.
- **Small things**:
  - the picture says the day as the day button does: **Reading today's recordings…**,
    **Nothing was recorded yesterday.**;
  - **Try again** is an outlined button next to **More help**, and a recording that
    would not start has one too;
  - an address whose camera is gone keeps the board, saying **This camera is no longer
    in Home Assistant.** with **Pick a camera above.**; a camera with no recordings
    uses the page's full width;
  - buttons name their keyboard shortcuts when you hover over them (**Play (Space)**,
    **Next event (.)**);
  - zoomed in on today, the timeline stops just past now; its pictograms keep clear of
    the playhead, and its tick lines clear of the labels;
  - a panorama's caption sits at the bottom left, clear of the buttons;
  - the clock reads **--:--:--** in grey until a time is chosen;
  - a camera's page has **Recordings** at the end of its heading row;
  - on a phone the filters fade at both ends as they scroll.

## 0.79.0

**Playback, polished.** The Playback tab from 0.78.0 gets its fixes and its finish:
the picture takes your camera's shape, the page fits a laptop's window without
scrolling, and the timeline and the controls under it are clearer.

- **The picture is your camera's shape.** A doorbell's picture is square, a panorama's
  wide, a 4:3 camera's 4:3; it no longer squeezes everything into 16:9, and it does
  not jump when a recording starts. The camera's name is no longer printed over the
  picture (the row of cameras above says it), except in full screen.
- **It fits the window.** The picture, the timeline and the controls fit a 1280 × 720,
  1366 × 768, 1440 × 900 or 1920 × 1080 window without scrolling. In a short window
  the day and the clock move into the row of buttons. On a phone held sideways the
  picture fills the screen. The events column beside them widens on wide screens.
- **Full screen has its own controls**: a bar along the bottom with the previous
  event, play or pause, the next event and the time, fading with the rest. The
  keyboard shortcuts work in full screen too.
- **The timeline shows the day, and only the day.** Both timeline styles open on the
  whole day, **24 h** is always the whole day, and zooming in never shows time before
  midnight or after the end of the day. The time after now is hatched. The zoom
  buttons moved beside the clock. Hover over an event's mark and it says what it was
  (**19:40 · Person · 0:30**). Picking an event glides the timeline to it.
- **Calmer controls.** Every control is the same height. Play is the one filled
  button; the speeds and SD/HD read like tabs, the chosen one underlined. Save event
  is a bookmark. The day button opens its calendar right under it; it closes when you
  pick a day, press Esc or tap elsewhere.
- **Problems said once.** When a day cannot be read or a recording will not start,
  the yellow banner over the timeline says why, with **Try again** (a full-width
  button on a phone); the picture shows only a short title, **Could not read this
  day** or **Could not start this recording**. The SD card warning comes first.
- **The events column**: its filters wrap instead of scrolling; on a phone they
  scroll with a fade at the edge. **New** sits under the event's type, the counts are
  easier to read, and a rule appears under the heading once the list has scrolled.
- **Fixes**:
  - the events column no longer runs over the details at the foot of the page, and
    reaches the bottom of the window once the page has scrolled;
  - the keyboard shortcuts work as soon as the tab opens and after choosing a
    camera, and K, M, F, comma, full stop and the numbers work with the timeline or
    calendar focused;
  - a paused event's row says **Paused**, not Playing;
  - **New** clears however an event starts (the big Play, the Play button, the
    previous and next buttons, a shortcut or the timeline);
  - the picture's controls fade again after a click on the picture;
  - the phone's clock and hover picture are the intended size;
  - no sideways scrolling at any width from 320 to 1100, and full-size buttons on
    small phones;
  - Next and Previous are greyed out at the newest and oldest event (no more "No
    later event" message), and Play on a day with nothing recorded;
  - on a wide screen, messages appear at the foot of the events column, not over
    the controls;
  - focus rings show on the picture, the filters and the camera row, and a focused
    camera or filter scrolls into view;
  - small text over pictures is readable (4.5 : 1 or better);
  - the buttons no longer shift 2 pixels when a recording starts;
  - on tablets the picture stays at the top while you pick from the list;
  - an address for a camera Home Assistant no longer has says so above the row of
    cameras;
  - hover colours no longer stick after a tap, and the zoom's Reset is a full-size
    target on a phone.

## 0.78.0

**Playback gets a tab of its own.** Watching recordings was three taps deep
(Devices → a camera → Playback). It is now in the band, beside Live, and it has been
redrawn to match the rest of the panel.

- **The Playback tab.** The band reads **Live · Playback · Events · Devices**. Pick a
  camera at the top of the tab by its number and name, as on the Live board; Playback
  opens on the camera you watched last. A camera's page no longer has a Playback tab:
  a **Recordings** link beside its name opens it here. Old bookmarks and dashboard
  links to a camera's Playback still open the right camera and moment.
- **The recording sits on the same ink board as Live**, with the camera's number, its
  name, **sound** and **full screen** in the corners, and no browser controls over
  it. Before it plays, the board shows the chosen event's picture and what it was,
  with a large play button. On a phone the picture stays at the top while you scroll
  through the events.
- **One row of controls**: previous, play, next; the speeds; SD and HD; picture in
  picture, save event and download. On a phone the speed is one button, and the rest
  are under **More**.
- **Keyboard shortcuts**: Space or K plays and pauses, ← and → move 10 seconds,
  comma and full stop go to the previous and next event, F is full screen, M is the
  sound, and 1 to 9 choose a camera by its number.
- **A clearer timeline**: taller, with lanes for recordings and events, larger event
  marks with their pictograms, the time now labelled in red (nothing can be chosen
  after it), and a playhead you can see on any recording. Zoom with **−** and **+** at
  its right, a pinch, or Ctrl (⌘ on a Mac) and the mouse wheel; the wheel alone now
  scrolls the page.
- **The day's events read like the Timetable**: the same rows, the time now in red
  above them, and events you have not opened yet in red with **New**. Opening one
  here marks it seen, as on the Timetable.
- **Every state says what is true, on the picture**: a day being read, a day with
  nothing recorded, a day that could not be read (with **Try again**), a recording
  that would not start, and a camera with no recordings (over its latest snapshot).
  A failed start is no longer reported twice.
- **A doorbell whose recordings cannot be played here** shows the pictures of its
  events in the same layout as Playback.
- On a phone every control is large enough for a finger, and the Tab key follows
  the page's order at every width.
- **The camera entities for other cards are now "Fast live view"** ("Front Door
  Fast live view"). Ones you already have keep their entity IDs; a new one gets an
  entity ID ending in `_fast_live_view`.
- The keep-warm switches and the fast live view cameras show as unavailable while
  Reolink Viewer cannot reach the cameras, and come back with them.

## 0.77.0

**A tidier Reolink Viewer.** This release clears out what was left over from building
it. What you use every day works as before.

- **The soak report is gone.** It measured whether live view held up over a day
  while Reolink Viewer was being built. Live view works as before.
- **The dashboard cards report is gone.** The Reolink camera cards still sleep while
  Fully Kiosk's screen is off or its screensaver shows, and a doorbell ring still
  wakes the screen; they no longer send a log of what they saw.
- **The NVR capacity test and the picture integrity check are gone** from the live
  check. The live check still measures how quickly each camera's video starts on your
  device.
- **The playback check is shorter.** It no longer watches whether Home Assistant
  itself was slow, and no longer plays two viewers of one camera at once. Its other
  measurements are the same.
- **The hardware probe is gone.** To send what Reolink Viewer knows about your cameras
  with a problem report, use Home Assistant's own **Download diagnostics** instead:
  **Settings → Devices & services → Reolink Viewer → ⋮ → Download diagnostics**.
  The file lists versions, each camera's model, firmware and streams, and how the
  live view and the caches are doing. It leaves out passwords, addresses, serial
  numbers and camera IDs, and reading it does not wake a battery camera.
- **The checks are for administrators.** The Devices page's **Checks** card is now
  **Diagnostics**, with the live check, where to find the playback check and how to
  download diagnostics. **Details and playback check** under the Playback player, and
  the **ⓘ** button on each live tile, show only to administrators too.
- **The Playback timeline style moved** from **Details** under the player to
  **Devices → This device**, as **Playback timeline**. Your choice is kept.
- **Reolink Viewer's switches and sensors are on each camera's page.** "Keep live view
  warm", "Unusual activity" and the camera entities for other cards now show on the
  camera's own device page, named after the camera ("Front Door Keep live view
  warm"). Their entity IDs, and your automations, stay the same. "Something unusual
  seen on …" is still offered on the Reolink Viewer device.
- **"Unusual activity" sensors exist only while Learn what is normal is on.** Turning
  it off removes them; turning it on again brings them back. Their attribute `line`
  is now `threshold`, and `camera_id` is gone. The `reolink_viewer_unusual` event is
  unchanged.
- An entity whose camera is removed from Home Assistant is now removed too. A camera
  that is only offline, or a Reolink integration that is reloading, keeps its
  entities.
- New: a **Recording cache size** sensor on the Reolink Viewer device, off to start
  with.
- **Clearer options.** Reolink Viewer's options are grouped: **Learn what is
  normal** at the top, then **Unusual activity**, **Saved clips**, **Dashboards** and
  **Advanced**, each with a short explanation. Your settings are kept as they were.
  Some names changed: "Start deep in recordings over the Reolink protocol" is now
  **Faster seeking in recordings**, and the house-wide signals are **Context from
  your home**.
- **Adding Reolink Viewer before the Reolink integration** now says to set up the
  cameras in the Reolink integration first, and adding it says where it went.
- **Less to break on a Home Assistant update.** Reolink Viewer now relies on fewer
  parts of the Reolink integration, so a change there is less likely to turn its
  video off.
- **Problems show in Repairs.** When live view cannot start (most often because
  Home Assistant could not download its video service), **Settings → System →
  Repairs** says so, with the reason, and the message goes once live view runs.
- **Reolink Viewer notices a Reolink integration that loads late.** If Home
  Assistant's Reolink integration loads after Reolink Viewer, or reloads, Reolink
  Viewer checks again whether it can work with it: live view, recordings and the
  camera switches come back without a restart, and "Reolink Viewer needs an update"
  goes away by itself once it no longer applies.
- **A full disk no longer leaves Reolink Viewer half started.** When it cannot use
  its cache folder, **Settings → Devices & services** shows **Retrying setup** with
  the folder and the reason, and Reolink Viewer tries again by itself.
- What the removed reports saved on your Home Assistant is deleted the first time
  this version starts.
- Code nothing used any more is gone.

## 0.76.0

**Faster camera entities for other cards, as an option.** Turn on **Camera entities
for other cards** in Reolink Viewer's options (**Settings → Devices & services →
Reolink Viewer → Configure**), and each mains-powered camera gets a camera entity of
its own, "Front Door (Reolink Viewer)", for Home Assistant's own cards, the Advanced
Camera Card and the Home Assistant app's camera views. The option is off to start
with, and turning it off removes them.

- **The picture** is the one Reolink Viewer keeps, so it shows at once, and is taken
  again every 10 seconds while a card shows it.
- **The video** is the camera's low stream through Reolink Viewer, over WebRTC. On a
  camera kept warm it skips connecting to the camera, but still waits for the
  camera's next full frame (1 to 4 seconds). The Reolink camera card starts at once.
- Every Home Assistant user can watch them. Battery cameras have none.

## 0.75.0

**Settings marks what you changed from factory.** Reolink cameras keep each setting's
factory value. A camera's Settings now asks for them and marks each setting whose
value differs: **Changed from factory**, with the factory value, and **Back to
factory**, which sets it back through Home Assistant. **Only changed from factory**
lists just those.

- Marked: the image, day and night, streams, motion and AI sensitivity, infrared, the
  floodlight, post-recording time, recording audio and volume. Through an NVR,
  recording and push notifications too.
- A mark shows only where the camera's answer agrees with what Home Assistant shows.
- Battery cameras are not asked (it would wake them), nor the Doorbell.

## 0.74.0

**Picture integrity can compare RTSP with HTTP-FLV.** Under **Compare with**, choose
**The same stream over HTTP-FLV, at the same time** (low and high streams): the check
reads the stream both ways at once and compares them. It needs no recording, so it
works on a camera that records on motion with nothing moving.

- Errors over RTSP but none over HTTP-FLV mean that reading the stream over RTSP breaks
  it. Errors over both mean the picture is broken before it leaves the recorder.
- The report now says when the errors came, for each side, so you can see whether both
  broke at the same moments.
- Comparing with the recording works as before; HTTP-FLV is offered first.

## 0.73.2

**Picture integrity compares the live picture with the recording.** The comparison
failed on every camera, two ways:

- **A camera that records continuously:** "the recording's cut failed: stopped". The
  recording was cut, but the check let the cut go before reading its result, and letting
  it go marks it stopped. It now reads the result first.
- **A camera that records on motion:** "the recording's cut failed: timed out", after
  five minutes, whenever the recording ended within the minutes checked. The check now
  sees the cut finish.

## 0.73.1

**Picture integrity counts only the picture's errors.**

- A camera whose frames come a little faster than its nominal rate (the Duo 3's sub:
  20.03 fps for 20) made ffmpeg report "non monotonically increasing dts" every few
  hundred frames. Those lines are about the check's own decoding, not the picture, and
  are no longer counted as errors.
- A camera that records on motion is compared with any recording made during the
  minutes, over the part it covers. When there is none, the report says that something
  needs to move in front of the camera during the check.

## 0.73.0

**Picture integrity**, a new check for administrators at the bottom of the live check:
whether a camera's live picture arrives intact.

- It records a few minutes of one stream as live view plays it (RTSP for the main and
  sub streams, HTTP-FLV for the medium one), then cuts the recorder's recording of the
  same minutes as the reference.
- Both are decoded, the decoder's errors counted per 10-second window, and frames of
  both are shown at six moments, the live one above the recording's.
- The report is saved with the live check's; the video files are deleted once measured.

Another project measured RTSP damaging a Reolink Duo 3's picture; this checks yours.

## 0.72.0

**Talk now uses Home Assistant's own two-way audio.** Home Assistant 2026.11 added
talking through cameras, and it works through the doorbell as well as Reolink Viewer's
own talk did. **Talk** in a camera's live view now opens Home Assistant's view of the
camera, where **Start talking** is, so there is one way to talk, kept up to date by Home
Assistant and the Reolink integration.

- **Talk shows for every camera Home Assistant can talk through**, not only the battery
  doorbell: two-way audio on in **Settings** → **System** → **Labs**, the camera's
  Reolink entry on the RTSP protocol, and its stream over WebRTC.
- **The option "Everyone may talk through cameras" is gone**: who may talk is up to Home
  Assistant now.
- The Home Assistant apps also let you talk over http (iPhone 2026.10.3, Android
  2026.12.1 or later).

## 0.71.0

**Talk through the doorbell.** A battery doorbell on wired power has **Talk** in its
live view: hold it to talk and let go to stop, or tap to start and tap again to stop.

- Your phone's or computer's microphone, through the doorbell's speaker, over Home
  Assistant's own connection to the doorbell. Live view keeps playing.
- It needs a secure page (https, Nabu Casa, or the Home Assistant app), and says so on
  a plain http page.
- Administrators may talk; a new option, **Everyone may talk through cameras**, lets
  every user.
- It ends after 10 seconds without sound, or after 5 minutes; one person talks through
  a camera at a time.

## 0.70.5

A second doorbell event now plays (0.70.4 started the first one quickly).

- **The event you pick takes the doorbell's turn.** The doorbell sends one recording at
  a time. Once an event started, the panel loaded the next recording ahead, and the
  event you picked next waited behind it. Now a pick stops whatever else the doorbell is
  sending (except an event being saved).
- **Recordings loaded ahead wait their turn.** The next recording still loads, after the
  one you are watching has come.
- **The panel says what it is waiting for**: "Waiting for the doorbell to finish sending
  another recording…", or how far the recording has come ("Fetching the recording from
  the doorbell: 5 of 21 s").
- **A failed refresh no longer says the recordings could not be loaded.** Today's
  recordings are refreshed every minute; when the doorbell, busy sending a recording,
  did not answer, a warning covered the day still on screen. Now Details says so, and
  the next refresh tries again.

## 0.70.4

The doorbell's recordings now play (0.70.3 played them on the iPhone), faster and one
after another.

- **A doorbell recording no longer waits for the doorbell's other requests.** The first
  one took 52 seconds to start while its days were searched again; it starts as soon as
  the doorbell sends it.
- **Nothing is fetched ahead from the doorbell.** The doorbell sends one recording at a
  time, and the next one fetched ahead kept the event you picked next from playing.
- **Details says when a recording waited for another** ("waited 8 s for another
  recording").

## 0.70.3

- **The doorbell's past days get its recordings.** Days Reolink Viewer had saved from
  before 0.70.2 kept the doorbell without recordings, or with one long recording per file
  (and today's saved copy too): every camera's saved days are searched again once.

## 0.70.2

The second fix for the doorbell's recordings: they stopped part way ("the doorbell
stopped after 31 of 227 s").

- **Each event is its own recording**, from its start to its end (events that overlap or
  come within 10 seconds together). The doorbell's files can hold minutes of events, and
  the whole file came first: an event two minutes in waited a minute.
- **A recording the doorbell stops sending part way is asked for again** from where it
  stopped, and plays on. It fails only when the doorbell sends nothing more.
- **Details shows how far the doorbell's recording came**: "from the doorbell: first
  fragment 512 ms, 31 of 44 s, 2 tries, H.265".

## 0.70.1

A fix for 0.70.0: the doorbell's recordings did not play ("The recording could not be
fetched", a timeout).

- **While a doorbell recording is fetched, nothing else asks the doorbell anything.** The
  pictures of its other events and the day's search wait until the recording has come:
  opening Playback asked for them all at once, over the same connection.
- **A recording the doorbell does not send now says so**, and how far it came, instead of
  waiting for a timeout: "The doorbell did not send this recording", with the rest under
  Details.
- **Its first picture is shown as soon as it comes**, even when the doorbell's own clock
  is off.

## 0.70.0

The second step of Phase 12: the doorbell's recordings play in the panel.

- **A battery doorbell's recordings play in its Playback tab**, like any other
  camera's, while it runs on wired power.
  - Each recording is fetched from the doorbell's SD card over Home Assistant's own
    connection to it (no second login), then plays, seeks and saves (Save event) as an
    NVR's do.
  - The doorbell records in H.265 only. Safari plays it, and so does Chrome on a
    computer or tablet that decodes H.265; a browser that cannot now says so.
  - Needs Home Assistant 2026.11.2 or later. On an older one, or with the doorbell on its
    battery, the Playback tab shows pictures from each event, as before.

## 0.69.0

The first step of Phase 12, the doorbell's recordings and talk: can they come over Home
Assistant's own connection to the doorbell?

- **Devices → Hardware probe → Test the doorbell's recordings and talk.**
  - It reads which sound format the doorbell takes for talk.
  - It times the first 10 seconds of the doorbell's newest recording, fetched from its
    SD card over Home Assistant's own connection (no second login).
  - It checks that Home Assistant's connection keeps answering while the recording
    comes, and after.
  - The report gives a go or no-go for playing the doorbell's recordings, and for talk.
  - It only reads, and nothing is said at the door. Only on wired power. The recording
    part needs Home Assistant 2026.11.2 or later (reolink-aio 0.23.0).

## 0.68.0

The last of Phase 11's steps, research: can your cameras say which settings you changed
from factory?

- **Devices → Hardware probe → Ask each camera for its settings' factory values.**
  - It asks each camera for its settings with their factory values (image, motion and
    AI detection, lights, recording, audio, notifications, …).
  - The report says whether the camera keeps them, and which settings differ.
  - It only reads, and keeps the camera's on-screen text, which names it, out of the
    report.
  - If the cameras can say, a future version can mark changed settings and offer to
    put them back.

## 0.67.0

The fourth of Phase 11's extras: copy settings to other cameras.

- **Copy to…** at the top of a camera's Settings copies its settings to other cameras.
  - Choose what (image, detection tuning, lights, recording, notifications, audio, …)
    and to which cameras. The same model comes first.
  - A preview shows every change, from the value now to the new one. It also shows
    what each camera cannot take, and why: no such setting, an option it does not
    offer, out of its range, turned off.
  - Nothing changes until you press Copy. Each change then goes through Home
    Assistant, one at a time, and says whether the camera took it.
  - Never copied: the camera's name and on-screen text, pan, tilt and zoom, privacy,
    and actions such as recording now.

## 0.66.0

The third of Phase 11's extras: filters that start useful.

- **Each camera remembers its Playback filters** (Person, Vehicle, …) in this browser.
- **Motion only, hidden where it drowns the rest:** on a camera that records all the
  time, most events are motion and nothing more. From its first visit on, those are
  hidden from its events and its timeline.
  - The dashed **Motion only** button shows them again.
  - **Hide motion only** hides them again.
  - Cameras that record only on events show every event, as before.

## 0.65.0

The second of Phase 11's extras:

- **Save an event:** while an event plays, **Save event** under the player saves it as
  an MP4, from 10 seconds before it to 10 seconds after it, in the quality playing.
  - It is downloaded as soon as it is made, named for the camera, the day, the time
    and what was seen, for example `front-door-20261113-081603-person.mp4`.
  - It is the recording's own video and sound, cut at the key frame before the start,
    not re-encoded.
  - It takes as long as the recording takes to copy that far from the recorder.
  - Once saved, **Event saved** downloads it again for 15 minutes.
  - How much it keeps before and after is in Reolink Viewer's options (0 to 120
    seconds each).
- **Download recording:** "Download clip" is now called that, as it is the whole
  recording.
- **Picture in picture** under the player shows its icon and words on one line again.
  They were squeezed into a button the size of the ⏮ ▶ ⏭ ones.

## 0.64.1

- **Reset now resets the zoom:** clicking **Reset** on a zoomed recording or full-screen
  camera did nothing in Chrome and Safari, as the click was taken for a drag of the
  picture. A tap on a phone worked. A check with a real mouse and a phone's touch now
  runs on every change.

## 0.64.0

Scrubbing (Phase 10) is done: dragging along the timeline shows the picture on every
device the owner checked, Chrome and Safari on the Mac, the iPhone app and the wall
tablet. And the first of Phase 11's extras:

- **Zoom into the picture:** on a recording, and on a camera in full screen, zoom in on
  part of the picture, up to 8×.
  - **Phone or tablet:** pinch, drag, or double-tap.
  - **Computer:** a trackpad pinch (Safari's too), or Ctrl or ⌘ with the mouse wheel;
    once zoomed, scroll or drag to move around. Not zoomed, a scroll is the page's.
  - **Keyboard:** + − and 0.

  It never moves past the picture's edges into the black around it. A pill shows how
  far in you are, with Reset. On a recording, the video's own controls hide while
  zoomed, and Reset brings them back. Dragging along the timeline while zoomed shows
  the same part of each picture.
- **One alert for a visitor who moves between cameras:** this morning, someone at the
  front was alerted, then again in the back yard 4 minutes later. Now the same kind of
  thing on another camera within 5 minutes of the last alert is part of the same
  visit. A press of the doorbell still alerts on its own.

## 0.63.15

From the owner's wall tablet check of 0.63.14 at 8:12 AM. Today's timeline appeared in
0.16 s (5.8 s the morning before), and the speeds ran on yesterday's 3.7 min recording,
as today's longest was 40 s. With this run, every device has passed.

- **The playback check (v0.9.1) finds the earlier days again:** it said "no earlier
  recording day this month", with recordings on the 9th, 10th and 12th. Today's
  timeline now shows at once, so the check looked before the page had loaded the
  month's list. It now asks Home Assistant for the month's recording days itself.

## 0.63.14

From the owner's wall tablet check at 6:27 AM and the learning check the same morning.

- **One alert per visit:** overnight, an animal on Front Yard Right was alerted 31 times,
  about every 5 minutes for two and a half hours. Each detection looked as rare as the
  first, because the camera only learns at night. Now, after an alert, more of the same
  kind on that camera stay quiet until 30 minutes pass without one there. The panel
  still tags each that stands out, and the learning check counts the quiet ones as
  right.
- **Today's timeline is ready at any time of day:** every 15 minutes, each camera's
  today is brought up to date in the background, one camera at a time and only what is
  new. The first open of a day no longer waits for a full search (5.8 s on the tablet).
  The panel's own warm-up now also searches one camera at a time, so the camera on
  screen isn't stuck behind the others.
- **The playback check (v0.9.0), speeds:**
  - It uses a recording of 2 minutes or more, from an earlier day if today has none.
    Early this morning Garage's only recording was 40 s, and 4× ran out of it.
  - A speed that runs out of recording is "not measured", not a stutter.
  - The frame rate it measures against now comes from the 1× counter when that is
    right, and otherwise from the average time between frames. It read 17 frames a
    second for Garage's 15.

## 0.63.13

From the owner's playback checks of 0.63.12: the iPhone app over Tailscale found no
problem, and dragging on the wall tablet showed a picture every 0.05 s. With them,
dragging has passed on every device: Chrome and Safari on the Mac, the iPhone app and
the wall tablet.

- **Today's timeline appears at once after a restart:** the first time the panel
  opened after Home Assistant restarted, today's timeline took 5 to 9 s. Nothing was
  kept for today, and the recorder searched each camera's whole day at once. Each
  camera's last copy of today is now kept, and shown straight away, while the newer
  part is fetched in the background. Only what came after that copy is searched.
- **The panel's search goes first:** when the panel asks for a day that the background
  warm-up is still waiting to fetch, that search moves to the front.
- **The learning check and the nightly relearn:** alerts are judged with what was
  learned up to the night before. The panel's Unusual tags are judged again each night
  with what was learned since. An alert from before the last relearn that is no longer
  tagged is now a note, not a fault ("judged again with what it had learned since").
  Nothing needs marking by hand: Reolink Viewer learns only from what the cameras
  detect.

## 0.63.12

From the owner's playback checks of 0.63.11 on Garage. In Chrome on the Mac, everything
passed. In the Home Assistant app on the iPhone, over Tailscale, events started in about
0.5 s, and dragging showed a new picture every 0.1 s, decoded on the phone itself.

- **The playback check (v0.8.9) no longer calls 0.5× a stutter on the iPhone:** the
  phone showed every frame at half speed, 7 a second for Garage's 15. But Safari's own
  frame counter counted about twice as many at that speed, and the check compared what
  it saw against that. Where the counter disagrees with the frames shown, each speed is
  now judged against the recording's frame rate as shown at normal speed.
- **A slow second viewer while dragging says why:** on the iPhone, the second recording
  playing during the drag took 27.5 s to start (other runs: 0.1 to 1.5 s). The check now
  names the recording it played, and when it takes over 2 s to start, adds what the
  server did for it.

## 0.63.11

From the owner's playback check of 0.63.10 on Garage, in Chrome on the Mac on the LAN:
dragging now shows pictures, one every 0.05 s, on every pass, and the check found no
problems. It did say "no events today", though an hour earlier it had opened events
from that afternoon.

- **The playback check (v0.8.8) says when today's event search failed:** right after
  Home Assistant restarted, the camera's event search failed and was retried. The
  recordings were found, but the check took the empty list of events to mean "no events
  today". Now each timeline row says when its event search failed, and with what error.
  Before opening events, the check asks for today once more. If the search fails again,
  that's reported as a problem, not as a quiet day. The timeline itself already searched
  again on its own.
- **A timeline row that joined a search already running says so:** the first row's
  search times can be longer than its own wait, because it joined the search the page
  had started as the tab opened.

## 0.63.10

From the owner's playback check of 0.63.9 on Garage, in Chrome on the Mac on the LAN.
Every row passed but one: dragging still showed no pictures. This time the check said
why: each picture arrived and sat at the right moment, but the video never had it
ready to show.

- **Dragging in Chrome on a plain-HTTP address shows pictures:** the Mac's video
  decoder can hold each frame back until it has seen a few more, in case they need
  reordering, and a picture while dragging is a single frame. The small video that
  shows them now tells the decoder after each picture that no more is coming, so it
  hands the frame over at once. The next picture carries on as before. A test in a
  real browser now drags through recordings that make its decoder hold frames the
  same way.

## 0.63.9

From the owner's playback checks of 0.63.8 through Nabu Casa (Front Yard Right with HD,
Front Yard Left) and on the LAN (Garage), and the learning check. Front Yard Left's
first deep start now takes 0.57 s (1.09 s before). On the LAN in Chrome, dragging
along Garage's timeline showed no pictures at all.

- **Dragging in Chrome on a plain-HTTP address:** Chrome allows WebCodecs only on
  secure (HTTPS) pages, so on the LAN the pictures go through a small hidden video
  instead, and in your Chrome none showed. Its video now stays rendered (invisible,
  not hidden) while it loads a picture, since a browser may skip work for a hidden
  video. A picture also counts as shown once the video is at its moment, even if the
  browser never says it has finished seeking. If pictures still don't show, the check
  and Technical details now say why: the source didn't open, the picture was refused,
  or the video never reached its moment.
- **Home Assistant waiting, not working:** a start was "slowed by Home Assistant's
  own code", but Home Assistant's main loop had been idle, waiting for something to
  do, while it ran late. That happens when another of Home Assistant's threads is
  running, or the computer gives Home Assistant no time. The check now names the
  thread that was running ("the Radarr integration, in another thread"), or says the
  computer was busy when none was.

## 0.63.8

From the owner's playback checks of 0.63.7: Safari on the Mac with Spook turned off,
and Chrome through Nabu Casa. With Spook off, every row passed. Starts took 0.03 to
0.5 s, and letting go after a drag under 0.1 s. The owner tried the new timeline by
hand: "works great and looks great".

- **HD just past where a download stopped starts at once:** an HD start at 6.2 min
  into a recording took 4.2 s. An hour earlier, its download had stopped at 6.1 min,
  where the recorder's direct video took over, and that had since ended. Being so
  close, the start picked the download back up. But the recorder always sends a
  recording from its beginning, so 244 MB had to be read again before any new video
  came. The download then went on to fetch the whole hour, 2.4 GB. Now, when picking
  a stopped download back up would mean re-reading more than 32 MB, the start uses the
  recorder's direct video instead: about 0.7 s, with nothing more downloaded.

## 0.63.7

From the owner's playback check of 0.63.6 in Safari on the Mac, and the owner's ask
for a timeline like Nest's and UniFi Protect's.

- **The timeline keeps the play point in the middle:** the timeline moves under it
  as the video plays. Drag the timeline left or right to move through the day; the
  picture at the play point shows as you go, and it plays from there when you let
  go. Click an event's mark, or any time, to play from it. Zooming keeps the play
  point's time in the middle, and a sideways swipe on a trackpad moves through the
  time too. A day opens 6 hours wide instead of the whole day. The old style, with
  the play point moving along a still timeline, is under **Details**, **Timeline**.
- **A frozen video is nudged on:** in Safari, a video jumped to 8 s before the end of
  a recording said it was playing, with those 8 s loaded, but its time never moved,
  so it never went on to the next recording. Now, if a video that says it's playing
  has video loaded ahead but its time hasn't moved for 1.5 s, it is moved on by
  0.1 s, then 0.2 s and 0.3 s if needed. The check and Technical details count these
  nudges.
- **The check names the integration that held Home Assistant up:** the work holding
  it up was a Jinja generator inside Spook. By the time Reolink Viewer looked up
  whose it was, the generator had moved on and no longer showed its caller. The
  whole stack is now read in one go at the moment of the hold, so "In short" says
  "by the Spook integration, not Reolink Viewer".

## 0.63.6

From the owner's playback check of 0.63.5 in Safari on the Mac, over the LAN, on
Front Yard Right in the daytime. Most rows passed, including two Safari failures
from earlier versions: going back from HD to SD, and moving on to the next
recording. Dragging beside a second viewer was tested for the first time and
passed. But letting go after a drag showed no video for 20 s, and the report
couldn't say why.

- **A release that shows nothing says why:** if letting go of a drag shows no video
  within 20 s, the check now says what the video was doing: paused or waiting,
  where it was, what it had loaded, whether more was on its way, and whether the
  browser refused to play it. It then presses play itself, and says whether that
  started it, was refused, or still had nothing to show. The address, server and
  Home Assistant lines for that start are printed too; before, they were skipped
  when it failed.
- **A refused play is kept:** when the browser refuses to play a video or cuts a
  play short, the player now keeps the reason. Before, it dropped it silently.
  Technical details shows it, along with Safari asking the player to pause
  fetching.
- **Mac Safari setups:** the check's setups now include "Mac Safari" for the LAN,
  Tailscale and Nabu Casa. Safari picks the LAN one by default.

## 0.63.5

From the owner's playback check of 0.63.4 in Chrome through Nabu Casa, on Front Yard
Right. The check named what had held Home Assistant up in earlier runs: Spook,
another integration, reading through templates for over a second at a time. During
one hold a cached jump that took Home Assistant 2 ms reached the browser after 2.5 s,
and the check marked it as failed.

- **The check names the integration in plain words:** "held by the Spook
  integration", "Reolink Viewer itself", or "Home Assistant's Recorder integration",
  then the file and line. "In short" says whether it was Reolink Viewer or not. Home
  Assistant now finds the integration however deep in a library the work is, and
  times each hold to its end instead of to when it was first noticed.
- **It adds up the holds:** the line after a start gives how many times Home Assistant
  was held up in the last 10 s and for how long in all, as well as the longest.
- **A start another integration slowed isn't failed:** if it took longer than it
  should while another integration held Home Assistant up, the check gives its time
  as "slowed by the Spook integration" and doesn't judge it. If Reolink Viewer itself
  held Home Assistant up, it's reported as a problem.

## 0.63.4

From the owner's playback check of 0.63.3 in Chrome through Nabu Casa, on Front Yard
Right. Everything passed, and Home Assistant was held up for 0.2 s at most.

- **Jumping within a recording is quicker over a slow link:** after a start from the
  recorder's direct video, a jump into the part already downloaded took two trips to
  Home Assistant: one for the video, then one for a short header the browser needed
  first. Through Nabu Casa that took about 0.4 s on every run. The header now comes
  with the video, in one trip, which should bring the jump down to about 0.25 s. A
  jump the other way, from the downloaded part to the recorder's direct video, saves
  the same trip.
- **Shorter holds are named:** Home Assistant now notes what held it up from 0.15 s,
  where it waited for 0.3 s before, and it looks twice as often. The run's longest
  hold was 0.2 s, too short to be named.

## 0.63.3

From the owner's playback check of 0.63.2 in Chrome through Nabu Casa. Everything
passed, and a deep start into an hour not yet downloaded took 0.64 s. But Home
Assistant was held up by other work for up to 1.3 s, and the report couldn't say by
what.

- **The check says what held Home Assistant up:** while the check or Technical details
  is open, Home Assistant notes where it was busy each time it is held up for more
  than about a third of a second, down to the file, line and function. The check
  shows it after each start ("held by …"), so the next run can tell whether it's
  Reolink Viewer's own work, and which part, or another integration.
- **The summary names where it happened:** "In short" now names the rows whose starts
  found Home Assistant held up. Some rows don't print a line for their start, and the
  1.3 s hold in that run wasn't on any line.

## 0.63.2

From the owner's playback checks of 0.63.1 through Nabu Casa, on Front Yard Right and
Front Yard Left.

- **The check carries on when a row fails:** on Front Yard Left the page lost its
  connection to Home Assistant partway through, and the whole check ended with
  "Check failed: [object Object]". Now that row is reported as failed, with the reason
  in plain words ("Connection lost"), and the rest of the check runs.
- **A slow start says when Home Assistant was busy:** if Home Assistant was held up
  for half a second or more while a video started, that start's own line now says so.
  Before, only the summary said it, without saying which start.
- **Cameras with a full picture only every few seconds start sooner:** for a video the
  recorder sends directly, the first stretch now also includes the part after the
  moment you asked for. On Front Yard Left, which has a full picture every 4 s, the
  video had waited for a second stretch.

## 0.63.1

From the owner's playback check of 0.63.0 in Chrome through Nabu Casa. Partway through,
the Playback tab stopped showing video and pictures. The cause was a fault in Home
Assistant's handling of the recorder that was there before 0.63.0; this run hit the
one situation that triggers it.

- **Switching quickly between recordings no longer mixes them up:** when you jump to
  another recording of a camera while the recorder is still sending the last one, the
  end of the last one can arrive first. Home Assistant took it for the start of the
  new one and put the new recording's video at the wrong times, in that run past the
  end of the hour. Home Assistant now recognises the old recording's leftovers and
  drops them.
- **The player no longer gets stuck asking for the same moment:** if the video that
  comes back doesn't cover the moment it asked for, the player stops after three tries
  and starts again, instead of asking forever. In that run it asked 2,353 times.
- **Pictures while dragging always get an answer:** if the camera or Home Assistant is
  too busy, the picture now comes back within 4 s saying so, instead of no answer.
- **Videos the recorder sends directly start sooner:** the first stretch now holds a
  little more than the moment itself, so the video can show it without asking again.
  This gives these starts the saving 0.63.0 brought to starts from saved video.

## 0.63.0

From the owner's playback check of 0.62.2 in Chrome through Nabu Casa. Every check
passed, and the slow starts of the run before did not come back. The new figures show
that Home Assistant did its own part of each start in milliseconds. The rest was the
trip through Nabu Casa: 0.2 to 0.5 s for each request.

- **Videos start one round trip sooner:** to start a video, the panel asks Home
  Assistant for its header and then for its first stretch. It used to ask for the
  first stretch only once the header had arrived. Now it asks for both at once,
  which saves about 0.2 to 0.4 s on each start that isn't already loaded through
  Nabu Casa or the iPhone app away from home. On the home network the saving is
  small.

## 0.62.2

From the owner's playback check of 0.62.1 in Chrome through Nabu Casa. Several video
starts took 1.5 to 2.6 s, although the recorder answered within a fraction of a
second. Each time, Home Assistant was downloading or had just finished downloading an
hour of video. This release makes the check say where the time went, so the next run
can show the cause.

- **The server's own time for each video request:** the check now gives Home
  Assistant's own time beside each answer (for example "answer 1938 (server 612)"),
  and beside the request for the video's address. A big difference means the time
  went on the way between Home Assistant and the browser, not in Home Assistant's
  work on the request. It shows on pages served over https, such as through Nabu Casa.
- **How busy Home Assistant was:** after each start, the check says how long Home
  Assistant was held up by other work in the 10 s before, and how many downloads
  from the recorder and file rewrites it was running. "In short" says so when it
  was held up for half a second or more. Home Assistant only measures this for 5
  minutes after the check or Technical details last asked.

## 0.62.1

From the owner's playback checks of 0.62.0 in Chrome through Nabu Casa, on Front Yard
Right and Garage.

- **A video starts sooner near the end of a recording:** the next recording now
  starts loading once the video you asked for shows its first picture, not at the
  same moment. In that run, an event 2 minutes before its recording's end took 3.5 s
  to start, sharing the connection with the next recording's download.
- **The check says where a missing picture was:** on Garage, one moment of ten got
  no picture from the recorder, both times it was asked. The "pictures from the
  server" row now says where that moment is in its recording (for example, "1.2 s
  before the end of a 19 s recording"), so the next run can show the cause.
- **The user guide no longer says** unusual marks and their automation event "come
  in later versions": both are there.

## 0.62.0

Dragging along the timeline, from the owner's playback check in Chrome through Nabu
Casa, where a slow drag showed a new picture only every 0.65 s. Phase 5 is done: its
two-viewer check passed in Safari and in Chrome.

- **Dragging pauses the video:** the picture you drag to covers it anyway. Before,
  the video played on underneath, and when the recorder was sending it, the recorder
  had to take turns between that video and the pictures, so each picture waited
  longer. Let go and it plays from the new place; if the browser takes the drag (a
  page scroll, say), the video plays on where it was.
- **Letting go plays from the picture you see:** the video now starts on the frame
  shown, not up to a second or so after it. A picture that lags behind the pointer is
  passed over, and the video starts at the pointer.
- **Pictures come sooner when someone else is watching the same camera:** Home
  Assistant now sends each picture as soon as it has it, before the short pause it
  keeps so the other viewer's recording stays clean.
- **The playback check (v0.8.0) measures the slow drag twice:** once alone, against
  the 0.3 s target, and once while a second viewer plays another recording of the
  camera, where it checks that viewer never stalls. It also checks that the drag
  paused the video, and says where the video began after letting go.

## 0.61.3

Ready for Home Assistant 2026.11.2, which brings reolink-aio 0.23.0. That
reolink-aio release answers our report of the recorder's download cut
([reolink_aio#240](https://github.com/starkillerOG/reolink_aio/issues/240)).

- **The Doorbell's timeline pictures keep working on 2026.11.2:** reolink-aio
  0.23.0 takes out the step Reolink Viewer used to turn the Doorbell's past
  pictures into images. On 2026.11.2 the Doorbell's timeline would have shown no
  pictures, and the events check's picture samples would have failed. Reolink
  Viewer now does that step itself, with the same request to the Doorbell and the
  same ffmpeg conversion, so nothing changes on today's Home Assistant.
- **Tested on the next reolink-aio:** every change is now also tested with the
  reolink-aio that Home Assistant's next release will ship, so a change like this
  one shows up before that release does.

## 0.61.2

From the owner's run of the playback check in Safari on a Mac.

- **The check says why Safari failed, so it can be fixed:** in that run Safari did
  not move on to the next recording at the end of one, and going back from HD to SD
  failed ("media error 4"). Where either fails now, the report gives the video's
  state (where it stopped, what it had loaded, its error) and what the panel had
  fetched for it. Run it once more in Safari to find the cause.
- **Speeds not measured are not called a stutter:** with the window behind another,
  the browser plays nothing, and the check said "Playback stutters at 2×, 4×, 8×".
  It now says those speeds were not measured, and to keep the page in front.
- **A failed return from HD to SD is in "In short"** as a problem, where it was only
  in the lines below.

## 0.61.1

From the owner's first run of the new playback check (0.61.0's page on a Home
Assistant still running 0.60.0).

- **The panel says when an update is half done:** when the page and the Reolink Viewer
  Home Assistant runs are not the same version, a note over every page says which to
  do: restart Home Assistant (it has not restarted since HACS updated it), or reload
  the page (the browser kept the old one). The playback check says both versions at
  its top, and counts a difference as a problem.
- **The check passes nothing it could not read:** its V row passed "back at rest" on
  the Reolink protocol login alone when the NVR's list of users could not be read (the
  older Home Assistant did not have the command). It now says the list was not read,
  and why, with no ✓.
- **The check says where a release's start spent its time:** letting go took 4.7 s in
  that run, where a start from cold takes 1.0 s; the P row's release line now gives
  the start's steps and the server's side (the recorder's cut, its slot, its reply), to
  find out why.

## 0.61.0

The rest of the checks you ran by hand now run themselves (after 0.60.0's drag
rows): the owner's ask, "It's confusing for me to follow with the steps".

- **Two viewers on one camera (the playback check's new V row):** the check plays a
  recording on the camera, starts a second viewer off screen in another, then far
  into the first one's, and watches the first for stalls; then it stops both, the
  second as a closed tab, and waits for the NVR's list of users to be back at rest
  (it reads the list itself). Each with ✓ or ✗; about a minute and a half.
- **The learning check (Devices → Learning what is normal → Run the check):** from
  this update on, Home Assistant keeps each unusual event it fires and which
  automations ran on it. The check compares them with the panel's marks: each mark
  fired once, within 2 s of the detection; nothing fired that is not marked; the
  house-wide signals chosen are there and learned with; an automation listens and
  ran on every event. Each with ✓ or ✗, and a report to copy.
- **A clean install, checked on every change:** the release zip is installed as HACS
  installs it into an empty Home Assistant (the oldest supported and the newest),
  added and set up, and every part of the panel loads.

## 0.60.0

Dragging along the timeline works, and the playback check now tests it for you.

- **Dragging shows the pictures** (from the owner's first drag on 0.59.0: no picture
  came): a drag's time comes from the pointer's position, in fractions of a
  millisecond, and Home Assistant took such a time for no request and never
  answered; the panel then waited on that first picture for the rest of the day.
  The panel now asks in whole milliseconds, Home Assistant takes fractions too, and
  a picture not answered within 5 s no longer holds up the next. (The playback
  check's F row asked in whole milliseconds, so it passed.)
- **The playback check drags the timeline itself (its new P row):** over what the
  video has loaded, then slowly over a recording not cached, the same stretch again,
  and fast, with another recording of the camera playing meanwhile; then it lets
  go. It reports, each with ✓ or ✗: how often a new picture came and how near the
  pointer, whether a fast drag catches up when the pointer stops, whether the
  picture stays until the video starts, whether the recording playing stalled, that
  hovering fetched no thumbnail, and the NVR's logins. Run it from Details →
  playback check, as before; on the iPhone app and the wall tablet too.
- **Technical details says how pictures are painted** while dragging: WebCodecs,
  or MSE and why (e.g. a page over plain HTTP).

## 0.59.0

Dragging along the timeline shows the recording at the pointer (Phase 10's step 2).

- **The picture under the pointer while you drag:** where the video on screen has
  the moment, it shows it as before; elsewhere the panel asks Home Assistant for the
  key frame there and shows it over the video, with its own time in the corner. One
  picture is asked for at a time, always the newest place the pointer reached, so a
  steady drag keeps showing pictures. The arrow keys show them too as they step.
- **Release plays from there:** the picture stays until the video's first frame,
  so the screen goes from the picture straight to the video.
- **A picture that lags is dimmed:** one further from the pointer than the camera's
  key-frame interval (a second on Front Yard Right, 4 s on the others) is shown
  dimmed until the next one comes.
- **Hovering is as before:** without a press, the thumbnail above the timeline.
  While dragging, that box shows only the time, and no thumbnail is fetched.
- **Where the browser cannot show them:** the picture is decoded with WebCodecs,
  or played through MSE where the browser has no WebCodecs. Where it has neither,
  or the session will not open, a drag shows what the video has buffered, as in
  0.58. **Technical details** says how many pictures were shown, or why there
  are none.

## 0.58.1

From the owner's check of 0.58.0 (the playback check's F row on Front Yard Right).

- **A scrub's picture is the one at the moment:** the recorder starts a cut a few
  seconds early, and 0.58.0 kept its first key frame, up to 3.9 s before the moment
  on a camera with a key frame every second. The key frame at or before the moment
  is kept now: within one key-frame interval of it.
- **Pictures found before answer again:** the second pass over the same moments came
  from the recorder again for 6 of 10; a picture found earlier now answers any moment
  within the camera's key-frame interval after it.

## 0.58.0

Pictures for scrubbing, from the server (Phase 10's step 1). Nothing changes on
screen yet: the next step shows them as you drag along the timeline.

- **The picture at any moment of a recording:** Home Assistant hands the panel the
  key frame at the moment asked for: from the recording if it is cached, else from a
  2-second cut the recorder sends (about 0.2 s on the owner's NVR); it keeps the
  pictures it found for the next pass over them. A camera that does not take the
  Reolink protocol gives its thumbnail instead.
- **A recording playing on the same camera goes on:** a picture's cut takes its
  turn as another viewer's would, and what it sends after its end does not reach the
  recording that plays.
- **The playback check's F row:** it asks for the pictures at 10 moments of the day,
  twice, and says how long each took, where it came from, and that each decodes.

## 0.57.0

Measuring before scrubbing shows the picture (Phase 10's first step). Nothing
changes in how the panel plays; two diagnostics gain what the next step is
decided on.

- **The hardware probe's scrub cuts:** under **Test replay over the Reolink app's
  own protocol**, a new **Scrub cuts** box times short recording cuts at 20 moments
  through each camera's sub recording: one at a time, back to back as a drag would
  ask, and taking turns with a recording that plays. Each stream's report also gives
  its key frames' size and how far apart they are.
- **The playback check's K row:** it reads the key frames of the recording it plays
  and decodes each one on its own (WebCodecs), as showing pictures while dragging
  would, and says how long that takes on the device, for SD and, with HD, the main
  stream.
- **Phase 9, the Wall, is done:** both checklists passed on the owner's desktop and
  wall tablet.

## 0.56.0

The Wall as a kiosk, and on a dashboard.

- **The pointer hides** after 3 seconds still over the Wall, and comes back when it
  moves.
- **The screen stays awake** while the Wall shows, where the browser can (over
  https); in Fully Kiosk, Fully's own settings do it, and with its JavaScript
  interface on, the Wall's video stops while Fully's screen is off or its
  screensaver shows.
- **Reolink Wall**, a dashboard card: one of your saved layouts on a dashboard, as
  the Wall shows it, with or without its bar. Choose the layout in its settings; a
  tap on a detection opens its recording in the panel.

## 0.55.0

The latest detections on the Wall.

- **A tile lights up** with a red frame and what its camera sees (Person, Vehicle…)
  the moment one of its detection sensors turns on in Home Assistant.
- **A strip along the bottom** holds each camera's newest detection: a picture, what
  and when, **New** until you open it, **Unusual** when it stood out. A tap opens the
  recording. A detection going on leads it as **Now**; tap it to see the camera large.
- **Layouts can leave out the floodlight and siren buttons** on their feeds (Layout ⌄
  → Show), and the strip too. The cameras' other controls stay.

## 0.54.1

From the capacity test with 2 and 3 full-resolution streams.

- **Two HD tiles per NVR:** the NVR played six SD streams, three full-resolution ones
  and a recording at once without slowing, so it now serves up to 9 streams (was 7),
  and the Wall plays two tiles in HD on it at once (was one).
- **The capacity test no longer blames the NVR** for a camera whose full-resolution
  stream sends nothing while a stream added after it plays: it says that is the
  camera's (the Duo 3's 16 MP stream), and counts the streams that did play.

## 0.54.0

HD in the Wall's large tiles.

- **The large tile plays in HD:** the large slot of 1 + 5 and 1 + 7, a camera alone on
  the screen, and any tile shown larger than its camera's SD picture. It says **Live
  HD**; the SD video plays until the HD video's first picture, as in full screen.
- **One at a time per NVR**, the large slot first; the other tiles stay in SD, and
  their ⓘ says why.
- **It gives way:** HD in a tile takes a stream only when the NVR has one free, and
  gives it back as soon as another screen, full screen or a recording needs it (SD
  for a minute, then it tries again). Away from home the tiles stay in SD, unless you
  chose HD on that device.
- **The capacity test** can open 2 or 3 full-resolution streams at once (**Full-
  resolution streams in it**, in the live check), to see whether an NVR could play more
  than one HD tile.

## 0.53.0

Arranging the Wall.

- **Move cameras between cells:** drag a tile onto another; on a touch screen, tap
  **Arrange**, then a camera and where it goes. A saved layout keeps the new order for
  every device you sign in on.
- **A double tap** puts a camera in the large slot of 1 + 5 and 1 + 7, or shows it
  alone on the screen and back.
- **Pages and tours:** more cameras than cells make pages (‹ 1 / 2 › in the bar), and a
  layout can turn them by itself, every 10 seconds to every 2 minutes.
- **From the keyboard:** the arrows move between cells, Shift with an arrow moves a
  camera, Enter makes it larger, Esc brings it back; each move is said to a screen
  reader.

## 0.52.0

The Wall: the Live page as a monitor.

- **Wall**, on the board: the cameras' video only, large, fitted to the screen with
  nothing to scroll, under a thin bar with the layout, the time, full screen and the
  way back to the board.
- **Layouts:** All cameras (packed by shape, as the board), 1, 2 × 2, 3 × 3, 4 × 4,
  1 + 5 and 1 + 7, named and saved for your user, so every device you sign in on can
  show them; each has its own address (`#wall/<name>`) for a kiosk's start page.
- **Each device remembers** whether it shows the board or the Wall, and which layout.

## 0.51.0

Unusual events for automations.

- **Each detection is scored as it begins** (and again when it ends, for one that
  lingered), against what its camera has learned.
- **`reolink_viewer_unusual`**, an event on Home Assistant's bus, once per incident: the
  camera, what it was, the score and the sentence saying why. The user guide has a
  notification automation using it.
- **"<Camera> unusual activity"**, a sensor per camera on the Reolink Viewer device, on
  while something unusual is going on; and a "Something unusual seen on <camera>" trigger
  in the automation editor.

## 0.50.0

House-wide signals: what the house says beside each detection.

- **House-wide signals to learn with**, in the options: anyone home, the alarm, a gate
  or door lock, the light outside... Each detection is learned with what they stood
  at, so a person on the drive with everyone away can stand out where the same person
  with someone home does not. Their last days come from Home Assistant's history.
- **Said where it counts:** a mark's sentence ("…, and with House alarm armed away"),
  Why it is unusual, Devices → Learning what is normal ("Learned with …"), and each
  camera's What it has learned.
- A signal that is offline or starting up says nothing either way.

## 0.49.0

- **What it has learned**, on each camera's Overview: per kind of thing it sees, when
  (each hour), on which days, for how long and what fired first, with what it has seen
  too few times to know marked **Can stand out**. The way to spot a camera that learned
  something wrong.
- **A mark's count is a total:** "Package on Doorbell — seen 8 times in 10 days".
  Marks of the past are scored against today's model, so two packages a day apart both
  said "8th time"; and "Package at all on" now reads "Package on".
- **The numbers behind it** name the daily cap as the line only when it is above the
  floor; at or under it, it holds nothing back.

## 0.48.0

Unusual events in the panel.

- **Marked events on the timetable.** On the home view and Events, an event marked
  unusual has an **Unusual** tag, and **Why it is unusual** under it: its sentence,
  then each signal (what it was, the time of day, how long...) in words, with a bar
  for how far it pushed the event towards rare or usual.
- **Events → Marked: Unusual** shows only the day's marked events ("Learning…" until a
  camera marks).
- **A marked event the camera does not list** gets a row of its own, seen by Home
  Assistant's sensors.

## 0.47.5

- **Balanced marks a few a day again.** With what is known no longer standing out
  (0.47.4), its line sat too high: it marked about 1 a day. It now marks whatever is
  new enough to be rarer than chance, at most 3 a day across the property.
- **More, including borderline ones** now counts as new what a camera has seen fewer
  than 20 times (rather than 10), at most about 6 a day; **Only the strangest** marks
  under one a day.

## 0.47.4

Unusual events, tuned on the third week of marks: what happens most days is not unusual.

- **Whatever a camera has seen 10 times is known there:** a time of day, a length, a
  day of the week, as kinds already were. "Vehicle lasting about 16 s — 14th time in 8
  days" is no longer marked; a mark's sentence now says "2nd time", "7th time", never
  "14th". Expect fewer marks; **More** in the options marks more.
- **What fired first only counts when nothing did:** someone appearing without what
  usually comes first still stands out, but "21s after Dogs" no longer does (on a busy
  property, which camera fired last is mostly chance).

## 0.47.3

- **A mark never says "usual" any more.** One person crossing several cameras counted
  each step from one camera to the next as "what fired first", a rare step, which alone
  could mark them ("Person at 16:56 — usual for Back Yard, Front Yard Left, …"). Now
  the later cameras of an incident take what fired before the whole incident, and a
  mark always says what stood out.
- **A restart shows what it learned at once:** the model is kept beside the journal
  between restarts (and deleted with it), instead of being learned again each time.

## 0.47.2

Unusual events, tuned on the second week of marks: fewer that are not worth a look.

- **Only lasting longer than usual stands out.** A detection briefer than usual (a
  passing car, a false one: "Vehicle lasting about 1 s") is no longer marked for
  being brief; someone lingering still is.
- **A kind a camera has seen 10 times is known there:** the doorbell on the doorbell
  camera, or a package, no longer stands out just for being one. It still does at a
  strange hour or for a strange length, and a kind new to a camera still stands out.
- **What fired first** now means another camera's detection, not its motion: with
  motion on several cameras most of the day, which camera came last was close to
  random ("9s after Dogs").
- **"Learned … in N s"** now also says how much of that was computing, and how much
  waiting behind Home Assistant.

## 0.47.1

Unusual events, tuned on the first week of marks.

- **Motion is no longer marked.** It still counts toward what is normal (what fired
  first, what a camera usually sees), but the marks go to people, vehicles, animals,
  doorbell presses and the like. Motion was 10 of the first 25 marks.
- **One mark per incident:** the same kind of thing on several cameras within a
  minute is one mark, naming every camera: "Animal at 02:25 on Front Yard Right,
  Front Yard Left and Doorbell". The daily allowance counts incidents, so more
  different things get through.
- **The time of day counts once.** The time of day and the time from sunset were
  counted as two signals though they say nearly the same thing, so night-time events
  stood out twice over. Now each counts half, and a sentence says the time once.
- **The journal's size is right again:** the one-time compaction in 0.47.0 left a
  write-ahead file of a few megabytes beside it; it is now emptied at the next start,
  and kept small.
- **"Learned … in N s"** now shows how long the learning took, not counting its wait
  for a free thread at Home Assistant's start.

## 0.47.0

Phase 8, step 2: Reolink Viewer learns what is normal for each camera, and marks what
is not.

- **Unusual events:** with **Learn what is normal** on, each camera learns from its
  journal how often it sees each kind of thing at each time of day, how long after
  sunset, for how long, on which days, and after which other camera. An event that is
  rare for its camera is marked, with a sentence saying why: "Person at 03:12 on
  Doorbell — 2nd time in 3 weeks, and nothing fired first."
- **Devices → Learning what is normal** shows whether each camera marks yet (a week of
  history and 200 detections), the last 7 days' marks with their sentences, and the
  numbers behind them.
- **Two new options:** how much to mark (only the strangest, balanced, or more: at
  most about 2, 4 or 9 a day across the property) and what each camera is compared
  with (all cameras together, each NVR or Hub, or each camera on its own).
- **It learns again each night,** at 03:17.
- Unusual means rare for that camera, never dangerous. Marks on the timetable and an
  event for automations come next.
- The model is ported from [Reolink Stamina](https://github.com/marl1w/reolink-stamina-ha)
  (MIT, by marl1w), with its tests; see
  [THIRD_PARTY.md](https://github.com/ambient-home-systems/Maverick-Reolink-Viewer/blob/v0.47.0/THIRD_PARTY.md).
- See [What is unusual](https://github.com/ambient-home-systems/Maverick-Reolink-Viewer/blob/v0.47.0/docs/user-guide.md#what-is-unusual).

## 0.46.1

Learning what is normal keeps the journal smaller.

- **Motion is kept as bursts:** a motion sensor that goes off and back on within
  30 seconds (a tree in the wind, passing headlights) is now one burst, from its
  first start to its last stop. Motion was 85% of the journal. People, vehicles,
  animals, doorbell presses and the other detections are kept as they come.
- **The journal you have is compacted once,** at the first start after the update,
  the same way: its motion counts, and its size, go down.
- **A year of history:** what is older than 12 months is deleted, each day.
- See [Learning what is normal](https://github.com/ambient-home-systems/Maverick-Reolink-Viewer/blob/v0.46.1/docs/user-guide.md#learning-what-is-normal).

## 0.46.0

Phase 7 is done. Phase 8, step 1: learning what is normal starts with a journal.

- **Learn what is normal (off unless you turn it on):** in Reolink Viewer's options,
  it keeps a journal of what each camera detects (people, vehicles, animals, motion,
  doorbell presses and more) and when, so a later version can mark what is unusual
  for each camera. It starts with the last 10 days of Home Assistant's own history.
- **It stays on this Home Assistant:** a small file in the config folder, a few
  megabytes a month, included in backups and never sent anywhere. Turning the option
  off deletes it, and so does removing Reolink Viewer.
- **Devices → Learning what is normal** shows since when it learns, and how many
  detections it has from each camera.
- See [Learning what is normal](https://github.com/ambient-home-systems/Maverick-Reolink-Viewer/blob/v0.46.0/docs/user-guide.md#learning-what-is-normal).

## 0.45.2

- **No more "Detected blocking call" warning at startup.** Reolink Viewer read the
  Reolink library's version from disk while Home Assistant was starting; it now reads
  it once, in the background.
- **The Dashboard cards report shows a camera's video switching over.** When a card
  could not start over WebRTC and fell back to MSE (after a Home Assistant restart,
  say), the report now says so, with how long WebRTC took and why it gave up.

## 0.45.1

From the wall tablet's test.

- **A doorbell's card now really fills the screen when it rings.** Without a tap, the
  tablet's browser refuses its own full screen, and the card's stand-in stayed in its
  place on the dashboard. It now covers the whole screen, whatever the dashboard's
  layout. The same goes for a card's full screen in the iPhone app.
- **A card's full screen shows SD without the note** explaining why over the picture
  (the Doorbell's main stream is H.265, which the tablet cannot decode at its size).
- **The editor's warnings** say what the tablet measured: a camera not kept warm takes
  a few seconds to start.

## 0.45.0

Phase 7, step 2: the camera card on a wall tablet.

- **When the doorbell rings,** a doorbell's card can go full screen for a while
  (**When it rings**, in the card's settings; 30 seconds to start with), and back.
  On a Fully Kiosk tablet it wakes the screen first. No browser_mod needed.
- **Fully Kiosk's screensaver and screen off stop the cards' video,** so a wall
  tablet stays cool while nobody looks, and it starts again when the screen is back.
  This needs Fully's JavaScript interface (**Settings → Advanced Web Settings →
  Enable JavaScript Interface**, a Fully PLUS feature).
- **Devices → Dashboard cards:** what the cards saw on each device, the screen going
  off and on, how soon video came back, whether any played while nobody could see
  it, the rings. A tablet's night can be read the next morning on any device, and
  downloaded.
- See [A camera on a dashboard](https://github.com/ambient-home-systems/Maverick-Reolink-Viewer/blob/v0.45.0/docs/user-guide.md#a-camera-on-a-dashboard).

## 0.44.0

Phase 7, step 1: a camera on any dashboard.

- **The Reolink camera card.** Edit a dashboard, **Add card**, and search for
  **Reolink camera**: it shows one camera the way the panel's board does, with its
  last picture at once, then live video. On a camera kept warm, the video starts in a
  fraction of a second. There is nothing to add to the dashboard's resources: the
  card comes with Reolink Viewer.
- **Its settings:** the camera; SD, or HD on the card itself; what a tap does (full
  screen in HD, open the camera in the Reolink panel, or nothing); whether the name
  and state show over the picture; and whether the picture fills the card or shows
  whole. The editor says when the camera is not kept warm, with its **Keep warm**
  switch beside it.
- **For every user,** admin or not. Like the board, it plays only while it is on
  screen and the page is visible, a battery camera waits for a tap, and while one card
  is full screen the others on the page pause.
- **Lighter on the cameras:** a card keeps only its own camera's picture fresh, not
  every camera's.
- The panel's files are split differently, so the card and the panel share them; the
  panel's first download is about the same.
- See [A camera on a dashboard](https://github.com/ambient-home-systems/Maverick-Reolink-Viewer/blob/v0.44.0/docs/user-guide.md#a-camera-on-a-dashboard).

## 0.43.0

Phase 6, step 3: pictures of the Doorbell's events.

- **Tapping one of the Doorbell's events opens it as pictures.** Its **Playback**
  tab shows the event: a picture from every 5 seconds of it (up to 15), with buttons
  to step through them or play them one a second, and the day's other events beside
  it, with the days before. Its recordings still play only in the Reolink app.
- **The Doorbell's events have thumbnails** on the home view and the **Events** tab.
- **Why they had none:** the doorbell sends its pictures in a form Home Assistant's
  Reolink library does not read. Reolink Viewer now reads them itself (as it already
  does for a start deep in an NVR's recording).
- The same goes for any camera whose recordings are kept where Reolink Viewer cannot
  play them.

## 0.42.0

Phase 6, step 2: the Doorbell on the Events page.

- **A battery doorbell that keeps its recordings on its SD card now lists its
  events**: on the home view under the board, on the **Events** tab and in its
  calendar, beside the other cameras. The Doorbell speaks only the Reolink app's
  protocol and its recordings cannot be played in the panel, so it was left out
  before; its events now come from its own search.
- **Only while it runs on wired power.** On its battery it is left out, since
  asking it for events every few minutes would wake it.
- **Its first look at a day takes about 15 seconds** (the doorbell searches slowly
  over Wi-Fi); after that the day comes at once.
- **Its events are at the right times**: it uses Home Assistant's time zone, which
  the doorbell's own clock matches.
- Tapping one of its rows opens its **Playback** tab, which says its recordings are
  on its SD card; play them in the Reolink app. Pictures of its events come in a
  later release.

## 0.41.1

- **The doorbell events test now runs on the Doorbell.** In 0.41.0 it stopped at
  its first step on a camera that speaks only the Reolink app's protocol, as the
  battery Doorbell does: it could not read the camera's clock ("cannot read device
  time"), so it searched nothing. It now asks the camera's own clock over that
  protocol, and uses Home Assistant's clock if that fails too. The file says which
  clock it used.
- **The file also records what the camera says about its time zone.** Listing the
  Doorbell's events at the right times needs its zone, which Home Assistant's
  Reolink integration does not have for such a camera.

## 0.41.0

Phase 6, step 1: finding out whether a doorbell's events can be listed.

- **A new test in the hardware probe** (Devices → Hardware probe, for
  administrators): "Test the events of cameras that record where Reolink Viewer
  cannot play it". It is for cameras like the battery Doorbell, which keeps its
  recordings on its SD card and is left off the Events page today. On each such
  camera it asks for this month's days with recordings, today's and yesterday's
  events in SD and HD, and a picture from the newest events, and says how long
  each took. It only reads.
- **A battery camera on wired power is tested without ticking "Include battery
  cameras"**, since it never sleeps; one on its battery still needs the tick.
- **The file says what was found, not when:** it holds the counts, types and
  lengths of the events, never their times of day.
- The result decides how the Doorbell's events come to the Events page in the next
  release.

## 0.40.1

Fixes from a review of the deep starts over the Reolink protocol (Phases 5b and
5c).

- **Closing a tab during an HD start no longer keeps Home Assistant signed in to
  the recorder.** A tab closed, the iPhone app killed or the network gone sent no
  word, and the recorder's answer waited for it forever between two parts: the
  extra sign-in stayed on the recorder's list of online users until Home
  Assistant restarted, and its disk space stayed reserved. Now an answer nobody
  reads for 25 seconds ends, and the sign-in goes 30 seconds later. Coming back
  to the video asks the recorder again where it left off.
- **Two people watching one camera take turns within seconds.** One who had made
  way for the other could wait for the other's whole answer (about 20 s for an
  hour of SD) with only a few seconds of video ready; now each has the recorder
  for about a second at a time while the other waits.
- **A copy that fails no longer leaves the recorder's answer running**, which the
  next try could then overwrite.
- **A picture size the recorder gets wrong, or a lost network route, fails only
  that start** and falls back to the copy, instead of leaving a dead connection
  that made the next deep start wait 6 seconds.
- **The next part of an HD answer no longer makes the copy start over.** On a
  recorder with no stream free, each part took the copy's stream, and the copy
  then read the recording from its start again; now the copy stops where it is,
  and goes on only if you go back to the part it lacks.
- Smaller: a slow reply to "stop" from the recorder no longer cuts off the next
  part, and is no longer logged as an error; an interrupted stop always signs out
  and wakes the waiting player.
- **The hardware probe's Reolink protocol test** says that it signs in on a
  connection of its own (one more user on the recorder while it runs).

## 0.40.0

Phase 5c, step 5: two people watching the same camera's recordings at once.

- **A second viewer no longer stops the first.** Two starts deep in one camera's
  recordings (on two devices, or SD and HD) used to cancel each other's request
  to the recorder; now they take turns, the second going first for its first
  picture, and the first playing on from what it already has.
- **Jumping far in a recording someone else is watching** no longer takes their
  video away.
- **The playback check** (v0.4.5) says when a start gave way to another viewer.

## 0.39.1

- **Recordings at the right time after a DST change.** The recorder's time zone
  came from reolink-aio, which puts the start and end of daylight saving time on
  the wrong day in most years: in 2026 it ends DST on 8 November instead of the
  1st. From 1 to 8 November the timeline showed recordings an hour early (and a
  start deep in a recording fell back to placing its video by the time asked).
  The zone is now built from the recorder's own settings, read correctly.
- **Each camera's clock rate** is kept once measured over two minutes (five
  before, which a start near an hour's end never reached).

## 0.39.0

Phase 5c, step 3: the clock of a start deep in a recording.

- **Each camera's clock rate is kept.** The frames of the recorder's answer are
  placed on the camera's own clock, which runs up to 2 % off; that rate is now
  kept once measured, so the next start of that camera is on it from the first
  frame instead of after a minute.
- **The playback check** (v0.4.4) says how far apart the copy and the recorder's
  answer place the same moment where they meet, and how long Home Assistant spent
  turning the answer into video.

## 0.38.0

Phase 5c, step 2: starting deep in a recording over the Reolink protocol is on
by default.

- **On by default** for every recorder and camera that takes the protocol. It can
  be turned off in the options (Settings → Devices & services → Reolink Viewer →
  Configure); a setting already made is kept.
- **A device that does not take it is found out** at its first deep start (its
  port closed, or the sign-in or the request refused) and left alone for six
  hours: its starts wait for the copy, as with the option off. **Details** and the
  playback check say "not supported by this device" and why.
- **Dragging along the timeline is lighter**: the event list redraws only when the
  marked event changes, the timeline no longer measures the page at each step,
  and the day's name is not formatted afresh each time (a step a third cheaper on
  a slow processor).

## 0.37.1

- **The playback check** (v0.4.3): its link test reads the fragments the player
  reads, from what is copied, instead of the clip. Since 0.37.0 a clip of a
  recording copied in two pieces waits for the rest of the copy, so the test
  timed out ("signal is aborted").

## 0.37.0

Phase 5c, step 1: a start deep in a recording over the Reolink protocol (the
option) fetches the recording once and costs the recorder one stream.

- **Nothing is fetched twice.** The copy of the recording stops where the
  recorder's answer begins; the answer has the rest. An HD start no longer
  downloads the rest of the hour (about 2 GB) beside it. Downloading the clip,
  or the file player, fetches the rest of the copy first.
- **One stream per start.** With no stream free on the recorder, the start takes
  its own copy's, and the copy goes on after it (0.36 waited for a second
  stream, and on a busy recorder the start then waited for the copy).
- **Details** says how far the copy went ("copied to 57.0 min"); the playback
  check, where the copy stopped and when the start took its stream.

## 0.36.2

- **HD plays on from one recording to the next**: after moving on to the next
  recording in HD the viewer lost its place, so it did not get the one after
  ready and stopped at its end; a jump within an HD recording also reloaded it
  instead of seeking.
- **The playback check** (v0.4.2) runs its SD rows in SD when the tab was left
  on HD (its HD row switches to HD itself), and a jump that played while the
  recording was still being copied is reported as not judged rather than "did
  not play".

## 0.36.1

What the hardware check of 0.36.0 asked for:

- **HD starts over the Reolink protocol fetch only what you will watch**: a few
  minutes ahead at a time, more as you play, and the rest from the normal copy
  once it has it (0.36.0 fetched the whole rest of the recording, about 2 GB an
  hour, beside the copy).
- **The first HD start of a day starts sooner**: the day's HD recordings are
  looked up in the background when the day opens (that lookup took 8 seconds
  when HD was first pressed).
- While the recorder sends the moment asked for, the player says so ("Asking the
  recorder for this moment…") instead of showing the copy's progress.
- **Details** shows why HD last failed; the playback check names what served
  each start and jump.

## 0.36.0

- **Start deep in recordings over the Reolink protocol** (an option, off by
  default: Settings → Devices & services → Reolink Viewer → Configure). A start
  or a jump more than 30 seconds past what is copied of a recording asks the
  recorder for that moment over its own protocol, so the first picture shows
  in about a second instead of after the copy reaches it (7 to 13 seconds 45
  minutes into an hour on an NVR). The recording is still copied; speeds,
  pausing and jumping work as before; any failure waits for the copy as
  without the option. While in use the recorder counts one more signed-in
  user, for about 30 seconds after the last such start. A prototype (Phase 5b):
  the owner's hardware check decides what comes next.
- **The playback check** (v0.4.0) and **Details** under the player say what
  served a start: the Reolink protocol cut (with its first fragment and login)
  or the recording's download.

## 0.35.5

- **The Baichuan probe's session test** runs its second replay on the same
  connection under that connection's stream slot, so live view holding the
  other slots no longer skips it; and the frame counter's rate is read from the
  key frames alone on newer cameras (their frames' extra headers were mistaken
  for clocks).

## 0.35.4

From the first Phase 5b report:

- **The Baichuan probe reads newer cameras' recordings.** Their frames carry an
  extra header the reader did not expect, so a quarter to a half of the bytes
  were skipped and the key frames in them missed. The reader now takes the
  header the stream shows, and the report keeps a few raw samples of anything
  it still cannot read.
- **A download cut of the HD recording asks for the HD stream** (the recorder
  answered with the lighter one before).
- **A camera without a long recording is measured on its longest clip**, and
  the report says so.
- **The session test skips a part it cannot get a stream slot for** instead of
  stopping.

## 0.35.3

- **The Baichuan probe no longer waits without end for a stream slot.** Each
  of its streams takes a slot of the recorder's stream budget, which live view
  and cameras kept warm also hold; with none free the probe looked frozen.
  It now says so in its progress line, gives up after a minute with the
  reason, and the report records the budget's state.

## 0.35.2

- **Hardware probe → Test replay over the Reolink app's own protocol** gains
  **Only this test**, on by default: the probe skips the live video and
  recording checks on every camera (six minutes on an NVR) and runs the
  Baichuan measurement alone. Its **Cameras** field now matches camera
  models ("Duo 3, CX810") as well as the names given to the channels.

## 0.35.1

- **The Baichuan probe runs again.** In 0.35.0 the panel's new options for it
  (HD recordings, the download cut, the session test, cameras, hold) were not
  accepted on the server, so the probe stopped at once with "not a valid
  option". Nothing else changes.

## 0.35.0

A measurement release for Phase 5b, nothing changes in daily use:

- **Hardware probe → Test replay over the Reolink app's own protocol** now
  measures what a deep start over that protocol would need: on every camera
  of the recorder you choose (or all of them), on the sub recordings and, if
  ticked, the HD ones, it replays 75 % into a long recording and, new, asks
  for a download cut from the same point (the way the Reolink client saves a
  clip), and times both to the first picture. It decodes what arrives (the
  video codec and its parameter sets, picture types, timestamps, the audio
  format) without keeping any video, and counts the recorder's logged-in
  users around each stream. An optional session test holds a replay open
  beside a full-speed download, then two replays at once. Read-only, a few
  seconds of video per camera.

Tested on Home Assistant 2026.10.1 to 2026.10.4.

## 0.34.1

- **Hardware probe → Test replay over the Reolink app's own protocol** now looks
  through every channel of the recorder, today's recordings included, for a
  long recording instead of giving up when the first channel only has motion
  clips. The report lists what was searched per channel. Cameras added directly
  are skipped without a device call.

## 0.34.0

A measurement release for Phase 5a, nothing changes in daily use:

- **Hardware probe → Test replay over the Reolink app's own protocol.** An opt-in
  check that replays a long recording of a recorder 45 minutes in over Baichuan,
  the protocol the Reolink app uses, and over HTTP, and compares how fast each
  reaches the first picture. Read-only: it opens its own connection, plays a few
  seconds, stops and logs out, and asks the recorder how many clients were
  logged in before, during and after. Its numbers decide whether Phase 5
  continues.
- The developer tool behind it, `scripts/baichuan`, turns a Wireshark capture of
  the Reolink client into a redacted message log, and `docs/baichuan-playback.md`
  records what the captures showed.

Tested on Home Assistant 2026.10.1 to 2026.10.4.

## 0.33.0

Choose how full screen plays on each device:

- **Devices → This device** sets whether full screen starts in HD or SD at home, and
  in HD or the lighter SD away from home or on mobile data. Until now that was only
  what you last tapped in full screen.
- **Remember HD or SD when I tap it in full screen** is on, as before: a tap changes
  the setting. Turn it off and a tap lasts until you leave full screen, so full
  screen starts as set every time.

Each phone and computer keeps its own settings. Tested on Home Assistant 2026.10.1 to
2026.10.4.

## 0.32.3

Fixes from trying the panel on an iPhone:

- **Full screen shows the whole picture at once.** Until HD took over, full screen
  showed the camera's lighter stream cropped to fill the screen, as tiles on the
  board are. Now it shows all of it, in SD as in HD. Away from home, where full
  screen stays in SD until you tap HD, that was the whole time.
- **Full screen keeps clear of the iPhone's corners.** The HD button, the camera's
  name and the full-screen button no longer sit under the rounded corners or the
  notch.
- **Pinching the recordings timeline keeps following your fingers** on the iPhone,
  where a pinch could stop after its first step, as if the page had started to
  scroll.

Tested on Home Assistant 2026.10.1 to 2026.10.4.

## 0.32.2

The live check's NVR capacity test no longer blames the NVR for a camera stream that
does not play:

- The test adds, last, the full-resolution stream of the camera that sends the most.
  When that stream sent no video at all, even on its own, the check said the NVR
  struggled with that many streams and suggested keeping fewer cameras warm. Now the
  test first checks that the stream plays on its own, uses the next camera's if not,
  and says which camera's full-resolution stream sent no video, and what to try.

Tested on Home Assistant 2026.10.1 to 2026.10.4.

## 0.32.1

Live video starts sooner on networks that block one of its two ways of streaming:

- On some networks, often at work, a camera that is not kept warm (a doorbell, say)
  took about 16 seconds to start: Reolink Viewer first tried its quicker way of
  streaming (WebRTC), which these networks block, and only after 15 seconds used the
  other. Now, once that happens, the device remembers it for a week for that Home
  Assistant address, and its cameras start the other way at once. If the quicker way
  works again, it is used again.
- A camera's ⓘ view says so: "Network: WebRTC does not connect from here, so MSE goes
  first until …".

Tested on Home Assistant 2026.10.1 to 2026.10.4.

## 0.32.0

Guides for everyone who uses the panel, in plain words, and the way to them from the
panel:

- **[User guide](https://github.com/ambient-home-systems/Maverick-Reolink-Viewer/blob/v0.32.0/docs/user-guide.md):**
  what each part of the panel does and how to use it, on a computer and on a phone,
  with pictures.
- **[Troubleshooting](https://github.com/ambient-home-systems/Maverick-Reolink-Viewer/blob/v0.32.0/docs/troubleshooting.md):**
  every message the panel can show, word for word, with what it means and what to
  do, and what to include when you ask for help.
- **[Cameras and NVRs](https://github.com/ambient-home-systems/Maverick-Reolink-Viewer/blob/v0.32.0/docs/cameras.md):**
  what to expect from each Reolink model tested so far, and the camera settings that
  make live view start sooner.
- In the panel, **Devices → Help** opens them, for the version you have installed,
  and messages about a problem have a **More help** link to the part of
  Troubleshooting about them.

Tested on Home Assistant 2026.10.1 to 2026.10.4.

## 0.31.0

The first release through HACS. Reolink Viewer adds a **Reolink** panel to Home
Assistant's sidebar for the cameras, NVRs and Home Hubs set up in Home Assistant's
Reolink integration:

- **Live:** every camera on one board, each starting from its last picture; full
  screen in HD; picture-in-picture; the camera's own controls (pan and tilt, zoom,
  presets, floodlight, siren).
- **Events:** today's events from every camera as a timetable under the board, and
  any day's in the Events tab, filtered by camera and by what was seen.
- **Recordings:** each day on a timeline with the camera's own detections and
  thumbnails, from the NVR or the camera's SD card, in HD or SD, slow or fast.
- **Devices and settings:** every detail and setting the Reolink integration has,
  each explained in plain words.
- **Checks:** a live check, a playback check and a 24-hour soak report say in plain
  words how well it works on your devices, and what to do when it does not.
- On a computer and in the Home Assistant app on a phone, light and dark, from the
  keyboard and with a screen reader.

New in this release:

- Each release comes packaged: for HACS, and as `reolink_viewer.zip` to install by
  hand.
- Tested on every Home Assistant release from 2026.10.1 to 2026.10.4; a weekly
  check tries the newest. It needs 2026.10.1 or newer: 2026.10.0's Reolink library
  cannot search the recorder's days, so there it would run without live view,
  recordings and events, and HACS no longer installs it there.

Earlier versions were not released; [Before v0.31.0](https://github.com/ambient-home-systems/Maverick-Reolink-Viewer/blob/main/CHANGELOG.md#before-v0310) says what each
one added.

## Before v0.31.0

What each version before v0.31.0 added. None of them was released.

**Phase 1 (v0.1.0, done):** the **Reolink** sidebar panel lists your NVRs, Home Hubs
and cameras (a camera that is in Home Assistant both via an NVR and directly is shown
once). Each device has an
**Overview** (latest snapshot, model, firmware, streams, network, ports, storage,
battery, features) and a **Settings** tab with every entity the Reolink integration
creates, grouped by category, each with a plain-language explanation, search, and a
confirmation before disruptive actions. Admins can enable disabled entities and run a
read-only hardware probe (see the
[plan](docs/IMPLEMENTATION_PLAN.md#phase-1-status-2026-10-17)).

**Phase 2A (v0.2.7, done):** cameras that record to the NVR
get a **Playback** tab: a zoomable timeline of the day with colored markers for each
detection type, hover thumbnails, a calendar, an event list, and a player that moves
on to the next recording by itself. Live view comes in a later phase.

**Phase 2B (v0.3.2, done):** recordings play through Media Source
Extensions (ManagedMediaSource in the iOS Companion app): a start deep in a
recording that is not cached yet begins once the recorder has sent the bytes
up to it, instead of after the whole file. The file player remains as a
fallback. Speeds 0.5–8×, HD/SD switching at the same moment, frames while
scrubbing, and a progress note while the recorder sends a recording. The
recording cache keeps to its disk budget, and a built-in **playback check**
(Playback tab → Debug) measures playback on the device it runs on; on a
computer, [`scripts/desktop-check`](scripts/desktop-check/README.md) runs it
in Chrome without clicking. On the owner's NVR, a start 41–57 min into an
hour-long recording that is not cached yet takes 7–13 s (the recorder's download up
to there) on a computer and an iPhone, at home, through Tailscale and through Nabu
Casa; a start in a cached recording takes under half a second.

**Phase 3 (v0.15.1, done):** v0.4.0 runs its own [go2rtc](https://github.com/AlexxIT/go2rtc)
(Home Assistant's binary where the container ships it, else a pinned, checksum-verified
download), separate from Home Assistant's: its own ports (WebRTC on 18556), its API on
localhost only with generated credentials, no web UI, and camera credentials never
written to disk. The live check measures, for every camera and stream, the time to the
first image and the first live frame over WebRTC and MSE, cold and kept warm, against
Home Assistant's own camera view, and (for admins) how many streams the NVR serves at
once. It also fixes four playback findings: a seek back into trimmed video stalled, HD
recordings stayed held after the player moved on, and two cache edge cases.
v0.5.0 adds a key-frame cache: every MSE viewer of a stream shares one feed that keeps
the frames since the camera's last key frame, so a stream kept warm starts at once
instead of waiting up to 4 s for the camera's next key frame. v0.6.0 keeps each
camera's last picture on the server, taken while a live page is open (battery cameras
only while awake), so a tile can show it before its video starts. v0.7.0 adds **live
view** (Reolink → Watch live): every camera in a grid, each showing its last picture and
fading into video, and a **Live** tab on each camera. A stream kept warm starts over MSE
from its cached key frame, any other over WebRTC; each falls back to the other, and a
tile pauses when it is off screen or the page is hidden. Battery cameras wait for a tap.
v0.8.0 keeps cameras warm: each mains-powered camera gets a **keep live view warm** switch
(on by default, as many per NVR or camera as its stream budget allows after one HD
stream), so its tile starts at once from its cached key frame. Turn it off on the
camera's Live tab, or like any switch in Home Assistant. v0.9.0 adds **full-screen HD**:
the button on each tile plays the camera full screen, starting the HD stream in the
background and swapping it in on its first frame. HD is the main stream where this
browser decodes it smoothly at its size, else the camera's H.264 ext stream. v0.10.0 puts
each camera's **controls** over its live view (its Live tab and full screen): PTZ moves
while an arrow is held, presets, zoom and focus, the floodlight, and the siren (after a
confirmation), all through Home Assistant's own entities and actions. v0.11.0 shows a camera
that records nowhere (like an E1 Zoom kept for snapshots) as its **picture first**: its tile
shows its latest picture and plays video when tapped, and it is not kept warm by default.
v0.12.0 watches a battery camera on **wired power** (a wired doorbell) like any other: it
plays at once and can be kept warm; unplugged, it goes back to waiting for a tap.
v0.13.0 gives every tile a **debug view** (its ⓘ button): what it plays and how, the
server's state of its stream, and its last events, with a Copy button for reports.
v0.14.0 adds a **soak report** to the Live grid: leave the grid open for 24 hours, then
it says whether live view held up (reconnects, sessions to the cameras, go2rtc, battery
cameras asleep), from samples the server takes every 5 minutes.
v0.15.0 keeps the soak on the server, so a hidden page, a reload or a restart no longer
starts it over. Before, Home Assistant unloading a panel whose page had been hidden for
5 minutes reset the soak. The soak now has two halves: Home Assistant runs live view
for 24 hours, with no page open, and the grid is visible for 8 hours in all, across any
sittings and devices. Any device can read the report under Reolink → **Soak report**.
v0.15.1 takes the soak's first sample 5 minutes after Home Assistant starts, once live
view is up. Before, a sample taken at start counted go2rtc and the kept-warm feeds as
missing. The soak passed on v0.15.1: 24.4 hours of Home Assistant and 8.3 visible hours
of the grid, with no reconnect loops, no restarts and no growth in camera sessions.

**Phase 4 (v0.32.3, done):** v0.16.0 starts the panel's new design, the Timetable. The
**Reolink** panel opens on **Live**: every camera on a dark live board, numbered and
packed by its shape (a square doorbell runs two rows tall, a panorama two columns
wide), each saying in a word what it is doing (Live, Starting, Picture 21:22, Asleep,
Retrying). A railway-blue band holds the Live and Devices tabs and the time; the device
list, the live check, the soak report and the hardware probe are under **Devices**. The
panel follows Home Assistant's light or dark mode with its own colours, and its font
(Barlow, SIL Open Font License) comes from the integration, not a font service.
v0.17.0 sets today's events from every camera under the live board as a timetable:
newest first under a red line at the time now, each with its time, what was seen, the
camera's number on the board, its length and a thumbnail. An event you have not opened
yet stays lit in red, per Home Assistant user, until you open it (a row plays the
recording in the camera's Playback tab) or mark everything seen.
v0.18.0 adds an **Events** tab: any day's events from every camera as the same
timetable, with the day before and after, a calendar marking the days with
recordings, and filters by camera and by what was seen.
v0.19.0 sets the device list out as a ruled table (each camera's number on the
board, channel, model and state) and redraws each device's page, its Overview and
its Settings in the same style; an NVR's page lists its cameras.
v0.20.0 brings the Playback tab into the same style: the day's events as timetable
rows, the timeline in the panel's colours with the time now in red, filters by what
was seen as in the Events view, and the playhead's time as a large clock.
v0.21.0 makes the checks and reports (the live check, the playback check and the soak
report) say what they found in plain words first: a headline, then a line per camera or
part with how it went (Good, Fine, Slow, Problem) and what to do about it. The full
measurements stay underneath, under Details for support.
v0.22.0 finishes the redesign after an independent review: the home view's timetable
has a camera filter and All events, the board counts the cameras playing, video always
sits on the dark board, slow and problem results stand out, and Settings speaks plainly.
The design is written down in [DESIGN.md](DESIGN.md).
v0.23.0 makes the panel open faster: the first download is the home view alone
(about 41 KB compressed, less than half of before), and every other page loads the
first time you open it. Dragging along a recording's timeline stays smooth, and CI
now checks both.
v0.24.0 keeps live view steady on networks that keep cutting its video connection
(some work and school networks do): after two cuts the page switches its cameras to
the other way of streaming (WebRTC) for an hour. The live check's capacity test now
runs while cameras are kept warm, and when it cannot, it says what is in the way.
v0.25.0 makes the recordings timeline work under your fingers: pinch to zoom in on a
moment and slide two fingers to move along the day. Live view and playback can go
picture-in-picture, to keep watching a camera in a small window over other apps.
v0.26.0 saves data away from home: full screen stays in the lighter SD through Nabu
Casa, Tailscale or mobile data, with an HD button one tap away, and remembers your
choice on each device.
v0.27.0 shows a camera Home Assistant cannot reach as offline, since when, instead of
trying to play it, and says in plain words why live video cannot play and what to do.
v0.28.0 does the same for recordings: a camera without an SD card says why it has
nothing to play, an SD card or NVR disk that is not formatted or has failed is
flagged with what to do, and a recording that cannot play says why in plain words.
v0.29.0 explains, on every page, when the panel cannot reach your cameras: a Home
Assistant update changed the Reolink integration (Reolink Viewer needs an update), the
Reolink integration is not running, or no cameras are set up yet, with what still works
and what to do.
v0.30.0 works from the keyboard and with screen readers throughout: the timeline is a
slider you move with the arrow keys, the calendar and the camera's tabs move with the
arrows, every button says what it does, and motion stops when your device asks for less.
