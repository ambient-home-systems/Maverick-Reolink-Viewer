"""Websocket commands for live view (``reolink_viewer/live/*``).

- ``live/status``: go2rtc's state (and, for admins, its last log lines).
- ``live/cameras``: every camera's connections and streams, with the Home
  Assistant camera entity of each (the live check compares against them),
  which streams are kept warm, and each camera's keep-warm switch.
- ``live/webrtc``: a WebRTC session, as a subscription. The browser's offer
  goes to go2rtc with Home Assistant's ICE servers (``web_rtc``, which adds
  Nabu Casa's TURN for subscribers); go2rtc's answer and ICE candidates come
  back as events, the browser's candidates go through ``live/candidate``
  (trickle ICE). Unsubscribing ends the session.
- ``live/mse`` and ``live/frame``: signed URLs of the MSE websocket and of a
  frame (see live/views).
- ``live/images``: the cameras' last pictures (``images.py``), as a
  subscription: an event with every camera's signed picture URL, then one
  per new picture. While anyone subscribes, pictures are taken.
- ``live/state``: whether a stream is running in go2rtc (no source URL), and
  its key-frame cache.
- ``live/preload`` (admin): keep a stream warm (its feed open, a key frame
  cached), or stop.
- ``live/capacity`` (admin): the capacity test of a host, as a subscription.
- ``live/integrity`` (admin): the picture integrity check of one camera
  stream (Phase 13 step 1, ``integrity.py``), as a subscription.
- ``live/soak``: the soak run, the samples since it started (or a time;
  with no run, every sample kept), and one taken now once live view is up
  (``soak.py``).
- ``live/soak/count``: what a grid counted since it last reported, added to
  the soak run (which it starts if there is none).
- ``live/soak/start``: start the soak run over.
"""

import asyncio
from datetime import timedelta
import json
import logging
from pathlib import Path
from typing import Any

from aiohttp import WSMsgType
import probatio

from custom_components.reolink_viewer import devices
from custom_components.reolink_viewer.const import DOMAIN, INTEGRITY_DIR
from custom_components.reolink_viewer.models import ReolinkViewerConfigEntry
from custom_components.reolink_viewer.unusual.events import SUBJECTS
from custom_components.reolink_viewer.views import LiveGrant, LiveImageGrant, sign
from homeassistant.components import websocket_api
from homeassistant.components.ffmpeg import get_ffmpeg_manager
from homeassistant.components.web_rtc import async_get_ice_servers
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers import entity_registry as er
from homeassistant.helpers.aiohttp_client import async_get_clientsession
from homeassistant.util.ssl import SSLCipherList

from .capacity import (
    MAX_MAINS,
    CapacityError,
    CapacityTest,
    SlotsBusyError,
    busy_reason,
)
from .go2rtc import Go2rtcError, redact
from .images import CameraImage
from .integrity import (
    AGAINST,
    AGAINST_RECORDING,
    DEFAULT_MINUTES,
    MAX_MINUTES,
    MIN_MINUTES,
    IntegrityCheck,
    IntegrityError,
)
from .service import MAX_EARLY_CANDIDATES, LiveService, WebRtcSession
from .soak import KEEP, MAX_CAMERAS, SAMPLE_S, WARMUP_S
from .streams import YIELDED, LiveError, LiveStream
from .views import LIVE_FRAME_PATH, LIVE_IMAGE_PATH, LIVE_MSE_PATH
from .warm import keep_warm_unique_id

_LOGGER = logging.getLogger(__name__)

ERR_NOT_LOADED = "not_loaded"
ERR_LIVE = "live_failed"
STREAM = probatio.In(list(devices.LIVE_STREAMS))
# A signed live URL only has to last until the browser opens it.
LIVE_URL_TTL = timedelta(minutes=2)
# A picture's URL lasts while a page may show it (a new picture, a new URL).
LIVE_IMAGE_TTL = timedelta(minutes=10)


