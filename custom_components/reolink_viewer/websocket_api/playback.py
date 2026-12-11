"""Websocket commands: playback, thumbnails and the playback check."""

from datetime import UTC, datetime, timedelta
import re
import time
from typing import Any

import probatio

from custom_components.reolink_viewer import bridge, devices
from custom_components.reolink_viewer.clips import CLIP_KEEP_S, ClipError, clip_name
from custom_components.reolink_viewer.const import (
    CONF_EVENT_CLIP_AFTER,
    CONF_EVENT_CLIP_BEFORE,
    DEFAULT_EVENT_CLIP_MARGIN,
    DOMAIN,
)
from custom_components.reolink_viewer.models import ReolinkViewerConfigEntry
from custom_components.reolink_viewer.scheduler import Priority
from custom_components.reolink_viewer.thumbnails import BUCKETS_S
from custom_components.reolink_viewer.timeline import TimelineError
from custom_components.reolink_viewer.views import (
    CLIP_PATH,
    EVENT_CLIP_PATH,
    MSE_PATH,
    SCRUB_PATH,
    SCRUB_TTL,
    THUMB_PATH,
    THUMB_TTL,
    VOD_PATH,
    EventClipGrant,
    MseGrant,
    ScrubGrant,
    ThumbGrant,
    VodGrant,
    sign,
    vod_ttl,
)
from custom_components.reolink_viewer.vodcache import (
    Entry,
    Recording,
    VodCacheError,
    expected_size,
)
from homeassistant.components import websocket_api
from homeassistant.core import HomeAssistant, callback

from .common import (
    ERR_CACHE_FAILED,
    ERR_CLIP_FAILED,
    ERR_NOT_LOADED,
    ERR_SEARCH_FAILED,
    STREAM,
    _date,
    _loaded_entry,
    _playback_source,
)

MAX_THUMB_TIMES = 200
MAX_RELEASE = 20


async def _recording(
    entry: ReolinkViewerConfigEntry,
    source: devices.PlaybackSource,
    msg: dict[str, Any],
) -> tuple[Recording, str]:
    timeline = entry.runtime_data.timeline
    segment = await timeline.async_segment(
        source, msg["date"], msg["stream"], msg["segment_id"]
    )
    recording = Recording(
        source=source,
        stream=msg["stream"],
        name=segment.name,
        start_ms=segment.start,
        end_ms=segment.end,
        size=segment.size,
    )
    return recording, str(segment.start)


def _download_name(source: devices.PlaybackSource, recording: Recording) -> str:
    slug = re.sub(r"[^A-Za-z0-9]+", "-", source.name).strip("-").lower() or "camera"
    when = datetime.fromtimestamp(recording.start_ms / 1000, UTC)
    return f"{slug}-{when:%Y%m%d-%H%M%SZ}-{recording.stream}.mp4"


_SEGMENT_SCHEMA: dict[probatio.Marker | str, Any] = {
    probatio.Required("device_id"): str,
    probatio.Required("date"): probatio.All(str, _date),
    probatio.Required("segment_id"): str,
    probatio.Optional("stream", default="sub"): STREAM,
}


async def _open_for_playback(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
) -> tuple[ReolinkViewerConfigEntry, devices.PlaybackSource, Entry, str] | None:
    """Start caching the recording a command asks for (errors are sent)."""
    if (resolved := _playback_source(hass, connection, msg)) is None:
        return None
    entry, source = resolved
    # A camera played by cut sends one recording at a time (Phase 12b): the
    # one a viewer asks for takes its turn; what the panel loads ahead
    # (``preload``) waits behind it and stops when another is asked for.
    by_cut = _plays_by_cut(hass, source)
    preload = by_cut and msg.get("preload", False)
    try:
        recording, segment_id = await _recording(entry, source, msg)
        cache_entry = await entry.runtime_data.vod_cache.async_open(
            recording,
            Priority.PREFETCH if preload else Priority.PLAYBACK,
            at=msg.get("at"),
            takes_turn=by_cut and not preload,
        )
    except TimelineError as err:
        connection.send_error(msg["id"], ERR_SEARCH_FAILED, str(err))
        return None
    except VodCacheError as err:
        connection.send_error(msg["id"], ERR_CACHE_FAILED, str(err))
        return None
    return entry, source, cache_entry, segment_id


