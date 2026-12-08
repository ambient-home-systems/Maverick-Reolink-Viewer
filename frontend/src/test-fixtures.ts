// Shared fixtures for the Vitest suites.
import type { IntegrityReport } from "./live/integrity";
import { VERSION } from "./version";
import type {
  CameraNode,
  Catalog,
  CatalogEntry,
  DeviceConnection,
  DeviceResponse,
  DevicesResponse,
  EntityInfo,
  HassEntities,
  HassEntity,
  HomeAssistant,
  HostNode,
  ProbeEvent,
} from "./types";

const COMPAT = { ok: true, errors: [], reolink_aio_version: "0.21.18" };

export function makeHostNode(overrides: Partial<HostNode> = {}): HostNode {
  return {
    id: "dev-nvr",
    kind: "nvr",
    group_id: null,
    device_id: "dev-nvr",
    name: "Garage NVR",
    manufacturer: "Reolink",
    model: "RLN36",
    model_id: null,
    hw_version: "N5MB01",
    sw_version: "v3.6.5",
    area_id: null,
    disabled_by: null,
    entry_id: "entry-nvr",
    entry_title: "Garage NVR",
    camera_ids: ["dev-cam"],
    entities: 10,
    disabled_entities: 2,
    ...overrides,
  };
}

export function makeCamera(overrides: Partial<CameraNode> = {}): CameraNode {
  return {
    id: "dev-cam",
    kind: "camera",
    group_id: null,
    device_id: "dev-cam",
    name: "Front Yard",
    manufacturer: "Reolink",
    model: "CX810",
    model_id: null,
    hw_version: "IPC",
    sw_version: "v3.1.0",
    area_id: null,
    disabled_by: null,
    host_id: "dev-nvr",
    connections: [
      {
        device_id: "dev-cam",
        entry_id: "entry-nvr",
        entry_title: "Garage NVR",
        via: "nvr",
        channel: 0,
        host_id: "dev-nvr",
        host_name: "Garage NVR",
        playback_source: true,
        entities: 5,
        disabled_entities: 1,
      },
    ],
    status: { online: true, sleeping: false },
    primary_view: "live",
    snapshot_entity_id: "camera.front_yard_fluent",
    entities: 5,
    disabled_entities: 1,
    ...overrides,
  };
}

export const okDevices = (
  hosts: HostNode[] = [makeHostNode()],
  cameras: CameraNode[] = [makeCamera()],
): DevicesResponse => ({ degraded: false, compat: COMPAT, hosts, cameras, version: VERSION });

export function makeEntity(
  entityId: string,
  overrides: Partial<EntityInfo> = {},
): EntityInfo {
  const [domain = "switch", object = ""] = entityId.split(".");
  return {
    entity_id: entityId,
    domain,
    key: object,
    translation_key: object,
    category: "system",
    entity_category: null,
    disabled_by: null,
    hidden_by: null,
    name: null,
    device_id: "dev-cam",
    sub_device: null,
    ...overrides,
  };
}

export const ENTITIES: EntityInfo[] = [
  makeEntity("light.status_led", { category: "lighting" }),
  makeEntity("switch.record", { category: "recording" }),
  makeEntity("number.motion_sensitivity", { category: "detection" }),
  makeEntity("select.day_night_mode", { category: "image" }),
  makeEntity("button.reboot", {
    key: "reboot",
    translation_key: null,
    category: "system",
  }),
  makeEntity("sensor.wifi_signal", {
    category: "system",
    entity_category: "diagnostic",
  }),
  makeEntity("switch.ftp_upload", {
    category: "notifications",
    disabled_by: "integration",
  }),
  makeEntity("camera.front_yard_fluent", {
    key: "sub",
    translation_key: "sub",
    category: "streams",
  }),
];

export function makeConnection(
  overrides: Partial<DeviceConnection> = {},
): DeviceConnection {
  return {
    device_id: "dev-cam",
    entry_id: "entry-nvr",
    entry_title: "Garage NVR",
    via: "nvr",
    channel: 0,
    host_id: "dev-nvr",
    host_name: "Garage NVR",
    playback_source: true,
    details: null,
    entities: ENTITIES,
    ...overrides,
  };
}

