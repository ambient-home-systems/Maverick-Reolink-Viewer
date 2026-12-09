"""Tests for settings changed from factory (Phase 11.5)."""

import asyncio
from collections.abc import AsyncGenerator
from dataclasses import dataclass, field, replace
from typing import Any, cast
from unittest.mock import AsyncMock, MagicMock, patch

import pytest
from pytest_homeassistant_custom_component.common import MockConfigEntry
from pytest_homeassistant_custom_component.typing import WebSocketGenerator
from reolink_aio.exceptions import ReolinkError

from custom_components.reolink_viewer import bridge
from custom_components.reolink_viewer.bridge import ChannelInfo, StreamEncoding
from custom_components.reolink_viewer.devices import SettingsTarget
from custom_components.reolink_viewer.factory import (
    FIELDS,
    FactoryValues,
    factory_state,
    field_for,
)
from custom_components.reolink_viewer.scheduler import Scheduler
from homeassistant.core import HomeAssistant
from homeassistant.helpers import entity_registry as er


def _convert(domain: str, key: str, value: Any) -> Any:
    return FIELDS[(domain, key)].convert(value)


# Replies' values as the owner's cameras gave them (the probe, 2026-12-09).
ISP = {
    "Isp": {
        "channel": 0,
        "dayNight": "Black&White",
        "hdr": 2,
        "binningMode": 0,
        "antiFlicker": "60HZ",
        "exposure": "Anti-Smearing",
        "dayNightThreshold": 25,
    }
}
ENC = {
    "Enc": {
        "audio": 1,
        "mainStream": {"bitRate": 6144, "frameRate": 25, "vType": "h265"},
        "subStream": {"bitRate": 512, "frameRate": 15, "vType": "h264"},
    }
}


@pytest.mark.parametrize(
    ("domain", "key", "value", "state"),
    [
        ("number", "image_brightness", {"Image": {"bright": 159}}, 159),
        ("number", "image_sharpness", {"Image": {"sharpen": 130}}, 130),
        ("number", "volume", {"AudioCfg": {"volume": 92}}, 92),
        ("number", "floodlight_brightness", {"WhiteLed": {"bright": 80}}, 80),
        ("number", "day_night_switch_threshold", ISP, 25),
        ("number", "ai_person_sensitivity", {"AiAlarm": {"sensitivity": 60}}, 60),
        ("number", "ai_animal_delay", {"AiAlarm": {"stay_time": 2}}, 2),
        ("select", "day_night_mode", ISP, "blackwhite"),
        ("select", "hdr", ISP, "on"),
        ("select", "binning_mode", ISP, "off"),
        ("select", "anti_flicker", ISP, "f60"),
        ("select", "exposure", ISP, "antismearing"),
        ("select", "floodlight_mode", {"WhiteLed": {"mode": 1}}, "auto"),
        ("select", "main_frame_rate", ENC, "25"),
        ("select", "sub_bit_rate", ENC, "512"),
        ("select", "main_encoding", ENC, "h265"),
        ("select", "sub_encoding", ENC, "h264"),
        ("select", "post_rec_time", {"Rec": {"postRec": "1 Minute"}}, "1 Minute"),
        (
            "select",
            "post_rec_time",
            {"Rec": {"postRec": "1 Minute", "postRecAi": 1}},
            "Auto",
        ),
        ("switch", "ir_lights", {"IrLights": {"state": "Auto"}}, "on"),
        ("switch", "ir_lights", {"IrLights": {"state": "Off"}}, "off"),
        ("switch", "record_audio", ENC, "on"),
        ("switch", "record", {"Rec": {"scheduleEnable": 0}}, "off"),
        ("switch", "push_notifications", {"Push": {"scheduleEnable": 1}}, "on"),
        # reolink-aio: 51 less the device's sensitivity (newer firmware).
        (
            "number",
            "motion_sensitivity",
            {"MdAlarm": {"useNewSens": 1, "newSens": {"sensDef": 10}}},
            41,
        ),
        # Older firmware: 51 less the mean of the schedule's sensitivities.
        (
            "number",
            "motion_sensitivity",
            {"MdAlarm": {"sens": [{"sensitivity": 10}, {"sensitivity": 20}]}},
            36,
        ),
    ],
)
def test_each_field_becomes_the_entity_state(
    domain: str, key: str, value: Any, state: Any
) -> None:
    """A reply's value turns into what Home Assistant shows for the entity."""
    assert _convert(domain, key, value) == state


