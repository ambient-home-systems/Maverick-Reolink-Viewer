"""Sensor: the recording cache's size on disk, on Reolink Viewer's own device.

Diagnostic and disabled by default. Measured from the cache folder at most
every SCAN_INTERVAL: it reads the disk, never a camera.
"""

from datetime import timedelta

from homeassistant.components.sensor import (
    SensorDeviceClass,
    SensorEntity,
    SensorStateClass,
)
from homeassistant.const import EntityCategory, UnitOfInformation
from homeassistant.core import HomeAssistant
from homeassistant.helpers.entity_platform import AddConfigEntryEntitiesCallback

from .discovery import shared_device_info
from .models import ReolinkViewerConfigEntry
from .vodcache import VodCache

PARALLEL_UPDATES = 1
SCAN_INTERVAL = timedelta(minutes=5)
RECORDING_CACHE_UNIQUE_ID = "recording_cache_size"


async def async_setup_entry(
    hass: HomeAssistant,
    entry: ReolinkViewerConfigEntry,
    async_add_entities: AddConfigEntryEntitiesCallback,
) -> None:
    """Add the recording cache's size."""
    async_add_entities([RecordingCacheSize(entry.runtime_data.vod_cache)], True)


class RecordingCacheSize(SensorEntity):
    """How much of the disk the recordings copied for playback take."""

    _attr_has_entity_name = True
    _attr_translation_key = "recording_cache"
    _attr_unique_id = RECORDING_CACHE_UNIQUE_ID
    _attr_device_class = SensorDeviceClass.DATA_SIZE
    _attr_native_unit_of_measurement = UnitOfInformation.BYTES
    _attr_suggested_unit_of_measurement = UnitOfInformation.GIBIBYTES
    _attr_suggested_display_precision = 2
    _attr_state_class = SensorStateClass.MEASUREMENT
    _attr_entity_category = EntityCategory.DIAGNOSTIC
    _attr_entity_registry_enabled_default = False

    def __init__(self, cache: VodCache) -> None:
        """Initialize, on Reolink Viewer's own device."""
        self._cache = cache
        self._attr_device_info = shared_device_info()

    async def async_update(self) -> None:
        """Measure the cache folder."""
        stats = await self._cache.async_stats()
        self._attr_native_value = stats.get("disk_bytes")
