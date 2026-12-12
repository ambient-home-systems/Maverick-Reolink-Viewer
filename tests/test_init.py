"""Tests for setup, the panel and degraded mode."""

from datetime import timedelta
from pathlib import Path
import re
from typing import Any
from unittest.mock import AsyncMock, MagicMock, patch

from pytest_homeassistant_custom_component.common import (
    MockConfigEntry,
    async_fire_time_changed,
)
from pytest_homeassistant_custom_component.typing import ClientSessionGenerator

from custom_components.reolink_viewer.const import (
    CONF_BAICHUAN_DEEP_START,
    DOMAIN,
    ISSUE_INCOMPATIBLE,
    ISSUE_LIVE_UNAVAILABLE,
    PANEL_COMPONENT_NAME,
    PANEL_URL_PATH,
    STATIC_URL_PATH,
    THUMB_CACHE_DIR,
)
from custom_components.reolink_viewer.scheduler import Scheduler
from custom_components.reolink_viewer.thumbnails import ThumbnailService
from custom_components.reolink_viewer.vodcache import VodCache
from homeassistant.components.frontend import DATA_EXTRA_MODULE_URL, DATA_PANELS
from homeassistant.config_entries import ConfigEntryState
from homeassistant.const import EVENT_HOMEASSISTANT_STOP
from homeassistant.core import HomeAssistant
from homeassistant.helpers import entity_registry as er, issue_registry as ir
from homeassistant.setup import async_setup_component
from homeassistant.util import dt as dt_util


async def test_setup_registers_panel(
    hass: HomeAssistant, loaded_viewer: MockConfigEntry
) -> None:
    """The panel is registered in the sidebar and served from the static path."""
    assert loaded_viewer.state is ConfigEntryState.LOADED
    panel = hass.data[DATA_PANELS][PANEL_URL_PATH]
    assert panel.config is not None
    custom = panel.config["_panel_custom"]
    assert custom["name"] == PANEL_COMPONENT_NAME
    assert custom["module_url"].startswith(
        f"{STATIC_URL_PATH}/reolink-viewer-panel.js?v="
    )
    assert panel.sidebar_title == "Reolink"
    # The dashboard card's module is on every page, from the same static path.
    (card,) = [
        url
        for url in hass.data[DATA_EXTRA_MODULE_URL].urls
        if url.startswith(f"{STATIC_URL_PATH}/reolink-viewer-card.js?v=")
    ]
    assert re.fullmatch(r".*\?v=[0-9a-f]{12}", card)
    assert not ir.async_get(hass).async_get_issue(DOMAIN, ISSUE_INCOMPATIBLE)
    # Deep starts follow the option, read at each start: on unless turned off.
    baichuan = loaded_viewer.runtime_data.baichuan
    assert baichuan is not None
    assert baichuan.enabled
    hass.config_entries.async_update_entry(
        loaded_viewer, options={CONF_BAICHUAN_DEEP_START: False}
    )
    assert not baichuan.enabled
    hass.config_entries.async_update_entry(
        loaded_viewer, options={CONF_BAICHUAN_DEEP_START: True}
    )
    assert baichuan.enabled


async def test_today_is_kept_up_every_15_minutes(
    hass: HomeAssistant, loaded_viewer: MockConfigEntry
) -> None:
    """Each camera's today is caught up in the background, until unloaded."""
    timeline = loaded_viewer.runtime_data.timeline
    with patch.object(timeline, "async_keep_today", AsyncMock()) as keep:
        async_fire_time_changed(
            hass, dt_util.utcnow() + timedelta(minutes=15, seconds=1)
        )
        await hass.async_block_till_done()
        assert keep.await_count == 1
        assert await hass.config_entries.async_unload(loaded_viewer.entry_id)
        async_fire_time_changed(hass, dt_util.utcnow() + timedelta(minutes=31))
        await hass.async_block_till_done()
        assert keep.await_count == 1


