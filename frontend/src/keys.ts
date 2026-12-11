/**
 * Whether a key is for what has the focus: a field, a list to choose from,
 * the timeline and the calendar (their own keys), not a page's shortcuts.
 */
export function ownKeys(e: Event): boolean {
  return e.composedPath().some(
    (n) =>
      n instanceof HTMLElement &&
      (/^(INPUT|TEXTAREA|SELECT|RV-TIMELINE|RV-CALENDAR)$/.test(n.tagName) || n.isContentEditable),
  );
}
