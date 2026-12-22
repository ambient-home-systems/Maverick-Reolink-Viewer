import { LitElement, css, html, nothing, type PropertyValues, type TemplateResult } from "lit";

import { FULL_DISPLAY, controlsShown, shownControls, type TileDisplay } from "../card/display";
import { icon, type IconName } from "../icons";
import type { LiveRef } from "../api";
import type { DebugPlayer, TileDebug } from "../live/debug";
import { offlineSince } from "../live/data";
import { explainLive } from "../live/explain";
import { chooseHd, type HdChoice } from "../live/hd";
import { LivePlayer, pageCuts, pageWebRtc, type PlayerState } from "../live/player";
import { currentLink, fullScreenHd, keepsFullScreenTaps, rememberFullScreenHd, type Link } from "../network";
import { formatClock, formatStamp } from "../playback/time";
import { ZOOM_STEP as ZOOM_KEY, ZoomController, zoomLabel, zoomStyles } from "../zoom";
import { enterFullScreen, isFullScreen, leaveWindow } from "../full-screen";
import { enterPip, exitPip, inPip, pipSupported } from "../pip";
import { boardChromeStyles, boardNumberStyles, sharedStyles } from "../styles";
import type { TileHd } from "../wall/hd";
import type {
  HomeAssistant,
  LiveCamera,
  LiveConnection,
  LiveControls,
  LiveImage,
  LiveStreamKind,
} from "../types";
import "./live-controls";
import "./talk-button";
import "./live-debug";

/** Scrolled out of view this long, a tile stops its stream (a quick scroll back keeps it). */
export const OFFSCREEN_GRACE_MS = 3000;
/** HD in a Wall tile refused, or its slot taken back: SD this long, then it asks again. */
export const TILE_HD_RETRY_MS = 60_000;
/** Fired by an openable tile when it is clicked (or Enter/Space). */
export const TILE_OPEN_EVENT = "rv-live-open";
/** Fired when a tile goes full screen or back: `{ cameraId, full }`. */
export const TILE_FULL_EVENT = "rv-live-full";
/** Fired when the tile's last event is pressed: `{ cameraId }`. */
export const TILE_EVENT_EVENT = "rv-live-event";
/** A tile's last event today: what, when, and whether this user has opened it. */
export interface TileEvent {
  label: string;
  icon: IconName;
  time: string;
  isNew: boolean;
}
/** Fired (bubbling) when the tile starts or stops playing live: `{ cameraId, live }`. */
export const TILE_STATE_EVENT = "rv-live-state";

/**
 * One camera live: its last picture at once, then the stream fading in over
 * it. It plays while it is on screen and the page is visible, and stops
 * otherwise (the stream, if kept warm, stays warm on the server). A battery
 * camera waits for a tap, so it is woken only when someone wants to watch.
 * So does a camera that records nowhere (the E1 Zoom): it is watched for its
 * picture, kept fresh while shown, and its video plays when tapped.
 *
 * Full screen plays HD: the stream `chooseHd` picks starts in the background
 * while the sub stream keeps playing, and replaces it on its first frame (the
 * sub stream then stops). If HD ends, the sub stream plays again until HD is
 * back. Away from home or on mobile data it stays in the lighter SD, with an
 * HD button; the choice either way is remembered on the device (network.ts). Full screen uses the Fullscreen API where the browser has it for any
 * element, and fills the window otherwise (the iPhone has it only for video).
 *
 * A camera Home Assistant cannot reach (its entities unavailable) shows its
 * last picture as offline, since when, and does not try to play until it is
 * back. When video cannot play, the tile says why in plain words and what to
 * do (live/explain.ts); the technical text is in its debug view.
 *
 * A dashboard card (card/camera-card.ts) is a compact tile: its controls and
 * picture-in-picture only in full screen, as on the board; it may play an HD
 * stream itself, and full screen then shows that one larger. A card's
 * `display` (card/display.ts) says when its controls show, and leaves out
 * the controls and overlays it does not want: not drawn, their entities not
 * read. The panel gives none, and shows everything.
 *
 * A large Wall tile (`tileHd`) plays HD in place, the same
 * way: the sub stream until HD's first frame. Its HD is spare (a free stream
 * slot only, given back when another stream needs it); refused or given back,
 * it stays on SD for TILE_HD_RETRY_MS, then asks again. Away from home it
 * keeps to SD as full screen does, unless HD was chosen on this device.
 *
 * Picture-in-picture (in full screen, and on the camera's own view) takes the
 * video showing. The stream in it keeps playing while the tile is off screen
 * or the page is hidden, and when HD replaces it or another tile goes full
 * screen: someone is watching it. It ends when the tile goes away.
 */
export class RvLiveTile extends LitElement {
  static override properties = {
    hass: { attribute: false },
    camera: { attribute: false },
    connection: { attribute: false },
    stream: { attribute: false },
    image: { attribute: false },
    iceServers: { attribute: false },
    warm: { attribute: false },
    openable: { type: Boolean },
    compact: { type: Boolean },
    tapLabel: { attribute: false },
    hideName: { attribute: false },
    hideState: { type: Boolean, reflect: true, attribute: "hide-state" },
    fill: { type: Boolean, reflect: true },
    fit: { reflect: true },
    number: { attribute: false },
    suspended: { attribute: false },
    controls: { attribute: false },
    tileHd: { attribute: false },
    detecting: { attribute: false },
    last: { attribute: false },
    display: { attribute: false },
    _state: { state: true },
    _onScreen: { state: true },
    _pageVisible: { state: true },
    _wanted: { state: true },
    _full: { state: true },
    _hd: { state: true },
    _hdState: { state: true },
    _debug: { state: true },
    _pip: { state: true },
    _hdWanted: { state: true },
  };

