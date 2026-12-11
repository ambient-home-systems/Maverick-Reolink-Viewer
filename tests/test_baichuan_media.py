"""Baichuan media blocks: reassembly, and the parameter sets the muxer reads."""

import struct

import pytest

from custom_components.reolink_viewer.baichuan_media import (
    BitReader,
    Block,
    BlockReader,
    nal_units,
    parse_h264_sps,
    parse_h265_sps,
)

# Parameter sets x264 and x265 wrote (320x240 at 10 fps with B-frames; 1920x1088).
H264_SPS = bytes.fromhex("674d400ceca0a0fd8088000003000800000300a078a14cb0")
H264_PPS = bytes.fromhex("68ce0fc8")
H265_VPS = bytes.fromhex("40010c01ffff01600000030090000003000003003c959009")
H265_SPS = bytes.fromhex(
    "42010101600000030090000003000003003ca00a080f16595912930bc05a020000030002000003001410"
)
H265_SPS_1088 = bytes.fromhex(
    "420101016000000300900000030000030078a003c0801105965654a4c2f0168080000003008000000c84"
)
H265_PPS = bytes.fromhex("4401c073c189")
# Slice NAL units, hand-made: the header, then first_mb/first_slice, the PPS
# id where there is one, and the slice type as Exp-Golomb bits.
H264_IDR_I = bytes.fromhex("65b8")  # type 5: ue(0) '1', ue(2) '011'
H264_P = bytes.fromhex("41c0")  # type 1: '1', ue(0) '1'
H264_B = bytes.fromhex("41a0")  # type 1: '1', ue(1) '010'
START = b"\x00\x00\x00\x01"