@callback
def async_register_live_commands(hass: HomeAssistant) -> None:
    """Register the live view commands."""
    for command in (
        ws_live_status,
        ws_live_cameras,
        ws_live_webrtc,
        ws_live_candidate,
        ws_live_mse,
        ws_live_frame,
        ws_live_images,
        ws_live_state,
        ws_live_preload,
        ws_live_capacity,
        ws_live_integrity,
        ws_live_soak,
        ws_live_soak_count,
        ws_live_soak_start,
        ws_live_card_log,
        ws_live_card_log_add,
        ws_live_card_log_clear,
    ):
        websocket_api.async_register_command(hass, command)


def _live(
    hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg_id: int
) -> tuple[ReolinkViewerConfigEntry, LiveService] | None:
    entries: list[ReolinkViewerConfigEntry] = hass.config_entries.async_loaded_entries(
        DOMAIN
    )
    if not entries or entries[0].runtime_data.live is None:
        connection.send_error(msg_id, ERR_NOT_LOADED, "Reolink Viewer is not loaded")
        return None
    return entries[0], entries[0].runtime_data.live


def _stream(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
) -> LiveStream | None:
    """Resolve a camera connection and stream, or send the error."""
    try:
        source = devices.async_live_source(hass, msg["connection_id"])
    except devices.DeviceNotFoundError:
        connection.send_error(
            msg["id"], websocket_api.ERR_NOT_FOUND, "Camera connection not found"
        )
        return None
    return LiveStream(source, msg["stream"])


_STREAM_SCHEMA: dict[probatio.Marker | str, Any] = {
    probatio.Required("connection_id"): str,
    probatio.Required("stream"): STREAM,
}
# HD in a Wall tile (Phase 9 step 3): a stream not running yet starts only on a
# free stream slot, and ends when another stream needs the slot.
_SPARE: dict[probatio.Marker | str, Any] = {
    probatio.Optional("spare", default=False): bool,
}


@callback
@websocket_api.websocket_command({probatio.Required("type"): f"{DOMAIN}/live/status"})
def ws_live_status(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
) -> None:
    """Return go2rtc's state and the running streams."""
    if (resolved := _live(hass, connection, msg["id"])) is None:
        return
    admin = bool(connection.user and connection.user.is_admin)
    connection.send_result(msg["id"], resolved[1].status(admin=admin))


@callback
@websocket_api.websocket_command({probatio.Required("type"): f"{DOMAIN}/live/cameras"})
def ws_live_cameras(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
) -> None:
    """Return every camera's connections and live streams (and which are warm)."""
    if (resolved := _live(hass, connection, msg["id"])) is None:
        return
    warm = set(resolved[1].relay.warm_streams())
    cameras = devices.async_live_cameras(
        hass, warm=lambda source, kind: LiveStream(source, kind).name in warm
    )
    entities = er.async_get(hass)
    # Phase 9 step 4: each camera's detection sensors, by entity id, with the
    # event type each stands for, so a Wall tile lights up while one is on.
    detection: dict[str, dict[str, str]] = {}
    for sensor in devices.async_detection_sensors(hass).values():
        detection.setdefault(sensor.camera_id, {})[sensor.entity_id] = event_type(
            sensor.kind
        )
    for camera in cameras:
        camera["keep_warm_entity"] = entities.async_get_entity_id(
            "switch", DOMAIN, keep_warm_unique_id(camera["id"])
        )
        camera["detection"] = detection.get(camera["id"], {})
    connection.send_result(msg["id"], {"cameras": cameras})


def event_type(kind: str) -> str:
    """Return the event type a detection sensor's kind stands for (PERSON, ...)."""
    return SUBJECTS.get(kind, kind).upper()


