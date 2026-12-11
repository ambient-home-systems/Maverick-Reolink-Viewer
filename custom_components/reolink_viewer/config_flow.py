"""Config flow for Reolink Viewer: a single instance, with its options.

The options form groups its fields in sections, which Home Assistant submits
nested under each section's key. They are stored flat, with the names they
have always had (the integration reads ``entry.options[CONF_...]``), so the
flow nests the stored values to show them and flattens what it saves.
"""

from collections.abc import Mapping
from typing import Any, override

import probatio

from homeassistant.config_entries import (
    ConfigEntry,
    ConfigFlow,
    ConfigFlowResult,
    OptionsFlow,
)
from homeassistant.core import HomeAssistant, callback
from homeassistant.data_entry_flow import section
from homeassistant.helpers import entity_registry as er
from homeassistant.helpers.selector import (
    EntitySelector,
    EntitySelectorConfig,
    EntityWithDeviceFilterSelectorConfig,
    NumberSelector,
    NumberSelectorConfig,
    NumberSelectorMode,
    SelectSelector,
    SelectSelectorConfig,
    SelectSelectorMode,
)

from .clips import MARGIN_MAX_S
from .const import (
    CONF_BAICHUAN_DEEP_START,
    CONF_CAMERA_ENTITIES,
    CONF_EVENT_CLIP_AFTER,
    CONF_EVENT_CLIP_BEFORE,
    CONF_LEARN_NORMAL,
    CONF_UNUSUAL_SCOPE,
    CONF_UNUSUAL_SENSITIVITY,
    CONF_UNUSUAL_SIGNALS,
    DEFAULT_BAICHUAN_DEEP_START,
    DEFAULT_CAMERA_ENTITIES,
    DEFAULT_EVENT_CLIP_MARGIN,
    DEFAULT_LEARN_NORMAL,
    DOMAIN,
    NAME,
    REOLINK_DOMAIN,
)
from .devices import async_detection_sensors
from .unusual.const import (
    DEFAULT_SCOPE,
    DEFAULT_SENSITIVITY,
    SCOPES,
    SENSITIVITY_BALANCED,
    SENSITIVITY_FEW,
    SENSITIVITY_MANY,
    SIGNAL_DOMAINS,
    SIGNAL_ENUM_DOMAINS,
    SIGNAL_SELF_REPORTING,
    SIGNAL_WORLD_CLASSES,
)

# Each option applies at once, without a reload: deep starts and the clip
# margins are read when used; camera entities and "Learn what is normal" are
# applied when the options change (learning off deletes the journal); the
# unusual-activity settings rebuild the model.
_MARGIN = NumberSelector(
    NumberSelectorConfig(
        min=0,
        max=MARGIN_MAX_S,
        step=1,
        unit_of_measurement="s",
        mode=NumberSelectorMode.BOX,
    )
)

SECTION_UNUSUAL = "unusual"
SECTION_CLIPS = "clips"
SECTION_DASHBOARDS = "dashboards"
SECTION_ADVANCED = "advanced"
# The options in each section, in the form's order (the rest at the top).
SECTIONS: dict[str, tuple[str, ...]] = {
    SECTION_UNUSUAL: (
        CONF_UNUSUAL_SENSITIVITY,
        CONF_UNUSUAL_SCOPE,
        CONF_UNUSUAL_SIGNALS,
    ),
    SECTION_CLIPS: (CONF_EVENT_CLIP_BEFORE, CONF_EVENT_CLIP_AFTER),
    SECTION_DASHBOARDS: (CONF_CAMERA_ENTITIES,),
    SECTION_ADVANCED: (CONF_BAICHUAN_DEEP_START,),
}
COLLAPSED = {SECTION_UNUSUAL, SECTION_ADVANCED}


@callback
def unhelpful_signals(hass: HomeAssistant) -> list[str]:
    """Entities the signal picker leaves out (Stamina's ``signal_picker``).

    The cameras' own detection sensors (they are the detections: a person
    counted as a signal of a person makes every event ordinary), and
    equipment talking about itself: diagnostic and configuration entities,
    and binary sensors of a device's own health (battery, connectivity...).
    """
    try:
        own = set(async_detection_sensors(hass))
    except Exception:  # noqa: BLE001 - the Reolink integration not ready: none to hide
        own = set()
    for entry in er.async_get(hass).entities.values():
        if entry.domain not in SIGNAL_DOMAINS:
            continue
        device_class = entry.device_class or entry.original_device_class
        if entry.entity_category is not None or (
            entry.domain == "binary_sensor" and device_class in SIGNAL_SELF_REPORTING
        ):
            own.add(entry.entity_id)
    return sorted(own)


def _signals_selector(hass: HomeAssistant) -> EntitySelector:
    """Return the picker of house-wide signals, without the unhelpful ones."""
    return EntitySelector(
        EntitySelectorConfig(
            multiple=True,
            filter=[
                EntityWithDeviceFilterSelectorConfig(domain=list(SIGNAL_DOMAINS)),
                EntityWithDeviceFilterSelectorConfig(
                    domain=list(SIGNAL_ENUM_DOMAINS), device_class="enum"
                ),
                EntityWithDeviceFilterSelectorConfig(
                    domain=list(SIGNAL_ENUM_DOMAINS),
                    device_class=list(SIGNAL_WORLD_CLASSES),
                ),
            ],
            exclude_entities=unhelpful_signals(hass),
        )
    )


