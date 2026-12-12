import { css, unsafeCSS, type CSSResult } from "lit";

/**
 * The Playback page's proportions, known in CSS (nothing measured): the
 * picture's height cap and the events column's width depend only on the
 * layout, never on a banner, the calendar or a failed start.
 *
 * Two columns (a container of 1040 px or more): the band, the picker's one
 * row (`HEAD`), the picture and its 14 px foot, and the deck (`DECK`) fill
 * the window exactly. The events column takes what a 16:9 picture at the cap
 * leaves (380 to 520 px), so the picture is flush with the picker and the
 * deck. A short window (760 px high or less) moves the day line into the
 * transport row and uses the compact strip: a smaller deck, and a floor
 * under the picture so that it leads.
 *
 * One column: the picture is sticky, at most 40% of the window high; on a
 * phone held sideways (480 px high or less) the window's height.
 */
export const BAND_PX = 64;
/** The picker's row: 14 above, 34 chips, 8 below; in a short window 8, 34, 8. */
export const HEAD_PX = 56;
export const SHORT_HEAD_PX = 50;
/** On a phone: 8, 44, 8. */
export const PHONE_HEAD_PX = 60;
/** The deck: 14 + day line 40 + 8 + strip 96 + 8 + transport 40 + 20. */
export const DECK_PX = 226;
/** Short: 8 + compact strip 88 + 8 + transport 40 + 14. */
export const SHORT_DECK_PX = 158;
/** The picture's own foot (ink under it). */
export const PICTURE_FOOT_PX = 14;
/** At this height or less (two columns), the short layout. */
export const SHORT_MAX_HEIGHT = 760;
/** At this height or less (one column: a phone held sideways), the picture fills the window's height. */
export const LANDSCAPE_MAX_HEIGHT = 480;
/** The events column's narrowest and widest. */
export const EVENTS_MIN_PX = 380;
export const EVENTS_MAX_PX = 520;

const px = (n: number) => unsafeCSS(`${String(n)}px`);

/**
 * The variables of the two-column layout on `selector`: `--head`, `--deck`,
 * `--cap` (the picture's height cap) and `--col` (the events column's width).
 * `100cqw` is the nearest container's width: the page's host, or the panel.
 */
export function layoutVars(selector: string, deck = DECK_PX, shortDeck = SHORT_DECK_PX): CSSResult {
  const at = unsafeCSS(selector);
  const fixed = px(BAND_PX + PICTURE_FOOT_PX);
  return css`
    ${at} {
      --head: ${px(HEAD_PX)};
      --deck: ${px(deck)};
      --cap: max(200px, calc(100vh - ${fixed} - var(--head) - var(--deck)));
      --col: clamp(${px(EVENTS_MIN_PX)}, calc(100cqw - var(--cap) * 16 / 9 - 48px), ${px(EVENTS_MAX_PX)});
    }
    @supports (height: 100dvh) {
      ${at} {
        --cap: max(200px, calc(100dvh - ${fixed} - var(--head) - var(--deck)));
      }
    }
    @media (max-height: ${px(SHORT_MAX_HEIGHT)}) {
      ${at} {
        --head: ${px(SHORT_HEAD_PX)};
        --deck: ${px(shortDeck)};
        --cap: max(240px, 42vh, calc(100vh - ${fixed} - var(--head) - var(--deck)));
      }
      @supports (height: 100dvh) {
        ${at} {
          --cap: max(240px, 42dvh, calc(100dvh - ${fixed} - var(--head) - var(--deck)));
        }
      }
    }
    /* The phone: the picker's chips a finger's size. */
    @container (max-width: 600px) {
      ${at} {
        --head: ${px(PHONE_HEAD_PX)};
      }
    }
  `;
}
