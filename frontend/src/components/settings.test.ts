import { afterEach, describe, expect, it, vi } from "vitest";

import {
  CATALOG,
  deepText,
  makeCamera,
  makeConnection,
  makeDevice,
  makeEntity,
  makeHass,
  makeHostNode,
  makeState,
  okDevices,
  withStates,
  type FakeHass,
} from "../test-fixtures";
import type { DeviceResponse } from "../types";
import "./settings";
import { formatState, optionLabel, type RvSettings } from "./settings";

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

async function mount(
  hass: FakeHass,
  device: DeviceResponse = makeDevice(),
): Promise<RvSettings> {
  const el = document.createElement("rv-settings");
  el.hass = hass;
  el.device = device;
  el.catalog = CATALOG;
  document.body.appendChild(el);
  await el.updateComplete;
  return el;
}

function root(el: RvSettings): ShadowRoot {
  if (!el.shadowRoot) throw new Error("not rendered");
  return el.shadowRoot;
}
const row = (el: RvSettings, entityId: string) =>
  root(el).querySelector<HTMLElement>(`li[data-entity-id="${entityId}"]`);
const toggleOf = (el: RvSettings, entityId: string) =>
  row(el, entityId)?.querySelector<HTMLButtonElement>("button[role=switch]");
const buttonByText = (el: RvSettings, label: string) =>
  [...root(el).querySelectorAll("button")].find((b) => b.textContent.trim() === label);

function captureToasts(el: HTMLElement): string[] {
  const messages: string[] = [];
  el.addEventListener("rv-toast", (e) => {
    messages.push((e as CustomEvent<{ message: string }>).detail.message);
  });
  return messages;
}

describe("option labels", () => {
  it("says a select's raw option in words", () => {
    expect(optionLabel("black&white")).toBe("Black & white");
    expect(optionLabel("auto")).toBe("Auto");
    expect(optionLabel("on_motion")).toBe("On motion");
  });
});

