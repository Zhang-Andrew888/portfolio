import { useMemo } from 'react';
import { createRandom } from '../../../scripts/random';
import { Ball, Box, Group, Part, Rod, Scatter, arch, cylinder, extruded, roundedBox, type Placement, type Vec3 } from './kit';

const TERRACOTTA = { tiles: ['#d96b43', '#c95a36', '#e27c4f', '#cf6540'], under: '#a8452c', ridge: '#b94d2f' };
const BOOKS = ['#c0473a', '#2f6f8f', '#e0a93b', '#4f8a5b', '#7b4f8c', '#f1e3c2', '#d9713c'];
export const TRIM = '#fff3dc';
export const WOOD = '#8a5634';

/** A thick tiled roof with gable ends. The ridge runs along x and `at` is the top of the wall. */
export function Roof({ width, depth, rise, wall, colors = TERRACOTTA, at, turn, seed = 1 }: { width: number; depth: number; rise: number; wall: string; colors?: typeof TERRACOTTA; at: Vec3; turn?: Vec3; seed?: number }) {
  const overhang = 0.26;
  const angle = Math.atan2(rise, depth / 2);
  const length = Math.hypot(depth / 2, rise) + overhang;
  const span = width + 0.36;

  const tiles = useMemo(() => {
    const random = createRandom(seed);
    const rows = Math.ceil(length / 0.24);
    const columns = Math.ceil(span / 0.22);
    const items: Placement[] = [];
    for (let row = 0; row < rows; row += 1) {
      for (let column = 0; column < columns; column += 1) {
        items.push({
          at: [-span / 2 + (column + 0.5) * (span / columns), 0.075, -length / 2 + (row + 0.5) * (length / rows)],
          turn: [Math.PI / 2 - 0.09, 0, 0],
          scale: [span / columns / 0.2, length / rows / 0.24, 0.55],
          color: colors.tiles[Math.floor(random() * colors.tiles.length)],
        });
      }
    }
    return items;
  }, [colors, length, seed, span]);
  // The far slope is the near one turned around, so both sets of tiles overlap downhill.
  return (
    <Group at={at} turn={turn}>
      {[0, Math.PI].map((spin) => (
        <Group key={spin} turn={[0, spin, 0]}>
          <Group at={[0, rise / 2, depth / 4]} turn={[angle, 0, 0]}>
            <Group at={[0, 0, overhang / 2]}>
              <Box size={[span, 0.09, length]} color={colors.under} />
              <Scatter geometry={cylinder(0.085, 0.11, 0.3, 14)} items={tiles} />
            </Group>
          </Group>
        </Group>
      ))}
      <Part
        geometry={extruded(`gable:${depth}:${rise}`, width - 0.02, (shape) => {
          shape.moveTo(-depth / 2, 0);
          shape.lineTo(depth / 2, 0);
          shape.lineTo(0, rise);
          shape.lineTo(-depth / 2, 0);
        })}
        color={wall}
        turn={[0, Math.PI / 2, 0]}
      />
      <Rod r={0.11} h={span + 0.08} at={[0, rise + 0.06, 0]} turn={[0, 0, Math.PI / 2]} color={colors.ridge} />
    </Group>
  );
}

/** A shallow bookshelf seen through a window. */
function Shelves({ width, height, seed }: { width: number; height: number; seed: number }) {
  const rows = Math.max(2, Math.floor(height / 0.27));
  const books = useMemo(() => {
    const random = createRandom(seed);
    const items: Placement[] = [];
    for (let row = 0; row < rows; row += 1) {
      const base = (row * height) / rows;
      for (let x = -width / 2 + 0.03; x < width / 2 - 0.08; ) {
        const thick = 0.045 + random() * 0.035;
        const tall = (height / rows) * (0.55 + random() * 0.3);
        items.push({
          at: [x + thick / 2, base + tall / 2 + 0.025, 0],
          scale: [thick * 0.88, tall, 0.06],
          color: BOOKS[Math.floor(random() * BOOKS.length)],
        });
        x += thick;
      }
    }
    return items;
  }, [height, rows, seed, width]);

  return (
    <>
      <Scatter geometry={roundedBox([1, 1, 1], 0.08)} items={books} />
      {Array.from({ length: rows }, (_, row) => (
        <Box key={row} size={[width, 0.035, 0.12]} at={[0, (row * height) / rows + 0.01, 0]} color="#c48a55" />
      ))}
    </>
  );
}

interface WindowProps {
  at: Vec3;
  turn?: Vec3;
  width?: number;
  height?: number;
  shutters?: string;
  flowers?: boolean;
  /** Shows bookshelves in place of glass. */
  books?: number;
}

