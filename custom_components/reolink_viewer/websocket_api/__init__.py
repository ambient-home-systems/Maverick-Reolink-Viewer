"""Websocket commands for the Reolink Viewer panel."""

from homeassistant.components import websocket_api
from homeassistant.core import HomeAssistant, callback

from .device_info import (
    ws_catalog,
    ws_device,
    ws_devices,
    ws_settings_factory,
    ws_status,
)
from .history import (
    ws_events_days,
    ws_events_latest,
    ws_events_recent,
    ws_events_seen,
    ws_timeline_day,
    ws_timeline_days,
    ws_timeline_warm,
)
from .learning import (
    ws_journal_status,
    ws_unusual_check,
    ws_unusual_events,
    ws_unusual_marks,
    ws_unusual_profile,
)
from .playback import (
    ws_media_info,
    ws_playback_cache_status,
    ws_playback_mse,
    ws_playback_peek,
    ws_playback_prefetch,
    ws_playback_release,
    ws_playback_save_event,
    ws_playback_scrub,
    ws_playback_stats,
    ws_playback_url,
    ws_thumbnail_urls,
)
from .reports import ws_check_report, ws_check_reports
from .wall_layouts import ws_wall_layout_delete, ws_wall_layout_save, ws_wall_layouts


@callback
def async_register_commands(hass: HomeAssistant) -> None:
    """Register the websocket commands."""
    websocket_api.async_register_command(hass, ws_status)
    websocket_api.async_register_command(hass, ws_devices)
    websocket_api.async_register_command(hass, ws_device)
    websocket_api.async_register_command(hass, ws_catalog)
    websocket_api.async_register_command(hass, ws_settings_factory)
    websocket_api.async_register_command(hass, ws_timeline_days)
    websocket_api.async_register_command(hass, ws_timeline_day)
    websocket_api.async_register_command(hass, ws_timeline_warm)
    websocket_api.async_register_command(hass, ws_events_recent)
    websocket_api.async_register_command(hass, ws_events_latest)
    websocket_api.async_register_command(hass, ws_events_days)
    websocket_api.async_register_command(hass, ws_events_seen)
    websocket_api.async_register_command(hass, ws_playback_url)
    websocket_api.async_register_command(hass, ws_playback_mse)
    websocket_api.async_register_command(hass, ws_playback_scrub)
    websocket_api.async_register_command(hass, ws_playback_prefetch)
    websocket_api.async_register_command(hass, ws_playback_release)
    websocket_api.async_register_command(hass, ws_playback_save_event)
    websocket_api.async_register_command(hass, ws_thumbnail_urls)
    websocket_api.async_register_command(hass, ws_media_info)
    websocket_api.async_register_command(hass, ws_playback_peek)
    websocket_api.async_register_command(hass, ws_playback_cache_status)
    websocket_api.async_register_command(hass, ws_playback_stats)
    websocket_api.async_register_command(hass, ws_check_report)
    websocket_api.async_register_command(hass, ws_check_reports)
    websocket_api.async_register_command(hass, ws_journal_status)
    websocket_api.async_register_command(hass, ws_unusual_check)
    websocket_api.async_register_command(hass, ws_unusual_events)
    websocket_api.async_register_command(hass, ws_unusual_marks)
    websocket_api.async_register_command(hass, ws_unusual_profile)
    websocket_api.async_register_command(hass, ws_wall_layouts)
    websocket_api.async_register_command(hass, ws_wall_layout_save)
    websocket_api.async_register_command(hass, ws_wall_layout_delete)
