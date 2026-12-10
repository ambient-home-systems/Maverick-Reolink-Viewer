"""Tests for the camera entities "<camera> (Reolink Viewer)" (camera.py, Phase 7.3)."""

import asyncio
from collections.abc import AsyncGenerator
import contextlib
from dataclasses import replace
import json
from types import SimpleNamespace
from typing import Any
from unittest.mock import AsyncMock, MagicMock, patch

from aiohttp import WSMsgType
import pytest
from pytest_homeassistant_custom_component.common import (
    MockConfigEntry,
    async_fire_time_changed,
)
from pytest_homeassistant_custom_component.typing import WebSocketGenerator

from custom_components.reolink_viewer import camera as viewer_camera, devices
from custom_components.reolink_viewer.camera import DISCOVER_S, camera_unique_id
from custom_components.reolink_viewer.const import CONF_CAMERA_ENTITIES
from custom_components.reolink_viewer.live.go2rtc import Go2rtcError
from custom_components.reolink_viewer.live.service import LiveService
from custom_components.reolink_viewer.live.streams import LiveStream
from homeassistant.components.camera import async_get_image
from homeassistant.core import HomeAssistant
from homeassistant.exceptions import HomeAssistantError
from homeassistant.helpers import entity_registry as er
from homeassistant.util import dt as dt_util

from .conftest import TEST_PASSWORD

PICTURE = b"\xff\xd8picture"
ANSWER = "v=0 answer"
GO2RTC_CANDIDATE = "candidate:1 1 udp 2130706431 10.0.0.2 8555 typ host"
BROWSER_CANDIDATE = "candidate:2 1 udp 2130706431 10.0.0.9 50000 typ host"


async def _ws(client: Any, payload: dict[str, Any]) -> dict[str, Any]:
    await client.send_json_auto_id(payload)
    msg: dict[str, Any] = await client.receive_json()
    return msg


class GoSocket:
    """go2rtc's websocket for a WebRTC session: answers an offer, until closed."""

    def __init__(self) -> None:
        self.sent: list[Any] = []
        self._inbox: asyncio.Queue[str | None] = asyncio.Queue()
        self.closed = False

    async def send_json(self, data: Any) -> None:
        if self.closed:
            raise ConnectionResetError("closed")
        self.sent.append(data)
        if data["type"] == "webrtc":
            answer = {"type": "webrtc", "value": {"type": "answer", "sdp": ANSWER}}
            self.say(answer)
            self.say({"type": "webrtc/candidate", "value": GO2RTC_CANDIDATE})

    def say(self, message: Any) -> None:
        self._inbox.put_nowait(json.dumps(message))

    async def close(self) -> None:
        self.closed = True
        self._inbox.put_nowait(None)

    def __aiter__(self) -> GoSocket:
        return self

    async def __anext__(self) -> Any:
        data = await self._inbox.get()
        if data is None:
            raise StopAsyncIteration
        return SimpleNamespace(type=WSMsgType.TEXT, data=data)


class GoServer:
    """What the stream registry and the relay need of Go2rtcServer."""

    def __init__(self) -> None:
        self.streams: dict[str, str] = {}
        self.generation = 1
        self.sockets: list[tuple[str, GoSocket]] = []
        # Set to hold go2rtc's websocket back (candidates come first).
        self.gate: asyncio.Event | None = None

    async def async_ready(self) -> None:
        return None

    async def async_set_stream(self, name: str, source: str) -> None:
        self.streams[name] = source

    @contextlib.asynccontextmanager
    async def ws(self, name: str) -> AsyncGenerator[GoSocket]:
        if self.gate is not None:
            await self.gate.wait()
        socket = GoSocket()
        self.sockets.append((name, socket))
        try:
            yield socket
        finally:
            socket.closed = True


@pytest.fixture
async def enabled(
    hass: HomeAssistant,
    reolink_host: MagicMock,
    loaded_with_entities: MockConfigEntry,
    viewer_entry: MockConfigEntry,
) -> str:
    """The camera's entity, its option turned on."""
    await _set_option(hass, viewer_entry, True)
    (camera,) = _cameras(hass, viewer_entry)
    return camera.entity_id


async def _set_option(hass: HomeAssistant, entry: MockConfigEntry, on: bool) -> None:
    """Set "Camera entities for other cards", as the options form does."""
    hass.config_entries.async_update_entry(
        entry, options={**entry.options, CONF_CAMERA_ENTITIES: on}
    )
    await hass.async_block_till_done()


