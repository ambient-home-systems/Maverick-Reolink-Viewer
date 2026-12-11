"""Tests for the config flow."""

from typing import Any

from pytest_homeassistant_custom_component.common import MockConfigEntry

from custom_components.reolink_viewer.config_flow import unhelpful_signals
from custom_components.reolink_viewer.const import (
    CONF_BAICHUAN_DEEP_START,
    CONF_CAMERA_ENTITIES,
    CONF_EVENT_CLIP_AFTER,
    CONF_EVENT_CLIP_BEFORE,
    CONF_LEARN_NORMAL,
    CONF_UNUSUAL_SCOPE,
    CONF_UNUSUAL_SENSITIVITY,
    CONF_UNUSUAL_SIGNALS,
    DOMAIN,
    REOLINK_DOMAIN,
)
from homeassistant.config_entries import SOURCE_IGNORE, SOURCE_USER
from homeassistant.const import EntityCategory
from homeassistant.core import HomeAssistant
from homeassistant.data_entry_flow import FlowResultType, section
from homeassistant.helpers import entity_registry as er
from homeassistant.helpers.translation import async_get_translations


async def test_user_flow(hass: HomeAssistant) -> None:
    """With Reolink set up, the user confirms and a single entry is created."""
    MockConfigEntry(domain=REOLINK_DOMAIN, data={}).add_to_hass(hass)
    result = await hass.config_entries.flow.async_init(
        DOMAIN, context={"source": SOURCE_USER}
    )
    assert result["type"] is FlowResultType.FORM
    assert result["step_id"] == "user"
    result = await hass.config_entries.flow.async_configure(result["flow_id"], {})
    assert result["type"] is FlowResultType.CREATE_ENTRY
    assert result["title"] == "Reolink Viewer"
    assert result["data"] == {}
    # What the dialog says once it is added.
    strings = await async_get_translations(hass, "en", "config", [DOMAIN])
    key = f"component.{DOMAIN}.config.create_entry.default"
    assert strings[key] == "Reolink is now in the sidebar."


async def test_reolink_must_be_set_up_first(hass: HomeAssistant) -> None:
    """Without a Reolink entry (an ignored one does not count), it aborts."""
    MockConfigEntry(domain=REOLINK_DOMAIN, data={}, source=SOURCE_IGNORE).add_to_hass(
        hass
    )
    result = await hass.config_entries.flow.async_init(
        DOMAIN, context={"source": SOURCE_USER}
    )
    assert result["type"] is FlowResultType.ABORT
    assert result["reason"] == "reolink_not_set_up"
    strings = await async_get_translations(hass, "en", "config", [DOMAIN])
    assert strings[f"component.{DOMAIN}.config.abort.reolink_not_set_up"] == (
        "Set up your cameras in the Reolink integration first, then add Reolink Viewer."
    )


async def test_single_instance(hass: HomeAssistant) -> None:
    """A second flow aborts."""
    MockConfigEntry(domain=DOMAIN, data={}).add_to_hass(hass)
    result = await hass.config_entries.flow.async_init(
        DOMAIN, context={"source": SOURCE_USER}
    )
    assert result["type"] is FlowResultType.ABORT
    assert result["reason"] == "single_instance_allowed"


def _suggested(schema: Any) -> dict[str, Any]:
    """Return the values a form shows (its suggested values), nested as shown."""
    shown: dict[str, Any] = {}
    for key, value in schema.schema.items():
        if isinstance(value, section):
            shown[str(key)] = _suggested(value.schema)
        elif (key.description or {}).get("suggested_value") is not None:
            shown[str(key)] = key.description["suggested_value"]
    return shown


