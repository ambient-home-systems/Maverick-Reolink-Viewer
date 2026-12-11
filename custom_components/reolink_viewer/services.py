"""The services behind Reolink Viewer: built, prepared and shut down together."""

from collections.abc import Awaitable, Callable
from pathlib import Path

from homeassistant.components.ffmpeg import get_ffmpeg_manager
from homeassistant.core import HomeAssistant
from homeassistant.exceptions import ConfigEntryNotReady
from homeassistant.helpers.aiohttp_client import async_get_clientsession
from homeassistant.loader import async_get_integration
from homeassistant.util.ssl import SSLCipherList

from . import bridge, devices, issues
from .baichuan_source import BaichuanSource
from .bridge import CompatReport
from .checks import CheckReports
from .clips import EventClips
from .const import (
    CAMERA_HOST_CONCURRENCY,
    CONF_BAICHUAN_DEEP_START,
    DEFAULT_BAICHUAN_DEEP_START,
    DEFAULT_HOST_CONCURRENCY,
    DEFAULT_STREAM_BUDGET,
    DOMAIN,
    EVENT_CLIPS_DIR,
    GO2RTC_DIR,
    LIVE_IMAGES_DIR,
    NVR_HOST_CONCURRENCY,
    NVR_STREAM_BUDGET,
    PREFETCH_STREAM_BUDGET,
    SCRUB_CACHE_DIR,
    THUMB_CACHE_DIR,
    THUMB_CACHE_MAX_BYTES,
    VOD_CACHE_DIR,
    VOD_CACHE_MAX_BYTES,
)
from .discovery import Discovery
from .events import SeenStore
from .factory import FactoryValues
from .journal import Journal, journal_path
from .live.service import LiveService
from .models import ReolinkViewerConfigEntry, ReolinkViewerData
from .scheduler import HostLimits, Scheduler
from .scrub import STORE_BYTES as SCRUB_STORE_BYTES, KeyFrameStore, ScrubService
from .thumbnails import ThumbnailService
from .timeline import TimelineService
from .unusual.check import FiredLog
from .unusual.live import UnusualWatch
from .unusual.model import Unusual
from .vodcache import VodCache
from .wall import WallStore


def cache_folder(hass: HomeAssistant) -> Path:
    """Return the folder that holds Reolink Viewer's caches."""
    return Path(hass.config.cache_path(DOMAIN))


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


async def async_build(
    hass: HomeAssistant, entry: ReolinkViewerConfigEntry, compat: CompatReport
) -> ReolinkViewerData:
    """Build every service; nothing runs, and nothing is read from disk, yet."""
    scheduler = Scheduler(
        default_limit=DEFAULT_HOST_CONCURRENCY,
        default_stream_limit=DEFAULT_STREAM_BUDGET,
        resolver=lambda entry_id: host_limits(hass, entry_id),
    )
    cache_dir = cache_folder(hass)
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
    return ReolinkViewerData(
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


async def async_prepare(data: ReolinkViewerData, cache_dir: Path) -> None:
    """Make the cache folders, then load what the folders and stores hold."""
    await _async_prepare_folders(data, cache_dir)
    await data.check_reports.async_load()
    await data.seen.async_load()
    await data.wall.async_load()
    await data.fired.async_load()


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
            await async_shut_down(data)
            raise ConfigEntryNotReady(
                translation_domain=DOMAIN,
                translation_key="cache_unavailable",
                translation_placeholders={
                    "folder": str(cache_dir / folder),
                    "error": err.strerror or str(err),
                },
            ) from err


async def async_shut_down(data: ReolinkViewerData) -> None:
    """Stop everything that runs, at unload or when setup gives up."""
    data.unusual.async_cancel()
    await data.journal.async_stop()
    await data.live.async_shutdown()
    await data.baichuan.async_shutdown()
    await data.clips.async_shutdown()
    await data.vod_cache.async_shutdown()
    await data.scheduler.async_shutdown()