describe("rv-settings", () => {
  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("groups entities by category in catalog order and hides disabled ones", async () => {
    const el = await mount(makeHass(okDevices()));
    const titles = [...root(el).querySelectorAll("section.category h2")].map((h) => h.textContent);
    expect(titles).toEqual([
      "Detection tuning",
      "Image",
      "Lights and night vision",
      "Streams and encoding",
      "Recording",
      "System and maintenance",
    ]);
    expect(row(el, "switch.ftp_upload")).toBeNull();
    const text = deepText(el);
    expect(text).toContain("Status LED summary.");
    expect(text).toContain("Show turned-off settings (1)");
    expect(text).toContain("-45 dBm");
    expect(text).toContain("Read only");
  });

  it("updates a toggle immediately and keeps HA's state as the truth", async () => {
    const hass = makeHass(okDevices());
    const el = await mount(hass);
    toggleOf(el, "light.status_led")?.click();
    await el.updateComplete;
    expect(toggleOf(el, "light.status_led")?.getAttribute("aria-checked")).toBe("false");
    expect(hass.calls).toEqual([
      {
        domain: "light",
        service: "turn_off",
        data: {},
        target: { entity_id: "light.status_led" },
      },
    ]);
    await flush();
    // Still off while HA catches up.
    expect(toggleOf(el, "light.status_led")?.getAttribute("aria-checked")).toBe("false");
    el.hass = withStates(hass, {
      "light.status_led": makeState("light.status_led", "off", {
        supported_color_modes: ["onoff"],
      }),
    });
    await el.updateComplete;
    expect(el.writes.size).toBe(0);
    expect(toggleOf(el, "light.status_led")?.getAttribute("aria-checked")).toBe("false");
    // Another device's state change does not bring back an old value.
    el.hass = withStates(el.hass as FakeHass, {
      "light.status_led": makeState("light.status_led", "on", {
        supported_color_modes: ["onoff"],
      }),
    });
    await el.updateComplete;
    expect(toggleOf(el, "light.status_led")?.getAttribute("aria-checked")).toBe("true");
  });

  it("rolls back with a visible message when the action fails", async () => {
    const hass = makeHass(okDevices());
    hass.failService = { code: "home_assistant_error", message: "Camera did not respond" };
    const el = await mount(hass);
    const toasts = captureToasts(el);
    toggleOf(el, "light.status_led")?.click();
    await el.updateComplete;
    expect(toggleOf(el, "light.status_led")?.getAttribute("aria-checked")).toBe("false");
    await flush();
    await el.updateComplete;
    expect(toggleOf(el, "light.status_led")?.getAttribute("aria-checked")).toBe("true");
    expect(toasts).toEqual(["Could not change Status LED: Camera did not respond"]);
  });

  it("asks before a disruptive action and does nothing on cancel", async () => {
    const hass = makeHass(okDevices());
    const el = await mount(hass);
    toggleOf(el, "switch.record")?.click();
    await el.updateComplete;
    expect(deepText(el)).toContain("Stops recording.");
    buttonByText(el, "Cancel")?.click();
    await flush();
    await el.updateComplete;
    expect(hass.calls).toEqual([]);
    expect(root(el).querySelector("[role=alertdialog]")).toBeNull();

    toggleOf(el, "switch.record")?.click();
    await el.updateComplete;
    buttonByText(el, "Continue")?.click();
    await flush();
    expect(hass.calls.map((c) => `${c.domain}.${c.service}`)).toEqual(["switch.turn_off"]);
  });

  it("does not ask when turning a setting back on", async () => {
    const hass = makeHass(okDevices());
    hass.states["switch.record"] = makeState("switch.record", "off");
    const el = await mount(hass);
    toggleOf(el, "switch.record")?.click();
    await flush();
    expect(hass.calls.map((c) => c.service)).toEqual(["turn_on"]);
  });

  it("sets select options, asking only for disruptive ones", async () => {
    const hass = makeHass(okDevices());
    const el = await mount(hass);
    const select = row(el, "select.day_night_mode")?.querySelector("select");
    if (!select) throw new Error("no select");
    select.value = "color";
    select.dispatchEvent(new Event("change"));
    await flush();
    expect(hass.calls.at(-1)?.data).toEqual({ option: "color" });

    select.value = "blackwhite";
    select.dispatchEvent(new Event("change"));
    await el.updateComplete;
    expect(deepText(el)).toContain("Forced black and white.");
    buttonByText(el, "Continue")?.click();
    await flush();
    expect(hass.calls.at(-1)?.data).toEqual({ option: "blackwhite" });
  });

  it("sets numbers within min/max and shows the step and unit attributes", async () => {
    const hass = makeHass(okDevices());
    const el = await mount(hass);
    const box = row(el, "number.motion_sensitivity")?.querySelector<HTMLInputElement>(".box");
    const slider = row(el, "number.motion_sensitivity")?.querySelector<HTMLInputElement>(
      "input[type=range]",
    );
    if (!box || !slider) throw new Error("no number inputs");
    expect([slider.min, slider.max, slider.step, box.value]).toEqual(["1", "50", "1", "30"]);
    box.value = "99";
    box.dispatchEvent(new Event("change"));
    await flush();
    expect(hass.calls).toEqual([]);
    expect(box.value).toBe("30");

    slider.value = "12";
    slider.dispatchEvent(new Event("input"));
    expect(box.value).toBe("12");
    slider.dispatchEvent(new Event("change"));
    await flush();
    expect(hass.calls).toEqual([
      {
        domain: "number",
        service: "set_value",
        data: { value: 12 },
        target: { entity_id: "number.motion_sensitivity" },
      },
    ]);
  });

  it("confirms and presses a disruptive button", async () => {
    const hass = makeHass(okDevices());
    const el = await mount(hass);
    row(el, "button.reboot")?.querySelector<HTMLButtonElement>(".control button")?.click();
    await el.updateComplete;
    expect(deepText(el)).toContain("Restarts the camera.");
    buttonByText(el, "Continue")?.click();
    await flush();
    expect(hass.calls.map((c) => `${c.domain}.${c.service}`)).toEqual(["button.press"]);
  });

  it("searches across all settings", async () => {
    const el = await mount(makeHass(okDevices()));
    const search = root(el).querySelector<HTMLInputElement>("input[type=search]");
    if (!search) throw new Error("no search");
    search.value = "wi-fi";
    search.dispatchEvent(new Event("input"));
    await el.updateComplete;
    const ids = [...root(el).querySelectorAll("li[data-entity-id]")].map(
      (li) => (li as HTMLElement).dataset.entityId,
    );
    expect(ids).toEqual(["sensor.wifi_signal"]);
    search.value = "does what record";
    search.dispatchEvent(new Event("input"));
    await el.updateComplete;
    expect(row(el, "switch.record")).not.toBeNull();
    search.value = "zzz";
    search.dispatchEvent(new Event("input"));
    await el.updateComplete;
    expect(deepText(el)).toContain("No settings match “zzz”.");
  });

  it("renders the explanation only when expanded", async () => {
    const el = await mount(makeHass(okDevices()));
    const about = (id: string) => row(el, id)?.querySelector<HTMLButtonElement>("button.about");
    const motion = () => row(el, "number.motion_sensitivity");
    expect(about("number.motion_sensitivity")?.getAttribute("aria-label")).toBe("About this setting: Motion sensitivity");
    expect(about("number.motion_sensitivity")?.getAttribute("aria-expanded")).toBe("false");
    expect(motion()?.textContent).not.toContain("What Motion sensitivity does.");
    about("number.motion_sensitivity")?.click();
    await el.updateComplete;
    expect(about("number.motion_sensitivity")?.getAttribute("aria-expanded")).toBe("true");
    expect(motion()?.textContent).toContain("What Motion sensitivity does.");
    expect(motion()?.textContent).toContain("unverified");
    expect(motion()?.querySelector("a")?.getAttribute("href")).toBe(
      "https://www.home-assistant.io/integrations/reolink/",
    );
    about("light.status_led")?.click();
    await el.updateComplete;
    expect(row(el, "light.status_led")?.textContent).toContain("Related: Record");
  });

  it("keeps the camera's picture and the groups beside the settings where there is room", async () => {
    const el = await mount(makeHass(okDevices()));
    const picture = () => root(el).querySelector<HTMLElement & { bare?: boolean }>("rv-live-camera");
    expect(picture()).toBeNull(); // Not watched live: no picture.
    el.live = true;
    el._wide = true;
    await el.updateComplete;
    expect(picture()?.closest("aside")).not.toBeNull();
    expect(picture()?.bare).toBe(true);
    const groups = [...root(el).querySelectorAll("nav button")].map((b) => b.textContent.trim().replace(/\d+$/, ""));
    expect(groups).toEqual([...root(el).querySelectorAll(".category h2")].map((h) => h.textContent));
  });

  it("enables a disabled entity for admins and explains the reload", async () => {
    const hass = makeHass(okDevices());
    const el = await mount(hass);
    const toasts = captureToasts(el);
    const enabled = vi.fn();
    el.addEventListener("rv-entity-enabled", enabled);
    const checkbox = root(el).querySelector<HTMLInputElement>(".toolbar input[type=checkbox]");
    if (!checkbox) throw new Error("no checkbox");
    checkbox.checked = true;
    checkbox.dispatchEvent(new Event("change"));
    await el.updateComplete;
    expect(deepText(el)).toContain("reload the Reolink integration entry");
    row(el, "switch.ftp_upload")?.querySelector<HTMLButtonElement>(".control button")?.click();
    await flush();
    expect(hass.sent.at(-1)).toEqual({
      type: "config/entity_registry/update",
      entity_id: "switch.ftp_upload",
      disabled_by: null,
    });
    expect(toasts[0]).toContain("reloads the Reolink entry in about 30 seconds");
    expect(enabled).toHaveBeenCalledTimes(1);
  });

  it("reports a failed enable and hides the button from non-admins", async () => {
    const hass = makeHass(okDevices());
    hass.callWS = () =>
      // eslint-disable-next-line @typescript-eslint/prefer-promise-reject-errors
      Promise.reject({ code: "unauthorized", message: "Unauthorized" });
    const el = await mount(hass);
    const toasts = captureToasts(el);
    const checkbox = root(el).querySelector<HTMLInputElement>(".toolbar input[type=checkbox]");
    if (!checkbox) throw new Error("no checkbox");
    checkbox.checked = true;
    checkbox.dispatchEvent(new Event("change"));
    await el.updateComplete;
    row(el, "switch.ftp_upload")?.querySelector<HTMLButtonElement>(".control button")?.click();
    await flush();
    expect(toasts).toEqual(["Could not enable FTP upload: Unauthorized"]);

    el.hass = { ...hass, user: { is_admin: false } };
    await el.updateComplete;
    expect(row(el, "switch.ftp_upload")?.querySelector(".control button")).toBeNull();
    expect(row(el, "switch.ftp_upload")?.textContent).toContain("Disabled");
  });

  it("switches between the connections of a merged camera", async () => {
    const direct = makeConnection({
      device_id: "dev-direct",
      via: "direct",
      host_name: null,
      entities: [
        makeEntity("switch.record_direct", { key: "record", category: "recording" }),
        makeEntity("light.status_led_direct", { key: "status_led", category: "lighting" }),
      ],
    });
    const hass = makeHass(okDevices());
    const el = await mount(hass, makeDevice({ connections: [makeConnection(), direct] }));
    expect(deepText(el)).toContain("Through Garage NVR · 8 settings");
    expect(row(el, "switch.record")).not.toBeNull();
    buttonByText(el, "Added directly · 2 settings")?.click();
    await el.updateComplete;
    expect(row(el, "switch.record")).toBeNull();
    expect(row(el, "switch.record_direct")?.textContent).toContain("Not loaded yet");
  });

  it("renders the Settings tab for a large device within the 300 ms budget", async () => {
    const domains = ["switch", "number", "select", "sensor", "button", "light"];
    const entities = Array.from({ length: 200 }, (_, i) => {
      const domain = domains[i % domains.length] ?? "switch";
      return makeEntity(`${domain}.e${i}`, { key: `k${i}`, category: "system" });
    });
    const hass = makeHass(okDevices());
    for (const entity of entities) {
      hass.states[entity.entity_id] = makeState(entity.entity_id, "on", {
        options: ["a", "b"],
        min: 0,
        max: 10,
      });
    }
    const el = await mount(hass, makeDevice({ connections: [makeConnection({ entities })] }));
    expect(root(el).querySelectorAll("li[data-entity-id]")).toHaveLength(200);
    expect(el.renderMs).toBeDefined();
    expect(el.renderMs).toBeLessThan(300);
    expect(Number(el.dataset.renderMs)).toBeLessThan(300);
  });

  it("formats read-only states", () => {
    expect(formatState(makeState("binary_sensor.m", "on", { device_class: "motion" }), "binary_sensor")).toBe(
      "Detected",
    );
    expect(formatState(makeState("binary_sensor.m", "off", { device_class: "motion" }), "binary_sensor")).toBe(
      "Clear",
    );
    expect(formatState(makeState("binary_sensor.t", "on"), "binary_sensor")).toBe("On");
    expect(formatState(makeState("binary_sensor.t", "off"), "binary_sensor")).toBe("Off");
    expect(formatState(makeState("sensor.x", "unavailable"), "sensor")).toBe("Unavailable");
    expect(formatState(makeState("sensor.x", "unknown"), "sensor")).toBe("Unknown");
    expect(formatState(makeState("camera.x", "idle"), "camera")).toBe("idle");
  });
});