def _playback_result(
    hass: HomeAssistant,
    entry: ReolinkViewerConfigEntry,
    source: devices.PlaybackSource,
    cache_entry: Entry,
    segment_id: str,
    *,
    grant: VodGrant | MseGrant,
) -> tuple[dict[str, Any], str]:
    """Issue the player's grant, leased; return what both players need.

    Also a signed clip URL. Returns the result and the grant's token.
    """
    data = entry.runtime_data
    # The copy may be one made when the recording was shorter.
    recording = cache_entry.recording
    # The recording stays on disk until the player's URL expires, is
    # released (the player moved on) or is not used for a while.
    ttl = vod_ttl(recording)
    token = data.grants.issue(grant, ttl)
    data.vod_cache.lease(cache_entry, ttl.total_seconds(), token)
    clip = VodGrant(recording, False, _download_name(source, recording))
    return {
        "clip_url": sign(hass, CLIP_PATH, data.grants.issue(clip, ttl), ttl),
        "stream": recording.stream,
        "segment_id": segment_id,
        "start": recording.start_ms,
        "end": recording.end_ms,
        "media": data.vod_cache.media_info(source, recording.stream),
        "cache": cache_entry.public(),
        "expires_in": int(ttl.total_seconds()),
    }, token


@websocket_api.websocket_command(
    {
        probatio.Required("type"): f"{DOMAIN}/playback/url",
        **_SEGMENT_SCHEMA,
        probatio.Optional("progressive", default=True): bool,
        # Where playback will start (UTC ms): a shorter copy of a recording
        # still being written serves it if it reaches that far.
        probatio.Optional("at"): int,
        # Loaded ahead of need (the next recording), not asked for.
        probatio.Optional("preload", default=False): bool,
    }
)
@websocket_api.async_response
async def ws_playback_url(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
) -> None:
    """Start caching a recording; return signed URLs for the file player."""
    began = time.monotonic()
    if (opened := await _open_for_playback(hass, connection, msg)) is None:
        return
    entry, source, cache_entry, segment_id = opened
    recording = cache_entry.recording
    # A progressive URL plays the original from its start while it downloads;
    # any other gets the plain copy, which browsers seek in without reading
    # the whole file first.
    progressive = msg["progressive"]
    grant = VodGrant(
        recording,
        progressive,
        _download_name(source, recording),
        plain=not progressive,
    )
    result, token = _playback_result(
        hass, entry, source, cache_entry, segment_id, grant=grant
    )
    result["url"] = sign(hass, VOD_PATH, token, vod_ttl(recording))
    result["file"] = "original" if progressive else "plain"
    result["timing"] = {"total_ms": round((time.monotonic() - began) * 1000, 1)}
    connection.send_result(msg["id"], result)


@websocket_api.websocket_command(
    {
        probatio.Required("type"): f"{DOMAIN}/playback/mse",
        **_SEGMENT_SCHEMA,
        probatio.Optional("at"): int,
        probatio.Optional("preload", default=False): bool,
    }
)
@websocket_api.async_response
async def ws_playback_mse(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
) -> None:
    """Start caching a recording; return the MSE player's fragment path.

    The player fetches ``{base}/init`` and ``{base}/frags?...`` with HA's
    authentication (the path is not signed: a window's query varies).
    """
    began = time.monotonic()
    if (opened := await _open_for_playback(hass, connection, msg)) is None:
        return
    entry, source, cache_entry, segment_id = opened
    grant = MseGrant(cache_entry.recording)
    result, token = _playback_result(
        hass, entry, source, cache_entry, segment_id, grant=grant
    )
    result["base"] = f"{MSE_PATH}/{token}"
    result["timing"] = {"total_ms": round((time.monotonic() - began) * 1000, 1)}
    connection.send_result(msg["id"], result)


@callback
@websocket_api.websocket_command(
    {
        probatio.Required("type"): f"{DOMAIN}/playback/scrub",
        probatio.Required("device_id"): str,
        probatio.Required("date"): probatio.All(str, _date),
    }
)
def ws_playback_scrub(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
) -> None:
    """Open a scrub session for a camera's day (Phase 10): its signed path.

    The browser opens it as a websocket and asks it for the picture at each
    moment the pointer passes (``views.ScrubView``).
    """
    if (resolved := _playback_source(hass, connection, msg)) is None:
        return
    entry, source = resolved
    token = entry.runtime_data.grants.issue(ScrubGrant(source, msg["date"]), SCRUB_TTL)
    connection.send_result(
        msg["id"],
        {
            "url": sign(hass, SCRUB_PATH, token, SCRUB_TTL),
            "expires_in": int(SCRUB_TTL.total_seconds()),
        },
    )


