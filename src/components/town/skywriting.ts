/** A point on a letter. Small letters are 1 tall and capitals 1.6. */
type Point = readonly [x: number, y: number];

interface Glyph {
  width: number;
  strokes: readonly (readonly Point[])[];
}

/** Part of an ellipse, by angles in degrees counted from the right. */
function curve(x: number, y: number, rx: number, ry: number, from: number, to: number): Point[] {
  const steps = Math.ceil(Math.abs(to - from) / 12);
  return Array.from({ length: steps + 1 }, (_, i) => {
    const angle = ((from + ((to - from) * i) / steps) * Math.PI) / 180;
    return [x + Math.cos(angle) * rx, y + Math.sin(angle) * ry];
  });
}

const BOWL = curve(0.46, 0.5, 0.46, 0.5, 0, 360);
const SHOULDER: readonly Point[] = [...curve(0.43, 0.57, 0.43, 0.43, 180, 0), [0.86, 0]];

/** The letters of the name, each drawn with a pen. */
const GLYPHS: Record<string, Glyph> = {
  A: { width: 1.3, strokes: [[[0, 0], [0.65, 1.6], [1.3, 0]], [[0.24, 0.5], [1.06, 0.5]]] },
  Z: { width: 1.15, strokes: [[[0.03, 1.6], [1.12, 1.6], [0, 0], [1.15, 0]]] },
  a: { width: 0.92, strokes: [BOWL, [[0.92, 1], [0.92, 0]]] },
  d: { width: 0.92, strokes: [BOWL, [[0.92, 1.6], [0.92, 0]]] },
  e: { width: 0.92, strokes: [[[0.03, 0.53], ...curve(0.46, 0.5, 0.48, 0.5, 4, 305)]] },
  g: { width: 0.92, strokes: [BOWL, [[0.92, 1], ...curve(0.46, -0.2, 0.46, 0.42, 0, -145)]] },
  h: { width: 0.86, strokes: [[[0, 1.6], [0, 0]], SHOULDER] },
  n: { width: 0.86, strokes: [[[0, 1], [0, 0]], SHOULDER] },
  r: { width: 0.6, strokes: [[[0, 1], [0, 0]], curve(0.43, 0.55, 0.43, 0.43, 180, 62)] },
  w: { width: 1.36, strokes: [[[0, 1], [0.34, 0], [0.68, 0.92], [1.02, 0], [1.36, 1]]] },
};

const GAP = 0.48;
const SPACE = 0.75;

/** Points `step` apart along a line, both ends included. */
function walk(line: readonly Point[], step: number): Point[] {
  return line.slice(1).flatMap((to, i) => {
    const from = line[i];
    const count = Math.max(1, Math.round(Math.hypot(to[0] - from[0], to[1] - from[1]) / step));
    return Array.from({ length: count + (i === line.length - 2 ? 1 : 0) }, (_, n): Point => [
      from[0] + ((to[0] - from[0]) * n) / count,
      from[1] + ((to[1] - from[1]) * n) / count,
    ]);
  });
}

/**
 * Points along the strokes of some words set on an arch, centred on x = 0.
 * The middle of the baseline is at y = 0 and `size` is the height of a small letter.
 */
export function skywrite(words: string, { size, radius, step }: { size: number; radius: number; step: number }): Point[] {
  const points: Point[] = [];
  let pen = 0;
  for (const letter of words) {
    if (letter === ' ') {
      pen += SPACE;
      continue;
    }
    const glyph = GLYPHS[letter];
    if (!glyph) throw new Error(`No strokes are drawn for "${letter}"`);
    for (const stroke of glyph.strokes) {
      for (const [x, y] of walk(stroke, step / size)) points.push([pen + x, y]);
    }
    pen += glyph.width + GAP;
  }
  const middle = (pen - GAP) / 2;
  const arch = points.map(([x, y]): Point => {
    const angle = ((x - middle) * size) / radius;
    const reach = radius + y * size;
    return [Math.sin(angle) * reach, Math.cos(angle) * reach - radius];
  });
  // Letters lean out by different amounts at each end, so centre what is seen.
  const xs = arch.map(([x]) => x);
  const shift = (Math.min(...xs) + Math.max(...xs)) / 2;
  return arch.map(([x, y]) => [x - shift, y]);
}