def options_schema(hass: HomeAssistant) -> probatio.Schema:
    """Return the options form: Learn what is normal, then the sections."""
    fields: dict[str, tuple[probatio.Marker, Any]] = {
        CONF_LEARN_NORMAL: (
            probatio.Required(CONF_LEARN_NORMAL, default=DEFAULT_LEARN_NORMAL),
            bool,
        ),
        CONF_UNUSUAL_SENSITIVITY: (
            probatio.Required(CONF_UNUSUAL_SENSITIVITY, default=DEFAULT_SENSITIVITY),
            SelectSelector(
                SelectSelectorConfig(
                    options=[SENSITIVITY_FEW, SENSITIVITY_BALANCED, SENSITIVITY_MANY],
                    mode=SelectSelectorMode.LIST,
                    translation_key=CONF_UNUSUAL_SENSITIVITY,
                )
            ),
        ),
        CONF_UNUSUAL_SCOPE: (
            probatio.Required(CONF_UNUSUAL_SCOPE, default=DEFAULT_SCOPE),
            SelectSelector(
                SelectSelectorConfig(
                    options=list(SCOPES),
                    mode=SelectSelectorMode.LIST,
                    translation_key=CONF_UNUSUAL_SCOPE,
                )
            ),
        ),
        CONF_UNUSUAL_SIGNALS: (
            probatio.Optional(CONF_UNUSUAL_SIGNALS, default=[]),
            _signals_selector(hass),
        ),
        CONF_EVENT_CLIP_BEFORE: (
            probatio.Required(
                CONF_EVENT_CLIP_BEFORE, default=DEFAULT_EVENT_CLIP_MARGIN
            ),
            _MARGIN,
        ),
        CONF_EVENT_CLIP_AFTER: (
            probatio.Required(CONF_EVENT_CLIP_AFTER, default=DEFAULT_EVENT_CLIP_MARGIN),
            _MARGIN,
        ),
        CONF_CAMERA_ENTITIES: (
            probatio.Required(CONF_CAMERA_ENTITIES, default=DEFAULT_CAMERA_ENTITIES),
            bool,
        ),
        CONF_BAICHUAN_DEEP_START: (
            probatio.Required(
                CONF_BAICHUAN_DEEP_START, default=DEFAULT_BAICHUAN_DEEP_START
            ),
            bool,
        ),
    }
    in_sections = {key for keys in SECTIONS.values() for key in keys}
    schema: dict[probatio.Marker, Any] = {
        marker: validator
        for key, (marker, validator) in fields.items()
        if key not in in_sections
    }
    for name, keys in SECTIONS.items():
        schema[probatio.Required(name, default={})] = section(
            probatio.Schema(dict(fields[key] for key in keys)),
            {"collapsed": name in COLLAPSED},
        )
    return probatio.Schema(schema)


def nest(options: Mapping[str, Any]) -> dict[str, Any]:
    """Return stored (flat) options as the sectioned form shows them."""
    in_sections = {key for keys in SECTIONS.values() for key in keys}
    nested: dict[str, Any] = {k: v for k, v in options.items() if k not in in_sections}
    for name, keys in SECTIONS.items():
        nested[name] = {key: options[key] for key in keys if key in options}
    return nested


def flatten(values: Mapping[str, Any]) -> dict[str, Any]:
    """Return the sectioned form's values as they are stored (flat)."""
    flat: dict[str, Any] = {k: v for k, v in values.items() if k not in SECTIONS}
    for name in SECTIONS:
        flat.update(values.get(name) or {})
    return flat


class ReolinkViewerOptionsFlow(OptionsFlow):
    """The options, in sections, stored flat."""

    async def async_step_init(
        self, user_input: dict[str, Any] | None = None
    ) -> ConfigFlowResult:
        """Show the options; save them flat, keeping any the form does not show."""
        if user_input is not None:
            return self.async_create_entry(
                data={**self.config_entry.options, **flatten(user_input)}
            )
        return self.async_show_form(
            step_id="init",
            data_schema=self.add_suggested_values_to_schema(
                options_schema(self.hass), nest(self.config_entry.options)
            ),
        )


class ReolinkViewerConfigFlow(ConfigFlow, domain=DOMAIN):
    """Handle the config flow."""

    VERSION = 1

    async def async_step_user(
        self, user_input: dict[str, Any] | None = None
    ) -> ConfigFlowResult:
        """Confirm and create the single entry, once Reolink is set up."""
        # manifest.json sets single_config_entry, so HA aborts a second flow
        # before it reaches this step.
        if not self.hass.config_entries.async_entries(
            REOLINK_DOMAIN, include_ignore=False
        ):
            return self.async_abort(reason="reolink_not_set_up")
        if user_input is not None:
            return self.async_create_entry(title=NAME, data={})
        return self.async_show_form(step_id="user", data_schema=probatio.Schema({}))

    @staticmethod
    @callback
    @override
    def async_get_options_flow(config_entry: ConfigEntry) -> ReolinkViewerOptionsFlow:
        """Return the options flow."""
        return ReolinkViewerOptionsFlow()
