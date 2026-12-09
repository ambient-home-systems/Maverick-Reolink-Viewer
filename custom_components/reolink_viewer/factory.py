"""Settings changed from factory (Phase 11.5): each setting's factory value.

Reolink's HTTP API answers a ``Get`` asked with ``"action": 1`` with the
current value and, where the firmware keeps it, the ``initial`` (factory)
one. The owner's cameras did (the probe, 2026-12-09): 66 of the NVR's 72
commands and every direct camera's but the Doorbell's (it speaks only the
Reolink protocol). Nothing in Home Assistant holds a factory value, so
Settings asks here.

Each Home Assistant Reolink setting that has a factory value is mapped to
the command and field behind it. The reply's current and factory values are
both turned into the entity's state the way the Reolink integration turns
reolink-aio's values into it. A factory value is kept only if the current one
equals Home Assistant's state: a field mapped wrongly, or one some firmware
holds differently, shows no mark rather than a wrong one.

Read-only: the bridge refuses anything but a ``Get``. Each command is a
scheduler job at settings priority. Each camera is asked once, and its
values are kept until Home Assistant restarts or the firmware changes. A
battery camera off wired power is not asked, as asking wakes it; nor is a
sleeping or offline camera.
"""

import asyncio
from collections.abc import Callable
from dataclasses import dataclass
from functools import partial
import logging
import math
from statistics import mean
from typing import Any

from homeassistant.const import STATE_UNAVAILABLE, STATE_UNKNOWN
from homeassistant.core import HomeAssistant
from homeassistant.helpers import entity_registry as er

from . import bridge
from .bridge import ReolinkHostHandle
from .devices import SettingsTarget
from .scheduler import Priority, Scheduler

_LOGGER = logging.getLogger(__name__)

# Each command's run time, not counting time queued (s).
ASK_TIMEOUT_S = 10.0

type Params = tuple[tuple[str, str], ...]
type Request = tuple[str, Params]


@dataclass(frozen=True, slots=True)
class Field:
    """Where a setting is in a command's reply, and how Home Assistant shows it."""

    cmd: str
    # A reply's ``value`` (or ``initial``) → the entity's state; None if absent.
    convert: Callable[[Any], Any]
    # Parameters besides the channel.
    params: Params = ()
    # A per-channel entity only on an NVR: elsewhere it is the host's own,
    # which reads another field.
    nvr_only: bool = False

    @property
    def request(self) -> Request:
        """The command and parameters to ask (the same for all its fields)."""
        return (self.cmd, self.params)


def _at(value: Any, path: str) -> Any:
    for key in path.split("."):
        if not isinstance(value, dict):
            return None
        value = value.get(key)
    return value


def _number(value: Any) -> int | float | None:
    if isinstance(value, bool) or not isinstance(value, int | float):
        return None
    return value


def number(cmd: str, path: str, params: Params = ()) -> Field:
    """Map a number entity: the field as it is."""
    return Field(cmd, lambda v: _number(_at(v, path)), params)


def whole(cmd: str, path: str) -> Field:
    """Map a select of numbers (frame and bit rates): ``str(value)``."""

    def convert(value: Any) -> str | None:
        found = _number(_at(value, path))
        return str(found) if isinstance(found, int) else None

    return Field(cmd, convert)


def text(cmd: str, path: str) -> Field:
    """Map a select of the device's own words (encodings): the field as it is."""

    def convert(value: Any) -> str | None:
        found = _at(value, path)
        return found if isinstance(found, str) else None

    return Field(cmd, convert)


def option(cmd: str, path: str, enum: str) -> Field:
    """Map a select through one of reolink-aio's enums: the member's name."""

    def convert(value: Any) -> str | None:
        found = _at(value, path)
        return None if found is None else bridge.option_name(enum, found)

    return Field(cmd, convert)


def switch(cmd: str, path: str, on: Any, *, nvr_only: bool = False) -> Field:
    """Map a switch: on when the field holds ``on``."""

    def convert(value: Any) -> str | None:
        found = _at(value, path)
        if found is None:
            return None
        return "on" if found == on else "off"

    return Field(cmd, convert, nvr_only=nvr_only)


