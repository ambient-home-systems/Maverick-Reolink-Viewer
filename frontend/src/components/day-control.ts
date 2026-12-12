import { css, html, nothing, type TemplateResult } from "lit";

import { icon } from "../icons";

/**
 * The day control of the Events and Playback tabs: the day before, the day
 * (which discloses a calendar), the day after, and "Today" when another day
 * is shown. Each tab keeps its calendar where it wants it; this is the row.
 */
export interface DayControlOptions {
  /** The day shown (YYYY-MM-DD). */
  date: string;
  /** Today, in Home Assistant's time zone (YYYY-MM-DD). */
  today: string;
  /** The calendar is open. */
  open: boolean;
  /** Show this day (never after today). */
  go: (date: string) => void;
  /** Open or close the calendar. */
  toggle: () => void;
}

export function dayControl(o: DayControlOptions): TemplateResult {
  const today = o.date >= o.today;
  return html`<div class="day-nav" role="group" aria-label="Day">
    <button
      class="step"
      aria-label="The day before"
      title="The day before"
      @click=${() => {
        o.go(shiftDay(o.date, -1));
      }}
    >
      ${icon("chevronBack")}
    </button>
    <button
      class="pick"
      aria-expanded=${o.open ? "true" : "false"}
      aria-label="${today ? "Today, " : ""}${dayLabel(o.date)}: pick a day"
      @click=${o.toggle}
    >
      ${today ? "Today" : shortDay(o.date)}${icon("chevronDown")}
    </button>
    <button
      class="step"
      aria-label="The day after"
      title="The day after"
      ?disabled=${today}
      @click=${() => {
        const next = shiftDay(o.date, 1);
        o.go(next > o.today ? o.today : next);
      }}
    >
      ${icon("chevron")}
    </button>
    ${today
      ? nothing
      : html`<button
          class="text"
          @click=${() => {
            o.go(o.today);
          }}
        >
          Today
        </button>`}
  </div>`;
}

export const dayControlStyles = css`
  .day-nav {
    display: flex;
    align-items: center;
    gap: 4px;
  }
  .day-nav .step {
    width: 36px;
    padding: 0;
    display: grid;
    place-items: center;
  }
  .day-nav .pick {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    padding: 4px 8px 4px 14px;
    font-family: var(--rv-font-cond);
    font-size: 17px;
    font-weight: 600;
    font-variant-numeric: tabular-nums;
  }
  .day-nav .pick svg {
    width: 18px;
    height: 18px;
  }
  .day-nav .pick[aria-expanded="true"] svg {
    transform: rotate(180deg);
  }
  @container (max-width: 600px) {
    .day-nav .step {
      width: 44px;
      min-height: 44px;
    }
    .day-nav .pick,
    .day-nav .text {
      min-height: 44px;
    }
  }
`;

/** The day `delta` days from `date` (calendar dates: no time zone shift). */
export function shiftDay(date: string, delta: number): string {
  const [y, m, d] = date.split("-").map(Number);
  if (!y || !m || !d) return date;
  return new Date(Date.UTC(y, m - 1, d + delta)).toISOString().slice(0, 10);
}

// Each page render shows the day: one formatter each, not one per render.
const LONG_DAY = new Intl.DateTimeFormat(undefined, {
  weekday: "long",
  day: "numeric",
  month: "long",
  timeZone: "UTC",
});
const SHORT_DAY = new Intl.DateTimeFormat(undefined, {
  weekday: "short",
  day: "numeric",
  month: "short",
  timeZone: "UTC",
});

/** "Tuesday 27 October" (a calendar date, not a time: no time zone shift). */
export function dayLabel(date: string): string {
  return LONG_DAY.format(new Date(`${date}T00:00:00Z`));
}

/** "Tue 27 Oct". */
export function shortDay(date: string): string {
  return SHORT_DAY.format(new Date(`${date}T00:00:00Z`));
}

/** "Today", "Yesterday", else "Tuesday 27 October". */
export function dayTitle(date: string, today: string): string {
  if (date === today) return "Today";
  if (date === shiftDay(today, -1)) return "Yesterday";
  return dayLabel(date);
}