  declare hass: HomeAssistant | undefined;
  declare camera: LiveCamera | undefined;
  declare connection: LiveConnection | undefined;
  declare stream: LiveStreamKind;
  declare image: LiveImage | undefined;
  /** Undefined until loaded: a cold start (WebRTC) waits for them. */
  declare iceServers: RTCIceServer[] | undefined;
  /** Kept warm (start over MSE); undefined: as the server said in live/cameras. */
  declare warm: boolean | undefined;
  /** Clicking it opens the camera (the grid); otherwise it is the camera's own view. */
  declare openable: boolean;
  /** Its controls and picture-in-picture only in full screen (a dashboard card); an openable tile is. */
  declare compact: boolean;
  /** What a tap on an openable tile does, said to a screen reader ("Open <camera>" otherwise). */
  declare tapLabel: string | undefined;
  /** The camera's name is not shown over the picture (it is still read out). */
  declare hideName: boolean;
  /** Its state ("Live", "Starting") is not shown, only read out; what goes wrong still shows. */
  declare hideState: boolean;
  /** On the board: fill the grid cell, the picture cropped to it. */
  declare fill: boolean;
  /** Filling its cell: crop the picture to it, or show it whole (the board says which). */
  declare fit: "cover" | "contain";
  /** Its number on the board. */
  declare number: number | undefined;
  /** Another tile is full screen: stop now (it is hidden behind it). */
  declare suspended: boolean;
  /** The camera's controls, shown on its own view and in full screen. */
  declare controls: LiveControls | undefined;
  /** A Wall tile: whether it plays HD in place, and why (its debug view says). */
  declare tileHd: TileHd | undefined;
  /** A Wall tile whose camera detects something now (its sensors): what, said over it. */
  declare detecting: { label: string; icon: IconName } | undefined;
  /** On the board: the camera's last event today, under its name. */
  declare last: TileEvent | undefined;
  /** A dashboard card's choice of controls and overlays; undefined: all of them, as the panel shows. */
  declare display: TileDisplay | undefined;
  declare _state: PlayerState;
  declare _onScreen: boolean;
  declare _pageVisible: boolean;
  declare _wanted: boolean;
  declare _full: boolean;
  /** The HD stream for this connection, once chosen (at the first full screen). */
  declare _hd: HdChoice | undefined;
  declare _hdState: PlayerState;
  /** Its debug view is shown. */
  declare _debug: boolean;
  /** Which of its videos is in picture-in-picture. */
  declare _pip: "sub" | "hd" | undefined;
  /** Full screen plays HD (at home, or as chosen on this device). */
  declare _hdWanted: boolean;
  /** Where the page was when full screen began, and whether HD there was chosen. */
  private _link: Link & { chosen: boolean } = { where: "home", why: "at home", chosen: false };

