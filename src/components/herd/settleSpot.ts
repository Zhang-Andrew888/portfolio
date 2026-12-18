import type { Rect, Viewport } from './stage';

export interface Spot extends Rect {
  scale: number;
  visible: boolean;
}

/** Pick a content-free spot beside a Section. Coordinates are relative to the viewport. */
export function settleSpot(
  section: Rect,
  viewport: Viewport,
  reservedContentColumn = Math.min(576, viewport.width - 32),
): Spot {
  const centerY = Math.max(12, Math.min(viewport.height - 12, (section.top + section.bottom) / 2));
  const piggieWidth = viewport.width < 768 ? 28 : 180;
  const piggieHeight = viewport.width < 768 ? 28 : 96;
  const columnRight = Math.min(viewport.width, (viewport.width - reservedContentColumn) / 2 + reservedContentColumn + 24);
  const sideWidth = viewport.width - columnRight;
  if (sideWidth >= piggieWidth + 12) {
    const left = columnRight + (sideWidth - piggieWidth) / 2;
    return { left, right: left + piggieWidth, top: centerY - piggieHeight / 2, bottom: centerY + piggieHeight / 2, scale: viewport.width < 768 ? 0.08 : 0.42, visible: true };
  }
  if (viewport.width >= 768) {
    const left = Math.max(0, (viewport.width - reservedContentColumn) / 2 - piggieWidth - 24);
    return { left, right: left + piggieWidth, top: centerY - piggieHeight / 2, bottom: centerY + piggieHeight / 2, scale: 0.42, visible: left + piggieWidth <= (viewport.width - reservedContentColumn) / 2 };
  }
  return { left: 0, right: 0, top: 0, bottom: 0, scale: 0.08, visible: false };
}

export function piggieForPlace(index: number): 0 | 1 {
  return (index % 2) as 0 | 1;
}