@websocket_api.websocket_command(
    {
        probatio.Required("type"): f"{DOMAIN}/live/webrtc",
        **_STREAM_SCHEMA,
        **_SPARE,
        probatio.Required("offer"): str,
    }
)
@websocket_api.async_response
async def ws_live_webrtc(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
) -> None:
    """Start a WebRTC session; events: session, answer, candidate, error, closed."""
    if (resolved := _live(hass, connection, msg["id"])) is None:
        return
    if (stream := _stream(hass, connection, msg)) is None:
        return
    live = resolved[1]
    session = live.new_session(id(connection))

    def send(event: dict[str, Any]) -> None:
        connection.send_message(websocket_api.event_message(msg["id"], event))

    async def run() -> None:
        began = asyncio.get_running_loop().time()

        def elapsed() -> float:
            return round((asyncio.get_running_loop().time() - began) * 1000, 1)

        hold = None
        yielded = False

        def give_back() -> None:
            # The spare slot is asked back: close go2rtc's session, saying why.
            nonlocal yielded
            yielded = True
            if session.ws is not None:
                hass.async_create_task(session.ws.close())

        try:
            server = await live.async_server()
            hold = await live.registry.async_hold(
                stream, on_yield=give_back if msg["spare"] else None
            )
            timing = {"hold_ms": elapsed()}
            async with server.ws(stream.name) as ws:
                await ws.send_json(
                    {
                        "type": "webrtc",
                        "value": {
                            "type": "offer",
                            "sdp": msg["offer"],
                            "ice_servers": _ice_servers(hass),
                        },
                    }
                )
                # The browser's candidates follow the offer, never precede it.
                while session.early:
                    candidate = session.early.pop(0)
                    await ws.send_json({"type": "webrtc/candidate", "value": candidate})
                session.ws = ws
                async for message in ws:
                    if message.type is not WSMsgType.TEXT or yielded:
                        break
                    event = _relay(message.data, timing, elapsed)
                    if event is not None:
                        send(event)
                        if event["type"] == "error":
                            # go2rtc gave up on the session (e.g. no codec in common).
                            break
                # Over: no more candidates for it, while the socket closes.
                live.sessions.pop(session.session_id, None)
            send(
                {"type": "error", "message": YIELDED} if yielded else {"type": "closed"}
            )
        except (LiveError, Go2rtcError) as err:
            send({"type": "error", "message": redact(str(err))})
        finally:
            live.sessions.pop(session.session_id, None)
            if hold is not None:
                hold.release()

    # Ack first: the task starts eagerly and may send events right away.
    connection.send_result(msg["id"])
    send({"type": "session", "session_id": session.session_id})
    task = hass.async_create_background_task(run(), "reolink_viewer live webrtc")
    connection.subscriptions[msg["id"]] = task.cancel


def _relay(data: str, timing: dict[str, float], elapsed: Any) -> dict[str, Any] | None:
    """Turn a go2rtc websocket message into an event for the browser."""
    try:
        message = json.loads(data)
    except ValueError:
        return None
    if not isinstance(message, dict):
        return None
    kind, value = message.get("type"), message.get("value")
    if kind == "webrtc" and isinstance(value, dict) and value.get("type") == "answer":
        timing["answer_ms"] = elapsed()
        return {"type": "answer", "sdp": str(value.get("sdp", "")), "timing": timing}
    if kind == "webrtc/candidate" and isinstance(value, str):
        return {"type": "candidate", "candidate": value}
    if kind == "error":
        return {"type": "error", "message": redact(str(value))}
    return None


def _ice_servers(hass: HomeAssistant) -> list[dict[str, Any]]:
    """Home Assistant's ICE servers, as go2rtc wants them (URLs as a list)."""
    servers = []
    for server in async_get_ice_servers(hass):
        item = server.to_dict()
        urls = item.get("urls")
        item["urls"] = [urls] if isinstance(urls, str) else list(urls or [])
        servers.append(item)
    return servers


@websocket_api.websocket_command(
    {
        probatio.Required("type"): f"{DOMAIN}/live/candidate",
        probatio.Required("session_id"): str,
        probatio.Required("candidate"): str,
    }
)
@websocket_api.async_response
async def ws_live_candidate(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
) -> None:
    """Pass a browser's ICE candidate to go2rtc (trickle ICE)."""
    if (resolved := _live(hass, connection, msg["id"])) is None:
        return
    session: WebRtcSession | None = resolved[1].sessions.get(msg["session_id"])
    if session is None or session.owner != id(connection):
        connection.send_error(msg["id"], websocket_api.ERR_NOT_FOUND, "No such session")
        return
    if session.ws is None:
        if len(session.early) < MAX_EARLY_CANDIDATES:
            session.early.append(msg["candidate"])
    else:
        try:
            await session.ws.send_json(
                {"type": "webrtc/candidate", "value": msg["candidate"]}
            )
        except ConnectionError:
            connection.send_error(
                msg["id"], websocket_api.ERR_NOT_FOUND, "The session has ended"
            )
            return
    connection.send_result(msg["id"])


