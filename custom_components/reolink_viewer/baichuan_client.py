"""A minimal Baichuan client for download cuts (read-only).

Opens its own TCP connection to a device and does what the Reolink desktop
client was seen to (docs/baichuan-playback.md §3.5): login, then a download
cut by time range (143 ``FileInfoList`` with ``startTime``/``endTime``, the
data, a 143 with status 300 at the end, 144 to close). It exists because
reolink-aio drops the message class the NVR sends its media in, so the
frames cannot be received through Home Assistant's session.

Several cuts can run on one connection at once, each on its own command and
handle byte (the channel + 1, as the client sends it). Each stream's chunks
are reassembled into media blocks as they arrive (``baichuan_media``).

Ciphers and the login hashes come from reolink-aio (``reolink_aio.baichuan.util``).
Nothing here changes a setting; the only commands sent are 1, 143, 144 and 2.
"""

import asyncio
from collections.abc import Callable
from dataclasses import dataclass, field
from datetime import datetime
import logging
import struct
import time
from xml.etree import ElementTree as ET

from Cryptodome.Cipher import AES
from reolink_aio.baichuan.util import (
    AES_IV,
    HEADER_MAGIC,
    decrypt_baichuan,
    encrypt_baichuan,
    md5_str_modern,
)

from .baichuan_media import Block, BlockReader
from .bridge import BaichuanEndpoint

_LOGGER = logging.getLogger(__name__)

MAGIC = bytes.fromhex(HEADER_MAGIC)
CLASS_REQUEST = bytes.fromhex("1464")
CLASS_LEGACY = bytes.fromhex("1465")
SHORT_CLASSES = (bytes.fromhex("1465"), bytes.fromhex("1466"))
CMD_LOGIN = 1
CMD_LOGOUT = 2
CMD_DOWNLOAD = 143
CMD_DOWNLOAD_END = 144
HOST_CHANNEL = 250
# A device ends a stream with one of these on the stream's own command.
END_STATUSES = frozenset({300, 331})
# What a decrypted XML part starts with (media decrypted by mistake does not).
XML_TEXT_STARTS = ("<?xml", "<body", "<Extension")
XML_STARTS = tuple(s.encode() for s in XML_TEXT_STARTS)

LOGIN_XML = (
    '<?xml version="1.0" encoding="UTF-8" ?>\n<body>\n<LoginUser version="1.1">\n'
    "<userName>{user}</userName>\n<password>{password}</password>\n<userVer>1</userVer>\n"
    '</LoginUser>\n<LoginNet version="1.1">\n<type>LAN</type>\n<udpPort>0</udpPort>\n'
    "</LoginNet>\n</body>\n"
)
LOGOUT_XML = (
    '<?xml version="1.0" encoding="UTF-8" ?>\n<body>\n<LoginUser version="1.1">\n'
    "<userVer>1</userVer>\n</LoginUser>\n</body>\n"
)
# The download cut, as reolink-downloader (MIT) describes it and the capture
# showed it: a FileInfoList with the channel, the stream and the time range.
DOWNLOAD_XML = (
    '<?xml version="1.0" encoding="UTF-8" ?>\n<body>\n<FileInfoList version="1.1">\n'
    "<FileInfo>\n<logicChnBitmap>{bitmap}</logicChnBitmap>\n"
    "<channelId>{channel}</channelId>\n<supportSub>{support_sub}</supportSub>\n"
    "<streamType>{stream}</streamType>\n<startTime>\n{start}</startTime>\n"
    "<endTime>\n{end}</endTime>\n</FileInfo>\n</FileInfoList>\n</body>\n"
)
TIME_XML = (
    "<year>{t.year}</year>\n<month>{t.month}</month>\n<day>{t.day}</day>\n"
    "<hour>{t.hour}</hour>\n<minute>{t.minute}</minute>\n<second>{t.second}</second>\n"
)


class BaichuanClientError(Exception):
    """A protocol or connection error."""


@dataclass(frozen=True, slots=True)
class Reply:
    """A device's answer to a request."""

    status: int
    xml: str
    binary: bytes
    at: float  # time.monotonic()

    def fields(self) -> dict[str, str]:
        """Return the leaf elements (sizes, counts, names) of the XML parts by tag."""
        found: dict[str, str] = {}
        for part in self.xml.split("<?xml"):
            root = _xml(
                part
                if not part.strip() or part.lstrip().startswith("<")
                else "<?xml" + part
            )
            if root is None:
                continue
            for el in root.iter():
                if not len(el) and el.text and el.text.strip():
                    found[el.tag] = el.text.strip()
        return found