async def test_unload_and_reload(
    hass: HomeAssistant, loaded_viewer: MockConfigEntry
) -> None:
    """Unloading removes the panel; reloading does not re-register static paths."""
    assert await hass.config_entries.async_unload(loaded_viewer.entry_id)
    assert PANEL_URL_PATH not in hass.data[DATA_PANELS]
    assert not any(
        "reolink-viewer-card" in url for url in hass.data[DATA_EXTRA_MODULE_URL].urls
    )
    assert await hass.config_entries.async_setup(loaded_viewer.entry_id)
    await hass.async_block_till_done()
    assert loaded_viewer.state is ConfigEntryState.LOADED
    assert PANEL_URL_PATH in hass.data[DATA_PANELS]


async def test_go2rtc_stops_with_home_assistant(
    hass: HomeAssistant, loaded_viewer: MockConfigEntry
) -> None:
    """Our go2rtc is not left running past Home Assistant (it holds ports)."""
    live = loaded_viewer.runtime_data.live
    assert live is not None
    with patch.object(live, "async_shutdown") as shutdown:
        hass.bus.async_fire(EVENT_HOMEASSISTANT_STOP)
        await hass.async_block_till_done()
    shutdown.assert_awaited_once()


async def test_static_bundle_served(
    hass: HomeAssistant,
    hass_client: ClientSessionGenerator,
    loaded_viewer: MockConfigEntry,
) -> None:
    """The built panel and card are served: their modules and what they import."""
    assert await async_setup_component(hass, "http", {})
    client = await hass_client()
    for entry, name in (
        ("reolink-viewer-panel.js", PANEL_COMPONENT_NAME),
        ("reolink-viewer-card.js", "reolink-viewer-camera"),
    ):
        resp = await client.get(f"{STATIC_URL_PATH}/{entry}")
        assert resp.status == 200
        text = await resp.text()
        assert name in text
        imported = re.findall(r'(?:from |import\()"\./([\w~-]+\.js)"', text)
        assert imported
        for module in imported:
            resp = await client.get(f"{STATIC_URL_PATH}/{module}")
            assert resp.status == 200, module


async def test_incompatible_creates_issue(
    hass: HomeAssistant,
    reolink_host: MagicMock,
    loaded_reolink: MockConfigEntry,
    viewer_entry: MockConfigEntry,
) -> None:
    """A broken compatibility check still loads, in degraded mode, with a repair."""
    del reolink_host.get_vod_source
    assert await hass.config_entries.async_setup(viewer_entry.entry_id)
    await hass.async_block_till_done()
    assert viewer_entry.state is ConfigEntryState.LOADED
    issue = ir.async_get(hass).async_get_issue(DOMAIN, ISSUE_INCOMPATIBLE)
    assert issue is not None
    assert issue.translation_placeholders is not None
    assert "get_vod_source" in issue.translation_placeholders["errors"]


async def test_unloading_clears_every_repair_issue(
    hass: HomeAssistant,
    reolink_host: MagicMock,
    loaded_reolink: MockConfigEntry,
    viewer_entry: MockConfigEntry,
) -> None:
    """Unloaded (or removed), Reolink Viewer leaves no repair issue behind."""
    del reolink_host.get_vod_source
    assert await hass.config_entries.async_setup(viewer_entry.entry_id)
    await hass.async_block_till_done()
    issues = ir.async_get(hass)
    ir.async_create_issue(
        hass,
        DOMAIN,
        ISSUE_LIVE_UNAVAILABLE,
        is_fixable=False,
        severity=ir.IssueSeverity.WARNING,
        translation_key=ISSUE_LIVE_UNAVAILABLE,
        translation_placeholders={"error": "x"},
    )
    assert issues.async_get_issue(DOMAIN, ISSUE_INCOMPATIBLE) is not None
    assert await hass.config_entries.async_unload(viewer_entry.entry_id)
    await hass.async_block_till_done()
    assert [i for (domain, _), i in issues.issues.items() if domain == DOMAIN] == []

    # Removed after a setup that left one: none either.
    assert await hass.config_entries.async_setup(viewer_entry.entry_id)
    await hass.async_block_till_done()
    assert issues.async_get_issue(DOMAIN, ISSUE_INCOMPATIBLE) is not None
    assert await hass.config_entries.async_remove(viewer_entry.entry_id)
    await hass.async_block_till_done()
    assert [i for (domain, _), i in issues.issues.items() if domain == DOMAIN] == []