def _signed(
    hass: HomeAssistant,
    live_entry: ReolinkViewerConfigEntry,
    base: str,
    stream: LiveStream,
    *,
    spare: bool = False,
) -> str:
    token = live_entry.runtime_data.grants.issue(
        LiveGrant(stream, spare=spare), LIVE_URL_TTL
    )
    return sign(hass, base, token, LIVE_URL_TTL)


@callback
@websocket_api.websocket_command(
    {probatio.Required("type"): f"{DOMAIN}/live/mse", **_STREAM_SCHEMA, **_SPARE}
)
def ws_live_mse(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
) -> None:
    """Return the signed path of a stream's MSE websocket."""
    if (resolved := _live(hass, connection, msg["id"])) is None:
        return
    if (stream := _stream(hass, connection, msg)) is None:
        return
    connection.send_result(
        msg["id"],
        {"path": _signed(hass, resolved[0], LIVE_MSE_PATH, stream, spare=msg["spare"])},
    )


@callback
@websocket_api.websocket_command(
    {probatio.Required("type"): f"{DOMAIN}/live/frame", **_STREAM_SCHEMA}
)
def ws_live_frame(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
) -> None:
    """Return the signed path of a frame of a stream."""
    if (resolved := _live(hass, connection, msg["id"])) is None:
        return
    if (stream := _stream(hass, connection, msg)) is None:
        return
    connection.send_result(
        msg["id"], {"path": _signed(hass, resolved[0], LIVE_FRAME_PATH, stream)}
    )


@callback
@websocket_api.websocket_command(
    {
        probatio.Required("type"): f"{DOMAIN}/live/images",
        # A dashboard card watches its own camera only.
        probatio.Optional("camera_ids"): [str],
    }
)
def ws_live_images(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
) -> None:
    """Watch the cameras' last pictures (signed URLs), as a subscription."""
    if (resolved := _live(hass, connection, msg["id"])) is None:
        return
    live_entry, live = resolved
    cameras = frozenset(msg["camera_ids"]) if "camera_ids" in msg else None
    # Later events are sent from a background task: sign for this user.
    refresh_token_id = connection.refresh_token_id

    def describe(camera_id: str, image: CameraImage) -> dict[str, Any]:
        token = live_entry.runtime_data.grants.issue(
            LiveImageGrant(camera_id), LIVE_IMAGE_TTL
        )
        url = sign(
            hass,
            LIVE_IMAGE_PATH,
            token,
            LIVE_IMAGE_TTL,
            refresh_token_id=refresh_token_id,
        )
        return {"url": url, "taken": round(image.taken * 1000)}

    @callback
    def new_image(camera_id: str, image: CameraImage) -> None:
        connection.send_message(
            websocket_api.event_message(
                msg["id"], {"images": {camera_id: describe(camera_id, image)}}
            )
        )

    watch = live.images.watch(new_image, cameras)
    connection.subscriptions[msg["id"]] = watch.close
    connection.send_result(msg["id"])
    connection.send_message(
        websocket_api.event_message(
            msg["id"],
            {
                "images": {
                    camera_id: describe(camera_id, image)
                    for camera_id, image in live.images.images(cameras).items()
                }
            },
        )
    )


