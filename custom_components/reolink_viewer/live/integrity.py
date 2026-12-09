"""Picture integrity (Phase 13 step 1): a live stream against a reference.

reostream measured RTSP corrupting a Duo 3's picture: 147 of 178 segments of
a 30-minute RTSP capture with bitstream errors, none over the Reolink
protocol (PLAN.md §6.6). The live board plays the Duo 3's sub over RTSP, so
this checks ours. Run by an admin from the live check (``live/integrity``),
one camera stream at a time:

1. **The live picture:** ``minutes`` of the stream, read through our go2rtc
   as a viewer gets it (RTSP for main and sub, HTTP-FLV for ext), held like
   any live stream (a slot of the host's stream budget), written to a file.
2. **The reference:** the same minutes of the NVR's recording, cut over the
   Reolink protocol (Phase 5's download cut). The NVR records over its own
   link to the camera, which makes the recording the reference. The NVR keeps
   no ext stream: ext is compared with the main recording.
3. **Two measures:**
   - both decoded by ffmpeg, its errors counted per ``WINDOW_S``-second window
     (reostream's segments), and when;
   - frames of both at ``STRIPS`` moments, the live one above the recording's,
     for the owner to look at: error counts can read zero on broken video.

**Against HTTP-FLV** (``against="flv"``, sub and main): the reference is the
same stream read over HTTP-FLV at the same time, from the same connection,
instead of the recording. A Duo 3's sub had decoder errors over RTSP that no
recording could be compared with (it records on motion): clean over HTTP-FLV
while broken over RTSP puts the fault on the RTSP reading, and the cure is to
play the stream over HTTP-FLV; broken over both puts it on the camera's
picture or its link to the recorder. Each reading holds a stream slot.

The files are deleted once measured; the frames go back in the report.
"""

import asyncio
from asyncio.subprocess import DEVNULL, PIPE
import base64
from collections.abc import Awaitable, Callable
import contextlib
from dataclasses import dataclass, field
from datetime import UTC, datetime
import logging
import os
from pathlib import Path
import re
import time
from typing import Any

from aiohttp import ClientError

from custom_components.reolink_viewer import devices
from custom_components.reolink_viewer.baichuan_source import BaichuanSource, CutError
from custom_components.reolink_viewer.bridge import LiveProtocol, async_get_host
from custom_components.reolink_viewer.devices import LiveSource, PlaybackSource
from custom_components.reolink_viewer.timeconv import local_now
from custom_components.reolink_viewer.timeline import TimelineService
from homeassistant.core import HomeAssistant

from .capacity import BoxCounter
from .go2rtc import Go2rtcError, Go2rtcServer, redact
from .streams import LiveError, LiveStream, StreamRegistry

_LOGGER = logging.getLogger(__name__)

# What the live picture is compared with: the recorder's recording of the same
# minutes, or the same stream read over HTTP-FLV at the same time.
AGAINST_RECORDING = "recording"
AGAINST_FLV = "flv"
AGAINST = (AGAINST_RECORDING, AGAINST_FLV)
MIN_MINUTES = 1
MAX_MINUTES = 10
DEFAULT_MINUTES = 3
# Errors are counted per window of this many seconds (reostream's segments).
WINDOW_S = 10
# Frames compared, evenly over the minutes both cover.
STRIPS = 6
STRIP_WIDTH = 960
# The live picture: its first frame within this, and written in pieces this big.
FIRST_FRAME_TIMEOUT = 20.0
WRITE_BYTES = 1024 * 1024
CHUNK = 64 * 1024
# The reference: today's day search is kept a minute (timeline.TODAY_TTL), and
# the NVR is given that long to write the last of the minutes, before it is
# looked for; then searched again while the recording does not reach them.
REFERENCE_WAIT_S = 65.0
REFERENCE_TRIES = 3
REFERENCE_RETRY_S = 30.0
# The cut starts this far before the minutes (it starts at a key frame).
CUT_LEAD_MS = 3000
CUT_TIMEOUT = 300.0
DECODE_TIMEOUT = 600.0
STRIP_TIMEOUT = 60.0
# The decoder's lines kept in the report, after the counts.
KEEP_LINES = 5
_ERROR_CHARS = 300

