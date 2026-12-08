"""Tests for the picture integrity check (Phase 13 step 1)."""

import asyncio
from collections.abc import AsyncIterator
import contextlib
from pathlib import Path
import shutil
import struct
import subprocess
import time
from typing import Any
from unittest.mock import MagicMock, patch

import pytest
from pytest_homeassistant_custom_component.common import MockConfigEntry, MockUser
from pytest_homeassistant_custom_component.typing import WebSocketGenerator

from custom_components.reolink_viewer import devices
from custom_components.reolink_viewer.bridge import LiveProtocol
from custom_components.reolink_viewer.devices import LiveSource, PlaybackSource
from custom_components.reolink_viewer.live import integrity
from custom_components.reolink_viewer.live.integrity import (
    Decoded,
    IntegrityCheck,
    async_decode,
    async_strip,
    best_segment,
    parse_decode_log,
    strip_moments,
    verdict,
)
from custom_components.reolink_viewer.live.streams import LiveError
from custom_components.reolink_viewer.timeline import Day, Segment
from homeassistant.core import HomeAssistant

FFMPEG = shutil.which("ffmpeg")
needs_ffmpeg = pytest.mark.skipif(FFMPEG is None, reason="ffmpeg is not installed")

SOURCE = LiveSource(
    camera_id="cam1",
    connection_id="nvr1",
    name="Duo 3",
    entry_id="nvr",
    channel=0,
    via="nvr",
)


def make_video(path: Path, seconds: int, *, offset: float = 0.0) -> Path:
    """Write a fragmented MP4 as go2rtc and the cut do (``offset``: its first time)."""
    assert FFMPEG is not None
    subprocess.run(
        [
            FFMPEG,
            "-hide_banner",
            "-loglevel",
            "error",
            "-y",
            "-f",
            "lavfi",
            "-i",
            f"testsrc2=size=320x180:rate=10:duration={seconds}",
            "-c:v",
            "mpeg4",
            "-g",
            "10",
            "-output_ts_offset",
            str(offset),
            "-movflags",
            "+frag_keyframe+empty_moov+default_base_moof",
            str(path),
        ],
        check=True,
    )
    return path


def make_fast_video(path: Path, seconds: int) -> Path:
    """Write a "20 fps" stream whose frames come a little faster (20.03 fps).

    A Duo 3's sub as go2rtc serves it: 90 kHz times with jitter, so ffmpeg
    takes 20 fps for its rate.
    """
    assert FFMPEG is not None
    subprocess.run(
        [
            FFMPEG,
            "-hide_banner",
            "-loglevel",
            "error",
            "-y",
            "-f",
            "lavfi",
            "-i",
            f"testsrc2=size=160x90:rate=20:duration={seconds}",
            "-vf",
            "settb=1/90000,setpts=N*4493.8+floor(80*random(0))",
            "-fps_mode",
            "passthrough",
            "-enc_time_base",
            "1/1000",
            "-c:v",
            "mpeg4",
            "-g",
            "20",
            "-video_track_timescale",
            "90000",
            "-movflags",
            "+frag_keyframe+empty_moov+default_base_moof",
            str(path),
        ],
        check=True,
    )
    return path


def null_decode_log(path: Path) -> str:
    """Return what ffmpeg says decoding ``path`` as the check does."""
    assert FFMPEG is not None
    command = [FFMPEG, "-hide_banner", "-nostdin", "-v", "error", "-i", str(path)]
    return subprocess.run(
        [*command, "-map", "0:v:0", "-f", "null", "-"],
        capture_output=True,
        text=True,
        check=True,
    ).stderr


def corrupt(path: Path) -> Path:
    """Scramble the middle of every second ``mdat`` (a bitstream gone bad)."""
    data = bytearray(path.read_bytes())
    pos = 0
    count = 0
    while pos + 8 <= len(data):
        size, kind = struct.unpack_from(">I4s", data, pos)
        if size < 8:
            break
        if kind == b"mdat":
            count += 1
            if count % 2 == 0 and size > 200:
                for i in range(pos + 60, pos + size - 20, 3):
                    data[i] ^= 0x5A
        pos += size
    path.write_bytes(bytes(data))
    return path


def jpeg_size(image: bytes) -> tuple[int, int]:
    """Return a JPEG's (width, height) from its SOF marker."""
    pos = 2
    while pos < len(image):
        marker, length = struct.unpack_from(">HH", image, pos)
        if marker in (0xFFC0, 0xFFC1, 0xFFC2):
            height, width = struct.unpack_from(">HH", image, pos + 5)
            return width, height
        pos += 2 + length
    raise AssertionError("no SOF")


