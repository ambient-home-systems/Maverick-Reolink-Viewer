// The panel's addresses: every view, both ways, and the old Playback
// addresses of a camera's page, which open the Playback tab.
import { describe, expect, it } from "vitest";

import { isOldPlaybackHash, routeFromHash, routeToHash, type Route } from "./navigation";

describe("navigation hash", () => {
  it("round-trips routes", () => {
    const route = { view: "device", id: "a/b", tab: "settings" } as const;
    expect(routeFromHash(routeToHash(route))).toEqual(route);
    expect(routeToHash({ view: "list" })).toBe("#devices");
    expect(routeFromHash(routeToHash({ view: "list" }))).toEqual({ view: "list" });
    expect(routeToHash({ view: "live" })).toBe("");
    expect(routeFromHash("#device/x")).toEqual({ view: "device", id: "x", tab: "overview" });
    expect(routeFromHash("#device/x/live")).toEqual({ view: "device", id: "x", tab: "live" });
    expect(routeFromHash("#nonsense")).toEqual({ view: "live" });
    expect(routeFromHash("")).toEqual({ view: "live" });
  });

  it("has the Playback tab's three addresses, both ways", () => {
    const routes: [Route, string][] = [
      [{ view: "playback" }, "#playback"],
      [{ view: "playback", id: "cam" }, "#playback/cam"],
      [{ view: "playback", id: "cam", at: 1761616680000 }, "#playback/cam/1761616680000"],
      [{ view: "playback", id: "a/b" }, "#playback/a%2Fb"],
    ];
    for (const [route, hash] of routes) {
      expect(routeToHash(route)).toBe(hash);
      expect(routeFromHash(hash)).toEqual(route);
    }
    // A time with no camera means nothing: the camera last played.
    expect(routeToHash({ view: "playback", at: 5 })).toBe("#playback");
    expect(routeFromHash("#playback/cam/soon")).toEqual({ view: "live" });
  });

  it("opens the Playback tab from a camera page's old Playback addresses", () => {
    expect(routeFromHash("#device/x/playback")).toEqual({ view: "playback", id: "x" });
    expect(routeFromHash("#device/x/playback/1761616680000")).toEqual({ view: "playback", id: "x", at: 1761616680000 });
    expect(routeFromHash("#device/a%2Fb/playback")).toEqual({ view: "playback", id: "a/b" });
    expect(isOldPlaybackHash("#device/x/playback")).toBe(true);
    expect(isOldPlaybackHash("#device/x/playback/5")).toBe(true);
    expect(isOldPlaybackHash("#playback/x/5")).toBe(false);
    expect(isOldPlaybackHash("#device/x/live")).toBe(false);
    // Rewritten, it is the new address.
    expect(routeToHash(routeFromHash("#device/x/playback/5"))).toBe("#playback/x/5");
  });

  it("never opens a camera page on its former Playback tab", () => {
    for (const hash of ["#device/x/playback", "#device/x/playback/5"]) {
      expect(routeFromHash(hash).view).toBe("playback");
    }
  });
});
