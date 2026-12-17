import { css, html, unsafeCSS, type CSSResult, type TemplateResult } from "lit";

import { BAND_PX, LANDSCAPE_BAND_PX, LANDSCAPE_SIDE_PX, ONE_COLUMN, PICTURE_FOOT_PX, TWO_COLUMNS, layoutVars } from "./layout";

/**
 * Keep the events column (beside the board, when wide) as tall as what the
 * window shows of the page: under the band at the top of the page, the whole
 * window once the band has scrolled away. Sets `--events-h` on the host as
 * the page scrolls (any scroller: Home Assistant's or the window) and as the
 * window changes. Returns what stops it.
 */
export function followWindow(host: HTMLElement): () => void {
  let frame = 0;
  const measure = (): void => {
    frame = 0;
    const top = host.getBoundingClientRect().top;
    const height = Math.max(0, Math.round(window.innerHeight - Math.max(0, top)));
    host.style.setProperty("--events-h", `${String(height)}px`);
  };
  const soon = (): void => {
    if (!frame) frame = requestAnimationFrame(measure);
  };
  measure();
  window.addEventListener("scroll", soon, { capture: true, passive: true });
  window.addEventListener("resize", soon, { passive: true });
  return () => {
    cancelAnimationFrame(frame);
    window.removeEventListener("scroll", soon, { capture: true });
    window.removeEventListener("resize", soon);
  };
}

/** How far a cut row's fade reaches in. */
export const FADE_PX = 40;

/** A row that scrolls sideways fades at its end while some of it is past there, and at its start once scrolled. */
export function fadeCut(row: HTMLElement): void {
  row.classList.toggle("cut", row.scrollLeft + row.clientWidth < row.scrollWidth - 1);
  row.classList.toggle("cut-start", row.scrollLeft > 1);
}

/**
 * The events column's list scrolled under its head (two columns): a strong
 * rule under the head says so. A `@scroll` listener on `.list`.
 */
export function scrolledUnder(e: Event): void {
  const list = e.currentTarget as HTMLElement;
  list.closest(".events")?.classList.toggle("scrolled", list.scrollTop > 0);
}

/**
 * Bring `el` wholly into view inside `row` (a row that scrolls sideways), its
 * focus ring too (`ring`, round its box), clear of a fade at a cut edge
 * (`fade`): the row alone scrolls, never the page, and by no more than it needs.
 */
export function scrollIntoRow(row: HTMLElement, el: HTMLElement, ring = 4, fade = 0): void {
  const r = el.getBoundingClientRect();
  const s = row.getBoundingClientRect();
  const before = r.left - ring - (row.scrollLeft > 0 ? fade : 0) - s.left;
  const after = r.right + ring + fade - s.right;
  if (before < 0) row.scrollLeft += before;
  else if (after > 0) row.scrollLeft += Math.min(after, row.scrollWidth - row.clientWidth - row.scrollLeft);
}

/**
 * An event picked further down the page: its picture into view, where the
 * picture does not stay in view by itself (a phone held sideways, too short
 * for it to stay at the top).
 */
export function showPicture(root: ParentNode): void {
  const picture = root.querySelector<HTMLElement>(".picture");
  if (!picture) return;
  const r = picture.getBoundingClientRect();
  if (r.top >= 0 && r.bottom <= window.innerHeight) return;
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  picture.scrollIntoView({ block: "nearest", behavior: still ? "auto" : "smooth" });
}

/** A day being read: five ruled rows in place of its events. */
export function placeholderRows(): TemplateResult {
  return html`<ol class="placeholder" aria-hidden="true">
    ${[0, 1, 2, 3, 4].map(() => html`<li><span class="t"></span><span class="ev"></span><span class="thumb"></span></li>`)}
  </ol>`;
}

/**
 * The frame of the Playback tab, shared by both of its pages (the recordings,
 * and the pictures of a camera's events where its recordings cannot be
 * played): the board (the picker, then the picture on ink, flush under the
 * band), the deck under it, and the day's events, beside them when wide.
 * Markup: .page > .board-head, .picture, .side > (.deck, .column >
 * (.notices, section.events > (.events-head, .list)), and an optional .foot). The picture's frame takes the camera's shape
 * (`--ratio` on the element in .picture, 16:9 until known), at most `--cap`
 * high (layout.ts). `deck` and `shortDeck` are the deck's fixed heights (the
 * recordings' by default); the one-column caps below come after them.
 */
export function playbackFrame(deck?: number, shortDeck?: number): CSSResult[] {
  return [layoutVars(".page", deck, shortDeck), frameCss];
}

const frameCss = css`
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
      @container ${TWO_COLUMNS} {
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
          min-height: calc(var(--cap) + ${unsafeCSS(PICTURE_FOOT_PX)}px);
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
      @container ${ONE_COLUMN} {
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
      @container (min-width: 600px) and ${ONE_COLUMN} {
        .page {
          --cap: 50vh;
        }
      }
      @supports (height: 100svh) {
        @container ${ONE_COLUMN} {
          .page {
            --cap: 40svh;
          }
        }
        @container (min-width: 600px) and ${ONE_COLUMN} {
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
            grid-template-columns: minmax(0, 1fr) ${unsafeCSS(LANDSCAPE_SIDE_PX)}px;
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
        --band: ${unsafeCSS(BAND_PX)}px;
      }
      @media (max-width: 870px) {
        .page {
          --band: ${unsafeCSS(LANDSCAPE_BAND_PX)}px;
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
`;

export const playbackFrameStyles = playbackFrame();