def test_the_decoders_errors_are_counted_per_window() -> None:
    """Each error falls in the window of the last progress time before it."""
    log = "\n".join(
        [
            "frame=10",
            "out_time_us=1000000",
            "progress=continue",
            "[hevc @ 0x55d0] Could not find ref with POC 12",
            "frame=120",
            "out_time_us=12500000",
            "progress=continue",
            "[hevc @ 0x55e0] Could not find ref with POC 12",
            "[hevc @ 0x55e0] PPS id out of range: 3",
            "frame=300",
            "out_time_ms=30000000",
            "speed=   1.2x",
            "progress=end",
        ]
    )
    decoded = parse_decode_log(log)
    assert decoded.errors == 3
    assert decoded.frames == 300
    assert decoded.seconds == 30.0
    assert decoded.windows == 3
    # Window 0 (at 1 s) and window 1 (at 12.5 s).
    assert decoded.windows_with_errors == 2
    assert decoded.error_windows == [0, 1]
    # Each kind once, without the decoder's address.
    assert decoded.lines == [
        "[hevc] Could not find ref with POC 12",
        "[hevc] PPS id out of range: 3",
    ]
    assert parse_decode_log("").windows == 0


def test_the_decodes_own_output_lines_are_not_the_pictures_errors() -> None:
    """The null muxer's and encoder's lines are about our timestamps."""
    log = "\n".join(
        [
            "frame=361",
            "out_time_us=18000000",
            "progress=continue",
            "[null @ 0x55d0] Application provided invalid, non monotonically "
            "increasing dts to muxer in stream 0: 361 >= 361",
            "[out#0/null @ 0x55d1] video:1kB audio:0kB",
            "[vost#0:0/wrapped_avframe @ 0x55d2] More than 1000 frames duplicated",
            "[h264 @ 0x55d3] error while decoding MB 10 4",
            "frame=400",
            "out_time_us=20000000",
            "progress=end",
        ]
    )
    decoded = parse_decode_log(log)
    assert decoded.errors == 1
    assert decoded.lines == ["[h264] error while decoding MB 10 4"]


def test_the_recording_covering_most_of_the_minutes_is_the_reference() -> None:
    """A camera that records on motion is compared where it recorded."""
    early = Segment(0, 1_000, "a", 1, [])
    clip = Segment(5_000, 9_000, "b", 1, [])
    short = Segment(9_500, 10_500, "c", 1, [])
    assert best_segment([early, clip, short], 4_000, 10_000) is clip
    whole = Segment(3_000, 20_000, "d", 1, [])
    assert best_segment([clip, whole], 4_000, 10_000) is whole
    assert best_segment([early], 4_000, 10_000) is None
    # Minutes that ended at once: the recording holding their start.
    assert best_segment([early, whole], 4_000, 4_000) is whole
    assert best_segment([], 4_000, 10_000) is None


def test_frames_are_compared_where_both_cover() -> None:
    assert strip_moments((100.0, 160.0), (90.0, 130.0), 3) == [105.0, 115.0, 125.0]
    assert strip_moments((100.0, 160.0), None, 2) == [115.0, 145.0]
    assert strip_moments((100.0, 160.0), (200.0, 260.0)) == []


def test_the_verdict_says_what_the_counts_suggest() -> None:
    clean, broken = Decoded(), Decoded(errors=4)
    assert "suspected" in verdict(broken, clean)
    assert "both" in verdict(broken, broken)
    assert "no recording" in verdict(broken, None)
    assert "look at the frames" in verdict(clean, clean)
    assert "recording had some" in verdict(clean, broken)
    assert "could not be decoded" in verdict(Decoded(failed="x"), None)
    # Against the same stream over HTTP-FLV.
    assert "over RTSP breaks it" in verdict(broken, clean, "flv")
    assert "over both" in verdict(broken, broken, "flv")
    assert "over either" in verdict(clean, clean, "flv")
    assert "RTSP is the better" in verdict(clean, broken, "flv")
    assert verdict(broken, None, "flv").startswith("decoder errors over RTSP;")
    assert "could not be compared" in verdict(clean, Decoded(failed="x"), "flv")


def test_when_the_errors_came() -> None:
    """Each window with errors, as the time it began."""
    decoded = Decoded(errors=3, error_windows=[0, 4])
    assert integrity._error_at(1_000_000.0, decoded) == [
        "1970-01-12T13:46:40+00:00",
        "1970-01-12T13:47:20+00:00",
    ]
    assert integrity._error_at(None, decoded) == []
    assert integrity._error_at(1_000_000.0, None) == []