async def test_options_flow(hass: HomeAssistant) -> None:
    """In sections, defaults filled, shown nested and stored flat."""
    entry = MockConfigEntry(domain=DOMAIN, data={})
    entry.add_to_hass(hass)
    result = await hass.config_entries.options.async_init(entry.entry_id)
    assert result["type"] is FlowResultType.FORM
    assert result["step_id"] == "init"
    schema = result["data_schema"]
    assert schema is not None
    # Learn what is normal at the top; then the sections, in order.
    assert [str(k) for k in schema.schema] == [
        CONF_LEARN_NORMAL,
        "unusual",
        "clips",
        "dashboards",
        "advanced",
    ]
    collapsed = {
        str(k): v.options["collapsed"]
        for k, v in schema.schema.items()
        if isinstance(v, section)
    }
    assert collapsed == {
        "unusual": True,
        "clips": False,
        "dashboards": False,
        "advanced": True,
    }
    # Nothing submitted: every default.
    assert schema({}) == {
        CONF_LEARN_NORMAL: False,
        "unusual": {
            CONF_UNUSUAL_SENSITIVITY: "balanced",
            CONF_UNUSUAL_SCOPE: "together",
            CONF_UNUSUAL_SIGNALS: [],
        },
        "clips": {CONF_EVENT_CLIP_BEFORE: 10, CONF_EVENT_CLIP_AFTER: 10},
        "dashboards": {CONF_CAMERA_ENTITIES: False},
        "advanced": {CONF_BAICHUAN_DEEP_START: True},
    }
    chosen = {
        CONF_LEARN_NORMAL: True,
        "unusual": {
            CONF_UNUSUAL_SENSITIVITY: "few",
            CONF_UNUSUAL_SCOPE: "host",
            CONF_UNUSUAL_SIGNALS: ["alarm_control_panel.house", "person.josh"],
        },
        "clips": {CONF_EVENT_CLIP_BEFORE: 5, CONF_EVENT_CLIP_AFTER: 30},
        "dashboards": {CONF_CAMERA_ENTITIES: True},
        "advanced": {CONF_BAICHUAN_DEEP_START: False},
    }
    result = await hass.config_entries.options.async_configure(
        result["flow_id"], chosen
    )
    assert result["type"] is FlowResultType.CREATE_ENTRY
    flat = {
        CONF_BAICHUAN_DEEP_START: False,
        CONF_CAMERA_ENTITIES: True,
        CONF_LEARN_NORMAL: True,
        CONF_UNUSUAL_SENSITIVITY: "few",
        CONF_UNUSUAL_SCOPE: "host",
        CONF_UNUSUAL_SIGNALS: ["alarm_control_panel.house", "person.josh"],
        CONF_EVENT_CLIP_BEFORE: 5,
        CONF_EVENT_CLIP_AFTER: 30,
    }
    assert entry.options == flat

    # Opened again: what was saved, shown in its sections.
    result = await hass.config_entries.options.async_init(entry.entry_id)
    assert _suggested(result["data_schema"]) == chosen


async def test_options_saved_by_the_old_form_still_load(hass: HomeAssistant) -> None:
    """Flat options from before the sections: shown in them; others kept."""
    old = {
        CONF_BAICHUAN_DEEP_START: True,
        CONF_LEARN_NORMAL: True,
        CONF_UNUSUAL_SENSITIVITY: "many",
        CONF_EVENT_CLIP_AFTER: 20,
        "something_older": 1,
    }
    entry = MockConfigEntry(domain=DOMAIN, data={}, options=old)
    entry.add_to_hass(hass)
    result = await hass.config_entries.options.async_init(entry.entry_id)
    shown = _suggested(result["data_schema"])
    assert shown["unusual"] == {CONF_UNUSUAL_SENSITIVITY: "many"}
    assert shown["clips"] == {CONF_EVENT_CLIP_AFTER: 20}
    assert shown["advanced"] == {CONF_BAICHUAN_DEEP_START: True}
    assert shown[CONF_LEARN_NORMAL] is True
    # Submitted as the form sends it (defaults filled in): stored flat, the
    # unknown one kept.
    result = await hass.config_entries.options.async_configure(
        result["flow_id"],
        {
            CONF_LEARN_NORMAL: True,
            "unusual": {CONF_UNUSUAL_SENSITIVITY: "many"},
            "clips": {CONF_EVENT_CLIP_AFTER: 20},
        },
    )
    assert result["type"] is FlowResultType.CREATE_ENTRY
    assert entry.options == {
        CONF_BAICHUAN_DEEP_START: True,
        CONF_CAMERA_ENTITIES: False,
        CONF_LEARN_NORMAL: True,
        CONF_UNUSUAL_SENSITIVITY: "many",
        CONF_UNUSUAL_SCOPE: "together",
        CONF_UNUSUAL_SIGNALS: [],
        CONF_EVENT_CLIP_BEFORE: 10,
        CONF_EVENT_CLIP_AFTER: 20,
        "something_older": 1,
    }


async def test_the_signal_picker_leaves_out_equipment_talking_about_itself(
    hass: HomeAssistant,
) -> None:
    """Diagnostics, settings and a device's own health are not house-wide signals."""
    registry = er.async_get(hass)
    alarm = registry.async_get_or_create("alarm_control_panel", "demo", "alarm")
    door = registry.async_get_or_create(
        "binary_sensor", "demo", "door", original_device_class="door"
    )
    battery = registry.async_get_or_create(
        "binary_sensor", "demo", "battery", original_device_class="battery"
    )
    firmware = registry.async_get_or_create(
        "binary_sensor", "demo", "firmware", entity_category=EntityCategory.DIAGNOSTIC
    )
    left_out = unhelpful_signals(hass)
    assert battery.entity_id in left_out
    assert firmware.entity_id in left_out
    assert alarm.entity_id not in left_out
    assert door.entity_id not in left_out
