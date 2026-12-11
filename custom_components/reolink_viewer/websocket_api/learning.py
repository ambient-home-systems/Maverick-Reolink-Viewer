"""Websocket commands: the detection journal and unusual activity."""

import time
from typing import Any

import probatio

from custom_components.reolink_viewer.binary_sensor import UNUSUAL_SENSOR_SUFFIX
from custom_components.reolink_viewer.const import DOMAIN, SHARED_DEVICE
from custom_components.reolink_viewer.unusual import check as unusual_check
from custom_components.reolink_viewer.unusual.model import mark_payload
from custom_components.reolink_viewer.unusual.score import incidents
from custom_components.reolink_viewer.unusual.shapes import profile_payload
from homeassistant.components import websocket_api
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers import device_registry as dr, entity_registry as er

from .common import ERR_NOT_LEARNING, ERR_NOT_LOADED, _loaded_entry


def _friendly(hass: HomeAssistant, entity_id: str) -> str:
    """Return what Home Assistant calls an entity (its entity id if nothing)."""
    state = hass.states.get(entity_id)
    name = state.attributes.get("friendly_name") if state is not None else None
    return str(name) if name else entity_id


@websocket_api.websocket_command(
    {probatio.Required("type"): f"{DOMAIN}/journal/status"}
)
@websocket_api.async_response
async def ws_journal_status(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
) -> None:
    """Return whether the detection journal records, and what it holds (Phase 8)."""
    entry = _loaded_entry(hass)
    if entry is None:
        connection.send_error(msg["id"], ERR_NOT_LOADED, "Reolink Viewer is not loaded")
        return
    journal = entry.runtime_data.journal
    if not journal.running:
        connection.send_result(msg["id"], {"enabled": False})
        return
    status: dict[str, Any] = {"enabled": True, **await journal.async_status()}
    # The house-wide signals learned with now (one no longer chosen is kept, unread).
    status["signals"] = [
        {**signal, "name": _friendly(hass, signal["entity_id"])}
        for signal in status.get("signals", [])
        if signal["entity_id"] in journal.signals
    ]
    # Phase 8 step 2: what the model makes of each camera, and its marks.
    if (unusual := entry.runtime_data.unusual) is not None:
        status["unusual"] = await unusual.async_status(
            [camera["id"] for camera in status["cameras"]]
        )
    connection.send_result(msg["id"], status)


# The longest window scored at once (a week of a busy property: about a second).
UNUSUAL_MAX_SPAN_MS = 7 * 86_400_000


@websocket_api.websocket_command({probatio.Required("type"): f"{DOMAIN}/unusual/check"})
@websocket_api.async_response
async def ws_unusual_check(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
) -> None:
    """Return the learning check (Phase 8's hand checks, automated).

    Whether it learns and with which house-wide signals; the panel's marks
    since the log of fired events began (at most a week), each with what
    fired for it and how soon; what fired for no mark; and the automations
    listening, with which of them ran on each.
    """
    entry = _loaded_entry(hass)
    if entry is None:
        connection.send_error(msg["id"], ERR_NOT_LOADED, "Reolink Viewer is not loaded")
        return
    data = entry.runtime_data
    journal, unusual, fired = data.journal, data.unusual, data.fired
    if not journal.running:
        connection.send_result(msg["id"], {"enabled": False})
        return
    now = time.time()
    since = max(fired.since or now, now - UNUSUAL_MAX_SPAN_MS / 1000)
    await journal.async_flush()
    status = await journal.async_status()
    learned = {s["entity_id"]: s for s in status.get("signals", [])}
    signals = []
    for entity_id in journal.signals:
        state = hass.states.get(entity_id)
        signals.append(
            {
                "entity_id": entity_id,
                "name": _friendly(hass, entity_id),
                "state": None if state is None else state.state,
                "changes": learned.get(entity_id, {}).get("changes", 0),
            }
        )
    marks = await unusual.async_marks(since=since, until=now)
    matched, unmarked = unusual_check.compare(marks, fired.entries(since))
    # The panel's marks are scored with the model of now; what fired before it
    # was built was scored with the one before, and may differ (v0.63.13).
    built_at = unusual.model.built_at
    # Who listens: the device trigger (Reolink Viewer's own device), a camera's
    # "Unusual activity" sensor, or an event trigger.
    device = dr.async_get(hass).async_get_device_by_identifier(
        SHARED_DEVICE, entry.entry_id
    )
    sensors = [
        e.entity_id
        for e in er.async_entries_for_config_entry(er.async_get(hass), entry.entry_id)
        if e.unique_id.endswith(UNUSUAL_SENSOR_SUFFIX)
    ]
    listening = unusual_check.listening(
        hass, [device.id] if device is not None else [], sensors
    )
    automations = []
    for entity_id, how in sorted(listening.items()):
        state = hass.states.get(entity_id)
        automations.append(
            {
                "entity_id": entity_id,
                "name": _friendly(hass, entity_id),
                "how": how,
                "on": state is not None and state.state == "on",
                "last_triggered": None
                if state is None
                else state.attributes.get("last_triggered"),
            }
        )
    connection.send_result(
        msg["id"],
        {
            "enabled": True,
            "built": bool(built_at),
            "built_at": int(built_at * 1000) if built_at else None,
            "since": int(since * 1000),
            "until": int(now * 1000),
            "signals": signals,
            "marks": matched,
            "unmarked": [
                {
                    "camera": event["camera"],
                    "kind": event["kind"],
                    "start": int(event["start"] * 1000),
                    "delay": round(event["fired"] - event["start"], 1),
                    "relearned": bool(built_at) and event["fired"] < built_at,
                }
                for event in unmarked
            ],
            "automations": automations,
            "prompt_s": unusual_check.PROMPT_S,
        },
    )