_PROGRESS = re.compile(r"^[a-z0-9_]+=")
_ADDRESS = re.compile(r" @ 0x[0-9a-f]+")
# Lines from the decode's own output side (the null muxer and its encoder):
# about our timestamps, never the picture.
_OUTPUT = re.compile(r"^\[(?:null|out#\d|vost#\d|wrapped_avframe)")


class IntegrityError(Exception):
    """The check could not run: the message says why."""


@dataclass(slots=True)
class Decoded:
    """What ffmpeg's decoder said of one file."""

    seconds: float = 0.0
    frames: int = 0
    errors: int = 0
    windows: int = 0
    windows_with_errors: int = 0
    lines: list[str] = field(default_factory=list)
    failed: str | None = None
    # The windows with errors (0 is the first), in order.
    error_windows: list[int] = field(default_factory=list)

    def as_dict(self) -> dict[str, Any]:
        """Return the report's part."""
        return {
            "seconds": round(self.seconds, 1),
            "frames": self.frames,
            "errors": self.errors,
            "windows": self.windows,
            "windows_with_errors": self.windows_with_errors,
            "lines": self.lines,
            "failed": self.failed,
        }


def parse_decode_log(text: str, window_s: float = WINDOW_S) -> Decoded:
    """Read ffmpeg's ``-v error -progress pipe:2`` output.

    Progress comes as ``key=value`` lines, a block every second, each ending
    with ``progress=``; any other line is the decoder's error, counted in the
    window of the last progress time before it.

    Lines from the output side are skipped. A camera running a little faster
    than its nominal rate (a Duo 3's sub: 20.03 fps for 20) has two frames
    rounded to one tick of the null output's 1/20 s every few hundred frames,
    and its muxer says "non monotonically increasing dts": our decode's
    timestamps, not the picture.
    """
    decoded = Decoded()
    at = 0.0
    bad: set[int] = set()
    seen: set[str] = set()
    for raw in text.splitlines():
        line = raw.strip()
        if not line:
            continue
        if _PROGRESS.match(line):
            key, _, value = line.partition("=")
            if key in ("out_time_us", "out_time_ms") and value.isdigit():
                # ffmpeg's out_time_ms is in microseconds too.
                at = max(at, int(value) / 1_000_000)
            elif key == "frame" and value.isdigit():
                decoded.frames = max(decoded.frames, int(value))
            continue
        if _OUTPUT.match(line):
            continue
        decoded.errors += 1
        bad.add(int(at // window_s))
        message = _ADDRESS.sub("", line)[:200]
        if message not in seen and len(decoded.lines) < KEEP_LINES:
            seen.add(message)
            decoded.lines.append(message)
    decoded.seconds = at
    decoded.windows = max(1, int(-(-at // window_s))) if at else 0
    decoded.windows_with_errors = len(bad)
    decoded.error_windows = sorted(bad)
    return decoded


def best_segment(segments: list[Any], start_ms: int, end_ms: int) -> Any:
    """Return the recording covering most of ``start_ms`` to ``end_ms``, if any.

    A camera that records on motion has short recordings: one that covers
    part of the minutes is compared over that part. One holding the start
    counts when the minutes ended at once.
    """
    best, most = None, 0
    for segment in segments:
        overlap = min(end_ms, segment.end) - max(start_ms, segment.start)
        if overlap > most or (best is None and segment.start <= start_ms < segment.end):
            best, most = segment, overlap
    return best


def strip_moments(
    live: tuple[float, float],
    reference: tuple[float, float] | None,
    count: int = STRIPS,
) -> list[float]:
    """Return the moments (UTC POSIX s) to compare, evenly over what both cover.

    ``live`` and ``reference`` are (start, end); without a reference, the
    live picture's own span.
    """
    start, end = live
    if reference is not None:
        start, end = max(start, reference[0]), min(end, reference[1])
    if end - start <= 0:
        return []
    step = (end - start) / count
    return [start + step * (i + 0.5) for i in range(count)]


def verdict(
    live: Decoded, reference: Decoded | None, against: str = AGAINST_RECORDING
) -> str:
    """Say what the counts suggest (the frames decide)."""
    if live.failed:
        return "the live picture could not be decoded"
    if against == AGAINST_FLV:
        return _verdict_flv(live, reference)
    if live.errors == 0:
        if reference is not None and reference.errors:
            return "no errors live; the recording had some (look at the frames)"
        return (
            "no decoder errors live (look at the frames: broken video can count none)"
        )
    if reference is None or reference.failed:
        return "decoder errors live; no recording to compare with (look at the frames)"
    if reference.errors == 0:
        return "decoder errors live, none in the recording: live corruption suspected"
    return "decoder errors in both: the camera's encoding, not the live link (look at the frames)"


def _verdict_flv(rtsp: Decoded, flv: Decoded | None) -> str:
    if flv is None or flv.failed:
        if rtsp.errors:
            return "decoder errors over RTSP; HTTP-FLV could not be compared"
        return "no decoder errors over RTSP; HTTP-FLV could not be compared"
    if not rtsp.errors and not flv.errors:
        return (
            "no decoder errors over either (look at the frames: broken video can "
            "count none; errors that come seldom need the longest run)"
        )
    if not flv.errors:
        return (
            "decoder errors over RTSP, none over HTTP-FLV: reading this stream "
            "over RTSP breaks it; HTTP-FLV would not"
        )
    if not rtsp.errors:
        return "decoder errors over HTTP-FLV, none over RTSP: RTSP is the better here"
    return (
        "decoder errors over both: the camera's picture or its link to the "
        "recorder, not how it is read (look at the frames, and when the errors came)"
    )


async def async_decode(
    binary: str, path: Path, timeout: float = DECODE_TIMEOUT
) -> Decoded:
    """Decode a file's video with ffmpeg, counting its errors per window."""
    try:
        process = await asyncio.create_subprocess_exec(
            binary,
            "-hide_banner",
            "-nostdin",
            "-v",
            "error",
            "-progress",
            "pipe:2",
            "-stats_period",
            "1",
            "-i",
            str(path),
            "-map",
            "0:v:0",
            "-f",
            "null",
            "-",
            stdin=DEVNULL,
            stdout=DEVNULL,
            stderr=PIPE,
        )
    except OSError as err:
        return Decoded(failed=f"cannot start ffmpeg: {err}")
    try:
        async with asyncio.timeout(timeout):
            _out, stderr = await process.communicate()
    except TimeoutError:
        return Decoded(failed="ffmpeg timed out")
    finally:
        if process.returncode is None:
            process.kill()
            await process.wait()
    decoded = parse_decode_log(stderr.decode(errors="replace"))
    if process.returncode != 0 and not decoded.frames:
        decoded.failed = (decoded.lines[-1] if decoded.lines else "")[
            :_ERROR_CHARS
        ] or f"ffmpeg exited with {process.returncode}"
    return decoded


async def async_strip(
    binary: str,
    live: tuple[Path, float],
    reference: tuple[Path, float] | None,
    width: int = STRIP_WIDTH,
    timeout: float = STRIP_TIMEOUT,
) -> bytes:
    """Return a JPEG: the live frame at its offset, the recording's below it.

    Each is ``(file, seconds from its start)``; both are scaled to ``width``.
    """
    args = ["-ss", f"{max(live[1], 0):.3f}", "-i", str(live[0])]
    scale = f"scale={width}:-2,setsar=1"
    if reference is not None:
        args += ["-ss", f"{max(reference[1], 0):.3f}", "-i", str(reference[0])]
        graph = f"[0:v:0]{scale}[a];[1:v:0]{scale}[b];[a][b]vstack=inputs=2[out]"
    else:
        graph = f"[0:v:0]{scale}[out]"
    process = await asyncio.create_subprocess_exec(
        binary,
        "-hide_banner",
        "-nostdin",
        "-v",
        "error",
        *args,
        "-filter_complex",
        graph,
        "-map",
        "[out]",
        "-frames:v",
        "1",
        "-q:v",
        "5",
        "-f",
        "image2",
        "-c:v",
        "mjpeg",
        "pipe:1",
        stdin=DEVNULL,
        stdout=PIPE,
        stderr=PIPE,
    )
    try:
        async with asyncio.timeout(timeout):
            image, err = await process.communicate()
    except TimeoutError:
        raise IntegrityError("a frame took too long") from None
    finally:
        if process.returncode is None:
            process.kill()
            await process.wait()
    if process.returncode != 0 or not image:
        text = err.decode(errors="replace").strip()[-_ERROR_CHARS:]
        raise IntegrityError(text or f"ffmpeg exited with {process.returncode}")
    return image


@dataclass(slots=True)
class Capture:
    """The live picture written to a file."""

    path: Path
    bytes: int = 0
    frames: int = 0
    first_frame: float | None = None  # UTC POSIX s
    seconds: float = 0.0
    error: str | None = None

    def as_dict(self) -> dict[str, Any]:
        """Return the report's part."""
        return {
            "bytes": self.bytes,
            "frames": self.frames,
            "seconds": round(self.seconds, 1),
            "fps": round(self.frames / self.seconds, 1) if self.seconds else None,
            "error": self.error,
        }


@dataclass(slots=True)
class Reference:
    """The recording's same minutes, cut to a file, or why there is none."""

    path: Path | None = None
    stream: str = "sub"
    # The file's first frame (UTC POSIX s) and its length.
    start: float | None = None
    seconds: float = 0.0
    bytes: int = 0
    why_none: str | None = None


def _write_all(fd: int, data: bytes) -> None:
    view = memoryview(data)
    while view:
        written = os.write(fd, view)
        view = view[written:]


def _open(path: Path) -> int:
    path.parent.mkdir(parents=True, exist_ok=True)
    return os.open(path, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)


def _cut_done(cut: Any) -> bool:
    """Return whether a cut has given all it will (or failed)."""
    return cut.complete or cut.paused or cut.error is not None or not cut.running


def _remove(paths: list[Path]) -> None:
    for path in paths:
        path.unlink(missing_ok=True)


class IntegrityCheck:
    """The picture integrity check of one camera stream."""

    def __init__(
        self,
        hass: HomeAssistant,
        *,
        registry: StreamRegistry,
        server: Callable[[], Awaitable[Go2rtcServer]],
        timeline: TimelineService,
        baichuan: BaichuanSource | None,
        ffmpeg: str,
        directory: Path,
        source: LiveSource,
        stream: str,
        minutes: float = DEFAULT_MINUTES,
        progress: Callable[[str], None] | None = None,
        reference_wait_s: float = REFERENCE_WAIT_S,
        against: str = AGAINST_RECORDING,
    ) -> None:
        """Initialize (``async_run`` runs it)."""
        self._hass = hass
        self._registry = registry
        self._server = server
        self._timeline = timeline
        self._baichuan = baichuan
        self._ffmpeg = ffmpeg
        self._directory = directory
        self._source = source
        self._stream = stream
        self._seconds = max(MIN_MINUTES, min(MAX_MINUTES, minutes)) * 60
        self._progress = progress or (lambda _text: None)
        self._reference_wait_s = reference_wait_s
        self._against = against

    async def async_run(self) -> dict[str, Any]:
        """Run the check; return its report."""
        live_stream = LiveStream(self._source, self._stream)
        flv = self._against == AGAINST_FLV
        if flv:
            self._can_compare_flv(live_stream)
        stamp = datetime.now(UTC).strftime("%Y%m%d%H%M%S")
        live_path = self._directory / f"{stamp}-live.mp4"
        ref_path = self._directory / f"{stamp}-{self._against}.mp4"
        minutes = round(self._seconds / 60, 1)
        flv_capture: Capture | None = None
        try:
            if flv:
                self._progress(
                    f"recording {minutes} min of the live picture over RTSP and "
                    "HTTP-FLV at once"
                )
                capture, flv_capture = await self._capture_pair(
                    live_stream, live_path, ref_path
                )
            else:
                self._progress(
                    f"recording {minutes} min of the live picture "
                    f"({live_stream.protocol.value.upper()})"
                )
                capture = await self._capture(live_stream, live_path)
            if capture.first_frame is None or not capture.frames:
                raise IntegrityError(
                    f"the live picture sent no frame ({capture.error or 'nothing came'})"
                )
            reference = (
                _flv_reference(flv_capture, self._stream)
                if flv_capture is not None
                else await self._reference(capture, ref_path)
            )
            self._progress("decoding both with ffmpeg")
            live_decoded = await async_decode(self._ffmpeg, live_path)
            ref_decoded = (
                await async_decode(self._ffmpeg, reference.path)
                if reference.path is not None
                else None
            )
            if reference.path is not None and ref_decoded is not None:
                reference.seconds = ref_decoded.seconds
            strips = await self._strips(capture, live_decoded, reference)
        finally:
            await self._hass.async_add_executor_job(_remove, [live_path, ref_path])
        return {
            "camera": self._source.name,
            "via": self._source.via,
            "stream": self._stream,
            "protocol": live_stream.protocol.value,
            "against": self._against,
            "minutes": minutes,
            "window_s": WINDOW_S,
            "started": datetime.fromtimestamp(capture.first_frame, UTC).isoformat(),
            "live": {
                **capture.as_dict(),
                "decoded": live_decoded.as_dict(),
                "error_at": _error_at(capture.first_frame, live_decoded),
            },
            "reference": {
                "stream": reference.stream,
                "bytes": reference.bytes,
                "why_none": reference.why_none,
                "decoded": ref_decoded.as_dict() if ref_decoded is not None else None,
                "error_at": _error_at(reference.start, ref_decoded),
                # Read over HTTP-FLV: how that went.
                "capture": flv_capture.as_dict() if flv_capture is not None else None,
            },
            "strips": strips,
            "verdict": verdict(live_decoded, ref_decoded, self._against),
        }

    def _can_compare_flv(self, stream: LiveStream) -> None:
        """Raise IntegrityError if the stream cannot be read over HTTP-FLV too."""
        if stream.protocol is LiveProtocol.FLV:
            raise IntegrityError(
                f"{self._stream} is read over HTTP-FLV already: compare it with "
                "the recording"
            )
        host = async_get_host(self._hass, self._source.entry_id)
        if LiveProtocol.FLV not in host.live_protocols():
            raise IntegrityError("this camera's connection serves no HTTP-FLV")

    # ---- The live picture ----

    async def _capture_pair(
        self, rtsp: LiveStream, rtsp_path: Path, flv_path: Path
    ) -> tuple[Capture, Capture]:
        """Record the stream over RTSP and HTTP-FLV at once.

        HTTP-FLV failing is reported (``Capture.error``); RTSP failing fails
        the check, and stops the other reading.
        """
        flv = LiveStream(self._source, self._stream, LiveProtocol.FLV)
        flv_task = asyncio.create_task(self._capture_or_error(flv, flv_path))
        try:
            capture = await self._capture(rtsp, rtsp_path)
            if not capture.frames:
                return capture, Capture(flv_path)
            return capture, await flv_task
        finally:
            if not flv_task.done():
                flv_task.cancel()
                await asyncio.gather(flv_task, return_exceptions=True)

    async def _capture_or_error(self, stream: LiveStream, path: Path) -> Capture:
        try:
            return await self._capture(stream, path)
        except (IntegrityError, LiveError, Go2rtcError) as err:
            return Capture(path, error=redact(str(err)))

    async def _capture(self, stream: LiveStream, path: Path) -> Capture:
        """Record the stream through go2rtc for the minutes asked."""
        capture = Capture(path)
        hold = await self._registry.async_hold(stream)
        fd: int | None = None
        try:
            # In the try: a reading stopped (the other failed) lets go.
            fd = await self._hass.async_add_executor_job(_open, path)
            server = await self._server()
            began = time.monotonic()
            pending = bytearray()
            counter = BoxCounter()
            try:
                async with asyncio.timeout(self._seconds + FIRST_FRAME_TIMEOUT + 30):
                    async with server.request(
                        "GET",
                        "/api/stream.mp4",
                        [("src", stream.name), ("video", "")],
                        timeout=None,
                    ) as response:
                        if response.status != 200:
                            raise IntegrityError(
                                f"go2rtc answered HTTP {response.status}"
                            )
                        first: float | None = None
                        async for chunk in response.content.iter_chunked(CHUNK):
                            now = time.monotonic()
                            frames = counter.feed(chunk)
                            if frames and first is None:
                                first = now
                                capture.first_frame = time.time()
                            capture.frames += frames
                            pending += chunk
                            if len(pending) >= WRITE_BYTES:
                                await self._flush(fd, pending, capture)
                            if first is None and now - began > FIRST_FRAME_TIMEOUT:
                                capture.error = "no frame within 20 s"
                                break
                            if first is not None and now - first >= self._seconds:
                                capture.seconds = now - first
                                break
                        else:
                            capture.error = "the stream ended"
                            if first is not None:
                                capture.seconds = time.monotonic() - first
            except TimeoutError:
                capture.error = "timed out"
            except (ClientError, Go2rtcError, ValueError) as err:
                capture.error = redact(str(err) or type(err).__name__)
            if pending:
                await self._flush(fd, pending, capture)
        finally:
            hold.release()
            if fd is not None:
                await self._hass.async_add_executor_job(os.close, fd)
        return capture

    async def _flush(self, fd: int, pending: bytearray, capture: Capture) -> None:
        data = bytes(pending)
        pending.clear()
        await self._hass.async_add_executor_job(_write_all, fd, data)
        capture.bytes += len(data)

    # ---- The reference ----

    async def _reference(self, capture: Capture, path: Path) -> Reference:
        """Cut the same minutes of the NVR's recording, or say why not."""
        stream = "sub" if self._stream == "sub" else "main"
        reference = Reference(stream=stream)
        try:
            playback = devices.async_playback_source(self._hass, self._source.camera_id)
        except devices.DeviceNotFoundError, devices.NoPlaybackError:
            reference.why_none = "the camera records nowhere Home Assistant can play"
            return reference
        if self._baichuan is None or not self._baichuan.enabled:
            reference.why_none = (
                "starting deep in recordings over the Reolink protocol is off "
                "(Reolink Viewer's options)"
            )
            return reference
        if not self._baichuan.usable(playback.entry_id):
            reference.why_none = "its recorder does not take the Reolink protocol's cut"
            return reference
        if capture.first_frame is None:  # pragma: no cover - checked before
            return reference
        start_ms = int(capture.first_frame * 1000)
        end_ms = start_ms + int(capture.seconds * 1000)
        self._progress("waiting a minute for the recorder to write those minutes")
        await asyncio.sleep(self._reference_wait_s)
        segment = None
        for attempt in range(REFERENCE_TRIES):
            segment = await self._segment(playback, stream, start_ms, end_ms)
            if (
                segment is not None
                and segment.start <= start_ms
                and segment.end >= end_ms
            ):
                break
            if attempt + 1 < REFERENCE_TRIES:
                await asyncio.sleep(REFERENCE_RETRY_S)
        if segment is None:
            reference.why_none = (
                f"the recorder recorded none of those minutes ({stream}); "
                "a camera that records on motion needs movement during the check"
            )
            return reference
        # From where the recording covers the minutes (their start, unless the
        # camera records on motion) to their end: the cut stops sooner if the
        # recording does (one still being written may be listed short).
        cut_from = max(start_ms, segment.start)
        self._progress(f"cutting the recording's same minutes ({stream})")
        try:
            cut = await self._baichuan.async_start(
                entry_id=playback.entry_id,
                channel=playback.channel,
                stream=stream,
                start_ms=segment.start,
                end_ms=segment.end,
                at_ms=max(0, cut_from - segment.start - CUT_LEAD_MS),
                path=path,
                reserve=_no_reserve,
                size=0,
                span_ms=(end_ms - cut_from) + 2 * CUT_LEAD_MS,
            )
        except CutError as err:
            reference.why_none = f"the recording could not be cut: {err}"
            return reference
        failed: str | None = None
        try:
            async with asyncio.timeout(CUT_TIMEOUT), cut.changed:
                # Checked under the lock: a cut reaching the recording's end is
                # marked complete after its last write's wake-up, and its task
                # ends just after the last one; the second's wait covers that.
                while not _cut_done(cut):
                    with contextlib.suppress(TimeoutError):
                        async with asyncio.timeout(1.0):
                            await cut.changed.wait()
        except TimeoutError:
            failed = "timed out"
        finally:
            # Judged before the stop: stopping a cut that is paused at its
            # span's end, or still closing, marks it "stopped".
            failed = cut.error or failed
            await self._baichuan.async_stop(cut)
        if failed is not None or cut.start_ms is None:
            reference.why_none = (
                f"the recording's cut failed: {failed or 'no frame'} "
                f"({cut.written // 1000} kB cut)"
            )
            return reference
        reference.path = path
        reference.bytes = cut.written
        reference.start = (segment.start + cut.start_ms) / 1000
        return reference

    async def _segment(
        self, playback: PlaybackSource, stream: str, start_ms: int, end_ms: int
    ) -> Any:
        """Return the stream's recording covering most of the minutes, if any."""
        host = async_get_host(self._hass, playback.entry_id)
        day = local_now(host.timezone()).date()
        found, _timing = await self._timeline.async_day(playback, day, stream)
        return best_segment(found.segments, start_ms, end_ms)

    # ---- The frames ----

    async def _strips(
        self, capture: Capture, decoded: Decoded, reference: Reference
    ) -> list[dict[str, Any]]:
        """Return the frames at the moments both cover, as JPEG data URLs."""
        if capture.first_frame is None:  # pragma: no cover - checked before
            return []
        live_span = (capture.first_frame, capture.first_frame + decoded.seconds)
        ref_span = (
            (reference.start, reference.start + reference.seconds)
            if reference.path is not None and reference.start is not None
            else None
        )
        moments = strip_moments(live_span, ref_span)
        if not moments and ref_span is not None:
            # They cover no common minutes: the live picture alone.
            moments, ref_span = strip_moments(live_span, None), None
        self._progress(f"taking {len(moments)} frames of each")
        strips: list[dict[str, Any]] = []
        for at in moments:
            live = (capture.path, at - capture.first_frame)
            ref = (
                (reference.path, at - reference.start)
                if ref_span is not None
                and reference.path is not None
                and reference.start is not None
                else None
            )
            try:
                image = await async_strip(self._ffmpeg, live, ref)
            except (IntegrityError, OSError) as err:
                strips.append({"at": _iso(at), "error": str(err)[:_ERROR_CHARS]})
                continue
            strips.append(
                {
                    "at": _iso(at),
                    "image": "data:image/jpeg;base64,"
                    + base64.b64encode(image).decode(),
                    "with_reference": ref is not None,
                }
            )
        return strips


async def _no_reserve(_path: Path, _size: int) -> None:
    """Reserve nothing: the cut's file is a few minutes, deleted once measured."""


def _iso(unix: float) -> str:
    return datetime.fromtimestamp(unix, UTC).isoformat(timespec="seconds")


def _flv_reference(flv: Capture, stream: str) -> Reference:
    """Return the HTTP-FLV reading as the reference, or why there is none."""
    reference = Reference(stream=stream, bytes=flv.bytes, start=flv.first_frame)
    if flv.first_frame is None or not flv.frames:
        reference.why_none = (
            f"no frame came ({flv.error})" if flv.error else "no frame came"
        )
    else:
        reference.path = flv.path
    return reference


def _error_at(start: float | None, decoded: Decoded | None) -> list[str]:
    """Return when each window with errors began (UTC ISO), from a file's start."""
    if start is None or decoded is None:
        return []
    return [_iso(start + window * WINDOW_S) for window in decoded.error_windows]
