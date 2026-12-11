"""Runtime data of the Reolink Viewer config entry."""

from dataclasses import dataclass, field

from homeassistant.config_entries import ConfigEntry

from .baichuan_source import BaichuanSource
from .bridge import CompatReport
from .checks import CheckReports
from .clips import EventClips
from .discovery import Discovery
from .events import SeenStore
from .factory import FactoryValues
from .journal import Journal
from .live.service import LiveService
from .scheduler import Scheduler
from .scrub import ScrubService
from .thumbnails import ThumbnailService
from .timeline import TimelineService
from .unusual.check import FiredLog
from .unusual.live import UnusualWatch
from .unusual.model import Unusual
from .views import Grants
from .vodcache import VodCache
from .wall import WallStore


@dataclass(slots=True)
class ReolinkViewerData:
    """Data held while the entry is loaded."""

    scheduler: Scheduler
    timeline: TimelineService
    vod_cache: VodCache
    thumbnails: ThumbnailService
    check_reports: CheckReports
    seen: SeenStore
    # Which cameras have entities: one discovery for every platform.
    discovery: Discovery
    live: LiveService
    # Deep starts over the Reolink protocol (the option decides).
    baichuan: BaichuanSource
    # The detection journal; it records while "Learn what is normal" is on.
    journal: Journal
    # The model, built from the journal while it records.
    unusual: Unusual
    # What is unusual as it happens (an event, a sensor per camera).
    watch: UnusualWatch
    # The learning check: each unusual event fired, and the automations it ran.
    fired: FiredLog
    # Each user's saved Wall layouts.
    wall: WallStore
    # Scrubbing that shows the picture (key frames from the server).
    scrub: ScrubService
    # Events' saved clips, each kept a quarter of an hour.
    clips: EventClips
    # Each camera's factory values, for Settings' marks.
    factory: FactoryValues
    # Checked again whenever a Reolink entry loads or unloads.
    compat: CompatReport
    grants: Grants = field(default_factory=Grants)

    @property
    def compat_ok(self) -> bool:
        """Return False in degraded mode: no live features that need the bridge."""
        return self.compat.ok


type ReolinkViewerConfigEntry = ConfigEntry[ReolinkViewerData]
