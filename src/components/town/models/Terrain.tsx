import { useMemo } from 'react';
import { createRandom } from '../../../scripts/random';
import { Ball, Box, Scatter, arch, roundedBox, sphere, type Placement } from './kit';
import { LOTS, OLD_WORKSTATION, SEA_LEVEL, STAIRS, TERRACES, isClear, isOpen } from './town-plan';

const WALL = '#d3ac80';
const EDGE = '#fff3dc';

/** Rounded hills behind the town: [x, z, radius, height]. */
const HILLS = [
  [-38, -48, 20, 15], [-12, -58, 24, 22], [18, -56, 22, 19], [42, -44, 19, 14],
  [-60, -34, 18, 9], [62, -30, 18, 8], [2, -70, 30, 27],
] as const;

export default function Terrain() {
  const { arches, steps, patches, woods } = useMemo(() => {
    const random = createRandom(3);
    const arches: Placement[] = [];
    const steps: Placement[] = [];
    const patches: Placement[] = [];
    const woods: Placement[] = [];

    TERRACES.forEach((terrace, level) => {
      const base = level === 0 ? SEA_LEVEL : TERRACES[level - 1].top;
      const rise = terrace.top - base;
      // Arches along the wall below each terrace.
      for (let x = -terrace.half + 2.4; x < terrace.half - 2; x += 3.2) {
        if (STAIRS.some((stair) => Math.abs(x - stair) < 2.2)) continue;
        arches.push({ at: [x, base, terrace.front + 0.02], scale: [1, rise / 2.5, 1], color: EDGE });
        arches.push({ at: [x, base, terrace.front + 0.06], scale: [0.78, (rise / 2.5) * 0.88, 1], color: '#6b5240' });
      }
      const count = level === 0 ? 0 : Math.round(rise / 0.25);
      for (const stair of STAIRS) {
        for (let i = 0; i < count; i += 1) {
          steps.push({
            at: [stair, terrace.top - 0.12 - i * 0.25, terrace.front + 0.18 + i * 0.3],
            scale: [2.4, 0.25, 0.36],
            color: i % 2 ? '#e3d3b4' : '#f3e6cb',
          });
        }
      }
    });

    for (const [x, z, radius, height] of HILLS) {
      for (let i = 0; i < 130; i += 1) {
        const angle = random() * Math.PI * 2;
        const reach = 0.2 + random() * 0.78;
        const size = 0.8 + random() * 1.2;
        woods.push({
          at: [x + Math.cos(angle) * radius * reach, SEA_LEVEL + height * Math.sqrt(1 - reach * reach) + size * 0.3, z + Math.sin(angle) * radius * reach],
          scale: [size, size, size],
          color: ['#5fae4e', '#4f9a45', '#7cc25a', '#3f7d55'][Math.floor(random() * 4)],
        });
      }
    }

    // Cobbled streets along each row of houses, and greenery beside them.
    for (const terrace of TERRACES) {
      for (const row of terrace.rows) {
        const street = row + 1.9;
        for (let x = -terrace.half + 0.7; x < terrace.half - 0.6; x += 0.62) {
          for (const z of [-0.33, 0.33]) {
            if (street + z > terrace.front - 0.4 || isOpen(x, street + z)) continue;
            patches.push({
              at: [x + z * 0.4, terrace.top + 0.02, street + z],
              turn: [0, (random() - 0.5) * 0.2, 0],
              scale: [0.56, 0.07, 0.58],
              color: ['#cdb08a', '#c4a57f', '#d6bb95', '#bd9f7b'][Math.floor(random() * 4)],
            });
          }
          if (random() < 0.16 && !isOpen(x, street - 0.95)) {
            const size = 0.18 + random() * 0.2;
            woods.push({
              at: [x, terrace.top + size * 0.6, street - 0.95],
              scale: [size, size, size],
              color: ['#5fae4e', '#4f9a45', '#7cc25a', '#f2667a', '#ffd25e'][Math.floor(random() * 5)],
            });
          }
        }
      }
    }

    const ground = patches.filter(isClear);
    const greenery = woods.filter(isClear);

    // Paving in front of each place. The train station comes last, so the others keep their colors.
    for (const lot of [LOTS.workstation, LOTS.restaurant, LOTS.postOffice, LOTS.trainStation]) {
      for (let x = -lot.width / 2 + 1; x < lot.width / 2 - 0.8; x += 0.62) {
        for (let z = -2; z < 4.4; z += 0.62) {
          ground.push({
            at: [lot.at[0] + x, lot.at[1] + 0.02, lot.at[2] + z],
            turn: [0, (random() - 0.5) * 0.2, 0],
            scale: [0.56, 0.07, 0.56],
            color: ['#e8d3ae', '#ddc49c', '#efe0c0', '#d5bb95'][Math.floor(random() * 4)],
          });
        }
      }
    }
    // The street over the workstation's old ground, which was skipped above.
    const { at: old, width } = OLD_WORKSTATION;
    for (let x = -width / 2 + 0.2; x < width / 2; x += 0.62) {
      ground.push({
        at: [old[0] + x, old[1] + 0.02, TERRACES[1].front - 0.83],
        turn: [0, (random() - 0.5) * 0.2, 0],
        scale: [0.56, 0.07, 0.58],
        color: ['#cdb08a', '#c4a57f', '#d6bb95', '#bd9f7b'][Math.floor(random() * 4)],
      });
    }
    return { arches, steps, patches: ground, woods: greenery };
  }, []);

  return (
    <group>
      {TERRACES.map((terrace, level) => {
        const base = level === 0 ? SEA_LEVEL - 0.6 : TERRACES[level - 1].top - 0.4;
        const height = terrace.top - base;
        const depth = terrace.front - terrace.back;
        const z = (terrace.front + terrace.back) / 2;
        return (
          <group key={terrace.top}>
            <Box size={[terrace.half * 2, height, depth]} at={[0, base + height / 2 - 0.08, z]} color={WALL} radius={0.3} />
            <Box size={[terrace.half * 2 - 0.3, 0.16, depth - 0.3]} at={[0, terrace.top - 0.08, z]} color="#ead7b0" radius={0.07} />
            <Box size={[terrace.half * 2, 0.22, 0.34]} at={[0, terrace.top, terrace.front - 0.17]} color={EDGE} />
          </group>
        );
      })}
      <Box size={[89, 0.3, 16]} at={[0, SEA_LEVEL, -2.3]} color="#dff4f8" radius={0.14} />
      {HILLS.map(([x, z, radius, height]) => (
        <Ball key={`${x}:${z}`} r={1} scale={[radius, height, radius]} at={[x, SEA_LEVEL, z]} color="#79b357" roughness={0.8} />
      ))}
      <Scatter geometry={arch(1.5, 1.9, 0.05)} items={arches} />
      <Scatter geometry={roundedBox([1, 1, 1], 0.08)} items={steps} />
      <Scatter geometry={roundedBox([1, 1, 1], 0.12)} items={patches} roughness={0.6} />
      <Scatter geometry={sphere()} items={woods} roughness={0.7} />
    </group>
  );
}
