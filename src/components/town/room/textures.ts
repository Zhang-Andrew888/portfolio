import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from 'three';

/** Lines of lettering on a flat colour, sized to the sign or spine that shows them. */
export function lettering(lines: string[], [width, height]: [number, number], fill: string, ink: string, turned = false) {
  const canvas = document.createElement('canvas');
  const scale = 512 / Math.max(width, height);
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  const context = canvas.getContext('2d')!;
  context.fillStyle = fill;
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.translate(canvas.width / 2, canvas.height / 2);
  if (turned) context.rotate(-Math.PI / 2);
  const [along, across] = turned ? [canvas.height, canvas.width] : [canvas.width, canvas.height];
  context.fillStyle = ink;
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  const row = across / (lines.length + 0.4);
  lines.forEach((line, i) => {
    context.font = `700 ${row * 0.66}px Georgia, serif`;
    context.fillText(line, 0, (i - (lines.length - 1) / 2) * row, along * 0.9);
  });
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

/** Breaks a long name or sentence near its middle, to fill a sign. */
export function twoLines(name: string): string {
  if (name.length < 15) return name;
  const gaps = [...name.matchAll(/ /g)].map(({ index }) => index);
  if (!gaps.length) return name;
  const gap = gaps.reduce((best, each) => (Math.abs(each - name.length / 2) < Math.abs(best - name.length / 2) ? each : best));
  return `${name.slice(0, gap)}\n${name.slice(gap + 1)}`;
}

/** A name for a small sign, beside a logo if it has one. `icon` is an SVG path in a 24x24 box. A newline starts a second line. */
export function badge(icon: string | null, name: string, [width, height]: readonly [number, number], fill: string, ink: string) {
  const canvas = document.createElement('canvas');
  const scale = 384 / width;
  canvas.width = 384;
  canvas.height = Math.round(height * scale);
  const context = canvas.getContext('2d')!;
  context.fillStyle = fill;
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = ink;
  const edge = 0.05 * scale;
  const size = icon ? Math.min(0.24, height * 0.7) * scale : 0;
  if (icon) {
    context.save();
    context.translate(edge, (canvas.height - size) / 2);
    context.scale(size / 24, size / 24);
    context.fill(new Path2D(icon));
    context.restore();
  }
  const left = icon ? edge * 1.8 + size : edge;
  const room = canvas.width - left - edge;
  const font = (px: number) => `700 ${px}px "Avenir Next", "Segoe UI", system-ui, sans-serif`;
  const lines = name.split('\n');
  const largest = Math.min(icon ? 0.175 : 0.2, (height * (lines.length > 1 ? 0.8 : 0.66)) / lines.length) * scale;
  context.font = font(largest);
  const letters = largest * Math.min(1, room / Math.max(...lines.map((line) => context.measureText(line).width)));
  context.font = font(letters);
  context.textBaseline = 'middle';
  context.textAlign = icon ? 'left' : 'center';
  lines.forEach((line, i) => {
    context.fillText(line, icon ? left : canvas.width / 2, canvas.height / 2 + scale * 0.006 + (i - (lines.length - 1) / 2) * letters * 1.08);
  });
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

/** A patch of brickwork that repeats over a wall `across` by `up`. */
export function bricks(fills: readonly string[], mortar: string, [across, up]: readonly [number, number]) {
  const [columns, rows] = [4, 8];
  const [w, h] = [128, 44];
  const canvas = document.createElement('canvas');
  canvas.width = columns * w;
  canvas.height = rows * h;
  const context = canvas.getContext('2d')!;
  context.fillStyle = mortar;
  context.fillRect(0, 0, canvas.width, canvas.height);
  for (let row = 0; row < rows; row += 1) {
    for (let column = 0; column <= columns; column += 1) {
      // The last brick of a shifted row wraps around to the first.
      context.fillStyle = fills[((column % columns) * 5 + row * 3 + ((row * row) % 7)) % fills.length];
      context.fillRect((column - (row % 2) / 2) * w + 4, row * h + 4, w - 8, h - 8);
    }
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.repeat.set(across / 1.9, up / 1.3);
  return texture;
}

/** A postage stamp with a logo, or a plain mark for a link that has none. `icon` is an SVG path in a 24x24 box. */
export function stamp(icon: string | undefined, fill: string, ink: string) {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const context = canvas.getContext('2d')!;
  context.fillStyle = ink;
  context.fillRect(0, 0, size, size);
  context.fillStyle = fill;
  context.fillRect(size * 0.09, size * 0.09, size * 0.82, size * 0.82);
  context.fillStyle = ink;
  context.translate(size * 0.23, size * 0.23);
  context.scale((size * 0.54) / 24, (size * 0.54) / 24);
  context.fill(new Path2D(icon ?? 'M3 5h18v14H3z'));
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

const HEADING = 0.9;
const MARGIN = 0.06;

/** Where a row of the station board is, measured up from its middle. The heading is a little shorter than a row. */
export function timetableRow(index: number, rows: number, height: number) {
  const row = (height - MARGIN) / (rows + HEADING);
  return { y: height / 2 - row * (index + HEADING + 0.5), height: row };
}

/** A station board: a heading, then a name and a smaller detail for each row. Long lines shrink to fit. */
export function timetable(heading: string, rows: readonly { name: string; detail: string }[], [width, height]: readonly [number, number]) {
  const canvas = document.createElement('canvas');
  const scale = 400;
  canvas.width = Math.round(scale * width);
  canvas.height = Math.round(scale * height);
  const context = canvas.getContext('2d')!;
  context.fillStyle = '#1d2422';
  context.fillRect(0, 0, canvas.width, canvas.height);
  const edge = MARGIN * scale;
  const row = timetableRow(0, rows.length, height).height * scale;
  const font = (px: number) => `700 ${px}px "Avenir Next", "Segoe UI", system-ui, sans-serif`;
  const write = (text: string, y: number, size: number, ink: string) => {
    context.font = font(size);
    context.font = font(size * Math.min(1, (canvas.width - edge * 8.5) / context.measureText(text).width));
    context.fillStyle = ink;
    context.fillText(text, edge * 2, y);
  };
  context.textBaseline = 'middle';
  write(heading, row * 0.5, row * 0.5, '#ffffff');
  rows.forEach(({ name, detail }, i) => {
    const top = row * (i + HEADING);
    context.fillStyle = i % 2 ? '#26302d' : '#2e3a36';
    context.fillRect(edge, top + 4, canvas.width - edge * 2, row - 8);
    write(name, top + row * 0.34, row * 0.42, '#ffd25e');
    write(detail, top + row * 0.72, row * 0.31, '#fff6e2');
    // A small arrow, so it looks like something to click.
    context.fillStyle = '#ffd25e';
    context.beginPath();
    const [tip, middle, half] = [canvas.width - edge * 2, top + row / 2, row * 0.14];
    context.moveTo(tip - half * 1.3, middle - half);
    context.lineTo(tip, middle);
    context.lineTo(tip - half * 1.3, middle + half);
    context.fill();
  });
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}
