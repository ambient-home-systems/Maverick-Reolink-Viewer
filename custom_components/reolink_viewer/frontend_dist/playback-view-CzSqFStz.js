import { i as e, n as t, o as n, r, t as i } from "./lit-xoJTt6H1.js";
import { I as a, It as o, P as s, at as c } from "./live-CR8R1uqx.js";
import { $ as l, Q as u, i as d, q as f } from "./home-BhVWRlcy.js";
import { a as p, c as m, d as h, i as g, l as _, n as v, o as y, r as b, s as x, t as S, u as C } from "./source-CT6v4wre.js";
//#region \0rolldown/runtime.js
var w = Object.defineProperty, T = (e, t) => {
	let n = {};
	for (var r in e) w(n, r, {
		get: e[r],
		enumerable: !0
	});
	return t || w(n, Symbol.toStringTag, { value: "Module" }), n;
};
//#endregion
//#region src/playback/frame.ts
function E(e) {
	let t = 0, n = () => {
		t = 0;
		let n = e.getBoundingClientRect().top, r = Math.max(0, Math.round(window.innerHeight - Math.max(0, n)));
		e.style.setProperty("--events-h", `${String(r)}px`);
	}, r = () => {
		t ||= requestAnimationFrame(n);
	};
	return n(), window.addEventListener("scroll", r, {
		capture: !0,
		passive: !0
	}), window.addEventListener("resize", r, { passive: !0 }), () => {
		cancelAnimationFrame(t), window.removeEventListener("scroll", r, { capture: !0 }), window.removeEventListener("resize", r);
	};
}
function D(e) {
	let t = e.currentTarget;
	t.closest(".events")?.classList.toggle("scrolled", t.scrollTop > 0);
}
function O() {
	return e`<ol class="placeholder" aria-hidden="true">
    ${[
		0,
		1,
		2,
		3,
		4
	].map(() => e`<li><span class="t"></span><span class="ev"></span><span class="thumb"></span></li>`)}
  </ol>`;
}
function k(e, t) {
	return [d(".page", e, t), A];
}
var A = n`
      :host {
        display: block;
        container-type: inline-size;
      }
      /* Small text in Playback is the label size (the shared .small is 14 px, off the scale here). */
      .small {
        font-size: 13px;
        font-weight: 500;
      }
      /* The board: the picker and the picture on ink, flush under the band.
         In the dark a hairline draws its edge against the navy beside and
         under it (two surfaces, not a mismatch); in the light, nothing. */
      .board-head {
        box-sizing: border-box;
        height: var(--head);
        padding: 14px 24px 8px;
        background: var(--rv-board);
        box-shadow: inset -1px 0 var(--rv-board-edge);
      }
      .picture {
        padding: 0 24px 14px;
        background: var(--rv-board);
        box-shadow:
          inset -1px 0 var(--rv-board-edge),
          inset 0 -1px var(--rv-board-edge);
      }
      /* The frame in the camera's shape, as high as the cap allows, centred. */
      .picture > * {
        max-width: calc(var(--cap) * var(--ratio, 16 / 9));
        margin: 0 auto;
      }
      .deck {
        display: flex;
        flex-direction: column;
        gap: 8px;
        padding: 14px 24px 20px;
        min-width: 0;
      }
      .deck rv-calendar {
        display: block;
        max-width: 340px;
      }
      /* The deck's controls ease their fill and rule (not with reduced motion). */
      .deck button,
      .deck .action {
        transition:
          background-color 0.15s,
          border-color 0.15s,
          color 0.15s,
          box-shadow 0.15s;
      }
      @media (prefers-reduced-motion: reduce) {
        .deck button,
        .deck .action {
          transition: none;
        }
      }
      .events {
        display: flex;
        flex-direction: column;
        gap: 8px;
        min-width: 0;
        padding: 14px 24px 20px;
        border-top: 2px solid var(--rv-rule-strong);
      }
      .events-head {
        display: flex;
        align-items: baseline;
        flex-wrap: wrap;
        gap: 4px 14px;
      }
      .events-head h2 {
        margin: 0;
        font-family: var(--rv-font-cond);
        font-size: 22px;
        font-weight: 600;
        line-height: 1.2;
      }
      /* Counts in the condensed face, as every number is. */
      .events-head span {
        font-family: var(--rv-font-cond);
        font-size: 15px;
        font-weight: 600;
        font-variant-numeric: tabular-nums;
      }
      .foot {
        padding: 0 24px 40px;
      }
      .foot .debug {
        padding-top: 14px;
        border-top: 2px solid var(--rv-rule-strong);
      }
      /* Wide: the board and the deck on the left; the day's events beside
         them, as tall as the window, the list scrolling under its head. The
         split follows a 16:9 picture at the cap (--col), whatever the camera. */
      @container (min-width: 1040px) {
        .page {
          display: grid;
          grid-template-columns: minmax(0, 1fr) var(--col);
          /* The foot (the admin's details) stays in the left column: the
             events run the page's full height beside it. */
          grid-template-rows: auto auto auto 1fr;
          grid-template-areas:
            "head events"
            "picture events"
            "deck events"
            "foot events";
        }
        .board-head {
          grid-area: head;
        }
        /* The deck is at the window's foot: the calendar opens up over the picture. */
        .day-panel {
          top: auto;
          bottom: calc(100% + 4px);
        }
        .picture {
          grid-area: picture;
        }
        .deck {
          grid-area: deck;
        }
        .foot {
          grid-area: foot;
        }
        .events {
          grid-area: events;
          position: sticky;
          top: 0;
          align-self: start;
          box-sizing: border-box;
          /* What the window shows of the page (followWindow): under the
             band at first, the whole window once it has scrolled away. */
          height: var(--events-h, calc(100vh - 64px));
          padding: 14px 24px 0;
          border-top: none;
          overflow: hidden;
        }
        .events .list {
          flex: 1;
          min-height: 0;
          overflow-y: auto;
          overscroll-behavior: contain;
          /* A strong rule under the head once the list has scrolled under it. */
          border-top: 1px solid transparent;
          margin-top: -1px;
        }
        .events.scrolled .list {
          border-top-color: var(--rv-rule-strong);
        }
      }
      /* A short window: the picker's row tighter (layout.ts). */
      @media (max-height: 760px) {
        .board-head {
          padding: 8px 24px;
        }
      }
      /* One column (a phone, a tablet, the panel beside the sidebar): the
         picture stays at the top while the deck and the events scroll under
         it, so an event picked in the list plays in view; at most 40% of the
         window high. */
      @container (max-width: 1039px) {
        .page {
          --cap: 40vh;
        }
        .picture {
          position: sticky;
          top: 0;
          z-index: 3;
        }
      }
      @supports (height: 100svh) {
        @container (max-width: 1039px) {
          .page {
            --cap: 40svh;
          }
        }
      }
      /* A phone held sideways: the picture fills the window's height when stuck. */
      @media (max-height: 480px) {
        @container (max-width: 1039px) {
          .page {
            --cap: 100vh;
          }
        }
        @supports (height: 100dvh) {
          @container (max-width: 1039px) {
            .page {
              --cap: 100dvh;
            }
          }
        }
      }
      /* The phone: the picture full width, the picker's row of 44 px chips. */
      @container (max-width: 600px) {
        .board-head {
          padding: 8px 14px;
        }
        .picture {
          padding: 0;
        }
        .deck {
          padding: 14px 14px 20px;
        }
        .events {
          padding: 14px 14px 20px;
        }
        .foot {
          padding: 0 14px 40px;
        }
        .deck rv-calendar {
          --rv-calendar-target: 44px;
        }
        /* A banner's "Try again": a full-width button a finger's size. */
        .problem .retry {
          display: block;
          width: 100%;
          min-height: 44px;
          margin-top: 8px;
          border: 1px solid var(--rv-rule-strong);
          text-decoration: none;
        }
      }
      /* A day being read: five ruled rows, their pictures' places on ink (no shimmer). */
      .placeholder {
        list-style: none;
        margin: 0;
        padding: 0;
        border-top: 1px solid var(--rv-rule-strong);
      }
      .placeholder li {
        display: grid;
        grid-template-columns: 60px minmax(0, 1fr) 84px;
        column-gap: 14px;
        align-items: center;
        height: 62px;
        padding: 0 8px 0 14px;
        border-bottom: 1px solid var(--rv-rule);
      }
      .placeholder .t,
      .placeholder .ev {
        height: 14px;
        background: var(--rv-ground-2);
      }
      .placeholder .ev {
        width: 60%;
      }
      .placeholder .thumb {
        height: 47px;
        background: var(--rv-board);
      }
`, j = k(), M = /* @__PURE__ */ new Set([
	"ArrowLeft",
	"ArrowRight",
	"ArrowUp",
	"ArrowDown",
	"Home",
	"End",
	"PageUp",
	"PageDown",
	"+",
	"=",
	"-",
	"Enter",
	" "
]);
function N(e) {
	let t = e.composedPath();
	return t.some((e) => e instanceof HTMLElement && (/^(INPUT|TEXTAREA|SELECT)$/.test(e.tagName) || e.isContentEditable)) ? !0 : t.some((e) => e instanceof HTMLElement && /^(RV-TIMELINE|RV-CALENDAR)$/.test(e.tagName)) && M.has(e.key);
}
//#endregion
//#region src/components/playback-view.ts
var P = /* @__PURE__ */ T({
	RvPlaybackView: () => L,
	fitPicker: () => R
}), F = {
	playback: () => import("./playback-odTFC41b.js").then((e) => e.t),
	pictures: () => import("./event-pictures-BwnpY1LJ.js")
}, I = 1e3, L = class extends t {
	static properties = {
		hass: { attribute: !1 },
		cameras: { attribute: !1 },
		devices: { attribute: !1 },
		cameraId: { attribute: !1 },
		at: { attribute: !1 },
		_device: { state: !0 },
		_error: { state: !0 },
		_loadError: { state: !0 }
	};
	_date;
	_watched = [];
	_renderedStates;
	_loadSeq = 0;
	_unsubRegistry;
	_reloadTimer;
	_pickerFocused = !1;
	_picker;
	_fit;
	_focusChosen = !1;
	constructor() {
		super(), this.cameras = [], this.addEventListener(f, (e) => {
			this._date = e.detail.date;
		});
	}
	_onDigit = (e) => {
		if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || !/^[1-9]$/.test(e.key) || N(e)) return;
		let t = this.pickerCameras.find((t) => t.number === Number(e.key));
		t && (e.preventDefault(), this.choose(t.id));
	};
	connectedCallback() {
		super.connectedCallback(), window.addEventListener("keydown", this._onDigit), this.hass && !this._unsubRegistry && this._subscribeRegistry(this.hass);
	}
	disconnectedCallback() {
		super.disconnectedCallback(), window.removeEventListener("keydown", this._onDigit), this._fit?.disconnect(), this._fit = void 0, this._picker = void 0, clearTimeout(this._reloadTimer);
		let e = this._unsubRegistry;
		this._unsubRegistry = void 0, e?.then((e) => e?.()).catch(() => void 0);
	}
	get pickerCameras() {
		return b(this.devices?.cameras ?? [], this.cameras);
	}
	get unknownCamera() {
		return this.cameraId !== void 0 && this.devices !== void 0 && !this.devices.cameras.some((e) => e.id === this.cameraId);
	}
	shouldUpdate(e) {
		return e.size === 1 && e.has("hass") && this._renderedStates !== void 0 ? h(this._renderedStates, this.hass?.states, this._watched) : !0;
	}
	willUpdate(e) {
		if (this.cameraId === void 0 && this.devices) {
			let e = S(this.pickerCameras, x());
			e && l(this, {
				view: "playback",
				id: e
			});
		}
		if (e.has("cameraId") ? (this._device = void 0, this._error = void 0, this._watched = [], this.cameraId !== void 0 && this.hass && this._load()) : e.has("hass") && this.hass && this.cameraId !== void 0 && !this._device && !this._error && this._load(), e.has("hass") && this.hass && this.isConnected && !this._unsubRegistry && this._subscribeRegistry(this.hass), e.has("_device") && this._device) {
			let e = m(this._device);
			e && this._loadShown(e), e === "playback" && this.cameraId && y(this.cameraId);
		}
	}
	update(e) {
		let t = this.ownerDocument.activeElement;
		for (; t && t !== this;) t = t.shadowRoot?.activeElement ?? null;
		let n = t ? this.shadowRoot?.activeElement : null;
		this._pickerFocused = n?.getAttribute("role") === "radio", super.update(e);
	}
	updated() {
		this._renderedStates = this.hass?.states;
		let e = this.renderRoot.querySelector(".picker");
		if (!e) return;
		let t = e.querySelector("[aria-checked=\"true\"]");
		this._focusChosen && t ? (this._focusChosen = !1, t.focus({ preventScroll: !0 })) : this._pickerFocused && !e.contains(this.renderRoot.activeElement) && e.querySelector("[tabindex=\"0\"]")?.focus({ preventScroll: !0 }), R(e), e !== this._picker && (this._picker = e, typeof ResizeObserver < "u" && (this._fit?.disconnect(), this._fit = new ResizeObserver(() => {
			R(e);
		}), this._fit.observe(e)), t && e.scrollWidth > e.clientWidth && (e.scrollLeft = t.offsetLeft - (e.clientWidth - t.offsetWidth) / 2));
	}
	async reload() {
		await this._load(!0);
	}
	async _load(e = !1) {
		let t = this.hass, n = this.cameraId;
		if (!t || n === void 0) return;
		let r = ++this._loadSeq;
		e || (this._device = void 0, this._error = void 0);
		try {
			let e = await c(t, n);
			if (r !== this._loadSeq) return;
			this._device = e, this._error = void 0, this._watched = C(e);
		} catch (e) {
			if (r !== this._loadSeq) return;
			this._error = o(e).message;
		}
	}
	_loadShown(e) {
		e !== "no-recordings" && (this._loadError = void 0, F[e]().catch((e) => {
			this._loadError = o(e).message;
		}));
	}
	_subscribeRegistry(e) {
		this._unsubRegistry = e.connection.subscribeEvents((e) => {
			let t = e.data?.entity_id;
			(!t || this._device?.connections.some((e) => e.entities.some((e) => e.entity_id === t))) && (clearTimeout(this._reloadTimer), this._reloadTimer = setTimeout(() => void this.reload(), I));
		}, "entity_registry_updated").catch(() => void 0);
	}
	choose(e) {
		e !== this.cameraId && (this._focusChosen = !0, u(this, {
			view: "playback",
			id: e
		}));
	}
	_onPickerKey(e) {
		let t = [...this.renderRoot.querySelectorAll("[role=\"radio\"]")], n = t.findIndex((e) => e === this.renderRoot.activeElement);
		if (n < 0) return;
		let r = t.length - 1, i = e.key === "ArrowRight" || e.key === "ArrowDown" ? n === r ? 0 : n + 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? n === 0 ? r : n - 1 : e.key === "Home" ? 0 : e.key === "End" ? r : void 0;
		i !== void 0 && (e.preventDefault(), t[i]?.focus());
	}
	_renderPicker(t) {
		let n = this.pickerCameras, i = n.some((e) => e.id === this.cameraId) ? this.cameraId : void 0, a = i ?? n[0]?.id;
		return e`<div
      class="picker"
      slot=${t ?? r}
      role="radiogroup"
      aria-label="Camera"
      @keydown=${(e) => {
			this._onPickerKey(e);
		}}
      @focusin=${(e) => {
			e.target.scrollIntoView({
				block: "nearest",
				inline: "nearest"
			});
		}}
    >
      ${n.map((t) => e`<button
          role="radio"
          class=${[t.id === i ? "chosen" : "", t.playable ? "" : "quiet"].filter(Boolean).join(" ")}
          aria-checked=${t.id === i ? "true" : "false"}
          tabindex=${t.id === a ? "0" : "-1"}
          aria-label=${t.number === void 0 ? t.name : `${String(t.number)} ${t.name}`}
          title=${t.name}
          @click=${() => {
			this.choose(t.id);
		}}
        >
          ${t.number === void 0 ? r : e`<span class="board-num" aria-hidden="true">${t.number}</span>`}
          <span class="name">${t.name}</span>
        </button>`)}
    </div>`;
	}
	_renderShown(t) {
		let n = t.node, r = m(t);
		if (r === "playback" && n.kind === "camera") return i(n.id, e`<rv-playback
          .hass=${this.hass}
          .deviceId=${n.id}
          .cameraName=${n.name ?? ""}
          .at=${this.at}
          .date=${this._date}
          .offline=${g(t)}
          .storage=${n.recordings?.storage ?? null}
          .recorder=${p(t)}
          .number=${this.cameras.find((e) => e.id === n.id)?.number}
          .ratio=${this.cameras.find((e) => e.id === n.id)?.ratio}
          >${this._renderPicker("picker")}</rv-playback
        >`);
		if (r === "no-recordings") {
			let r = v(t, _(t, this.hass?.states)), i = this.cameras.find((e) => e.id === n.id)?.ratio ?? 16 / 9;
			return e`<div class="page">
        <div class="board-head">${this._renderPicker()}</div>
        <div class="picture" style=${`--ratio: ${String(i)}`}>${r.board}</div>
        <div class="deck">${r.advice}</div>
      </div>`;
		}
		return r === "pictures" ? i(n.id, e`<rv-event-pictures
          .hass=${this.hass}
          .deviceId=${n.id}
          .cameraName=${n.name ?? ""}
          .number=${this.cameras.find((e) => e.id === n.id)?.number}
          .ratio=${this.cameras.find((e) => e.id === n.id)?.ratio}
          .at=${this.at}
          >${this._renderPicker("picker")}</rv-event-pictures
        >`) : e`<div class="board">${this._renderPicker()}</div>
      <div class="body"></div>`;
	}
	render() {
		let t = this._device;
		if (this.unknownCamera) return e`<p class="gone" role="status">This camera is no longer in Home Assistant.</p>
        <div class="board">${this._renderPicker()}</div>`;
		let n = t && !this._loadError ? this._renderShown(t) : void 0;
		if (n) return e`${n}`;
		let i = this.cameraId !== void 0 && !this._error && !this._loadError;
		return e`<div class="board">
        ${this._renderPicker()}
        ${i ? e`<div
              class="frame"
              role="status"
              style=${`--ratio: ${String(this.cameras.find((e) => e.id === this.cameraId)?.ratio ?? 16 / 9)}`}
            >
              <span>Loading…</span>
            </div>` : r}
      </div>
      <div class="body">
        ${this._error ? e`<div class="banner error" role="alert">Could not load the camera: ${this._error}</div>` : r}
        ${this._loadError ? e`<div class="banner error" role="alert">
              Could not load this tab: ${this._loadError}.
              <button
                @click=${() => {
			if (t) {
				let e = m(t);
				e && this._loadShown(e);
			}
		}}
              >
                Try again
              </button>
            </div>` : r}
      </div>`;
	}
	static styles = [
		a,
		s,
		d(":host"),
		j,
		n`
      /* Small text in Playback is the label size (the shared .small is 14 px). */
      .small {
        font-size: 13px;
        font-weight: 500;
      }
      :host {
        display: block;
        container-type: inline-size;
      }
      /* The board: the picker (and, while it loads, where the picture comes) on ink. */
      .board {
        padding: 14px 24px;
        background: var(--rv-board);
      }
      .board .frame {
        display: grid;
        place-items: center;
        /* As Playback's picture will be (layout.ts). */
        max-width: calc(var(--cap) * var(--ratio, 16 / 9));
        margin: 8px auto 0;
        aspect-ratio: var(--ratio, 16 / 9);
        color: var(--rv-on-board-muted);
        font-size: 15px;
      }
      .body {
        display: flex;
        flex-direction: column;
        gap: 14px;
        padding: 20px 24px 40px;
      }
      .body:empty {
        display: none;
      }
      .gone {
        margin: 0;
        padding: 14px 24px;
        font-size: 16px;
      }
      .loading {
        margin: 0;
      }
      /* One row: the cameras not chosen are their numbers when the names do not fit (fitPicker). */
      .picker {
        position: relative;
        display: flex;
        flex-wrap: nowrap;
        overflow-x: auto;
        scrollbar-width: none;
        gap: 8px;
        /* Room for a chip's focus ring (2 px at 2 px) inside the row, which may scroll and clip. */
        padding: 4px;
        margin: -4px;
      }
      .picker::-webkit-scrollbar {
        display: none;
      }
      .picker.collapse button:not(.chosen):has(.board-num) {
        width: 34px;
        padding: 0;
        justify-content: center;
      }
      .picker.collapse button:not(.chosen) .board-num + .name {
        display: none;
      }
      .picker button {
        flex: none;
        display: inline-flex;
        align-items: center;
        gap: 8px;
        min-height: 34px;
        padding: 0 14px 0 4px;
        border: 1px solid var(--rv-board-rule);
        border-radius: 0;
        background: transparent;
        color: var(--rv-on-board);
        font-family: var(--rv-font);
        font-size: 15px;
        font-weight: 500;
        white-space: nowrap;
      }
      .picker button {
        transition:
          background-color 0.15s,
          border-color 0.15s;
      }
      @media (hover: hover) {
        .picker button:hover:not(.chosen) {
          background: transparent;
          border-color: var(--rv-on-board-muted);
        }
      }
      @media (prefers-reduced-motion: reduce) {
        .picker button {
          transition: none;
        }
      }
      .picker button:focus-visible {
        outline: 2px solid var(--rv-on-board);
        outline-offset: 2px;
      }
      /* Chosen: the pressed rule, mirrored for ink. */
      .picker button.chosen {
        background: var(--rv-on-board);
        border-color: var(--rv-on-board);
        color: var(--rv-board);
      }
      .picker button.chosen .board-num {
        background: var(--rv-board);
        color: var(--rv-on-board);
      }
      /* Nothing to play here: quieter, but its number and name stay readable (4.5:1). */
      .picker button.quiet:not(.chosen) .board-num {
        opacity: 0.55;
      }
      .picker button.quiet:not(.chosen) .name {
        color: var(--rv-on-board-muted);
      }
      /* A camera off the board has no number: its name alone. */
      .picker button:not(:has(.board-num)) {
        padding-left: 14px;
      }
      /* The phone: one row that scrolls sideways; the cameras not chosen are their numbers. */
      @container (max-width: 600px) {
        .board {
          padding: 8px 14px 14px;
        }
        .gone {
          padding: 14px;
        }
        .body {
          padding: 14px 14px 40px;
        }
        .picker {
          scroll-snap-type: x proximity;
        }
        .picker button {
          min-height: 44px;
          scroll-snap-align: center;
        }
        .picker button:not(.chosen):has(.board-num) {
          width: 44px;
          padding: 0;
          justify-content: center;
        }
        .picker button:not(.chosen) .board-num + .name {
          display: none;
        }
      }
      /* A camera with nothing to play: its snapshot on the board, why over it as a tile says it. */
      .frame.empty-tab {
        position: relative;
        display: grid;
        place-items: center;
        aspect-ratio: var(--ratio, 16 / 9);
        overflow: hidden;
        background: var(--rv-board);
      }
      .empty-tab img {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        object-fit: contain;
      }
      .empty-tab .say {
        position: relative;
        display: flex;
        flex-direction: column;
        gap: 4px;
        max-width: calc(100% - 40px);
        padding: 8px 14px;
        /* Solid ink: its small line reads at 4.5:1 over any snapshot. */
        background: var(--rv-board);
        color: var(--rv-on-board);
        text-align: center;
      }
      .empty-tab h2 {
        margin: 0;
        font-family: var(--rv-font-cond);
        font-size: 17px;
        font-weight: 600;
      }
      .empty-tab .small {
        margin: 0;
        color: var(--rv-on-board-muted);
        font-size: 13px;
      }
      /* What to do: in the body's size, on the page's ground. */
      .advice {
        max-width: 64ch;
        margin: 0;
        font-size: 16px;
      }
      .loading {
        margin: 0;
      }
    `
	];
};
function R(e) {
	e.classList.remove("collapse"), e.classList.toggle("collapse", e.scrollWidth > e.clientWidth + 1);
}
customElements.get("rv-playback-view") || customElements.define("rv-playback-view", L);
//#endregion
export { L as RvPlaybackView, k as a, T as c, R as fitPicker, O as i, N as n, j as o, E as r, D as s, P as t };
