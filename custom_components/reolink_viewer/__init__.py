"""Reolink Viewer: a companion panel for HA's Reolink integration."""

from typing import Any

from homeassistant.const import EVENT_HOMEASSISTANT_STOP, Platform
from homeassistant.core import Event, HomeAssistant, callback
from homeassistant.helpers import config_validation as cv
from homeassistant.helpers.event import async_track_time_interval
from homeassistant.helpers.start import async_at_started
from homeassistant.helpers.typing import ConfigType

from . import bridge, devices, issues, panel, services
from .const import (
    CONF_LEARN_NORMAL,
    CONF_UNUSUAL_SCOPE,
    CONF_UNUSUAL_SENSITIVITY,
    CONF_UNUSUAL_SIGNALS,
    DEFAULT_LEARN_NORMAL,
    DOMAIN,
)
from .discovery import async_register_shared_device
from .journal import delete_journal, journal_path
from .leftovers import async_remove_leftovers
from .live.views import LiveFrameView, LiveImageView, LiveMseView
from .live.websocket import async_register_live_commands
from .models import ReolinkViewerConfigEntry
from .timeline import KEEP_TODAY_INTERVAL
from .unusual.const import DEFAULT_SCOPE, DEFAULT_SENSITIVITY
from .views import ClipView, EventClipView, MseView, ScrubView, ThumbView, VodView
from .websocket_api import async_register_commands

CONFIG_SCHEMA = cv.config_entry_only_config_schema(DOMAIN)
# On each camera's device: an unusual-activity sensor (while learning is on)
# and, if mains-powered, a camera entity (off by default) and a keep-warm
# switch. On Reolink Viewer's own device: the recording cache's size.
PLATFORMS = [Platform.BINARY_SENSOR, Platform.CAMERA, Platform.SENSOR, Platform.SWITCH]


async def async_setup(hass: HomeAssistant, config: ConfigType) -> bool:
    """Register the websocket commands and HTTP views once."""
    async_register_commands(hass)
    async_register_live_commands(hass)
    # Views cannot be unregistered; they find the loaded entry per request.
    hass.http.register_view(VodView())
    hass.http.register_view(ClipView())
    hass.http.register_view(EventClipView())
    hass.http.register_view(MseView())
    hass.http.register_view(ThumbView())
    hass.http.register_view(ScrubView())
    hass.http.register_view(LiveMseView())
    hass.http.register_view(LiveFrameView())
    hass.http.register_view(LiveImageView())
    return True


async def async_setup_entry(
    hass: HomeAssistant, entry: ReolinkViewerConfigEntry
) -> bool:
    """Set up Reolink Viewer from a config entry."""
    # Read from disk, so not in the event loop: kept for the checks after.
    await hass.async_add_executor_job(bridge.library_version)
    compat = bridge.async_check_compat(hass)
    issues.async_report_compat(hass, compat, None)
    entry.runtime_data = await services.async_build(hass, entry, compat)
    await services.async_prepare(entry.runtime_data, services.cache_folder(hass))
    _async_listen_detections(entry)
    await _async_apply_learning(hass, entry)
    entry.async_on_unload(entry.add_update_listener(_async_options_updated))
    _async_start_discovery(hass, entry)
    _async_stop_with_home_assistant(hass, entry)
    await hass.config_entries.async_forward_entry_setups(entry, PLATFORMS)
    entry.async_create_background_task(
        hass,
        async_remove_leftovers(hass, services.cache_folder(hass)),
        "reolink_viewer leftovers",
    )
    _async_start_background_work(hass, entry)
    await panel.async_register_panel(hass, entry)
    return True


@callback
def _async_listen_detections(entry: ReolinkViewerConfigEntry) -> None:
    """Score each detection as it begins and ends; log each event fired."""
    data = entry.runtime_data
    entry.async_on_unload(data.journal.listen_detections(data.watch.detected))
    entry.async_on_unload(data.watch.async_stop)
    entry.async_on_unload(data.fired.async_stop)


@callback
def _async_start_discovery(
    hass: HomeAssistant, entry: ReolinkViewerConfigEntry
) -> None:
    """Find the cameras, now and as they change, for every platform."""
    async_register_shared_device(hass, entry.entry_id)
    # Before the platforms: their entities follow the check's result.
    entry.async_on_unload(
        entry.runtime_data.discovery.async_subscribe(
            lambda: _async_check_compat(hass, entry)
        )
    )
    entry.runtime_data.discovery.async_start(entry)


