"""Tests for where Reolink Viewer's entities live and how they are discovered."""

from dataclasses import replace
from datetime import timedelta
import json
from pathlib import Path
from unittest.mock import MagicMock, patch

from pytest_homeassistant_custom_component.common import (
    MockConfigEntry,
    async_fire_time_changed,
)

from custom_components.reolink_viewer import devices, discovery
from custom_components.reolink_viewer.const import (
    CONF_CAMERA_ENTITIES,
    CONF_LEARN_NORMAL,
    DOMAIN,
    SHARED_DEVICE,
)
from custom_components.reolink_viewer.sensor import (
    RECORDING_CACHE_UNIQUE_ID,
    RecordingCacheSize,
)
from homeassistant.const import EntityCategory
from homeassistant.core import HomeAssistant
from homeassistant.helpers import device_registry as dr, entity_registry as er
from homeassistant.util import dt as dt_util

INTEGRATION = Path(__file__).parent.parent / "custom_components" / DOMAIN


def _ours(hass: HomeAssistant, entry: MockConfigEntry) -> list[er.RegistryEntry]:
    return er.async_entries_for_config_entry(er.async_get(hass), entry.entry_id)


def _camera_id(hass: HomeAssistant) -> str:
    (source,) = devices.async_image_sources(hass).values()
    return source.camera_id


async def _setup(hass: HomeAssistant, entry: MockConfigEntry) -> None:
    assert await hass.config_entries.async_setup(entry.entry_id)
    await hass.async_block_till_done(wait_background_tasks=True)


async def test_entities_sit_on_the_cameras_device(
    hass: HomeAssistant,
    reolink_host: MagicMock,
    reolink_entry: MockConfigEntry,
    viewer_entry: MockConfigEntry,
) -> None:
    """On the camera's own device, which stays Reolink's; removing ours leaves it."""
    hass.config_entries.async_update_entry(
        viewer_entry, options={CONF_LEARN_NORMAL: True, CONF_CAMERA_ENTITIES: True}
    )
    await _setup(hass, reolink_entry)
    await _setup(hass, viewer_entry)
    camera = _camera_id(hass)
    registry = dr.async_get(hass)
    device = registry.async_get(camera)
    assert device is not None
    assert device.config_entry_id == reolink_entry.entry_id
    on_camera = {e.domain: e for e in _ours(hass, viewer_entry) if e.device_id}
    assert {d for d, e in on_camera.items() if e.device_id == camera} == {
        "binary_sensor",
        "camera",
        "switch",
    }
    switch = on_camera["switch"]
    assert switch.entity_category is EntityCategory.CONFIG
    state = hass.states.get(switch.entity_id)
    assert state is not None
    assert state.attributes["friendly_name"] == f"{device.name} Keep live view warm"
    # Reolink's own entities on the device, untouched.
    reolink_entities = {
        e.entity_id
        for e in er.async_entries_for_device(er.async_get(hass), camera)
        if e.platform == "reolink"
    }
    assert reolink_entities

    # Unloaded: ours unavailable, the device and Reolink's entities stay.
    assert await hass.config_entries.async_unload(viewer_entry.entry_id)
    await hass.async_block_till_done()
    assert registry.async_get(camera) is not None
    assert er.async_get(hass).async_get(switch.entity_id) is not None
    # Removed: ours gone, the device and Reolink's entities stay.
    await hass.config_entries.async_remove(viewer_entry.entry_id)
    await hass.async_block_till_done()
    assert registry.async_get(camera) is not None
    assert er.async_get(hass).async_get(switch.entity_id) is None
    assert reolink_entities == {
        e.entity_id
        for e in er.async_entries_for_device(er.async_get(hass), camera)
        if e.platform == "reolink"
    }
    assert (
        registry.async_get_device_by_identifier(SHARED_DEVICE, viewer_entry.entry_id)
        is None
    )


async def test_entities_registered_the_old_way_move_to_the_camera(
    hass: HomeAssistant,
    reolink_host: MagicMock,
    reolink_entry: MockConfigEntry,
    viewer_entry: MockConfigEntry,
) -> None:
    """A switch with no device and a sensor on the shared device: same ids, moved."""
    await _setup(hass, reolink_entry)
    camera = _camera_id(hass)
    entities = er.async_get(hass)
    shared = dr.async_get(hass).async_get_or_create(
        config_entry_id=viewer_entry.entry_id,
        identifiers={SHARED_DEVICE},
        name="Reolink Viewer",
    )
    old_switch = entities.async_get_or_create(
        "switch",
        DOMAIN,
        f"{camera}_keep_warm",
        config_entry=viewer_entry,
        suggested_object_id="front_keep_live_view_warm",
    )
    old_sensor = entities.async_get_or_create(
        "binary_sensor",
        DOMAIN,
        f"{camera}_unusual_activity",
        config_entry=viewer_entry,
        device_id=shared.id,
        suggested_object_id="front_unusual_activity",
    )
    hass.config_entries.async_update_entry(
        viewer_entry, options={CONF_LEARN_NORMAL: True}
    )
    await _setup(hass, viewer_entry)
    switch = entities.async_get(old_switch.entity_id)
    sensor = entities.async_get(old_sensor.entity_id)
    assert switch is not None
    assert sensor is not None
    assert switch.device_id == camera
    assert sensor.device_id == camera
    # The shared device stays, for triggers stored on it.
    assert dr.async_get(hass).async_get(shared.id) is not None


