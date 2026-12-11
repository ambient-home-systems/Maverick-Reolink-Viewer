"""Shared by the websocket commands: error codes and lookups."""

from datetime import date
from typing import Any

import probatio

from custom_components.reolink_viewer import bridge, devices
from custom_components.reolink_viewer.const import DOMAIN
from custom_components.reolink_viewer.models import ReolinkViewerConfigEntry
from homeassistant.components import websocket_api
from homeassistant.core import HomeAssistant

ERR_NOT_LOADED = "not_loaded"
ERR_INCOMPATIBLE = "incompatible"
ERR_NO_PLAYBACK = "no_playback"
ERR_SEARCH_FAILED = "search_failed"
ERR_CACHE_FAILED = "cache_failed"
ERR_CLIP_FAILED = "clip_failed"
ERR_NOT_LEARNING = "not_learning"
STREAM = probatio.In(["sub", "main"])


def _loaded_entry(hass: HomeAssistant) -> ReolinkViewerConfigEntry | None:
    entries: list[ReolinkViewerConfigEntry] = hass.config_entries.async_loaded_entries(
        DOMAIN
    )
    return entries[0] if entries else None


def _playback_source(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
    *,
    events: bool = False,
) -> tuple[ReolinkViewerConfigEntry, devices.PlaybackSource] | None:
    """Resolve the camera to its recording host, or send the error.

    ``events``: a camera whose recordings cannot be played here will do too
    (``devices.async_event_source``), for its days, events and pictures.
    """
    if (entry := _loaded_entry(hass)) is None:
        connection.send_error(msg["id"], ERR_NOT_LOADED, "Reolink Viewer is not loaded")
        return None
    compat = bridge.async_check_compat(hass)
    if not compat.ok:
        connection.send_error(
            msg["id"],
            ERR_INCOMPATIBLE,
            "Reolink integration internals changed: " + "; ".join(compat.errors),
        )
        return None
    try:
        lookup = devices.async_event_source if events else devices.async_playback_source
        return entry, lookup(hass, msg["device_id"])
    except devices.DeviceNotFoundError:
        connection.send_error(
            msg["id"], websocket_api.ERR_NOT_FOUND, "Reolink device not found"
        )
    except devices.NoPlaybackError:
        connection.send_error(
            msg["id"], ERR_NO_PLAYBACK, "This camera has no recordings HA can reach"
        )
    return None


def _date(value: str) -> date:
    return date.fromisoformat(value)


def _user_id(connection: websocket_api.ActiveConnection) -> str:
    return connection.user.id if connection.user else ""
