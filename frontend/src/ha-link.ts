// Opening one of Home Assistant's own pages from the panel or a card, as its
// own links do: the address changes and Home Assistant shows the page.

/** Home Assistant's "add integration" step for its Reolink integration. */
export const ADD_REOLINK = "/config/integrations/dashboard/add?domain=reolink";
/** The Reolink integration's page: its entries, and what each is waiting for. */
export const REOLINK_PAGE = "/config/integrations/integration/reolink";
/** Reolink Viewer's own page, where its options are (Configure). */
export const VIEWER_PAGE = "/config/integrations/integration/reolink_viewer";

/** Go to a page of Home Assistant without reloading it. */
export function openHaPage(path: string): void {
  history.pushState(null, "", path);
  window.dispatchEvent(new CustomEvent("location-changed", { detail: { replace: false } }));
}

/** A link's click: followed inside Home Assistant, unless it asks for a tab or window of its own. */
export function followHaLink(event: MouseEvent): void {
  if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const path = (event.currentTarget as HTMLAnchorElement).getAttribute("href");
  if (!path) return;
  event.preventDefault();
  openHaPage(path);
}
