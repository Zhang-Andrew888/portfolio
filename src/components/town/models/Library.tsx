import { LatheGeometry, Vector2 } from 'three';
import { Ball, Box, Group, Part, Rod, type Vec3 } from './kit';
import { ArchWindow, Door, Roof, TRIM, WOOD } from './parts';

const WALL = '#f6d38b';
const STONE = '#d9cdb8';

const dome = new LatheGeometry(
  [[0.86, 0], [0.82, 0.1], [0.74, 0.34], [0.55, 0.62], [0.3, 0.84], [0.09, 0.98], [0, 1.02]].map(([x, y]) => new Vector2(x, y)),
  32,
);

function BookStack({ at, turn = 0 }: { at: Vec3; turn?: number }) {
  return (
    <Group at={at} turn={[0, turn, 0]}>
      {['#c0473a', '#2f6f8f', '#e0a93b', '#4f8a5b'].map((color, i) => (
        <Group key={color} at={[0, 0.07 + i * 0.13, 0]} turn={[0, ((i % 3) - 1) * 0.22, 0]}>
          <Box size={[0.46 - i * 0.03, 0.12, 0.34]} color={color} />
          <Box size={[0.42 - i * 0.03, 0.075, 0.02]} at={[0, 0, 0.17]} color={TRIM} />
        </Group>
      ))}
    </Group>
  );
}

/** A big open book over the door: the library's sign, with no words needed. */
function BookEmblem({ at }: { at: Vec3 }) {
  return (
    <Group at={at}>
      {[-1, 1].map((side) => (
        <Group key={side} at={[side * 0.19, 0, 0]} turn={[0, -side * 0.3, side * 0.12]}>
          <Box size={[0.42, 0.46, 0.07]} color="#2f6f8f" />
          <Box size={[0.36, 0.39, 0.06]} at={[-side * 0.015, 0.01, 0.035]} color="#fffaf0" />
          {[0.1, 0.01, -0.08].map((y) => (
            <Box key={y} size={[0.24, 0.028, 0.02]} at={[-side * 0.015, y, 0.07]} color="#b9a98e" />
          ))}
        </Group>
      ))}
    </Group>
  );
}

export default function Library() {
  return (
    <group>
      <Box size={[4.3, 0.18, 2.5]} at={[0, 0.09, 0]} color={STONE} />
      <Box size={[4, 2.1, 2.1]} at={[0, 1.22, 0]} color={WALL} radius={0.1} />
      <Box size={[4.14, 0.16, 2.24]} at={[0, 2.27, 0]} color={TRIM} />
      <Roof width={4} depth={2.1} rise={1.05} wall={WALL} at={[0, 2.33, 0]} seed={3} />

      {/* Entrance bay with its own gable. */}
      <Box size={[1.5, 2.3, 0.6]} at={[0, 1.32, 1.1]} color="#fbe3a8" radius={0.08} />
      <Box size={[1.64, 0.14, 0.72]} at={[0, 2.5, 1.1]} color={TRIM} />
      <Roof width={0.75} depth={1.6} rise={0.7} wall="#fbe3a8" at={[0, 2.56, 1.02]} turn={[0, Math.PI / 2, 0]} seed={4} />
      <Door at={[0, 0.18, 1.41]} color="#2f7d78" width={0.72} height={1.3} />
      <BookEmblem at={[0, 1.96, 1.46]} />
      {[-0.62, 0.62].map((x) => (
        <Group key={x} at={[x, 0.18, 1.5]}>
          <Box size={[0.24, 0.1, 0.24]} at={[0, 0.05, 0]} color={STONE} />
          <Rod r={0.085} top={0.07} h={1.35} at={[0, 0.77, 0]} color={TRIM} />
          <Box size={[0.22, 0.1, 0.22]} at={[0, 1.49, 0]} color={STONE} />
        </Group>
      ))}
      {[0.14, 0.05].map((y, i) => (
        <Box key={y} size={[1.7 + i * 0.35, 0.09, 0.45 + i * 0.3]} at={[0, y, 1.5 + i * 0.05]} color={STONE} />
      ))}

      {[-1.36, 1.36].map((x, i) => (
        <ArchWindow key={x} at={[x, 0.55, 1.05]} width={0.82} height={1.35} books={11 + i} />
      ))}
      <ArchWindow at={[2.01, 0.8, 0]} turn={[0, Math.PI / 2, 0]} width={0.6} height={1} books={21} />

      {/* Reading tower. */}
      <Group at={[-2.25, 0, -0.15]}>
        <Rod r={0.86} top={0.8} h={3.4} at={[0, 1.7, 0]} color={WALL} />
        <Rod r={0.92} h={0.18} at={[0, 0.09, 0]} color={STONE} />
        <Rod r={0.9} h={0.16} at={[0, 3.42, 0]} color={TRIM} />
        <Part geometry={dome} color="#2f8f86" at={[0, 3.5, 0]} />
        <Rod r={0.03} h={0.42} at={[0, 4.68, 0]} color="#f3c85b" />
        <Ball r={0.09} at={[0, 4.9, 0]} color="#f3c85b" roughness={0.2} />
        <ArchWindow at={[0, 2.35, 0.79]} width={0.42} height={0.68} />
        <ArchWindow at={[0, 0.8, 0.81]} width={0.46} height={0.8} books={31} />
        <ArchWindow at={[-0.58, 1.75, 0.58]} turn={[0, -Math.PI / 4, 0]} width={0.36} height={0.6} />
      </Group>

      <Box size={[0.34, 0.9, 0.34]} at={[1.3, 3.15, -0.45]} color="#d98a62" />
      <Box size={[0.44, 0.12, 0.44]} at={[1.3, 3.64, -0.45]} color={TRIM} />

      <BookStack at={[1.05, 0.18, 1.62]} turn={-0.3} />
      {/* Outdoor book cart. */}
      <Group at={[2.05, 0, 1.55]} turn={[0, -0.25, 0]}>
        <Box size={[0.95, 0.1, 0.45]} at={[0, 0.42, 0]} color={WOOD} />
        {['#c0473a', '#e0a93b', '#4f8a5b', '#7b4f8c', '#2f6f8f', '#d9713c', '#f1e3c2'].map((color, i) => (
          <Box key={color} size={[0.095, 0.26 + (i % 3) * 0.04, 0.28]} at={[-0.36 + i * 0.12, 0.62 + (i % 3) * 0.02, 0]} color={color} />
        ))}
        <Box size={[0.85, 0.16, 0.36]} at={[0, 0.31, 0]} color="#a9603a" />
        {[-0.34, 0.34].map((x) => (
          <Group key={x} at={[x, 0.2, 0.24]} turn={[Math.PI / 2, 0, 0]}>
            <Rod r={0.18} h={0.07} color={WOOD} />
            <Rod r={0.06} h={0.1} color="#f3c85b" />
          </Group>
        ))}
      </Group>
    </group>
  );
}