async def test_a_camera_not_registered_yet_waits(
    hass: HomeAssistant,
    reolink_host: MagicMock,
    loaded_with_entities: MockConfigEntry,
    viewer_entry: MockConfigEntry,
) -> None:
    """A camera whose device is not in the registry yet gets its switch later."""
    (source,) = devices.async_image_sources(hass).values()
    early = replace(source, camera_id="not-registered-yet")
    with patch.object(
        devices,
        "async_image_sources",
        return_value={source.camera_id: source, early.camera_id: early},
    ):
        viewer_entry.runtime_data.discovery.async_run()
        await hass.async_block_till_done()
    switches = [e for e in _ours(hass, viewer_entry) if e.domain == "switch"]
    assert [e.unique_id for e in switches] == [f"{source.camera_id}_keep_warm"]


async def test_stale_entities_go_only_with_their_cameras_device(
    hass: HomeAssistant,
    reolink_host: MagicMock,
    loaded_with_entities: MockConfigEntry,
    viewer_entry: MockConfigEntry,
) -> None:
    """Reolink merely unloaded keeps them; a camera device gone removes them."""
    entities = er.async_get(hass)
    (switch,) = [e for e in _ours(hass, viewer_entry) if e.domain == "switch"]

    # The Reolink entry unloaded (reloading, say): kept, unavailable.
    assert await hass.config_entries.async_unload(loaded_with_entities.entry_id)
    await hass.async_block_till_done()
    viewer_entry.runtime_data.discovery.async_run()
    await hass.async_block_till_done()
    assert entities.async_get(switch.entity_id) is not None
    state = hass.states.get(switch.entity_id)
    assert state is not None
    assert state.state == "unavailable"
    await _setup(hass, loaded_with_entities)
    viewer_entry.runtime_data.discovery.async_run()
    await hass.async_block_till_done()
    state = hass.states.get(switch.entity_id)
    assert state is not None
    assert state.state == "on"

    # An entity whose camera's device is gone: removed.
    gone = entities.async_get_or_create(
        "switch", DOMAIN, "gone-camera_keep_warm", config_entry=viewer_entry
    )
    viewer_entry.runtime_data.discovery.async_run()
    await hass.async_block_till_done()
    assert entities.async_get(gone.entity_id) is None
    assert entities.async_get(switch.entity_id) is not None

    # An entity whose camera's device is no longer Reolink's: removed.
    other = MockConfigEntry(domain="other")
    other.add_to_hass(hass)
    stranger = dr.async_get(hass).async_get_or_create(
        config_entry_id=other.entry_id, identifiers={("other", "x")}
    )
    alien = entities.async_get_or_create(
        "switch", DOMAIN, f"{stranger.id}_keep_warm", config_entry=viewer_entry
    )
    viewer_entry.runtime_data.discovery.async_run()
    await hass.async_block_till_done()
    assert entities.async_get(alien.entity_id) is None


async def test_one_discovery_follows_what_changes_the_cameras(
    hass: HomeAssistant,
    reolink_host: MagicMock,
    loaded_with_entities: MockConfigEntry,
    viewer_entry: MockConfigEntry,
) -> None:
    """Registry changes and Reolink entries make one run each; so does the timer."""
    calls: list[None] = []
    found = viewer_entry.runtime_data.discovery
    viewer_entry.async_on_unload(found.async_subscribe(lambda: calls.append(None)))
    assert len(calls) == 1  # at once

    def later(seconds: float) -> None:
        async_fire_time_changed(hass, dt_util.utcnow() + timedelta(seconds=seconds))

    # A burst of registry changes: one run.
    registry = dr.async_get(hass)
    camera = _camera_id(hass)
    registry.async_update_device(camera, name_by_user="Front")
    registry.async_update_device(camera, name_by_user="Front door")
    await hass.async_block_till_done()
    later(discovery.COOLDOWN_S + 0.1)
    await hass.async_block_till_done()
    assert len(calls) == 2

    # The Reolink entry reloading: a run.
    assert await hass.config_entries.async_reload(loaded_with_entities.entry_id)
    await hass.async_block_till_done()
    later(discovery.COOLDOWN_S * 3)
    await hass.async_block_till_done()
    assert len(calls) == 3

    # Another integration's entry changing: none.
    other = MockConfigEntry(domain="other")
    other.add_to_hass(hass)
    await hass.async_block_till_done()
    later(discovery.COOLDOWN_S * 5)
    await hass.async_block_till_done()
    assert len(calls) == 3

    # The fallback timer (a battery camera unplugged changes no registry).
    later(discovery.FALLBACK.total_seconds() + discovery.COOLDOWN_S * 7)
    await hass.async_block_till_done()
    later(discovery.FALLBACK.total_seconds() + discovery.COOLDOWN_S * 9)
    await hass.async_block_till_done()
    assert len(calls) == 4

    # A listener that fails is logged; the others still run.
    def broken() -> None:
        raise RuntimeError("boom")

    viewer_entry.async_on_unload(found.async_subscribe(broken))
    found.async_run()
    assert len(calls) == 5