@pytest.mark.parametrize(
    ("domain", "key", "value"),
    [
        ("number", "volume", {}),
        ("number", "volume", {"AudioCfg": {"volume": True}}),
        ("number", "volume", {"AudioCfg": "loud"}),
        ("select", "day_night_mode", {"Isp": {"dayNight": "Sepia"}}),
        ("select", "main_frame_rate", {"Enc": {"mainStream": {"frameRate": 2.5}}}),
        ("select", "main_encoding", {"Enc": {"mainStream": {"vType": 5}}}),
        ("select", "post_rec_time", {"Rec": {"postRec": 60}}),
        ("select", "post_rec_time", {"Record": {}}),
        ("switch", "ir_lights", {"IrLights": {}}),
        ("number", "motion_sensitivity", {"Alarm": {}}),
        ("number", "motion_sensitivity", {"MdAlarm": {"useNewSens": 1}}),
        ("number", "motion_sensitivity", {"MdAlarm": {"sens": []}}),
        ("number", "motion_sensitivity", {"MdAlarm": {"sens": [{"x": 1}, 3]}}),
    ],
)
def test_a_field_absent_or_odd_is_none(domain: str, key: str, value: Any) -> None:
    """A field the reply lacks, or holds oddly, gives no state."""
    assert _convert(domain, key, value) is None


def test_option_names_are_reolink_aios() -> None:
    """An option is the enum member's name, as the Reolink integration shows it."""
    assert bridge.option_name("DayNightEnum", "Auto") == "auto"
    assert bridge.option_name("HDREnum", 1) == "auto"
    assert bridge.option_name("HDREnum", 7) is None
    assert bridge.option_name("HDREnum", [1]) is None
    with pytest.raises(ValueError, match="not an option enum"):
        bridge.option_name("VodRequestType", 1)
    # An enum this reolink-aio lacks shows nothing.
    with patch("reolink_aio.enums.HDREnum", None):
        assert bridge.option_name("HDREnum", 1) is None


def test_a_factory_value_needs_the_current_one_to_match() -> None:
    """The self-check: the reply's value must be Home Assistant's state."""
    volume = FIELDS[("number", "volume")]
    item = {
        "value": {"AudioCfg": {"volume": 92}},
        "initial": {"AudioCfg": {"volume": 50}},
    }
    assert factory_state("number", volume, item, "92") == 50
    assert factory_state("number", volume, item, "92.0") == 50
    assert factory_state("number", volume, item, "90") is None
    assert factory_state("number", volume, item, "loud") is None
    assert factory_state("number", volume, {"value": item["value"]}, "92") is None
    assert factory_state("number", volume, {"error": {"rspCode": -9}}, "92") is None
    mode = FIELDS[("select", "day_night_mode")]
    isp: dict[str, Any] = {"value": ISP, "initial": {"Isp": {"dayNight": "Auto"}}}
    assert factory_state("select", mode, isp, "blackwhite") == "auto"
    assert factory_state("select", mode, isp, "color") is None
    # A field the factory value lacks: no mark.
    assert (
        factory_state(
            "select", mode, {"value": ISP, "initial": {"Isp": {}}}, "blackwhite"
        )
        is None
    )