@websocket_api.websocket_command(
    {probatio.Required("type"): f"{DOMAIN}/playback/prefetch", **_SEGMENT_SCHEMA}
)
@websocket_api.async_response
async def ws_playback_prefetch(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
) -> None:
    """Start caching a recording at prefetch priority (next file, warm hours)."""
    if (resolved := _playback_source(hass, connection, msg)) is None:
        return
    entry, source = resolved
    try:
        recording, segment_id = await _recording(entry, source, msg)
        if _plays_by_cut(hass, source):
            # One recording at a time comes from such a camera (the Doorbell,
            # Phase 12b): one fetched ahead would hold up the one asked next.
            connection.send_result(
                msg["id"],
                {"segment_id": segment_id, "cache": None, "skipped": "played by cut"},
            )
            return
        cache_entry = await entry.runtime_data.vod_cache.async_open(
            recording, Priority.PREFETCH, any_copy=True
        )
    except TimelineError as err:
        connection.send_error(msg["id"], ERR_SEARCH_FAILED, str(err))
        return
    except VodCacheError as err:
        connection.send_error(msg["id"], ERR_CACHE_FAILED, str(err))
        return
    connection.send_result(
        msg["id"], {"segment_id": segment_id, "cache": cache_entry.public()}
    )


def _plays_by_cut(hass: HomeAssistant, source: devices.PlaybackSource) -> bool:
    try:
        return bridge.async_get_host(hass, source.entry_id).plays_by_cut(source.channel)
    except bridge.BridgeError:
        return False


@websocket_api.websocket_command(
    {
        probatio.Required("type"): f"{DOMAIN}/playback/save_event",
        **_SEGMENT_SCHEMA,
        # The event (UTC ms): the margins before and after (the options) are added.
        probatio.Required("start"): int,
        probatio.Required("end"): int,
        # What it was (person, vehicle...), for the file's name.
        probatio.Optional("label", default="event"): probatio.All(
            str, probatio.Length(max=40)
        ),
    }
)
@websocket_api.async_response
async def ws_playback_save_event(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
) -> None:
    """Save an event (Phase 11 step 2): an MP4 of it, with a margin either side.

    Answers once the clip is made (waiting, if need be, for the recording's
    download to reach the event's end) with its signed download URL.
    """
    if msg["end"] < msg["start"]:
        connection.send_error(
            msg["id"],
            websocket_api.ERR_INVALID_FORMAT,
            "The event ends before it starts",
        )
        return
    if (resolved := _playback_source(hass, connection, msg)) is None:
        return
    entry, source = resolved
    data = entry.runtime_data
    margin = DEFAULT_EVENT_CLIP_MARGIN
    before = int(entry.options.get(CONF_EVENT_CLIP_BEFORE, margin)) * 1000
    after = int(entry.options.get(CONF_EVENT_CLIP_AFTER, margin)) * 1000
    start, end = msg["start"] - before, msg["end"] + after
    try:
        recording, _segment_id = await _recording(entry, source, msg)
        # A copy of a recording still being written must reach the end.
        cache_entry = await data.vod_cache.async_open(
            recording, Priority.PLAYBACK, at=end, takes_turn=_plays_by_cut(hass, source)
        )
        name = clip_name(source.name, msg["start"], msg["label"], hass.config.time_zone)
        # No click on another recording stops the fill an event is saved from.
        with data.vod_cache.keeping(cache_entry):
            clip = await data.clips.async_make(cache_entry, start, end, name)
    except TimelineError as err:
        connection.send_error(msg["id"], ERR_SEARCH_FAILED, str(err))
        return
    except VodCacheError as err:
        connection.send_error(msg["id"], ERR_CACHE_FAILED, str(err))
        return
    except ClipError as err:
        connection.send_error(msg["id"], ERR_CLIP_FAILED, str(err))
        return
    ttl = timedelta(seconds=CLIP_KEEP_S)
    token = data.grants.issue(EventClipGrant(clip.path, clip.name), ttl)
    connection.send_result(
        msg["id"],
        {
            "url": sign(hass, EVENT_CLIP_PATH, token, ttl),
            "name": clip.name,
            "size": clip.size,
            "start": clip.start_ms,
            "end": clip.end_ms,
            "plain": clip.plain,
            "expires_in": CLIP_KEEP_S,
            "timing": {"total_ms": clip.took_ms},
        },
    )


@callback
@websocket_api.websocket_command(
    {
        probatio.Required("type"): f"{DOMAIN}/playback/release",
        probatio.Required("tokens"): probatio.All(
            [str], probatio.Length(max=MAX_RELEASE)
        ),
    }
)
def ws_playback_release(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
) -> None:
    """End the leases of a player's URLs (by token): it moved on.

    The URLs keep working until they expire; their recordings may be evicted.
    """
    if (entry := _loaded_entry(hass)) is None:
        connection.send_error(msg["id"], ERR_NOT_LOADED, "Reolink Viewer is not loaded")
        return
    for token in msg["tokens"]:
        entry.runtime_data.vod_cache.release(token)
    connection.send_result(msg["id"])


