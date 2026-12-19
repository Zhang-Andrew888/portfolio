import { useEffect, useMemo } from 'react';
import { CanvasTexture, SRGBColorSpace } from 'three';
import type { HabitatObjectRecord } from './contracts';
import { HabitatObject, useHabitatStage, WOOD } from './HabitatStageContext';
import { wrapLines } from './HomeBlockout';

// Picture placeholders, a string and clips in cream, ink and a hemp tone.
const PAPER = '#fbf1d8';
const INK = '#2f2415';
const STRING = '#b89a6a';

/** Width and height of a picture's frame, in world units. Pictures hang closer together than the supports stand apart. */
export const PICTURE_SIZE: [number, number] = [0.46, 0.36];
const SUPPORT_MARGIN = 0.2;
const CLIP_HEIGHT = 0.12;

type Vec3 = [number, number, number];

/** Where the supports stand and the string runs, derived from where the pictures hang. */
export function loftSpan(pictures: readonly HabitatObjectRecord[]) {
  const xs = pictures.map((picture) => picture.rest.position[0]);
  const [first] = pictures;
  return {
    minX: Math.min(...xs) - PICTURE_SIZE[0] / 2 - SUPPORT_MARGIN,
    maxX: Math.max(...xs) + PICTURE_SIZE[0] / 2 + SUPPORT_MARGIN,
    z: first.rest.position[2],
    stringY: first.rest.position[1] + PICTURE_SIZE[1] / 2 + CLIP_HEIGHT,
  };
}

function Box({ size, position, color }: { size: Vec3; position: Vec3; color: string }) {
  return (
    <mesh position={position}>
      <boxGeometry args={size} />
      <meshStandardMaterial color={color} />
    </mesh>
  );
}

function drawLabel(canvas: HTMLCanvasElement, label: string): void {
  const context = canvas.getContext('2d');
  if (!context) return;
  const { width, height } = canvas;
  context.fillStyle = PAPER;
  context.fillRect(0, 0, width, height);
  context.strokeStyle = WOOD;
  context.lineWidth = 10;
  context.strokeRect(5, 5, width - 10, height - 10);
  context.fillStyle = INK;
  context.textBaseline = 'middle';
  context.textAlign = 'center';
  context.font = '700 34px system-ui, sans-serif';
  const lines = wrapLines(label, width - 48, (line) => context.measureText(line).width);
  lines.forEach((line, index) => {
    context.fillText(line, width / 2, height / 2 + (index - (lines.length - 1) / 2) * 42, width - 48);
  });
}

/**
 * A framed placeholder, named on its face, clipped to the string. It stands in for a Project's
 * picture whether or not the Project has an image, and repeats the HTML's own title, so it is not read aloud.
 */
function Picture({ record }: { record: HabitatObjectRecord }) {
  const texture = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 200;
    drawLabel(canvas, record.label);
    const made = new CanvasTexture(canvas);
    made.colorSpace = SRGBColorSpace;
    return made;
  }, [record.label]);
  useEffect(() => () => texture.dispose(), [texture]);

  const [width, height] = PICTURE_SIZE;
  return (
    <HabitatObject id={record.id}>
      <mesh position={[0, 0, 0.01]}>
        <planeGeometry args={PICTURE_SIZE} />
        <meshBasicMaterial map={texture} toneMapped={false} />
      </mesh>
      <Box size={[0.08, CLIP_HEIGHT, 0.06]} position={[0, height / 2 + CLIP_HEIGHT / 2 - 0.02, 0.02]} color={WOOD} />
      <Box size={[width + 0.04, height + 0.04, 0.02]} position={[0, 0, -0.005]} color={WOOD} />
    </HabitatObject>
  );
}

/** Back-left Hay Loft: wooden supports with a string between them, and one clipped picture per Project. */
export default function ProjectLoftBlockout() {
  const { layout } = useHabitatStage();
  const pictures = layout.objects.filter((object) => object.id.startsWith('project:'));
  if (pictures.length === 0) return null;
  const { minX, maxX, z, stringY } = loftSpan(pictures);
  const postHeight = stringY + 0.25;
  // The supports stand just in front of the pictures' wall, and the area in front of them stays open.
  return (
    <group>
      {[minX, maxX].map((x) => (
        <group key={x}>
          <Box size={[0.12, postHeight, 0.12]} position={[x, postHeight / 2, z + 0.12]} color={WOOD} />
          <Box size={[0.4, 0.06, 0.3]} position={[x, 0.03, z + 0.12]} color={WOOD} />
        </group>
      ))}
      <Box size={[maxX - minX, 0.12, 0.1]} position={[(minX + maxX) / 2, postHeight - 0.06, z + 0.12]} color={WOOD} />
      <Box size={[maxX - minX, 0.025, 0.025]} position={[(minX + maxX) / 2, stringY, z + 0.04]} color={STRING} />
      {pictures.map((record) => (
        <Picture key={record.id} record={record} />
      ))}
    </group>
  );
}
