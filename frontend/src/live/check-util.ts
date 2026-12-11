// Pure helpers of the live check (live/check.ts): codecs to ask go2rtc for,
// ICE servers and candidate pairs described without addresses, and the
// report's arithmetic.
import type { IceServer, LiveCacheState, StreamEncoding } from "../types";

/** Saved reports share the playback check's store; this marks a live one. */
export const LIVE_REPORT_PREFIX = "Live check · ";

/** The codecs go2rtc may send over MSE, if the browser takes them. */
export const MSE_CODECS = [
  "avc1.640029",
  "avc1.64002A",
  "avc1.640033",
  "hvc1.1.6.L153.B0",
  "mp4a.40.2",
  "mp4a.40.5",
  "flac",
  "opus",
] as const;

/** go2rtc's MSE request: the codecs this browser's MSE accepts, comma-separated. */
export function mseCodecs(isTypeSupported: (type: string) => boolean, videoOnly = false): string {
  return MSE_CODECS.filter(
    (codec) => (!videoOnly || /^(avc1|hvc1)\./.test(codec)) && isTypeSupported(`video/mp4; codecs="${codec}"`),
  ).join(",");
}

/** Where a saved report was made, from its first lines: "v0.5.4 · Chrome 155 (macOS)". */
export function reportSource(text: string): string {
  const version = /live check (v[\w.-]+)/.exec(text)?.[1];
  const browser = /^Browser: (.+?)(?: · |$)/m.exec(text)?.[1];
  return [version, browser].filter((part) => part !== undefined).join(" · ");
}

/** "2 STUN, 1 TURN (Nabu Casa)": kinds and providers, never addresses or credentials. */
export function describeIceServers(servers: readonly IceServer[]): string {
  let stun = 0;
  let turn = 0;
  let nabuCasa = false;
  for (const server of servers) {
    for (const url of Array.isArray(server.urls) ? server.urls : [server.urls]) {
      if (/^turns?:/i.test(url)) turn += 1;
      else if (/^stun:/i.test(url)) stun += 1;
      if (/nabucasa|nabu\.casa/i.test(url)) nabuCasa = true;
    }
  }
  const parts = [`${stun} STUN`, `${turn} TURN${nabuCasa && turn ? " (Nabu Casa)" : ""}`];
  return parts.join(", ");
}

/** HA's ICE servers in the form RTCPeerConnection takes. */
export function rtcIceServers(servers: readonly IceServer[]): RTCIceServer[] {
  return servers.map((server) => ({
    urls: server.urls,
    ...(server.username ? { username: server.username } : {}),
    ...(server.credential ? { credential: server.credential } : {}),
  }));
}

export interface PairInfo {
  /** e.g. "host/udp", "relay/udp (TURN over tcp)". */
  local?: string;
  remote?: string;
  rttMs?: number;
  codec?: string;
  width?: number;
  height?: number;
  framesDecoded?: number;
}

/** The selected candidate pair and the video track's codec, from getStats(). */
export function pairInfo(stats: RTCStatsReport): PairInfo {
  const all = new Map<string, Record<string, unknown>>();
  stats.forEach((value: Record<string, unknown>) => {
    all.set(String(value.id), value);
  });
  let pair: Record<string, unknown> | undefined;
  for (const value of all.values()) {
    if (value.type === "transport" && typeof value.selectedCandidatePairId === "string") {
      pair = all.get(value.selectedCandidatePairId);
    }
  }
  pair ??= [...all.values()].find((v) => v.type === "candidate-pair" && v.nominated && v.state === "succeeded");
  const info: PairInfo = {};
  const describe = (id: unknown): string | undefined => {
    const candidate = all.get(String(id));
    if (!candidate) return undefined;
    const type = typeof candidate.candidateType === "string" ? candidate.candidateType : "?";
    const protocol = typeof candidate.protocol === "string" ? candidate.protocol : "?";
    const relay = typeof candidate.relayProtocol === "string" ? ` (TURN over ${candidate.relayProtocol})` : "";
    return `${type}/${protocol}${relay}`;
  };
  if (pair) {
    const local = describe(pair.localCandidateId);
    const remote = describe(pair.remoteCandidateId);
    if (local) info.local = local;
    if (remote) info.remote = remote;
    if (typeof pair.currentRoundTripTime === "number") info.rttMs = Math.round(pair.currentRoundTripTime * 1000);
  }
  for (const value of all.values()) {
    if (value.type === "inbound-rtp" && value.kind === "video") {
      const codec = all.get(String(value.codecId));
      if (codec && typeof codec.mimeType === "string") info.codec = codec.mimeType.replace(/^video\//, "").toLowerCase();
      if (typeof value.frameWidth === "number") info.width = value.frameWidth;
      if (typeof value.frameHeight === "number") info.height = value.frameHeight;
      if (typeof value.framesDecoded === "number") info.framesDecoded = value.framesDecoded;
    }
  }
  return info;
}

/** "1.23 s" (or "–"). */
export function seconds(ms: number | undefined): string {
  return ms === undefined ? "–" : `${(ms / 1000).toFixed(2)} s`;
}

export function median(values: readonly number[]): number | undefined {
  if (!values.length) return undefined;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : ((sorted[mid - 1] ?? 0) + (sorted[mid] ?? 0)) / 2;
}

/** "; key frames every 4.00 s; parameter sets: same; feed ended 1× (why); feed opened 9.10 s before". */
export function cacheLabel(cache: LiveCacheState | null | undefined): string {
  if (!cache) return "";
  const parts = [
    cache.key_interval_ms !== null ? `key frames every ${seconds(cache.key_interval_ms)}` : undefined,
    cache.parameter_sets !== null ? `parameter sets: ${cache.parameter_sets}` : undefined,
    cache.frame_order ? `frame order: ${cache.frame_order}` : undefined,
    cache.ends ? `feed ended ${String(cache.ends)}× (${cache.last_end ?? "?"})` : undefined,
    `feed opened ${seconds(cache.age_ms)} before`,
  ].filter(Boolean);
  return parts.length ? `; ${parts.join("; ")}` : "";
}

/** "sub (h264, 640×360, 15 fps, 512 kbps)". */
export function streamLabel(kind: string, encoding: StreamEncoding | null | undefined): string {
  if (!encoding) return kind;
  const parts = [
    encoding.codec,
    encoding.width && encoding.height ? `${encoding.width}×${encoding.height}` : undefined,
    encoding.frame_rate ? `${encoding.frame_rate} fps` : undefined,
    encoding.bit_rate ? `${encoding.bit_rate} kbps` : undefined,
  ].filter(Boolean);
  return parts.length ? `${kind} (${parts.join(", ")})` : kind;
}

/** The websocket URL of a path on this page's server. */
export function wsUrl(path: string, base: string): string {
  const url = new URL(path, base);
  url.protocol = url.protocol === "https:" ? "wss:" : "ws:";
  return url.toString();
}
