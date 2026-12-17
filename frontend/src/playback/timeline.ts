import { LitElement, css, html, type TemplateResult } from "lit";

import { eventLabel, formatLength, pictogram } from "../components/timetable";
import { icon, iconPath } from "../icons";
import { iconStyles } from "../styles";
import type { TimelineDay, TimelineEvent } from "../types";
import { formatClock, offsetAt } from "./time";
import {
  MINUTE,
  ZOOM_LEVELS,
  bars,
  clampView,
  follow,
  motionOnly,
  segmentAt,
  spanLabel,
  spanWords,
  stepZoom,
  ticks,
  timeToX,
  xToTime,
  zoomAt,
  type Bounds,
  type View,
} from "./timeline-math";

/** Wait this long without movement before asking for a hover thumbnail. */
export const HOVER_DEBOUNCE_MS = 150;
/** Movement below this many pixels between press and release is a click. */
const CLICK_SLOP_PX = 4;
/** Fingers closer than this (across) pan without zooming: their distance says too little. */
const PINCH_MIN_PX = 24;
/** A trackpad pinch (ctrl+wheel): how much one unit of wheel zooms. */
const PINCH_WHEEL = 0.01;
/** A mouse wheel's notch with Ctrl or Cmd zooms no more than this much wheel at once. */
const WHEEL_ZOOM_MAX = 50;
/** Centred: a time left under the playhead stays this long at most for the cursor to follow (ms). */
const HELD_MS = 3_000;
/**
 * The strip's height with its base rule; compact, less: a narrow strip, or a
 * short window's (its page sets `--rv-strip-short: 1`).
 */
export const STRIP_PX = 96;
export const COMPACT_STRIP_PX = 88;
/**
 * At this width or less the strip is compact, its zoom a column of two 44 px
 * buttons at its right. Wider, the zoom is the page's (in its day line).
 */
export const COMPACT_MAX_PX = 576;
const ZOOM_COLUMN_PX = 44;
/** The label row: tick labels, the now label, the hover readout, the playhead's flag. */
const LABEL_ROW = 22;
const RECORDING_LANE = 36;
const EVENT_LANE = 24;
/** An event's mark; the one under the playhead fills its lane. */
const EVENT_MARK = 16;
/** Nothing but motion: a low, grey mark, as on the day chart in Events. */
const MOTION_MARK = 8;
/** Narrowest drawn: a recording, an event. */
const MIN_BAR_PX = 3;
const MIN_EVENT_PX = 8;
/** A mark this wide or more carries its type's pictogram (16 px). */
const PICTOGRAM_MIN_PX = 28;
const PICTOGRAM_PX = 16;
/** The playhead: its 2 px ink line and a ground keyline beside it, 2 px out from its centre. */
const KEYLINE_PX = 2;
/** How long a zoom step takes to show its new span (none with reduced motion). */
export const ZOOM_ANIMATION_MS = 120;
/** Centred: the strip eases this long to an event picked (none with reduced motion). */
export const GLIDE_MS = 200;
/** After now: diagonal hairlines this far apart. */
const HATCH_PX = 8;

/** Where the lanes are, from the canvas's top (the base rule is the canvas's border, below it). */
function lanes(compact: boolean): { height: number; recording: number; event: number } {
  return compact
    ? { height: COMPACT_STRIP_PX - 1, recording: LABEL_ROW + 2, event: LABEL_ROW + 2 + RECORDING_LANE + 2 }
    : { height: STRIP_PX - 1, recording: LABEL_ROW + 4, event: LABEL_ROW + 4 + RECORDING_LANE + 4 };
}
/** The keyboard's steps: about a 48th of the visible span, in round units. */
const KEY_STEPS = [10_000, 30_000, MINUTE, 5 * MINUTE, 10 * MINUTE, 15 * MINUTE, 30 * MINUTE, 60 * MINUTE];
/** After the arrow keys rest this long, the recording plays from where they left the time. */
export const KEY_SEEK_MS = 500;

/** How far one arrow key moves the time, for a visible span. */
export function keyStep(span: number): number {
  return KEY_STEPS.find((step) => step >= span / 48) ?? 60 * MINUTE;
}

export interface TimeDetail {
  time: number;
}

export interface HoverDetail {
  time: number;
  x: number;
}

/**
 * The day timeline, drawn on a canvas in three rows: the labels (hours, the
 * time now in red, the time under the pointer in a small ink box), the
 * recording lane (the day so far as a track, what was recorded in rail blue)
 * and the event lane (one ink mark per event, with its pictogram when wide
 * enough). After now there is nothing but a hatch: no track, no ticks, no
 * seek. The zoom is the page's (in its day line); when the strip is narrow, a
 * column of two buttons at its right. Over an event's mark, the pointer names
 * the event and the mark fills its lane.
 *
 * Ctrl or Cmd with the wheel zooms around the pointer, as does a trackpad pinch
 * (shift+wheel or a sideways wheel pans; a plain wheel scrolls the page);
 * press and drag scrubs; a click seeks. On a
 * touch screen one finger scrubs and a tap seeks, as with a mouse, and two
 * fingers pinch to zoom and slide to pan, the time under them staying under
 * them. Events: `rv-view-change`, `rv-seek`, `rv-scrub`, `rv-hover`,
 * `rv-hover-end`.
 *
 * With the keyboard it is a slider of the time: the arrow keys move it (Page
 * Up and Page Down further, Home and End to the start and end of the day), as
 * a drag scrubs, and the recording plays from there once they rest, or at
 * once with Enter or Space; + and - zoom. The view follows the time.
 *
 * `centred` (as in Nest and UniFi Protect): the
 * playhead stays in the middle and the strip moves under it. Dragging the
 * strip moves the time the other way (the time under the playhead is what
 * plays on release); a click plays from where it lands, which comes to the
 * middle; zooming keeps the middle's time; a sideways wheel moves the time as
 * the arrow keys do; two fingers zoom. The view stays within the day: near
 * its start or end the playhead leaves the middle. An event picked elsewhere
 * (the list, the previous and next buttons) eases into place.
 */
export class RvTimeline extends LitElement {
  static override properties = {
    day: { attribute: false },
    events: { attribute: false },
    view: { attribute: false },
    cursor: { attribute: false },
    timeZone: { attribute: false },
    centred: { type: Boolean },
    _keyTime: { state: true },
    _held: { state: true },
  };

