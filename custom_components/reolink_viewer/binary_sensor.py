"""Binary sensors: a camera's "Unusual activity", on the camera's device.

On while a detection marked unusual is going on (and HOLD_S after it ends),
from the model of what is normal for that camera (``unusual/live.py``). One
per camera with detection sensors, only while "Learn what is normal" is on:
turning it off removes them (with the journal they come from), and turning
it on again adds them back with the same entity ids. The automation editor
offers each, and a "Something unusual seen" trigger, on the camera's device.
"""

from typing import Any

from homeassistant.components.binary_sensor import BinarySensorEntity
from homeassistant.const import Platform
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers import device_registry as dr
from homeassistant.helpers.entity_platform import AddConfigEntryEntitiesCallback
from homeassistant.util import dt as dt_util

from . import devices
from .const import CONF_LEARN_NORMAL, DEFAULT_LEARN_NORMAL
from .discovery import async_remove_entities, camera_device, keep
from .models import ReolinkViewerConfigEntry
from .unusual.live import UnusualWatch

PARALLEL_UPDATES = 0

UNUSUAL_SENSOR_SUFFIX = "_unusual_activity"


def unusual_unique_id(camera_id: str) -> str:
    """Return a camera's "Unusual activity" sensor's unique id."""
    return f"{camera_id}{UNUSUAL_SENSOR_SUFFIX}"


async def async_setup_entry(
    hass: HomeAssistant,
    entry: ReolinkViewerConfigEntry,
    async_add_entities: AddConfigEntryEntitiesCallback,
) -> None:
    """Add an "Unusual activity" sensor per camera while learning is on."""
    data = entry.runtime_data
    watch = data.watch
    sensors: dict[str, UnusualActivitySensor] = {}

    @callback
    def discover() -> None:
        if not entry.options.get(CONF_LEARN_NORMAL, DEFAULT_LEARN_NORMAL):
            sensors.clear()
            async_remove_entities(hass, entry.entry_id, Platform.BINARY_SENSOR)
            return
        cameras = {
            s.camera_id
            for s in devices.async_detection_sensors(
                hass, degraded=not data.compat_ok
            ).values()
        }
        new = []
        for camera_id in sorted(cameras - sensors.keys()):
            if (device := camera_device(hass, camera_id)) is None:
                continue  # not in the device registry yet
            sensor = UnusualActivitySensor(watch, camera_id, device)
            keep(sensors, camera_id, sensor)
            new.append(sensor)
        if new:
            async_add_entities(new)
        for camera_id, sensor in sensors.items():
            # Gone from the Reolink integration (its entry reloading, or the
            # camera removed): unavailable until it is back, or removed with
            # its device (``discovery.py``).
            sensor.set_present(camera_id in cameras)

    entry.async_on_unload(data.discovery.async_subscribe(discover))


class UnusualActivitySensor(BinarySensorEntity):
    """On while something unusual for this camera is going on."""

    _attr_has_entity_name = True
    _attr_translation_key = "unusual_activity"
    _attr_should_poll = False

    def __init__(
        self, watch: UnusualWatch, camera_id: str, device: dr.DeviceEntry
    ) -> None:
        """Initialize, on the camera's device."""
        self._watch = watch
        self.camera_id = camera_id
        self._attr_unique_id = unusual_unique_id(camera_id)
        # On the camera's own device, which stays the Reolink integration's.
        self.device_entry = device
        self._present = True
        self._added = False

    async def async_added_to_hass(self) -> None:
        """Follow the watch."""
        await super().async_added_to_hass()
        self._added = True
        self.async_on_remove(self._watch.listen(self.async_write_ha_state))

    async def async_will_remove_from_hass(self) -> None:
        """Stop writing the state."""
        self._added = False

    @callback
    def set_present(self, present: bool) -> None:
        """Mark the sensor unavailable while its camera is gone."""
        if self._present != present:
            self._present = present
            if self._added:
                self.async_write_ha_state()

    @property
    def available(self) -> bool:
        """Return whether it watches ("Learn what is normal" is on) a camera there."""
        return self._present and self._watch.enabled

    @property
    def is_on(self) -> bool:
        """Return whether unusual activity is going on."""
        return self._watch.is_active(self.camera_id)

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        """Return the last unusual detection: what, why, how unusual, when."""
        mark = self._watch.mark(self.camera_id)
        if mark is None:
            return {}
        return {
            "kind": mark.kind,
            "reason": mark.reason,
            "score": round(mark.score, 2),
            "threshold": None if mark.line is None else round(mark.line, 2),
            "start": dt_util.utc_from_timestamp(mark.start).isoformat(),
        }
