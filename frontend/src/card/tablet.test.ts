import { afterEach, describe, expect, it, vi } from "vitest";

import { Tablet } from "./tablet";

/** Fully Kiosk's JavaScript interface, as far as the cards use it: events bound as code. */
function fakeFully() {
  const bound = new Map<string, string>();
  const fully = {
    bind: vi.fn((event: string, code: string) => {
      bound.set(event, code);
    }),
    turnScreenOn: vi.fn(),
    stopScreensaver: vi.fn(),
  };
  // Fully runs the bound code in the page.
  const fire = (event: string) => {
    // eslint-disable-next-line @typescript-eslint/no-implied-eval
    const code = new Function(bound.get(event) ?? "") as () => unknown;
    code();
  };
  return { fully, bound, fire };
}

afterEach(() => {
  Reflect.deleteProperty(window, "fully");
  Reflect.deleteProperty(window, "__reolinkViewerFully");
});

describe("the tablet", () => {
  it("follows Fully Kiosk's screen and screensaver, and wakes it for a ring", () => {
    const { fully, bound, fire } = fakeFully();
    Object.assign(window, { fully });
    const tablet = new Tablet(window);
    const sleeps = vi.fn();
    tablet.onSleep(sleeps);
    tablet.listenToFully();
    tablet.listenToFully(); // bound once
    expect(fully.bind).toHaveBeenCalledTimes(4);
    expect([...bound.keys()]).toEqual(["screenOff", "screenOn", "onScreensaverStart", "onScreensaverStop"]);
    expect(tablet.asleep).toBe(false);
    fire("onScreensaverStart");
    expect(tablet.asleep).toBe(true);
    fire("screenOff");
    fire("onScreensaverStop");
    // The screen is still off.
    expect(tablet.asleep).toBe(true);
    fire("screenOn");
    expect(tablet.asleep).toBe(false);
    expect(sleeps).toHaveBeenCalledTimes(2);
    expect(tablet.wake()).toBe(true);
    expect(fully.stopScreensaver).toHaveBeenCalled();
    expect(fully.turnScreenOn).toHaveBeenCalled();
  });

  it("does nothing for a ring where there is no Fully Kiosk", () => {
    const tablet = new Tablet(window);
    tablet.listenToFully();
    expect(tablet.asleep).toBe(false);
    expect(tablet.wake()).toBe(false);
  });
});