export function makeDevice(
  overrides: Partial<DeviceResponse> = {},
): DeviceResponse {
  return {
    degraded: false,
    compat: COMPAT,
    node: makeCamera(),
    connections: [makeConnection()],
    ...overrides,
  };
}

function entry(
  title: string,
  overrides: Partial<CatalogEntry> = {},
): CatalogEntry {
  return {
    title,
    summary: `${title} summary.`,
    what_it_does: `What ${title} does.`,
    tradeoffs: "",
    related: [],
    requires: "Any Reolink camera",
    impact: "safe",
    sources: [
      {
        title: "HA docs",
        url: "https://www.home-assistant.io/integrations/reolink/",
      },
    ],
    verification: "verified",
    verified_against: ["ha_docs"],
    ...overrides,
  };
}

export const CATALOG: Catalog = {
  version: 1,
  categories: [
    { id: "detection", title: "Detection tuning", description: "d" },
    { id: "image", title: "Image", description: "i" },
    { id: "lighting", title: "Lights and night vision", description: "l" },
    { id: "streams", title: "Streams and encoding", description: "s" },
    { id: "recording", title: "Recording", description: "r" },
    {
      id: "notifications",
      title: "Notifications and alerts",
      description: "n",
    },
    { id: "system", title: "System and maintenance", description: "y" },
  ],
  entities: {
    light: {
      status_led: entry("Status LED", { related: ["switch.record", "nope.x"] }),
    },
    switch: {
      record: entry("Record", {
        impact: "disruptive",
        disruptive_when: "off",
        impact_note: "Stops recording.",
      }),
      ftp_upload: entry("FTP upload"),
    },
    number: {
      motion_sensitivity: entry("Motion sensitivity", {
        verification: "unverified",
      }),
    },
    select: {
      day_night_mode: entry("Day night mode", {
        impact: "disruptive",
        disruptive_when: ["blackwhite"],
        impact_note: "Forced black and white.",
      }),
    },
    button: {
      reboot: entry("Restart", {
        impact: "disruptive",
        disruptive_when: "any",
        impact_note: "Restarts the camera.",
      }),
    },
    sensor: { wifi_signal: entry("Wi-Fi signal", { impact: "read_only" }) },
    camera: { sub: entry("Fluent", { impact: "read_only" }) },
  },
};

export function makeState(
  entityId: string,
  state: string,
  attributes: Record<string, unknown> = {},
): HassEntity {
  return {
    entity_id: entityId,
    state,
    attributes,
    last_changed: "2026-10-17T00:00:00Z",
    last_updated: "2026-10-17T00:00:00Z",
  };
}

export const STATES: HassEntities = {
  "light.status_led": makeState("light.status_led", "on", {
    supported_color_modes: ["onoff"],
  }),
  "switch.record": makeState("switch.record", "on"),
  "number.motion_sensitivity": makeState("number.motion_sensitivity", "30", {
    min: 1,
    max: 50,
    step: 1,
    unit_of_measurement: "",
    mode: "auto",
  }),
  "select.day_night_mode": makeState("select.day_night_mode", "auto", {
    options: ["auto", "color", "blackwhite"],
  }),
  "button.reboot": makeState("button.reboot", "unknown"),
  "sensor.wifi_signal": makeState("sensor.wifi_signal", "-45", {
    unit_of_measurement: "dBm",
  }),
  "camera.front_yard_fluent": makeState("camera.front_yard_fluent", "idle", {
    entity_picture: "/api/camera_proxy/camera.front_yard_fluent?token=abc",
  }),
  "sensor.elsewhere": makeState("sensor.elsewhere", "1"),
};

export interface ServiceCallRecord {
  domain: string;
  service: string;
  data: Record<string, unknown> | undefined;
  target: { entity_id: string } | undefined;
}

export interface FakeHass extends HomeAssistant {
  sent: Record<string, unknown>[];
  calls: ServiceCallRecord[];
  emit: (event: ProbeEvent) => void;
  emitEvent: (event: unknown) => void;
  unsubscribed: number;
  failSubscribe?: { code: string; message: string };
  failService?: { code: string; message: string };
  responses: Record<string, unknown>;
}

