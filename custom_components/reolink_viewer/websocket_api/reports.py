"""Websocket commands: the checks' saved reports."""

from typing import Any

import probatio

from custom_components.reolink_viewer.checks import MAX_TEXT
from custom_components.reolink_viewer.const import DOMAIN
from homeassistant.components import websocket_api
from homeassistant.core import HomeAssistant, callback

from .common import ERR_NOT_LOADED, _loaded_entry


@callback
@websocket_api.websocket_command(
    {
        probatio.Required("type"): f"{DOMAIN}/playback/check_report",
        probatio.Required("report_id"): probatio.All(
            str, probatio.Length(min=1, max=64)
        ),
        probatio.Required("setup"): probatio.All(str, probatio.Length(max=200)),
        probatio.Required("text"): probatio.All(str, probatio.Length(max=MAX_TEXT)),
        probatio.Optional("done", default=False): bool,
    }
)
def ws_check_report(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
) -> None:
    """Save (or update) a playback check report."""
    if (entry := _loaded_entry(hass)) is None:
        connection.send_error(msg["id"], ERR_NOT_LOADED, "Reolink Viewer is not loaded")
        return
    entry.runtime_data.check_reports.save(
        msg["report_id"], msg["setup"], msg["text"], msg["done"]
    )
    connection.send_result(msg["id"])


@callback
@websocket_api.websocket_command(
    {probatio.Required("type"): f"{DOMAIN}/playback/check_reports"}
)
def ws_check_reports(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
) -> None:
    """Return the saved playback check reports, newest first."""
    if (entry := _loaded_entry(hass)) is None:
        connection.send_error(msg["id"], ERR_NOT_LOADED, "Reolink Viewer is not loaded")
        return
    connection.send_result(
        msg["id"], {"reports": entry.runtime_data.check_reports.reports()}
    )
