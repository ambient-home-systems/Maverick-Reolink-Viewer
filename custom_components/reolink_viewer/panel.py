"""The sidebar panel and the dashboard card's module."""

import hashlib
from pathlib import Path

from homeassistant.components import frontend, panel_custom
from homeassistant.components.http import StaticPathConfig
from homeassistant.core import HomeAssistant, callback
from homeassistant.util.hass_dict import HassKey

from .const import (
    CARD_FILENAME,
    DOMAIN,
    FRONTEND_DIST_DIR,
    PANEL_COMPONENT_NAME,
    PANEL_FILENAME,
    PANEL_ICON,
    PANEL_TITLE,
    PANEL_URL_PATH,
    STATIC_URL_PATH,
)
from .models import ReolinkViewerConfigEntry

FRONTEND_DIR = Path(__file__).parent / FRONTEND_DIST_DIR
# Static paths cannot be unregistered, so register them once per HA run.
DATA_STATIC_REGISTERED: HassKey[bool] = HassKey(f"{DOMAIN}_static_registered")


def _bundle_version(filename: str = PANEL_FILENAME) -> str:
    """Return a short content hash of a built module for cache busting."""
    try:
        return hashlib.sha256((FRONTEND_DIR / filename).read_bytes()).hexdigest()[:12]
    except OSError:
        return "missing"


async def async_register_panel(
    hass: HomeAssistant, entry: ReolinkViewerConfigEntry
) -> None:
    """Serve the built frontend, add the sidebar panel and load the card's module."""
    if not hass.data.get(DATA_STATIC_REGISTERED):
        await hass.http.async_register_static_paths(
            [StaticPathConfig(STATIC_URL_PATH, str(FRONTEND_DIR), cache_headers=False)]
        )
        hass.data[DATA_STATIC_REGISTERED] = True

    bundle_version = await hass.async_add_executor_job(_bundle_version)
    await panel_custom.async_register_panel(
        hass,
        frontend_url_path=PANEL_URL_PATH,
        webcomponent_name=PANEL_COMPONENT_NAME,
        sidebar_title=PANEL_TITLE,
        sidebar_icon=PANEL_ICON,
        module_url=f"{STATIC_URL_PATH}/{PANEL_FILENAME}?v={bundle_version}",
        require_admin=False,
        config={},
    )
    # The dashboard card (custom:reolink-viewer-camera): its module on every
    # page, so it needs no dashboard resource; pages already open load it too.
    card_version = await hass.async_add_executor_job(_bundle_version, CARD_FILENAME)
    card_url = f"{STATIC_URL_PATH}/{CARD_FILENAME}?v={card_version}"
    frontend.add_extra_js_url(hass, card_url)
    entry.async_on_unload(lambda: frontend.remove_extra_js_url(hass, card_url))


@callback
def async_remove_panel(hass: HomeAssistant) -> None:
    """Take the panel out of the sidebar."""
    frontend.async_remove_panel(hass, PANEL_URL_PATH, warn_if_unknown=False)