async def test_the_recording_cache_size(
    hass: HomeAssistant,
    reolink_host: MagicMock,
    loaded_with_entities: MockConfigEntry,
    viewer_entry: MockConfigEntry,
) -> None:
    """A diagnostic sensor on Reolink Viewer's own device, off until enabled."""
    entities = er.async_get(hass)
    entity_id = entities.async_get_entity_id(
        "sensor", DOMAIN, RECORDING_CACHE_UNIQUE_ID
    )
    assert entity_id is not None
    entry = entities.async_get(entity_id)
    assert entry is not None
    assert entry.disabled_by is er.RegistryEntryDisabler.INTEGRATION
    assert entry.entity_category is EntityCategory.DIAGNOSTIC
    device = dr.async_get(hass).async_get(entry.device_id or "")
    assert device is not None
    assert SHARED_DEVICE in device.identifiers

    cache = viewer_entry.runtime_data.vod_cache
    sensor = RecordingCacheSize(cache)
    await sensor.async_update()
    before = sensor.native_value
    assert isinstance(before, int)
    (cache._dir / "measured.mp4").write_bytes(b"x" * 2048)
    try:
        await sensor.async_update()
    finally:
        (cache._dir / "measured.mp4").unlink()
    assert sensor.native_value == before + 2048


def test_icons_and_names_match() -> None:
    """Each entity's icons and name are in icons.json and the translations."""
    icons = json.loads((INTEGRATION / "icons.json").read_text())["entity"]
    names = json.loads((INTEGRATION / "translations" / "en.json").read_text())["entity"]
    for domain, keys in icons.items():
        for key in keys:
            assert names[domain][key]["name"], (domain, key)
    for domain, keys in names.items():
        for key, value in keys.items():
            assert "{" not in value["name"], (domain, key)


async def test_degraded_mode_leaves_them_unavailable_until_it_ends(
    hass: HomeAssistant,
    reolink_host: MagicMock,
    reolink_entry: MockConfigEntry,
    viewer_entry: MockConfigEntry,
) -> None:
    """Keep-warm switches and camera entities: unavailable while degraded, kept."""
    hass.config_entries.async_update_entry(
        viewer_entry, options={CONF_CAMERA_ENTITIES: True}
    )
    await _setup(hass, reolink_entry)
    await _setup(hass, viewer_entry)
    ours = {e.domain: e.entity_id for e in _ours(hass, viewer_entry) if e.device_id}
    switch, camera = ours["switch"], ours["camera"]
    entities = er.async_get(hass)

    async def reload_reolink() -> None:
        assert await hass.config_entries.async_reload(reolink_entry.entry_id)
        await hass.async_block_till_done()
        async_fire_time_changed(
            hass, dt_util.utcnow() + timedelta(seconds=discovery.COOLDOWN_S * 4)
        )
        await hass.async_block_till_done()

    def state_of(entity_id: str) -> str:
        state = hass.states.get(entity_id)
        assert state is not None
        return state.state

    vod_source = reolink_host.get_vod_source
    del reolink_host.get_vod_source
    await reload_reolink()
    assert not viewer_entry.runtime_data.compat_ok
    assert state_of(switch) == "unavailable"
    assert state_of(camera) == "unavailable"
    # Kept in the registry, with their ids.
    assert entities.async_get(switch) is not None
    assert entities.async_get(camera) is not None

    reolink_host.get_vod_source = vod_source
    await reload_reolink()
    assert viewer_entry.runtime_data.compat_ok
    assert state_of(switch) == "on"
    assert state_of(camera) == "idle"


async def test_an_unusual_sensor_whose_camera_is_gone_is_unavailable(
    hass: HomeAssistant,
    reolink_host: MagicMock,
    reolink_entry: MockConfigEntry,
    viewer_entry: MockConfigEntry,
) -> None:
    """A camera gone from the Reolink integration: its sensor unavailable, then back."""
    hass.config_entries.async_update_entry(
        viewer_entry, options={CONF_LEARN_NORMAL: True}
    )
    await _setup(hass, reolink_entry)
    await _setup(hass, viewer_entry)
    (sensor,) = [e for e in _ours(hass, viewer_entry) if e.domain == "binary_sensor"]

    def state_of() -> str:
        state = hass.states.get(sensor.entity_id)
        assert state is not None
        return state.state

    assert state_of() == "off"
    with patch.object(devices, "async_detection_sensors", return_value={}):
        viewer_entry.runtime_data.discovery.async_run()
        await hass.async_block_till_done()
    assert state_of() == "unavailable"
    assert er.async_get(hass).async_get(sensor.entity_id) is not None
    viewer_entry.runtime_data.discovery.async_run()
    await hass.async_block_till_done()
    assert state_of() == "off"
