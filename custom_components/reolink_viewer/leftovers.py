"""Delete what features removed in v0.77.0 left on disk.

The soak report and the dashboard-card log kept a store each, and the picture
integrity check kept its files in the cache. Each is deleted once at setup;
deleting what is not there does nothing.

This module can go after a few releases, once installs have moved past v0.77.0.
"""

import logging
from pathlib import Path
import shutil
from typing import Any

from homeassistant.core import HomeAssistant
from homeassistant.helpers.storage import Store

_LOGGER = logging.getLogger(__name__)

STORE_KEYS = ("reolink_viewer.soak", "reolink_viewer.card_log")
CACHE_DIRS = ("integrity",)


async def async_remove_leftovers(hass: HomeAssistant, cache_dir: Path) -> None:
    """Delete the stores and cache folders of the removed features."""
    for key in STORE_KEYS:
        await Store[dict[str, Any]](hass, 1, key).async_remove()
    for name in CACHE_DIRS:
        path = cache_dir / name
        await hass.async_add_executor_job(_remove_dir, path)


def _remove_dir(path: Path) -> None:
    if path.is_dir():
        _LOGGER.debug("Removing %s, left by a removed feature", path.name)
        shutil.rmtree(path, ignore_errors=True)
