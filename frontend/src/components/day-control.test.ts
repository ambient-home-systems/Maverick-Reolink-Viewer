import { html, render } from "lit";
import { describe, expect, it, vi } from "vitest";

import { CalendarPanel, dayControl, dayLabel, dayTitle, dismissPanel, shiftDay, shortDay, tinyDay } from "./day-control";

function mount(date: string, today: string, open = false) {
  const go = vi.fn<(date: string) => void>();
  const toggle = vi.fn<() => void>();
  const host = document.createElement("div");
  render(html`${dayControl({ date, today, open, go, toggle })}`, host);
  const byLabel = (label: string) => host.querySelector<HTMLButtonElement>(`button[aria-label="${label}"]`);
  return { host, go, toggle, byLabel };
}

describe("dayControl", () => {
  it("steps a day either way, never past today, and discloses the calendar", () => {
    const { host, go, toggle, byLabel } = mount("2026-10-26", "2026-10-27", true);
    expect(host.querySelector('[role="group"]')?.getAttribute("aria-label")).toBe("Day");
    byLabel("The day before")?.click();
    byLabel("The day after")?.click();
    expect(go.mock.calls).toEqual([["2026-10-25"], ["2026-10-27"]]);
    const pick = byLabel(`${dayLabel("2026-10-26")}: pick a day`);
    expect(pick?.textContent).toContain(shortDay("2026-10-26"));
    expect(pick?.getAttribute("aria-expanded")).toBe("true");
    pick?.click();
    expect(toggle).toHaveBeenCalledOnce();
    [...host.querySelectorAll("button")].find((b) => b.textContent.trim() === "Today")?.click();
    expect(go.mock.calls.at(-1)).toEqual(["2026-10-27"]);
    expect(byLabel("The day before")?.title).toBe("The day before");
  });

  it("on today: no day after and no Today button", () => {
    const { host, byLabel } = mount("2026-10-27", "2026-10-27");
    expect(byLabel("The day after")?.disabled).toBe(true);
    expect(byLabel(`Today, ${dayLabel("2026-10-27")}: pick a day`)?.getAttribute("aria-expanded")).toBe("false");
    expect(host.querySelector("button.text")).toBeNull();
  });
});

describe("the calendar's panel", () => {
  function panel(open: boolean) {
    const host = document.createElement("div");
    document.body.appendChild(host);
    const calendar = html`<button class="in" tabindex="0">27</button>`;
    render(
      html`${dayControl({ date: "2026-10-26", today: "2026-10-27", open, go: () => undefined, toggle: () => undefined, panel: calendar })}`,
      host,
    );
    return host;
  }

  it("shows the calendar under the day while open, as a dialog", () => {
    expect(panel(false).querySelector(".day-panel")).toBeNull();
    const host = panel(true);
    expect(host.querySelector(".day-panel")?.getAttribute("role")).toBe("dialog");
    expect(host.querySelector(".day-panel button.in")).not.toBeNull();
    host.remove();
  });

  it("closes on a press outside the day control or Escape, not on a press inside", () => {
    const host = panel(true);
    const control = host.querySelector<HTMLElement>(".day-nav");
    if (!control) throw new Error("no control");
    const close = vi.fn<(focusDay: boolean) => void>();
    const stop = dismissPanel(control, close);
    control.querySelector(".in")?.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, composed: true }));
    expect(close).not.toHaveBeenCalled();
    document.body.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, composed: true }));
    expect(close).toHaveBeenLastCalledWith(false);
    control.querySelector(".in")?.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    expect(close).toHaveBeenLastCalledWith(true);
    stop();
    document.body.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, composed: true }));
    expect(close).toHaveBeenCalledTimes(2);
    host.remove();
  });

  it("puts the keyboard back on the day when Escape closes it", () => {
    const host = panel(true);
    const control = host.querySelector<HTMLElement>(".day-nav");
    const panelState = new CalendarPanel();
    let open = true;
    panelState.follow(control, true, () => {
      open = false;
    });
    control?.querySelector(".in")?.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    expect(open).toBe(false);
    panelState.follow(control, false, () => undefined);
    expect(document.activeElement).toBe(control?.querySelector(".pick"));
    host.remove();
  });

  it("names another day shortly for a phone", () => {
    const { host } = mount("2026-10-26", "2026-10-27");
    expect(host.querySelector(".pick .long")?.textContent).toBe(shortDay("2026-10-26"));
    expect(host.querySelector(".pick .short")?.textContent).toBe(tinyDay("2026-10-26"));
    expect(tinyDay("2026-10-26")).toBe("Mon 26");
  });
});

describe("days", () => {
  it("shift across months and years", () => {
    expect(shiftDay("2026-03-01", -1)).toBe("2026-02-28");
    expect(shiftDay("2026-12-31", 1)).toBe("2027-01-01");
    expect(shiftDay("bad", 1)).toBe("bad");
  });

  it("are titled Today, Yesterday, else in words", () => {
    expect(dayTitle("2026-10-27", "2026-10-27")).toBe("Today");
    expect(dayTitle("2026-10-26", "2026-10-27")).toBe("Yesterday");
    expect(dayTitle("2026-10-20", "2026-10-27")).toBe(dayLabel("2026-10-20"));
  });
});