@websocket_api.websocket_command(
    {
        probatio.Required("type"): f"{DOMAIN}/unusual/events",
        probatio.Required("since"): int,
        probatio.Required("until"): int,
        probatio.Optional("camera"): str,
        probatio.Optional("unusual_only", default=False): bool,
    }
)
@websocket_api.async_response
async def ws_unusual_events(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
) -> None:
    """Return the journal's events in [since, until) (epoch ms), each scored (Phase 8).

    Each with its sentence and every signal's contribution; while a camera is
    still learning, its events are scored and none is unusual.
    """
    entry = _loaded_entry(hass)
    if entry is None:
        connection.send_error(msg["id"], ERR_NOT_LOADED, "Reolink Viewer is not loaded")
        return
    journal, unusual = entry.runtime_data.journal, entry.runtime_data.unusual
    if not journal.running:
        connection.send_error(
            msg["id"], ERR_NOT_LEARNING, "Learn what is normal is off"
        )
        return
    since, until = msg["since"], msg["until"]
    if not 0 < until - since <= UNUSUAL_MAX_SPAN_MS:
        connection.send_error(
            msg["id"],
            websocket_api.ERR_INVALID_FORMAT,
            "until must be after since, by at most 7 days",
        )
        return
    # What is pending in the journal, so the last minute is scored too.
    await journal.async_flush()
    scored = await unusual.async_window(
        since=since / 1000, until=until / 1000, camera=msg.get("camera")
    )
    # Each event with its incident's number (the same kind on several cameras
    # within a minute is one incident).
    events: list[dict[str, Any]] = []
    for number, group in enumerate(incidents(scored)):
        events.extend(
            {**mark_payload(event, result), "incident": number}
            for event, result in group
            if result.unusual or not msg["unusual_only"]
        )
    events.sort(key=lambda payload: payload["start"])
    connection.send_result(msg["id"], {"events": events})


@websocket_api.websocket_command(
    {
        probatio.Required("type"): f"{DOMAIN}/unusual/marks",
        probatio.Required("since"): int,
        probatio.Required("until"): int,
    }
)
@websocket_api.async_response
async def ws_unusual_marks(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
) -> None:
    """Return the incidents marked unusual in [since, until) (epoch ms), for the panel.

    Each with its sentence, its signals and every camera's event in it; and
    whether each camera marks yet. Learning off is no error: nothing is marked.
    """
    entry = _loaded_entry(hass)
    if entry is None:
        connection.send_error(msg["id"], ERR_NOT_LOADED, "Reolink Viewer is not loaded")
        return
    journal, unusual = entry.runtime_data.journal, entry.runtime_data.unusual
    if not journal.running:
        connection.send_result(
            msg["id"], {"enabled": False, "marks": [], "cameras": {}}
        )
        return
    since, until = msg["since"], msg["until"]
    if not 0 < until - since <= UNUSUAL_MAX_SPAN_MS:
        connection.send_error(
            msg["id"],
            websocket_api.ERR_INVALID_FORMAT,
            "until must be after since, by at most 7 days",
        )
        return
    await journal.async_flush()
    marks = await unusual.async_marks(since=since / 1000, until=until / 1000)
    cameras = {*unusual.model.per_camera, *unusual.names}
    connection.send_result(
        msg["id"],
        {
            "enabled": True,
            "built": bool(unusual.model.built_at),
            "marks": marks,
            "cameras": {camera: unusual.state(camera) for camera in sorted(cameras)},
        },
    )


@websocket_api.websocket_command(
    {
        probatio.Required("type"): f"{DOMAIN}/unusual/profile",
        probatio.Required("camera_id"): str,
    }
)
@callback
def ws_unusual_profile(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
) -> None:
    """Return what one camera has learned (Phase 8.3), and whether it marks yet.

    Per kind it has seen: when, for how long, what fired first and on which days.
    Read off the model in memory (built nightly), so it costs nothing to ask.
    Learning off is no error: nothing has been learned.
    """
    entry = _loaded_entry(hass)
    if entry is None:
        connection.send_error(msg["id"], ERR_NOT_LOADED, "Reolink Viewer is not loaded")
        return
    journal, unusual = entry.runtime_data.journal, entry.runtime_data.unusual
    if not journal.running:
        connection.send_result(msg["id"], {"enabled": False})
        return
    camera = msg["camera_id"]
    model = unusual.model
    connection.send_result(
        msg["id"],
        {
            "enabled": True,
            "built": bool(model.built_at),
            "state": unusual.state(camera),
            **profile_payload(
                model,
                [camera],
                names=unusual.names,
                label=lambda entity_id: _friendly(hass, entity_id),
            ),
        },
    )