@needs_ffmpeg
async def test_ffmpeg_counts_a_broken_picture(tmp_path: Path) -> None:
    """A clean file decodes with no error; a scrambled one with errors."""
    assert FFMPEG is not None
    clean = await async_decode(FFMPEG, make_video(tmp_path / "clean.mp4", 3))
    assert clean.failed is None
    assert clean.errors == 0
    assert clean.frames == 30
    assert clean.seconds == pytest.approx(3.0, abs=0.2)
    broken = await async_decode(FFMPEG, corrupt(make_video(tmp_path / "broken.mp4", 3)))
    assert broken.errors > 0
    assert broken.windows_with_errors >= 1
    assert broken.lines
    missing = await async_decode(FFMPEG, tmp_path / "nothing.mp4")
    assert missing.failed


@needs_ffmpeg
async def test_a_camera_a_little_faster_than_its_rate_decodes_clean(
    tmp_path: Path,
) -> None:
    """Two frames rounded to one tick of the null output are not an error."""
    assert FFMPEG is not None
    path = make_fast_video(tmp_path / "fast.mp4", 30)
    # ffmpeg 6.1 says "non monotonically increasing dts" here, as the Duo 3's
    # sub made it say (the owner's first run): whatever it says comes from
    # the output side.
    said = null_decode_log(path).splitlines()
    assert all(integrity._OUTPUT.match(line) for line in said), said
    decoded = await async_decode(FFMPEG, path)
    assert decoded.failed is None
    assert decoded.frames == 600
    assert decoded.errors == 0
    assert decoded.lines == []


@needs_ffmpeg
async def test_a_strip_stacks_the_live_frame_above_the_recordings(
    tmp_path: Path,
) -> None:
    assert FFMPEG is not None
    live = make_video(tmp_path / "live.mp4", 3)
    ref = make_video(tmp_path / "ref.mp4", 6, offset=40.0)
    alone = await async_strip(FFMPEG, (live, 1.0), None, width=320)
    assert alone[:2] == b"\xff\xd8"
    assert jpeg_size(alone) == (320, 180)
    stacked = await async_strip(FFMPEG, (live, 1.0), (ref, 2.5), width=320)
    assert jpeg_size(stacked) == (320, 360)


class FakeResponse:
    """go2rtc's stream.mp4 answer: a file's bytes in chunks."""

    def __init__(self, data: bytes) -> None:
        self.status = 200
        self.content = self
        self._data = data

    async def iter_chunked(self, size: int) -> AsyncIterator[bytes]:
        for pos in range(0, len(self._data), size):
            await asyncio.sleep(0)
            yield self._data[pos : pos + size]


class FakeServer:
    """go2rtc: every stream sends ``data``; those in ``hang`` send nothing, ever.

    A stream in ``gate`` answers once its event is set.
    """

    def __init__(
        self,
        data: bytes,
        hang: frozenset[str] = frozenset(),
        gate: dict[str, asyncio.Event] | None = None,
    ) -> None:
        self.data = data
        self.hang = hang
        self.gate = gate or {}
        self.asked: list[list[tuple[str, str]]] = []

    @contextlib.asynccontextmanager
    async def request(
        self, method: str, path: str, params: list[tuple[str, str]], timeout: Any
    ) -> AsyncIterator[FakeResponse]:
        assert (method, path) == ("GET", "/api/stream.mp4")
        self.asked.append(params)
        if params[0][1] in self.hang:
            await asyncio.Event().wait()
        if (gate := self.gate.get(params[0][1])) is not None:
            await gate.wait()
        yield FakeResponse(self.data)


class FakeRegistry:
    """Holds any stream; those in ``refuse`` have no free slot."""

    def __init__(self, refuse: frozenset[str] = frozenset()) -> None:
        self.held: list[str] = []
        self.released = 0
        self.refuse = refuse

    async def async_hold(self, stream: Any) -> Any:
        if stream.name in self.refuse:
            raise LiveError("every stream slot of this host is in use")
        self.held.append(stream.name)
        hold = MagicMock()

        def release() -> None:
            self.released += 1

        hold.release = release
        return hold


class FakeCut:
    """A cut paused at its span's end (the recording goes on past it)."""

    def __init__(self, at_ms: float, written: int) -> None:
        self.running = True
        self.paused = True
        self.complete = False
        self.error: str | None = None
        self.start_ms: float | None = at_ms
        self.written = written
        self.changed = asyncio.Condition()