  declare day: TimelineDay | undefined;
  /** The events to draw (already filtered). */
  declare events: TimelineEvent[];
  declare view: View;
  declare cursor: number | undefined;
  declare timeZone: string | undefined;
  /** The playhead stays in the middle and the strip moves. */
  declare centred: boolean;
  /**
   * Centred: the time a drag, a click or the keys left under the playhead,
   * shown there until the cursor (the parent's play time) follows, so the strip
   * does not jump back meanwhile; dropped if it does not within `HELD_MS`.
   */
  declare _held: number | undefined;
  private _heldTimer: ReturnType<typeof setTimeout> | undefined;

  private _width = 0;
  /** The width the ResizeObserver last reported (0: none yet). */
  private _observed = 0;
  private _resize: ResizeObserver | undefined;
  /** One pointer pressed: where, whether it moved, the time it scrubbed to, and (centred) the time in the middle when pressed. */
  private _drag: { pointerId: number; x: number; moved: boolean; time?: number; from?: number } | undefined;
  /** The pointers down on the canvas, and their x. */
  private readonly _pointers = new Map<number, number>();
  /** Two fingers: the span and their distance when they landed, and the time between them. */
  private _pinch: { span: number; dist: number; anchor: number } | undefined;
  /** Fingers pinched: no scrub or seek until the last one is up. */
  private _pinched = false;
  private _hoverTimer: ReturnType<typeof setTimeout> | undefined;
  /** A rv-hover was sent and no rv-hover-end since. */
  private _hovering = false;
  /** A zoom step under way: the view it started from, and when. */
  private _anim: { from: View; at: number } | undefined;
  /** Centred: an ease to an event picked under way: the middle's time it started from, and when. */
  private _glide: { from: number; at: number } | undefined;
  /** Where the hover readout is (no tick label under it). */
  private _readoutAt: [number, number] | undefined;
  /** The event whose mark the pointer is over: it fills its lane. */
  private _hoverEvent: TimelineEvent | undefined;
  /** The lanes as last drawn (for what the pointer is over). */
  private _lane = lanes(false);
  private _frame = 0;
  /** The time the arrow keys moved to (said at once), and the seek once they rest. */
  declare _keyTime: number | undefined;
  private _keySeek: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    super();
    this.events = [];
    this.view = { start: 0, span: ZOOM_LEVELS[0] ?? 86_400_000 };
    this.centred = false;
  }

  override connectedCallback(): void {
    super.connectedCallback();
    if (typeof ResizeObserver !== "undefined") {
      this._resize = new ResizeObserver((entries) => {
        // The width each draw uses: read here, not with a layout per draw.
        const width = entries.at(-1)?.contentRect.width;
        this._observed = width ? Math.max(1, Math.round(width)) : 0;
        this._draw();
      });
      this._resize.observe(this);
    }
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this._resize?.disconnect();
    clearTimeout(this._hoverTimer);
    clearTimeout(this._keySeek);
    clearTimeout(this._heldTimer);
    cancelAnimationFrame(this._frame);
    cancelAnimationFrame(this._glideFrame);
    cancelAnimationFrame(this._readoutFrame);
    this._anim = undefined;
    this._glide = undefined;
  }

  private get _canvas(): HTMLCanvasElement | null {
    return this.renderRoot.querySelector("canvas");
  }

  private get _bounds(): Bounds {
    const day = this.day;
    // Today, zoomed: the view ends a little past now (not centred: there the play point keeps the middle).
    return day ? { start: day.start, end: day.end, now: this.centred ? undefined : day.now } : { start: this.view.start, end: this.view.start + this.view.span };
  }

  /** Time under an x position (pixels from the canvas's left edge). */
  timeAt(x: number): number {
    return xToTime(x, this._shown, this._width || 1);
  }

  /** The view drawn: centred, the time under the playhead in the middle; else `view`; between the two during a zoom step. */
  private get _shown(): View {
    let { start, span } = this.view;
    const anim = this._anim;
    if (anim) {
      const k = easeOut(Math.min(1, (performance.now() - anim.at) / ZOOM_ANIMATION_MS));
      start = anim.from.start + (start - anim.from.start) * k;
      span = anim.from.span + (span - anim.from.span) * k;
    }
    if (!this.centred) return { start, span };
    // Centred: the middle's time in the middle, the view kept within the day
    // (up to its end even on today: the play point stays in the middle).
    const view = { start: this._glideCentre - span / 2, span };
    return this.day ? clampView(view, { start: this.day.start, end: this.day.end }) : view;
  }

  /** The middle's time drawn: easing to an event picked, else the middle's. */
  private get _glideCentre(): number {
    const glide = this._glide;
    const to = this._centre;
    if (!glide) return to;
    const k = easeOut(Math.min(1, (performance.now() - glide.at) / GLIDE_MS));
    return glide.from + (to - glide.from) * k;
  }

  /**
   * Centred: ease the strip to the time about to be chosen (an event picked
   * from the list or the previous and next buttons) instead of jumping. Call
   * before the cursor changes. None while dragging or with reduced motion.
   */
  glide(): void {
    if (!this.centred || this._drag || this._pinch) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    this._glide = { from: this._glideCentre, at: performance.now() };
    cancelAnimationFrame(this._glideFrame);
    const frame = (): void => {
      if (!this._glide) return;
      if (performance.now() - this._glide.at >= GLIDE_MS) this._glide = undefined;
      else this._glideFrame = requestAnimationFrame(frame);
      this._draw();
    };
    this._glideFrame = requestAnimationFrame(frame);
  }

  private _glideFrame = 0;

  /** Show a zoom step's new span over a moment, so the eye keeps its place (none with reduced motion). */
  private _animateFrom(from: View): void {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    this._anim = { from, at: performance.now() };
    cancelAnimationFrame(this._frame);
    const frame = (): void => {
      const anim = this._anim;
      if (!anim) return;
      if (performance.now() - anim.at >= ZOOM_ANIMATION_MS) this._anim = undefined;
      else this._frame = requestAnimationFrame(frame);
      this._draw();
    };
    this._frame = requestAnimationFrame(frame);
  }

  /** Centred: whether the playhead is in the middle (the view is not held at the day's start or end). */
  private get _inMiddle(): boolean {
    const width = this._width || 1;
    return Math.abs(timeToX(this._centre, this._shown, width) - width / 2) < 1;
  }

  /** Centred: the time under the playhead (a drag's, the keys', one just left there, or the cursor). */
  private get _centre(): number {
    return this._chosen ?? this.view.start + this.view.span / 2;
  }

  /** The time chosen, if any (a drag's, the keys', one just left there, or the cursor). */
  private get _chosen(): number | undefined {
    return this._drag?.time ?? this._keyTime ?? this._held ?? this.cursor;
  }

  /** The day's last moment so far: now, or the day's end (a now before the day is not believed). */
  private get _last(): number {
    const { start, end } = this._bounds;
    const now = this.day?.now ?? end;
    return now > start ? Math.min(end, now) : end;
  }

  /** A time the playhead can be at: within the day, and not after now. */
  private _within(time: number): number {
    return Math.min(Math.max(time, this._bounds.start), this._last);
  }

  /** Whether a time is one to show and play: in the loaded day, and not after now. */
  private _playable(time: number): boolean {
    return this.day !== undefined && time >= this.day.start && time <= this._last;
  }

  protected override willUpdate(changed: Map<string, unknown>): void {
    // The play time followed what was left under the playhead: it takes over.
    if (changed.has("cursor") && this._held !== undefined) this._dropHeld();
  }

  protected override updated(): void {
    this._draw();
  }

  /** Centred: keep a time under the playhead until the cursor follows (see `_held`). */
  private _hold(time: number): void {
    if (!this.centred) return;
    this._held = time;
    clearTimeout(this._heldTimer);
    this._heldTimer = setTimeout(() => {
      this._held = undefined;
    }, HELD_MS);
  }

  private _dropHeld(): void {
    clearTimeout(this._heldTimer);
    this._held = undefined;
  }

  private _emit(name: string, detail: object): void {
    this.dispatchEvent(new CustomEvent(name, { detail, bubbles: true, composed: true }));
  }

  private _setView(view: View): void {
    const next = clampView(view, this._bounds);
    if (next.start === this.view.start && next.span === this.view.span) return;
    // Shown at once (the next gesture event builds on it); the parent's view follows.
    this.view = next;
    this._emit("rv-view-change", { view: next });
  }

  /** Zoom one level in (+1) or out (-1) around a time (default: the cursor; centred, always the middle). */
  zoom(direction: 1 | -1, anchor?: number): void {
    const span = stepZoom(this.view.span, direction);
    if (span === undefined) return;
    this._animateFrom(this._anim ? this._shown : { ...this.view });
    if (this.centred) {
      this._setSpan(span);
      return;
    }
    const at = anchor ?? this.cursor ?? this.view.start + this.view.span / 2;
    const view = zoomAt(this.view, span, at, this._bounds);
    // Zoomed in, the playhead within the middle 60% (around another time, as asked).
    this._setView(anchor === undefined && this.cursor !== undefined ? follow(view, this.cursor, this._bounds) : view);
  }

  /** Centred: a new span around the middle's time (not kept within the day). */
  private _setSpan(span: number): void {
    if (span === this.view.span) return;
    const next = { start: this._centre - span / 2, span };
    this.view = next;
    this._emit("rv-view-change", { view: next });
  }

  /** A span between the narrowest zoom level and the whole day. */
  private _span(span: number): number {
    const narrowest = ZOOM_LEVELS[ZOOM_LEVELS.length - 1] ?? MINUTE;
    const { start, end } = this._bounds;
    return Math.min(Math.max(span, narrowest), Math.max(end - start, narrowest));
  }

  /** Pan by a fraction of the visible span (negative: earlier); centred, the time moves (as the keys move it). */
  pan(fraction: number): void {
    if (this.centred) {
      this._keyTo(this._within(this._centre + fraction * this.view.span));
      return;
    }
    this._setView({ start: this.view.start + fraction * this.view.span, span: this.view.span });
  }

  private _x(event: PointerEvent | WheelEvent): number {
    const rect = this._canvas?.getBoundingClientRect();
    return event.clientX - (rect?.left ?? 0);
  }

  private _y(event: PointerEvent): number {
    const rect = this._canvas?.getBoundingClientRect();
    return event.clientY - (rect?.top ?? 0);
  }

  /** The event whose mark is at a place on the strip (in or near the event lane), if any; the latest wins. */
  private _markAt(x: number, y: number): TimelineEvent | undefined {
    if (y < this._lane.event - 4) return undefined;
    const view = this._shown;
    const width = this._width || 1;
    let found: TimelineEvent | undefined;
    for (const event of this.events) {
      const left = timeToX(event.start, view, width);
      const right = left + Math.max(MIN_EVENT_PX, timeToX(event.end, view, width) - left);
      if (x >= left && x <= right) found = event;
    }
    return found;
  }

  private _onWheel(event: WheelEvent): void {
    if (event.ctrlKey || event.metaKey) {
      // A trackpad pinch (ctrl+wheel to the page), or Ctrl or Cmd with a wheel:
      // zoom by how far it went, around the pointer (centred: the middle).
      event.preventDefault();
      const delta = Math.min(Math.max(event.deltaY, -WHEEL_ZOOM_MAX), WHEEL_ZOOM_MAX);
      const span = this._span(this.view.span * Math.exp(delta * PINCH_WHEEL));
      if (this.centred) this._setSpan(span);
      else this._setView(zoomAt(this.view, span, this.timeAt(this._x(event)), this._bounds));
      return;
    }
    if (event.shiftKey || Math.abs(event.deltaX) > Math.abs(event.deltaY)) {
      event.preventDefault();
      const delta = event.shiftKey ? event.deltaY : event.deltaX;
      // Centred: a trackpad's sideways swipe moves the strip as a drag would.
      if (this.centred) this._keyTo(this._within(this._centre + (delta * this.view.span) / (this._width || 1)));
      else this.pan(Math.sign(delta) * 0.25);
    }
    // A plain wheel up or down scrolls the page past the strip.
  }

  private _onPointerDown(event: PointerEvent): void {
    if (event.button !== 0) return;
    if (event.isPrimary) {
      // A new gesture: forget fingers whose lift the browser never told of.
      this._pointers.clear();
      this._pinch = undefined;
      this._pinched = false;
    }
    const x = this._x(event);
    this._glide = undefined;
    this._pointers.set(event.pointerId, x);
    capture(this._canvas, event.pointerId, true);
    if (this._pointers.size === 2) {
      this._startPinch();
      return;
    }
    if (this._pinched || this._pointers.size > 2) return;
    // Centred, with the playhead in the middle, a drag moves the strip; else
    // (the whole day shown, or near its start or end) it moves the playhead.
    const strip = this.centred && this._inMiddle;
    // A press after now (or with no day) is nothing to play: no scrub either.
    if (!strip && !this._playable(this.timeAt(x))) return;
    this._drag = { pointerId: event.pointerId, x, moved: false, ...(strip ? { from: this._centre } : {}) };
  }

  /**
   * Two fingers on the timeline are its pinch, not the page's: the browser may
   * not take them for a scroll or a zoom. On the iPhone, `touch-action: pan-y`
   * lets two fingers spreading count as a page scroll, which cancels the pinch
   * after its first step. `gesturestart` is WebKit's page zoom.
   */
  private readonly _twoFingers = {
    handleEvent: (event: Event): void => {
      const touches = "targetTouches" in event ? (event as TouchEvent).targetTouches.length : 2;
      if (touches >= 2 && event.cancelable) event.preventDefault();
    },
    passive: false,
  };

  /** A second finger: a scrub under way ends where it is, and the pinch begins. */
  private _startPinch(): void {
    const drag = this._drag;
    this._drag = undefined;
    if (drag?.moved && drag.time !== undefined) this._seekNow(drag.time);
    this._pinched = true;
    this._endHover(true);
    this._hideReadout();
    const [a = 0, b = 0] = this._pointers.values();
    this._pinch = { span: this.view.span, dist: Math.abs(a - b), anchor: this.timeAt((a + b) / 2) };
  }

  /** Two fingers moved: the time that was between them stays between them. */
  private _movePinch(): void {
    const pinch = this._pinch;
    const points = [...this._pointers.values()];
    if (!pinch || points.length < 2) return;
    const [a = 0, b = 0] = points;
    const dist = Math.abs(a - b);
    const span =
      pinch.dist >= PINCH_MIN_PX && dist >= PINCH_MIN_PX ? this._span((pinch.span * pinch.dist) / dist) : this.view.span;
    if (this.centred) {
      // The middle stays: two fingers zoom.
      this._setSpan(span);
      return;
    }
    const mid = (a + b) / 2;
    this._setView({ start: pinch.anchor - (mid / (this._width || 1)) * span, span });
  }

  private _onPointerMove(event: PointerEvent): void {
    const x = this._x(event);
    if (this._pointers.has(event.pointerId)) this._pointers.set(event.pointerId, x);
    if (this._pinch) {
      this._movePinch();
      return;
    }
    const drag = this._drag;
    if (drag && drag.pointerId === event.pointerId) {
      if (Math.abs(x - drag.x) > CLICK_SLOP_PX) drag.moved = true;
      if (drag.moved) {
        if (drag.from !== undefined) {
          // Centred: the strip goes with the pointer; the time under the playhead the other way.
          const width = this._width || 1;
          const time = this._within(drag.from - ((x - drag.x) * this.view.span) / width);
          drag.time = time;
          this.requestUpdate();
          this._emit("rv-scrub", { time } satisfies TimeDetail);
          // In the middle, unless the strip reached the day's start or end.
          const at = timeToX(time, this._shown, width);
          this._showReadout(time, at, false);
          this._scheduleHover(time, at);
          return;
        }
        // Not before the day nor after now: the scrub stops there.
        const time = this._within(this.timeAt(x));
        const at = timeToX(time, this._shown, this._width || 1);
        drag.time = time;
        this._emit("rv-scrub", { time } satisfies TimeDetail);
        this._showReadout(time, at, false);
        this._scheduleHover(time, at);
      }
      return;
    }
    if (event.pointerType !== "mouse" || this._pointers.size) return;
    const time = this.timeAt(x);
    if (!this._playable(time)) {
      // After now: nothing to show, nothing to play.
      this._setCursor(false);
      this._hideReadout();
      this._endHover();
      return;
    }
    this._setCursor(true);
    const over = this._markAt(x, this._y(event));
    if (over !== this._hoverEvent) {
      this._hoverEvent = over;
      this._redrawSoon();
    }
    this._showReadout(time, x, true, over);
    this._scheduleHover(time, x);
  }

  private _onPointerUp(event: PointerEvent): void {
    this._pointers.delete(event.pointerId);
    capture(this._canvas, event.pointerId, false);
    if (this._pinched) {
      // The pinch ends with the first finger up; the other does nothing.
      this._pinch = undefined;
      if (!this._pointers.size) this._pinched = false;
      return;
    }
    const drag = this._drag;
    if (!drag || drag.pointerId !== event.pointerId) return;
    this._drag = undefined;
    if (event.pointerType !== "mouse") {
      this._endHover();
      this._hideReadout();
    }
    // A drag plays what it left under the playhead (centred) or where it stopped; a click, where it landed.
    if (drag.moved && drag.time !== undefined) {
      this._seekNow(drag.time);
      return;
    }
    const time = this.timeAt(this._x(event));
    // A click after now (or outside the day) plays nothing.
    if (this._playable(time)) this._seekNow(time);
    else if (drag.from !== undefined) this.requestUpdate();
  }

  /** The browser took the gesture (a page scroll) or lost a pointer. */
  private _onPointerCancel(event: PointerEvent): void {
    this._pointers.delete(event.pointerId);
    if (this._drag?.time !== undefined) this.requestUpdate();
    this._drag = undefined;
    this._pinch = undefined;
    if (!this._pointers.size) this._pinched = false;
    this._endHover(true);
    this._hideReadout();
  }

  private _scheduleHover(time: number, x: number): void {
    clearTimeout(this._hoverTimer);
    this._hoverTimer = setTimeout(() => {
      this._hovering = true;
      this._emit("rv-hover", { time, x } satisfies HoverDetail);
    }, HOVER_DEBOUNCE_MS);
  }

  /** The pointer left (or went after now): the thumbnail goes; said once (`always`: a cancelled drag, said anyway). */
  private _endHover(always = false): void {
    clearTimeout(this._hoverTimer);
    if (!this._hovering && !always) return;
    this._hovering = false;
    this._emit("rv-hover-end", {});
  }

  /** The canvas's pointer: the default one where nothing can be played. */
  private _setCursor(playable: boolean): void {
    const canvas = this._canvas;
    if (canvas) canvas.style.cursor = playable ? "" : "default";
  }

  /**
   * The time at a place on the strip, in a small ink box in the label row,
   * kept inside the strip (and clear of the zoom); with `guide`, a line marks
   * the place in the lanes. Set directly: no render or redraw per move.
   */
  private _showReadout(time: number, x: number, guide: boolean, event?: TimelineEvent): void {
    const box = this.renderRoot.querySelector<HTMLElement>(".readout");
    const line = this.renderRoot.querySelector<HTMLElement>(".guide");
    if (!box || !line) return;
    const recorded = this.day ? segmentAt(this.day.segments, time) !== undefined : false;
    const text = event
      ? eventReadout(event, this.timeZone)
      : `${formatClock(time, this.timeZone, true)}${recorded ? "" : " · no recording"}`;
    if (box.textContent !== text) box.textContent = text;
    const width = this._textWidth(text) + 16; // its 8 px padding each side
    const left = Math.max(0, Math.min(x - width / 2, this._width - width));
    box.style.transform = `translateX(${String(Math.round(left))}px)`;
    box.hidden = false;
    line.style.transform = `translateX(${String(Math.round(x))}px)`;
    line.hidden = !guide;
    // No tick label under it: the strip redrawn around it.
    const at: [number, number] = [Math.round(left), Math.round(left + width)];
    if (at[0] !== this._readoutAt?.[0] || at[1] !== this._readoutAt[1]) {
      this._readoutAt = at;
      this._redrawSoon();
    }
  }

  private _hideReadout(): void {
    const box = this.renderRoot.querySelector<HTMLElement>(".readout");
    const line = this.renderRoot.querySelector<HTMLElement>(".guide");
    if (box) box.hidden = true;
    if (line) line.hidden = true;
    if (this._readoutAt || this._hoverEvent) {
      this._readoutAt = undefined;
      this._hoverEvent = undefined;
      this._redrawSoon();
    }
  }

  private _readoutFrame = 0;

  /** Draw at the next frame (at most once a frame: the pointer moves more often). */
  private _redrawSoon(): void {
    if (this._readoutFrame) return;
    this._readoutFrame = requestAnimationFrame(() => {
      this._readoutFrame = 0;
      this._draw();
    });
  }

  /** A text's width in the label row's font (measured on the canvas: no layout). */
  private _textWidth(text: string): number {
    const ctx = this._canvas?.getContext("2d");
    if (!ctx) return text.length * 7;
    ctx.font = `600 13px ${this._fontCond}`;
    return Math.ceil(ctx.measureText(text).width);
  }

  private _fontCond = "sans-serif";

  private _onKey(event: KeyboardEvent): void {
    const from = this.centred ? this._centre : (this._keyTime ?? this.cursor ?? this.view.start + this.view.span / 2);
    const step = keyStep(this.view.span);
    const { start } = this._bounds;
    // Today ends now: nothing is recorded after it, so no key moves past it.
    const end = Math.min(this._bounds.end, this.day?.now ?? this._bounds.end);
    const moves: Partial<Record<string, number>> = {
      ArrowLeft: from - step,
      ArrowDown: from - step,
      ArrowRight: from + step,
      ArrowUp: from + step,
      PageDown: from - 6 * step,
      PageUp: from + 6 * step,
      Home: start,
      End: end,
    };
    const actions: Partial<Record<string, () => void>> = {
      Enter: () => {
        this._seekNow(from);
      },
      " ": () => {
        this._seekNow(from);
      },
      "+": () => {
        this.zoom(1);
      },
      "=": () => {
        this.zoom(1);
      },
      "-": () => {
        this.zoom(-1);
      },
    };
    const to = moves[event.key];
    const action = actions[event.key];
    if (to !== undefined) {
      event.preventDefault();
      this._keyTo(Math.min(Math.max(to, start), end));
    } else if (action) {
      event.preventDefault();
      action();
    }
  }

  /** Move the time as a drag does, keep it in view, and play from it once the keys rest. */
  private _keyTo(time: number): void {
    this._keyTime = time;
    const { start, span } = this.view;
    const margin = span * 0.1;
    // Centred, the strip follows the time by itself.
    if (!this.centred && (time < start + margin || time > start + span - margin)) {
      this._setView({ start: time - span / 2, span });
    }
    this._emit("rv-scrub", { time } satisfies TimeDetail);
    clearTimeout(this._keySeek);
    this._keySeek = setTimeout(() => {
      this._seekNow(time);
    }, KEY_SEEK_MS);
  }

  private _seekNow(time: number): void {
    clearTimeout(this._keySeek);
    this._keyTime = undefined;
    this._hold(time);
    this._emit("rv-seek", { time } satisfies TimeDetail);
  }

  private _draw(): void {
    const canvas = this._canvas;
    if (!canvas) return;
    // From the ResizeObserver; measured (a forced layout) only until it reports.
    const host =
      this._observed || Math.max(1, Math.round(this.getBoundingClientRect().width || canvas.clientWidth || 300));
    const narrow = host <= COMPACT_MAX_PX;
    const width = Math.max(1, narrow ? host - ZOOM_COLUMN_PX : host);
    // The timetable's colours: recordings in rail blue, events in ink, the
    // time now in signal red and the playhead in ink on a keyline of ground.
    const style = getComputedStyle(this);
    const compact = narrow || style.getPropertyValue("--rv-strip-short").trim() === "1";
    this._width = width;
    const lane = lanes(compact);
    this._lane = lane;
    const height = lane.height;
    const ratio = window.devicePixelRatio || 1;
    if (canvas.width !== width * ratio || canvas.height !== height * ratio) {
      canvas.width = width * ratio;
      canvas.height = height * ratio;
    }
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    const color = (name: string, fallback: string) => style.getPropertyValue(name).trim() || fallback;
    const ink = color("--rv-text", "#111418");
    const ground = color("--rv-ground", "#f4f4f1");
    const track = color("--rv-ground-2", "#e9e9e4");
    this._fontCond = color("--rv-font-cond", "sans-serif");
    ctx.clearRect(0, 0, width, height);
    const laneEnd = lane.event + EVENT_LANE;
    const day = this.day;
    if (!day) {
      // Not loaded yet: the empty lanes, no times and no playhead.
      ctx.fillStyle = track;
      ctx.fillRect(0, lane.recording, width, RECORDING_LANE);
      return;
    }
    const view = this._shown;
    const x = (t: number) => timeToX(t, view, width);
    const last = this._last;
    // The recording lane's track: the day so far, so what is missing reads as a gap.
    const from = Math.max(0, x(day.start));
    const to = Math.min(width, x(last));
    if (to > from) {
      ctx.fillStyle = track;
      ctx.fillRect(from, lane.recording, to - from, RECORDING_LANE);
    }

    ctx.font = `600 13px ${this._fontCond}`;
    ctx.textBaseline = "middle";
    const labelY = LABEL_ROW / 2 + 1;
    const labelEnd = width - 4;
    // No time chosen (a day with nothing on it): no playhead, centred or not.
    const playhead = this.centred ? this._chosen : this.cursor;
    // The flag stays whole inside the strip at either end.
    const flagAt = playhead === undefined ? undefined : flagX(Math.round(x(playhead)), width);
    const clear = (left: number, right: number): boolean =>
      flagAt === undefined || left >= flagAt + FLAG_HALF || right <= flagAt - FLAG_HALF;
    // The time now, red, beside its line; never under the playhead's flag (if
    // there is no room clear of it, not said: the red line says it). Placed
    // before the ticks' labels.
    let nowLabel: [number, number] | undefined;
    const nowShown = day.now >= day.start && day.now < day.end && day.now >= view.start && day.now <= view.start + view.span;
    if (nowShown) {
      const px = Math.round(x(day.now));
      const text = `${formatClock(day.now, this.timeZone)} now`;
      const w = ctx.measureText(text).width;
      const left = nowLabelAt(px, w, flagAt, labelEnd);
      if (left !== undefined) {
        nowLabel = [left - 8, left + w + 8];
        ctx.fillStyle = color("--rv-red", "#e10600");
        ctx.fillText(text, left, labelY);
      }
    }
    const readout = this._readoutAt;
    // Ticks: a line from the label row through the lanes, under what is drawn on them; only within the day so far.
    ctx.strokeStyle = color("--rv-rule", "rgba(17, 20, 24, 0.14)");
    ctx.lineWidth = 1;
    ctx.fillStyle = ink;
    const zone = this.timeZone;
    for (const t of ticks(view, width, (ms) => offsetAt(ms, zone))) {
      if (t < day.start || t > last) continue;
      const px = Math.round(x(t)) + 0.5;
      // Beside the now label or the hover readout, the line starts under the
      // label row: it does not cross their words.
      const near = (span: readonly [number, number] | undefined): boolean => span !== undefined && px > span[0] - 4 && px < span[1] + 4;
      ctx.beginPath();
      ctx.moveTo(px, near(nowLabel) || near(readout) ? LABEL_ROW : 4);
      ctx.lineTo(px, laneEnd);
      ctx.stroke();
      const label = formatClock(t, zone);
      const left = px + 4;
      const right = left + ctx.measureText(label).width;
      // No label cut off at the right, over the now label, under the hover readout or the playhead's flag.
      if (right > labelEnd || (nowLabel && left < nowLabel[1] && right > nowLabel[0])) continue;
      if (readout && left < readout[1] + 4 && right > readout[0] - 4) continue;
      if (!clear(left, right)) continue;
      ctx.fillText(label, left, labelY);
    }

    // What was recorded: at least 3 px, so a camera recording only its events is seen.
    ctx.fillStyle = color("--rv-recording", "#1b2a6e");
    for (const bar of bars(day.segments, view, width)) {
      const left = Math.max(0, x(bar.start));
      const right = Math.min(width, x(bar.end));
      ctx.fillRect(left, lane.recording, Math.max(MIN_BAR_PX, right - left), RECORDING_LANE);
    }

    // After now (today): a hatch of hairlines, nothing to play there.
    const after = Math.max(0, Math.round(x(last)));
    const end = Math.min(width, Math.round(x(day.end)));
    if (last < day.end && end > after) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(after, lane.recording, end - after, laneEnd - lane.recording);
      ctx.clip();
      ctx.strokeStyle = color("--rv-rule", "rgba(17, 20, 24, 0.14)");
      ctx.lineWidth = 1;
      ctx.beginPath();
      const tall = laneEnd - lane.recording;
      // Anchored to the canvas: the hatch stays still while the strip moves over it.
      for (let at = Math.floor((after - tall) / HATCH_PX) * HATCH_PX; at < end; at += HATCH_PX) {
        ctx.moveTo(at + 0.5, laneEnd);
        ctx.lineTo(at + tall + 0.5, lane.recording);
      }
      ctx.stroke();
      ctx.restore();
    }

    this._drawEvents(ctx, x, width, lane.event, playhead, ink, ground, color("--rv-muted", "#5f6670"));

    if (nowShown) {
      ctx.fillStyle = color("--rv-red", "#e10600");
      ctx.fillRect(Math.round(x(day.now)) - 1, LABEL_ROW, 2, laneEnd - LABEL_ROW);
    }
    if (playhead !== undefined) {
      // The playhead: an ink line under a 14 × 8 flag, each on a keyline of
      // ground, so it shows on rail blue too (ink on it alone is faint).
      const px = Math.round(x(playhead));
      const at = flagX(px, width);
      const top = LABEL_ROW - 8;
      ctx.fillStyle = ground;
      ctx.fillRect(px - 2, LABEL_ROW, 4, laneEnd - LABEL_ROW);
      flag(ctx, at, top - 1, 9, 10);
      ctx.fillStyle = ink;
      ctx.fillRect(px - 1, LABEL_ROW, 2, laneEnd - LABEL_ROW);
      flag(ctx, at, top, 7, 8);
    }
  }

  /**
   * The events, in ink: at least 8 px wide; the one under the playhead fills
   * its lane; one 28 px or wider carries its pictogram. In the dark, ink is
   * near white: a wide mark is drawn as an outline, not a glaring slab.
   */
  private _drawEvents(
    ctx: CanvasRenderingContext2D,
    x: (t: number) => number,
    width: number,
    top: number,
    playhead: number | undefined,
    ink: string,
    ground: string,
    muted: string,
  ): void {
    const dark = isDark(ground);
    const view = this._shown;
    const end = view.start + view.span;
    let active: TimelineEvent | undefined;
    const draw = (event: TimelineEvent, full: boolean): void => {
      const left = x(event.start);
      const right = left + Math.max(MIN_EVENT_PX, x(event.end) - left);
      // Only motion stands low on the marks' own line, in grey: what was recognised leads.
      const low = !full && motionOnly(event);
      const h = full ? EVENT_LANE : low ? MOTION_MARK : EVENT_MARK;
      const y = full ? top : top + (EVENT_LANE + EVENT_MARK) / 2 - h;
      const shownLeft = Math.max(0, left);
      const shown = Math.min(width, right) - shownLeft;
      if (shown <= 0) return;
      const wide = !low && shown >= PICTOGRAM_MIN_PX;
      if (wide && dark) {
        ctx.fillStyle = ground;
        ctx.fillRect(shownLeft, y, shown, h);
        ctx.strokeStyle = ink;
        ctx.lineWidth = 2;
        ctx.strokeRect(shownLeft + 1, y + 1, shown - 2, h - 2);
      } else {
        ctx.fillStyle = low ? muted : ink;
        ctx.fillRect(shownLeft, y, shown, h);
      }
      if (!wide) return;
      const path = iconPath(pictogram(event.types));
      if (!path) return;
      const at = pictogramX(shownLeft, shownLeft + shown, playhead === undefined ? undefined : Math.round(x(playhead)));
      if (at === undefined) return;
      ctx.save();
      ctx.translate(at, y + (h - PICTOGRAM_PX) / 2);
      ctx.scale(PICTOGRAM_PX / 24, PICTOGRAM_PX / 24);
      ctx.strokeStyle = dark ? ink : ground;
      // The icons' 1.5 px, on their 24 × 24 grid.
      ctx.lineWidth = (1.5 * 24) / PICTOGRAM_PX;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.stroke(path);
      ctx.restore();
    };
    const hovered = this._hoverEvent;
    // Motion first: a mark it overlaps is drawn over it.
    const order = [...this.events.filter(motionOnly), ...this.events.filter((e) => !motionOnly(e))];
    for (const event of order) {
      if (event.end < view.start || event.start > end) continue;
      if (active === undefined && playhead !== undefined && event.start <= playhead && playhead < event.end) {
        active = event;
        continue;
      }
      if (event === hovered) continue;
      draw(event, false);
    }
    if (hovered && hovered !== active) draw(hovered, true);
    if (active) draw(active, true);
  }

  protected override render(): TemplateResult {
    const span = this.view.span;
    // Shown only when narrow: a column, in above out (the order drawn), the span said only.
    const zoomOut = html`<button
      aria-label="Zoom out"
      title="Zoom out"
      ?disabled=${stepZoom(span, -1) === undefined}
      @click=${() => {
        this.zoom(-1);
      }}
    >${icon("minus")}</button>`;
    const zoomIn = html`<button
      aria-label="Zoom in"
      title="Zoom in"
      ?disabled=${stepZoom(span, 1) === undefined}
      @click=${() => {
        this.zoom(1);
      }}
    >${icon("plus")}</button>`;
    const shown = html`<span class="span" title=${`Showing ${spanWords(span)}`}>${spanLabel(span)}</span>`;
    return html`<div class="strip">
      <canvas
      role="slider"
      tabindex="0"
      aria-label="Recording timeline"
      aria-describedby="keys"
      aria-valuemin=${this.day?.start ?? 0}
      aria-valuemax=${this.day?.end ?? 0}
      aria-valuenow=${this.cursor ?? 0}
      aria-valuetext=${this._valueText()}
      @wheel=${(e: WheelEvent) => {
        this._onWheel(e);
      }}
      @pointerdown=${(e: PointerEvent) => {
        this._onPointerDown(e);
      }}
      @pointermove=${(e: PointerEvent) => {
        this._onPointerMove(e);
      }}
      @pointerup=${(e: PointerEvent) => {
        this._onPointerUp(e);
      }}
      @pointercancel=${(e: PointerEvent) => {
        this._onPointerCancel(e);
      }}
      @pointerleave=${(e: PointerEvent) => {
        if (this._drag || e.pointerType !== "mouse") return;
        this._endHover();
        this._hideReadout();
      }}
      @touchstart=${this._twoFingers}
      @touchmove=${this._twoFingers}
      @gesturestart=${this._twoFingers}
      @keydown=${(e: KeyboardEvent) => {
        this._onKey(e);
      }}
      @blur=${() => {
        this._keyTime = undefined;
      }}
    ></canvas>
      <div class="readout" aria-hidden="true" hidden></div>
      <div class="guide" hidden></div>
      <div class="zoom" role="group" aria-label="Zoom">
        ${zoomIn}${zoomOut}${shown}
      </div>
    </div>
    <span id="keys" class="hidden">
      Arrow keys move the time, Page Up and Page Down further, Home and End to the start and end of the
      day. It plays from there; Enter plays at once. Plus and minus zoom.
    </span>`;
  }

  /** The time, and whether anything was recorded then, for a screen reader. */
  private _valueText(): string {
    const time = this._keyTime ?? this.cursor;
    if (time === undefined) return "no time chosen";
    const recorded = this.day?.segments.some((s) => s.start <= time && time < s.end) ?? false;
    // To the second while the keys move it; while it plays, to the minute (said less often).
    const clock = formatClock(time, this.timeZone, this._keyTime !== undefined);
    // And the event it is in, by its kind.
    const event = this.events.find((e) => e.start <= time && time < e.end);
    return `${clock}, ${recorded ? "recorded" : "nothing recorded"}${event ? `, ${eventLabel(event.types)}` : ""}`;
  }

  static override styles = css`
    ${iconStyles}
    :host {
      display: block;
      position: relative;
      container-type: inline-size;
    }
    /* For screen readers only. */
    .hidden {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip-path: inset(50%);
      white-space: nowrap;
    }
    .strip {
      position: relative;
      display: flex;
    }
    canvas {
      display: block;
      flex: 1;
      min-width: 0;
      /* Compact in a short window: the page sets --rv-strip-short to 1. */
      height: calc(${STRIP_PX - 1}px - var(--rv-strip-short, 0) * ${STRIP_PX - COMPACT_STRIP_PX}px);
      /* One finger scrolls the page up and down; the rest is the timeline's. */
      touch-action: pan-y;
      cursor: pointer;
      border-bottom: 1px solid var(--rv-rule-strong);
      user-select: none;
      -webkit-user-select: none;
      -webkit-touch-callout: none;
      -webkit-tap-highlight-color: transparent;
    }
    :host([centred]) canvas {
      cursor: grab;
    }
    :host([centred]) canvas:active {
      cursor: grabbing;
    }
    canvas:focus-visible {
      outline: 2px solid var(--rv-action);
      outline-offset: 2px;
    }
    /* The time under the pointer (or the event there): drawn as the flag is,
       in the text's colour on the label row, no tick label under it. */
    .readout {
      position: absolute;
      top: 0;
      left: 0;
      height: ${LABEL_ROW}px;
      padding: 0 8px;
      background: var(--rv-text);
      color: var(--rv-ground);
      font-family: var(--rv-font-cond);
      font-size: 13px;
      font-weight: 600;
      line-height: ${LABEL_ROW}px;
      font-variant-numeric: tabular-nums;
      white-space: nowrap;
      pointer-events: none;
      will-change: transform;
    }
    .guide {
      position: absolute;
      top: ${LABEL_ROW}px;
      bottom: 1px;
      left: 0;
      width: 1px;
      background: var(--rv-muted);
      pointer-events: none;
      will-change: transform;
    }
    [hidden] {
      display: none;
    }
    /* The zoom: the page's when wide (in its day line); a column here when narrow. */
    .zoom {
      display: none;
    }
    .zoom button {
      display: grid;
      place-items: center;
      width: 30px;
      padding: 0;
      border: 0;
      border-radius: 2px;
      background: none;
      color: var(--rv-text);
      cursor: pointer;
    }
    .zoom button svg {
      width: 16px;
      height: 16px;
    }
    @media (hover: hover) {
      .zoom button:hover:not(:disabled) {
        background: var(--rv-ground-2);
      }
    }
    .zoom button:disabled {
      color: var(--rv-muted);
      opacity: 0.45;
      cursor: default;
    }
    .zoom button:focus-visible {
      outline: 2px solid var(--rv-action);
      outline-offset: -2px;
    }
    .zoom .span {
      min-width: 44px;
      font-family: var(--rv-font-cond);
      font-size: 13px;
      font-weight: 600;
      line-height: 24px;
      text-align: center;
      color: var(--rv-muted);
    }
    /* Narrow: 88 px, and the zoom a column of two 44 px buttons at the right. */
    @container (max-width: ${COMPACT_MAX_PX}px) {
      canvas {
        height: ${COMPACT_STRIP_PX - 1}px;
      }
      .zoom {
        position: relative;
        display: flex;
        flex-direction: column;
        width: ${ZOOM_COLUMN_PX}px;
        height: ${COMPACT_STRIP_PX}px;
      }
      /* The strip's bottom rule, over the lower button's last pixel: both buttons are a full 44 px. */
      .zoom::after {
        content: "";
        position: absolute;
        left: 0;
        right: 0;
        bottom: 0;
        height: 1px;
        background: var(--rv-rule-strong);
        pointer-events: none;
      }
      .zoom button {
        width: ${ZOOM_COLUMN_PX}px;
        height: ${COMPACT_STRIP_PX / 2}px;
      }
      .zoom .span {
        position: absolute;
        width: 1px;
        height: 1px;
        min-width: 0;
        overflow: hidden;
        clip-path: inset(50%);
      }
    }
  `;
}

