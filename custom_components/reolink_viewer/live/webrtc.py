"""One WebRTC session with go2rtc, relayed through Home Assistant.

The panel's ``live/webrtc`` command and the camera entities (``camera.py``,
Phase 7.3) both play this way: the browser's offer goes to go2rtc with Home
Assistant's ICE servers (``web_rtc``, which adds Nabu Casa's TURN for
subscribers); go2rtc's answer and ICE candidates come back as events, and the
browser's candidates go to go2rtc through the session (trickle ICE). The
stream is held (a stream slot) while the session runs; a stream kept warm is
running already, so the session joins it without a new connection to the
camera.
"""

import asyncio
from collections.abc import Callable
import json
from typing import Any

from aiohttp import WSMsgType

from homeassistant.components.web_rtc import async_get_ice_servers
from homeassistant.core import HomeAssistant

from .go2rtc import Go2rtcError, redact
from .service import MAX_EARLY_CANDIDATES, LiveService, WebRtcSession
from .streams import YIELDED, LiveError, LiveStream

type Send = Callable[[dict[str, Any]], None]


async def async_relay_session(
    hass: HomeAssistant,
    live: LiveService,
    stream: LiveStream,
    session: WebRtcSession,
    *,
    offer: str,
    send: Send,
    spare: bool = False,
) -> None:
    """Run a WebRTC session until it ends; ``send`` gets each event.

    Events: ``answer`` (with its timing), ``candidate``, ``error`` (with a
    message that names no camera address or password) and, once go2rtc closes
    the session, ``closed``. ``spare``: the session gives its stream slot back
    when another stream needs it (HD in a Wall tile), with an error saying so.
    Cancelled, it ends without an event.
    """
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
            stream, on_yield=give_back if spare else None
        )
        timing = {"hold_ms": elapsed()}
        async with server.ws(stream.name) as ws:
            await ws.send_json(
                {
                    "type": "webrtc",
                    "value": {
                        "type": "offer",
                        "sdp": offer,
                        "ice_servers": ice_servers(hass),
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
                event = relay_message(message.data, timing, elapsed)
                if event is not None:
                    send(event)
                    if event["type"] == "error":
                        # go2rtc gave up on the session (e.g. no codec in common).
                        break
            # Over: no more candidates for it, while the socket closes.
            live.sessions.pop(session.session_id, None)
        send({"type": "error", "message": YIELDED} if yielded else {"type": "closed"})
    except (LiveError, Go2rtcError) as err:
        send({"type": "error", "message": redact(str(err))})
    finally:
        live.sessions.pop(session.session_id, None)
        if hold is not None:
            hold.release()


async def async_add_candidate(session: WebRtcSession, candidate: str) -> None:
    """Pass a browser's ICE candidate on (kept until go2rtc's socket is open).

    Raises ConnectionError once the session has ended.
    """
    if session.ws is None:
        if len(session.early) < MAX_EARLY_CANDIDATES:
            session.early.append(candidate)
        return
    await session.ws.send_json({"type": "webrtc/candidate", "value": candidate})


def relay_message(
    data: str, timing: dict[str, float], elapsed: Callable[[], float]
) -> dict[str, Any] | None:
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


def ice_servers(hass: HomeAssistant) -> list[dict[str, Any]]:
    """Home Assistant's ICE servers, as go2rtc wants them (URLs as a list)."""
    servers = []
    for server in async_get_ice_servers(hass):
        item = server.to_dict()
        urls = item.get("urls")
        item["urls"] = [urls] if isinstance(urls, str) else list(urls or [])
        servers.append(item)
    return servers