class FakeBaichuan:
    """Phase 5's cut: writes the recording's minutes (a video with its times)."""

    enabled = True

    def __init__(self, seconds: int = 9) -> None:
        self.seconds = seconds
        self.asked: dict[str, Any] = {}
        self.stopped = 0

    def usable(self, entry_id: str) -> bool:
        return True

    async def async_start(self, **kwargs: Any) -> FakeCut:
        self.asked = kwargs
        path: Path = kwargs["path"]
        path.parent.mkdir(parents=True, exist_ok=True)
        make_video(path, self.seconds, offset=kwargs["at_ms"] / 1000)
        return FakeCut(kwargs["at_ms"], len(path.read_bytes()))  # noqa: ASYNC240

    async def async_stop(self, cut: Any) -> None:
        """As the real stop: a cut still running is cancelled, marked "stopped"."""
        self.stopped += 1
        task = getattr(cut, "task", None)
        if task is not None:
            if not task.done():
                task.cancel()
                with contextlib.suppress(asyncio.CancelledError):
                    await task
                cut.error = cut.error or "stopped"
        elif cut.running:
            cut.running = False
            cut.error = cut.error or "stopped"


class EndingCut:
    """A cut that reaches its recording's end, in the real cut's order.

    Its last write wakes the waiters, then it is marked complete, then its
    file is closed and the waiters woken once more, and only then is its task
    done (``BaichuanSource._pump`` and ``_run``).
    """

    def __init__(self, at_ms: float, written: int) -> None:
        self.paused = False
        self.complete = False
        self.error: str | None = None
        self.start_ms: float | None = at_ms
        self.written = written
        self.changed = asyncio.Condition()
        self.task = asyncio.ensure_future(self._run())

    @property
    def running(self) -> bool:
        return not self.task.done()

    async def _run(self) -> None:
        await asyncio.sleep(0.05)
        async with self.changed:
            self.changed.notify_all()
        self.complete = True

        async def close() -> None:
            await asyncio.sleep(0)
            async with self.changed:
                self.changed.notify_all()

        await asyncio.shield(asyncio.ensure_future(close()))


class EndingBaichuan(FakeBaichuan):
    """Cuts that end with their recording (a motion clip inside the minutes)."""

    async def async_start(self, **kwargs: Any) -> Any:
        self.asked = kwargs
        path: Path = kwargs["path"]
        path.parent.mkdir(parents=True, exist_ok=True)
        make_video(path, self.seconds, offset=kwargs["at_ms"] / 1000)
        return EndingCut(kwargs["at_ms"], len(path.read_bytes()))  # noqa: ASYNC240


class FakeTimeline:
    def __init__(self, segment: Segment) -> None:
        self.segment = segment
        self.asked: list[tuple[str, str]] = []

    async def async_day(
        self, source: PlaybackSource, day: Any, stream: str = "sub"
    ) -> tuple[Day, dict[str, Any]]:
        self.asked.append((source.key, stream))
        return Day(day.isoformat(), 0, 0, [self.segment]), {}


PLAYBACK = PlaybackSource(camera_id="cam1", name="Duo 3", entry_id="nvr", channel=0)


@needs_ffmpeg
async def test_the_check_compares_the_live_picture_with_the_recording(
    hass: HomeAssistant, tmp_path: Path
) -> None:
    """Recorded through go2rtc, cut from the recorder, decoded, framed, deleted."""
    assert FFMPEG is not None
    live = make_video(tmp_path / "source.mp4", 3).read_bytes()
    server = FakeServer(live)
    registry = FakeRegistry()
    baichuan = FakeBaichuan()
    now_ms = int(time.time() * 1000)
    timeline = FakeTimeline(Segment(now_ms - 600_000, now_ms + 600_000, "f", 1, []))
    progress: list[str] = []
    work = tmp_path / "integrity"
    host = MagicMock()
    host.timezone.return_value = None

    async def get_server() -> Any:
        return server

    check = IntegrityCheck(
        hass,
        registry=registry,  # type: ignore[arg-type]
        server=get_server,
        timeline=timeline,  # type: ignore[arg-type]
        baichuan=baichuan,  # type: ignore[arg-type]
        ffmpeg=FFMPEG,
        directory=work,
        source=SOURCE,
        stream="sub",
        minutes=1,
        progress=progress.append,
        reference_wait_s=0,
    )
    with (
        patch.object(devices, "async_playback_source", return_value=PLAYBACK),
        patch.object(integrity, "async_get_host", return_value=host),
    ):
        report = await check.async_run()
    # Read as a viewer would, held, then let go.
    assert server.asked == [[("src", "rv_" + SOURCE.key + "_sub"), ("video", "")]]
    assert registry.held == [f"rv_{SOURCE.key}_sub"]
    assert registry.released == 1
    assert report["protocol"] == LiveProtocol.RTSP.value
    assert report["live"]["frames"] == 30
    # The test's stream ends before the minute: said.
    assert report["live"]["error"] == "the stream ended"
    assert report["live"]["decoded"]["errors"] == 0
    # The recording's same minutes, cut from a little before them.
    assert timeline.asked == [(PLAYBACK.key, "sub")]
    assert baichuan.asked["stream"] == "sub"
    assert baichuan.asked["at_ms"] > 590_000
    assert baichuan.stopped == 1
    assert report["reference"]["decoded"]["errors"] == 0
    assert report["reference"]["why_none"] is None
    strips = report["strips"]
    assert len(strips) == integrity.STRIPS
    assert all(s["with_reference"] for s in strips)
    assert strips[0]["image"].startswith("data:image/jpeg;base64,")
    assert "look at the frames" in report["verdict"]
    assert progress[0].startswith("recording 1.0 min of the live picture (RTSP)")
    # Nothing is left on disk.
    assert not list(work.iterdir())