@websocket_api.websocket_command(
    {
        probatio.Required("type"): f"{DOMAIN}/live/soak",
        probatio.Optional("since"): int,
    }
)
@websocket_api.async_response
async def ws_live_soak(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
) -> None:
    """Return the soak run, the samples since it started (or a time), and one now.

    While live view may still be coming up after Home Assistant started, no
    sample is taken now (``now`` is None): it would count what is not up yet.
    """
    if (resolved := _live(hass, connection, msg["id"])) is None:
        return
    soak = resolved[1].soak
    now = None if soak.warming_up else await soak.async_sample()
    run = soak.run
    # Since the run started; with no run yet, every sample kept.
    since = msg.get("since", run["started_at"] if run else 0)
    connection.send_result(
        msg["id"],
        {
            "sample_s": SAMPLE_S,
            "keep_s": KEEP * SAMPLE_S,
            "warmup_s": WARMUP_S,
            "started_at": soak.started_at,
            "run": run,
            "samples": soak.samples(since),
            "now": now,
        },
    )


# What a page may say about itself, and what one report may add.
_SOAK_DEVICE = probatio.All(str, probatio.Length(min=1, max=64))
_SOAK_MS = probatio.All(int, probatio.Range(min=0, max=7 * 24 * 3_600_000))
_SOAK_COUNT = probatio.All(int, probatio.Range(min=0, max=100_000))


@callback
@websocket_api.websocket_command(
    {
        probatio.Required("type"): f"{DOMAIN}/live/soak/count",
        probatio.Required("device"): _SOAK_DEVICE,
        probatio.Optional("opens", default=0): _SOAK_COUNT,
        probatio.Optional("open_ms", default=0): _SOAK_MS,
        probatio.Optional("visible_ms", default=0): _SOAK_MS,
        probatio.Optional("tiles", default=list): probatio.All(
            [
                {
                    probatio.Required("camera"): probatio.All(
                        str, probatio.Length(min=1, max=128)
                    ),
                    probatio.Optional("plays", default=0): _SOAK_COUNT,
                    probatio.Optional("drops", default=0): _SOAK_COUNT,
                    probatio.Optional("failures", default=0): _SOAK_COUNT,
                }
            ],
            probatio.Length(max=MAX_CAMERAS),
        ),
    }
)
def ws_live_soak_count(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
) -> None:
    """Add what a grid counted since it last reported to the soak run."""
    if (resolved := _live(hass, connection, msg["id"])) is None:
        return
    run = resolved[1].soak.count(
        msg["device"],
        opens=msg["opens"],
        open_ms=msg["open_ms"],
        visible_ms=msg["visible_ms"],
        tiles=msg["tiles"],
    )
    connection.send_result(msg["id"], {"started_at": run["started_at"]})


@callback
@websocket_api.websocket_command(
    {
        probatio.Required("type"): f"{DOMAIN}/live/soak/start",
        probatio.Required("device"): _SOAK_DEVICE,
        probatio.Optional("grid_open", default=False): bool,
    }
)
def ws_live_soak_start(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
) -> None:
    """Start the soak run over (the grid open on the page asking, or not)."""
    if (resolved := _live(hass, connection, msg["id"])) is None:
        return
    run = resolved[1].soak.start_over(msg["device"], grid_open=msg["grid_open"])
    connection.send_result(msg["id"], {"run": run})


# One event a dashboard card's page saw (live/card_log.py): when (epoch ms),
# what, which card, and a few words.
_CARD_EVENT = probatio.Schema(
    {
        probatio.Required("at"): probatio.All(int, probatio.Range(min=0)),
        probatio.Required("what"): probatio.All(str, probatio.Length(min=1, max=40)),
        probatio.Optional("card"): probatio.All(str, probatio.Length(max=80)),
        probatio.Optional("detail"): probatio.All(str, probatio.Length(max=200)),
    }
)


@callback
@websocket_api.websocket_command({probatio.Required("type"): f"{DOMAIN}/live/card_log"})
def ws_live_card_log(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
) -> None:
    """Return what the dashboard cards saw, per device."""
    if (resolved := _live(hass, connection, msg["id"])) is None:
        return
    connection.send_result(msg["id"], {"devices": resolved[1].card_log.logs()})


@callback
@websocket_api.websocket_command(
    {
        probatio.Required("type"): f"{DOMAIN}/live/card_log/add",
        probatio.Required("device"): _SOAK_DEVICE,
        probatio.Required("events"): probatio.All(
            [_CARD_EVENT], probatio.Length(max=300)
        ),
    }
)
def ws_live_card_log_add(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
) -> None:
    """Add what a page's dashboard cards saw since its last report."""
    if (resolved := _live(hass, connection, msg["id"])) is None:
        return
    resolved[1].card_log.add(msg["device"], msg["events"])
    connection.send_result(msg["id"])


