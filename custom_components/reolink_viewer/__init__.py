"""Reolink Viewer: a companion panel for HA's Reolink integration."""

from collections.abc import Awaitable, Callable
import hashlib
import logging
from pathlib import Path
from typing import Any

from homeassistant.components import frontend, panel_custom
from homeassistant.components.ffmpeg import get_ffmpeg_manager
from homeassistant.components.http import StaticPathConfig
from homeassistant.const import EVENT_HOMEASSISTANT_STOP, Platform
from homeassistant.core import Event, HomeAssistant, callback
from homeassistant.exceptions import ConfigEntryNotReady
from homeassistant.helpers import config_validation as cv
from homeassistant.helpers.aiohttp_client import async_get_clientsession
from homeassistant.helpers.event import async_track_time_interval
from homeassistant.helpers.start import async_at_started
from homeassistant.helpers.typing import ConfigType
from homeassistant.loader import async_get_integration
from homeassistant.util.hass_dict import HassKey
from homeassistant.util.ssl import SSLCipherList

from . import bridge, devices, issues
from .baichuan_source import BaichuanSource
from .checks import CheckReports
from .clips import EventClips
from .const import (
    CAMERA_HOST_CONCURRENCY,
    CARD_FILENAME,
    CONF_BAICHUAN_DEEP_START,
    CONF_LEARN_NORMAL,
    CONF_UNUSUAL_SCOPE,
    CONF_UNUSUAL_SENSITIVITY,
    CONF_UNUSUAL_SIGNALS,
    DEFAULT_BAICHUAN_DEEP_START,
    DEFAULT_HOST_CONCURRENCY,
    DEFAULT_LEARN_NORMAL,
    DEFAULT_STREAM_BUDGET,
    DOMAIN,
    EVENT_CLIPS_DIR,
    FRONTEND_DIST_DIR,
    GO2RTC_DIR,
    LIVE_IMAGES_DIR,
    NVR_HOST_CONCURRENCY,
    NVR_STREAM_BUDGET,
    PANEL_COMPONENT_NAME,
    PANEL_FILENAME,
    PANEL_ICON,
    PANEL_TITLE,
    PANEL_URL_PATH,
    PREFETCH_STREAM_BUDGET,
    SCRUB_CACHE_DIR,
    STATIC_URL_PATH,
    THUMB_CACHE_DIR,
    THUMB_CACHE_MAX_BYTES,
    VOD_CACHE_DIR,
    VOD_CACHE_MAX_BYTES,
)
from .discovery import Discovery, async_register_shared_device
from .events import SeenStore
from .factory import FactoryValues
from .journal import Journal, delete_journal, journal_path
from .leftovers import async_remove_leftovers
from .live.service import LiveService
from .live.views import LiveFrameView, LiveImageView, LiveMseView
from .live.websocket import async_register_live_commands
from .models import ReolinkViewerConfigEntry, ReolinkViewerData
from .scheduler import HostLimits, Scheduler
from .scrub import STORE_BYTES as SCRUB_STORE_BYTES, KeyFrameStore, ScrubService
from .thumbnails import ThumbnailService
from .timeline import KEEP_TODAY_INTERVAL, TimelineService
from .unusual.check import FiredLog
from .unusual.const import DEFAULT_SCOPE, DEFAULT_SENSITIVITY
from .unusual.live import UnusualWatch
from .unusual.model import Unusual
from .views import ClipView, EventClipView, MseView, ScrubView, ThumbView, VodView
from .vodcache import VodCache
from .wall import WallStore
from .websocket_api import async_register_commands

_LOGGER = logging.getLogger(__name__)

CONFIG_SCHEMA = cv.config_entry_only_config_schema(DOMAIN)
# On each camera's device: an unusual-activity sensor (while learning is on)
# and, if mains-powered, a camera entity (off by default) and a keep-warm
# switch. On Reolink Viewer's own device: the recording cache's size.
PLATFORMS = [Platform.BINARY_SENSOR, Platform.CAMERA, Platform.SENSOR, Platform.SWITCH]

FRONTEND_DIR = Path(__file__).parent / FRONTEND_DIST_DIR
# Static paths cannot be unregistered, so register them once per HA run.
DATA_STATIC_REGISTERED: HassKey[bool] = HassKey(f"{DOMAIN}_static_registered")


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


def _bundle_version(filename: str = PANEL_FILENAME) -> str:
    """Return a short content hash of a built module for cache busting."""
    try:
        return hashlib.sha256((FRONTEND_DIR / filename).read_bytes()).hexdigest()[:12]
    except OSError:
        return "missing"