@callback
def _async_stop_with_home_assistant(
    hass: HomeAssistant, entry: ReolinkViewerConfigEntry
) -> None:
    """Stop live view and write the journal when Home Assistant stops."""
    live, journal = entry.runtime_data.live, entry.runtime_data.journal

    async def stop_live(_event: Event) -> None:
        # Not left running past Home Assistant (it would hold its ports).
        await live.async_shutdown()
        # What the journal has not written yet.
        await journal.async_stop()

    entry.async_on_unload(
        hass.bus.async_listen_once(EVENT_HOMEASSISTANT_STOP, stop_live)
    )


@callback
def _async_start_background_work(
    hass: HomeAssistant, entry: ReolinkViewerConfigEntry
) -> None:
    """Keep streams warm once Home Assistant runs; keep today's timeline current."""
    live, timeline = entry.runtime_data.live, entry.runtime_data.timeline

    @callback
    def started(_hass: HomeAssistant) -> None:
        # The streams the cameras' switches keep warm, which come up once
        # Home Assistant runs (Reolink too).
        if entry.runtime_data.compat_ok:
            live.warm.start()

    entry.async_on_unload(async_at_started(hass, started))

    @callback
    def keep_today(_now: Any) -> None:
        # Today's timeline of each playable camera, caught up in the background
        # so the panel can show it at once at any time.
        if not entry.runtime_data.compat_ok:
            return
        entry.async_create_background_task(
            hass,
            timeline.async_keep_today(devices.async_event_sources(hass)),
            "reolink_viewer keep today",
        )

    entry.async_on_unload(
        async_track_time_interval(hass, keep_today, KEEP_TODAY_INTERVAL)
    )


async def _async_apply_learning(
    hass: HomeAssistant, entry: ReolinkViewerConfigEntry
) -> None:
    """Keep the detection journal while "Learn what is normal" is on; else none.

    While it is on, the model is built from it once Home Assistant has started
    and the head start is imported, again each night, and again when its
    options change.
    """
    journal, unusual = entry.runtime_data.journal, entry.runtime_data.unusual
    signals = [str(e) for e in entry.options.get(CONF_UNUSUAL_SIGNALS) or []]
    changed = unusual.configure(
        sensitivity=entry.options.get(CONF_UNUSUAL_SENSITIVITY, DEFAULT_SENSITIVITY),
        scope=entry.options.get(CONF_UNUSUAL_SCOPE, DEFAULT_SCOPE),
        signals=signals,
    )
    watch = entry.runtime_data.watch
    if not entry.options.get(CONF_LEARN_NORMAL, DEFAULT_LEARN_NORMAL):
        # Off: no journal on disk, whether it was running or left from before.
        unusual.async_cancel()
        unusual.forget()
        await journal.async_delete()
        watch.async_stop()  # its sensors unavailable
        return
    starting = not journal.running
    await journal.async_set_signals(signals)
    await journal.async_start()
    if starting:
        watch.async_stop()  # its sensors available again, and off
    if not (starting or changed):
        return
    unusual.async_schedule()

    async def build() -> None:
        await journal.async_imported()
        # A restart takes the model saved last night, if it still holds; a new
        # journal, version or option learns again.
        if not (starting and await unusual.async_load()):
            await unusual.async_rebuild()

    @callback
    def started(_hass: HomeAssistant) -> None:
        entry.async_create_background_task(
            hass, build(), "reolink_viewer unusual first build"
        )

    entry.async_on_unload(async_at_started(hass, started))


async def _async_options_updated(
    hass: HomeAssistant, entry: ReolinkViewerConfigEntry
) -> None:
    """Apply the options that need it at once (the journal, the entities)."""
    await _async_apply_learning(hass, entry)
    entry.runtime_data.discovery.async_run()


async def async_remove_entry(
    hass: HomeAssistant, entry: ReolinkViewerConfigEntry
) -> None:
    """Delete the detection journal and the repair issues with Reolink Viewer."""
    await hass.async_add_executor_job(delete_journal, journal_path(hass))
    issues.async_clear(hass)


async def async_unload_entry(
    hass: HomeAssistant, entry: ReolinkViewerConfigEntry
) -> bool:
    """Unload the entry."""
    if not await hass.config_entries.async_unload_platforms(entry, PLATFORMS):
        return False
    panel.async_remove_panel(hass)
    await services.async_shut_down(entry.runtime_data)
    issues.async_clear(hass)
    return True


@callback
def _async_check_compat(hass: HomeAssistant, entry: ReolinkViewerConfigEntry) -> None:
    """Check again whether the bridge works: at setup and as Reolink entries change.

    A Reolink entry that loads after Reolink Viewer (a slow camera, a reload)
    can end degraded mode, or start it; the entities follow on the same run.
    """
    data = entry.runtime_data
    previous, data.compat = data.compat, bridge.async_check_compat(hass)
    issues.async_report_compat(hass, data.compat, previous)
    if data.compat.ok and not previous.ok and hass.is_running:
        data.live.warm.start()