/** A playhead's flag: a triangle pointing down to (px, top + height), half as wide as `half`. */
function flag(ctx: CanvasRenderingContext2D, px: number, top: number, half: number, height: number): void {
  ctx.beginPath();
  ctx.moveTo(px - half, top);
  ctx.lineTo(px + half, top);
  ctx.lineTo(px, top + height);
  ctx.closePath();
  ctx.fill();
}

/**
 * Where an event mark's pictogram goes: 6 px in from its left; where the
 * playhead's line (and its 2 px keyline each side) would cross it, beside the
 * line instead, after it or else before it; undefined where neither has room.
 */
export function pictogramX(left: number, right: number, playhead: number | undefined): number | undefined {
  const fits = (at: number): boolean => at >= left + 2 && at + PICTOGRAM_PX <= right - 2;
  const at = left + 6;
  const clear = (x: number): boolean => playhead === undefined || playhead + KEYLINE_PX <= x - 2 || playhead - KEYLINE_PX >= x + PICTOGRAM_PX + 2;
  if (clear(at)) return fits(at) ? at : undefined;
  const after = (playhead ?? 0) + KEYLINE_PX + 4;
  if (fits(after)) return after;
  const before = (playhead ?? 0) - KEYLINE_PX - 4 - PICTOGRAM_PX;
  return fits(before) ? before : undefined;
}

