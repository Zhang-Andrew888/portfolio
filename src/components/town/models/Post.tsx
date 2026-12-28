import { useMemo } from 'react';
import { createRandom } from '../../../scripts/random';
import { Ball, Box, Group, Part, Rod, Scatter, extruded, roundedBox, sphere, type Placement, type Vec3 } from './kit';
import { WOOD } from './parts';

export const RED = '#cf3a2e';
export const PAPER = '#fffaf0';
export const STRING = '#e9d3a2';
const KRAFT = '#c98f56';
const SACK = '#e2cfa4';

/** A closed envelope, seen from the back, with a wax seal. It stands on its middle and faces +z. */
export function Envelope({ size: [width, height], color = PAPER, seal = RED }: { size: readonly [number, number]; color?: string; seal?: string }) {
  const lean = Math.atan2(height * 0.5, width / 2);
  const edge = Math.hypot(height * 0.5, width / 2);
  const thick = width * 0.05;
  return (
    <group>
      <Box size={[width, height, thick]} color={color} radius={thick * 0.4} />
      {[-1, 1].map((side) => (
        <Box
          key={side}
          size={[edge * 0.98, height * 0.045, thick * 0.4]}
          at={[(side * width) / 4, height * 0.23, thick * 0.55]}
          turn={[0, 0, side * lean]}
          color="#d9c4a0"
          radius={0.004}
        />
      ))}
      <Ball r={height * 0.13} scale={[1, 1, 0.45]} at={[0, -height * 0.02, thick * 0.6]} color={seal} roughness={0.25} />
    </group>
  );
}

/** A pillar box, 1.5 tall, standing on y = 0 and facing +z. */
export function Postbox({ at, scale }: { at: Vec3; scale?: number }) {
  return (
    <Group at={at} scale={scale}>
      <Rod r={0.36} h={0.16} at={[0, 0.08, 0]} sides={40} color="#2f3b45" />
      <Rod r={0.31} h={1.12} at={[0, 0.7, 0]} sides={40} color={RED} roughness={0.18} />
      <Rod r={0.37} h={0.1} at={[0, 1.25, 0]} sides={40} color={RED} roughness={0.18} />
      <Ball r={0.36} scale={[1, 0.5, 1]} at={[0, 1.29, 0]} color={RED} roughness={0.18} />
      <Ball r={0.06} at={[0, 1.48, 0]} color="#f3c85b" roughness={0.2} />
      <Box size={[0.4, 0.13, 0.1]} at={[0, 1.07, 0.28]} color={RED} roughness={0.18} />
      <Box size={[0.32, 0.055, 0.04]} at={[0, 1.07, 0.325]} color="#3a1512" radius={0.02} />
      <Box size={[0.32, 0.36, 0.06]} at={[0, 0.72, 0.29]} color={PAPER} />
      <Group at={[0, 0.72, 0.34]}>
        <Envelope size={[0.22, 0.14]} color="#ffe9b8" />
      </Group>
      <Ball r={0.03} at={[0.2, 0.42, 0.24]} color="#f3c85b" roughness={0.2} />
    </Group>
  );
}

const sackBody = extruded('sack-tie', 0.12, (shape) => {
  shape.moveTo(-0.2, 0);
  shape.quadraticCurveTo(0, 0.08, 0.2, 0);
  shape.lineTo(0.28, 0.2);
  shape.quadraticCurveTo(0, 0.12, -0.28, 0.2);
  shape.lineTo(-0.2, 0);
});

/** A full mail sack. `open` ones overflow with letters, and the others are tied shut. */
export function MailSack({ at, turn = 0, scale, open = false }: { at: Vec3; turn?: number; scale?: number; open?: boolean }) {
  return (
    <Group at={at} turn={[0, turn, 0]} scale={scale}>
      <Ball r={0.42} scale={[1, 0.86, 0.86]} at={[0, 0.33, 0]} color={SACK} roughness={0.75} />
      <Ball r={0.4} scale={[1.02, 0.55, 0.92]} at={[0, 0.2, 0]} color={SACK} roughness={0.75} />
      <Group at={[0, 0.34, 0.36]} turn={[-0.12, 0, 0]}>
        <Envelope size={[0.27, 0.17]} color="#f3e3bd" seal="#2f8f86" />
      </Group>
      {open ? (
        <>
          <Rod r={0.3} top={0.34} h={0.18} at={[0, 0.66, 0]} color={SACK} roughness={0.75} />
          {[[-0.16, 0.8, 0.04, 0.35], [0.03, 0.86, -0.04, -0.12], [0.18, 0.79, 0.05, -0.45], [0, 0.78, 0.14, 0.1]].map(([x, y, z, lean], i) => (
            <Group key={i} at={[x, y, z]} turn={[-0.12, 0.1 * i, lean]}>
              <Envelope size={[0.3, 0.2]} color={['#fffaf0', '#f7c9b4', '#cfe6ea', '#ffe9b8'][i]} />
            </Group>
          ))}
        </>
      ) : (
        <>
          <Part geometry={sackBody} at={[0, 0.66, 0]} color={SACK} roughness={0.75} />
          <Rod r={0.18} h={0.07} at={[0, 0.67, 0]} color={RED} />
        </>
      )}
    </Group>
  );
}