describe("Changed from factory", () => {
  afterEach(() => {
    document.body.innerHTML = "";
  });

  const FACTORY = "reolink_viewer/settings/factory";

  function factoryHass(values: Record<string, number | string>, skipped: string | null = null): FakeHass {
    const hass = makeHass(okDevices());
    hass.responses[FACTORY] = { values, skipped };
    return hass;
  }

  async function mountLoaded(hass: FakeHass, device?: DeviceResponse): Promise<RvSettings> {
    const el = await mount(hass, device);
    await flush();
    await el.updateComplete;
    return el;
  }

  const factoryRow = (el: RvSettings, entityId: string) => row(el, entityId)?.querySelector(".factory");
  const backButton = (el: RvSettings, entityId: string) =>
    factoryRow(el, entityId)?.querySelector<HTMLButtonElement>("button");

  it("marks each setting that differs from factory, with its factory value", async () => {
    const hass = factoryHass({
      "number.motion_sensitivity": 41,
      "select.day_night_mode": "color",
      "switch.record": "on",
    });
    const el = await mountLoaded(hass);
    expect(hass.sent).toContainEqual({ type: FACTORY, device_id: "dev-cam" });
    expect(factoryRow(el, "number.motion_sensitivity")?.textContent).toContain("Changed from factory");
    expect(factoryRow(el, "number.motion_sensitivity")?.textContent).toContain("Factory value: 41");
    expect(factoryRow(el, "select.day_night_mode")?.textContent).toContain("Factory value: Color");
    // At its factory value: no mark.
    expect(factoryRow(el, "switch.record")).toBeNull();
    expect(backButton(el, "number.motion_sensitivity")?.getAttribute("aria-label")).toBe(
      "Back to factory: Motion sensitivity",
    );
  });

  it("sets a setting back to factory through Home Assistant, and the mark goes with the state", async () => {
    const hass = factoryHass({ "number.motion_sensitivity": 41 });
    const el = await mountLoaded(hass);
    backButton(el, "number.motion_sensitivity")?.click();
    await el.updateComplete;
    expect(hass.calls).toEqual([
      {
        domain: "number",
        service: "set_value",
        data: { value: 41 },
        target: { entity_id: "number.motion_sensitivity" },
      },
    ]);
    // Asked, waiting for Home Assistant: the button waits too.
    expect(backButton(el, "number.motion_sensitivity")?.disabled).toBe(true);
    el.hass = withStates(hass, {
      "number.motion_sensitivity": makeState("number.motion_sensitivity", "41", { min: 1, max: 50 }),
    });
    await el.updateComplete;
    expect(factoryRow(el, "number.motion_sensitivity")).toBeNull();
  });

  it("asks first when the factory value is a disruptive one", async () => {
    const hass = factoryHass({ "select.day_night_mode": "blackwhite" });
    const el = await mountLoaded(hass);
    backButton(el, "select.day_night_mode")?.click();
    await el.updateComplete;
    expect(deepText(el)).toContain("Forced black and white.");
    buttonByText(el, "Continue")?.click();
    await flush();
    expect(hass.calls).toEqual([
      {
        domain: "select",
        service: "select_option",
        data: { option: "blackwhite" },
        target: { entity_id: "select.day_night_mode" },
      },
    ]);
  });

  it("shows the mark without a way back for a value the control does not offer", async () => {
    const hass = factoryHass({ "select.day_night_mode": "sepia", "number.motion_sensitivity": 60 });
    const el = await mountLoaded(hass);
    expect(factoryRow(el, "select.day_night_mode")?.textContent).toContain("Factory value: Sepia");
    expect(backButton(el, "select.day_night_mode")).toBeNull();
    expect(backButton(el, "number.motion_sensitivity")).toBeNull();
  });

  it("shows only the settings changed from factory when asked", async () => {
    const hass = factoryHass({
      "number.motion_sensitivity": 41,
      "select.day_night_mode": "color",
      "switch.record": "on",
    });
    const el = await mountLoaded(hass);
    const only = [...root(el).querySelectorAll("label")].find((l) =>
      l.textContent.includes("Only changed from factory"),
    );
    expect(only?.textContent).toContain("(2)");
    const box = only?.querySelector("input");
    if (!box) throw new Error("no checkbox");
    box.checked = true;
    box.dispatchEvent(new Event("change"));
    await el.updateComplete;
    const shown = [...root(el).querySelectorAll<HTMLElement>("li.row")].map((li) => li.dataset.entityId);
    expect(shown.sort()).toEqual(["number.motion_sensitivity", "select.day_night_mode"]);
    // Both set back: nothing left, said in words, and the box stays to turn off.
    el.hass = withStates(hass, {
      "number.motion_sensitivity": makeState("number.motion_sensitivity", "41"),
      "select.day_night_mode": makeState("select.day_night_mode", "color", {
        options: ["auto", "color", "blackwhite"],
      }),
    });
    await el.updateComplete;
    expect(deepText(el)).toContain("No setting differs from factory.");
    expect(deepText(el)).toContain("Only changed from factory (0)");
  });

  it("says why the camera was not asked, and offers no filter without marks", async () => {
    const el = await mountLoaded(factoryHass({}, "a battery camera: asking would wake it"));
    expect(deepText(el)).toContain("Factory values not asked: a battery camera: asking would wake it.");
    expect(deepText(el)).not.toContain("Only changed from factory");
  });

  it("asks nothing for an NVR's own settings", async () => {
    const hass = factoryHass({});
    await mountLoaded(hass, makeDevice({ node: makeHostNode() }));
    expect(hass.sent.some((m) => m.type === FACTORY)).toBe(false);
  });

  it("asks for each connection's own values and keeps a late answer off the other", async () => {
    const direct = makeConnection({
      device_id: "dev-direct",
      via: "direct",
      host_name: null,
      entities: [makeEntity("number.motion_sensitivity", { category: "detection" })],
    });
    const hass = factoryHass({});
    let answerFirst: (value: unknown) => void = () => undefined;
    hass.callWS = <T>(message: Record<string, unknown>): Promise<T> => {
      hass.sent.push(message);
      if (message.type === FACTORY && message.device_id === "dev-cam") {
        return new Promise<T>((resolve) => {
          answerFirst = resolve as (value: unknown) => void;
        });
      }
      return Promise.resolve(hass.responses[String(message.type)] as T);
    };
    hass.responses[FACTORY] = { values: { "number.motion_sensitivity": 20 }, skipped: null };
    const el = await mountLoaded(hass, makeDevice({ connections: [makeConnection(), direct] }));
    buttonByText(el, "Added directly · 1 settings")?.click();
    await flush();
    await el.updateComplete;
    expect(hass.sent.filter((m) => m.type === FACTORY).map((m) => m.device_id)).toEqual([
      "dev-cam",
      "dev-direct",
    ]);
    expect(factoryRow(el, "number.motion_sensitivity")?.textContent).toContain("Factory value: 20");
    answerFirst({ values: { "number.motion_sensitivity": 45 }, skipped: null });
    await flush();
    await el.updateComplete;
    expect(factoryRow(el, "number.motion_sensitivity")?.textContent).toContain("Factory value: 20");
  });

  it("works as before when the factory values cannot be had", async () => {
    const hass = makeHass(okDevices());
    hass.callWS = <T>(message: Record<string, unknown>): Promise<T> => {
      hass.sent.push(message);
      return Promise.reject(new Error("unknown command"));
    };
    const debug = vi.spyOn(console, "debug").mockImplementation(() => undefined);
    const el = await mountLoaded(hass);
    const toasts = captureToasts(el);
    await flush();
    expect(root(el).querySelector(".factory")).toBeNull();
    expect(toasts).toEqual([]);
    expect(row(el, "number.motion_sensitivity")).not.toBeNull();
    debug.mockRestore();
  });
});

describe("Copy to…", () => {
  it("opens the copy dialog for a camera with another camera to copy to, and closes it", async () => {
    const el = await mount(makeHass(okDevices()));
    // No other camera: nothing to copy to.
    expect(buttonByText(el, "Copy to…")).toBeUndefined();
    el.cameras = [makeCamera(), makeCamera({ id: "dev-back", name: "Back Yard" })];
    await el.updateComplete;
    buttonByText(el, "Copy to…")?.click();
    await el.updateComplete;
    const dialog = root(el).querySelector("rv-copy-settings");
    expect(dialog?.sourceId).toBe("dev-cam");
    expect(dialog?.sourceName).toBe("Front Yard");
    expect(dialog?.source).toBe(el.connection);
    dialog?.dispatchEvent(new CustomEvent("rv-close", { bubbles: true, composed: true }));
    await el.updateComplete;
    expect(root(el).querySelector("rv-copy-settings")).toBeNull();
  });
});
