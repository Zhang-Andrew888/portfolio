import { CanvasTexture, SRGBColorSpace } from 'three';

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
