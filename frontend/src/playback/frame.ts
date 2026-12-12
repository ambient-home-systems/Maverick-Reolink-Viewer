import { css, html, type CSSResult, type TemplateResult } from "lit";

import { layoutVars } from "./layout";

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

/**
 * The events column's list scrolled under its head (two columns): a strong
 * rule under the head says so. A `@scroll` listener on `.list`.
 */
export function scrolledUnder(e: Event): void {
  const list = e.currentTarget as HTMLElement;
  list.closest(".events")?.classList.toggle("scrolled", list.scrollTop > 0);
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
 * Markup: .page > .board-head, .picture, .deck, section.events (.events-head,
 * .list), and an optional .foot. The picture's frame takes the camera's shape
 * (`--ratio` on the element in .picture, 16:9 until known), at most `--cap`
 * high (layout.ts). `deck` and `shortDeck` are the deck's fixed heights (the
 * recordings' by default); the one-column caps below come after them.
 */
export function playbackFrame(deck?: number, shortDeck?: number): CSSResult[] {
  return [layoutVars(".page", deck, shortDeck), frameCss];
}

const frameCss = css`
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
`;

export const playbackFrameStyles = playbackFrame();
