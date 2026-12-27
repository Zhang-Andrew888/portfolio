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