/** A fake hass. callWS answers from `responses` by message type. */
export function makeHass(devices: DevicesResponse, isAdmin = true): FakeHass {
  let listener: ((event: ProbeEvent) => void) | undefined;
  let eventListener: ((event: unknown) => void) | undefined;
  const hass: FakeHass = {
    sent: [],
    calls: [],
    unsubscribed: 0,
    states: { ...STATES },
    responses: {
      "reolink_viewer/devices": devices,
      "reolink_viewer/device": makeDevice(),
      "reolink_viewer/catalog": CATALOG,
      "config/entity_registry/update": { reload_delay: 30 },
      // The Devices page's "Learning what is normal" (Phase 8).
      "reolink_viewer/journal/status": { enabled: false },
      // The timetable's marks (Phase 8.3): learning off, nothing marked.
      "reolink_viewer/unusual/marks": {
        enabled: false,
        marks: [],
        cameras: {},
      },
      // A camera's Overview, "What it has learned" (Phase 8.3): learning off.
      "reolink_viewer/unusual/profile": { enabled: false },
      // The Wall (Phase 9): no layouts saved yet.
      "reolink_viewer/wall/layouts": { layouts: [] },
    },
    user: { is_admin: isAdmin },
    emit: (event) => listener?.(event),
    emitEvent: (event) => eventListener?.(event),
    callWS: <T>(message: Record<string, unknown>) => {
      hass.sent.push(message);
      return Promise.resolve(hass.responses[String(message.type)] as T);
    },
    callService: (domain, service, data, target) => {
      hass.calls.push({ domain, service, data, target });
      if (hass.failService) {
        // HA rejects with plain {code, message} objects, not Errors.
        // eslint-disable-next-line @typescript-eslint/prefer-promise-reject-errors
        return Promise.reject(hass.failService);
      }
      return Promise.resolve(undefined);
    },
    connection: {
      // eslint-disable-next-line @typescript-eslint/no-unnecessary-type-parameters -- HA's signature
      subscribeMessage: <T>(
        callback: (message: T) => void,
        message: Record<string, unknown>,
      ) => {
        hass.sent.push(message);
        if (hass.failSubscribe) {
          // eslint-disable-next-line @typescript-eslint/prefer-promise-reject-errors
          return Promise.reject(hass.failSubscribe);
        }
        listener = callback as (event: ProbeEvent) => void;
        return Promise.resolve(() => {
          hass.unsubscribed += 1;
          listener = undefined;
          return Promise.resolve();
        });
      },
      // eslint-disable-next-line @typescript-eslint/no-unnecessary-type-parameters -- HA's signature
      subscribeEvents: <T>(callback: (event: T) => void, eventType: string) => {
        hass.sent.push({ type: "subscribe_events", event_type: eventType });
        eventListener = callback as (event: unknown) => void;
        return Promise.resolve(() => {
          eventListener = undefined;
          return Promise.resolve();
        });
      },
    },
  };
  return hass;
}

/** HA replaces the hass object (and changed state objects) on every state change. */
export function withStates(hass: FakeHass, changes: HassEntities): FakeHass {
  const next = Object.assign(
    Object.create(Object.getPrototypeOf(hass) as object) as FakeHass,
    hass,
  );
  next.states = { ...hass.states, ...changes };
  return next;
}

/** Text of an element including the shadow roots of its descendants. */
export function deepText(root: Node): string {
  const parts: string[] = [];
  const walk = (node: Node) => {
    if (node.nodeType === Node.TEXT_NODE) {
      parts.push(node.textContent ?? "");
      return;
    }
    if (node instanceof Element && node.shadowRoot) walk(node.shadowRoot);
    node.childNodes.forEach(walk);
  };
  walk(root);
  return parts.join("").replace(/\s+/g, " ");
}

/** All elements matching a selector, searching through shadow roots. */
export function deepQueryAll<T extends Element = HTMLElement>(
  root: Node,
  selector: string,
): T[] {
  const found: T[] = [];
  const walk = (node: Node) => {
    if (node instanceof Element) {
      if (node.matches(selector)) found.push(node as T);
      if (node.shadowRoot) walk(node.shadowRoot);
    }
    node.childNodes.forEach(walk);
  };
  walk(root);
  return found;
}

