import { i as e, n as t, o as n, r, s as i, t as a } from "./lit-xoJTt6H1.js";
import { A as o, D as s, Gt as c, mt as l } from "./live-CMDFXq7D.js";
import { C as u, a as d, ht as f, i as p, o as m, v as h, w as g } from "./home-Bt7ZCgs6.js";
import { a as _, c as v, d as y, i as b, l as x, n as S, o as C, r as w, s as T, t as E, u as D } from "./source-CT6v4wre.js";
//#region \0rolldown/runtime.js
var O = Object.defineProperty, k = (e, t) => {
	let n = {};
	for (var r in e) O(n, r, {
		get: e[r],
		enumerable: !0
	});
	return t || O(n, Symbol.toStringTag, { value: "Module" }), n;
};
//#endregion
//#region src/playback/frame.ts
function A(e) {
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
function j(e) {
	e.classList.toggle("cut", e.scrollLeft + e.clientWidth < e.scrollWidth - 1), e.classList.toggle("cut-start", e.scrollLeft > 1);
}
function M(e) {
	let t = e.currentTarget;
	t.closest(".events")?.classList.toggle("scrolled", t.scrollTop > 0);
}
function N(e, t, n = 4, r = 0) {
	let i = t.getBoundingClientRect(), a = e.getBoundingClientRect(), o = i.left - n - (e.scrollLeft > 0 ? r : 0) - a.left, s = i.right + n + r - a.right;
	o < 0 ? e.scrollLeft += o : s > 0 && (e.scrollLeft += Math.min(s, e.scrollWidth - e.clientWidth - e.scrollLeft));
}
function P(e) {
	let t = e.querySelector(".picture");
	if (!t) return;
	let n = t.getBoundingClientRect();
	if (n.top >= 0 && n.bottom <= window.innerHeight) return;
	let r = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
	t.scrollIntoView({
		block: "nearest",
		behavior: r ? "auto" : "smooth"
	});
}
function F() {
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
function I(e, t) {
	return [m(".page", e, t), L];
}
var L = n`
      /* The page's own container (named: the transport is a container too, nearer its menu). */
      :host {
        display: block;
        container: rv-page / inline-size;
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
      /* A board the page's full width: nothing beside it, so no hairline at its right. */
      .page.full .board-head {
        box-shadow: none;
      }
      .page.full .picture {
        box-shadow: inset 0 -1px var(--rv-board-edge);
      }
      /* The frame in the camera's shape, as high as the cap allows, centred. */
      .picture > * {
        max-width: calc(var(--cap) * var(--ratio, 16 / 9));
        margin: 0 auto;
      }
      /* The deck and the events: in the page's flow (one column, or the grid
         of two), except on a phone held sideways, where they are its column. */
      .side {
        display: contents;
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
      /* Notices (the storage warning first, then a problem): first in the
         deck in one column; at the head of the events column in two, so they
         never move the transport. */
      .notices {
        display: flex;
        flex-direction: column;
        gap: 8px;
        padding: 14px 24px 0;
      }
      .notices:empty {
        display: none;
      }
      /* One column: the page's parts in this order (the notices before the deck). */
      .page {
        display: flex;
        flex-direction: column;
      }
      .board-head {
        order: 1;
      }
      .picture {
        order: 2;
      }
      .notices {
        order: 3;
      }
      .deck {
        order: 4;
      }
      .events {
        order: 5;
      }
      .foot {
        order: 6;
      }
      /* The events column: the notices and the day's events (two columns). */
      .column {
        display: contents;
      }
      /* The administrator's details: opened from a quiet link after the last
         event, shown under the deck (two columns) or at the page's end. */
      .foot {
        padding: 14px 24px 40px;
      }
      .foot:empty {
        display: none;
      }
      .debug-toggle {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        margin: 14px 0 20px;
        font-size: 13px;
        font-weight: 500;
      }
      .debug-toggle svg {
        width: 16px;
        height: 16px;
      }
      .debug-toggle[aria-expanded="true"] svg {
        transform: rotate(180deg);
      }
      /* Two columns: the board and the deck on the left; the day's events
         beside them, as tall as the window, the list scrolling under its
         head. The split follows a 16:9 picture at the cap (--col), whatever
         the camera; the board is as high as the cap whatever the camera's
         shape, the frame in its middle, so the deck never moves. */
      @container ${d} {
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
        /* Nothing beside the board (no recordings, an unknown address): the board the page's width. */
        .page.full {
          grid-template-columns: minmax(0, 1fr);
          grid-template-areas:
            "head"
            "picture"
            "deck"
            "foot";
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
          box-sizing: border-box;
          min-height: calc(var(--cap) + ${i(14)}px);
          display: grid;
          align-content: center;
        }
        .picture > * {
          width: 100%;
        }
        .deck {
          grid-area: deck;
        }
        .foot {
          grid-area: foot;
        }
        .column {
          grid-area: events;
          position: sticky;
          top: 0;
          align-self: start;
          box-sizing: border-box;
          display: flex;
          flex-direction: column;
          min-width: 0;
          /* What the window shows of the page (followWindow): under the
             band at first, the whole window once it has scrolled away. */
          height: var(--events-h, calc(100vh - 64px));
          overflow: hidden;
        }
        .events {
          flex: 1;
          min-height: 0;
          padding: 14px 24px 0;
          border-top: none;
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
      /* One column (a phone, a tablet, a narrow panel): the picture stays at
         the top while the deck and the events scroll under it, so an event
         picked in the list plays in view; at most 40% of the window high,
         50% from 600 px wide (a tablet upright, a small window). */
      @container ${p} {
        .page {
          --cap: 40vh;
        }
        .picture {
          position: sticky;
          top: 0;
          z-index: 3;
        }
        /* No hairlines: nothing is beside the board, and the frame sits on
           its foot, so a line there would show only as stubs beside a frame
           narrower than the board (a doorbell's, a 4:3 camera's). */
        .board-head {
          box-shadow: none;
        }
        .picture,
        .page.full .picture {
          box-shadow: none;
        }
      }
      @container (min-width: 600px) and ${p} {
        .page {
          --cap: 50vh;
        }
      }
      @supports (height: 100svh) {
        @container ${p} {
          .page {
            --cap: 40svh;
          }
        }
        @container (min-width: 600px) and ${p} {
          .page {
            --cap: 50svh;
          }
        }
      }
      /* A phone held sideways, too narrow for two columns: the picture in
         the flow, not held at the top (it would fill the window), at most
         60% of the window high; an event picked brings it into view. */
      @media (max-height: 480px) {
        @container (max-width: 639px) {
          .page {
            --cap: 60vh;
          }
          .picture {
            position: static;
          }
        }
        @supports (height: 100dvh) {
          @container (max-width: 639px) {
            .page {
              --cap: 60dvh;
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
        .notices {
          padding: 14px 14px 0;
        }
        .foot {
          padding: 14px 14px 40px;
        }
        .deck rv-calendar {
          --rv-calendar-target: 44px;
        }
        /* A banner's "Try again": a full-width button a finger's size (its row's first). */
        .problem .retry {
          flex: 1 0 100%;
          min-height: 44px;
        }
      }
      /* A phone held sideways (480 px high or less, 640 px wide or more): two
         columns. The board on the left, held at the top as tall as the
         window, the picture as large as the window less the picker allows;
         on the right a 340 px column, the deck and the events as a phone
         held upright shows them (it is their container), scrolling with the
         page. */
      @media (max-height: 480px) {
        @container (min-width: 640px) {
          .page {
            --cap: calc(100vh - var(--band) - var(--head) - 8px);
            display: grid;
            grid-template-columns: minmax(0, 1fr) ${i(340)}px;
            grid-template-rows: auto 1fr;
            grid-template-areas:
              "head side"
              "picture side";
          }
          .board-head {
            grid-area: head;
            position: sticky;
            top: 0;
            z-index: 3;
            padding: 8px;
            /* The column beside it: its hairline back. */
            box-shadow: inset -1px 0 var(--rv-board-edge);
          }
          .picture {
            grid-area: picture;
            position: sticky;
            top: var(--head);
            z-index: 3;
            align-self: start;
            box-sizing: border-box;
            /* What the window shows under the picker (followWindow): the frame in the middle. */
            height: calc(var(--events-h, 100vh) - var(--head));
            min-height: 0;
            display: grid;
            align-content: center;
            padding: 0 8px 8px;
            box-shadow:
              inset -1px 0 var(--rv-board-edge),
              inset 0 -1px var(--rv-board-edge);
          }
          .picture > * {
            width: 100%;
          }
          /* Nothing beside the board (no recordings, an unknown address): one column. */
          .page.full {
            grid-template-columns: minmax(0, 1fr);
            grid-template-areas:
              "head"
              "picture";
          }
          .side {
            grid-area: side;
            display: flex;
            flex-direction: column;
            min-width: 0;
            container: side / inline-size;
          }
        }
        @supports (height: 100dvh) {
          @container (min-width: 640px) {
            .page {
              --cap: calc(100dvh - var(--band) - var(--head) - 8px);
            }
          }
        }
      }
      /* In that column, a little tighter than upright, so the first event shows under the transport. */
      @container side (min-width: 0px) {
        .deck {
          padding-block: 8px;
        }
        .events {
          padding-top: 8px;
        }
      }
      /* The panel's band over the page: one 56 px row where Home Assistant
         calls the window narrow (870 px or less), else 64 px. */
      .page {
        --band: ${i(64)}px;
      }
      @media (max-width: 870px) {
        .page {
          --band: ${i(56)}px;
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
`, R = I(), z = /* @__PURE__ */ k({
	RvPlaybackView: () => H,
	fitPicker: () => U
}), B = {
	playback: () => import("./playback-CfcvN35V.js").then((e) => e.t),
	pictures: () => import("./event-pictures-CvAkjD8u.js")
}, V = 1e3, H = class extends t {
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
		super(), this.cameras = [], this.addEventListener(h, (e) => {
			this._date = e.detail.date;
		});
	}
	_onDigit = (e) => {
		if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || !/^[1-9]$/.test(e.key) || f(e) || this.renderRoot.querySelector("rv-playback")?.fullScreen) return;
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
		return w(this.devices?.cameras ?? [], this.cameras);
	}
	get unknownCamera() {
		return this.cameraId !== void 0 && this.devices !== void 0 && !this.devices.cameras.some((e) => e.id === this.cameraId);
	}
	shouldUpdate(e) {
		return e.size === 1 && e.has("hass") && this._renderedStates !== void 0 ? y(this._renderedStates, this.hass?.states, this._watched) : !0;
	}
	willUpdate(e) {
		if (this.cameraId === void 0 && this.devices) {
			let e = E(this.pickerCameras, T());
			e && g(this, {
				view: "playback",
				id: e
			});
		}
		if (e.has("cameraId") ? (this._device = void 0, this._error = void 0, this._watched = [], this.cameraId !== void 0 && this.hass && this._load()) : e.has("hass") && this.hass && this.cameraId !== void 0 && !this._device && !this._error && this._load(), e.has("hass") && this.hass && this.isConnected && !this._unsubRegistry && this._subscribeRegistry(this.hass), e.has("_device") && this._device) {
			let e = v(this._device);
			e && this._loadShown(e), e === "playback" && this.cameraId && C(this.cameraId);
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
		if (this._focusChosen && t) this._focusChosen = !1, this._focusChip(t);
		else if (this._pickerFocused && !e.contains(this.renderRoot.activeElement)) {
			let t = e.querySelector("[tabindex=\"0\"]");
			t && this._focusChip(t);
		}
		this._fitPicker(e), e !== this._picker && (this._picker = e, typeof ResizeObserver < "u" && (this._fit?.disconnect(), this._fit = new ResizeObserver(() => {
			this._fitPicker(e);
		}), this._fit.observe(e)), t && e.scrollWidth > e.clientWidth && (e.scrollLeft = t.offsetLeft - (e.clientWidth - t.offsetWidth) / 2));
	}
	_fitPicker(e) {
		this.clientWidth <= 600 ? (e.classList.remove("collapse", "two"), this.style.removeProperty("--picker-row"), j(e)) : (U(e, window.innerHeight > 760, (e) => {
			e ? this.style.setProperty("--picker-row", "42px") : this.style.removeProperty("--picker-row");
		}), j(e));
	}
	_focusChip(e) {
		e.focus({ preventScroll: !0 });
		let t = this.renderRoot;
		if (t.activeElement === e) return;
		let n = e.closest(".picker")?.parentElement;
		n?.localName.includes("-") && customElements.whenDefined(n.localName).then(() => n.updateComplete).then(() => {
			let n = this.ownerDocument.activeElement, r = n !== null && n !== this.ownerDocument.body && t.activeElement === null && !n.contains(this);
			e.isConnected && !r && e.focus({ preventScroll: !0 });
		});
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
			let e = await l(t, n);
			if (r !== this._loadSeq) return;
			this._device = e, this._error = void 0, this._watched = D(e);
		} catch (e) {
			if (r !== this._loadSeq) return;
			this._error = c(e).message;
		}
	}
	_loadShown(e) {
		e !== "no-recordings" && (this._loadError = void 0, B[e]().catch((e) => {
			this._loadError = c(e).message;
		}));
	}
	_subscribeRegistry(e) {
		this._unsubRegistry = e.connection.subscribeEvents((e) => {
			let t = e.data?.entity_id;
			(!t || this._device?.connections.some((e) => e.entities.some((e) => e.entity_id === t))) && (clearTimeout(this._reloadTimer), this._reloadTimer = setTimeout(() => void this.reload(), V));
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
			let t = e.currentTarget;
			t.scrollWidth > t.clientWidth && N(t, e.target, 4, 40);
		}}
      @scroll=${(e) => {
			j(e.currentTarget);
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
		let n = t.node, r = v(t);
		if (r === "playback" && n.kind === "camera") return a(n.id, e`<rv-playback
          .hass=${this.hass}
          .deviceId=${n.id}
          .cameraName=${n.name ?? ""}
          .at=${this.at}
          .date=${this._date}
          .offline=${b(t)}
          .storage=${n.recordings?.storage ?? null}
          .recorder=${_(t)}
          .number=${this.cameras.find((e) => e.id === n.id)?.number}
          .ratio=${this.cameras.find((e) => e.id === n.id)?.ratio}
          >${this._renderPicker("picker")}</rv-playback
        >`);
		if (r === "no-recordings") {
			let r = S(t, x(t, this.hass?.states)), i = this.cameras.find((e) => e.id === n.id)?.ratio ?? 16 / 9;
			return e`<div class="page full">
        <div class="board-head">${this._renderPicker()}</div>
        <div class="picture" style=${`--ratio: ${String(i)}`}>${r.board}</div>
        <div class="deck">${r.advice}</div>
      </div>`;
		}
		return r === "pictures" ? a(n.id, e`<rv-event-pictures
          .hass=${this.hass}
          .deviceId=${n.id}
          .cameraName=${n.name ?? ""}
          .ratio=${this.cameras.find((e) => e.id === n.id)?.ratio}
          .at=${this.at}
          >${this._renderPicker("picker")}</rv-event-pictures
        >`) : e`<div class="board">${this._renderPicker()}</div>
      <div class="body"></div>`;
	}
	render() {
		let t = this._device;
		if (this.unknownCamera) return e`<div class="page full">
        <div class="board-head">${this._renderPicker()}</div>
        <div class="picture">
          <div class="frame empty-tab">
            <div class="say" role="status">
              <h2>This camera is no longer in Home Assistant.</h2>
              <p class="small">Pick a camera above.</p>
            </div>
          </div>
        </div>
      </div>`;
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
				let e = v(t);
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
		o,
		s,
		m(":host"),
		R,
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
      .loading {
        margin: 0;
      }
      /* The names in one row, else in two, else the cameras not chosen are their numbers (fitPicker). */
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
      .picker.cut {
        mask-image: linear-gradient(to right, var(--rv-text) calc(100% - 40px), transparent);
      }
      .picker.cut-start {
        mask-image: linear-gradient(to right, transparent, var(--rv-text) 40px);
      }
      .picker.cut.cut-start {
        mask-image: linear-gradient(to right, transparent, var(--rv-text) 40px, var(--rv-text) calc(100% - 40px), transparent);
      }
      .picker::-webkit-scrollbar {
        display: none;
      }
      .picker.two {
        flex-wrap: wrap;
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
      /* The phone: one row that scrolls sideways, each chip a finger high. */
      @container (max-width: 600px) {
        .board {
          padding: 8px 14px 14px;
        }
        .body {
          padding: 14px 14px 40px;
        }
        .picker button {
          min-height: 44px;
        }
        .picker button:has(.board-num) {
          padding-left: 9px;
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
        font-size: 15px;
      }
    `
	];
};
function U(e, t = !1, n = () => void 0) {
	if (e.classList.remove("collapse", "two"), n(!1), !(e.scrollWidth <= e.clientWidth + 1)) {
		if (t) {
			if (n(!0), e.classList.add("two"), new Set([...e.children].map((e) => e.offsetTop)).size <= 2) return;
			e.classList.remove("two"), n(!1);
		}
		e.classList.add("collapse");
	}
}
customElements.get("rv-playback-view") || customElements.define("rv-playback-view", H);
//#endregion
export { H as RvPlaybackView, I as a, M as c, U as fitPicker, F as i, P as l, j as n, R as o, A as r, N as s, z as t, k as u };
