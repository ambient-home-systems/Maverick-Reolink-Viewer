"""Tests for the websocket commands."""

from collections.abc import Generator
import json
from pathlib import Path
from unittest.mock import AsyncMock, MagicMock, patch

import pytest
from pytest_homeassistant_custom_component.common import MockConfigEntry
from pytest_homeassistant_custom_component.typing import WebSocketGenerator

from custom_components.reolink_viewer import bridge
from custom_components.reolink_viewer.scheduler import Priority
from custom_components.reolink_viewer.vodcache import VodCacheError
from custom_components.reolink_viewer.websocket_api import playback
from homeassistant.components.ffmpeg import FFmpegManager
from homeassistant.core import HomeAssistant


@pytest.fixture(autouse=True)
def fake_ffmpeg() -> Generator[None]:
    """No ffmpeg subprocess in websocket tests."""
    with patch.object(
        FFmpegManager, "async_get_version", AsyncMock(return_value=("7.1", 7))
    ):
        yield


async def test_devices(
    hass: HomeAssistant,
    hass_ws_client: WebSocketGenerator,
    loaded_viewer: MockConfigEntry,
) -> None:
    """The device list has hosts and cameras (details in test_devices.py)."""
    client = await hass_ws_client(hass)
    await client.send_json_auto_id({"type": "reolink_viewer/devices"})
    msg = await client.receive_json()
    assert msg["success"], msg
    result = msg["result"]
    assert result["degraded"] is False
    assert result["compat"]["ok"] is True
    # The version Home Assistant runs, for the panel to compare with its own.
    manifest = json.loads(
        (
            Path(__file__).parent.parent
            / "custom_components/reolink_viewer/manifest.json"
        ).read_text()
    )
    assert result["version"] == manifest["version"]
    assert {"hosts", "cameras"} <= set(result)


async def test_status(
    hass: HomeAssistant,
    hass_ws_client: WebSocketGenerator,
    loaded_viewer: MockConfigEntry,
) -> None:
    """Status reports compatibility and admin state."""
    client = await hass_ws_client(hass)
    await client.send_json_auto_id({"type": "reolink_viewer/status"})
    msg = await client.receive_json()
    assert msg["result"]["compat"]["ok"] is True
    assert msg["result"]["degraded"] is False
    assert msg["result"]["is_admin"] is True
    assert msg["result"]["scheduler"] == {}


@pytest.mark.parametrize("command", ["status", "devices", "device"])
async def test_not_loaded(
    hass: HomeAssistant,
    hass_ws_client: WebSocketGenerator,
    loaded_viewer: MockConfigEntry,
    command: str,
) -> None:
    """Commands fail cleanly when the entry is not loaded."""
    await hass.config_entries.async_unload(loaded_viewer.entry_id)
    client = await hass_ws_client(hass)
    extra = {"device_id": "x"} if command == "device" else {}
    await client.send_json_auto_id({"type": f"reolink_viewer/{command}", **extra})
    msg = await client.receive_json()
    assert not msg["success"]
    assert msg["error"]["code"] == "not_loaded"


async def test_no_recording_is_fetched_ahead_from_a_camera_played_by_cut(
    hass: HomeAssistant,
    hass_ws_client: WebSocketGenerator,
    loaded_viewer: MockConfigEntry,
) -> None:
    """One recording at a time comes from the Doorbell: none is fetched ahead."""
    source = MagicMock(entry_id="door", channel=0)
    recording = MagicMock()
    client = await hass_ws_client(hass)
    with (
        patch.object(
            playback,
            "_playback_source",
            return_value=(loaded_viewer, source),
        ),
        patch.object(
            playback,
            "_recording",
            AsyncMock(return_value=(recording, "s1")),
        ),
        patch.object(
            bridge,
            "async_get_host",
            return_value=MagicMock(plays_by_cut=MagicMock(return_value=True)),
        ),
        patch.object(
            loaded_viewer.runtime_data.vod_cache, "async_open", AsyncMock()
        ) as opened,
    ):
        await client.send_json(
            {
                "id": 1,
                "type": "reolink_viewer/playback/prefetch",
                "device_id": "dev",
                "date": "2026-11-20",
                "segment_id": "s1",
            }
        )
        reply = await client.receive_json()
    assert reply["success"] is True
    assert reply["result"] == {
        "segment_id": "s1",
        "cache": None,
        "skipped": "played by cut",
    }
    opened.assert_not_awaited()


async def test_a_click_takes_the_doorbells_turn_and_a_preload_waits(
    hass: HomeAssistant,
    hass_ws_client: WebSocketGenerator,
    loaded_viewer: MockConfigEntry,
) -> None:
    """v0.70.5: a recording asked for takes the turn; one loaded ahead waits behind."""
    source = MagicMock(entry_id="door", channel=0)
    recording = MagicMock()
    client = await hass_ws_client(hass)
    with (
        patch.object(
            playback,
            "_playback_source",
            return_value=(loaded_viewer, source),
        ),
        patch.object(
            playback,
            "_recording",
            AsyncMock(return_value=(recording, "s1")),
        ),
        patch.object(
            bridge,
            "async_get_host",
            return_value=MagicMock(plays_by_cut=MagicMock(return_value=True)),
        ),
        patch.object(
            loaded_viewer.runtime_data.vod_cache,
            "async_open",
            AsyncMock(side_effect=VodCacheError("stop here")),
        ) as opened,
    ):
        ref = {"device_id": "dev", "date": "2026-11-20", "segment_id": "s1"}
        for message in (
            {"type": "reolink_viewer/playback/mse", **ref},
            {"type": "reolink_viewer/playback/url", **ref, "preload": True},
        ):
            await client.send_json_auto_id(message)
            reply = await client.receive_json()
            assert reply["success"] is False
    clicked, preloaded = opened.await_args_list
    assert clicked.args[1] is Priority.PLAYBACK
    assert clicked.kwargs["takes_turn"] is True
    assert preloaded.args[1] is Priority.PREFETCH
    assert preloaded.kwargs["takes_turn"] is False


async def test_a_preload_of_an_nvr_recording_is_unchanged(
    hass: HomeAssistant,
    hass_ws_client: WebSocketGenerator,
    loaded_viewer: MockConfigEntry,
) -> None:
    """Only a camera played by cut sends one at a time: an NVR's preload is a playback."""
    source = MagicMock(entry_id="nvr", channel=0)
    client = await hass_ws_client(hass)
    with (
        patch.object(
            playback,
            "_playback_source",
            return_value=(loaded_viewer, source),
        ),
        patch.object(
            playback,
            "_recording",
            AsyncMock(return_value=(MagicMock(), "s1")),
        ),
        patch.object(
            bridge,
            "async_get_host",
            return_value=MagicMock(plays_by_cut=MagicMock(return_value=False)),
        ),
        patch.object(
            loaded_viewer.runtime_data.vod_cache,
            "async_open",
            AsyncMock(side_effect=VodCacheError("stop here")),
        ) as opened,
    ):
        await client.send_json_auto_id(
            {
                "type": "reolink_viewer/playback/mse",
                "device_id": "dev",
                "date": "2026-11-20",
                "segment_id": "s1",
                "preload": True,
            }
        )
        await client.receive_json()
    (call,) = opened.await_args_list
    assert call.args[1] is Priority.PLAYBACK
    assert call.kwargs["takes_turn"] is False
