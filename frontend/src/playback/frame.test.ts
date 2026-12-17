import { afterEach, describe, expect, it, vi } from "vitest";

import { fadeCut, followWindow, scrollIntoRow, scrolledUnder } from "./frame";

describe("followWindow", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    document.body.innerHTML = "";
  });

  it("keeps the events column as tall as what the window shows of the page", async () => {
    const host = document.createElement("div");
    document.body.appendChild(host);
    let top = 64;
    vi.spyOn(host, "getBoundingClientRect").mockImplementation(() => ({ top }) as DOMRect);
    vi.spyOn(window, "innerHeight", "get").mockReturnValue(900);
    const stop = followWindow(host);
    // Under the band: the window less the band.
    expect(host.style.getPropertyValue("--events-h")).toBe("836px");
    // Scrolled past the band: the whole window.
    top = -200;
    window.dispatchEvent(new Event("scroll"));
    await new Promise((resolve) => requestAnimationFrame(resolve));
    expect(host.style.getPropertyValue("--events-h")).toBe("900px");
    stop();
    top = 64;
    window.dispatchEvent(new Event("scroll"));
    await new Promise((resolve) => requestAnimationFrame(resolve));
    expect(host.style.getPropertyValue("--events-h")).toBe("900px");
  });
});

describe("scrolledUnder", () => {
  it("rules the events' head once the list has scrolled under it", () => {
    const events = document.createElement("section");
    events.className = "events";
    const list = document.createElement("div");
    events.appendChild(list);
    let top = 120;
    Object.defineProperty(list, "scrollTop", { get: () => top });
    const scroll = { currentTarget: list } as unknown as Event;
    scrolledUnder(scroll);
    expect(events.classList.contains("scrolled")).toBe(true);
    top = 0;
    scrolledUnder(scroll);
    expect(events.classList.contains("scrolled")).toBe(false);
  });
});

describe("scrollIntoRow", () => {
  /** A 300 px row from x 0, scrolled `left`, 1000 px of content; a chip at `x` (content), 44 wide. */
  function row(left: number, x: number) {
    const el = document.createElement("div");
    const chip = document.createElement("button");
    el.append(chip);
    let scrollLeft = left;
    Object.defineProperty(el, "scrollLeft", { get: () => scrollLeft, set: (v: number) => (scrollLeft = Math.max(0, Math.min(700, v))) });
    Object.defineProperty(el, "scrollWidth", { value: 1000 });
    Object.defineProperty(el, "clientWidth", { value: 300 });
    el.getBoundingClientRect = () => ({ left: 0, right: 300 }) as DOMRect;
    chip.getBoundingClientRect = () => ({ left: x - scrollLeft, right: x - scrollLeft + 44 }) as DOMRect;
    return { el, chip, left: () => scrollLeft };
  }

  it("scrolls the row just enough for the chip and its ring", () => {
    const after = row(0, 280);
    scrollIntoRow(after.el, after.chip);
    expect(after.left()).toBe(280 + 44 + 4 - 300);
    const before = row(200, 150);
    scrollIntoRow(before.el, before.chip);
    expect(before.left()).toBe(146);
    const inView = row(100, 200);
    scrollIntoRow(inView.el, inView.chip);
    expect(inView.left()).toBe(100);
  });

  it("keeps the chip clear of a fade, but not past the row's ends", () => {
    const after = row(0, 250);
    scrollIntoRow(after.el, after.chip, 4, 40);
    expect(after.left()).toBe(250 + 44 + 4 + 40 - 300);
    // The last chip: the row ends there, and so does its fade.
    const last = row(600, 956);
    scrollIntoRow(last.el, last.chip, 4, 40);
    expect(last.left()).toBe(700);
    // At the row's start there is no fade before it.
    const first = row(0, 4);
    scrollIntoRow(first.el, first.chip, 4, 40);
    expect(first.left()).toBe(0);
  });
});

describe("fadeCut", () => {
  it("fades a sideways row while some of it is past its end", () => {
    const row = document.createElement("div");
    let left = 0;
    Object.defineProperty(row, "scrollLeft", { get: () => left });
    Object.defineProperty(row, "clientWidth", { get: () => 300 });
    Object.defineProperty(row, "scrollWidth", { get: () => 500 });
    fadeCut(row);
    expect(row.classList.contains("cut")).toBe(true);
    expect(row.classList.contains("cut-start")).toBe(false);
    // Part way: faded at both ends.
    left = 100;
    fadeCut(row);
    expect([row.classList.contains("cut-start"), row.classList.contains("cut")]).toEqual([true, true]);
    // Scrolled to its end: nothing past it, its start faded.
    left = 200;
    fadeCut(row);
    expect(row.classList.contains("cut")).toBe(false);
    expect(row.classList.contains("cut-start")).toBe(true);
  });
});
