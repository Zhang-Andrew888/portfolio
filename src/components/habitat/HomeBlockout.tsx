import { useEffect, useMemo } from 'react';
import { CanvasTexture, SRGBColorSpace } from 'three';
import { HERO } from '../../data/site';
import { HabitatObject, useHabitatRecord, useHabitatStage, WOOD } from './HabitatStageContext';

// Home's own materials: darker roof timber, an open doorway, cream paper, and a plum cover.
const ROOF = '#6b4423';
const DOORWAY = '#2b1d12';
const PAPER = '#fbf1d8';
const COVER = '#7a3b3b';
const PORTRAIT = '#b98a5e';

const INK = '#2f2415';
const SIGN_SIZE: [number, number] = [1.5, 0.9];

/** Breaks `text` into lines no wider than `maxWidth` as `measure` reports it. A word wider than a line gets its own. */
export function wrapLines(text: string, maxWidth: number, measure: (line: string) => number): string[] {
  const lines: string[] = [];
  let line = '';
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const next = line ? `${line} ${word}` : word;
    if (line && measure(next) > maxWidth) {
      lines.push(line);
      line = word;
    } else {
      line = next;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function drawSign(canvas: HTMLCanvasElement): void {
  const context = canvas.getContext('2d');
  if (!context) return;
  const { width, height } = canvas;
  context.fillStyle = WOOD;
  context.fillRect(0, 0, width, height);
  context.fillStyle = PAPER;
  context.fillRect(16, 16, width - 32, height - 32);
  context.fillStyle = INK;
  context.textBaseline = 'top';
  context.font = '700 64px system-ui, sans-serif';
  context.fillText(HERO.name, 40, 40, width - 80);
  context.font = '34px system-ui, sans-serif';
  wrapLines(HERO.intro, width - 80, (line) => context.measureText(line).width).forEach((line, index) => {
    context.fillText(line, 40, 128 + index * 44);
  });
}

type Vec3 = [number, number, number];

function Box({ size, position, color, rotation }: { size: Vec3; position: Vec3; color: string; rotation?: Vec3 }) {
  return (
    <mesh position={position} rotation={rotation}>
      <boxGeometry args={size} />
      <meshStandardMaterial color={color} />
    </mesh>
  );
}

/**
 * Andrew's name and introduction painted on a standing sign at the entrance. The sign repeats
 * the page's own heading and introduction, which stay in the HTML, so it is not read aloud.
 */
function EntranceSign() {
  const texture = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 768;
    canvas.height = 460;
    drawSign(canvas);
    const made = new CanvasTexture(canvas);
    made.colorSpace = SRGBColorSpace;
    return made;
  }, []);
  useEffect(() => () => texture.dispose(), [texture]);

  return (
    <group position={[1.35, 0, 0.95]}>
      <Box size={[0.06, 0.5, 0.06]} position={[-0.6, 0.25, 0]} color={WOOD} />
      <Box size={[0.06, 0.5, 0.06]} position={[0.6, 0.25, 0]} color={WOOD} />
      <mesh position={[0, 0.7, 0.05]} rotation={[-0.5, 0, 0]}>
        <planeGeometry args={SIGN_SIZE} />
        <meshBasicMaterial map={texture} toneMapped={false} />
      </mesh>
    </group>
  );
}

/** A wooden house with a gabled roof and a doorway facing the front, with the entrance sign beside it. */
function Hideaway() {
  return (
    <HabitatObject id="home:hideaway">
      <Box size={[2.2, 1, 0.1]} position={[0, 0.5, -0.65]} color={WOOD} />
      <Box size={[0.1, 1, 1.4]} position={[-1.05, 0.5, 0]} color={WOOD} />
      <Box size={[0.1, 1, 1.4]} position={[1.05, 0.5, 0]} color={WOOD} />
      <Box size={[0.65, 1, 0.1]} position={[-0.775, 0.5, 0.65]} color={WOOD} />
      <Box size={[0.65, 1, 0.1]} position={[0.775, 0.5, 0.65]} color={WOOD} />
      <Box size={[0.9, 0.2, 0.1]} position={[0, 0.9, 0.65]} color={WOOD} />
      <Box size={[0.9, 0.8, 0.02]} position={[0, 0.4, -0.58]} color={DOORWAY} />
      <Box size={[1.4, 0.08, 1.6]} position={[-0.55, 1.28, 0]} rotation={[0, 0, 0.45]} color={ROOF} />
      <Box size={[1.4, 0.08, 1.6]} position={[0.55, 1.28, 0]} rotation={[0, 0, -0.45]} color={ROOF} />
      <EntranceSign />
    </HabitatObject>
  );
}

/** A framed portrait hung on the left wall: a head and shoulders in warm paint, no likeness or text. */
function Portrait() {
  return (
    <HabitatObject id="home:portrait">
      <Box size={[0.8, 1, 0.06]} position={[0, 0, 0]} color={WOOD} />
      <Box size={[0.64, 0.84, 0.02]} position={[0, 0, 0.035]} color={PAPER} />
      <mesh position={[0, 0.12, 0.055]}>
        <circleGeometry args={[0.15, 24]} />
        <meshStandardMaterial color={PORTRAIT} />
      </mesh>
      <mesh position={[0, -0.22, 0.055]} scale={[1, 0.7, 1]}>
        <circleGeometry args={[0.25, 24]} />
        <meshStandardMaterial color={PORTRAIT} />
      </mesh>
    </HabitatObject>
  );
}

/** One postcard per experience entry, pinned to the left wall. Not a button: it opens nothing yet. */
function Postcards() {
  const { layout } = useHabitatStage();
  return (
    <>
      {layout.objects
        .filter((object) => object.id.startsWith('experience:'))
        .map((object) => (
          <HabitatObject key={object.id} id={object.id}>
            <Box size={[0.5, 0.34, 0.03]} position={[0, 0, 0]} color={PAPER} />
            <Box size={[0.36, 0.02, 0.01]} position={[-0.04, -0.05, 0.02]} color={COVER} />
            <Box size={[0.1, 0.12, 0.01]} position={[0.16, 0.08, 0.02]} color={ROOF} />
          </HabitatObject>
        ))}
    </>
  );
}

/** A closed notebook with pale page edges, lying in the corner. */
function Notebook() {
  return (
    <HabitatObject id="home:notebook">
      <Box size={[0.6, 0.1, 0.5]} position={[0, 0, 0]} color={COVER} />
      <Box size={[0.54, 0.06, 0.46]} position={[0.02, 0, 0.01]} color={PAPER} />
    </HabitatObject>
  );
}

/** The board the portrait and postcards hang from: the cage's low wall is too short to hold them. */
function WallBoard() {
  const { minZ, maxZ } = useHabitatStage().layout.areas.home.bounds;
  const x = useHabitatRecord('home:portrait').rest.position[0] - 0.05;
  return <Box size={[0.04, 2.5, maxZ - minZ - 0.1]} position={[x, 1.25, (minZ + maxZ) / 2]} color={WOOD} />;
}

/** Front-left Home: the hideaway, a portrait, a postcard per experience entry and a notebook. */
export default function HomeBlockout() {
  return (
    <group>
      <WallBoard />
      <Hideaway />
      <Portrait />
      <Postcards />
      <Notebook />
    </group>
  );
}