async def test_setup_without_reolink_entries(
    hass: HomeAssistant, viewer_entry: MockConfigEntry
) -> None:
    """Setup works with no Reolink entries at all."""
    with patch("homeassistant.components.reolink.PLATFORMS", []):
        assert await hass.config_entries.async_setup(viewer_entry.entry_id)
        await hass.async_block_till_done()
    assert viewer_entry.state is ConfigEntryState.LOADED


async def test_host_limits(
    hass: HomeAssistant,
    reolink_host: MagicMock,
    loaded_viewer: MockConfigEntry,
    reolink_entry: MockConfigEntry,
) -> None:
    """NVRs get 6 request slots and 9 streams; cameras 3 and 2; unknown 2 and 2."""
    scheduler = loaded_viewer.runtime_data.scheduler
    nvr = scheduler.host(reolink_entry.entry_id)
    assert (nvr.limit, nvr.streams.limit, nvr.streams.prefetch_limit) == (6, 9, 1)
    assert scheduler.host("unknown-entry").limit == 2
    scheduler.forget(reolink_entry.entry_id)
    reolink_host.is_nvr = False
    camera = scheduler.host(reolink_entry.entry_id)
    assert (camera.limit, camera.streams.limit) == (3, 2)


async def test_leftovers_of_removed_features_are_deleted(
    hass: HomeAssistant,
    hass_storage: dict[str, Any],
    loaded_reolink: MockConfigEntry,
    viewer_entry: MockConfigEntry,
) -> None:
    """The soak and card-log stores and the integrity files go at setup."""
    hass_storage["reolink_viewer.soak"] = {"version": 1, "data": {"runs": []}}
    hass_storage["reolink_viewer.card_log"] = {"version": 1, "data": {"events": []}}
    integrity = Path(hass.config.cache_path(DOMAIN)) / "integrity"
    await hass.async_add_executor_job(
        lambda: (integrity / "run").mkdir(parents=True, exist_ok=True)
    )
    assert await hass.config_entries.async_setup(viewer_entry.entry_id)
    await hass.async_block_till_done()
    assert "reolink_viewer.soak" not in hass_storage
    assert "reolink_viewer.card_log" not in hass_storage
    assert not await hass.async_add_executor_job(integrity.exists)


async def test_a_cache_folder_that_cannot_be_used(
    hass: HomeAssistant, loaded_reolink: MockConfigEntry, viewer_entry: MockConfigEntry
) -> None:
    """Setup is tried again later, saying which folder and why; nothing left running."""
    with (
        patch.object(
            ThumbnailService,
            "async_setup",
            side_effect=PermissionError(13, "Permission denied"),
        ),
        patch.object(Scheduler, "async_shutdown", autospec=True) as scheduler_down,
        patch.object(VodCache, "async_shutdown", autospec=True) as cache_down,
    ):
        assert not await hass.config_entries.async_setup(viewer_entry.entry_id)
        await hass.async_block_till_done()
    assert viewer_entry.state is ConfigEntryState.SETUP_RETRY
    folder = Path(hass.config.cache_path(DOMAIN)) / THUMB_CACHE_DIR
    assert viewer_entry.reason == (
        f"Reolink Viewer cannot use its cache folder {folder}: Permission denied."
        " Make sure Home Assistant's disk has free space and the folder can be"
        " written to; Reolink Viewer tries again on its own"
    )
    scheduler_down.assert_awaited_once()
    cache_down.assert_awaited_once()
    assert PANEL_URL_PATH not in hass.data.get(DATA_PANELS, {})