@needs_ffmpeg
async def test_a_camera_that_records_nowhere_is_checked_alone(
    hass: HomeAssistant, tmp_path: Path
) -> None:
    """No recording to compare with: the live picture's frames alone, and why."""
    assert FFMPEG is not None
    server = FakeServer(make_video(tmp_path / "source.mp4", 3).read_bytes())

    async def get_server() -> Any:
        return server

    check = IntegrityCheck(
        hass,
        registry=FakeRegistry(),  # type: ignore[arg-type]
        server=get_server,
        timeline=MagicMock(),
        baichuan=None,
        ffmpeg=FFMPEG,
        directory=tmp_path / "integrity",
        source=SOURCE,
        stream="ext",
        reference_wait_s=0,
    )
    with patch.object(
        devices, "async_playback_source", side_effect=devices.NoPlaybackError("cam1")
    ):
        report = await check.async_run()
    assert report["reference"]["stream"] == "main"
    assert "records nowhere" in report["reference"]["why_none"]
    assert report["reference"]["decoded"] is None
    assert len(report["strips"]) == integrity.STRIPS
    assert not any(s["with_reference"] for s in report["strips"])
    # ext is read over HTTP-FLV.
    assert report["protocol"] == LiveProtocol.FLV.value


@needs_ffmpeg
async def test_a_camera_that_recorded_none_of_the_minutes_says_so(
    hass: HomeAssistant, tmp_path: Path
) -> None:
    """A camera that records on motion, still during the check: no reference."""
    assert FFMPEG is not None
    server = FakeServer(make_video(tmp_path / "source.mp4", 3).read_bytes())
    now_ms = int(time.time() * 1000)
    # Its last recording ended ten minutes before.
    timeline = FakeTimeline(Segment(now_ms - 900_000, now_ms - 600_000, "m", 1, []))
    baichuan = FakeBaichuan()
    host = MagicMock()
    host.timezone.return_value = None

    async def get_server() -> Any:
        return server

    check = IntegrityCheck(
        hass,
        registry=FakeRegistry(),  # type: ignore[arg-type]
        server=get_server,
        timeline=timeline,  # type: ignore[arg-type]
        baichuan=baichuan,  # type: ignore[arg-type]
        ffmpeg=FFMPEG,
        directory=tmp_path / "integrity",
        source=SOURCE,
        stream="sub",
        reference_wait_s=0,
    )
    with (
        patch.object(devices, "async_playback_source", return_value=PLAYBACK),
        patch.object(integrity, "async_get_host", return_value=host),
        patch.object(integrity, "REFERENCE_RETRY_S", 0),
    ):
        report = await check.async_run()
    # Searched again, then said why.
    assert len(timeline.asked) == integrity.REFERENCE_TRIES
    assert baichuan.asked == {}
    why = report["reference"]["why_none"]
    assert why.startswith("the recorder recorded none of those minutes (sub)")
    assert "records on motion" in why
    assert not any(s["with_reference"] for s in report["strips"])


