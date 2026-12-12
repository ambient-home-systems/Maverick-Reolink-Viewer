"""Tests for the MP4 box reader."""

from pathlib import Path
import shutil
import struct
import subprocess

import pytest

from custom_components.reolink_viewer.mp4 import (
    BoxScanner,
    Mp4ReadError,
    async_layout,
    codec_string,
    parse_box_header,
    parse_mvhd,
    parse_stsd,
    walk_boxes,
)

from .mp4_fixtures import (
    AVCC,
    ESDS,
    FTYP,
    HVCC,
    audio_entry,
    box,
    fragmented_file,
    mp4_file,
    mvhd,
    visual_entry,
)

FFMPEG = shutil.which("ffmpeg")
needs_ffmpeg = pytest.mark.skipif(FFMPEG is None, reason="ffmpeg not installed")


class MemoryReader:
    """Reads from bytes in memory, counting calls."""

    def __init__(self, data: bytes) -> None:
        self.data = data
        self.calls = 0

    async def read(self, offset: int, length: int) -> bytes:
        self.calls += 1
        return self.data[offset : offset + length]


def test_parse_box_header() -> None:
    """Normal, 64-bit and to-end sizes; garbage is rejected."""
    header = parse_box_header(box("ftyp", b"isom"), 10)
    assert header is not None
    assert (header.type, header.offset, header.size, header.header) == (
        "ftyp",
        10,
        12,
        8,
    )
    assert header.end == 22
    assert header.payload == 18
    large = struct.pack(">I4sQ", 1, b"mdat", 1 << 33)
    parsed = parse_box_header(large, 0)
    assert parsed is not None
    assert (parsed.size, parsed.header) == (1 << 33, 16)
    to_end = parse_box_header(struct.pack(">I4s", 0, b"mdat"), 0)
    assert to_end is not None
    assert to_end.size is None
    assert to_end.end is None
    assert parse_box_header(b"\0\0", 0) is None
    assert parse_box_header(struct.pack(">I4s", 1, b"mdat"), 0) is None
    assert parse_box_header(struct.pack(">I4s", 4, b"mdat"), 0) is None
    assert parse_box_header(struct.pack(">I4s", 16, b"\x00\x01ab"), 0) is None


def test_parse_mvhd() -> None:
    """Version 0 and 1 durations; a zero timescale gives None."""
    assert parse_mvhd(mvhd(61.5)[8:]) == 61.5
    assert parse_mvhd(mvhd(3600, timescale=90000, version=1)[8:]) == 3600
    assert parse_mvhd(mvhd(10, timescale=0)[8:]) is None
    assert parse_mvhd(b"\0" * 10) is None
    assert parse_mvhd(b"\x01" + b"\0" * 25) is None


def test_parse_stsd_short() -> None:
    """Truncated stsd payloads give nothing."""
    assert parse_stsd(b"\0" * 8) == (None, None, None)
    assert parse_stsd(b"\0" * 8 + b"\0" * 8) == (None, None, None)


async def test_layout_moov_first() -> None:
    """A fast-start file: moov before mdat, tracks and duration read."""
    data = mp4_file(moov_first=True)
    layout = await async_layout(MemoryReader(data).read, len(data))
    assert layout.top_level == ["ftyp", "moov", "mdat"]
    assert layout.moov_before_mdat is True
    assert layout.fragmented is False
    assert layout.duration_s == 60
    assert layout.error is None
    result = layout.as_dict()
    assert result["tracks"] == [
        {
            "handler": "vide",
            "sample_entry": "hvc1",
            "width": 3840,
            "height": 2160,
            "codec": "hvc1.1.6.L153.B0",
        },
        {"handler": "soun", "sample_entry": "mp4a", "codec": "mp4a.40.2"},
    ]


class LimitedReader(MemoryReader):
    """Reads the first ``prefix`` bytes freely; past them, at most ``budget`` reads."""

    def __init__(self, data: bytes, prefix: int, budget: int | None) -> None:
        super().__init__(data)
        self.prefix = prefix
        self.budget = budget

    async def read(self, offset: int, length: int) -> bytes:
        if offset + length <= self.prefix:
            return self.data[offset : offset + length]
        if self.budget is None:
            raise Mp4ReadError("byte range not available")
        if self.calls >= self.budget:
            raise Mp4ReadError("read budget spent")
        return await super().read(offset, length)


