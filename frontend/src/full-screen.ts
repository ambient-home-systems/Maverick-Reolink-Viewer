// Full screen for a picture (a live tile, the recording player): the
// browser's own where it has it, else the window filled from the top layer.
// An iPhone has no full screen for an element: the picture fills the window
// there. A request without a tap (a doorbell's ring) is refused by the
// browser: the window is filled instead.

/** How an element went full screen: the browser's, the window from the top layer, or not at all. */
export type FullHow = "native" | "window" | "none";

/**
 * Fill the screen with `el`. `still` says whether it is still wanted once the
 * browser answers (left again before it was done: the browser's is left).
 */
export function enterFullScreen(el: HTMLElement, still: () => boolean): Promise<FullHow> {
  if (document.fullscreenEnabled && typeof el.requestFullscreen === "function") {
    return el.requestFullscreen().then(
      () => {
        if (still()) return "native";
        void document.exitFullscreen().catch(() => undefined);
        return "none";
      },
      () => (still() && fillWindow(el) ? "window" : "none"),
    );
  }
  return Promise.resolve(fillWindow(el) ? "window" : "none");
}

/**
 * Whether `el` itself is the browser's full screen. `document.fullscreenElement`
 * cannot say: the panel is in shadow roots, and from the document only their
 * outermost host is seen. An element inside `el` filling the screen (a tile on
 * the board) is not `el`.
 */
export function isFullScreen(el: HTMLElement): boolean {
  const root = el.getRootNode() as Document | ShadowRoot;
  return root.fullscreenElement === el && !el.shadowRoot?.fullscreenElement;
}

/** Leave full screen as `how` entered it. */
export function exitFullScreen(el: HTMLElement, how: FullHow): void {
  if (how === "native" && document.fullscreenElement) void document.exitFullscreen().catch(() => undefined);
  if (how === "window") leaveWindow(el);
}

/**
 * Fill the window from the top layer, where no ancestor's layout (a
 * dashboard's grid) holds a fixed position in its place. A browser without
 * popovers fills what its fixed position reaches (false: the host's styles do).
 */
export function fillWindow(el: HTMLElement): boolean {
  if (typeof el.showPopover !== "function") return false;
  try {
    el.popover = "manual";
    el.showPopover();
    return true;
  } catch {
    el.removeAttribute("popover");
    return false;
  }
}

export function leaveWindow(el: HTMLElement): void {
  try {
    el.hidePopover();
  } catch {
    // Already hidden (the element left the page).
  }
  el.removeAttribute("popover");
}
