"""Cameras "<camera> Fast live view", on the camera's device: faster for any card.

Home Assistant's stock cards, the Advanced Camera Card and the Companion
app's camera views play a camera entity. Reolink's own entities open a new
connection to the camera for each view; these play the camera's sub stream
(Reolink's "Fluent") through the integration's go2rtc instead, by native
WebRTC (``live/webrtc.py``). A camera kept warm (its switch) has that stream
running already, so a view skips the cold connection to the camera; it still
waits for the camera's next key frame, as any WebRTC view does (PLAN.md
§6.1).

Their picture (a card's still, and the poster under its video) comes from
the cameras' last pictures (``live/images.py``), from memory: a new one is
taken behind the one served once it is PICTURE_MAX_AGE_S old.

An option, off by default ("Camera entities for other cards"): while it is
off there are none, and turning it off removes them. While it is on, one per
mains-powered camera, added as cameras appear (``discovery.py``, at once when
the option changes). Battery cameras get none, as for keep warm: there is
nothing faster to give them. A camera that goes away leaves its entity
unavailable, and so does a battery camera on wired power once it is
unplugged; so does degraded mode, for every camera, until it ends.
"""

import asyncio
import logging
from typing import Any

from webrtc_models import RTCIceCandidateInit

from homeassistant.components.camera import (
    Camera,
    CameraEntityFeature,
    WebRTCAnswer,
    WebRTCCandidate,
    WebRTCError,
    WebRTCSendMessage,
)
from homeassistant.const import Platform
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers import device_registry as dr
from homeassistant.helpers.entity_platform import AddConfigEntryEntitiesCallback

from . import devices
from .const import CONF_CAMERA_ENTITIES, DEFAULT_CAMERA_ENTITIES
from .discovery import async_remove_entities, camera_device, keep
from .live.service import LiveService, WebRtcSession
from .live.streams import LiveStream
from .live.webrtc import async_add_candidate, async_relay_session
from .models import ReolinkViewerConfigEntry

_LOGGER = logging.getLogger(__name__)

PARALLEL_UPDATES = 0
# Stock cards ask for the picture every 10 s while they show it.
PICTURE_MAX_AGE_S = 10.0
STREAM = "sub"
ERR_LIVE = "live_failed"


def camera_unique_id(camera_id: str) -> str:
    """Return the unique id of a camera's entity."""
    return f"{camera_id}_live"


async def async_setup_entry(
    hass: HomeAssistant,
    entry: ReolinkViewerConfigEntry,
    async_add_entities: AddConfigEntryEntitiesCallback,
) -> None:
    """Add a camera entity per mains-powered camera while the option is on."""
    data = entry.runtime_data
    live = data.live
    cameras: dict[str, ViewerCamera] = {}

    @callback
    def discover() -> None:
        if not entry.options.get(CONF_CAMERA_ENTITIES, DEFAULT_CAMERA_ENTITIES):
            cameras.clear()
            async_remove_entities(hass, entry.entry_id, Platform.CAMERA)
            return
        if not data.compat_ok:
            # Degraded mode: no new ones, and those there are cannot play
            # until a Reolink entry loads that works.
            for camera in cameras.values():
                camera.set_present(False)
            return
        sources = devices.async_image_sources(hass)
        new = []
        for camera_id, found in sources.items():
            if found.is_battery or camera_id in cameras:
                continue
            if (device := camera_device(hass, camera_id)) is None:
                continue  # not in the device registry yet
            camera = ViewerCamera(live, camera_id, device)
            keep(cameras, camera_id, camera)
            new.append(camera)
        if new:
            async_add_entities(new)
        for camera_id, camera in cameras.items():
            # Gone, or unplugged (a battery camera on wired power until now).
            source = sources.get(camera_id)
            camera.set_present(source is not None and not source.is_battery)

    entry.async_on_unload(data.discovery.async_subscribe(discover))


class ViewerCamera(Camera):
    """One camera's sub stream through go2rtc, and its last picture."""

    _attr_has_entity_name = True
    _attr_translation_key = "live"
    _attr_supported_features = CameraEntityFeature.STREAM

    def __init__(
        self, live: LiveService, camera_id: str, device: dr.DeviceEntry
    ) -> None:
        """Initialize (available until the camera goes away)."""
        super().__init__()
        self._live = live
        self.camera_id = camera_id
        self._attr_unique_id = camera_unique_id(camera_id)
        # On the camera's own device, which stays the Reolink integration's.
        self.device_entry = device
        # Home Assistant's session id -> ours, and the task relaying it.
        self._sessions: dict[str, tuple[WebRtcSession, asyncio.Task[None]]] = {}
        self._added = False

    async def async_added_to_hass(self) -> None:
        """Note that the state may be written from now on."""
        await super().async_added_to_hass()
        self._added = True

    async def async_will_remove_from_hass(self) -> None:
        """End the sessions."""
        self._added = False
        for session_id in list(self._sessions):
            self.close_webrtc_session(session_id)
        await super().async_will_remove_from_hass()

    @callback
    def set_present(self, present: bool) -> None:
        """Mark the camera unavailable while it is gone."""
        if self._attr_available != present:
            self._attr_available = present
            if self._added:
                self.async_write_ha_state()

    async def async_camera_image(
        self, width: int | None = None, height: int | None = None
    ) -> bytes | None:
        """Return the camera's last picture (Home Assistant scales it)."""
        image = await self._live.images.async_latest(self.camera_id, PICTURE_MAX_AGE_S)
        return None if image is None else image.data

    async def async_handle_async_webrtc_offer(
        self, offer_sdp: str, session_id: str, send_message: WebRTCSendMessage
    ) -> None:
        """Start relaying a WebRTC session with go2rtc (its events come later)."""
        source = devices.async_image_sources(self.hass).get(self.camera_id)
        if source is None or source.is_battery:
            send_message(WebRTCError(ERR_LIVE, "The camera is not available"))
            return
        session = self._live.new_session(id(self))

        def send(event: dict[str, Any]) -> None:
            if event["type"] == "answer":
                send_message(WebRTCAnswer(event["sdp"]))
            elif event["type"] == "candidate":
                send_message(WebRTCCandidate(RTCIceCandidateInit(event["candidate"])))
            elif event["type"] == "error":
                send_message(WebRTCError(ERR_LIVE, event["message"]))
            # "closed": go2rtc ended it; the browser sees the connection end.

        task = self.hass.async_create_background_task(
            async_relay_session(
                self.hass,
                self._live,
                LiveStream(source, STREAM),
                session,
                offer=offer_sdp,
                send=send,
            ),
            f"reolink_viewer camera webrtc {self.camera_id}",
        )
        self._sessions[session_id] = (session, task)
        task.add_done_callback(lambda _t: self._ended(session_id, task))

    def _ended(self, session_id: str, task: asyncio.Task[None]) -> None:
        if (mine := self._sessions.get(session_id)) is not None and mine[1] is task:
            del self._sessions[session_id]

    async def async_on_webrtc_candidate(
        self, session_id: str, candidate: RTCIceCandidateInit
    ) -> None:
        """Pass the browser's ICE candidate to go2rtc (an ended session's: dropped)."""
        mine = self._sessions.get(session_id)
        if mine is None or not candidate.candidate:
            return
        try:
            await async_add_candidate(mine[0], candidate.candidate)
        except ConnectionError:
            _LOGGER.debug("A candidate for an ended session of %s", self.entity_id)

    @callback
    def close_webrtc_session(self, session_id: str) -> None:
        """End a WebRTC session (the browser closed it)."""
        if (mine := self._sessions.pop(session_id, None)) is not None:
            mine[1].cancel()