def _cameras(hass: HomeAssistant, entry: MockConfigEntry) -> list[er.RegistryEntry]:
    entities = er.async_get(hass)
    return [
        e
        for e in er.async_entries_for_config_entry(entities, entry.entry_id)
        if e.domain == "camera"
    ]


def _go2rtc(viewer_entry: MockConfigEntry, monkeypatch: pytest.MonkeyPatch) -> GoServer:
    live = viewer_entry.runtime_data.live
    assert live is not None
    server = GoServer()

    async def get_server() -> Any:
        return server

    monkeypatch.setattr(live, "async_server", get_server)
    monkeypatch.setattr(live.registry, "_server", server)
    return server


def _live(viewer_entry: MockConfigEntry) -> LiveService:
    live: LiveService | None = viewer_entry.runtime_data.live
    assert live is not None
    return live


async def test_an_option_adds_and_removes_them(
    hass: HomeAssistant,
    hass_ws_client: WebSocketGenerator,
    reolink_host: MagicMock,
    loaded_with_entities: MockConfigEntry,
    viewer_entry: MockConfigEntry,
) -> None:
    """None by default; on, "<camera> (Reolink Viewer)" over WebRTC; off, gone."""
    assert _cameras(hass, viewer_entry) == []
    await _set_option(hass, viewer_entry, True)
    (source,) = devices.async_image_sources(hass).values()
    (entry,) = _cameras(hass, viewer_entry)
    assert entry.unique_id == camera_unique_id(source.camera_id)
    assert entry.disabled_by is None
    assert entry.entity_id.endswith("_reolink_viewer")
    state = hass.states.get(entry.entity_id)
    assert state is not None
    assert state.state == "idle"
    assert state.attributes["friendly_name"] == f"{source.name} (Reolink Viewer)"
    client = await hass_ws_client(hass)
    msg = await _ws(
        client, {"type": "camera/capabilities", "entity_id": entry.entity_id}
    )
    assert msg["result"] == {"frontend_stream_types": ["web_rtc"]}

    # Off: removed, from the states and the registry; on again, back.
    await _set_option(hass, viewer_entry, False)
    assert _cameras(hass, viewer_entry) == []
    assert hass.states.get(entry.entity_id) is None
    async_fire_time_changed(hass, dt_util.utcnow() + DISCOVER_S)
    await hass.async_block_till_done()
    assert _cameras(hass, viewer_entry) == []
    await _set_option(hass, viewer_entry, True)
    (again,) = _cameras(hass, viewer_entry)
    assert again.entity_id == entry.entity_id
    state = hass.states.get(entry.entity_id)
    assert state is not None
    assert state.state == "idle"


async def test_the_picture_comes_from_the_kept_one(
    hass: HomeAssistant,
    reolink_host: MagicMock,
    viewer_entry: MockConfigEntry,
    enabled: str,
) -> None:
    """The first is waited for; then the kept one, taken again once old."""
    reolink_host.get_snapshot = AsyncMock(return_value=PICTURE)
    image = await async_get_image(hass, enabled)
    assert image.content == PICTURE
    assert reolink_host.get_snapshot.await_count == 1
    reolink_host.get_snapshot.assert_awaited_with(0, "sub")
    # Fresh: from memory, nothing asked of the camera.
    image = await async_get_image(hass, enabled)
    assert image.content == PICTURE
    assert reolink_host.get_snapshot.await_count == 1
    # Old: served at once, and a new one taken behind it.
    with patch.object(viewer_camera, "PICTURE_MAX_AGE_S", 0.0):
        image = await async_get_image(hass, enabled)
    assert image.content == PICTURE
    await hass.async_block_till_done()
    assert reolink_host.get_snapshot.await_count == 2


async def test_no_picture_is_an_error(
    hass: HomeAssistant,
    reolink_host: MagicMock,
    viewer_entry: MockConfigEntry,
    enabled: str,
) -> None:
    """A camera in privacy mode has no picture: Home Assistant says so."""
    reolink_host.get_snapshot = AsyncMock(return_value=None)
    with pytest.raises(HomeAssistantError):
        await async_get_image(hass, enabled)


