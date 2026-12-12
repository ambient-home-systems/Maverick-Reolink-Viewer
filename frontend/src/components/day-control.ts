import { css, html, nothing, type TemplateResult } from "lit";

import { icon } from "../icons";

/**
 * The day control of the Events and Playback tabs: the day before, the day
 * (which discloses a calendar), the day after, and "Today" when another day
 * is shown. The calendar is a panel under the day when given (`panel`, as on
 * Playback: the page ground, a strong rule, a dialog's shadow; see
 * `dismissPanel`), else the tab shows it where it wants (Events: inline).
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
  /** The calendar, shown as a panel under the day while open. */
  panel?: TemplateResult | undefined;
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
      ${today
        ? "Today"
        : html`<span class="long">${shortDay(o.date)}</span><span class="short">${tinyDay(o.date)}</span>`}${icon(
        "chevronDown",
      )}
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
    ${o.panel && o.open ? html`<div class="day-panel" role="dialog" aria-label="Pick a day">${o.panel}</div>` : nothing}
  </div>`;
}

/**
 * A page's calendar panel: as it opens, the keyboard goes to the calendar's
 * day and a press outside or Escape closes it (`dismissPanel`); closed by
 * Escape or a day picked (`focusDay`), the keyboard goes back to the day.
 */
export class CalendarPanel {
  /** The next close puts the keyboard back on the day. */
  focusDay = false;
  private _stop: (() => void) | undefined;

  /** After a render that opened or closed the panel; `control` is the day control (.day-nav). */
  follow(control: HTMLElement | null, open: boolean, close: () => void): void {
    this.stop();
    if (!control) return;
    if (open) {
      this._stop = dismissPanel(control, (focusDay) => {
        this.focusDay = focusDay;
        close();
      });
      const calendar = control.querySelector("rv-calendar");
      void calendar?.updateComplete.then(() => {
        calendar.renderRoot.querySelector<HTMLElement>('button[tabindex="0"]')?.focus();
      });
      return;
    }
    if (this.focusDay) control.querySelector<HTMLElement>(".pick")?.focus();
    this.focusDay = false;
  }

  stop(): void {
    this._stop?.();
    this._stop = undefined;
  }
}

/**
 * While a calendar panel is open: a press outside the day control closes it,
 * and Escape closes it and puts the keyboard back on the day. Returns what
 * stops listening.
 */
export function dismissPanel(control: HTMLElement, close: (focusDay: boolean) => void): () => void {
  const press = (e: PointerEvent): void => {
    if (!e.composedPath().includes(control)) close(false);
  };
  const key = (e: KeyboardEvent): void => {
    if (e.key !== "Escape") return;
    e.preventDefault();
    e.stopPropagation();
    close(true);
  };
  document.addEventListener("pointerdown", press, true);
  control.addEventListener("keydown", key);
  return () => {
    document.removeEventListener("pointerdown", press, true);
    control.removeEventListener("keydown", key);
  };
}

export const dayControlStyles = css`
  .day-nav {
    position: relative;
    display: flex;
    align-items: center;
    gap: 4px;
    white-space: nowrap;
  }
  .day-nav .short {
    display: none;
  }
  /* The calendar as a panel: under the day (over the page above it where the
     page puts it there, as Playback does when wide). */
  .day-panel {
    position: absolute;
    top: calc(100% + 4px);
    left: 0;
    z-index: 6;
    box-sizing: border-box;
    width: 340px;
    max-width: calc(100cqw - 28px);
    padding: 14px;
    background: var(--rv-ground);
    border: 1px solid var(--rv-rule-strong);
    box-shadow: var(--rv-elevation);
    white-space: normal;
  }
  /* The deck's one control height: 40 px, 44 when narrow. */
  .day-nav button {
    box-sizing: border-box;
    min-height: 0;
    height: 40px;
  }
  .day-nav .step {
    width: 40px;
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
    .day-nav button {
      height: 44px;
    }
    /* Another day on a phone: "Mon 26", so "Today" and the clock stay on the line. */
    .day-nav .long {
      display: none;
    }
    .day-nav .short {
      display: inline;
    }
    .day-nav .step {
      width: 44px;
    }
    /* Less air in the day and "Today": the line holds them and the clock at 320 px. */
    .day-nav .pick {
      gap: 4px;
      padding: 0 4px 0 8px;
    }
    .day-nav .text {
      padding: 0 6px;
    }
  }
  /* The smallest phones (360 px or less): the day without its chevron (still a button that opens the calendar). */
  @container (max-width: 360px) {
    .day-nav .pick svg {
      display: none;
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

const TINY_DAY = new Intl.DateTimeFormat(undefined, { weekday: "short", day: "numeric", timeZone: "UTC" });

/** "Tue 27": the weekday, then the day (in every language's own words for them). */
export function tinyDay(date: string): string {
  const parts = TINY_DAY.formatToParts(new Date(`${date}T00:00:00Z`));
  const part = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  return `${part("weekday")} ${part("day")}`;
}

/** "Today", "Yesterday", else "Tuesday 27 October". */
export function dayTitle(date: string, today: string): string {
  if (date === today) return "Today";
  if (date === shiftDay(today, -1)) return "Yesterday";
  return dayLabel(date);
}
