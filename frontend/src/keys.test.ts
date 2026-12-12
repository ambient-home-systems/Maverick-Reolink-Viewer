import { afterEach, describe, expect, it } from "vitest";

import { focusKeeps } from "./keys";

/** A keydown on `target`, as the window hears it: whether the focus keeps it. */
function keeps(target: HTMLElement, key: string): boolean {
  let kept: boolean | undefined;
  const listen = (e: KeyboardEvent) => {
    kept = focusKeeps(e);
  };
  window.addEventListener("keydown", listen);
  target.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, composed: true }));
  window.removeEventListener("keydown", listen);
  return kept ?? false;
}

describe("focusKeeps", () => {
  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("gives a field every key", () => {
    const field = document.createElement("input");
    document.body.appendChild(field);
    expect(keeps(field, "k")).toBe(true);
    expect(keeps(field, "1")).toBe(true);
    expect(keeps(field, "ArrowLeft")).toBe(true);
  });

  it("gives the timeline and the calendar only the keys they use", () => {
    for (const tag of ["rv-timeline", "rv-calendar"]) {
      const widget = document.createElement(tag);
      const inner = document.createElement("canvas");
      widget.attachShadow({ mode: "open" }).appendChild(inner);
      document.body.appendChild(widget);
      for (const key of ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End", "PageUp", "PageDown", "+", "-", "Enter", " "]) {
        expect(keeps(inner, key)).toBe(true);
      }
      for (const key of ["k", "m", "f", ",", ".", "3"]) {
        expect(keeps(inner, key)).toBe(false);
      }
    }
  });

  it("leaves the page's keys to the page elsewhere", () => {
    const button = document.createElement("button");
    document.body.appendChild(button);
    expect(keeps(button, "ArrowLeft")).toBe(false);
    expect(keeps(document.body, "k")).toBe(false);
  });
});