async def test_live_view_unavailable_issue(
    hass: HomeAssistant, loaded_viewer: MockConfigEntry
) -> None:
    """go2rtc that cannot run raises a repair, without addresses; it goes after."""
    issues = ir.async_get(hass)
    server = loaded_viewer.runtime_data.live.server
    assert server.on_availability is not None
    server.on_availability("go2rtc download failed: https://192.168.1.9/x?token=abc")
    issue = issues.async_get_issue(DOMAIN, ISSUE_LIVE_UNAVAILABLE)
    assert issue is not None
    assert issue.severity is ir.IssueSeverity.WARNING
    assert issue.translation_placeholders == {"error": "go2rtc download failed: <url>"}
    server.on_availability(None)
    assert not issues.async_get_issue(DOMAIN, ISSUE_LIVE_UNAVAILABLE)
    # Unloading clears it too: it only holds while Reolink Viewer runs.
    server.on_availability("go2rtc stopped")
    assert await hass.config_entries.async_unload(loaded_viewer.entry_id)
    assert not issues.async_get_issue(DOMAIN, ISSUE_LIVE_UNAVAILABLE)


async def test_compat_is_checked_again_as_reolink_loads(
    hass: HomeAssistant,
    reolink_host: MagicMock,
    reolink_entry: MockConfigEntry,
    loaded_with_entities: MockConfigEntry,
    viewer_entry: MockConfigEntry,
) -> None:
    """A Reolink entry that loads later starts degraded mode, or ends it."""
    issues = ir.async_get(hass)
    data = viewer_entry.runtime_data
    assert data.compat_ok
    assert not issues.async_get_issue(DOMAIN, ISSUE_INCOMPATIBLE)

    async def reload_reolink() -> None:
        assert await hass.config_entries.async_reload(reolink_entry.entry_id)
        await hass.async_block_till_done()
        async_fire_time_changed(hass, dt_util.utcnow() + timedelta(seconds=2))
        await hass.async_block_till_done()

    vod_source = reolink_host.get_vod_source
    del reolink_host.get_vod_source
    await reload_reolink()
    assert not data.compat_ok
    issue = issues.async_get_issue(DOMAIN, ISSUE_INCOMPATIBLE)
    assert issue is not None
    assert issue.translation_placeholders is not None
    assert "get_vod_source" in issue.translation_placeholders["errors"]

    reolink_host.get_vod_source = vod_source
    await reload_reolink()
    assert data.compat_ok
    assert not issues.async_get_issue(DOMAIN, ISSUE_INCOMPATIBLE)


async def test_entities_come_when_degraded_mode_ends(
    hass: HomeAssistant,
    reolink_host: MagicMock,
    reolink_entry: MockConfigEntry,
    viewer_entry: MockConfigEntry,
) -> None:
    """Started degraded: the keep-warm switches come once Reolink loads as expected."""
    vod_source = reolink_host.get_vod_source
    del reolink_host.get_vod_source
    assert await hass.config_entries.async_setup(reolink_entry.entry_id)
    await hass.async_block_till_done()
    assert await hass.config_entries.async_setup(viewer_entry.entry_id)
    await hass.async_block_till_done()
    assert not viewer_entry.runtime_data.compat_ok
    entities = er.async_get(hass)

    def switches() -> list[er.RegistryEntry]:
        return [
            e
            for e in er.async_entries_for_config_entry(entities, viewer_entry.entry_id)
            if e.domain == "switch"
        ]

    assert switches() == []
    reolink_host.get_vod_source = vod_source
    assert await hass.config_entries.async_reload(reolink_entry.entry_id)
    await hass.async_block_till_done()
    async_fire_time_changed(hass, dt_util.utcnow() + timedelta(seconds=2))
    await hass.async_block_till_done()
    assert viewer_entry.runtime_data.compat_ok
    assert switches()