@callback
@websocket_api.websocket_command(
    {probatio.Required("type"): f"{DOMAIN}/live/card_log/clear"}
)
def ws_live_card_log_clear(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
) -> None:
    """Start the cards' log over (before a night's check, say)."""
    if (resolved := _live(hass, connection, msg["id"])) is None:
        return
    resolved[1].card_log.clear()
    connection.send_result(msg["id"])


@websocket_api.websocket_command(
    {probatio.Required("type"): f"{DOMAIN}/live/state", **_STREAM_SCHEMA}
)
@websocket_api.async_response
async def ws_live_state(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
) -> None:
    """Return whether a stream runs in go2rtc, who holds it, and its cache."""
    if (resolved := _live(hass, connection, msg["id"])) is None:
        return
    if (stream := _stream(hass, connection, msg)) is None:
        return
    live = resolved[1]
    try:
        server = await live.async_server()
        state = await server.async_stream_state(stream.name)
    except Go2rtcError as err:
        connection.send_error(msg["id"], ERR_LIVE, redact(str(err)))
        return
    connection.send_result(
        msg["id"],
        {
            "state": state,
            "holds": live.registry.running().get(stream.name, 0),
            "preloaded": stream.name in live.relay.warm_streams(),
            "cache": live.relay.state(stream),
        },
    )


@websocket_api.websocket_command(
    {
        probatio.Required("type"): f"{DOMAIN}/live/preload",
        **_STREAM_SCHEMA,
        probatio.Required("enabled"): bool,
    }
)
@websocket_api.require_admin
@websocket_api.async_response
async def ws_live_preload(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
) -> None:
    """Keep a stream warm (its feed open, a key frame cached), or stop.

    Turning it on returns once the first key frame is cached (or after
    ``relay.KEY_FRAME_TIMEOUT``); ``key_frame`` says whether one is.
    """
    if (resolved := _live(hass, connection, msg["id"])) is None:
        return
    if (stream := _stream(hass, connection, msg)) is None:
        return
    live = resolved[1]
    try:
        await live.async_server()
        key_frame = await live.relay.async_keep_warm(stream, msg["enabled"])
    except (LiveError, Go2rtcError) as err:
        connection.send_error(msg["id"], ERR_LIVE, redact(str(err)))
        return
    connection.send_result(
        msg["id"], {"preloaded": live.relay.warm_streams(), "key_frame": key_frame}
    )