def _entity(
    domain: str, key: str, disabled_by: er.RegistryEntryDisabler | None = None
) -> er.RegistryEntry:
    return cast(
        "er.RegistryEntry",
        MagicMock(
            entity_id=f"{domain}.cam_{key}",
            domain=domain,
            translation_key=key,
            disabled_by=disabled_by,
        ),
    )


def test_recording_and_push_are_per_channel_only_on_an_nvr() -> None:
    """Elsewhere they are the host's own switches, which read another field."""
    record = _entity("switch", "record")
    assert field_for(record, is_nvr=True) is not None
    assert field_for(record, is_nvr=False) is None
    assert field_for(_entity("switch", "ir_lights"), is_nvr=False) is not None
    assert field_for(_entity("light", "floodlight"), is_nvr=True) is None


def _info(**changes: Any) -> ChannelInfo:
    stream = StreamEncoding(codec="h264", bit_rate=None, frame_rate=None)
    info = ChannelInfo(
        channel=0,
        name="Back Yard",
        model="Reolink Duo 3 PoE",
        hardware_version="DUO3",
        firmware_version="v3.0.0.5049",
        online=True,
        sleeping=False,
        is_battery=False,
        is_doorbell=False,
        supports_replay=True,
        supports_stream=True,
        main=stream,
        sub=stream,
    )
    return replace(info, **changes)


@dataclass
class FakeHandle:
    """A host as FactoryValues uses it: answers from ``replies`` per command."""

    replies: dict[str, Any]
    is_nvr: bool = True
    baichuan_only: bool = False
    info: ChannelInfo = field(default_factory=_info)
    entry_id: str = "entry"
    asked: list[tuple[str, dict[str, Any]]] = field(default_factory=list)

    def channel_info(self, channel: int) -> ChannelInfo:
        return replace(self.info, channel=channel)

    async def async_get_initial(
        self, cmd: str, param: dict[str, Any]
    ) -> dict[str, Any]:
        self.asked.append((cmd, param))
        await asyncio.sleep(0)
        reply = self.replies[cmd]
        if isinstance(reply, BaseException):
            raise reply
        return cast("dict[str, Any]", reply)


@pytest.fixture
async def scheduler() -> AsyncGenerator[Scheduler]:
    scheduler = Scheduler(default_limit=2)
    yield scheduler
    await scheduler.async_shutdown()


def _target(handle: FakeHandle, *entities: er.RegistryEntry) -> SettingsTarget:
    return SettingsTarget(cast("bridge.ReolinkHostHandle", handle), 0, entities)


VOLUME = {
    "value": {"AudioCfg": {"volume": 92}},
    "initial": {"AudioCfg": {"volume": 50}},
}
IR = {
    "value": {"IrLights": {"state": "Auto"}},
    "initial": {"IrLights": {"state": "Auto"}},
}


async def test_each_command_is_asked_once_and_kept(
    hass: HomeAssistant, scheduler: Scheduler
) -> None:
    """A second look asks nothing; the values come from what was kept."""
    handle = FakeHandle({"GetAudioCfg": VOLUME, "GetIrLights": IR})
    volume, ir = _entity("number", "volume"), _entity("switch", "ir_lights")
    hass.states.async_set(volume.entity_id, "92")
    hass.states.async_set(ir.entity_id, "on")
    factory = FactoryValues(scheduler)
    report = await factory.async_report(hass, _target(handle, volume, ir))
    assert report == {
        "values": {volume.entity_id: 50, ir.entity_id: "on"},
        "skipped": None,
    }
    assert sorted(handle.asked) == [
        ("GetAudioCfg", {"channel": 0}),
        ("GetIrLights", {"channel": 0}),
    ]
    # Changed since: the factory value stands; nothing is asked again.
    hass.states.async_set(volume.entity_id, "70")
    assert await factory.async_report(hass, _target(handle, volume, ir)) == report
    assert len(handle.asked) == 2
    # Another firmware may hold other factory values: asked again.
    handle.info = _info(firmware_version="v3.0.0.6000")
    await factory.async_report(hass, _target(handle, volume, ir))
    assert len(handle.asked) == 4


