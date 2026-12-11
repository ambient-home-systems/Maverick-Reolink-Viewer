"""Tests for the diagnostics file."""

import json
from unittest.mock import AsyncMock, MagicMock, patch

from pytest_homeassistant_custom_component.common import MockConfigEntry
from pytest_homeassistant_custom_component.components.diagnostics import (
    get_diagnostics_for_config_entry,
)
from pytest_homeassistant_custom_component.typing import ClientSessionGenerator

from custom_components.reolink_viewer import bridge
from custom_components.reolink_viewer.diagnostics import (
    async_get_config_entry_diagnostics,
)
from homeassistant.core import HomeAssistant
from homeassistant.setup import async_setup_component

from .conftest import TEST_PASSWORD, TEST_SERIAL
from .ha_reolink_mock import (
    TEST_CAM_MODEL,
    TEST_HOST,
    TEST_HOST_MODEL,
    TEST_MAC,
    TEST_UID,
    TEST_UID_CAM,
    TEST_USERNAME,
)


async def test_diagnostics_hold_no_secret(
    hass: HomeAssistant,
    hass_client: ClientSessionGenerator,
    reolink_host: MagicMock,
    loaded_viewer: MockConfigEntry,
) -> None:
    """Versions, hosts, caches and go2rtc; no password, address, serial or UID."""
    assert await async_setup_component(hass, "diagnostics", {})
    live = loaded_viewer.runtime_data.live
    assert live is not None
    # go2rtc's own lines can name a camera's URL.
    live.server._log.append(
        f"rtsp://{TEST_USERNAME}:{TEST_PASSWORD}@{TEST_HOST}:554/Preview_01_sub"
    )
    live.server._log.append(f"error from {TEST_HOST}: uid {TEST_UID_CAM}")
    result = await get_diagnostics_for_config_entry(hass, hass_client, loaded_viewer)

    assert result["versions"]["reolink_viewer"]
    assert result["versions"]["home_assistant"]
    assert result["compatibility"]["ok"] is True
    (host,) = result["hosts"]
    assert host["details"]["model"] == TEST_HOST_MODEL
    assert host["details"]["device_type"] == "nvr"
    (channel,) = host["channels"]
    assert channel["model"] == TEST_CAM_MODEL
    assert channel["encodings"]["main"]["codec"] == "h264"
    assert "recordings" in result["caches"]
    assert result["live"]["go2rtc"]["log"][-2] == "<url>"
    assert result["live"]["kept_warm"] == []
    assert result["journal"] == {"enabled": False}

    dumped = json.dumps(result)
    for secret in (
        TEST_PASSWORD,
        TEST_HOST,
        TEST_SERIAL,
        TEST_UID,
        TEST_UID_CAM,
        TEST_MAC,
        f"{TEST_USERNAME}:",
    ):
        assert secret not in dumped, secret


async def test_diagnostics_in_degraded_mode(
    hass: HomeAssistant, loaded_viewer: MockConfigEntry
) -> None:
    """With the Reolink integration's internals changed: no hosts, the reason said."""
    report = bridge.CompatReport(
        ok=False, errors=("ReolinkData has no 'host'",), reolink_aio_version="0.19.0"
    )
    with patch.object(bridge, "async_check_compat", return_value=report):
        result = await async_get_config_entry_diagnostics(hass, loaded_viewer)
    assert result["hosts"] == []
    assert result["compatibility"]["ok"] is False
    assert result["compatibility"]["errors"] == ["ReolinkData has no 'host'"]


async def test_diagnostics_survive_failures(
    hass: HomeAssistant, reolink_host: MagicMock, loaded_viewer: MockConfigEntry
) -> None:
    """A host that cannot be described, a camera gone, learning on: still a file."""
    data = loaded_viewer.runtime_data
    assert data.live is not None
    journal = MagicMock(running=True)
    journal.async_status = AsyncMock(return_value={"rows": 3})
    with (
        patch.object(bridge.ReolinkHostHandle, "host_details", side_effect=KeyError),
        patch.object(bridge.ReolinkHostHandle, "secrets", side_effect=AttributeError),
        patch.object(data.live.warm, "warm_cameras", return_value={"gone-device"}),
        patch.object(data, "journal", journal),
    ):
        result = await async_get_config_entry_diagnostics(hass, loaded_viewer)
    (host,) = result["hosts"]
    assert host["error"] == "KeyError"
    assert result["live"]["kept_warm"] == ["gone-device"]
    assert result["journal"] == {"enabled": True, "rows": 3}
    assert TEST_PASSWORD not in json.dumps(result)


async def test_diagnostics_hosts_unreadable(
    hass: HomeAssistant, loaded_viewer: MockConfigEntry
) -> None:
    """The Reolink entries cannot be listed: no hosts, live view off."""
    with (
        patch.object(bridge, "async_get_hosts", side_effect=bridge.BridgeError("x")),
        patch.object(loaded_viewer.runtime_data, "live", None),
    ):
        result = await async_get_config_entry_diagnostics(hass, loaded_viewer)
    assert result["hosts"] == []
    assert result["live"] is None