@websocket_api.websocket_command(
    {
        probatio.Required("type"): f"{DOMAIN}/live/capacity",
        probatio.Required("host_id"): str,
        probatio.Optional("include_main", default=True): bool,
        probatio.Optional("include_fill", default=True): bool,
        probatio.Optional("mains", default=1): probatio.All(
            int, probatio.Range(min=1, max=MAX_MAINS)
        ),
    }
)
@websocket_api.require_admin
@websocket_api.async_response
async def ws_live_capacity(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
) -> None:
    """Run the capacity test of a host; events: progress, then result or error."""
    if (resolved := _live(hass, connection, msg["id"])) is None:
        return
    entry, live = resolved
    sources = devices.async_host_live_sources(hass, msg["host_id"])
    if not sources:
        connection.send_error(
            msg["id"], websocket_api.ERR_NOT_FOUND, "No cameras on that host"
        )
        return

    if live.capacity_lock.locked():
        connection.send_error(msg["id"], ERR_LIVE, "A capacity test is running")
        return

    def send(event: dict[str, Any]) -> None:
        connection.send_message(websocket_api.event_message(msg["id"], event))

    async def run() -> None:
        async with live.capacity_lock:
            await test()

    host_id = sources[0].entry_id
    scheduler = entry.runtime_data.scheduler

    async def test() -> None:
        try:
            server = await live.async_server()
            test = CapacityTest(
                hass,
                scheduler,
                server,
                async_get_clientsession(
                    hass, verify_ssl=False, ssl_cipher=SSLCipherList.INSECURE
                ),
                sources,
                include_main=msg["include_main"],
                include_fill=msg["include_fill"],
                mains=msg["mains"],
                progress=lambda text: send({"type": "progress", "message": text}),
            )
            # The cameras kept warm hold most of the host's slots: set aside.
            async with live.relay.async_set_aside(host_id) as aside:
                if aside:
                    cameras = f"{aside} camera{'s' if aside > 1 else ''}"
                    send(
                        {
                            "type": "progress",
                            "message": f"set aside the {cameras} kept warm until "
                            "the test ends",
                        }
                    )
                report = await test.async_run()
            report["warm_set_aside"] = aside
            send({"type": "result", "report": report})
        except SlotsBusyError:
            in_use = scheduler.host(host_id).streams.stats()["streams"]
            message, advice = busy_reason(live.registry.held(host_id), in_use)
            send({"type": "error", "message": message, "advice": advice})
        except (CapacityError, LiveError, Go2rtcError) as err:
            send({"type": "error", "message": redact(str(err))})
        except Exception as err:
            _LOGGER.exception("Live capacity test failed")
            send({"type": "error", "message": redact(str(err) or type(err).__name__)})

    connection.send_result(msg["id"])
    task = hass.async_create_background_task(run(), "reolink_viewer live capacity")
    connection.subscriptions[msg["id"]] = task.cancel


@websocket_api.websocket_command(
    {
        probatio.Required("type"): f"{DOMAIN}/live/integrity",
        probatio.Required("connection_id"): str,
        probatio.Required("stream"): STREAM,
        probatio.Optional("minutes", default=DEFAULT_MINUTES): probatio.All(
            int, probatio.Range(min=MIN_MINUTES, max=MAX_MINUTES)
        ),
        # The recording of the same minutes, or the stream over HTTP-FLV too.
        probatio.Optional("against", default=AGAINST_RECORDING): probatio.In(AGAINST),
    }
)
@websocket_api.require_admin
@websocket_api.async_response
async def ws_live_integrity(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
) -> None:
    """Check one camera stream's live picture (Phase 13.1).

    Against its recording, or against the same stream read over HTTP-FLV.

    Events: progress, then result (the report) or error. Unsubscribing stops it.
    """
    if (resolved := _live(hass, connection, msg["id"])) is None:
        return
    entry, live = resolved
    try:
        source = devices.async_live_source(hass, msg["connection_id"])
    except devices.DeviceNotFoundError:
        connection.send_error(msg["id"], websocket_api.ERR_NOT_FOUND, "Unknown camera")
        return
    if live.integrity_lock.locked():
        connection.send_error(
            msg["id"], ERR_LIVE, "A picture integrity check is running"
        )
        return

    def send(event: dict[str, Any]) -> None:
        connection.send_message(websocket_api.event_message(msg["id"], event))

    data = entry.runtime_data
    check = IntegrityCheck(
        hass,
        registry=live.registry,
        server=live.async_server,
        timeline=data.timeline,
        baichuan=data.baichuan,
        ffmpeg=get_ffmpeg_manager(hass).binary,
        directory=Path(hass.config.cache_path(DOMAIN)) / INTEGRITY_DIR,
        source=source,
        stream=msg["stream"],
        minutes=msg["minutes"],
        progress=lambda text: send({"type": "progress", "message": text}),
        against=msg["against"],
    )

    async def run() -> None:
        async with live.integrity_lock:
            try:
                send({"type": "result", "report": await check.async_run()})
            except (IntegrityError, LiveError, Go2rtcError) as err:
                send({"type": "error", "message": redact(str(err))})
            except Exception as err:
                _LOGGER.exception("Picture integrity check failed")
                send(
                    {"type": "error", "message": redact(str(err) or type(err).__name__)}
                )

    connection.send_result(msg["id"])
    task = hass.async_create_background_task(run(), "reolink_viewer live integrity")
    connection.subscriptions[msg["id"]] = task.cancel