def _motion_sensitivity(value: Any) -> float | None:
    """reolink-aio's ``md_sensitivity``: 51 less the device's (1 is most)."""
    md = _at(value, "MdAlarm")
    if not isinstance(md, dict):
        return None
    if md.get("useNewSens", 0) == 1:
        found = _number(_at(md, "newSens.sensDef"))
        return None if found is None else 51 - found
    sens = md.get("sens")
    if not isinstance(sens, list) or not sens:
        return None
    each = [
        _number(s.get("sensitivity")) if isinstance(s, dict) else None for s in sens
    ]
    if any(s is None for s in each):
        return None
    return 51 - mean(s for s in each if s is not None)


def _post_recording(value: Any) -> str | None:
    """reolink-aio's ``post_recording_time``: "Auto" if the AI decides."""
    rec = _at(value, "Rec")
    if not isinstance(rec, dict):
        return None
    if rec.get("postRecAi"):
        return "Auto"
    found = rec.get("postRec")
    return found if isinstance(found, str) else None


# Home Assistant's names for reolink-aio's AI types.
_AI_TYPES = {
    "face": "face",
    "person": "people",
    "vehicle": "vehicle",
    "non_motor_vehicle": "non-motor vehicle",
    "package": "package",
    "pet": "dog_cat",
    "animal": "dog_cat",
}

# (domain, translation key) → the field, as Home Assistant's Reolink
# integration reads it (number.py, select.py and switch.py's ``value``).
FIELDS: dict[tuple[str, str], Field] = {
    ("number", "image_brightness"): number("GetImage", "Image.bright"),
    ("number", "image_contrast"): number("GetImage", "Image.contrast"),
    ("number", "image_saturation"): number("GetImage", "Image.saturation"),
    ("number", "image_sharpness"): number("GetImage", "Image.sharpen"),
    ("number", "image_hue"): number("GetImage", "Image.hue"),
    ("number", "day_night_switch_threshold"): number("GetIsp", "Isp.dayNightThreshold"),
    ("number", "volume"): number("GetAudioCfg", "AudioCfg.volume"),
    ("number", "motion_sensitivity"): Field("GetMdAlarm", _motion_sensitivity),
    ("number", "floodlight_brightness"): number("GetWhiteLed", "WhiteLed.bright"),
    **{
        ("number", f"ai_{name}_{kind}"): number(
            "GetAiAlarm", f"AiAlarm.{path}", (("ai_type", ai_type),)
        )
        for name, ai_type in _AI_TYPES.items()
        for kind, path in (("sensitivity", "sensitivity"), ("delay", "stay_time"))
    },
    ("select", "day_night_mode"): option("GetIsp", "Isp.dayNight", "DayNightEnum"),
    ("select", "hdr"): option("GetIsp", "Isp.hdr", "HDREnum"),
    ("select", "binning_mode"): option("GetIsp", "Isp.binningMode", "BinningModeEnum"),
    ("select", "anti_flicker"): option("GetIsp", "Isp.antiFlicker", "AntiFlickerEnum"),
    ("select", "exposure"): option("GetIsp", "Isp.exposure", "ExposureEnum"),
    ("select", "floodlight_mode"): option(
        "GetWhiteLed", "WhiteLed.mode", "SpotlightModeEnum"
    ),
    **{
        ("select", f"{stream}_{name}"): make("GetEnc", f"Enc.{stream}Stream.{path}")
        for stream in ("main", "sub")
        for name, path, make in (
            ("frame_rate", "frameRate", whole),
            ("bit_rate", "bitRate", whole),
            ("encoding", "vType", text),
        )
    },
    ("select", "post_rec_time"): Field("GetRecV20", _post_recording),
    ("switch", "ir_lights"): switch("GetIrLights", "IrLights.state", "Auto"),
    ("switch", "record_audio"): switch("GetEnc", "Enc.audio", 1),
    ("switch", "record"): switch("GetRecV20", "Rec.scheduleEnable", 1, nvr_only=True),
    ("switch", "push_notifications"): switch(
        "GetPushV20", "Push.scheduleEnable", 1, nvr_only=True
    ),
}


def field_for(entity: er.RegistryEntry, *, is_nvr: bool) -> Field | None:
    """Return the field behind an entity, or None if it has no factory value."""
    found = FIELDS.get((entity.domain, entity.translation_key or ""))
    if found is None or (found.nvr_only and not is_nvr):
        return None
    return found


