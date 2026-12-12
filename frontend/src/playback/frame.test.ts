import { afterEach, describe, expect, it, vi } from "vitest";

import { followWindow, scrolledUnder } from "./frame";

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
