"""Runtime data of the Reolink Viewer config entry."""

from dataclasses import dataclass, field

from homeassistant.config_entries import ConfigEntry

from .baichuan_source import BaichuanSource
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
    grants: Grants = field(default_factory=Grants)
    live: LiveService | None = None
    # False in degraded mode: no live features that need the bridge.
    compat_ok: bool = True
    # Phase 5b's deep starts over the Reolink protocol (the option decides).
    baichuan: BaichuanSource | None = None
    # Phase 8's detection journal; it records while "Learn what is normal" is on.
    journal: Journal | None = None
    # Phase 8 step 2: the model, built from the journal while it records.
    unusual: Unusual | None = None
    # Phase 8 step 4: what is unusual as it happens (an event, a sensor per camera).
    watch: UnusualWatch | None = None
    # The learning check: each unusual event fired, and the automations it ran.
    fired: FiredLog | None = None
    # Phase 9: each user's saved Wall layouts.
    wall: WallStore | None = None
    # Phase 10: scrubbing that shows the picture (key frames from the server).
    scrub: ScrubService | None = None
    # Phase 11 step 2: events' saved clips, each kept a quarter of an hour.
    clips: EventClips | None = None
    # Phase 11.5: each camera's factory values, for Settings' marks.
    factory: FactoryValues | None = None


type ReolinkViewerConfigEntry = ConfigEntry[ReolinkViewerData]