/**
 * The browser's picture-in-picture, faked: one video at a time, the enter and
 * leave events, and `refuse` to make the next request fail (as a browser does
 * without a click). `restore()` takes it away again.
 */
export function fakePip(): {
  element: () => HTMLVideoElement | null;
  requested: HTMLVideoElement[];
  refuse: (yes: boolean) => void;
  restore: () => void;
} {
  let current: HTMLVideoElement | null = null;
  let refusing = false;
  const requested: HTMLVideoElement[] = [];
  const proto = HTMLVideoElement.prototype as unknown as Record<
    string,
    unknown
  >;
  const before = proto.requestPictureInPicture;
  const leave = () => {
    const was = current;
    current = null;
    was?.dispatchEvent(new Event("leavepictureinpicture"));
  };
  const request = (video: HTMLVideoElement) => {
    requested.push(video);
    if (refusing)
      return Promise.reject(new DOMException("Not allowed", "NotAllowedError"));
    if (current !== video) leave();
    current = video;
    video.dispatchEvent(new Event("enterpictureinpicture"));
    return Promise.resolve({});
  };
  proto.requestPictureInPicture = function (this: HTMLVideoElement) {
    return request(this);
  };
  Object.defineProperty(document, "pictureInPictureEnabled", {
    value: true,
    configurable: true,
  });
  Object.defineProperty(document, "pictureInPictureElement", {
    get: () => current,
    configurable: true,
  });
  Object.defineProperty(document, "exitPictureInPicture", {
    value: () => {
      leave();
      return Promise.resolve();
    },
    configurable: true,
  });
  return {
    element: () => current,
    requested,
    refuse: (yes) => {
      refusing = yes;
    },
    restore: () => {
      leave();
      proto.requestPictureInPicture = before;
      for (const name of [
        "pictureInPictureEnabled",
        "pictureInPictureElement",
        "exitPictureInPicture",
      ]) {
        Reflect.deleteProperty(document, name);
      }
    },
  };
}

const CLEAN_DECODE = { seconds: 180, frames: 1800, errors: 0, windows: 18, windows_with_errors: 0, lines: [], failed: null };

/** A picture integrity report (Phase 13 step 1): live errors, a clean recording. */
export const INTEGRITY_REPORT: IntegrityReport = {
  camera: "Duo 3",
  via: "nvr",
  stream: "sub",
  protocol: "rtsp",
  against: "recording",
  minutes: 3,
  window_s: 10,
  started: "2026-12-07T17:40:00+00:00",
  live: {
    bytes: 12_300_000,
    frames: 1800,
    seconds: 180,
    fps: 10,
    error: null,
    decoded: {
      ...CLEAN_DECODE,
      errors: 3,
      windows_with_errors: 2,
      lines: ["[hevc] Could not find ref with POC 12"],
    },
    error_at: ["2026-12-07T17:40:10+00:00", "2026-12-07T17:41:30+00:00"],
  },
  reference: { stream: "sub", bytes: 11_900_000, why_none: null, decoded: CLEAN_DECODE, error_at: [], capture: null },
  strips: [
    { at: "2026-12-07T17:40:15+00:00", image: "data:image/jpeg;base64,AA==", with_reference: true },
    { at: "2026-12-07T17:40:45+00:00", error: "a frame took too long" },
  ],
  verdict: "decoder errors live, none in the recording: live corruption suspected",
};

/** The same stream over RTSP against HTTP-FLV: errors over RTSP only. */
export const INTEGRITY_FLV_REPORT: IntegrityReport = {
  ...INTEGRITY_REPORT,
  against: "flv",
  reference: {
    stream: "sub",
    bytes: 12_200_000,
    why_none: null,
    decoded: CLEAN_DECODE,
    error_at: [],
    capture: { bytes: 12_200_000, frames: 1800, seconds: 180, fps: 10, error: null },
  },
  verdict: "decoder errors over RTSP, none over HTTP-FLV: reading this stream over RTSP breaks it; HTTP-FLV would not",
};