def host_limits(hass: HomeAssistant, entry_id: str) -> HostLimits:
    """Return the scheduler limits of a Reolink host (NVR/Hub or camera)."""
    host = bridge.async_get_host(hass, entry_id)
    if host.is_nvr:
        return HostLimits(
            NVR_HOST_CONCURRENCY, NVR_STREAM_BUDGET, PREFETCH_STREAM_BUDGET
        )
    return HostLimits(
        CAMERA_HOST_CONCURRENCY, DEFAULT_STREAM_BUDGET, PREFETCH_STREAM_BUDGET
    )


async def async_setup_entry(
    hass: HomeAssistant, entry: ReolinkViewerConfigEntry
) -> bool:
    """Set up Reolink Viewer from a config entry."""
    # Read from disk, so not in the event loop: kept for the checks after.
    await hass.async_add_executor_job(bridge.library_version)
    compat = bridge.async_check_compat(hass)
    issues.async_report_compat(hass, compat, None)
    scheduler = Scheduler(
        default_limit=DEFAULT_HOST_CONCURRENCY,
        default_stream_limit=DEFAULT_STREAM_BUDGET,
        resolver=lambda entry_id: host_limits(hass, entry_id),
    )
    cache_dir = Path(hass.config.cache_path(DOMAIN))
    # Deep starts over the Reolink protocol, unless turned off.
    baichuan = BaichuanSource(
        hass,
        scheduler,
        enabled=lambda: (
            entry.runtime_data.compat_ok
            and bool(
                entry.options.get(CONF_BAICHUAN_DEEP_START, DEFAULT_BAICHUAN_DEEP_START)
            )
        ),
    )
    vod_cache = VodCache(
        hass,
        scheduler,
        cache_dir / VOD_CACHE_DIR,
        VOD_CACHE_MAX_BYTES,
        # Reolink devices use self-signed certificates and old ciphers.
        lambda: async_get_clientsession(
            hass, verify_ssl=False, ssl_cipher=SSLCipherList.INSECURE
        ),
        ffmpeg_binary=get_ffmpeg_manager(hass).binary,
        baichuan=baichuan,
    )
    thumbnails = ThumbnailService(
        hass,
        scheduler,
        cache_dir / THUMB_CACHE_DIR,
        THUMB_CACHE_MAX_BYTES,
        get_ffmpeg_manager(hass).binary,
    )
    timeline = TimelineService(hass, scheduler)
    scrub = ScrubService(
        hass,
        timeline=timeline,
        cache=vod_cache,
        baichuan=baichuan,
        thumbnails=thumbnails,
        store=KeyFrameStore(hass, cache_dir / SCRUB_CACHE_DIR, SCRUB_STORE_BYTES),
    )
    # "Save event" (clips cut from the cached copies).
    clips = EventClips(
        hass, vod_cache, cache_dir / EVENT_CLIPS_DIR, get_ffmpeg_manager(hass).binary
    )
    # go2rtc starts on the first live request.
    live = LiveService(
        hass,
        scheduler,
        cache_dir / GO2RTC_DIR,
        lambda: async_get_clientsession(hass),
        ffmpeg=get_ffmpeg_manager(hass).binary,
        images_dir=cache_dir / LIVE_IMAGES_DIR,
    )
    live.server.on_availability = lambda error: issues.async_report_live_view(
        hass, error
    )
    journal = Journal(
        hass,
        lambda: devices.async_detection_sensors(
            hass, degraded=not entry.runtime_data.compat_ok
        ),
    )
    unusual = Unusual(
        hass,
        journal_path(hass),
        hosts=lambda: devices.async_camera_hosts(
            hass, degraded=not entry.runtime_data.compat_ok
        ),
        version=str((await async_get_integration(hass, DOMAIN)).version),
    )
    # The learning check's record of each event fired (kept between restarts).
    fired = FiredLog(hass)
    # Each detection scored as it begins and ends.
    watch = UnusualWatch(
        hass,
        flush=journal.async_flush,
        window=unusual.async_window,
        model_built=lambda: bool(unusual.model.built_at),
        running=lambda: journal.running,
        names=lambda: unusual.names,
        fired=fired.record,
    )
    entry.runtime_data = ReolinkViewerData(
        scheduler=scheduler,
        timeline=timeline,
        vod_cache=vod_cache,
        baichuan=baichuan,
        thumbnails=thumbnails,
        check_reports=CheckReports(hass),
        seen=SeenStore(hass),
        discovery=Discovery(hass, entry.entry_id),
        live=live,
        compat=compat,
        journal=journal,
        unusual=unusual,
        watch=watch,
        fired=fired,
        wall=WallStore(hass),
        scrub=scrub,
        clips=clips,
        factory=FactoryValues(scheduler),
    )
    await _async_prepare_folders(entry.runtime_data, cache_dir)
    await entry.runtime_data.check_reports.async_load()
    await entry.runtime_data.seen.async_load()
    await entry.runtime_data.wall.async_load()
    await fired.async_load()
    entry.async_on_unload(journal.listen_detections(watch.detected))
    entry.async_on_unload(watch.async_stop)
    entry.async_on_unload(fired.async_stop)
    await _async_apply_learning(hass, entry)
    entry.async_on_unload(entry.add_update_listener(_async_options_updated))
    async_register_shared_device(hass, entry.entry_id)
    # Before the platforms: their entities follow the check's result.
    entry.async_on_unload(
        entry.runtime_data.discovery.async_subscribe(
            lambda: _async_check_compat(hass, entry)
        )
    )
    entry.runtime_data.discovery.async_start(entry)

    async def stop_live(_event: Event) -> None:
        # Not left running past Home Assistant (it would hold its ports).
        await live.async_shutdown()
        # What the journal has not written yet.
        await journal.async_stop()

    entry.async_on_unload(
        hass.bus.async_listen_once(EVENT_HOMEASSISTANT_STOP, stop_live)
    )
    await hass.config_entries.async_forward_entry_setups(entry, PLATFORMS)
    entry.async_create_background_task(
        hass, async_remove_leftovers(hass, cache_dir), "reolink_viewer leftovers"
    )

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
        # (v0.63.14): the panel shows it at once at any time.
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

    if not hass.data.get(DATA_STATIC_REGISTERED):
        await hass.http.async_register_static_paths(
            [StaticPathConfig(STATIC_URL_PATH, str(FRONTEND_DIR), cache_headers=False)]
        )
        hass.data[DATA_STATIC_REGISTERED] = True

    bundle_version = await hass.async_add_executor_job(_bundle_version)
    await panel_custom.async_register_panel(
        hass,
        frontend_url_path=PANEL_URL_PATH,
        webcomponent_name=PANEL_COMPONENT_NAME,
        sidebar_title=PANEL_TITLE,
        sidebar_icon=PANEL_ICON,
        module_url=f"{STATIC_URL_PATH}/{PANEL_FILENAME}?v={bundle_version}",
        require_admin=False,
        config={},
    )
    # The dashboard card (custom:reolink-viewer-camera): its module on every
    # page, so it needs no dashboard resource; pages already open load it too.
    card_version = await hass.async_add_executor_job(_bundle_version, CARD_FILENAME)
    card_url = f"{STATIC_URL_PATH}/{CARD_FILENAME}?v={card_version}"
    frontend.add_extra_js_url(hass, card_url)
    entry.async_on_unload(lambda: frontend.remove_extra_js_url(hass, card_url))
    return True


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
    """Delete the detection journal: removing Reolink Viewer removes it."""
    await hass.async_add_executor_job(delete_journal, journal_path(hass))


