// Opening the Reolink panel from a dashboard card, as Home Assistant's own
// links do.
import { openHaPage } from "../ha-link";

/** The panel's address (const.py's PANEL_URL_PATH). */
export const PANEL_PATH = "/reolink-viewer";

/** Open the panel at one of its own addresses ("#device/<id>/live", ""). */
export function openPanel(hash: string): void {
  openHaPage(`${PANEL_PATH}${hash}`);
}
