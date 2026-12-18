import type { Rect, Viewport } from './stage';

export interface Spot extends Rect {
  scale: number;
  visible: boolean;
}

export interface PiggieTarget {
  x: number;
  y: number;
  scale: number;
  visible: boolean;
}

/** Replace one Piggie's destination while preserving the other Piggie's settled position. */
export function assignPiggieTarget(
  current: readonly [PiggieTarget, PiggieTarget],
  index: 0 | 1,
  target: PiggieTarget,
): [PiggieTarget, PiggieTarget] {
  const next: [PiggieTarget, PiggieTarget] = [...current];
  next[index] = target;
  return next;
}

/** Find a viewport position wholly outside measured content, preferring the wider side margin. */
export function settleSpot(
  section: Rect,
  viewport: Viewport,
  content: Rect,
  piggieSize = viewport.width < 768 ? 28 : 180,
): Spot {
  const gap = 12;
  const leftWidth = Math.max(0, content.left);
  const rightWidth = Math.max(0, viewport.width - content.right);
  const side = rightWidth >= leftWidth ? 'right' : 'left';
  const available = Math.max(leftWidth, rightWidth);
  if (available < gap + 24) {
    return { left: 0, right: 0, top: 0, bottom: 0, scale: 0, visible: false };
  }
  const width = Math.min(piggieSize, available - gap);
  const height = Math.min(width * 0.55, Math.max(24, section.bottom - section.top - 24));
  const left = side === 'right' ? content.right + gap : content.left - gap - width;
  const preferredY = Math.max(height / 2, section.top + 112);
  const centerY = Math.max(height / 2, Math.min(viewport.height - height / 2, preferredY));
  return {
    left,
    right: left + width,
    top: centerY - height / 2,
    bottom: centerY + height / 2,
    scale: width / 220 * (viewport.width < 768 ? 0.42 : 0.5),
    visible: true,
  };
}

/** The Place order determines which Piggie runs to each new Place. */
export function piggieForPlace(index: number): 0 | 1 {
  return (index % 2) as 0 | 1;
}
