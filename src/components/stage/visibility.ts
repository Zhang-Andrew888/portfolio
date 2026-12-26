/** Measures the Section's vertical intersection with the viewport in CSS pixels. */
export function visibleHeight(rect: { top: number; bottom: number }, viewportHeight: number): number {
  return Math.max(0, Math.min(rect.bottom, viewportHeight) - Math.max(rect.top, 0));
}

/** Enters at one third or full Section visibility; leaves below one tenth or the shorter Section's height. */
export function nextInView(
  wasInView: boolean,
  visibleHeight: number,
  sectionHeight: number,
  viewportHeight: number,
): boolean {
  if (sectionHeight <= 0 || viewportHeight <= 0 || visibleHeight <= 0) return false;
  if (wasInView) return visibleHeight >= Math.min(viewportHeight / 10, sectionHeight);
  return visibleHeight >= viewportHeight / 3 || visibleHeight >= sectionHeight;
}
