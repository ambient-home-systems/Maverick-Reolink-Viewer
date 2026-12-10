// Phase 7.3: a dashboard's view of a camera entity "<camera> (Reolink Viewer)".
//
// Run by tests/test_live_browser.py with: the HA test server's origin, an
// access token (a user who is not an admin) and the camera entity's id, whose
// sub stream is the fake camera's Opus-only stream (Playwright's Chromium has
// no H.264). In the page, what Home Assistant's own cards do: the entity's
// picture from its entity_picture URL, then its capabilities and a WebRTC
// session signalled as Home Assistant's player does (camera/webrtc/*, trickle
// ICE both ways), ended by unsubscribing. Prints one line of JSON.
const { chromium } = require("playwright");

const [origin, token, entityId] = process.argv.slice(2);

async function main() {
  const browser = await chromium.launch({
    args: ["--autoplay-policy=no-user-gesture-required"],
  });
  try {
    const page = await browser.newPage();
    await page.goto(`${origin}/api/`);
    return await page.evaluate(run, { origin, token, entityId });
  } finally {
    await browser.close();
  }
}

// Runs in the page.
async function run({ origin, token, entityId }) {
  const result = { steps: [] };
  const note = (step) => result.steps.push(step);
  const ws = new WebSocket(`${origin.replace(/^http/, "ws")}/api/websocket`);
  let nextId = 1;
  const pending = new Map();
  const listeners = new Map();
  ws.onmessage = (event) => {
    const msg = JSON.parse(event.data);
    if (msg.type === "auth_required")
      ws.send(JSON.stringify({ type: "auth", access_token: token }));
    else if (msg.type === "auth_ok") pending.get("auth")?.();
    else if (msg.type === "result") pending.get(msg.id)?.(msg);
    else if (msg.type === "event") listeners.get(msg.id)?.(msg.event);
  };
  await new Promise((resolve) => pending.set("auth", resolve));
  note("auth");
  const call = (message, onEvent) => {
    const id = nextId++;
    if (onEvent) listeners.set(id, onEvent);
    return new Promise((resolve, reject) => {
      pending.set(id, (msg) =>
        msg.success
          ? resolve({ id, result: msg.result })
          : reject(new Error(msg.error.message)),
      );
      ws.send(JSON.stringify({ id, ...message }));
    });
  };
  const timeout = (ms, value) =>
    new Promise((resolve) => setTimeout(() => resolve(value), ms));

  // ---- The picture, from the entity_picture URL a card loads ----
  const { result: states } = await call({ type: "get_states" });
  const state = states.find((s) => s.entity_id === entityId);
  result.state = state?.state;
  result.name = state?.attributes.friendly_name;
  const began = performance.now();
  const response = await fetch(`${origin}${state.attributes.entity_picture}`);
  const body = new Uint8Array(await response.arrayBuffer());
  result.picture = {
    status: response.status,
    type: response.headers.get("content-type"),
    jpeg: body[0] === 0xff && body[1] === 0xd8,
    ms: Math.round(performance.now() - began),
  };
  note("picture");

  // ---- WebRTC as Home Assistant's player signals it ----
  const { result: capabilities } = await call({
    type: "camera/capabilities",
    entity_id: entityId,
  });
  result.streamTypes = capabilities.frontend_stream_types;
  const { result: config } = await call({
    type: "camera/webrtc/get_client_config",
    entity_id: entityId,
  });
  result.clientIceServers = config.configuration.iceServers?.length ?? 0;
  const pc = new RTCPeerConnection({ iceServers: [] });
  pc.addTransceiver("audio", { direction: "recvonly" });
  let session;
  const early = [];
  const sendCandidate = (candidate) =>
    call({
      type: "camera/webrtc/candidate",
      entity_id: entityId,
      session_id: session,
      candidate: {
        candidate: candidate.candidate,
        sdpMid: candidate.sdpMid,
        sdpMLineIndex: candidate.sdpMLineIndex,
      },
    }).catch((err) => (result.candidateError = err.message));
  pc.onicecandidate = (event) => {
    if (!event.candidate) return;
    if (session) sendCandidate(event.candidate);
    else early.push(event.candidate);
  };
  const connected = new Promise((resolve) => {
    pc.oniceconnectionstatechange = () => {
      if (["connected", "completed"].includes(pc.iceConnectionState))
        resolve(true);
      if (pc.iceConnectionState === "failed") resolve(false);
    };
  });
  const track = new Promise((resolve) => {
    pc.ontrack = (event) => resolve(event.track.kind);
  });
  const offer = await pc.createOffer();
  await pc.setLocalDescription(offer);
  const signals = [];
  const { id: subscription } = await call(
    { type: "camera/webrtc/offer", entity_id: entityId, offer: offer.sdp },
    async (event) => {
      signals.push(event.type);
      if (event.type === "session") {
        session = event.session_id;
        for (const candidate of early.splice(0)) sendCandidate(candidate);
      } else if (event.type === "answer") {
        await pc.setRemoteDescription({ type: "answer", sdp: event.answer });
      } else if (event.type === "candidate") {
        await pc.addIceCandidate(event.candidate);
      } else if (event.type === "error") {
        result.webrtcError = `${event.code}: ${event.message}`;
      }
    },
  );
  result.connected = await Promise.race([connected, timeout(15000, "timeout")]);
  result.track = await Promise.race([track, timeout(5000, "timeout")]);
  await timeout(1500);
  let packets = 0;
  (await pc.getStats()).forEach((s) => {
    if (s.type === "inbound-rtp" && s.kind === "audio")
      packets = s.packetsReceived;
  });
  result.audioPackets = packets;
  result.signals = [...new Set(signals)];
  // The card goes: its player unsubscribes, Home Assistant closes the session.
  await call({ type: "unsubscribe_events", subscription });
  pc.close();
  note("webrtc");
  ws.close();
  return result;
}

main()
  .then((result) => console.log(JSON.stringify(result)))
  .catch((err) => {
    console.log(JSON.stringify({ error: String(err) }));
  });