@needs_ffmpeg
async def test_a_motion_recording_is_cut_where_it_covers_the_minutes(
    hass: HomeAssistant, tmp_path: Path
) -> None:
    """A clip 20 s into a minute's check: cut from its start, up to the minute's end."""
    start = time.time()
    start_ms = int(start * 1000)
    clip = Segment(start_ms + 20_000, start_ms + 35_000, "m", 1, [])
    timeline = FakeTimeline(clip)
    baichuan = FakeBaichuan(seconds=3)
    host = MagicMock()
    host.timezone.return_value = None
    check = IntegrityCheck(
        hass,
        registry=FakeRegistry(),  # type: ignore[arg-type]
        server=MagicMock(),
        timeline=timeline,  # type: ignore[arg-type]
        baichuan=baichuan,  # type: ignore[arg-type]
        ffmpeg="ffmpeg",
        directory=tmp_path,
        source=SOURCE,
        stream="sub",
        reference_wait_s=0,
    )
    capture = integrity.Capture(tmp_path / "live.mp4", first_frame=start, seconds=60.0)
    with (
        patch.object(devices, "async_playback_source", return_value=PLAYBACK),
        patch.object(integrity, "async_get_host", return_value=host),
        patch.object(integrity, "REFERENCE_RETRY_S", 0),
    ):
        reference = await check._reference(capture, tmp_path / "recording.mp4")
    # Searched again for one covering them all, then the clip was cut.
    assert len(timeline.asked) == integrity.REFERENCE_TRIES
    assert reference.why_none is None
    # From 3 s before the clip's part of the minutes (its start)...
    assert baichuan.asked["at_ms"] == 0
    assert baichuan.asked["start_ms"] == clip.start
    # ...to the minutes' end (the cut ends with the clip).
    assert baichuan.asked["span_ms"] == 40_000 + 2 * integrity.CUT_LEAD_MS
    assert reference.start == pytest.approx(clip.start / 1000)


async def test_a_cut_that_reaches_the_recordings_end_is_not_waited_out(
    hass: HomeAssistant, tmp_path: Path
) -> None:
    """Its task ends just after its last wake-up: the check sees it complete.

    The owner's second run waited the 300 s out on Back Yard's motion clip.
    """
    start = time.time()
    start_ms = int(start * 1000)
    clip = Segment(start_ms - 5_000, start_ms + 20_000, "m", 1, [])
    baichuan = EndingBaichuan(seconds=3)
    host = MagicMock()
    host.timezone.return_value = None
    check = IntegrityCheck(
        hass,
        registry=FakeRegistry(),  # type: ignore[arg-type]
        server=MagicMock(),
        timeline=FakeTimeline(clip),  # type: ignore[arg-type]
        baichuan=baichuan,  # type: ignore[arg-type]
        ffmpeg="ffmpeg",
        directory=tmp_path,
        source=SOURCE,
        stream="sub",
        reference_wait_s=0,
    )
    capture = integrity.Capture(tmp_path / "live.mp4", first_frame=start, seconds=60.0)
    began = time.monotonic()
    with (
        patch.object(devices, "async_playback_source", return_value=PLAYBACK),
        patch.object(integrity, "async_get_host", return_value=host),
        patch.object(integrity, "REFERENCE_RETRY_S", 0),
        patch.object(integrity, "CUT_TIMEOUT", 10),
    ):
        reference = await check._reference(capture, tmp_path / "recording.mp4")
    assert reference.why_none is None
    assert reference.path is not None
    assert time.monotonic() - began < 5
    assert baichuan.stopped == 1


class FailingBaichuan(FakeBaichuan):
    """A cut the device gave up on: its own reason, before any stop."""

    async def async_start(self, **kwargs: Any) -> FakeCut:
        self.asked = kwargs
        cut = FakeCut(kwargs["at_ms"], 0)
        cut.paused = False
        cut.running = False
        cut.error = "nothing from the device for 15 s"
        return cut


async def test_a_cut_that_failed_says_its_own_reason(
    hass: HomeAssistant, tmp_path: Path
) -> None:
    start = time.time()
    start_ms = int(start * 1000)
    baichuan = FailingBaichuan()
    host = MagicMock()
    host.timezone.return_value = None
    check = IntegrityCheck(
        hass,
        registry=FakeRegistry(),  # type: ignore[arg-type]
        server=MagicMock(),
        timeline=FakeTimeline(  # type: ignore[arg-type]
            Segment(start_ms - 600_000, start_ms + 600_000, "c", 1, [])
        ),
        baichuan=baichuan,  # type: ignore[arg-type]
        ffmpeg="ffmpeg",
        directory=tmp_path,
        source=SOURCE,
        stream="main",
        reference_wait_s=0,
    )
    capture = integrity.Capture(tmp_path / "live.mp4", first_frame=start, seconds=60.0)
    with (
        patch.object(devices, "async_playback_source", return_value=PLAYBACK),
        patch.object(integrity, "async_get_host", return_value=host),
    ):
        reference = await check._reference(capture, tmp_path / "recording.mp4")
    assert reference.path is None
    assert reference.why_none == (
        "the recording's cut failed: nothing from the device for 15 s (0 kB cut)"
    )
    assert baichuan.stopped == 1