/** A brown paper parcel tied with string, standing on y = 0. */
export function Parcel({ size: [width, height, depth], at, turn = 0, color = KRAFT }: { size: Vec3; at: Vec3; turn?: number; color?: string }) {
  return (
    <Group at={at} turn={[0, turn, 0]}>
      <Box size={[width, height, depth]} at={[0, height / 2, 0]} color={color} radius={0.03} roughness={0.7} />
      <Box size={[0.035, height + 0.02, depth + 0.02]} at={[width * 0.12, height / 2, 0]} color={STRING} radius={0.01} />
      <Box size={[width + 0.02, height + 0.02, 0.035]} at={[0, height / 2, 0]} color={STRING} radius={0.01} />
      {[-1, 1].map((side) => (
        <Ball key={side} r={0.06} scale={[1.3, 0.5, 0.6]} at={[width * 0.12 + side * 0.07, height + 0.025, 0]} turn={[0, side * 0.6, 0]} color={STRING} />
      ))}
      <Box size={[0.13, 0.13, 0.01]} at={[-width * 0.28, height * 0.7, depth / 2 + 0.003]} color="#2f8f86" radius={0.004} />
    </Group>
  );
}

const STAMPS = [RED, '#2f8f86', '#2f6f9f'];
const LETTERS = ['#fffaf0', '#fff3dc', '#f7c9b4', '#cfe6ea', '#ffe9b8', '#f2dcb8'];

/** Shelves of small boxes with letters in them. The bottom is on y = 0 and it faces +z. */
export function Pigeonholes({ size: [width, height, depth], columns, rows, at, seed = 1 }: { size: Vec3; columns: number; rows: number; at?: Vec3; seed?: number }) {
  const [cell, shelf] = [width / columns, height / rows];
  const bar = Math.min(cell, shelf) * 0.1;
  const { frame, letters } = useMemo(() => {
    const random = createRandom(seed);
    const frame: Placement[] = [
      ...Array.from({ length: columns + 1 }, (_, i) => ({ at: [-width / 2 + i * cell, height / 2, 0] as const, scale: [bar, height + bar, depth] as const, color: '#b9783f' })),
      ...Array.from({ length: rows + 1 }, (_, i) => ({ at: [0, i * shelf, 0.004] as const, scale: [width + bar, bar, depth] as const, color: '#c98a50' })),
    ];
    const letters: Placement[] = [];
    for (let i = 0; i < columns * rows; i += 1) {
      const [x, y] = [-width / 2 + ((i % columns) + 0.5) * cell, Math.floor(i / columns) * shelf];
      const kind = random();
      if (kind < 0.12) continue;
      if (kind < 0.55) {
        // One faces the room, with a stamp in its corner.
        const [wide, tall] = [cell * 0.74, shelf * 0.56];
        const lean = (random() - 0.5) * 0.16;
        letters.push({ at: [x, y + bar / 2 + tall / 2, depth * 0.2], turn: [0, 0, lean], scale: [wide, tall, depth * 0.1], color: LETTERS[Math.floor(random() * LETTERS.length)] });
        letters.push({
          at: [x + wide * 0.32, y + bar / 2 + tall * 0.74 + wide * 0.32 * lean, depth * 0.255],
          turn: [0, 0, lean],
          scale: [wide * 0.18, tall * 0.3, depth * 0.03],
          color: STAMPS[Math.floor(random() * STAMPS.length)],
        });
        continue;
      }
      // Others stand on end, or lie in a pile.
      const standing = kind < 0.7;
      const count = 2 + Math.floor(random() * 3);
      for (let n = 0; n < count; n += 1) {
        const color = LETTERS[Math.floor(random() * LETTERS.length)];
        const tall = shelf * (0.52 + random() * 0.22);
        letters.push(
          standing
            ? { at: [x + (n - (count - 1) / 2) * cell * 0.19, y + bar / 2 + tall / 2, depth * 0.1], turn: [0, 0, (random() - 0.5) * 0.2], scale: [cell * 0.1, tall, depth * 0.6], color }
            : { at: [x + (random() - 0.5) * cell * 0.1, y + bar / 2 + shelf * (0.08 + n * 0.15), depth * 0.1], turn: [0, (random() - 0.5) * 0.2, 0], scale: [cell * 0.66, shelf * 0.11, depth * 0.6], color },
        );
      }
    }
    return { frame, letters };
  }, [width, height, depth, columns, rows, cell, shelf, bar, seed]);
  const block = roundedBox([1, 1, 1], 0.03);
  return (
    <Group at={at}>
      <Box size={[width, height, 0.02]} at={[0, height / 2, -depth / 2]} color="#7a4a2a" radius={0.005} />
      <Scatter geometry={block} items={frame} />
      <Scatter geometry={block} items={letters} roughness={0.7} />
    </Group>
  );
}

const WICKER = '#c98f4f';
/** An open wicker basket full of letters. */
export function LetterBasket({ at, scale }: { at: Vec3; scale?: number }) {
  const weave = useMemo<Placement[]>(
    () =>
      Array.from({ length: 4 * 18 }, (_, i) => {
        const angle = ((i % 18) / 18) * Math.PI * 2 + (Math.floor(i / 18) % 2) * 0.17;
        const row = Math.floor(i / 18);
        const r = 0.2 + row * 0.014;
        return { at: [Math.cos(angle) * r, 0.05 + row * 0.07, Math.sin(angle) * r], turn: [0, -angle, 0], scale: [0.02, 0.034, 0.05], color: i % 2 ? WICKER : '#dba765' };
      }),
    [],
  );
  return (
    <Group at={at} scale={scale}>
      <Rod r={0.2} top={0.25} h={0.28} at={[0, 0.14, 0]} color={WOOD} />
      <Scatter geometry={sphere()} items={weave} />
      {[[-0.1, 0.32, 0.06, 0.3], [0.08, 0.35, 0.02, -0.2], [0, 0.34, -0.09, 0.06]].map(([x, y, z, lean], i) => (
        <Group key={i} at={[x, y, z]} turn={[-0.15, 0.2 - i * 0.2, lean]}>
          <Envelope size={[0.27, 0.18]} color={['#fffaf0', '#ffe9b8', '#f7c9b4'][i]} />
        </Group>
      ))}
    </Group>
  );
}