async def async_unload_entry(
    hass: HomeAssistant, entry: ReolinkViewerConfigEntry
) -> bool:
    """Unload the entry."""
    if not await hass.config_entries.async_unload_platforms(entry, PLATFORMS):
        return False
    frontend.async_remove_panel(hass, PANEL_URL_PATH, warn_if_unknown=False)
    await _async_shut_down(entry.runtime_data)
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


async def _async_prepare_folders(data: ReolinkViewerData, cache_dir: Path) -> None:
    """Make the cache folders and read what they hold; retry setup if one fails."""
    folders: list[tuple[str, Callable[[], Awaitable[None]]]] = [
        (VOD_CACHE_DIR, data.vod_cache.async_setup),
        (EVENT_CLIPS_DIR, data.clips.async_setup),
        (THUMB_CACHE_DIR, data.thumbnails.async_setup),
        (SCRUB_CACHE_DIR, data.scrub.store.async_setup),
        (LIVE_IMAGES_DIR, data.live.images.async_setup),
    ]
    for folder, setup in folders:
        try:
            await setup()
        except OSError as err:
            await _async_shut_down(data)
            raise ConfigEntryNotReady(
                translation_domain=DOMAIN,
                translation_key="cache_unavailable",
                translation_placeholders={
                    "folder": str(cache_dir / folder),
                    "error": err.strerror or str(err),
                },
            ) from err


async def _async_shut_down(data: ReolinkViewerData) -> None:
    """Stop everything that runs, at unload or when setup gives up."""
    data.unusual.async_cancel()
    await data.journal.async_stop()
    await data.live.async_shutdown()
    await data.baichuan.async_shutdown()
    await data.clips.async_shutdown()
    await data.vod_cache.async_shutdown()
    await data.scheduler.async_shutdown()