@dataclass(slots=True)
class StreamStats:
    """What a stream delivered, as it arrives: counts, times and its analysis."""

    started: float
    first_chunk: float | None = None
    last_chunk: float | None = None
    first_key_frame: float | None = None
    first_key_time: datetime | None = None
    chunks: int = 0
    total_bytes: int = 0
    key_frames: int = 0
    frames: int = 0
    audio: int = 0
    last_key_time: datetime | None = None
    # The device's end marker on the stream's command, if it sent one.
    end_status: int | None = None
    ended_at: float | None = None
    chunks_after_end: int = 0
    # Each block as it completes (the deep-start source muxes them).
    on_block: Callable[[Block], None] | None = None
    _reader: BlockReader = field(default_factory=BlockReader)

    def feed(self, data: bytes, now: float) -> None:
        """Account a chunk and the blocks it completes (across chunk boundaries)."""
        self.chunks += 1
        self.total_bytes += len(data)
        self.last_chunk = now
        if self.first_chunk is None:
            self.first_chunk = now
        if self.ended_at is not None:
            self.chunks_after_end += 1
        for block in self._reader.feed(data):
            self._block(block, now)

    def _block(self, block: Block, now: float) -> None:
        if self.on_block is not None:
            self.on_block(block)
        if block.kind == "key":
            self.key_frames += 1
            when = block.unix_time
            stamp = (
                datetime.fromtimestamp(when)  # the device's local clock
                if when is not None and 1_500_000_000 < when < 2_100_000_000
                else None
            )
            self.last_key_time = stamp
            if self.first_key_frame is None:
                self.first_key_frame = now
                self.first_key_time = stamp
        elif block.kind == "frame":
            self.frames += 1
        elif block.kind == "audio":
            self.audio += 1

    def end(self, status: int, now: float) -> None:
        """Note the device's end marker."""
        if self.ended_at is None:
            self.end_status = status
            self.ended_at = now
            for block in self._reader.finish():
                self._block(block, now)


@dataclass(slots=True)
class _Stream:
    stats: StreamStats
    on_chunk: Callable[[StreamStats], None] | None


