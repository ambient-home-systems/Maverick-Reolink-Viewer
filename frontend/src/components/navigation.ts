// In-panel navigation, mirrored in the URL hash so back/forward work.

export type Tab = "overview" | "live" | "settings";

export type Route =
  | { view: "list" }
  | { view: "live" }
  | { view: "events"; date?: string }
  | { view: "live-check" }
  | { view: "wall"; layout?: string }
  /** Recordings: a camera (else the one last played), and a time to play. */
  | { view: "playback"; id?: string; at?: number }
  | { view: "device"; id: string; tab: Tab };

export const NAVIGATE_EVENT = "rv-navigate";
/** Go to a view in place of the one shown, adding no history entry (a view completing its own address). */
export const REPLACE_EVENT = "rv-replace-route";
export const TOAST_EVENT = "rv-toast";
/** Fired by the Playback tab's player when the day on show changes: `{ date: "YYYY-MM-DD" }`. */
export const DAY_EVENT = "rv-day";

export interface ToastDetail {
  message: string;
  kind: "info" | "error";
}

export function navigate(from: HTMLElement, route: Route): void {
  from.dispatchEvent(
    new CustomEvent<Route>(NAVIGATE_EVENT, { detail: route, bubbles: true, composed: true }),
  );
}

export function replaceRoute(from: HTMLElement, route: Route): void {
  from.dispatchEvent(
    new CustomEvent<Route>(REPLACE_EVENT, { detail: route, bubbles: true, composed: true }),
  );
}

export function toast(from: HTMLElement, message: string, kind: ToastDetail["kind"] = "info"): void {
  from.dispatchEvent(
    new CustomEvent<ToastDetail>(TOAST_EVENT, {
      detail: { message, kind },
      bubbles: true,
      composed: true,
    }),
  );
}

/** Live is the home view (no hash); the device list is #devices. */
export function routeToHash(route: Route): string {
  if (route.view === "live-check") return "#live-check";
  if (route.view === "wall") return route.layout ? `#wall/${encodeURIComponent(route.layout)}` : "#wall";
  if (route.view === "list") return "#devices";
  if (route.view === "events") return route.date ? `#events/${route.date}` : "#events";
  if (route.view === "live") return "";
  if (route.view === "playback") {
    if (route.id === undefined) return "#playback";
    const at = route.at !== undefined ? `/${String(route.at)}` : "";
    return `#playback/${encodeURIComponent(route.id)}${at}`;
  }
  return `#device/${encodeURIComponent(route.id)}/${route.tab}`;
}

/** An address of the camera page's former Playback tab: #device/<id>/playback[/<ms>]. */
const OLD_PLAYBACK = /^#device\/([^/]+)\/playback(?:\/(\d+))?$/;

/** Whether a hash is an old Playback address (the panel rewrites it to the new one). */
export function isOldPlaybackHash(hash: string): boolean {
  return OLD_PLAYBACK.test(hash);
}

export function routeFromHash(hash: string): Route {
  if (hash === "#live-check") return { view: "live-check" };
  if (hash === "#wall") return { view: "wall" };
  const wall = /^#wall\/([^/]+)$/.exec(hash);
  if (wall?.[1]) return { view: "wall", layout: decodeURIComponent(wall[1]) };
  if (hash === "#devices") return { view: "list" };
  if (hash === "#events") return { view: "events" };
  const day = /^#events\/(\d{4}-\d{2}-\d{2})$/.exec(hash);
  if (day?.[1]) return { view: "events", date: day[1] };
  if (hash === "#playback") return { view: "playback" };
  // Recordings: #playback/<id>, and a time to play: #playback/<id>/<epoch ms>
  // (the camera page's former #device/<id>/playback[/<ms>] opens the same).
  const playback = /^#playback\/([^/]+)(?:\/(\d+))?$/.exec(hash) ?? OLD_PLAYBACK.exec(hash);
  if (playback?.[1]) {
    const id = decodeURIComponent(playback[1]);
    return playback[2] ? { view: "playback", id, at: Number(playback[2]) } : { view: "playback", id };
  }
  const match = /^#device\/([^/]+)(?:\/(overview|live|settings))?$/.exec(hash);
  if (!match?.[1]) return { view: "live" };
  const tab = match[2];
  return {
    view: "device",
    id: decodeURIComponent(match[1]),
    tab: tab === "live" || tab === "settings" ? tab : "overview",
  };
}
