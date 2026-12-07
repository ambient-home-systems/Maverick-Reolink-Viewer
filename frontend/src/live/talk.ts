// Talk through a camera (Phase 12c): Home Assistant's own two-way audio.
//
// Home Assistant 2026.11 added talking through cameras (a Labs preview, "Two-way
// audio"): the camera's live view in its dialog has "Start talking", sending the
// microphone over WebRTC (go2rtc) to the camera. Reolink cameras get it with the
// integration's protocol set to RTSP. The owner's test (2026-12-07) found it
// works through the battery Doorbell, as Reolink Viewer's own talk (v0.71.0)
// did, so the panel's Talk button opens that dialog instead of talking itself.
import type { HomeAssistant, LiveCamera } from "../types";

interface CameraCapabilities {
  frontend_stream_types?: string[];
  /** Home Assistant 2026.11 and later; true when its dialog offers "Start talking". */
  two_way_audio?: boolean;
}

/** Each camera entity's answer, kept for the page's life (it changes with Labs or options only). */
const known = new Map<string, Promise<boolean>>();

/** Whether Home Assistant offers talk on a camera entity (two-way audio, over WebRTC). */
export function talksThrough(hass: HomeAssistant, entityId: string): Promise<boolean> {
  let answer = known.get(entityId);
  if (!answer) {
    answer = hass
      .callWS<CameraCapabilities>({
        type: "camera/capabilities",
        entity_id: entityId,
      })
      .then((capabilities) => capabilities.two_way_audio === true)
      .catch(() => false);
    known.set(entityId, answer);
  }
  return answer;
}

/** Forget what was asked (the tests, and a page that wants to ask again). */
export function forgetTalk(): void {
  known.clear();
}

/**
 * The camera entity Home Assistant offers talk on for this camera, if any: its
 * own (direct) connection's first, then an NVR's; the sub stream's, then the main.
 */
export async function talkEntity(hass: HomeAssistant, camera: LiveCamera): Promise<string | undefined> {
  const entities: string[] = [];
  const connections = [...camera.connections].sort((a, b) => Number(a.via !== "direct") - Number(b.via !== "direct"));
  for (const connection of connections) {
    for (const stream of ["sub", "main"] as const) {
      const entityId = connection.streams[stream]?.entity_id;
      if (entityId && !entities.includes(entityId)) entities.push(entityId);
    }
  }
  for (const entityId of entities) {
    if (await talksThrough(hass, entityId)) return entityId;
  }
  return undefined;
}

/** Open Home Assistant's dialog of a camera entity (its live view, with "Start talking"). */
export function openCameraDialog(from: HTMLElement, entityId: string): void {
  from.dispatchEvent(
    new CustomEvent("hass-more-info", {
      detail: { entityId },
      bubbles: true,
      composed: true,
    }),
  );
}
