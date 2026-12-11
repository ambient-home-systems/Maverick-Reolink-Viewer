import { describe, expect, it } from "vitest";

import { enableEntity, fetchCatalog, fetchDevice, fetchDevices, toError } from "./api";
import { makeHass, okDevices } from "./test-fixtures";

describe("api", () => {
  it("fetches devices", async () => {
    const hass = makeHass(okDevices());
    const result = await fetchDevices(hass);
    expect(result.hosts).toHaveLength(1);
    expect(hass.sent).toEqual([{ type: "reolink_viewer/devices" }]);
  });

  it("fetches one device and enables entities", async () => {
    const hass = makeHass(okDevices());
    await fetchDevice(hass, "dev-cam");
    await expect(enableEntity(hass, "switch.ftp_upload")).resolves.toEqual({ reload_delay: 30 });
    expect(hass.sent).toEqual([
      { type: "reolink_viewer/device", device_id: "dev-cam" },
      { type: "config/entity_registry/update", entity_id: "switch.ftp_upload", disabled_by: null },
    ]);
  });

  it("fetches the catalog once per connection and retries failures", async () => {
    const hass = makeHass(okDevices());
    const callWS = hass.callWS.bind(hass);
    let fail = true;
    hass.callWS = <T>(message: Record<string, unknown>) =>
      // eslint-disable-next-line @typescript-eslint/prefer-promise-reject-errors
      fail ? Promise.reject({ code: "x", message: "down" }) : callWS<T>(message);
    await expect(fetchCatalog(hass)).rejects.toEqual({ code: "x", message: "down" });
    fail = false;
    const first = await fetchCatalog(hass);
    const second = await fetchCatalog(hass);
    expect(first).toBe(second);
    expect(hass.sent.filter((m) => m.type === "reolink_viewer/catalog")).toHaveLength(1);
  });

  it("normalizes errors", () => {
    expect(toError(new Error("x")).message).toBe("x");
    expect(toError({ code: "c", message: "from ws" }).message).toBe("from ws");
    expect(toError("plain").message).toBe("plain");
    // A command the connection gave up on: the result, with its error inside.
    expect(toError({ type: "result", success: false, error: { code: 3, message: "Connection lost" } }).message).toBe(
      "Connection lost",
    );
    expect(toError({ code: 7 }).message).toBe('{"code":7}');
  });
});
