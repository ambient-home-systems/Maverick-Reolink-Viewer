"""Diagnostics: what Reolink Viewer knows of itself and the cameras, redacted.

Home Assistant's "Download diagnostics" saves this as a file to attach to a
problem report. Everything here is read from memory: no request goes to a
camera (a battery camera is not woken) and no cache folder is walked. Every
string passes through ``bridge.redact_text`` with the hosts' secrets, so no
URL, credential, address, serial number or UID reaches the file.
"""

from collections.abc import Iterable
from typing import Any

from homeassistant.components.diagnostics import async_redact_data
from homeassistant.const import __version__ as ha_version
from homeassistant.core import HomeAssistant
from homeassistant.helpers import device_registry as dr
from homeassistant.loader import async_get_loaded_integration

from . import bridge
from .const import DOMAIN
from .models import ReolinkViewerConfigEntry, ReolinkViewerData

# Keys whose values never belong in the file, wherever they appear.
TO_REDACT = {
    "address",
    "host",
    "mac",
    "mac_address",
    "password",
    "serial",
    "serial_number",
    "token",
    "uid",
    "url",
    "username",
}


async def async_get_config_entry_diagnostics(
    hass: HomeAssistant, entry: ReolinkViewerConfigEntry
) -> dict[str, Any]:
    """Return the diagnostics of the Reolink Viewer entry."""
    data = entry.runtime_data
    compat = bridge.async_check_compat(hass)
    hosts: list[bridge.ReolinkHostHandle] = []
    if compat.ok:
        try:
            hosts = bridge.async_get_hosts(hass)
        except bridge.BridgeError:
            hosts = []
    result = {
        "versions": {
            "reolink_viewer": str(async_get_loaded_integration(hass, DOMAIN).version),
            "reolink_aio": bridge.library_version(),
            "home_assistant": ha_version,
        },
        "compatibility": compat.as_dict(),
        "options": dict(entry.options),
        "hosts": [_host(handle) for handle in hosts],
        "scheduler": data.scheduler.stats(),
        "live": _live(hass, data),
        "caches": {
            "recordings": data.vod_cache.stats(),
            "thumbnails": data.thumbnails.stats(),
            "scrub": data.scrub.stats() if data.scrub is not None else None,
            "event_clips": data.clips.stats() if data.clips is not None else None,
            "deep_starts": data.baichuan.stats() if data.baichuan is not None else None,
        },
        "journal": await _journal(data),
    }
    secrets = _secrets(hosts)
    redacted: dict[str, Any] = _redact_strings(
        async_redact_data(result, TO_REDACT), secrets
    )
    return redacted


def _host(handle: bridge.ReolinkHostHandle) -> dict[str, Any]:
    """Describe a host and its cameras as the Overview tab does (cached data only)."""
    try:
        return {
            "title": handle.title,
            "details": handle.host_details(),
            "channels": [handle.channel_details(ch) for ch in handle.channels()],
        }
    except Exception as err:  # noqa: BLE001 - one host's failure leaves the rest
        return {"title": handle.title, "error": type(err).__name__}


def _live(hass: HomeAssistant, data: ReolinkViewerData) -> dict[str, Any] | None:
    """Describe go2rtc, with its last lines, and the cameras kept warm."""
    live = data.live
    if live is None:
        return None
    registry = dr.async_get(hass)
    warm = sorted(
        _device_name(registry, camera_id) for camera_id in live.warm.warm_cameras()
    )
    return {
        "go2rtc": live.server.status(log=True),
        "sessions": len(live.sessions),
        "kept_warm": warm,
    }


def _device_name(registry: dr.DeviceRegistry, device_id: str) -> str:
    device = registry.async_get(device_id)
    if device is None:
        return device_id
    return device.name_by_user or device.name or device_id


async def _journal(data: ReolinkViewerData) -> dict[str, Any]:
    """Describe the detection journal while "Learn what is normal" is on."""
    journal = data.journal
    if journal is None or not journal.running:
        return {"enabled": False}
    return {"enabled": True, **await journal.async_status()}


def _secrets(hosts: Iterable[bridge.ReolinkHostHandle]) -> list[str]:
    secrets: list[str] = []
    for handle in hosts:
        try:
            secrets.extend(handle.secrets())
        except Exception:  # noqa: BLE001, S112 - the patterns in redact_text still run
            continue
    return secrets


def _redact_strings(value: Any, secrets: list[str]) -> Any:
    """Pass every string, keys included, through ``bridge.redact_text``."""
    if isinstance(value, str):
        return bridge.redact_text(value, secrets)
    if isinstance(value, dict):
        return {
            _redact_strings(key, secrets): _redact_strings(item, secrets)
            for key, item in value.items()
        }
    if isinstance(value, list | tuple | set | frozenset):
        return [_redact_strings(item, secrets) for item in value]
    return value