async def test_layout_moov_last_needs_ranges() -> None:
    """With moov at the end, a prefix alone is not enough; ranges are."""
    data = mp4_file(moov_first=False)
    no_range = LimitedReader(data, 65536, None)
    layout = await async_layout(no_range.read, len(data))
    # The boxes found before the read failed are kept.
    assert layout.error == "after 2 boxes: byte range not available"
    assert layout.top_level == ["ftyp", "mdat"]
    assert layout.moov_before_mdat is False

    with_range = LimitedReader(data, 65536, 32)
    layout = await async_layout(with_range.read, len(data))
    assert layout.top_level == ["ftyp", "mdat", "moov"]
    assert layout.moov_before_mdat is False
    assert layout.mdat_offset == len(FTYP)
    assert layout.duration_s == 60
    assert 0 < with_range.calls <= 32


async def test_layout_read_budget() -> None:
    """A read that fails part way is reported with the box it was reading."""
    data = mp4_file(moov_first=False)
    reader = LimitedReader(data, 0, 3)
    layout = await async_layout(reader.read, len(data))
    assert layout.error == "moov: read budget spent"
    assert layout.top_level == ["ftyp", "mdat", "moov"]


async def test_layout_fragmented() -> None:
    """mvex in moov and moof boxes mark a fragmented file."""
    data = fragmented_file(3)
    layout = await async_layout(MemoryReader(data).read, len(data))
    assert layout.fragmented is True
    assert layout.top_level.count("moof") == 3
    truncated = await async_layout(MemoryReader(data).read, len(data), max_boxes=3)
    assert truncated.truncated is True


async def test_layout_without_moov() -> None:
    """No moov: an error, unless the walk was cut short."""
    data = FTYP + box("moof", b"") + box("mdat", bytes(100))
    layout = await async_layout(MemoryReader(data).read, None)
    assert layout.error == "no moov box found"
    assert layout.fragmented is True
    assert layout.mdat_size == 108


async def test_walk_stops_on_garbage_and_open_box() -> None:
    """Walking stops at an unparseable header or a to-end box."""
    data = FTYP + b"\0\0\0\0\0\0"
    boxes, truncated = await walk_boxes(MemoryReader(data).read, 0, None, 10)
    assert [b.type for b in boxes] == ["ftyp"]
    assert truncated is False
    data = FTYP + struct.pack(">I4s", 0, b"mdat") + bytes(50)
    boxes, _ = await walk_boxes(MemoryReader(data).read, 0, None, 10)
    assert [b.type for b in boxes] == ["ftyp", "mdat"]


def _ffmpeg_mp4(tmp_path: Path, name: str, *extra: str) -> bytes:
    assert FFMPEG is not None
    path = tmp_path / name
    subprocess.run(
        [
            FFMPEG,
            "-hide_banner",
            "-loglevel",
            "error",
            "-f",
            "lavfi",
            "-i",
            "testsrc=size=320x240:rate=10",
            "-t",
            "2",
            "-c:v",
            "libx264",
            *extra,
            str(path),
        ],
        check=True,
        timeout=60,
    )
    return path.read_bytes()


@needs_ffmpeg
@pytest.mark.parametrize(
    ("extra", "moov_first", "fragmented"),
    [
        ((), False, False),
        (("-movflags", "+faststart"), True, False),
        (("-movflags", "frag_keyframe+empty_moov+default_base_moof"), True, True),
    ],
)
async def test_layout_of_ffmpeg_files(
    tmp_path: Path, extra: tuple[str, ...], moov_first: bool, fragmented: bool
) -> None:
    """Real files written by ffmpeg are described correctly."""
    data = _ffmpeg_mp4(tmp_path, "out.mp4", *extra)
    layout = await async_layout(MemoryReader(data).read, len(data))
    assert layout.error is None
    assert layout.fragmented is fragmented
    assert layout.moov_before_mdat is moov_first
    assert layout.tracks[0].handler == "vide"
    assert layout.tracks[0].sample_entry == "avc1"
    assert (layout.tracks[0].width, layout.tracks[0].height) == (320, 240)
    if not fragmented:
        assert layout.duration_s == pytest.approx(2, abs=0.2)


def _scan(data: bytes, chunk: int, max_boxes: int = 64) -> BoxScanner:
    scanner = BoxScanner(max_boxes)
    for i in range(0, len(data), chunk):
        scanner.feed(data[i : i + chunk])
    scanner.finish()
    return scanner