@callback
@websocket_api.websocket_command(
    {
        probatio.Required("type"): f"{DOMAIN}/thumbnail/urls",
        probatio.Required("device_id"): str,
        probatio.Required("times"): [int],
        probatio.Optional("bucket", default=10): probatio.All(
            int, probatio.Range(min=min(BUCKETS_S), max=max(BUCKETS_S))
        ),
        probatio.Optional("stream", default="sub"): STREAM,
    }
)
def ws_thumbnail_urls(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
) -> None:
    """Return signed thumbnail URLs for times (one per bucket)."""
    if (resolved := _playback_source(hass, connection, msg, events=True)) is None:
        return
    entry, source = resolved
    data = entry.runtime_data
    urls = []
    for when in msg["times"][:MAX_THUMB_TIMES]:
        key = data.thumbnails.key(source, when, msg["bucket"], msg["stream"])
        token = data.grants.issue(ThumbGrant(key), THUMB_TTL)
        urls.append(
            {
                "time": when,
                "bucket": key.bucket_ms,
                "url": sign(hass, THUMB_PATH, token, THUMB_TTL),
            }
        )
    connection.send_result(msg["id"], {"urls": urls})


@callback
@websocket_api.websocket_command(
    {
        probatio.Required("type"): f"{DOMAIN}/playback/media_info",
        probatio.Required("device_id"): str,
    }
)
def ws_media_info(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
) -> None:
    """Return the codec and size last seen for each stream of a camera."""
    if (resolved := _playback_source(hass, connection, msg)) is None:
        return
    entry, source = resolved
    cache = entry.runtime_data.vod_cache
    connection.send_result(
        msg["id"],
        {stream: cache.media_info(source, stream) for stream in ("main", "sub")},
    )


# ---- Playback check (debug) ----


@websocket_api.websocket_command(
    {probatio.Required("type"): f"{DOMAIN}/playback/peek", **_SEGMENT_SCHEMA}
)
@websocket_api.async_response
async def ws_playback_peek(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
) -> None:
    """Return what the cache holds of a recording, without fetching it."""
    if (resolved := _playback_source(hass, connection, msg)) is None:
        return
    entry, source = resolved
    try:
        recording, segment_id = await _recording(entry, source, msg)
    except TimelineError as err:
        connection.send_error(msg["id"], ERR_SEARCH_FAILED, str(err))
        return
    cache = await entry.runtime_data.vod_cache.async_peek(recording)
    connection.send_result(msg["id"], {"segment_id": segment_id, "cache": cache})


@callback
@websocket_api.websocket_command(
    {
        probatio.Required("type"): f"{DOMAIN}/playback/cache_status",
        probatio.Required("token"): str,
    }
)
def ws_playback_cache_status(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
) -> None:
    """Return the download of the copy a URL was issued for, and its size.

    For the player's progress while it waits, and the check's report (the
    current search may name a newer copy of a recording still being written).
    """
    if (entry := _loaded_entry(hass)) is None:
        connection.send_error(msg["id"], ERR_NOT_LOADED, "Reolink Viewer is not loaded")
        return
    data = entry.runtime_data
    grant = data.grants.get(msg["token"], MseGrant) or data.grants.get(
        msg["token"], VodGrant
    )
    if grant is None:
        connection.send_error(
            msg["id"], websocket_api.ERR_NOT_FOUND, "Unknown or expired URL"
        )
        return
    cache_entry = data.vod_cache.entry(grant.recording)
    connection.send_result(
        msg["id"],
        {
            "cache": cache_entry.public() if cache_entry is not None else None,
            "expected_bytes": expected_size(grant.recording),
        },
    )


@websocket_api.websocket_command(
    {probatio.Required("type"): f"{DOMAIN}/playback/stats"}
)
@websocket_api.async_response
async def ws_playback_stats(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
) -> None:
    """Return the recording and thumbnail caches' statistics (disk use now)."""
    if (entry := _loaded_entry(hass)) is None:
        connection.send_error(msg["id"], ERR_NOT_LOADED, "Reolink Viewer is not loaded")
        return
    data = entry.runtime_data
    connection.send_result(
        msg["id"],
        {
            "vod": await data.vod_cache.async_stats(),
            "thumbnails": data.thumbnails.stats(),
            "scrub": data.scrub.stats(),
            "event_clips": data.clips.stats(),
        },
    )