async def test_a_stream_that_sends_nothing_fails_the_check(
    hass: HomeAssistant, tmp_path: Path
) -> None:
    server = FakeServer(b"")
    registry = FakeRegistry()

    async def get_server() -> Any:
        return server

    check = IntegrityCheck(
        hass,
        registry=registry,  # type: ignore[arg-type]
        server=get_server,
        timeline=MagicMock(),
        baichuan=None,
        ffmpeg="ffmpeg",
        directory=tmp_path / "integrity",
        source=SOURCE,
        stream="sub",
        reference_wait_s=0,
    )
    with pytest.raises(integrity.IntegrityError, match="sent no frame"):
        await check.async_run()
    assert registry.released == 1


RTSP_NAME = f"rv_{SOURCE.key}_sub"
FLV_NAME = f"rv_{SOURCE.key}_sub_flv"


def flv_check(
    hass: HomeAssistant,
    tmp_path: Path,
    server: FakeServer,
    registry: FakeRegistry,
    *,
    stream: str = "sub",
    ffmpeg: str = "ffmpeg",
    progress: list[str] | None = None,
) -> IntegrityCheck:
    """A check of ``stream`` against the same stream over HTTP-FLV."""

    async def get_server() -> Any:
        return server

    return IntegrityCheck(
        hass,
        registry=registry,  # type: ignore[arg-type]
        server=get_server,
        timeline=MagicMock(),
        baichuan=None,
        ffmpeg=ffmpeg,
        directory=tmp_path / "integrity",
        source=SOURCE,
        stream=stream,
        minutes=1,
        progress=progress.append if progress is not None else None,
        reference_wait_s=0,
        against="flv",
    )


def flv_host(protocols: frozenset[LiveProtocol] = frozenset(LiveProtocol)) -> Any:
    host = MagicMock()
    host.live_protocols.return_value = protocols
    return host


@needs_ffmpeg
async def test_the_check_compares_rtsp_with_http_flv(
    hass: HomeAssistant, tmp_path: Path
) -> None:
    """The stream read over both at once: no recording needed, nothing left."""
    assert FFMPEG is not None
    server = FakeServer(make_video(tmp_path / "source.mp4", 3).read_bytes())
    registry = FakeRegistry()
    progress: list[str] = []
    check = flv_check(
        hass, tmp_path, server, registry, ffmpeg=FFMPEG, progress=progress
    )
    with patch.object(integrity, "async_get_host", return_value=flv_host()):
        report = await check.async_run()
    # Each its own go2rtc stream, held, then let go.
    assert sorted(registry.held) == [RTSP_NAME, FLV_NAME]
    assert registry.released == 2
    assert sorted(params[0][1] for params in server.asked) == [RTSP_NAME, FLV_NAME]
    assert progress[0] == (
        "recording 1.0 min of the live picture over RTSP and HTTP-FLV at once"
    )
    assert report["against"] == "flv"
    assert report["protocol"] == LiveProtocol.RTSP.value
    reference = report["reference"]
    assert reference["stream"] == "sub"
    assert reference["why_none"] is None
    assert reference["capture"]["frames"] == 30
    assert reference["decoded"]["errors"] == 0
    assert reference["error_at"] == []
    assert report["live"]["error_at"] == []
    assert len(report["strips"]) == integrity.STRIPS
    assert all(s["with_reference"] for s in report["strips"])
    assert "over either" in report["verdict"]
    assert not list((tmp_path / "integrity").iterdir())


@needs_ffmpeg
async def test_http_flv_that_cannot_be_read_leaves_rtsp_alone(
    hass: HomeAssistant, tmp_path: Path
) -> None:
    """No slot for the second reading: RTSP is checked alone, and why said."""
    assert FFMPEG is not None
    server = FakeServer(make_video(tmp_path / "source.mp4", 3).read_bytes())
    registry = FakeRegistry(refuse=frozenset({FLV_NAME}))
    check = flv_check(hass, tmp_path, server, registry, ffmpeg=FFMPEG)
    with patch.object(integrity, "async_get_host", return_value=flv_host()):
        report = await check.async_run()
    assert registry.held == [RTSP_NAME]
    assert registry.released == 1
    reference = report["reference"]
    assert reference["why_none"] == (
        "no frame came (every stream slot of this host is in use)"
    )
    assert reference["decoded"] is None
    assert reference["capture"]["frames"] == 0
    assert not any(s["with_reference"] for s in report["strips"])
    assert "HTTP-FLV could not be compared" in report["verdict"]