def _matches(domain: str, state: str, value: Any) -> bool:
    if domain == "number":
        try:
            return math.isclose(float(state), float(value), abs_tol=1e-6)
        except TypeError, ValueError:
            return False
    return bool(state == value)


def factory_state(domain: str, found: Field, item: dict[str, Any], state: str) -> Any:
    """Return the factory state, if the reply's current value is ``state``.

    None when the reply holds no factory value, or its current value does not
    turn into Home Assistant's state (the mapping does not hold here).
    """
    value, initial = item.get("value"), item.get("initial")
    if value is None or initial is None:
        return None
    now = found.convert(value)
    if now is None or not _matches(domain, state, now):
        return None
    return found.convert(initial)


def skip_reason(handle: ReolinkHostHandle, channel: int) -> str | None:
    """Return why a camera is not asked now, or None to ask it."""
    if handle.baichuan_only:
        return "it answers only over the Reolink protocol"
    info = handle.channel_info(channel)
    if not info.online:
        return "offline"
    if info.is_battery and not info.wired_power:
        return "a battery camera: asking would wake it"
    if info.sleeping:
        return "sleeping"
    return None


class FactoryValues:
    """Each camera's factory values, asked once and kept (Phase 11.5)."""

    def __init__(self, scheduler: Scheduler) -> None:
        """Ask through ``scheduler``."""
        self._scheduler = scheduler
        # (entry, channel, firmware) → entity id → its factory state, or None
        # where there is none to show (no factory value, or the mapping
        # does not hold). An entity not yet answered for is not here.
        self._known: dict[tuple[str, int, str], dict[str, Any]] = {}

    async def async_report(
        self, hass: HomeAssistant, target: SettingsTarget
    ) -> dict[str, Any]:
        """Return the factory state of each setting of a camera connection.

        ``values``: entity id → its factory state (a number for a number
        entity, the option for a select, "on" or "off" for a switch), for each
        setting whose factory value is known. ``skipped``: why the camera was
        not asked, or None.
        """
        handle, channel = target.handle, target.channel
        if (reason := skip_reason(handle, channel)) is not None:
            return {"values": {}, "skipped": reason}
        firmware = handle.channel_info(channel).firmware_version
        known = self._known.setdefault((handle.entry_id, channel, firmware), {})
        wanted = {
            entity.entity_id: (entity.domain, found)
            for entity in target.entities
            if entity.disabled_by is None
            and (found := field_for(entity, is_nvr=handle.is_nvr)) is not None
        }
        missing = {eid: wanted[eid] for eid in wanted if eid not in known}
        replies = await self._ask(
            handle, channel, {found.request for _, found in missing.values()}
        )
        for eid, (domain, found) in missing.items():
            item = replies.get(found.request)
            state = hass.states.get(eid)
            if item is None or state is None:
                continue
            if state.state in (STATE_UNAVAILABLE, STATE_UNKNOWN):
                continue  # asked again next time
            known[eid] = factory_state(domain, found, item, state.state)
        values = {eid: known[eid] for eid in wanted if known.get(eid) is not None}
        return {"values": values, "skipped": None}

    async def _ask(
        self, handle: ReolinkHostHandle, channel: int, requests: set[Request]
    ) -> dict[Request, dict[str, Any]]:
        """Ask each command with ``action`` 1; those that fail are left out."""
        ordered = sorted(requests)
        results = await asyncio.gather(
            *(self._ask_one(handle, channel, request) for request in ordered),
            return_exceptions=True,
        )
        replies: dict[Request, dict[str, Any]] = {}
        for request, result in zip(ordered, results, strict=True):
            if isinstance(result, BaseException):
                _LOGGER.debug("Factory values: %s failed: %r", request[0], result)
                continue
            replies[request] = result
        return replies

    async def _ask_one(
        self, handle: ReolinkHostHandle, channel: int, request: Request
    ) -> dict[str, Any]:
        cmd, params = request
        return await self._scheduler.run(
            handle.entry_id,
            partial(
                handle.async_get_initial, cmd, {"channel": channel, **dict(params)}
            ),
            priority=Priority.SETTINGS,
            key=("factory", handle.entry_id, channel, cmd, params),
            timeout=ASK_TIMEOUT_S,
        )
