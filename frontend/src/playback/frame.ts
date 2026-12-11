import { css, html, type TemplateResult } from "lit";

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
 * .list), and an optional .foot.
 */
export const playbackFrameStyles = css`
      :host {
        display: block;
        container-type: inline-size;
        /* The deck under the picture (day line, timeline, transport): the
           picture is capped so that all of it is in the first screen. */
        --head: 58px;
        --deck: 236px;
        --cap: max(200px, calc(100vh - 64px - var(--head) - var(--deck)));
      }
      @supports (height: 100dvh) {
        :host {
          --cap: max(200px, calc(100dvh - 64px - var(--head) - var(--deck)));
        }
      }
      /* Small text in Playback is the label size (the shared .small is 14 px, off the scale here). */
      .small {
        font-size: 13px;
        font-weight: 500;
      }
      /* The board: the picker and the picture on ink, flush under the band. */
      .board-head {
        padding: 14px 24px 8px;
        background: var(--rv-board);
      }
      .picture {
        padding: 0 24px 14px;
        background: var(--rv-board);
      }
      .picture > * {
        max-width: calc(var(--cap) * 16 / 9);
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
      .events-head span {
        font-size: 15px;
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
         them, as tall as the window, the list scrolling under its head. */
      @container (min-width: 1040px) {
        .page {
          display: grid;
          grid-template-columns: minmax(0, 1fr) 380px;
          grid-template-rows: auto auto auto 1fr auto;
          grid-template-areas:
            "head events"
            "picture events"
            "deck events"
            ". events"
            "foot foot";
        }
        .board-head {
          grid-area: head;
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
          height: calc(100vh - 64px);
          padding: 14px 24px 0;
          border-top: none;
          overflow: hidden;
        }
        @supports (height: 100dvh) {
          .events {
            height: calc(100dvh - 64px);
          }
        }
        .events .list {
          flex: 1;
          min-height: 0;
          overflow-y: auto;
          overscroll-behavior: contain;
        }
      }
      /* The phone: the picture stays at the top while the events scroll under it. */
      @container (max-width: 600px) {
        .board-head {
          padding: 8px 14px;
        }
        .picture {
          position: sticky;
          top: 0;
          z-index: 3;
          padding: 0;
        }
        .picture > * {
          max-width: calc(40vh * 16 / 9);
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
      }
      @supports (height: 100svh) {
        @container (max-width: 600px) {
          .picture > * {
            max-width: calc(40svh * 16 / 9);
          }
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