async def test_a_mapping_that_does_not_hold_is_kept_as_no_mark(
    hass: HomeAssistant, scheduler: Scheduler
) -> None:
    """The reply disagrees with Home Assistant: no mark, and not asked again."""
    handle = FakeHandle({"GetAudioCfg": VOLUME})
    volume = _entity("number", "volume")
    hass.states.async_set(volume.entity_id, "80")
    factory = FactoryValues(scheduler)
    for _ in range(2):
        report = await factory.async_report(hass, _target(handle, volume))
        assert report == {"values": {}, "skipped": None}
    assert len(handle.asked) == 1


async def test_what_could_not_be_checked_is_asked_again(
    hass: HomeAssistant, scheduler: Scheduler
) -> None:
    """A failed command, or an entity unavailable then, is asked next time."""
    handle = FakeHandle(
        {"GetAudioCfg": VOLUME, "GetIrLights": ReolinkError("the camera hung up")}
    )
    volume, ir = _entity("number", "volume"), _entity("switch", "ir_lights")
    gone = _entity("number", "image_brightness")
    handle.replies["GetImage"] = {
        "value": {"Image": {"bright": 159}},
        "initial": {"Image": {"bright": 128}},
    }
    hass.states.async_set(volume.entity_id, "unavailable")
    hass.states.async_set(ir.entity_id, "on")
    factory = FactoryValues(scheduler)
    target = _target(handle, volume, ir, gone)
    assert await factory.async_report(hass, target) == {"values": {}, "skipped": None}
    hass.states.async_set(volume.entity_id, "92")
    hass.states.async_set(gone.entity_id, "159")
    handle.replies["GetIrLights"] = IR
    report = await factory.async_report(hass, target)
    assert report["values"] == {
        volume.entity_id: 50,
        ir.entity_id: "on",
        gone.entity_id: 128,
    }
    assert len(handle.asked) == 6


async def test_a_disabled_entity_or_one_with_no_factory_value_is_not_asked(
    hass: HomeAssistant, scheduler: Scheduler
) -> None:
    """Only enabled settings with a field behind them are asked for."""
    handle = FakeHandle({})
    disabled = _entity("number", "volume", er.RegistryEntryDisabler.INTEGRATION)
    light = _entity("light", "floodlight")
    record = _entity("switch", "record")
    handle.is_nvr = False
    report = await FactoryValues(scheduler).async_report(
        hass, _target(handle, disabled, light, record)
    )
    assert report == {"values": {}, "skipped": None}
    assert handle.asked == []


async def test_ai_settings_ask_their_own_type(
    hass: HomeAssistant, scheduler: Scheduler
) -> None:
    """Each AI type is its own GetAiAlarm; sensitivity and delay share one."""

    def ai(sensitivity: int, initial: int) -> dict[str, Any]:
        return {
            "value": {"AiAlarm": {"sensitivity": sensitivity, "stay_time": 1}},
            "initial": {"AiAlarm": {"sensitivity": initial, "stay_time": 0}},
        }

    handle = FakeHandle({"GetAiAlarm": ai(70, 60)})
    person = _entity("number", "ai_person_sensitivity")
    delay = _entity("number", "ai_person_delay")
    pet = _entity("number", "ai_animal_sensitivity")
    hass.states.async_set(person.entity_id, "70")
    hass.states.async_set(delay.entity_id, "1")
    hass.states.async_set(pet.entity_id, "70")
    report = await FactoryValues(scheduler).async_report(
        hass, _target(handle, person, delay, pet)
    )
    assert report["values"] == {
        person.entity_id: 60,
        delay.entity_id: 0,
        pet.entity_id: 60,
    }
    assert sorted(handle.asked, key=str) == [
        ("GetAiAlarm", {"channel": 0, "ai_type": "dog_cat"}),
        ("GetAiAlarm", {"channel": 0, "ai_type": "people"}),
    ]


