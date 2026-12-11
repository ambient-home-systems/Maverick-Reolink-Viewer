"""Websocket commands: status, devices, a device, factory values, the catalog."""

from collections.abc import Callable
import logging
from typing import Any

import probatio

from custom_components.reolink_viewer import bridge, devices
from custom_components.reolink_viewer.catalog import async_get_catalog
from custom_components.reolink_viewer.const import DOMAIN
from homeassistant.components import websocket_api
from homeassistant.core import HomeAssistant, callback
from homeassistant.loader import async_get_loaded_integration

from .common import ERR_NOT_LOADED, _loaded_entry

_LOGGER = logging.getLogger(__name__)


@callback
@websocket_api.websocket_command({probatio.Required("type"): f"{DOMAIN}/status"})
def ws_status(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
) -> None:
    """Return the compatibility state and scheduler statistics."""
    if (entry := _loaded_entry(hass)) is None:
        connection.send_error(msg["id"], ERR_NOT_LOADED, "Reolink Viewer is not loaded")
        return
    compat = bridge.async_check_compat(hass)
    connection.send_result(
        msg["id"],
        {
            "compat": compat.as_dict(),
            "degraded": not compat.ok,
            "scheduler": entry.runtime_data.scheduler.stats(),
            "is_admin": bool(connection.user and connection.user.is_admin),
        },
    )


@callback
@websocket_api.websocket_command({probatio.Required("type"): f"{DOMAIN}/devices"})
def ws_devices(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
) -> None:
    """List Reolink devices: NVRs/Hubs and cameras, duplicates merged.

    In degraded mode (internals changed) the list comes from the device
    registry alone. ``version`` is the Reolink Viewer Home Assistant runs:
    the panel compares it with its own, to say when Home Assistant has not
    restarted since an update, or the page is an older one from the cache.
    """
    if _loaded_entry(hass) is None:
        connection.send_error(msg["id"], ERR_NOT_LOADED, "Reolink Viewer is not loaded")
        return
    compat, model = _device_call(
        hass, lambda degraded: devices.async_device_list(hass, degraded=degraded)
    )
    version = str(async_get_loaded_integration(hass, DOMAIN).version)
    connection.send_result(
        msg["id"], {**model, "compat": compat.as_dict(), "version": version}
    )


@websocket_api.websocket_command(
    {
        probatio.Required("type"): f"{DOMAIN}/device",
        probatio.Required("device_id"): str,
    }
)
@websocket_api.async_response
async def ws_device(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
) -> None:
    """Return one device with its details and entities, per connection."""
    if _loaded_entry(hass) is None:
        connection.send_error(msg["id"], ERR_NOT_LOADED, "Reolink Viewer is not loaded")
        return
    catalog = await async_get_catalog(hass)
    try:
        compat, result = _device_call(
            hass,
            lambda degraded: devices.async_device(
                hass, catalog, msg["device_id"], degraded=degraded
            ),
        )
    except devices.DeviceNotFoundError:
        connection.send_error(
            msg["id"], websocket_api.ERR_NOT_FOUND, "Reolink device not found"
        )
        return
    connection.send_result(msg["id"], {**result, "compat": compat.as_dict()})


@websocket_api.websocket_command(
    {
        probatio.Required("type"): f"{DOMAIN}/settings/factory",
        probatio.Required("device_id"): str,
    }
)
@websocket_api.async_response
async def ws_settings_factory(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
) -> None:
    """Return the factory value of each setting of a camera connection (Phase 11.5).

    ``device_id`` is a connection's own device. ``values`` maps each entity
    whose factory value is known, and checks out against Home Assistant's
    state, to that value as the entity's state. ``skipped`` says why the
    camera was not asked. Read-only: the camera is asked with ``action`` 1.
    """
    if (entry := _loaded_entry(hass)) is None:
        connection.send_error(msg["id"], ERR_NOT_LOADED, "Reolink Viewer is not loaded")
        return
    factory = entry.runtime_data.factory
    if not bridge.async_check_compat(hass).ok:
        connection.send_result(
            msg["id"], {"values": {}, "skipped": "Reolink Viewer runs in degraded mode"}
        )
        return
    try:
        target = devices.async_settings_target(hass, msg["device_id"])
    except devices.DeviceNotFoundError:
        connection.send_error(
            msg["id"],
            websocket_api.ERR_NOT_FOUND,
            "Reolink camera connection not found",
        )
        return
    connection.send_result(msg["id"], await factory.async_report(hass, target))


@websocket_api.websocket_command({probatio.Required("type"): f"{DOMAIN}/catalog"})
@websocket_api.async_response
async def ws_catalog(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
) -> None:
    """Return the settings catalog and the categories."""
    catalog = await async_get_catalog(hass)
    connection.send_result(msg["id"], catalog.as_dict())


def _device_call[T](
    hass: HomeAssistant, build: Callable[[bool], T]
) -> tuple[bridge.CompatReport, T]:
    """Run a device-model builder, degrading if the bridge is incompatible or fails."""
    compat = bridge.async_check_compat(hass)
    if compat.ok:
        try:
            return compat, build(False)
        except devices.DeviceNotFoundError:
            raise
        except Exception as err:  # noqa: BLE001 - degrade rather than fail the panel
            _LOGGER.warning("Reolink bridge failed, using degraded mode: %s", err)
            compat = bridge.CompatReport(
                ok=False,
                errors=(*compat.errors, f"bridge error: {err}"),
                reolink_aio_version=compat.reolink_aio_version,
            )
    return compat, build(True)
