import { afterEach, describe, expect, it, vi } from "vitest";

import { makeHass, okDevices } from "../test-fixtures";
import type { RecentEvent } from "../types";
import "./day-chart";
import type { RvDayChart } from "./day-chart";

const HOUR = 3_600_000;
const FROM = Date.UTC(2026, 9, 27, 5); // midnight in Chicago

const event = (hours: number, camera: string, types: string[], fresh = false): RecentEvent => ({
  camera_id: camera,
  start: FROM + hours * HOUR,
  end: FROM + hours * HOUR + 60_000,
  types,
  segment: "s",
  new: fresh,
});
const ring = event(18, "door", ["DOORBELL", "PERSON"], true);
const wind = event(6, "door", ["MOTION"]);
const car = event(12, "yard", ["VEHICLE"]);

async function mount(change: Partial<RvDayChart> = {}) {
  const el = document.createElement("rv-day-chart");
  el.hass = { ...makeHass(okDevices()), config: { time_zone: "America/Chicago" } };
  el.cameras = [
    { id: "door", name: "Doorbell", number: 1 },
    { id: "yard", name: "Front Yard", number: 2 },
  ];
  el.events = [ring, car, wind];
  el.from = FROM;
  el.to = FROM + 24 * HOUR;
  Object.assign(el, change);
  document.body.appendChild(el);
  await el.updateComplete;
  const lines = [...(el.shadowRoot?.querySelectorAll<HTMLElement>(".line") ?? [])];
  // A line 2400 px wide: 100 px an hour.
  for (const line of lines) line.getBoundingClientRect = () => ({ left: 0, width: 2400 }) as DOMRect;
  const heard: [string, unknown][] = [];
  for (const type of ["rv-chart-camera", "rv-chart-open", "rv-chart-find"])
    el.addEventListener(type, (e) => heard.push([type, (e as CustomEvent<unknown>).detail]));
  return { el, lines, heard };
}

afterEach(() => {
  document.body.innerHTML = "";
  vi.useRealTimers();
});

describe("rv-day-chart", () => {
  it("has a line per camera, what matters tall, motion low and the unopened red", async () => {
    const { lines } = await mount();
    const kinds = lines.map((l) => [...l.querySelectorAll(".mark")].map((m) => m.className));
    expect(kinds).toEqual([["mark new", "mark low"], ["mark"]]);
    expect(lines[0]?.querySelector<HTMLElement>(".mark")?.style.left).toBe("75.000%");
    // Nothing in it but the names is for the keyboard or a screen reader: the list has the events.
    expect(lines.every((l) => l.getAttribute("aria-hidden") === "true")).toBe(true);
  });

  it("opens the mark under the pointer, and nothing where there is none", async () => {
    const { lines, heard } = await mount();
    lines[0]?.dispatchEvent(new MouseEvent("click", { clientX: 1790 }));
    expect(heard).toEqual([["rv-chart-open", { event: ring }]]);
    lines[0]?.dispatchEvent(new MouseEvent("click", { clientX: 1000 }));
    expect(heard).toHaveLength(1);
  });

  it("dims what the filters leave out of the list, and does not open it", async () => {
    const { el, lines, heard } = await mount({ types: new Set(["VEHICLE"]) });
    expect(el.shadowRoot?.querySelectorAll(".mark.out")).toHaveLength(2);
    lines[0]?.dispatchEvent(new MouseEvent("click", { clientX: 1800 }));
    expect(heard).toEqual([]);
  });

  it("filters by a camera's name", async () => {
    const { el, heard } = await mount({ chosen: new Set(["yard"]) });
    const names = [...(el.shadowRoot?.querySelectorAll<HTMLButtonElement>("button.chip") ?? [])];
    expect(names.map((b) => b.getAttribute("aria-pressed"))).toEqual(["false", "true"]);
    names[0]?.click();
    expect(heard).toEqual([["rv-chart-camera", { cameraId: "door" }]]);
  });

  it("on a phone has one line, whose press finds the nearest event's row", async () => {
    const { el } = await mount();
    el._width = 366;
    await el.updateComplete;
    const lines = [...(el.shadowRoot?.querySelectorAll<HTMLElement>(".line") ?? [])];
    expect(lines).toHaveLength(1);
    lines[0].getBoundingClientRect = () => ({ left: 0, width: 366 }) as DOMRect;
    let found: unknown;
    el.addEventListener("rv-chart-find", (e) => (found = (e as CustomEvent<unknown>).detail));
    lines[0].dispatchEvent(new MouseEvent("click", { clientX: 150 }));
    expect(found).toEqual({ event: car });
  });
});