@pytest.mark.parametrize(
    ("changes", "baichuan_only", "reason"),
    [
        ({}, True, "it answers only over the Reolink protocol"),
        ({"online": False}, False, "offline"),
        ({"is_battery": True}, False, "a battery camera: asking would wake it"),
        ({"sleeping": True}, False, "sleeping"),
    ],
)
async def test_a_camera_that_cannot_answer_now_is_not_asked(
    hass: HomeAssistant,
    scheduler: Scheduler,
    changes: dict[str, Any],
    baichuan_only: bool,
    reason: str,
) -> None:
    """Asking would wake it, or it cannot answer over HTTP."""
    handle = FakeHandle({"GetAudioCfg": VOLUME}, baichuan_only=baichuan_only)
    handle.info = _info(**changes)
    report = await FactoryValues(scheduler).async_report(
        hass, _target(handle, _entity("number", "volume"))
    )
    assert report == {"values": {}, "skipped": reason}
    assert handle.asked == []


async def test_a_battery_camera_on_wired_power_is_asked(
    hass: HomeAssistant, scheduler: Scheduler
) -> None:
    """On wired power it never sleeps: asking wakes nothing."""
    handle = FakeHandle({"GetAudioCfg": VOLUME})
    handle.info = _info(is_battery=True, wired_power=True)
    volume = _entity("number", "volume")
    hass.states.async_set(volume.entity_id, "92")
    report = await FactoryValues(scheduler).async_report(hass, _target(handle, volume))
    assert report["values"] == {volume.entity_id: 50}


# ---- Through the websocket, on HA's Reolink integration (mocked NVR) ----


def _answer(body: list[dict[str, Any]], **_kwargs: Any) -> list[dict[str, Any]]:
    """The NVR's channel 0 as the mocked Home Assistant shows it, and its factory."""
    (request,) = body
    assert request["action"] == 1
    cmd = request["cmd"]
    value: dict[str, Any]
    initial: dict[str, Any]
    match cmd:
        case "GetAudioCfg":
            value, initial = {"AudioCfg": {"volume": 80}}, {"AudioCfg": {"volume": 50}}
        case "GetMdAlarm":
            value = {"MdAlarm": {"useNewSens": 1, "newSens": {"sensDef": 21}}}
            initial = {"MdAlarm": {"useNewSens": 1, "newSens": {"sensDef": 10}}}
        case "GetAiAlarm":
            value = {"AiAlarm": {"sensitivity": 50}}
            initial = {"AiAlarm": {"sensitivity": 60}}
        case "GetIrLights":
            value = initial = {"IrLights": {"state": "Auto"}}
        case "GetEnc":
            value, initial = {"Enc": {"audio": 1}}, {"Enc": {"audio": 0}}
        case "GetRecV20":
            value = initial = {"Rec": {"scheduleEnable": 1}}
        case "GetPushV20":
            value, initial = (
                {"Push": {"scheduleEnable": 1}},
                {"Push": {"scheduleEnable": 0}},
            )
        case "GetWhiteLed":
            value, initial = {"WhiteLed": {"mode": 1}}, {"WhiteLed": {"mode": 0}}
        case "GetIsp":
            # Not what Home Assistant shows (blackwhite): no mark.
            value, initial = (
                {"Isp": {"dayNight": "Color"}},
                {"Isp": {"dayNight": "Auto"}},
            )
        case _:
            raise AssertionError(cmd)
    return [{"cmd": cmd, "code": 0, "value": value, "initial": initial}]


async def _ws(
    hass: HomeAssistant, hass_ws_client: WebSocketGenerator, **msg: Any
) -> dict[str, Any]:
    client = await hass_ws_client(hass)
    await client.send_json_auto_id(msg)
    return cast("dict[str, Any]", await client.receive_json())