/** An arched window. `at` is the middle of its sill, on the wall face. */
export function ArchWindow({ at, turn, width = 0.46, height = 0.7, shutters, flowers, books }: WindowProps) {
  return (
    <Group at={at} turn={turn}>
      <Part geometry={arch(width + 0.16, height + 0.12, 0.08)} at={[0, -0.04, 0.02]} color={TRIM} />
      {books === undefined ? (
        <>
          <Part geometry={arch(width, height, 0.06)} at={[0, 0.02, 0.05]} color="#5fa8cf" roughness={0.12} />
          <Box size={[0.035, height, 0.03]} at={[0, height / 2, 0.09]} color={TRIM} />
          <Box size={[width, 0.035, 0.03]} at={[0, height * 0.45, 0.09]} color={TRIM} />
        </>
      ) : (
        <>
          <Part geometry={arch(width, height, 0.04)} at={[0, 0.02, 0.05]} color="#4a2f22" />
          <Group at={[0, 0.03, 0.11]}>
            <Shelves width={width - 0.04} height={height - width / 2} seed={books} />
          </Group>
        </>
      )}
      <Box size={[width + 0.24, 0.08, 0.18]} at={[0, -0.05, 0.08]} color={TRIM} />
      {shutters &&
        [-1, 1].map((side) => (
          <Box key={side} size={[width * 0.4, height * 0.78, 0.06]} at={[side * (width * 0.73 + 0.06), height * 0.42, 0.04]} color={shutters} />
        ))}
      {flowers && (
        <Group at={[0, -0.16, 0.14]}>
          <Box size={[width + 0.1, 0.14, 0.16]} color="#a9603a" />
          {[-2, -1, 0, 1, 2].map((i) => (
            <Group key={i} at={[(i * width) / 5, 0.09, 0]}>
              <Ball r={0.085} color="#5f9a45" />
              <Ball r={0.045} at={[0.02, 0.06, 0.05]} color={i % 2 ? '#f2667a' : '#ffd25e'} />
            </Group>
          ))}
        </Group>
      )}
    </Group>
  );
}

export function Door({ at, turn, color, width = 0.55, height = 0.95 }: { at: Vec3; turn?: Vec3; color: string; width?: number; height?: number }) {
  return (
    <Group at={at} turn={turn}>
      <Part geometry={arch(width + 0.18, height + 0.09, 0.1)} at={[0, 0, 0.02]} color={TRIM} />
      <Part geometry={arch(width, height, 0.08)} at={[0, 0, 0.06]} color={color} />
      <Ball r={0.035} at={[width * 0.28, height * 0.45, 0.12]} color="#f3c85b" roughness={0.2} />
      <Box size={[width + 0.3, 0.09, 0.3]} at={[0, 0.02, 0.18]} color="#d9cdb8" />
    </Group>
  );
}

export function Tree({ at, scale = 1 }: { at: Vec3; scale?: number }) {
  return (
    <Group at={at} scale={scale}>
      <Rod r={0.11} top={0.07} h={0.6} at={[0, 0.3, 0]} color={WOOD} />
      <Ball r={0.45} at={[0, 0.9, 0]} color="#5fae4e" />
      <Ball r={0.3} at={[0.28, 0.72, 0.1]} color="#4f9a45" />
      <Ball r={0.3} at={[-0.22, 1.16, 0.08]} color="#7cc25a" />
    </Group>
  );
}

export function Cypress({ at, scale = 1 }: { at: Vec3; scale?: number }) {
  return (
    <Group at={at} scale={scale}>
      <Rod r={0.07} h={0.3} at={[0, 0.15, 0]} color={WOOD} />
      <Ball r={0.28} scale={[1, 2.8, 1]} at={[0, 1, 0]} color="#3f7d55" />
    </Group>
  );
}

export function Lamp({ at, color = '#38505a' }: { at: Vec3; color?: string }) {
  return (
    <Group at={at}>
      <Rod r={0.09} top={0.06} h={0.14} at={[0, 0.07, 0]} color={color} />
      <Rod r={0.035} h={1.2} at={[0, 0.7, 0]} color={color} />
      <Ball r={0.12} at={[0, 1.38, 0]} color="#ffe39a" roughness={0.15} />
      <Rod r={0.17} top={0.02} h={0.14} at={[0, 1.53, 0]} color={color} />
    </Group>
  );
}

export function Pot({ at, bloom }: { at: Vec3; bloom: string }) {
  return (
    <Group at={at}>
      <Rod r={0.1} top={0.15} h={0.22} at={[0, 0.11, 0]} color="#c96f45" />
      <Ball r={0.16} at={[0, 0.3, 0]} color="#5f9a45" />
      <Ball r={0.055} at={[0.05, 0.43, 0.07]} color={bloom} />
      <Ball r={0.05} at={[-0.09, 0.37, 0.09]} color={bloom} />
    </Group>
  );
}
