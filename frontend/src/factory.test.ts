import { describe, expect, it } from "vitest";

import { differsFromFactory, factoryText, factoryWrite } from "./factory";
import { makeState } from "./test-fixtures";

const volume = makeState("number.volume", "92", { min: 0, max: 100, unit_of_measurement: "%" });
const dayNight = makeState("select.day_night_mode", "blackwhite", {
  options: ["auto", "color", "blackwhite"],
});
const audio = makeState("switch.record_audio", "on");

describe("differsFromFactory", () => {
  it("compares numbers as numbers and the rest as the state", () => {
    expect(differsFromFactory("number", volume, 50)).toBe(true);
    expect(differsFromFactory("number", volume, 92)).toBe(false);
    expect(differsFromFactory("number", makeState("number.x", "92.0"), 92)).toBe(false);
    expect(differsFromFactory("select", dayNight, "auto")).toBe(true);
    expect(differsFromFactory("select", dayNight, "blackwhite")).toBe(false);
    expect(differsFromFactory("switch", audio, "off")).toBe(true);
    expect(differsFromFactory("switch", audio, "on")).toBe(false);
  });

  it("says nothing while the state is not known or not a number", () => {
    expect(differsFromFactory("number", makeState("number.x", "unavailable"), 50)).toBe(false);
    expect(differsFromFactory("select", makeState("select.x", "unknown"), "auto")).toBe(false);
    expect(differsFromFactory("number", makeState("number.x", "loud"), 50)).toBe(false);
    expect(differsFromFactory("number", volume, "50")).toBe(false);
  });
});

describe("factoryText", () => {
  it("says the factory value as the control shows a value", () => {
    expect(factoryText("number", volume, 50)).toBe("50 %");
    expect(factoryText("number", makeState("number.x", "3"), 2)).toBe("2");
    expect(factoryText("select", dayNight, "blackwhite")).toBe("Blackwhite");
    expect(factoryText("switch", audio, "off")).toBe("Off");
    expect(factoryText("switch", audio, "on")).toBe("On");
  });
});

describe("factoryWrite", () => {
  it("sets a switch, an option or a number back", () => {
    expect(factoryWrite("switch", audio, "off")).toEqual({ value: false, action: "off" });
    expect(factoryWrite("switch", audio, "on")).toEqual({ value: true, action: "on" });
    expect(factoryWrite("select", dayNight, "auto")).toEqual({
      value: "auto",
      action: { option: "auto" },
    });
    expect(factoryWrite("number", volume, 50)).toEqual({ value: 50, action: "any" });
    expect(factoryWrite("number", makeState("number.x", "3"), 2)).toEqual({ value: 2, action: "any" });
  });

  it("offers no way back that Home Assistant would refuse", () => {
    expect(factoryWrite("switch", audio, "maybe")).toBeNull();
    // An option this camera's select does not offer.
    expect(factoryWrite("select", dayNight, "sepia")).toBeNull();
    expect(factoryWrite("select", makeState("select.x", "a"), "a")).toBeNull();
    expect(factoryWrite("number", volume, 120)).toBeNull();
    expect(factoryWrite("number", volume, -1)).toBeNull();
    expect(factoryWrite("number", volume, "50")).toBeNull();
    expect(factoryWrite("light", audio, "on")).toBeNull();
  });
});
