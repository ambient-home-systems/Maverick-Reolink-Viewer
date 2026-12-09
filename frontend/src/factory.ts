// Settings changed from factory (Phase 11.5): the server says each setting's
// factory value; these say whether HA's state differs, and how to set it back.
import type { Action } from "./catalog";
import { optionLabel } from "./format";
import type { HassEntity } from "./types";
import type { WriteValue } from "./writes";

/** A factory value as the entity's state: a number, an option, or "on"/"off". */
export type FactoryValue = number | string;

/** Whether the entity's state is not its factory value (never while unknown). */
export function differsFromFactory(domain: string, state: HassEntity, factory: FactoryValue): boolean {
  if (state.state === "unavailable" || state.state === "unknown") return false;
  if (domain === "number") {
    const now = Number(state.state);
    return typeof factory === "number" && Number.isFinite(now) && Math.abs(now - factory) > 1e-6;
  }
  return state.state !== String(factory);
}

/** The factory value in words, as the control shows a value. */
export function factoryText(domain: string, state: HassEntity, factory: FactoryValue): string {
  if (domain === "switch") return factory === "on" ? "On" : "Off";
  if (domain === "select") return optionLabel(String(factory));
  const unit = state.attributes.unit_of_measurement;
  return typeof unit === "string" && unit ? `${String(factory)} ${unit}` : String(factory);
}

/** The write that sets the entity back to its factory value; null if it cannot. */
export function factoryWrite(
  domain: string,
  state: HassEntity,
  factory: FactoryValue,
): { value: WriteValue; action: Action } | null {
  switch (domain) {
    case "switch":
      return factory === "on" || factory === "off" ? { value: factory === "on", action: factory } : null;
    case "select": {
      const options = Array.isArray(state.attributes.options) ? state.attributes.options.map(String) : [];
      const option = String(factory);
      return options.includes(option) ? { value: option, action: { option } } : null;
    }
    case "number": {
      if (typeof factory !== "number") return null;
      const { min, max } = state.attributes;
      if (typeof min === "number" && factory < min) return null;
      if (typeof max === "number" && factory > max) return null;
      return { value: factory, action: "any" };
    }
    default:
      return null;
  }
}
