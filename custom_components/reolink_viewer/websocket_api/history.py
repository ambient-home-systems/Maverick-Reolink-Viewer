"""Websocket commands: the timeline and events."""

from datetime import UTC, datetime
from typing import Any

import probatio

from custom_components.reolink_viewer import bridge, devices, events
from custom_components.reolink_viewer.const import DOMAIN
from custom_components.reolink_viewer.scheduler import Priority
from custom_components.reolink_viewer.timeconv import epoch_ms
from custom_components.reolink_viewer.timeline import TimelineError
from homeassistant.components import websocket_api
from homeassistant.core import HomeAssistant, callback

from .common import (
    ERR_INCOMPATIBLE,
    ERR_NOT_LOADED,
    ERR_SEARCH_FAILED,
    STREAM,
    _date,
    _loaded_entry,
    _playback_source,
    _user_id,
)


@websocket_api.websocket_command(
    {
        probatio.Required("type"): f"{DOMAIN}/timeline/days",
        probatio.Required("device_id"): str,
        probatio.Required("year"): probatio.All(int, probatio.Range(2000, 2100)),
        probatio.Required("month"): probatio.All(int, probatio.Range(1, 12)),
    }
)
@websocket_api.async_response
async def ws_timeline_days(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
) -> None:
    """Return the days of a month that have recordings (calendar dots)."""
    if (resolved := _playback_source(hass, connection, msg, events=True)) is None:
        return
    entry, source = resolved
    try:
        days, timing = await entry.runtime_data.timeline.async_days(
            source, msg["year"], msg["month"]
        )
    except TimelineError as err:
        connection.send_error(msg["id"], ERR_SEARCH_FAILED, str(err))
        return
    connection.send_result(msg["id"], {"days": days, "timing": timing})


@websocket_api.websocket_command(
    {
        probatio.Required("type"): f"{DOMAIN}/timeline/day",
        probatio.Required("device_id"): str,
        probatio.Required("date"): probatio.All(str, _date),
        probatio.Optional("stream", default="sub"): STREAM,
        # Accept a copy of today this many seconds old (then ask again).
        probatio.Optional("max_age", default=0): probatio.All(
            int, probatio.Range(min=0, max=86400)
        ),
        # A search ahead nobody waits for (the HD list, before HD is asked).
        probatio.Optional("background", default=False): bool,
    }
)
@websocket_api.async_response
async def ws_timeline_day(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
) -> None:
    """Return a camera-local day: recording segments and events, in UTC ms."""
    if (resolved := _playback_source(hass, connection, msg, events=True)) is None:
        return
    entry, source = resolved
    try:
        day, timing = await entry.runtime_data.timeline.async_day(
            source,
            msg["date"],
            msg["stream"],
            priority=Priority.PREFETCH if msg["background"] else Priority.PLAYBACK,
            max_age=msg["max_age"],
        )
    except TimelineError as err:
        connection.send_error(msg["id"], ERR_SEARCH_FAILED, str(err))
        return
    result = day.public(timing)
    result["now"] = epoch_ms(datetime.now(UTC))
    # The events this user has not opened: "New", as on the Timetable.
    since, opened = entry.runtime_data.seen.marks(_user_id(connection), events.now_ms())
    for event in result["events"]:
        event["new"] = (
            event["start"] > since
            and events.event_key(source.camera_id, event["start"]) not in opened
        )
    connection.send_result(msg["id"], result)


@callback
@websocket_api.websocket_command({probatio.Required("type"): f"{DOMAIN}/timeline/warm"})
def ws_timeline_warm(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
) -> None:
    """Fetch today's timeline of every recording camera, at prefetch priority.

    Every camera the events feed lists (``async_event_sources``): those whose
    recordings cannot be played here too, for their events.
    """
    if (entry := _loaded_entry(hass)) is None:
        connection.send_error(msg["id"], ERR_NOT_LOADED, "Reolink Viewer is not loaded")
        return
    if not bridge.async_check_compat(hass).ok:
        connection.send_result(msg["id"], {"cameras": 0})
        return
    sources = devices.async_event_sources(hass)
    entry.async_create_background_task(
        hass, entry.runtime_data.timeline.async_warm(sources), "reolink_viewer warm"
    )
    connection.send_result(msg["id"], {"cameras": len(sources)})