  private _player: LivePlayer | undefined;
  private _hdPlayer: LivePlayer | undefined;
  /** HD in the tile here: as full screen's choice for this device and network. */
  private _tileLink: { hd: boolean; why: string } = { hd: true, why: "at home" };
  /** HD in the tile was refused or given back: SD until then (epoch ms), and why. */
  private _tileHdUntil = 0;
  private _tileHdError: string | undefined;
  private _tileHdTimer: ReturnType<typeof setTimeout> | undefined;
  /** The connection an HD choice is being made for. */
  private _hdChoosing: LiveConnection | undefined;
  /** In the browser's full screen (not just filling the window). */
  private _native = false;
  /** Filling the window from the top layer (a popover). */
  private _topLayer = false;
  private _observer: IntersectionObserver | undefined;
  private _offscreenTimer: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    super();
    this.stream = "sub";
    this.openable = false;
    this.compact = false;
    this.hideName = false;
    this.hideState = false;
    this.fill = false;
    this.fit = "cover";
    this.suspended = false;
    this._state = { kind: "idle" };
    this._hdState = { kind: "idle" };
    this._onScreen = typeof IntersectionObserver === "undefined";
    this._pageVisible = document.visibilityState !== "hidden";
    this._wanted = true;
    this._full = false;
    this._debug = false;
    this._hdWanted = true;
  }

  override connectedCallback(): void {
    super.connectedCallback();
    document.addEventListener("visibilitychange", this._onVisibility);
    document.addEventListener("fullscreenchange", this._onFullscreenChange);
    document.addEventListener("keydown", this._onKeydown);
    if (typeof IntersectionObserver !== "undefined") {
      this._observer = new IntersectionObserver(
        (entries) => {
          this._onScreen = entries.some((e) => e.isIntersecting);
        },
        { rootMargin: "100px" },
      );
      this._observer.observe(this);
    }
    // Attached again: play again if it should (nothing else may change).
    this.requestUpdate();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    document.removeEventListener("visibilitychange", this._onVisibility);
    document.removeEventListener("fullscreenchange", this._onFullscreenChange);
    document.removeEventListener("keydown", this._onKeydown);
    this._observer?.disconnect();
    this._observer = undefined;
    clearTimeout(this._offscreenTimer);
    clearTimeout(this._tileHdTimer);
    void exitPip(this._pipVideo).catch(() => undefined);
    this._pip = undefined;
    this._player?.stop();
    this._hdPlayer?.stop();
    this.exitFull();
  }

  private _video(which: "sub" | "hd"): HTMLVideoElement | null {
    return this.renderRoot.querySelector<HTMLVideoElement>(`video.${which}`);
  }

  /** The video in picture-in-picture, if one is. */
  private get _pipVideo(): HTMLVideoElement | null {
    return this._pip ? this._video(this._pip) : null;
  }

  private readonly _onPipChange = (): void => {
    this._pip = inPip(this._video("sub")) ? "sub" : inPip(this._video("hd")) ? "hd" : undefined;
  };

  /** Into picture-in-picture with the video showing, or out of it. */
  private async _togglePip(): Promise<void> {
    try {
      if (this._pip) await exitPip(this._pipVideo);
      else {
        const video = this._video(this.hdShown ? "hd" : "sub");
        if (video) await enterPip(video);
      }
    } catch {
      // Refused (no video yet, or the browser said no): nothing changes.
    }
  }

  private readonly _onVisibility = (): void => {
    this._pageVisible = document.visibilityState !== "hidden";
  };

  private readonly _onFullscreenChange = (): void => {
    // Full screen came back to a tile that had passed it on: it leaves too.
    if (!this._full && isFullScreen(this)) {
      void document.exitFullscreen().catch(() => undefined);
      return;
    }
    // The browser left full screen (Esc, its own button): so does the tile.
    if (this._native && !document.fullscreenElement) {
      this._native = false;
      this.exitFull();
    }
  };

  private readonly _onKeydown = (e: KeyboardEvent): void => {
    // Filling the window: Esc leaves (the browser's full screen handles its own).
    if (e.key === "Escape" && this._full && !this._native) this.exitFull();
    // Zoom from the keyboard wherever its focus is; on the tile, it handles them itself.
    if (!this._full || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === "+" || e.key === "=") this._zoom.step(ZOOM_KEY);
    else if (e.key === "-" || e.key === "_") this._zoom.step(1 / ZOOM_KEY);
    else if (e.key === "0") this._zoom.reset();
  };

  /** Zoom into the picture in full screen: the shown stream's own size for the clamp. */
  private readonly _zoom = new ZoomController(this, {
    enabled: () => this._full,
    content: () => {
      const video = this.renderRoot.querySelector<HTMLVideoElement>(this.hdShown ? "video.hd" : "video.sub");
      return video?.videoWidth ? { w: video.videoWidth, h: video.videoHeight } : undefined;
    },
  });

  /** What a detection now says over the tile, unless its display leaves it out. */
  private get _detecting(): { label: string; icon: IconName } | undefined {
    return (this.display ?? FULL_DISPLAY).detection ? this.detecting : undefined;
  }

  /** Whether the tile should be playing now. */
  get shouldPlay(): boolean {
    return (
      this.isConnected &&
      this._wanted &&
      !this.suspended &&
      this._pageVisible &&
      this._onScreen &&
      this.offlineSince === undefined &&
      this.connection?.streams[this.stream] !== undefined
    );
  }

  /** Since when Home Assistant cannot reach the camera (epoch ms), if it cannot. */
  get offlineSince(): number | undefined {
    return offlineSince(this.hass, this.connection);
  }

  /** Video only when tapped: a battery camera, or one watched for its picture. */
  get waitsForTap(): boolean {
    return this.connection?.is_battery === true || this.camera?.records === false;
  }

  /** It plays an HD stream itself (a dashboard card in HD): full screen shows that one. */
  get playsHd(): boolean {
    return this.stream !== "sub";
  }

  /** HD showing, in full screen or in a large Wall tile (the sub stream is stopped). */
  get hdShown(): boolean {
    return (this._full || this._hdInTile) && this._hdState.kind === "playing";
  }

  /** HD plays in the tile itself (a large Wall tile, not full screen, HD here, not held back). */
  private get _hdInTile(): boolean {
    return (
      this.tileHd?.hd === true &&
      !this._full &&
      !this.playsHd &&
      !this.waitsForTap &&
      this.shouldPlay &&
      this._tileLink.hd &&
      Date.now() >= this._tileHdUntil
    );
  }

  get full(): boolean {
    return this._full;
  }

  /** Zoomed into its picture (full screen). */
  get zoomed(): boolean {
    return this._zoom.zoomed;
  }

  /** Go full screen, in HD. */
  enterFull(): void {
    if (this._full) return;
    const link = currentLink();
    const choice = fullScreenHd(link);
    this._link = { ...link, chosen: choice.chosen };
    this._hdWanted = choice.hd;
    this._full = true;
    this._wanted = true; // a camera waiting for a tap: asking for it is watching it
    this._goFull();
    this._fullChanged();
  }

  /**
   * The browser's full screen where it can; refused (asked without a tap: a
   * doorbell's ring) or missing (the iPhone), the window from the top layer.
   */
  private _goFull(): void {
    void enterFullScreen(this, () => this._full).then((how) => {
      if (how === "native") this._native = true;
      else if (how === "window" && this._full) this._topLayer = true;
      // Left again before the window was filled.
      else if (how === "window") leaveWindow(this);
    });
  }

  /**
   * Stop being the one full screen because another tile is about to be: the
   * browser's full screen is left to it, not exited and entered again. This
   * tile is then under the other in the browser's stack, and steps out of it
   * when the other leaves (`_onFullscreenChange`).
   */
  passFull(): void {
    if (!this._full) return;
    this._zoom.reset();
    this._full = false;
    this._native = false;
    this._leaveTopLayer();
    this._fullChanged();
  }

  private _leaveTopLayer(): void {
    if (!this._topLayer) return;
    this._topLayer = false;
    leaveWindow(this);
  }

  /** Back from full screen (to the sub stream). */
  exitFull(): void {
    if (!this._full) return;
    this._zoom.reset();
    this._full = false;
    if (this._native && document.fullscreenElement) {
      void document.exitFullscreen().catch(() => undefined);
    }
    this._native = false;
    this._leaveTopLayer();
    this._fullChanged();
  }

  private _fullChanged(): void {
    this.dispatchEvent(
      new CustomEvent(TILE_FULL_EVENT, {
        detail: { cameraId: this.camera?.id, full: this._full },
        bubbles: true,
        composed: true,
      }),
    );
  }

  protected override willUpdate(changed: PropertyValues<this>): void {
    if (changed.has("connection") || changed.has("stream")) {
      // Another stream: new players (a battery camera asks for a tap again).
      this._player?.stop();
      this._player = undefined;
      this._hdPlayer?.stop();
      this._hdPlayer = undefined;
      this._hd = undefined;
      this._hdChoosing = undefined;
      this._wanted = this._full || !this.waitsForTap;
      this._tileHdUntil = 0;
      this._tileHdError = undefined;
    }
    if (changed.has("tileHd") && this.tileHd?.hd) {
      const link = currentLink();
      const choice = fullScreenHd(link);
      this._tileLink = { hd: choice.hd, why: choice.chosen ? `${choice.hd ? "HD" : "SD"}, as chosen on this device` : link.why };
    }
    this.toggleAttribute("full", this._full);
    this.toggleAttribute("detecting", this._detecting !== undefined);
  }

  protected override updated(): void {
    this._driveSub();
    this._driveHd();
    this._zoom.bind(this.renderRoot.querySelector<HTMLElement>(".tile"), this.renderRoot.querySelector<HTMLElement>(".zoom"));
  }

  private _driveSub(): void {
    const player = this._ensurePlayer();
    if (!player) return;
    player.options.warm = this.warm ?? this.connection?.streams[this.stream]?.warm === true;
    if ((this.shouldPlay && !this.hdShown) || this._pip === "sub") {
      clearTimeout(this._offscreenTimer);
      this._offscreenTimer = undefined;
      this._start(player);
    } else if (player.running) {
      if (!this._pageVisible || !this._wanted || this.suspended || this.hdShown) {
        player.stop();
      } else {
        this._offscreenTimer ??= setTimeout(() => {
          this._offscreenTimer = undefined;
          if (!this.shouldPlay) {
            if (this._pip !== "sub") this._player?.stop();
            if (this._pip !== "hd") this._hdPlayer?.stop();
          }
        }, OFFSCREEN_GRACE_MS);
      }
    }
  }

  /** HD on or off in full screen, remembered on this device for here (at home, or away), unless it keeps no taps. */
  private _toggleHd(): void {
    this._hdWanted = !this._hdWanted;
    this._link = { ...this._link, chosen: true };
    if (keepsFullScreenTaps()) rememberFullScreenHd(this._link.where, this._hdWanted);
  }

  private _driveHd(): void {
    if (this.playsHd) return;
    const connection = this.connection;
    const full = this._full && this.shouldPlay;
    const inTile = this._hdInTile;
    const wanted = (full && this._hdWanted) || this._pip === "hd" || inTile;
    // Choose the HD stream in full screen even in SD: its button needs to know.
    if ((full || inTile) && connection && !this._hd && this._hdChoosing !== connection) {
      this._hdChoosing = connection;
      void chooseHd(connection).then((choice) => {
        if (this.connection === connection) this._hd = choice;
      });
    }
    const player = this._ensureHdPlayer();
    if (!player) return;
    if (wanted) {
      // HD for the tile alone is spare; in full screen (or picture-in-picture) it is not.
      const spare = !full && this._pip !== "hd";
      // Back from full screen, its HD held a slot as any other: ask again, spare,
      // so it never keeps a slot another stream needs.
      if (player.running && spare && !player.ref.spare) player.stop();
      if (!player.running) {
        if (spare) player.ref.spare = true;
        else delete player.ref.spare;
      }
      this._start(player);
    } else if (
      player.running &&
      (!this._full || !this._pageVisible || this.suspended || !this._wanted || !this._hdWanted)
    ) {
      player.stop();
    }
  }

  /** Start a player that is not running; a cold start (WebRTC) waits for the ICE servers. */
  private _start(player: LivePlayer): void {
    if (!player.running && (player.options.warm || this.iceServers)) {
      player.options.iceServers = this.iceServers ?? [];
      player.start();
    }
  }

  private _ensurePlayer(): LivePlayer | undefined {
    if (this._player) return this._player;
    const video = this.renderRoot.querySelector<HTMLVideoElement>("video.sub");
    const connection = this.connection;
    if (!this.hass || !video || !connection) return undefined;
    this._player = new LivePlayer(
      this.hass,
      video,
      { connectionId: connection.connection_id, stream: this.stream },
      { warm: false, iceServers: [] },
      (state) => {
        const live = state.kind === "playing";
        if (live !== (this._state.kind === "playing")) {
          this.dispatchEvent(
            new CustomEvent(TILE_STATE_EVENT, { detail: { cameraId: this.camera?.id ?? "", live }, bubbles: true }),
          );
        }
        this._state = state;
      },
    );
    return this._player;
  }

  private _ensureHdPlayer(): LivePlayer | undefined {
    if (this._hdPlayer) return this._hdPlayer;
    const stream = this._hd?.stream;
    const video = this.renderRoot.querySelector<HTMLVideoElement>("video.hd");
    const connection = this.connection;
    if (!this.hass || !stream || !video || !connection) return undefined;
    const ref: LiveRef = { connectionId: connection.connection_id, stream };
    this._hdPlayer = new LivePlayer(
      this.hass,
      video,
      ref,
      { warm: connection.streams[stream]?.warm === true, iceServers: [] },
      (state) => {
        this._hdState = state;
        if (state.kind === "playing") this._tileHdError = undefined;
        if (state.kind !== "waiting") return;
        // Watched full screen: it tries again as any stream does, no longer spare.
        if (this._full || this._pip === "hd") delete ref.spare;
        else if (ref.spare) {
          const error = state.error;
          queueMicrotask(() => {
            this._holdTileHd(error);
          });
        }
      },
    );
    return this._hdPlayer;
  }

  /** HD in the tile refused, or its slot taken back: SD for a while, then ask again. */
  private _holdTileHd(error: string): void {
    if (this._full || this._pip === "hd") return;
    this._hdPlayer?.stop();
    this._tileHdError = error;
    this._tileHdUntil = Date.now() + TILE_HD_RETRY_MS;
    clearTimeout(this._tileHdTimer);
    this._tileHdTimer = setTimeout(() => {
      this.requestUpdate();
    }, TILE_HD_RETRY_MS);
    this.requestUpdate();
  }

  private _activate(): void {
    if (this._full) return;
    if (!this._wanted) {
      this._wanted = true;
      return;
    }
    if (this.openable && this.camera) {
      this.dispatchEvent(
        new CustomEvent(TILE_OPEN_EVENT, {
          detail: { cameraId: this.camera.id },
          bubbles: true,
          composed: true,
        }),
      );
    }
  }

  protected override render(): TemplateResult {
    const state = this._state;
    const playing = state.kind === "playing";
    const name = this.camera?.name ?? "Camera";
    const interactive = !this._full && (this.openable || !this._wanted);
    // The camera's own view, with its controls and picture-in-picture beside it.
    const own = !this.openable && !this.compact;
    const display = this.display ?? FULL_DISPLAY;
    const withControls = controlsShown(display.mode, this._full, own);
    const controls = withControls ? shownControls(this.controls, display) : undefined;
    const detecting = this._detecting;
    return html`<div class="frame">
      <div
        class="tile ${playing ? "playing" : ""} ${this.hdShown ? "hd-on" : ""} ${interactive ? "interactive" : ""}"
        @click=${() => {
          this._activate();
        }}
      >
        <div class="zoom">
          ${this.image
            ? html`<img class="poster" src=${this.image.url} alt="" />`
            : nothing}
          <video
            class="sub"
            muted
            playsinline
            aria-label=${`${name} live`}
            @enterpictureinpicture=${this._onPipChange}
            @leavepictureinpicture=${this._onPipChange}
            @webkitpresentationmodechanged=${this._onPipChange}
          ></video>
          ${this._hd?.stream
            ? html`<video
                class="hd"
                muted
                playsinline
                aria-label=${`${name} live in HD`}
                @enterpictureinpicture=${this._onPipChange}
                @leavepictureinpicture=${this._onPipChange}
                @webkitpresentationmodechanged=${this._onPipChange}
              ></video>`
            : nothing}
        </div>
        ${this._full && this._zoom.zoomed
          ? html`<div class="zoom-pill" role="status">
              ${zoomLabel(this._zoom.zoom)}
              <button
                aria-label="Reset zoom"
                @click=${(e: Event) => {
                  e.stopPropagation();
                  this._zoom.reset();
                }}
              >
                Reset
              </button>
            </div>`
          : nothing}
        ${interactive
          ? // The whole tile is this button (its click is the tile's); it says what the tile shows.
            html`<button
              class="open"
              aria-label=${this._wanted ? (this.tapLabel ?? `Open ${name}`) : `Watch ${name}`}
              aria-describedby="state status"
            ></button>`
          : nothing}
        ${this.number !== undefined && !this._full
          ? html`<span class="num board-num" aria-hidden="true">${this.number}</span>`
          : nothing}
        <div class="label">
          ${detecting ? html`<span class="detecting">${icon(detecting.icon)}${detecting.label}</span>` : nothing}
          ${this.hideName ? nothing : html`<span class="name">${name}</span>`}
          ${this._wanted || !display.hint
            ? nothing
            : html`<span class="hint">
                ${this.connection?.is_battery ? "Tap to wake it and watch" : "Tap to watch live"}
              </span>`}
          ${this.last && display.detection && !this._full ? this._renderLast(this.last, name) : nothing}
        </div>
        ${this.hdShown && this._full ? nothing : this._renderStatus(this.hdShown ? this._hdState : state)}
        ${display.hd ? this._renderHd() : nothing}
      </div>
      ${this.hass?.user?.is_admin ? this._renderDebug(name) : nothing}
      ${controls
        ? html`<rv-live-controls
            .hass=${this.hass}
            .controls=${controls}
            .cameraName=${name}
          ></rv-live-controls>`
        : nothing}
      ${this.camera && withControls && display.talk
        ? html`<rv-talk .hass=${this.hass} .camera=${this.camera} .cameraName=${name}></rv-talk>`
        : nothing}
      ${(this._full || own) && display.pip && (playing || this.hdShown || this._pip) && pipSupported()
        ? html`<button
            class="corner-button pip"
            aria-label=${this._pip ? "Leave picture in picture" : `${name} in picture in picture`}
            aria-pressed=${this._pip ? "true" : "false"}
            title=${this._pip ? "Leave picture in picture" : "Picture in picture: keep watching in a small window"}
            @click=${() => void this._togglePip()}
          >
            ${icon("pip")}
          </button>`
        : nothing}
      <button
        class="corner-button full"
        aria-label=${this._full ? "Exit full screen" : `${name} full screen`}
        title=${this._full ? "Exit full screen" : this.openable && this.number !== undefined && this.number < 10 ? `Full screen (${String(this.number)})` : "Full screen (HD)"}
        @click=${() => {
          if (this._full) this.exitFull();
          else this.enterFull();
        }}
      >
        ${icon(this._full ? "exitFull" : "enterFull")}
      </button>
    </div>`;
  }

  /** The camera's last event today, under its name: pressed, it plays that recording. */
  private _renderLast(last: TileEvent, name: string): TemplateResult {
    const [first = "", ...rest] = last.label.split(" · ");
    return html`<button
      class="last ${last.isNew ? "new" : ""}"
      aria-label=${`${last.time} ${last.label}${last.isNew ? ", new" : ""}: play it (${name})`}
      title="Play this recording"
      @click=${(e: Event) => {
        e.stopPropagation();
        this.dispatchEvent(
          new CustomEvent(TILE_EVENT_EVENT, { detail: { cameraId: this.camera?.id ?? "" }, bubbles: true, composed: true }),
        );
      }}
    >
      ${icon(last.icon)}<b>${last.time}</b> <span class="what">${first}${rest.length ? html`<span class="rest"> · ${rest.join(" · ")}</span>` : nothing}</span>
    </button>`;
  }

  /** What this tile plays, and how: the debug panel and its corner button, for administrators. */
  private _renderDebug(name: string): TemplateResult {
    return html`${this._debug
        ? html`<rv-live-debug
            .hass=${this.hass}
            .info=${this._debugInfo(name)}
            @rv-live-debug-close=${() => {
              this._debug = false;
              // Back to the button that opened it.
              void this.updateComplete.then(() => {
                this.renderRoot.querySelector<HTMLElement>(".corner-button.info")?.focus();
              });
            }}
          ></rv-live-debug>`
        : nothing}
      <button
        class="corner-button info"
        aria-label=${`${name} debug info`}
        aria-pressed=${this._debug ? "true" : "false"}
        title="What this tile plays, and how"
        @click=${() => {
          this._debug = !this._debug;
        }}
      >
        ${icon("info")}
      </button>`;
  }

  /** What the debug view shows: the players, their state and their last events. */
  private _debugInfo(name: string): TileDebug {
    const players: DebugPlayer[] = [];
    const add = (label: string, stream: LiveStreamKind, player: LivePlayer | undefined, state: PlayerState) => {
      if (player) players.push({ label, stream, warm: player.options.warm, state, events: [...player.events] });
    };
    add("SD", this.stream, this._player, this._state);
    if (this._hd?.stream) add("HD", this._hd.stream, this._hdPlayer, this._hdState);
    return {
      camera: name,
      connection: this.connection,
      players,
      hd: this._hd?.reason,
      tile: this._tileDebug(),
      webRtcFirstUntil: pageCuts.preferWebRtc() ? pageCuts.until : undefined,
      mseFirstUntil: pageWebRtc.preferMse() ? pageWebRtc.until : undefined,
    };
  }

  /** A Wall tile's HD in its debug view: what the Wall chose, and what happened. */
  private _tileDebug(): string[] | undefined {
    const tile = this.tileHd;
    if (!tile) return undefined;
    const lines = [tile.reason];
    if (!tile.hd) return lines;
    if (!this._tileLink.hd) lines.push(`but SD here: ${this._tileLink.why}`);
    if (this._tileHdError && Date.now() < this._tileHdUntil) {
      lines.push(`HD not given: ${this._tileHdError}; asks again at ${formatClock(this._tileHdUntil, this.hass?.config?.time_zone, true)}`);
    }
    return lines;
  }

  /** Full screen: SD or HD, a button to switch where there is an HD stream, and why. */
  private _renderHd(): TemplateResult | typeof nothing {
    if (!this._full) return nothing;
    if (this.playsHd) {
      return html`<div class="hd-status"><span class="badge">HD</span></div>`;
    }
    const hd = this._hd;
    if (!hd?.stream) {
      // A dashboard card keeps why off the picture (a wall tablet's doorbell): it is the badge's title.
      // So does a zoomed picture, whose Reset sits below this row.
      return html`<div class="hd-status" title=${hd?.reason ?? nothing}>
        <span class="badge">SD</span>
        ${this.compact || this._zoom.zoomed
          ? nothing
          : html`<span class="small">${hd ? (hd.note ?? hd.reason) : "Choosing the HD stream…"}</span>`}
      </div>`;
    }
    const hdState = this._hdState;
    let detail: string | undefined;
    if (!this._hdWanted) {
      detail = this._link.chosen
        ? "SD, as chosen on this device. Tap HD for full quality."
        : `Lighter SD ${this._link.why}. Tap HD for full quality.`;
    } else if (this.hdShown) detail = undefined;
    else if (hdState.kind === "waiting") detail = `HD cannot play: ${explainLive(hdState.error).text}`;
    else detail = "HD starting…";
    return html`<div class="hd-status" title=${hd.reason}>
      <button
        class="hd-toggle"
        aria-pressed=${this._hdWanted ? "true" : "false"}
        aria-label=${this._hdWanted ? "HD on: switch to the lighter SD" : "HD off: switch to HD"}
        @click=${(e: Event) => {
          e.stopPropagation();
          this._toggleHd();
        }}
      >
        HD
      </button>
      ${detail && !this._zoom.zoomed ? html`<span class="small">${detail}</span>` : nothing}
    </div>`;
  }

  /** What the tile is doing, in a fixed set of words, top right. */
  private _renderStatus(state: PlayerState): TemplateResult | typeof nothing {
    const offline = this.offlineSince;
    if (offline !== undefined) {
      const zone = this.hass?.config?.time_zone;
      // Since today: the time; since before: the date too.
      const since = Date.now() - offline < 12 * 3_600_000 ? formatClock(offline, zone) : formatStamp(offline, zone);
      return html`${stateChip("Offline", html`<i class="dot fault"></i>`)}
        <div class="status center offline" id="status" role="status">
          <span class="what">Offline since ${since}</span>
          <span class="small">Home Assistant cannot reach this camera. It plays again when it is back.</span>
        </div>`;
    }
    if (!this._wanted) {
      if (this.connection?.is_battery) return stateChip("Asleep");
      // Watched for its picture: show it as it is, with when it was taken.
      const taken = this.image ? formatClock(this.image.taken, this.hass?.config?.time_zone) : undefined;
      return stateChip(taken ? `Picture ${taken}` : "No picture yet", icon("picture"));
    }
    if (!this.connection?.streams[this.stream]) return stateChip(`No ${this.stream} stream`);
    switch (state.kind) {
      case "playing":
        // A large Wall tile playing HD in place says so.
        return this.hdShown
          ? stateChip("Live HD", html`<i class="dot"></i>`)
          : stateChip("Live", html`<i class="dot"></i>`, "live");
      case "starting":
        return stateChip("Starting", undefined, "starting");
      case "waiting": {
        const why = explainLive(state.error, this.connection.is_battery);
        return html`${stateChip("Retrying")}
          <div class="status center" id="status" role="status">
            <span class="what">${why.text}</span>
            ${why.advice ? html`<span class="small">${why.advice}</span>` : nothing}
            <button
              aria-label=${`Retry now: ${this.camera?.name ?? "camera"}`}
              @click=${(e: Event) => {
                e.stopPropagation();
                this._player?.retryNow();
              }}
            >
              Retry now
            </button>
          </div>`;
      }
      default:
        return nothing;
    }
  }

  static override styles = [
    sharedStyles,
    boardNumberStyles,
    boardChromeStyles,
    zoomStyles,
    css`
      :host {
        display: block;
        container-type: inline-size;
      }
      /* On the board: fill the cell. */
      :host([fill]),
      :host([fill]) .frame,
      :host([fill]) .tile {
        height: 100%;
      }
      :host([fill]) .tile {
        aspect-ratio: auto;
      }
      /* A board cell is as tall as the board makes it: what it says fits that. */
      :host([fill]:not([full])) .tile {
        container: board-tile / size;
      }
      /* On the board, never in full screen: there the whole picture shows, SD too. */
      :host([fill][fit="cover"]:not([full])) .poster,
      :host([fill][fit="cover"]:not([full])) video.sub,
      :host([fill][fit="cover"]:not([full])) video.hd {
        object-fit: cover;
      }
      /* A doorbell's square picture, in a cell a little taller: at its top, so the
         number and the state are on it and the name is on the ink under it. */
      :host(:is(.tall, .full, .top)[fill][fit="contain"]:not([full])) .poster,
      :host(:is(.tall, .full, .top)[fill][fit="contain"]:not([full])) video {
        object-position: top;
      }
      /* Full screen: the browser's, or filling the window (the iPhone). The
         picture and its buttons stay clear of a phone's rounded corners, notch
         and home bar (its safe area); black fills the rest. */
      :host([full]) {
        position: fixed;
        inset: 0;
        /* Over a popover's own look, in the top layer. */
        width: auto;
        height: auto;
        max-width: none;
        max-height: none;
        margin: 0;
        border: 0;
        overflow: hidden;
        color: inherit;
        z-index: 10000;
        box-sizing: border-box;
        padding: env(safe-area-inset-top, 0px) env(safe-area-inset-right, 0px) env(safe-area-inset-bottom, 0px)
          env(safe-area-inset-left, 0px);
        background: #000;
        overscroll-behavior: contain;
      }
      .frame {
        position: relative;
      }
      :host([full]) .frame,
      :host([full]) .tile {
        height: 100%;
      }
      :host([full]) .tile {
        --bars: #000;
        aspect-ratio: auto;
        /* A pinch and a pan are the zoom's. */
        touch-action: none;
      }
      .zoom {
        position: absolute;
        inset: 0;
      }
      /* Below the top row: HD, and the camera's light, siren and presets. */
      .zoom-pill {
        top: 48px;
      }
      :host([full]) .poster,
      :host([full]) video {
        object-fit: contain;
      }
      .tile {
        position: relative;
        aspect-ratio: 16 / 9;
        /* Beside a picture that does not fill it: the board's ink; in full screen, black. */
        background: var(--bars, var(--rv-board));
        border-radius: 2px;
        overflow: hidden;
        color: #f4f4f1;
      }
      .tile.interactive {
        cursor: var(--rv-pointer, pointer);
      }
      /* Over the picture, under what the tile says: the tile as a button. */
      .open {
        position: absolute;
        inset: 0;
        width: 100%;
        min-height: 0;
        margin: 0;
        padding: 0;
        border: none;
        border-radius: 0;
        background: transparent;
        cursor: var(--rv-pointer, pointer);
      }
      .open:hover:not(:disabled) {
        background: transparent;
      }
      .open:focus-visible {
        outline: 2px solid #f4f4f1;
        outline-offset: -4px;
      }
      /* What the tile says lets a press through to it, but for its own buttons. */
      .num,
      .state,
      .status {
        pointer-events: none;
      }
      .status button {
        pointer-events: auto;
      }
      .poster,
      video {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        object-fit: contain;
      }
      video {
        opacity: 0;
        transition: opacity 0.3s;
      }
      .playing video.sub {
        opacity: 1;
      }
      /* HD replaces the sub stream at once, on its first frame. */
      video.hd {
        transition: none;
        background: var(--bars, var(--rv-board));
      }
      .hd-on video.hd {
        opacity: 1;
      }
      .num {
        position: absolute;
        top: 8px;
        left: 8px;
      }
      .state {
        position: absolute;
        top: 8px;
        right: 8px;
      }
      /* A camera's own view has its controls top right, and no number. */
      :host(:not([fill])) .state {
        left: 8px;
        right: auto;
      }
      /* Live there is its mark alone, in the corner beside the controls: on the left
         it would cover the date the camera writes on its picture. The word is said aloud. */
      :host(:not([fill])) .state.live {
        top: 12px;
        right: 8px;
        left: auto;
        gap: 0;
        background: transparent;
      }
      :host(:not([fill])) .state.live .word {
        width: 1px;
        overflow: hidden;
        clip-path: inset(50%);
        white-space: nowrap;
      }
      /* Full screen says SD or HD, top left. */
      :host([full]) .state {
        display: none;
      }
      /* A card that hides its state still says it to a screen reader. */
      :host([hide-state]) .state {
        width: 1px;
        height: 1px;
        padding: 0;
        overflow: hidden;
        clip-path: inset(50%);
        white-space: nowrap;
      }
      .state .dot {
        width: 7px;
        height: 7px;
        background: currentColor;
      }
      /* Amber is a fault: a camera Home Assistant cannot reach. */
      .state .dot.fault {
        background: var(--rv-fault);
      }
      .state svg {
        width: 16px;
        height: 16px;
      }
      /* On the board, playing is how a tile should be: "Live" is said as it
         begins, then only its mark stays (the word again under the pointer,
         and always to a screen reader). What is not live keeps its words. */
      :host([fill]:not([full])) .state.live {
        gap: 0;
        background: transparent;
        animation: live-veil 4s;
        transition: background 0.2s;
      }
      .state.live .dot {
        outline: 1px solid var(--rv-board-veil);
      }
      :host([fill]:not([full])) .state.live .word {
        max-width: 0;
        padding-left: 0;
        overflow: hidden;
        opacity: 0;
        animation: live-said 4s cubic-bezier(0.16, 1, 0.3, 1);
        transition:
          max-width 0.2s cubic-bezier(0.16, 1, 0.3, 1),
          padding-left 0.2s cubic-bezier(0.16, 1, 0.3, 1),
          opacity 0.2s;
      }
      @media (hover: hover) {
        :host([fill]:not([full])) .frame:hover .state.live {
          background: var(--rv-board-veil);
        }
        :host([fill]:not([full])) .frame:hover .state.live .word {
          max-width: 40px;
          padding-left: 6px;
          opacity: 1;
        }
      }
      @keyframes live-veil {
        0%,
        90% {
          background: var(--rv-board-veil);
        }
      }
      @keyframes live-said {
        0%,
        90% {
          max-width: 40px;
          padding-left: 6px;
          opacity: 1;
        }
      }
      /* A start is usually over before it can be read: said from a second on. */
      :host([fill]:not([full])) .state.starting {
        animation: starting-said 1s step-end backwards;
      }
      @keyframes starting-said {
        from {
          visibility: hidden;
        }
      }
      .label {
        position: absolute;
        left: 0;
        right: 0;
        bottom: 0;
      }
      /* A detection now (a Wall tile): red, as now is. */
      :host([detecting]:not([full])) .tile::after {
        content: "";
        position: absolute;
        inset: 0;
        border: 3px solid var(--rv-on-board-red);
        pointer-events: none;
        z-index: 2;
      }
      .detecting {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        align-self: flex-start;
        margin-bottom: 4px;
        padding: 0 6px;
        background: var(--rv-on-board-red);
        color: #111418;
        font-size: 13px;
        font-weight: 600;
        line-height: 22px;
      }
      .detecting svg {
        width: 16px;
        height: 16px;
      }
      .hint {
        font-size: 13px;
        color: #c9cede;
      }
      /* The last event: the time, then what. Red until it has been opened. */
      .last {
        display: flex;
        align-items: center;
        align-self: flex-start;
        gap: 5px;
        max-width: 100%;
        min-height: 0;
        margin: 1px 0 -2px -3px;
        padding: 1px 4px 1px 3px;
        border: 0;
        border-radius: 2px;
        background: transparent;
        color: var(--rv-on-board);
        font-size: 13px;
        font-weight: 400;
        line-height: 20px;
        text-align: left;
        white-space: nowrap;
      }
      .last b {
        font-family: var(--rv-font-cond);
        font-size: 15px;
        font-weight: 600;
      }
      .last svg {
        flex: none;
        width: 16px;
        height: 16px;
      }
      .last .what {
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .last.new {
        background: var(--rv-on-board-red);
        color: #111418;
        font-weight: 500;
      }
      /* A small tile names the first thing seen; the rest is in its row under the board. */
      @container (max-width: 260px) {
        .last .rest {
          display: none;
        }
      }
      /* Under a finger the tile is one target; the same event is a row under the board. */
      @media (hover: hover) {
        .last {
          pointer-events: auto;
          cursor: var(--rv-pointer, pointer);
        }
        .last:hover:not(:disabled) {
          background: var(--rv-on-board);
          color: #111418;
        }
      }
      .last:focus-visible {
        outline: 2px solid var(--rv-on-board);
        outline-offset: 1px;
      }
      .hd-status {
        position: absolute;
        top: 8px;
        left: 8px;
        display: flex;
        gap: 6px;
        align-items: center;
        max-width: calc(100% - 64px);
        text-shadow: 0 0 3px #000;
      }
      .hd-status .badge {
        color: #f4f4f1;
        border-color: rgba(244, 244, 241, 0.5);
      }
      .hd-toggle {
        min-height: 32px;
        padding: 0 10px;
        border: 1.5px solid rgba(244, 244, 241, 0.6);
        border-radius: 2px;
        background: rgba(17, 20, 24, 0.6);
        color: #f4f4f1;
        font-family: var(--rv-font-cond);
        font-size: 15px;
        font-weight: 600;
        text-shadow: none;
      }
      .hd-toggle:hover:not(:disabled) {
        background: rgba(17, 20, 24, 0.85);
      }
      .hd-toggle[aria-pressed="true"] {
        border-color: var(--rv-action);
        background: var(--rv-action);
        color: var(--rv-on-action);
      }
      .hd-toggle:focus-visible {
        outline-color: #f4f4f1;
      }
      .corner-button {
        position: absolute;
        right: 6px;
        bottom: 6px;
        z-index: 2;
      }
      /* In a Wall tile: under the state label, and with a mouse only while it is pointed at. */
      :host([fill]:not([full])) rv-live-controls {
        top: 32px;
      }
      @media (hover: hover) {
        :host([fill]:not([full])) rv-live-controls {
          opacity: 0;
          transition: opacity 0.15s;
        }
        :host([fill]:not([full])) .frame:hover rv-live-controls,
        :host([fill]:not([full])) rv-live-controls:focus-within {
          opacity: 1;
        }
      }
      .corner-button.info {
        bottom: 44px;
        opacity: 0.85;
      }
      .corner-button.info[aria-pressed="true"] {
        background: var(--rv-action);
        color: var(--rv-on-action);
        opacity: 1;
      }
      .corner-button.pip {
        right: 44px;
      }
      .corner-button.pip[aria-pressed="true"] {
        background: var(--rv-action);
        color: var(--rv-on-action);
      }
      /* On the board, its buttons show on hover; a touch screen has full screen only. */
      @media (hover: hover) {
        :host([fill]:not([full])) .corner-button {
          opacity: 0;
          transition: opacity 0.15s;
        }
        :host([fill]:not([full])) .frame:hover .corner-button,
        :host([fill]:not([full])) .corner-button:focus-visible,
        :host([fill]:not([full])) .corner-button[aria-pressed="true"] {
          opacity: 1;
        }
      }
      @media (hover: none) {
        :host([fill]:not([full])) .corner-button.info {
          display: none;
        }
      }
      .status.center {
        position: absolute;
        inset: 0;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 8px;
        text-align: center;
        /* Clear of the number and state above, and the name below. */
        padding: 36px 12px 34px;
        background: rgba(17, 20, 24, 0.55);
      }
      .status.center .what {
        max-width: 34ch;
        color: #f4f4f1;
        font-family: var(--rv-font-cond);
        font-size: 17px;
        font-weight: 600;
        line-height: 1.25;
      }
      .status.center .small {
        max-width: 42ch;
        color: rgba(244, 244, 241, 0.85);
      }
      .status.center.offline {
        background: rgba(17, 20, 24, 0.7);
      }
      /* The tile's number, state and name stay readable over a message. */
      .num,
      .state,
      .label {
        z-index: 1;
      }
      .status.center button {
        color: #f4f4f1;
        border-color: #f4f4f1;
      }
      .status.center button:hover:not(:disabled) {
        background: rgba(244, 244, 241, 0.12);
      }
      @container (max-width: 260px) {
        .num {
          top: 6px;
          left: 6px;
          min-width: 22px;
          height: 22px;
          font-size: 13px;
        }
        .state {
          top: 6px;
          right: 6px;
          padding: 2px 6px;
          font-size: 13px;
        }
        .label {
          padding: 20px 44px 6px 8px;
        }
        .name {
          font-size: 13px;
        }
        .hint {
          font-size: 13px;
        }
        .corner-button.info {
          display: none;
        }
        /* A small tile says what happened; what to do is on the camera's own view. */
        .status.center {
          padding: 30px 8px 26px;
          gap: 6px;
        }
        .status.center .what {
          font-size: 15px;
        }
        .status.center .small {
          display: none;
        }
      }
      /* A short board tile says what happened; what to do is on the camera's own view. */
      @container board-tile (max-height: 220px) {
        .status.center .small {
          display: none;
        }
      }
      /* Too short for a button as well: tapping it opens the camera's view, which has it. */
      @container board-tile (max-height: 130px) {
        .status.center button {
          display: none;
        }
        /* Nor for the words: they would run into the camera's name. Its corner says
           "Retrying" or "Offline"; what is said aloud stays. */
        .status.center .what {
          position: absolute;
          width: 1px;
          height: 1px;
          overflow: hidden;
          clip-path: inset(50%);
        }
      }
      @media (prefers-reduced-motion: reduce) {
        video,
        .corner-button,
        :host([fill]:not([full])) .state.live,
        :host([fill]:not([full])) .state.live .word {
          transition: none;
        }
        :host([fill]:not([full])) .state.live,
        :host([fill]:not([full])) .state.live .word {
          animation-timing-function: step-end;
        }
      }
    `,
  ];
}

function stateChip(label: string, mark?: TemplateResult, kind = ""): TemplateResult {
  return html`<span class="state ${kind}" id="state">${mark ?? nothing}<span class="word">${label}</span></span>`;
}

if (!customElements.get("rv-live-tile")) {
  customElements.define("rv-live-tile", RvLiveTile);
}

declare global {
  interface HTMLElementTagNameMap {
    "rv-live-tile": RvLiveTile;
  }
}