async def test_webrtc_through_go2rtc(
    hass: HomeAssistant,
    hass_ws_client: WebSocketGenerator,
    hass_read_only_access_token: str,
    viewer_entry: MockConfigEntry,
    enabled: str,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    """A non-admin's view plays the sub stream through go2rtc; closing ends it."""
    server = _go2rtc(viewer_entry, monkeypatch)
    live = _live(viewer_entry)
    (source,) = devices.async_image_sources(hass).values()
    stream = LiveStream(source, "sub")
    client = await hass_ws_client(hass, hass_read_only_access_token)
    await client.send_json_auto_id(
        {"type": "camera/webrtc/offer", "entity_id": enabled, "offer": "v=0 offer"}
    )
    result = await client.receive_json()
    assert result["success"]
    offer_id = result["id"]
    events = [(await client.receive_json())["event"] for _ in range(3)]
    assert events[0]["type"] == "session"
    session_id = events[0]["session_id"]
    assert events[1] == {"type": "answer", "answer": ANSWER}
    assert events[2] == {
        "type": "candidate",
        "candidate": {"candidate": GO2RTC_CANDIDATE, "sdpMLineIndex": 0},
    }
    # go2rtc got the offer for the camera's sub stream, with the ICE servers.
    ((name, socket),) = server.sockets
    assert name == stream.name
    offer = socket.sent[0]
    assert offer["value"]["type"] == "offer"
    assert offer["value"]["sdp"] == "v=0 offer"
    assert isinstance(offer["value"]["ice_servers"], list)
    assert live.registry.running() == {stream.name: 1}

    # The browser's candidates go to go2rtc; an empty one (the end) does not.
    for candidate in (BROWSER_CANDIDATE, ""):
        msg = await _ws(
            client,
            {
                "type": "camera/webrtc/candidate",
                "entity_id": enabled,
                "session_id": session_id,
                "candidate": {"candidate": candidate, "sdpMid": "0"},
            },
        )
        assert msg["success"]
    assert socket.sent[1:] == [{"type": "webrtc/candidate", "value": BROWSER_CANDIDATE}]
    # Another session's are dropped.
    msg = await _ws(
        client,
        {
            "type": "camera/webrtc/candidate",
            "entity_id": enabled,
            "session_id": "nope",
            "candidate": {"candidate": BROWSER_CANDIDATE, "sdpMid": "0"},
        },
    )
    assert msg["success"]
    assert len(socket.sent) == 2

    # go2rtc's socket is gone before the session ends: the candidate is dropped.
    socket.closed = True
    msg = await _ws(
        client,
        {
            "type": "camera/webrtc/candidate",
            "entity_id": enabled,
            "session_id": session_id,
            "candidate": {"candidate": BROWSER_CANDIDATE, "sdpMid": "0"},
        },
    )
    assert msg["success"]
    socket.closed = False

    # The browser closes it: go2rtc's socket closes and the stream is let go.
    msg = await _ws(client, {"type": "unsubscribe_events", "subscription": offer_id})
    assert msg["success"]
    await hass.async_block_till_done()
    assert socket.closed
    assert live.registry.running() == {}
    assert live.sessions == {}


async def test_candidates_before_go2rtc_answers_wait(
    hass: HomeAssistant,
    hass_ws_client: WebSocketGenerator,
    viewer_entry: MockConfigEntry,
    enabled: str,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    """Candidates sent before go2rtc's socket opens follow the offer."""
    server = _go2rtc(viewer_entry, monkeypatch)
    server.gate = asyncio.Event()
    client = await hass_ws_client(hass)
    await client.send_json_auto_id(
        {"type": "camera/webrtc/offer", "entity_id": enabled, "offer": "v=0"}
    )
    assert (await client.receive_json())["success"]
    session_id = (await client.receive_json())["event"]["session_id"]
    msg = await _ws(
        client,
        {
            "type": "camera/webrtc/candidate",
            "entity_id": enabled,
            "session_id": session_id,
            "candidate": {"candidate": BROWSER_CANDIDATE, "sdpMid": "0"},
        },
    )
    assert msg["success"]
    server.gate.set()
    event = (await client.receive_json())["event"]
    assert event["type"] == "answer"
    ((_name, socket),) = server.sockets
    assert [m["type"] for m in socket.sent] == ["webrtc", "webrtc/candidate"]
    assert socket.sent[1]["value"] == BROWSER_CANDIDATE

    # go2rtc ends it: nothing more for the browser, the session forgotten.
    await socket.close()
    await hass.async_block_till_done()
    live = _live(viewer_entry)
    assert live.sessions == {}
    assert live.registry.running() == {}


async def test_webrtc_errors(
    hass: HomeAssistant,
    hass_ws_client: WebSocketGenerator,
    viewer_entry: MockConfigEntry,
    enabled: str,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    """go2rtc's refusal and a camera that is gone come back as errors."""
    server = _go2rtc(viewer_entry, monkeypatch)
    live = _live(viewer_entry)
    client = await hass_ws_client(hass)

    async def offer() -> dict[str, Any]:
        await client.send_json_auto_id(
            {"type": "camera/webrtc/offer", "entity_id": enabled, "offer": "v=0"}
        )
        assert (await client.receive_json())["success"]
        assert (await client.receive_json())["event"]["type"] == "session"
        event: dict[str, Any] = (await client.receive_json())["event"]
        return event

    # go2rtc gives up on the session (its message names no camera address).
    async def refuse(name: str) -> AsyncGenerator[GoSocket]:
        socket = GoSocket()
        socket.say(
            {"type": "error", "value": f"rtsp://admin:{TEST_PASSWORD}@x/ no codec"}
        )
        yield socket

    monkeypatch.setattr(server, "ws", contextlib.asynccontextmanager(refuse))
    event = await offer()
    assert event["type"] == "error"
    assert event["code"] == "live_failed"
    assert TEST_PASSWORD not in event["message"]
    await hass.async_block_till_done()
    assert live.registry.running() == {}

    # go2rtc cannot start.
    async def broken() -> Any:
        raise Go2rtcError("go2rtc is not installed")

    monkeypatch.setattr(live, "async_server", broken)
    assert await offer() == {
        "type": "error",
        "code": "live_failed",
        "message": "go2rtc is not installed",
    }

    # The camera is gone (its Reolink entry unloaded meanwhile).
    with patch.object(devices, "async_image_sources", return_value={}):
        assert await offer() == {
            "type": "error",
            "code": "live_failed",
            "message": "The camera is not available",
        }


async def test_removed_cameras_end_their_sessions(
    hass: HomeAssistant,
    hass_ws_client: WebSocketGenerator,
    viewer_entry: MockConfigEntry,
    enabled: str,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    """Unloading the integration ends a session that is playing."""
    server = _go2rtc(viewer_entry, monkeypatch)
    live = _live(viewer_entry)
    client = await hass_ws_client(hass)
    await client.send_json_auto_id(
        {"type": "camera/webrtc/offer", "entity_id": enabled, "offer": "v=0"}
    )
    assert (await client.receive_json())["success"]
    for _ in range(3):  # session, answer, candidate
        await client.receive_json()
    assert live.registry.running()
    assert await hass.config_entries.async_unload(viewer_entry.entry_id)
    await hass.async_block_till_done()
    ((_name, socket),) = server.sockets
    assert socket.closed
    assert live.registry.running() == {}


async def test_gone_cameras_are_unavailable_and_batteries_get_none(
    hass: HomeAssistant,
    reolink_host: MagicMock,
    viewer_entry: MockConfigEntry,
    enabled: str,
) -> None:
    """A camera that goes away leaves its entity unavailable; batteries get none."""
    sources = devices.async_image_sources(hass)
    # Listing the cameras fails: logged, the entity left as it is.
    with patch.object(devices, "async_image_sources", side_effect=RuntimeError("boom")):
        async_fire_time_changed(hass, dt_util.utcnow() + DISCOVER_S)
        await hass.async_block_till_done()
    state = hass.states.get(enabled)
    assert state is not None
    assert state.state == "idle"
    with patch.object(devices, "async_image_sources", return_value={}):
        async_fire_time_changed(hass, dt_util.utcnow() + DISCOVER_S * 2)
        await hass.async_block_till_done()
    state = hass.states.get(enabled)
    assert state is not None
    assert state.state == "unavailable"
    async_fire_time_changed(hass, dt_util.utcnow() + DISCOVER_S * 3)
    await hass.async_block_till_done()
    state = hass.states.get(enabled)
    assert state is not None
    assert state.state == "idle"

    # Only battery cameras: none.
    assert await hass.config_entries.async_unload(viewer_entry.entry_id)
    battery = {cid: replace(s, is_battery=True) for cid, s in sources.items()}
    with patch.object(devices, "async_image_sources", return_value=battery):
        assert await hass.config_entries.async_setup(viewer_entry.entry_id)
        await hass.async_block_till_done()
    state = hass.states.get(enabled)
    assert state is None or state.state == "unavailable"


async def test_none_in_degraded_mode(
    hass: HomeAssistant,
    reolink_host: MagicMock,
    loaded_reolink: MockConfigEntry,
    viewer_entry: MockConfigEntry,
) -> None:
    """Without the Reolink integration's internals, no camera entities."""
    del reolink_host.get_vod_source
    assert await hass.config_entries.async_setup(viewer_entry.entry_id)
    await hass.async_block_till_done()
    assert not viewer_entry.runtime_data.compat_ok
    entities = er.async_get(hass)
    assert not [
        e
        for e in er.async_entries_for_config_entry(entities, viewer_entry.entry_id)
        if e.domain == "camera"
    ]