@websocket_api.websocket_command(
    {
        probatio.Required("type"): f"{DOMAIN}/events/recent",
        # A camera-local day; by default each camera's today.
        probatio.Optional("date"): probatio.All(str, _date),
        # Accept copies of today this many seconds old (then ask again).
        probatio.Optional("max_age", default=0): probatio.All(
            int, probatio.Range(min=0, max=86400)
        ),
        # A refresh in the background: after what someone asked for.
        probatio.Optional("background", default=False): bool,
    }
)
@websocket_api.async_response
async def ws_events_recent(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
) -> None:
    """Return a day's events of every recording camera, newest first."""
    if (entry := _loaded_entry(hass)) is None:
        connection.send_error(msg["id"], ERR_NOT_LOADED, "Reolink Viewer is not loaded")
        return
    if not (compat := bridge.async_check_compat(hass)).ok:
        connection.send_error(
            msg["id"],
            ERR_INCOMPATIBLE,
            "Reolink integration internals changed: " + "; ".join(compat.errors),
        )
        return
    data = entry.runtime_data
    result = await events.async_recent(
        hass,
        data.timeline,
        data.seen,
        _user_id(connection),
        day=msg.get("date"),
        max_age=msg["max_age"],
        priority=Priority.PREFETCH if msg["background"] else Priority.PLAYBACK,
    )
    connection.send_result(msg["id"], result)


@websocket_api.websocket_command(
    {
        probatio.Required("type"): f"{DOMAIN}/events/latest",
        probatio.Optional("max_age", default=0): probatio.All(
            int, probatio.Range(min=0, max=86400)
        ),
        probatio.Optional("background", default=False): bool,
    }
)
@websocket_api.async_response
async def ws_events_latest(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
) -> None:
    """Return each recording camera's newest event (the Wall's strip)."""
    if (entry := _loaded_entry(hass)) is None:
        connection.send_error(msg["id"], ERR_NOT_LOADED, "Reolink Viewer is not loaded")
        return
    if not (compat := bridge.async_check_compat(hass)).ok:
        connection.send_error(
            msg["id"],
            ERR_INCOMPATIBLE,
            "Reolink integration internals changed: " + "; ".join(compat.errors),
        )
        return
    data = entry.runtime_data
    result = await events.async_latest(
        hass,
        data.timeline,
        data.seen,
        _user_id(connection),
        max_age=msg["max_age"],
        priority=Priority.PREFETCH if msg["background"] else Priority.PLAYBACK,
    )
    connection.send_result(msg["id"], result)


@websocket_api.websocket_command(
    {
        probatio.Required("type"): f"{DOMAIN}/events/days",
        probatio.Required("year"): probatio.All(int, probatio.Range(2000, 2100)),
        probatio.Required("month"): probatio.All(int, probatio.Range(1, 12)),
    }
)
@websocket_api.async_response
async def ws_events_days(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
) -> None:
    """Return the days of a month with recordings on any camera (calendar dots)."""
    if (entry := _loaded_entry(hass)) is None:
        connection.send_error(msg["id"], ERR_NOT_LOADED, "Reolink Viewer is not loaded")
        return
    if not (compat := bridge.async_check_compat(hass)).ok:
        connection.send_error(
            msg["id"],
            ERR_INCOMPATIBLE,
            "Reolink integration internals changed: " + "; ".join(compat.errors),
        )
        return
    result = await events.async_days(
        hass, entry.runtime_data.timeline, msg["year"], msg["month"]
    )
    connection.send_result(msg["id"], result)


@callback
@websocket_api.websocket_command(
    {
        probatio.Required("type"): f"{DOMAIN}/events/seen",
        probatio.Optional("camera_id"): str,
        probatio.Optional("start"): int,
        probatio.Optional("all", default=False): bool,
    }
)
def ws_events_seen(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
) -> None:
    """Note that this user opened an event, or has seen everything until now."""
    if (entry := _loaded_entry(hass)) is None:
        connection.send_error(msg["id"], ERR_NOT_LOADED, "Reolink Viewer is not loaded")
        return
    seen = entry.runtime_data.seen
    now = events.now_ms()
    if msg["all"]:
        seen.all_seen(_user_id(connection), now)
    elif "camera_id" in msg and "start" in msg:
        seen.opened(_user_id(connection), msg["camera_id"], msg["start"], now)
    else:
        connection.send_error(
            msg["id"], websocket_api.ERR_INVALID_FORMAT, "camera_id and start, or all"
        )
        return
    connection.send_result(msg["id"], {})