class BitWriter:
    """Writes bits and Exp-Golomb codes (to build parameter sets by hand)."""

    def __init__(self) -> None:
        self.bits = ""

    def u(self, bits: int, value: int) -> BitWriter:
        self.bits += format(value, f"0{bits}b") if bits else ""
        return self

    def ue(self, value: int) -> BitWriter:
        code = format(value + 1, "b")
        self.bits += "0" * (len(code) - 1) + code
        return self

    def se(self, value: int) -> BitWriter:
        return self.ue(2 * value - 1 if value > 0 else -2 * value)

    def bytes(self) -> bytes:
        bits = self.bits + "1"
        bits += "0" * (-len(bits) % 8)
        return int(bits, 2).to_bytes(len(bits) // 8, "big")


def annexb(*units: bytes) -> bytes:
    return b"".join(START + u for u in units)


def video(
    kind: str, payload: bytes, *, codec: str = "H264", micro: int = 0, unix: int = 0
) -> bytes:
    if kind == "key":
        header = (
            b"00dc"
            + codec.encode()
            + struct.pack("<IIII", len(payload), 8, micro, 0x12345678)
            + struct.pack("<II", unix, 0)
        )
    else:
        header = (
            b"01dc" + codec.encode() + struct.pack("<IIII", len(payload), 0, micro, 0)
        )
    return header + payload + bytes(-len(payload) % 8)


def audio(payload: bytes, magic: bytes = b"05wb") -> bytes:
    return (
        magic
        + struct.pack("<HH", len(payload), len(payload))
        + payload
        + bytes(-len(payload) % 8)
    )


def adts_frame(
    *, object_type: int = 2, rate_index: int = 8, channels: int = 1, samples: int = 30
) -> bytes:
    length = 7 + samples
    header = bytes(
        [
            0xFF,
            0xF1,
            ((object_type - 1) << 6) | (rate_index << 2) | (channels >> 2),
            ((channels & 3) << 6) | (length >> 11),
            (length >> 3) & 0xFF,
            ((length & 7) << 5) | 0x1F,
            0xFC,
        ]
    )
    return header + bytes(range(samples))


def info_block(width: int = 640, height: int = 360, fps: int = 15) -> bytes:
    return (
        b"1001"
        + struct.pack("<III", 32, width, height)
        + bytes([0, fps])
        + bytes([126, 10, 27, 5, 47, 31, 126, 10, 27, 6, 47, 31])
        + bytes(2)
    )


def blocks_of(data: bytes) -> list[Block]:
    """The blocks of a complete stream."""
    reader = BlockReader()
    return [*reader.feed(data), *reader.finish()]


def test_block_reader_reassembles_across_chunks_and_padding() -> None:
    key = annexb(H264_SPS, H264_PPS, H264_IDR_I) + bytes(5)  # 5: padding needed
    stream = info_block() + video("key", key, micro=1000, unix=1700000000)
    stream += video("frame", annexb(H264_P), micro=1100) + audio(adts_frame())
    stream += video("frame", annexb(H264_B), micro=1050)
    reader = BlockReader()
    blocks: list[Block] = []
    for at in range(0, len(stream), 7):  # boundaries fall inside every header
        blocks += reader.feed(stream[at : at + 7])
    blocks += reader.finish()
    assert [b.kind for b in blocks] == ["info", "key", "frame", "audio", "frame"]
    assert blocks[1].codec == "H264"
    assert blocks[1].micro == 1000
    assert blocks[1].unix_time == 1700000000
    assert blocks[1].unknown == 0x12345678
    assert blocks[1].payload == key
    assert blocks[2].unix_time is None
    assert blocks[3].payload == adts_frame()
    assert reader.resyncs == 0
    assert reader.skipped_bytes == 0
    # The whole stream in one go gives the same blocks, and sees the padding.
    whole = list(blocks_of(stream))
    assert [b.payload for b in whole] == [b.payload for b in blocks]
    assert whole[1].pad == -len(key) % 8 == 1


def test_block_reader_resyncs_and_skips_implausible_sizes() -> None:
    reader = BlockReader()
    good = video("frame", annexb(H264_P), micro=5)
    blocks = reader.feed(b"junk" * 3 + good)
    assert [b.kind for b in blocks] == ["frame"]
    assert reader.resyncs == 1
    assert reader.skipped_bytes == 12
    # A block ending a chunk is taken at once; its padding goes with the next.
    assert reader.pending == 2
    assert reader.feed(good) == [blocks[0]]
    assert reader.resyncs == 1
    assert reader.skipped_bytes == 12
    # An implausible frame size is stepped over rather than waited for.
    bad = b"01dc" + b"H264" + struct.pack("<IIII", 2**31, 0, 0, 0)
    blocks = reader.feed(bad + good + good)
    assert [b.kind for b in blocks] == ["frame", "frame"]
    assert reader.implausible == 1
    # Bytes without any magic are dropped but for the last three.
    reader.feed(bytes(100))
    assert reader.pending == 3
    # A block cut short at the end of the stream is dropped by finish().
    reader = BlockReader()
    assert reader.feed(good[:-10]) == []
    assert reader.finish() == []
    assert reader.pending == 0


def test_bit_reader_and_nal_units() -> None:
    r = BitReader(BitWriter().u(1, 1).ue(0).ue(2).ue(7).bytes())
    assert r.u(1) == 1
    assert r.ue() == 0
    assert r.ue() == 2
    assert r.ue() == 7
    with pytest.raises(ValueError, match="ended"):
        r.u(16)
    with pytest.raises(ValueError, match="Exp-Golomb"):
        BitReader(bytes(8)).ue()
    reader = BitReader(BitWriter().se(-3).se(2).bytes())
    assert reader.se() == -3
    assert reader.se() == 2
    assert nal_units(annexb(H264_SPS, H264_PPS) + b"\x00\x00\x01" + H264_P) == (
        "annexb",
        [H264_SPS, H264_PPS, H264_P],
    )
    sized = struct.pack(">I", len(H264_SPS)) + H264_SPS + struct.pack(">I", 2) + H264_P
    assert nal_units(sized) == ("avcc", [H264_SPS, H264_P])
    assert nal_units(b"\x00\x00\x00\x09abc") == ("unknown", [])
    assert nal_units(b"") == ("unknown", [])


def test_h264_parameter_sets() -> None:
    sps = parse_h264_sps(H264_SPS)
    assert sps["codec"] == "avc1.4D400C"
    assert (sps["width"], sps["height"]) == (320, 240)
    assert sps["max_num_ref_frames"] == 4
    assert sps["vui_fps"] == 10.0
    # A High profile SPS with scaling lists, 4:2:0, cropped 1920x1088 to 1080,
    # pic_order_cnt_type 1, interlaced, and a VUI with an aspect ratio.
    w = BitWriter().u(8, 100).u(8, 0).u(8, 41).ue(0)
    w.ue(1).ue(0).ue(0).u(1, 0).u(1, 1)  # chroma, bit depths, qpprime, matrix
    w.u(1, 1)  # the first list is present: 16 deltas of 0 (next_scale stays 8)
    for _ in range(16):
        w.se(0)
    for _ in range(7):
        w.u(1, 0)
    w.ue(0).ue(1).u(1, 0).se(0).se(0).ue(1).se(1)  # poc type 1 with one cycle entry
    w.ue(2).u(1, 0).ue(119).ue(33).u(1, 0).u(1, 1).u(1, 1)  # 120x34 MBs, fields
    w.u(1, 1).ue(0).ue(0).ue(0).ue(2)  # crop 4 lines at the bottom (2 units of 2)
    w.u(1, 1).u(1, 1).u(8, 255).u(16, 1).u(16, 1)  # VUI: extended SAR
    w.u(1, 1).u(1, 1).u(1, 1).u(3, 5).u(1, 1).u(1, 1).u(24, 0)  # overscan, signal
    w.u(1, 1).ue(0).ue(0).u(1, 1).u(32, 1000).u(32, 50000).u(1, 1)  # chroma loc, timing
    high = parse_h264_sps(b"\x67" + w.bytes())
    assert high["codec"] == "avc1.640029"
    assert (high["width"], high["height"]) == (1920, 1080)
    assert high["frame_mbs_only"] is False
    assert high["pic_order_cnt_type"] == 1
    assert high["vui_fps"] == 25.0
    assert high["vui_fixed_frame_rate"] is True
    # A 4:4:4 SPS takes the separate-colour-plane flag and 12 scaling lists.
    w = BitWriter().u(8, 244).u(8, 0).u(8, 30).ue(0).ue(3).u(1, 0).ue(0).ue(0).u(1, 0)
    w.u(1, 1)
    for _ in range(12):
        w.u(1, 0)
    w.ue(0).ue(2).ue(1).u(1, 0).ue(9).ue(9).u(1, 1).u(1, 0).u(1, 0).u(1, 0)
    assert parse_h264_sps(b"\x67" + w.bytes())["width"] == 160
    # An SPS cut short raises.
    with pytest.raises(ValueError, match="ended"):
        parse_h264_sps(H264_SPS[:6])


def test_h265_parameter_sets() -> None:
    sps = parse_h265_sps(H265_SPS)
    assert sps["codec"] == "hvc1.1.6.L60.90"
    assert (sps["width"], sps["height"]) == (320, 240)
    assert sps["log2_ctb_size"] == 5
    assert parse_h265_sps(H265_SPS_1088)["height"] == 1088
    # A Main 10, high tier SPS with sub-layers, a conformance window and 4:2:2,
    # made by hand: the profile_tier_level with two sub-layers' flags.
    w = BitWriter().u(4, 0).u(3, 2).u(1, 1)
    w.u(2, 0).u(1, 1).u(5, 2).u(32, 0x20000000).u(48, 0x900000000000).u(8, 150)
    w.u(1, 1).u(1, 0).u(1, 0).u(1, 1)  # sub-layer 0: profile; sub-layer 1: level
    for _ in range(2, 8):
        w.u(2, 0)
    w.u(88, 0).u(8, 120)
    w.ue(0).ue(2).ue(1296).ue(740).u(1, 1).ue(8).ue(0).ue(0).ue(20).ue(2).ue(2)
    w.ue(4).u(1, 0).ue(1).ue(0).ue(0).ue(1).ue(1)  # ordering info for the top layer
    main10 = parse_h265_sps(b"\x42\x01" + w.bytes())
    assert main10["codec"] == "hvc1.2.4.H150.90"
    assert main10["tier"] == "high"
    assert (main10["width"], main10["height"]) == (1280, 720)
    assert main10["bit_depth"] == 10
    assert main10["chroma_format_idc"] == 2


def test_frames_with_an_extra_header() -> None:
    """Newer cameras' frames announce an extra header before the NAL units."""
    extra = bytes(range(1, 41))  # 40 bytes, no start code in them
    payload = annexb(H264_P)

    def frame(with_extra: bool, size_includes_extra: bool = False) -> bytes:
        body = (extra if with_extra else b"") + payload
        declared = len(body) if size_includes_extra else len(payload)
        header = b"01dc" + b"H264" + struct.pack("<IIII", declared, 40, 7, 0)
        return header + body + bytes(-len(body) % 8)

    # The extra header is taken when a start code follows it.
    blocks = list(blocks_of(frame(True) * 3))
    assert [b.kind for b in blocks] == ["frame"] * 3
    assert all(b.payload == payload for b in blocks)
    assert all(len(b.header) == 24 + 40 for b in blocks)
    assert blocks[0].unix_time == 0x04030201  # bytes 24-27, as on key frames
    # A frame that announces an extra header it does not carry is read plain
    # (the reader waits for extra + size bytes before deciding, so the last
    # such frame of a stream needs the next block behind it).
    blocks = list(blocks_of(frame(False) * 2 + frame(True)))
    assert [b.payload for b in blocks] == [payload, payload, payload]
    assert [len(b.header) for b in blocks] == [24, 24, 64]
    # A resync is sampled with the bytes before it and the skipped head.
    reader = BlockReader()
    good = video("frame", annexb(H264_P))
    reader.feed(good + b"JUNKJUNKJUNK" + good)
    (resync,) = reader.resync_samples
    # The frame's two padding bytes and the junk after them.
    assert resync["skipped"] == 14
    assert resync["skipped_head"] == bytes(2).hex() + b"JUNKJUNKJUNK".hex()
    assert len(str(resync["before"])) == 32  # the 16 bytes before, as hex