async def test_rtsp_that_sends_nothing_stops_the_http_flv_reading(
    hass: HomeAssistant, tmp_path: Path
) -> None:
    """The check fails at once, and the other reading lets its slot go."""
    registry = FakeRegistry()
    flv_held = asyncio.Event()
    hold = registry.async_hold

    async def hold_and_tell(stream: Any) -> Any:
        held = await hold(stream)
        if stream.name == FLV_NAME:
            flv_held.set()
        return held

    # RTSP ends once HTTP-FLV holds its stream (whichever task the loop runs
    # first), so the reading stopped is one that holds a slot.
    server = FakeServer(b"", hang=frozenset({FLV_NAME}), gate={RTSP_NAME: flv_held})
    check = flv_check(hass, tmp_path, server, registry)
    with (
        patch.object(registry, "async_hold", hold_and_tell),
        patch.object(integrity, "async_get_host", return_value=flv_host()),
        pytest.raises(integrity.IntegrityError, match="sent no frame"),
    ):
        await check.async_run()
    assert sorted(registry.held) == [RTSP_NAME, FLV_NAME]
    assert registry.released == 2


async def test_what_cannot_be_compared_with_http_flv(
    hass: HomeAssistant, tmp_path: Path
) -> None:
    """ext is read over HTTP-FLV already; a connection may serve none."""
    registry = FakeRegistry()
    server = FakeServer(b"")
    with pytest.raises(integrity.IntegrityError, match="HTTP-FLV already"):
        await flv_check(hass, tmp_path, server, registry, stream="ext").async_run()
    with (
        patch.object(
            integrity,
            "async_get_host",
            return_value=flv_host(frozenset({LiveProtocol.RTSP})),
        ),
        pytest.raises(integrity.IntegrityError, match="serves no HTTP-FLV"),
    ):
        await flv_check(hass, tmp_path, server, registry).async_run()
    assert registry.held == []


async def test_only_administrators_check_the_picture(
    hass: HomeAssistant,
    hass_ws_client: WebSocketGenerator,
    hass_admin_user: MockUser,
    loaded_viewer: MockConfigEntry,
) -> None:
    hass_admin_user.groups = []
    client = await hass_ws_client(hass)
    await client.send_json_auto_id(
        {"type": "reolink_viewer/live/integrity", "connection_id": "x", "stream": "sub"}
    )
    reply = await client.receive_json()
    assert reply["error"]["code"] == "unauthorized"


async def test_the_check_runs_as_a_subscription(
    hass: HomeAssistant,
    hass_ws_client: WebSocketGenerator,
    loaded_viewer: MockConfigEntry,
) -> None:
    """Progress, then the report; an unknown camera is refused."""
    client = await hass_ws_client(hass)
    await client.send_json_auto_id(
        {"type": "reolink_viewer/live/integrity", "connection_id": "x", "stream": "sub"}
    )
    assert (await client.receive_json())["error"]["code"] == "not_found"

    against: list[str] = []

    async def run(self: IntegrityCheck) -> dict[str, Any]:
        against.append(self._against)
        self._progress("recording 3 min of the live picture (RTSP)")
        return {"verdict": "no decoder errors live"}

    with (
        patch.object(devices, "async_live_source", return_value=SOURCE),
        patch.object(IntegrityCheck, "async_run", run),
    ):
        await client.send_json_auto_id(
            {
                "type": "reolink_viewer/live/integrity",
                "connection_id": "nvr1",
                "stream": "sub",
                "minutes": 3,
            }
        )
        assert (await client.receive_json())["success"] is True
        progress = await client.receive_json()
        assert progress["event"] == {
            "type": "progress",
            "message": "recording 3 min of the live picture (RTSP)",
        }
        result = await client.receive_json()
    assert result["event"] == {
        "type": "result",
        "report": {"verdict": "no decoder errors live"},
    }
    # Against the recording unless asked otherwise.
    assert against == ["recording"]
    with (
        patch.object(devices, "async_live_source", return_value=SOURCE),
        patch.object(IntegrityCheck, "async_run", run),
    ):
        await client.send_json_auto_id(
            {
                "type": "reolink_viewer/live/integrity",
                "connection_id": "nvr1",
                "stream": "sub",
                "against": "flv",
            }
        )
        assert (await client.receive_json())["success"] is True
        await client.receive_json()  # progress
        await client.receive_json()  # result
    assert against == ["recording", "flv"]
    await client.send_json_auto_id(
        {
            "type": "reolink_viewer/live/integrity",
            "connection_id": "nvr1",
            "stream": "sub",
            "against": "rtmp",
        }
    )
    assert (await client.receive_json())["error"]["code"] == "invalid_format"
    # Minutes outside 1-10 are refused.
    await client.send_json_auto_id(
        {
            "type": "reolink_viewer/live/integrity",
            "connection_id": "nvr1",
            "stream": "sub",
            "minutes": 30,
        }
    )
    assert (await client.receive_json())["error"]["code"] == "invalid_format"
