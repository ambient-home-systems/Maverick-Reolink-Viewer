/** The keys the timeline and the calendar use themselves: moving, zooming, choosing. */
const WIDGET_KEYS = new Set([
  "ArrowLeft",
  "ArrowRight",
  "ArrowUp",
  "ArrowDown",
  "Home",
  "End",
  "PageUp",
  "PageDown",
  "+",
  "=",
  "-",
  "Enter",
  " ",
]);

/**
 * Whether a key belongs to what has the focus rather than to a page's
 * shortcuts: every key in a field; in the timeline or the calendar, only the
 * keys they use (so K, M, F, "," and "." and the digits still work there).
 */
export function focusKeeps(e: KeyboardEvent): boolean {
  const path = e.composedPath();
  if (path.some((n) => n instanceof HTMLElement && (/^(INPUT|TEXTAREA|SELECT)$/.test(n.tagName) || n.isContentEditable))) {
    return true;
  }
  const widget = path.some((n) => n instanceof HTMLElement && /^(RV-TIMELINE|RV-CALENDAR)$/.test(n.tagName));
  return widget && WIDGET_KEYS.has(e.key);
}