/** Whether a colour ("#rrggbb" or "rgb(…)") is dark: the panel's dark theme. */
/** The flag's half width (with its keyline). */
const FLAG_HALF = 9;

/** Where the playhead's flag is drawn: at the playhead, kept whole inside the strip. */
export function flagX(px: number, width: number): number {
  return Math.min(Math.max(px, FLAG_HALF), Math.max(FLAG_HALF, width - FLAG_HALF));
}

/**
 * Where the now label goes (its left edge), `w` wide, for the now line at
 * `px`: left of the line, else right of it, else right or left of the
 * playhead's flag (at `flagAt`), whole within the label row (`labelEnd`) and
 * never under the flag. Undefined when no place is clear: not said.
 */
export function nowLabelAt(px: number, w: number, flagAt: number | undefined, labelEnd: number): number | undefined {
  const places = [px - 5 - w, px + 5];
  if (flagAt !== undefined) places.push(flagAt + FLAG_HALF + 4, flagAt - FLAG_HALF - 4 - w);
  const clear = (left: number): boolean =>
    flagAt === undefined || left >= flagAt + FLAG_HALF || left + w <= flagAt - FLAG_HALF;
  return places.find((left) => left >= 0 && left + w <= labelEnd && clear(left));
}

/** What the pointer over an event's mark says: "19:40 · Person · 0:30". */
export function eventReadout(event: TimelineEvent, timeZone: string | undefined): string {
  return `${formatClock(event.start, timeZone)} · ${eventLabel(event.types)} · ${formatLength(event.end - event.start)}`;
}

export function isDark(color: string): boolean {
  const hex = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})/i.exec(color);
  const rgb = hex
    ? hex.slice(1, 4).map((v) => parseInt(v, 16))
    : (/rgba?\(([^)]*)\)/.exec(color)?.[1]?.split(",").slice(0, 3).map(Number) ?? []);
  const [r = 255, g = 255, b = 255] = rgb;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b < 128;
}

/** A zoom step's pace: quick, then settling. */
function easeOut(k: number): number {
  return 1 - (1 - k) ** 3;
}

/** Pointer capture keeps a drag going outside the canvas (not in every engine). */
function capture(canvas: HTMLCanvasElement | null, pointerId: number, on: boolean): void {
  try {
    if (on) canvas?.setPointerCapture(pointerId);
    else canvas?.releasePointerCapture(pointerId);
  } catch {
    // No capture (old engines, tests): the drag still works inside the canvas.
  }
}

if (!customElements.get("rv-timeline")) {
  customElements.define("rv-timeline", RvTimeline);
}

declare global {
  interface HTMLElementTagNameMap {
    "rv-timeline": RvTimeline;
  }
}