async def _connection_device(
    hass: HomeAssistant, hass_ws_client: WebSocketGenerator
) -> str:
    msg = await _ws(hass, hass_ws_client, type="reolink_viewer/devices")
    (camera,) = msg["result"]["cameras"]
    return cast("str", camera["connections"][0]["device_id"])


async def test_factory_values_over_the_websocket(
    hass: HomeAssistant,
    hass_ws_client: WebSocketGenerator,
    loaded_with_entities: MockConfigEntry,
    reolink_host: MagicMock,
) -> None:
    """Each enabled setting whose factory value checks out is in ``values``."""
    reolink_host.send = AsyncMock(side_effect=_answer)
    device_id = await _connection_device(hass, hass_ws_client)
    msg = await _ws(
        hass,
        hass_ws_client,
        type="reolink_viewer/settings/factory",
        device_id=device_id,
    )
    assert msg["success"], msg
    assert msg["result"] == {
        "values": {
            "number.test_reolink_cam_volume": 50,
            "number.test_reolink_cam_motion_sensitivity": 41,
            "number.test_reolink_cam_ai_face_sensitivity": 60,
            "number.test_reolink_cam_ai_person_sensitivity": 60,
            "number.test_reolink_cam_ai_vehicle_sensitivity": 60,
            "number.test_reolink_cam_ai_bicycle_sensitivity": 60,
            "number.test_reolink_cam_ai_package_sensitivity": 60,
            "number.test_reolink_cam_ai_animal_sensitivity": 60,
            "switch.test_reolink_cam_infrared_lights_in_night_mode": "on",
            "switch.test_reolink_cam_record_audio": "off",
            "switch.test_reolink_cam_record": "on",
            "switch.test_reolink_cam_push_notifications": "off",
            "select.test_reolink_cam_floodlight_mode": "off",
        },
        "skipped": None,
    }
    asked = len(reolink_host.send.await_args_list)
    # The NVR's own switches are not the camera's: never asked for.
    assert not any(
        call.args[0][0]["param"].get("channel") != 0
        for call in reolink_host.send.await_args_list
    )
    again = await _ws(
        hass,
        hass_ws_client,
        type="reolink_viewer/settings/factory",
        device_id=device_id,
    )
    assert again["result"] == msg["result"]
    assert len(reolink_host.send.await_args_list) == asked


async def test_factory_values_of_no_camera_connection(
    hass: HomeAssistant,
    hass_ws_client: WebSocketGenerator,
    loaded_with_entities: MockConfigEntry,
) -> None:
    """An NVR, or no device at all, is not a camera connection."""
    devices = await _ws(hass, hass_ws_client, type="reolink_viewer/devices")
    (host,) = devices["result"]["hosts"]
    for device_id in (host["id"], "nope"):
        msg = await _ws(
            hass,
            hass_ws_client,
            type="reolink_viewer/settings/factory",
            device_id=device_id,
        )
        assert msg["error"]["code"] == "not_found"


async def test_factory_values_when_degraded_or_not_loaded(
    hass: HomeAssistant,
    hass_ws_client: WebSocketGenerator,
    loaded_with_entities: MockConfigEntry,
    viewer_entry: MockConfigEntry,
) -> None:
    """Degraded mode asks nothing; an unloaded viewer says so."""
    report = bridge.CompatReport(ok=False, errors=("x",), reolink_aio_version="0")
    with patch.object(bridge, "async_check_compat", return_value=report):
        msg = await _ws(
            hass, hass_ws_client, type="reolink_viewer/settings/factory", device_id="x"
        )
    assert msg["result"] == {
        "values": {},
        "skipped": "Reolink Viewer runs in degraded mode",
    }
    await hass.config_entries.async_unload(viewer_entry.entry_id)
    msg = await _ws(
        hass, hass_ws_client, type="reolink_viewer/settings/factory", device_id="x"
    )
    assert msg["error"]["code"] == "not_loaded"
