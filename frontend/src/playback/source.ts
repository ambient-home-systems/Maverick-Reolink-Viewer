// What the Playback tab shows for a camera, and which camera it shows: shared
// by the Playback tab (components/playback-view.ts) and its tests.
import { html, nothing, type TemplateResult } from "lit";

import type { BoardCamera } from "../components/live-grid";
import type { CameraNode, DeviceResponse } from "../types";

/**
 * What the Playback tab shows for a camera: its recordings; for recordings
 * kept where they cannot be played here, its events and their pictures; or
 * why there are none to play.
 */
export type PlaybackShown = "playback" | "pictures" | "no-recordings";

/** What the Playback tab shows for this device (undefined: not a camera). */
export function shownPlayback(device: DeviceResponse): PlaybackShown | undefined {
  if (device.node.kind !== "camera") return undefined;
  if (hasPlayback(device)) return "playback";
  // Kept where they cannot be played here: its events, with pictures, from its own search.
  if (device.node.recordings?.where === "elsewhere" && !device.degraded) return "pictures";
  return "no-recordings";
}

/** A camera has playback when one of its connections records (NVR, Hub, SD card). */
export function hasPlayback(device: DeviceResponse): boolean {
  return device.node.kind === "camera" && device.node.connections.some((c) => c.playback_source);
}

/** What keeps the recordings played: the camera's SD card or an NVR. */
export function playbackRecorder(device: DeviceResponse): "camera" | "nvr" {
  const source = device.node.kind === "camera" ? device.node.connections.find((c) => c.playback_source) : undefined;
  return source?.via === "nvr" ? "nvr" : "camera";
}

/**
 * The recordings played are on the camera's own SD card, and Home Assistant
 * cannot reach it now (an NVR keeps its recordings while a camera is away).
 */
export function playbackOffline(device: DeviceResponse): boolean {
  return device.node.kind === "camera" && playbackRecorder(device) === "camera" && device.node.status.online === false;
}

/**
 * A camera with nothing to play here: on the board, its latest snapshot (the
 * camera entity's picture, an HA-signed proxy URL) with why, as a tile says it;
 * what to do beneath, in small text.
 */
export function noRecordings(
  device: DeviceResponse,
  snapshot: string | null,
): { board: TemplateResult; advice: TemplateResult } {
  const node = device.node;
  const name = node.name ?? "This camera";
  const frame = (why: TemplateResult) => html`<div class="frame empty-tab">
    ${snapshot ? html`<img src=${snapshot} alt="Latest snapshot of ${name}" />` : nothing}
    <div class="say" role="status">${why}</div>
  </div>`;
  if (device.degraded) {
    // The panel says why above, and what to do.
    return {
      board: frame(html`<h2>Recordings cannot be played right now</h2>
        <p class="small">
          ${device.compat.ok
            ? `Home Assistant's Reolink integration is not running, so ${name}'s recordings cannot be read.`
            : `Reolink Viewer needs an update to read ${name}'s recordings since Home Assistant's last update.`}
        </p>`),
      advice: html`<p class="advice">Whatever it has recorded plays here again once this is fixed.</p>`,
    };
  }
  return {
    board: frame(html`<h2>No recordings to play</h2>
      <p class="small">${name} keeps no recordings: it has no SD card, and it is not on a Reolink NVR in Home Assistant.</p>`),
    advice: html`<p class="advice">
      To record, put a microSD card in it and format it in the Reolink app, or add it to a Reolink NVR. Its live
      view and pictures work either way.
    </p>`,
  };
}

/** The camera entity's picture (an HA-signed proxy URL, never the camera's address), if it has one. */
export function snapshotUrl(device: DeviceResponse, states: Record<string, { attributes: Record<string, unknown> } | undefined> | undefined): string | null {
  const node = device.node;
  if (node.kind !== "camera" || !node.snapshot_entity_id) return null;
  const picture = states?.[node.snapshot_entity_id]?.attributes.entity_picture;
  return typeof picture === "string" && picture ? picture : null;
}

/** Every entity whose state the page shows. */
export function watchedEntities(device: DeviceResponse): string[] {
  const ids = device.connections.flatMap((c) => c.entities.map((e) => e.entity_id));
  if (device.node.kind === "camera" && device.node.snapshot_entity_id) {
    ids.push(device.node.snapshot_entity_id);
  }
  return ids;
}

// ---- Which camera ----

/** A camera in the Playback tab's picker. */
export interface PickerCamera {
  id: string;
  name: string;
  /** Its number on the live board (none for a camera not on it). */
  number?: number;
  /** It has recordings to play here (the others are dimmed, and say why when chosen). */
  playable: boolean;
}

/** The picker's cameras: in the live board's order with its numbers, then any not on the board. */
export function pickerCameras(cameras: readonly CameraNode[], board: readonly BoardCamera[]): PickerCamera[] {
  const byId = new Map(cameras.map((c) => [c.id, c]));
  const entry = (node: CameraNode, number?: number): PickerCamera => ({
    id: node.id,
    name: node.name ?? board.find((b) => b.id === node.id)?.name ?? "Camera",
    ...(number !== undefined ? { number } : {}),
    playable: node.recordings?.where === "playable",
  });
  const onBoard = [...board]
    .sort((a, b) => a.number - b.number)
    .flatMap((b) => {
      const node = byId.get(b.id);
      return node ? [entry(node, b.number)] : [];
    });
  const numbered = new Set(onBoard.map((c) => c.id));
  return [...onBoard, ...cameras.filter((c) => !numbered.has(c.id)).map((c) => entry(c))];
}

/**
 * The camera the Playback tab opens without one in the address: the one this
 * browser last played, else the first with recordings to play, else the first.
 */
export function defaultCamera(cameras: readonly PickerCamera[], remembered: string | undefined): string | undefined {
  if (remembered && cameras.some((c) => c.id === remembered)) return remembered;
  return (cameras.find((c) => c.playable) ?? cameras.at(0))?.id;
}

const KEY = "reolink-viewer-playback-camera";

/** The camera this browser last played. */
export function rememberedCamera(): string | undefined {
  try {
    return localStorage.getItem(KEY) ?? undefined;
  } catch {
    return undefined;
  }
}

/** Keep the camera played on this device. */
export function rememberCamera(id: string): void {
  try {
    localStorage.setItem(KEY, id);
  } catch {
    // Not remembered (private browsing): the Playback tab opens the first camera.
  }
}
