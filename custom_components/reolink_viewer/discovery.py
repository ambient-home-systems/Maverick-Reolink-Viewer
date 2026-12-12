"""One discovery of the cameras, shared by every platform of Reolink Viewer.

Each platform subscribes with a callback that adds the entities of cameras
that appeared and marks those of cameras gone unavailable. A run happens when
a platform subscribes, when the device registry changes, when a Reolink entry
is added, removed, loaded or unloaded, when this entry's options change (at
once), and every FALLBACK (a battery camera on wired power can be unplugged
with no registry change). Changes within COOLDOWN_S of each other make one run.

Entities sit on their camera's own device, which stays the Reolink
integration's (a device belongs to one config entry): each entity names it as
its ``device_entry``, so it is listed on the camera's page. One of ours is
removed only when its camera's device is gone from the device registry or no
longer belongs to any Reolink entry: a camera missing from the device model
for now (its Reolink entry reloading, or the camera offline) keeps its
entity, unavailable, and its history.
"""

from collections.abc import Callable
from datetime import datetime, timedelta
import logging

from homeassistant.config_entries import (
    SIGNAL_CONFIG_ENTRY_CHANGED,
    ConfigEntry,
    ConfigEntryChange,
)
from homeassistant.core import CALLBACK_TYPE, Event, HassJob, HomeAssistant, callback
from homeassistant.helpers import device_registry as dr, entity_registry as er
from homeassistant.helpers.device_registry import DeviceEntryType, DeviceInfo
from homeassistant.helpers.dispatcher import async_dispatcher_connect
from homeassistant.helpers.entity import Entity
from homeassistant.helpers.event import async_call_later, async_track_time_interval

from .const import NAME, REOLINK_DOMAIN, SHARED_DEVICE

_LOGGER = logging.getLogger(__name__)

FALLBACK = timedelta(minutes=5)
COOLDOWN_S = 1.0
# The unique ids of a camera's entities: "<camera id><suffix>".
CAMERA_SUFFIXES = ("_keep_warm", "_unusual_activity", "_live")


class Discovery:
    """Run every platform's discovery together, at most once per COOLDOWN_S."""

    def __init__(self, hass: HomeAssistant, entry_id: str) -> None:
        """Initialize (nothing runs until ``async_start``)."""
        self._hass = hass
        self._entry_id = entry_id
        self._listeners: list[Callable[[], None]] = []
        self._pending: CALLBACK_TYPE | None = None
        self._job = HassJob(self._fire, cancel_on_shutdown=True)

    @callback
    def async_start(self, entry: ConfigEntry) -> None:
        """Remove stale entities, then follow what may change the cameras."""
        self._remove_stale()
        entry.async_on_unload(
            self._hass.bus.async_listen(
                dr.EVENT_DEVICE_REGISTRY_UPDATED, self._device_changed
            )
        )
        entry.async_on_unload(
            async_dispatcher_connect(
                self._hass, SIGNAL_CONFIG_ENTRY_CHANGED, self._entry_changed
            )
        )
        entry.async_on_unload(
            async_track_time_interval(self._hass, self._timer, FALLBACK)
        )
        entry.async_on_unload(self._cancel)

    @callback
    def async_subscribe(self, listener: Callable[[], None]) -> CALLBACK_TYPE:
        """Run ``listener`` now and with every discovery after."""
        self._listeners.append(listener)
        self._call(listener)

        @callback
        def remove() -> None:
            self._listeners.remove(listener)

        return remove

    @callback
    def async_run(self) -> None:
        """Remove stale entities, then let every platform look again (now)."""
        self._cancel()
        self._remove_stale()
        for listener in list(self._listeners):
            self._call(listener)

    @callback
    def async_schedule(self) -> None:
        """Run within COOLDOWN_S (changes until then make the same run)."""
        if self._pending is None:
            self._pending = async_call_later(self._hass, COOLDOWN_S, self._job)

    @callback
    def _fire(self, _now: datetime) -> None:
        self._pending = None
        self.async_run()

    @callback
    def _cancel(self) -> None:
        if self._pending is not None:
            self._pending()
            self._pending = None

    @callback
    def _timer(self, _now: datetime) -> None:
        self.async_schedule()

    @callback
    def _device_changed(self, _event: Event[dr.EventDeviceRegistryUpdatedData]) -> None:
        self.async_schedule()

    @callback
    def _entry_changed(self, _change: ConfigEntryChange, entry: ConfigEntry) -> None:
        if entry.domain == REOLINK_DOMAIN:
            self.async_schedule()

    @staticmethod
    def _call(listener: Callable[[], None]) -> None:
        try:
            listener()
        except Exception:
            _LOGGER.exception("Cannot update Reolink Viewer's entities")

    @callback
    def _remove_stale(self) -> None:
        """Remove the entities of cameras whose device is gone or not Reolink's."""
        hass = self._hass
        devices = dr.async_get(hass)
        entities = er.async_get(hass)
        for item in er.async_entries_for_config_entry(entities, self._entry_id):
            camera_id = camera_of(item.unique_id)
            if camera_id is None:
                continue
            device = devices.async_get(camera_id, include_child_devices=False)
            if device is None or not _is_reolink(hass, device):
                _LOGGER.debug("Removing %s: its camera is gone", item.entity_id)
                entities.async_remove(item.entity_id)


def camera_of(unique_id: str) -> str | None:
    """Return the camera id in a camera entity's unique id, or None."""
    for suffix in CAMERA_SUFFIXES:
        if unique_id.endswith(suffix):
            return unique_id.removesuffix(suffix)
    return None


def _is_reolink(hass: HomeAssistant, device: dr.DeviceEntry) -> bool:
    # A composite device (one split by Home Assistant's migration) has several.
    entry_ids = (
        device.config_entries
        if device.is_composite_device
        else {device.config_entry_id}
    )
    for entry_id in entry_ids:
        entry = hass.config_entries.async_get_entry(entry_id)
        if entry is not None and entry.domain == REOLINK_DOMAIN:
            return True
    return False


def shared_device_info() -> DeviceInfo:
    """Return Reolink Viewer's own device."""
    return DeviceInfo(
        identifiers={SHARED_DEVICE},
        name=NAME,
        manufacturer=NAME,
        entry_type=DeviceEntryType.SERVICE,
    )


@callback
def async_register_shared_device(hass: HomeAssistant, entry_id: str) -> None:
    """Register Reolink Viewer's own device, which stored triggers may name."""
    dr.async_get(hass).async_get_or_create(
        config_entry_id=entry_id, **shared_device_info()
    )


@callback
def camera_device(hass: HomeAssistant, camera_id: str) -> dr.DeviceEntry | None:
    """Return a camera's Reolink device, or None while it is not registered."""
    device = dr.async_get(hass).async_get(camera_id, include_child_devices=False)
    if device is None or not _is_reolink(hass, device):
        return None
    return device


@callback
def keep[EntityT: Entity](
    entities: dict[str, EntityT], camera_id: str, entity: EntityT
) -> None:
    """Hold a camera's entity until it is removed (it may be added again then)."""
    entities[camera_id] = entity

    @callback
    def forget() -> None:
        if entities.get(camera_id) is entity:
            del entities[camera_id]

    entity.async_on_remove(forget)


@callback
def async_remove_entities(hass: HomeAssistant, entry_id: str, domain: str) -> None:
    """Remove every entity of a platform of the entry (its option turned off)."""
    registry = er.async_get(hass)
    for item in er.async_entries_for_config_entry(registry, entry_id):
        if item.domain == domain:
            registry.async_remove(item.entity_id)
