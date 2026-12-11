"""Reolink Viewer's repair issues (Settings → System → Repairs)."""

import logging

from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers import issue_registry as ir

from . import bridge
from .bridge import CompatReport
from .const import DOMAIN, ISSUE_INCOMPATIBLE, ISSUE_LIVE_UNAVAILABLE

_LOGGER = logging.getLogger(__name__)


@callback
def async_report_compat(
    hass: HomeAssistant, compat: CompatReport, previous: CompatReport | None
) -> None:
    """Raise the "needs an update" issue while degraded; clear it once not."""
    if compat.ok:
        ir.async_delete_issue(hass, DOMAIN, ISSUE_INCOMPATIBLE)
        return
    errors = "; ".join(compat.errors)
    if previous is None or previous.errors != compat.errors:
        _LOGGER.error(
            "Reolink Viewer cannot use the Reolink integration's internals (reolink-aio"
            " %s): %s. Running in degraded mode: live view, recordings and events"
            " are off and the panel lists devices from the device registry only",
            compat.reolink_aio_version,
            errors,
        )
    ir.async_create_issue(
        hass,
        DOMAIN,
        ISSUE_INCOMPATIBLE,
        is_fixable=False,
        severity=ir.IssueSeverity.ERROR,
        translation_key=ISSUE_INCOMPATIBLE,
        translation_placeholders={"errors": errors},
    )


@callback
def async_report_live_view(hass: HomeAssistant, error: str | None) -> None:
    """Raise the "live view is unavailable" issue with go2rtc's error; None clears it."""
    if error is None:
        ir.async_delete_issue(hass, DOMAIN, ISSUE_LIVE_UNAVAILABLE)
        return
    ir.async_create_issue(
        hass,
        DOMAIN,
        ISSUE_LIVE_UNAVAILABLE,
        is_fixable=False,
        severity=ir.IssueSeverity.WARNING,
        translation_key=ISSUE_LIVE_UNAVAILABLE,
        translation_placeholders={"error": bridge.redact_text(error, [])},
    )


@callback
def async_clear(hass: HomeAssistant) -> None:
    """Clear Reolink Viewer's issues: each holds only while it is loaded.

    The compatibility check runs again at the next setup and raises its
    issue again if it still holds.
    """
    ir.async_delete_issue(hass, DOMAIN, ISSUE_LIVE_UNAVAILABLE)
    ir.async_delete_issue(hass, DOMAIN, ISSUE_INCOMPATIBLE)