class BaichuanReplayClient:
    """One connection, one login, any number of streams by handle."""

    def __init__(self, endpoint: BaichuanEndpoint, *, timeout: float = 10.0) -> None:
        """Initialize (nothing is opened yet)."""
        self._endpoint = endpoint
        self._timeout = timeout
        self._reader: asyncio.StreamReader | None = None
        self._writer: asyncio.StreamWriter | None = None
        self._task: asyncio.Task[None] | None = None
        self._pending: dict[tuple[int, int], asyncio.Future[Reply]] = {}
        self._key: bytes | None = None
        self._counter = 0
        # Streams by (cmd, channel byte): what the device sends them on.
        self._streams: dict[tuple[int, int], _Stream] = {}
        self.device_type: str | None = None
        # Set once the connection is closed or lost.
        self.lost = asyncio.Event()

    # ---- connection ----

    async def connect(self) -> None:
        """Open the TCP connection and start reading."""
        async with asyncio.timeout(self._timeout):
            self._reader, self._writer = await asyncio.open_connection(
                self._endpoint.host, self._endpoint.port
            )
        self._task = asyncio.get_running_loop().create_task(self._read_loop())

    @property
    def connected(self) -> bool:
        """Return True while the connection is open and read."""
        return self._writer is not None and not self.lost.is_set()

    async def close(self) -> None:
        """Close the connection (without a logout)."""
        self.lost.set()
        if self._task is not None:
            self._task.cancel()
            self._task = None
        if self._writer is not None:
            self._writer.close()
            self._writer = None
        for future in self._pending.values():
            if not future.done():
                future.set_exception(BaichuanClientError("connection closed"))
        self._pending.clear()
        self._streams.clear()

    async def login(self) -> dict[str, float]:
        """Log in: the nonce, then the hashed user name and password."""
        began = time.monotonic()
        nonce_reply = await self._request(
            CMD_LOGIN, b"", header_class=CLASS_LEGACY, cipher="bc"
        )
        root = _xml(nonce_reply.xml)
        nonce = root.findtext(".//nonce") if root is not None else None
        if not nonce:
            raise BaichuanClientError("no nonce in the login challenge")
        self._key = md5_str_modern(f"{nonce}-{self._endpoint.password}")[0:16].encode()
        xml = LOGIN_XML.format(
            user=md5_str_modern(f"{self._endpoint.username}{nonce}"),
            password=md5_str_modern(f"{self._endpoint.password}{nonce}"),
        )
        nonce_at = time.monotonic()
        reply = await self._request(CMD_LOGIN, xml.encode(), cipher="bc")
        if reply.status != 200:
            raise BaichuanClientError(f"login refused with status {reply.status}")
        info = _xml(reply.xml)
        if info is not None:
            self.device_type = info.findtext(".//DeviceInfo/type")
        return {
            "nonce_ms": _ms(began, nonce_at),
            "login_ms": _ms(nonce_at, reply.at),
        }

    async def logout(self) -> None:
        """Log out and close."""
        try:
            if self._key is not None:
                await self._request(CMD_LOGOUT, LOGOUT_XML.encode())
        finally:
            await self.close()

    # ---- download by time range ----

    async def download(
        self,
        channel: int,
        stream: str,
        start: datetime,
        end: datetime,
        *,
        bitmap: int | None = None,
        support_sub: int = 1,
        on_chunk: Callable[[StreamStats], None] | None = None,
        on_block: Callable[[Block], None] | None = None,
    ) -> tuple[float, StreamStats, dict[str, str]]:
        """143: a cut of the recording between two times, on the stream.

        Returns the reply's latency, the stream's statistics and the reply's
        fields (``sizeL``, ``sizeH``, ``FileCount`` on the NVR). ``bitmap``
        is the ``logicChnBitmap``: the channel's bit by default.
        ``support_sub`` is sent as is: with 1 the RLN36 sent the sub stream
        whatever ``streamType`` said (5b run 1); reolink-downloader sends 0
        for the main stream.
        """
        xml = DOWNLOAD_XML.format(
            bitmap=(1 << channel) if bitmap is None else bitmap,
            channel=channel,
            support_sub=support_sub,
            stream=stream,
            start=TIME_XML.format(t=start),
            end=TIME_XML.format(t=end),
        )
        stats = self._open_stream(CMD_DOWNLOAD, channel, on_chunk)
        stats.on_block = on_block
        try:
            reply = await self._request(CMD_DOWNLOAD, xml.encode(), channel=channel)
        except BaseException:
            self._streams.pop((CMD_DOWNLOAD, channel + 1), None)
            raise
        if reply.status != 200:
            self._streams.pop((CMD_DOWNLOAD, channel + 1), None)
            raise BaichuanClientError(f"download refused with status {reply.status}")
        return _ms(stats.started, reply.at), stats, reply.fields()

    async def download_end(self, channel: int) -> tuple[float, int]:
        """144 (an empty body): end the download; returns (latency ms, status).

        Only the stream it ends is let go: a reply that comes late leaves a
        download started on the channel since alone.
        """
        key = (CMD_DOWNLOAD, channel + 1)
        ending = self._streams.get(key)
        began = time.monotonic()
        try:
            reply = await self._request(CMD_DOWNLOAD_END, b"", channel=channel)
        finally:
            if ending is not None and self._streams.get(key) is ending:
                del self._streams[key]
        return _ms(began, reply.at), reply.status

    def _open_stream(
        self, cmd: int, channel: int, on_chunk: Callable[[StreamStats], None] | None
    ) -> StreamStats:
        stats = StreamStats(started=time.monotonic())
        self._streams[(cmd, channel + 1)] = _Stream(stats, on_chunk)
        return stats

    # ---- framing ----

    async def _request(
        self,
        cmd: int,
        body: bytes,
        *,
        channel: int | None = None,
        header_class: bytes = CLASS_REQUEST,
        cipher: str = "aes",
    ) -> Reply:
        if self._writer is None:
            raise BaichuanClientError("not connected")
        ch_byte = HOST_CHANNEL if channel is None else channel + 1
        self._counter = (self._counter + 1) % 0xFFFFFF
        ident = ch_byte | (self._counter << 8)
        extension = b""
        if channel is not None:
            extension = (
                '<?xml version="1.0" encoding="UTF-8" ?>\n<Extension version="1.1">\n'
                f"<channelId>{channel}</channelId>\n</Extension>\n"
            ).encode()
        parts = [self._encrypt(p, cipher, ch_byte) for p in (extension, body) if p]
        payload = b"".join(parts)
        if header_class == CLASS_LEGACY:
            header = (
                MAGIC
                + struct.pack("<II", cmd, len(payload))
                + struct.pack("<I", ident)
                + bytes.fromhex("12dc")
                + header_class
            )
        else:
            offset = len(parts[0]) if extension else 0
            header = (
                MAGIC
                + struct.pack("<II", cmd, len(payload))
                + struct.pack("<I", ident)
                + bytes(2)
                + header_class
                + struct.pack("<I", offset)
            )
        future: asyncio.Future[Reply] = asyncio.get_running_loop().create_future()
        self._pending[(cmd, ident)] = future
        try:
            self._writer.write(header + payload)
            await self._writer.drain()
            async with asyncio.timeout(self._timeout):
                return await future
        finally:
            self._pending.pop((cmd, ident), None)

    def _encrypt(self, data: bytes, cipher: str, offset: int) -> bytes:
        if cipher == "bc":
            return encrypt_baichuan(data, offset)
        if self._key is None:
            raise BaichuanClientError("not logged in")
        return AES.new(
            key=self._key, mode=AES.MODE_CFB, iv=AES_IV, segment_size=128
        ).encrypt(data)

    def _decrypt(self, data: bytes, offset: int) -> str:
        if not data:
            return ""
        if self._key is not None:
            plain = AES.new(
                key=self._key, mode=AES.MODE_CFB, iv=AES_IV, segment_size=128
            ).decrypt(data)
            if plain.lstrip().startswith(XML_STARTS):
                return plain.decode("utf8", "replace")
        try:
            text = decrypt_baichuan(data, offset)
        except UnicodeDecodeError:
            return ""
        return text if text.lstrip().startswith(XML_TEXT_STARTS) else ""

    async def _read_loop(self) -> None:
        """Read and dispatch messages until the connection ends.

        However it ends (the device hangs up, an OSError such as no route to
        host, a callback's error, a close), the connection is lost and every
        request waiting on it fails at once.
        """
        reader = self._reader
        assert reader is not None
        reason = "closed"
        try:
            while True:
                head = await reader.readexactly(20)
                if head[:4] != MAGIC:
                    raise BaichuanClientError("lost the message boundary")
                cmd, length = struct.unpack("<II", head[4:12])
                ident = struct.unpack("<I", head[12:16])[0]
                status = struct.unpack("<H", head[16:18])[0]
                offset = 0
                if head[18:20] not in SHORT_CLASSES:
                    offset = struct.unpack("<I", await reader.readexactly(4))[0]
                if length > 64 * 1024 * 1024:
                    raise BaichuanClientError("implausible message length")
                body = await reader.readexactly(length) if length else b""
                self._dispatch(cmd, ident, status, offset, body)
        except (asyncio.IncompleteReadError, OSError, BaichuanClientError) as err:
            # OSError covers ConnectionError, ETIMEDOUT and EHOSTUNREACH.
            reason = str(err) or type(err).__name__
        except Exception as err:  # what takes the blocks failed
            reason = f"{type(err).__name__}: {err}"
            _LOGGER.debug("Baichuan read loop failed", exc_info=True)
        finally:
            self.lost.set()
            for future in self._pending.values():
                if not future.done():
                    future.set_exception(
                        BaichuanClientError(f"connection lost: {reason}")
                    )
            self._pending.clear()

    def _dispatch(
        self, cmd: int, ident: int, status: int, offset: int, body: bytes
    ) -> None:
        now = time.monotonic()
        ch_byte = ident & 0xFF
        cut = offset if 0 < offset <= len(body) else len(body)
        head, tail = body[:cut], body[cut:]
        xml = self._decrypt(head, ch_byte)
        stream = self._streams.get((cmd, ch_byte))
        future = self._pending.get((cmd, ident))
        if future is not None and not future.done():
            # After the extension: the body XML (a download's sizes), or the
            # stream's first bytes.
            body_xml = self._decrypt(tail, ch_byte) if xml and tail else ""
            if body_xml:
                xml += body_xml
            binary = tail if xml and not body_xml and "<binaryData>" in xml else b""
            if binary:
                binary = self._decrypt_media(xml, binary)
                if stream is not None:
                    stream.stats.feed(binary, now)
            future.set_result(Reply(status, xml, binary, now))
            return
        if stream is None:
            return
        if status in END_STATUSES or (not body and cmd == CMD_DOWNLOAD):
            stream.stats.end(status, now)
        else:
            media = tail if xml else body
            stream.stats.feed(self._decrypt_media(xml, media), now)
        if stream.on_chunk is not None:
            stream.on_chunk(stream.stats)

    def _decrypt_media(self, xml: str, media: bytes) -> bytes:
        """Apply the extension's encryptLen: that many leading bytes are AES."""
        root = _xml(xml)
        length = root.findtext(".//encryptLen") if root is not None else None
        if not length or not length.isdigit() or self._key is None:
            return media
        n = min(int(length), len(media))
        plain = AES.new(
            key=self._key, mode=AES.MODE_CFB, iv=AES_IV, segment_size=128
        ).decrypt(media[:n])
        return plain + media[n:]


def _xml(text: str) -> ET.Element | None:
    try:
        return ET.fromstring(text.strip())  # noqa: S314 - our own device's answer
    except ET.ParseError:
        return None


def _ms(start: float, end: float) -> float:
    return round((end - start) * 1000, 1)