@pytest.mark.parametrize("chunk", [1, 7, 16, 1000, 65536, 10_000_000])
async def test_scanner_follows_the_stream(chunk: int) -> None:
    """Box headers split across chunks are handled; moov is captured."""
    data = mp4_file(moov_first=False, mdat_bytes=200_000)
    scanner = _scan(data, chunk)
    assert [b.type for b in scanner.boxes] == ["ftyp", "mdat", "moov"]
    assert scanner.bytes_seen == len(data)
    layout = await scanner.async_layout()
    assert layout.error is None
    assert layout.moov_before_mdat is False
    assert layout.duration_s == 60
    assert layout.tracks[0].sample_entry == "hvc1"
    assert layout.truncated is False


async def test_scanner_partial_stream() -> None:
    """A read that stops inside mdat knows moov comes later."""
    data = mp4_file(moov_first=False, mdat_bytes=200_000)
    scanner = BoxScanner()
    scanner.feed(data[:100_000])
    layout = await scanner.async_layout()
    assert layout.top_level == ["ftyp", "mdat"]
    assert layout.truncated is True
    assert layout.moov_before_mdat is False
    assert layout.error is None

    first = mp4_file(moov_first=True, mdat_bytes=200_000)
    scanner = BoxScanner()
    scanner.feed(first[:100_000])
    layout = await scanner.async_layout()
    assert layout.moov_before_mdat is True
    assert layout.duration_s == 60


async def test_scanner_moov_cut_short_and_limits() -> None:
    """A moov read only in part, an oversized moov, garbage and box limits."""
    data = mp4_file(moov_first=True)
    moov_end = len(FTYP) + 40
    scanner = BoxScanner()
    scanner.feed(data[:moov_end])
    layout = await scanner.async_layout()
    assert layout.error == "moov: moov not read to its end"

    huge = FTYP + struct.pack(">I4s", 32 * 1024 * 1024, b"moov") + bytes(100)
    layout = await _scan(huge, 4096).async_layout()
    assert layout.error == "moov: moov larger than the capture limit"

    garbage = FTYP + b"\0\0\0\x01\xff\xfe\xfd\xfc" + bytes(20)
    scanner = _scan(garbage, 5)
    assert scanner.error == f"unparseable box header at {len(FTYP)}"

    frag = fragmented_file(5)
    scanner = _scan(frag, 300, max_boxes=4)
    assert scanner.truncated is True
    assert len(scanner.boxes) == 4

    tail = FTYP + struct.pack(">I4s", 8, b"free")
    scanner = BoxScanner()
    scanner.feed(tail)
    scanner.finish()
    assert [b.type for b in scanner.boxes] == ["ftyp", "free"]

    to_end = FTYP + struct.pack(">I4s", 0, b"mdat") + bytes(64)
    scanner = _scan(to_end, 10)
    assert [b.type for b in scanner.boxes] == ["ftyp", "mdat"]
    assert scanner.bytes_seen == len(to_end)


def test_codec_strings() -> None:
    """RFC 6381 strings from avcC, hvcC and esds; fallbacks."""
    assert codec_string(visual_entry("avc1", 640, 360, AVCC)) == "avc1.640033"
    assert codec_string(visual_entry("hev1", 640, 360, HVCC)) == "hev1.1.6.L153.B0"
    high_tier = box(
        "hvcC", bytes([1, 0x62, 0x40, 0, 0, 0, 0x90, 0, 0, 0, 0, 0, 120]) + bytes(10)
    )
    assert codec_string(visual_entry("hvc1", 1, 1, high_tier)) == "hvc1.A2.2.H120.90"
    assert codec_string(visual_entry("avc1", 640, 360)) == "avc1"
    assert codec_string(audio_entry("mp4a", ESDS)) == "mp4a.40.2"
    he_aac = ESDS.replace(bytes([0x12, 0x10]), bytes([0x2B, 0x10]))
    assert codec_string(audio_entry("mp4a", he_aac)) == "mp4a.40.5"
    assert codec_string(audio_entry("mp4a")) == "mp4a.40.2"
    assert codec_string(box("tx3g", bytes(8))) == "tx3g"
    # VP9 and Opus (Chromium's MSE test media): vp09.<profile>.<level>.<depth>.
    vpcc = box("vpcC", bytes([1, 0, 0, 0, 0, 10, 0x80]) + bytes(5))
    assert codec_string(visual_entry("vp09", 160, 90, vpcc)) == "vp09.00.10.08"
    assert codec_string(audio_entry("Opus")) == "opus"
    assert codec_string(b"\0") is None
