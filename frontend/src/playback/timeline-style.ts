/**
 * How the Playback timeline moves, kept on this device (Devices → This device):
 * "centred" keeps the play point in the middle and moves the strip under it;
 * "moving" moves the play point along a still strip.
 */

export type TimelineStyle = "centred" | "moving";

const KEY = "reolink-viewer-timeline";

/** This device's timeline style: centred unless "moving" was chosen. */
export function rememberedTimelineStyle(): TimelineStyle {
  try {
    return localStorage.getItem(KEY) === "moving" ? "moving" : "centred";
  } catch {
    return "centred";
  }
}

/** Keep the timeline style on this device. */
export function rememberTimelineStyle(style: TimelineStyle): void {
  try {
    localStorage.setItem(KEY, style);
  } catch {
    // Not remembered (private browsing): the Playback tab keeps the default.
  }
}
