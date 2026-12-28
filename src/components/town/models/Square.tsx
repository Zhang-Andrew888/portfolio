import { useMemo } from 'react';
import { createRandom } from '../../../scripts/random';
import { Ball, Box, Group, Rod, Scatter, roundedBox, type Placement, type Vec3 } from './kit';
import Library from './Library';
import Sway from './Sway';
import { Cypress, Lamp, Pot, TRIM, Tree, WOOD } from './parts';

const GROUND = { width: 13, depth: 9.4 };
const STONES = ['#e8d3ae', '#ddc49c', '#efe0c0', '#d5bb95'];

function Cobbles() {
  const items = useMemo(() => {
    const random = createRandom(5);
    const stones: Placement[] = [];
    const step = 0.34;
    for (let row = 0; row * step < GROUND.depth - 0.5; row += 1) {
      for (let column = 0; column * step < GROUND.width - 0.6; column += 1) {
        stones.push({
          at: [
            -GROUND.width / 2 + 0.4 + column * step + (row % 2) * 0.17,
            random() * 0.012,
            -GROUND.depth / 2 + 0.4 + row * step,
          ],
          turn: [0, (random() - 0.5) * 0.25, 0],
          scale: [0.85 + random() * 0.2, 1, 0.85 + random() * 0.2],
          color: STONES[Math.floor(random() * STONES.length)],
        });
      }
    }
    return stones;
  }, []);
  return <Scatter geometry={roundedBox([0.32, 0.07, 0.32], 0.035)} items={items} roughness={0.6} />;
}

function Laundry() {
  const clothes = ['#f2667a', '#fffaf0', '#5fa8cf', '#ffd25e'];
  return (
    <Group at={[4.1, 0, -0.15]}>
      {[-1, 1].map((side) => (
        <Rod key={side} r={0.04} h={1.35} at={[side, 0.67, 0]} color={WOOD} />
      ))}
      <Rod r={0.012} h={2} at={[0, 1.3, 0]} turn={[0, 0, Math.PI / 2]} color="#f7f1e1" />
      {clothes.map((color, i) => (
        <Sway key={color} at={[-0.66 + i * 0.44, 1.3, 0]} tilt={[0.3, 0, 0]} speed={2.2} phase={i * 1.7}>
          <Box size={[0.3, i % 2 ? 0.5 : 0.36, 0.035]} at={[0, i % 2 ? -0.26 : -0.19, 0]} color={color} />
        </Sway>
      ))}
    </Group>
  );
}

function FlowerBed({ at, length }: { at: Vec3; length: number }) {
  const count = Math.floor(length / 0.2);
  return (
    <Group at={at}>
      <Box size={[length, 0.14, 0.38]} at={[0, 0.07, 0]} color={TRIM} />
      {Array.from({ length: count }, (_, i) => (
        <Group key={i} at={[-length / 2 + 0.12 + (i * (length - 0.24)) / (count - 1), 0.17, (i % 2) * 0.1 - 0.05]}>
          <Ball r={0.13} color={i % 2 ? '#5f9a45' : '#6fae4c'} />
          <Ball r={0.055} at={[0, 0.12, 0.05]} color={['#f2667a', '#ffd25e', '#ffffff', '#b58ae0'][i % 4]} />
        </Group>
      ))}
    </Group>
  );
}

function Fountain({ at }: { at: Vec3 }) {
  return (
    <Group at={at}>
      <Rod r={0.95} top={0.9} h={0.26} sides={32} at={[0, 0.13, 0]} color="#e3d3b4" />
      <Rod r={0.76} h={0.04} sides={32} at={[0, 0.27, 0]} color="#63c3dc" roughness={0.1} />
      <Rod r={0.16} top={0.11} h={0.6} at={[0, 0.55, 0]} color={TRIM} />
      <Rod r={0.2} top={0.42} h={0.16} at={[0, 0.88, 0]} color="#e3d3b4" />
      <Ball r={0.13} at={[0, 1.08, 0]} color="#8ad6ea" roughness={0.1} />
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <Ball key={i} r={0.045} at={[Math.cos(i) * 0.5, 0.62 - (i % 2) * 0.14, Math.sin(i) * 0.5]} color="#b8ecf7" roughness={0.1} />
      ))}
    </Group>
  );
}

/** The library's square on the waterfront. */
export default function Square() {
  const floor = 0.05;

  return (
    <group>
      <Cobbles />
      <Group at={[0.1, floor, -2.1]}>
        <Library />
      </Group>
      <Sway at={[-5.4, floor, -3.4]} tilt={[0, 0, 0.022]} phase={-5.4}>
        <Tree at={[0, 0, 0]} scale={1.25} />
      </Sway>
      <Sway at={[5.4, floor, -3.2]} tilt={[0, 0, 0.022]} phase={5.4}>
        <Tree at={[0, 0, 0]} scale={1.1} />
      </Sway>
      <Sway at={[-5.8, floor, 2.6]} tilt={[0, 0, 0.022]} phase={-5.8}>
        <Tree at={[0, 0, 0]} />
      </Sway>
      <Sway at={[5.6, floor, 2.2]} tilt={[0, 0, 0.022]} phase={5.6}>
        <Tree at={[0, 0, 0]} scale={0.9} />
      </Sway>
      <Sway at={[-3.5, floor, -3.8]} tilt={[0, 0, 0.022]} phase={-3.5}>
        <Cypress at={[0, 0, 0]} scale={1.3} />
      </Sway>
      <Sway at={[3.1, floor, -3.6]} tilt={[0, 0, 0.022]} phase={3.1}>
        <Cypress at={[0, 0, 0]} scale={1.15} />
      </Sway>
      <Sway at={[3.7, floor, -3.9]} tilt={[0, 0, 0.022]} phase={3.7}>
        <Cypress at={[0, 0, 0]} scale={0.9} />
      </Sway>
      <Lamp at={[-2.95, floor, 0.45]} />
      <Lamp at={[2.9, floor, 1.1]} />
      <Lamp at={[-5.9, floor, 4.1]} />
      <Pot at={[-1.3, floor, 0.1]} bloom="#f2667a" />
      <Pot at={[-4.1, floor, 1.9]} bloom="#ffd25e" />
      <Pot at={[3.9, floor, -1.5]} bloom="#ffffff" />
      <Laundry />
      <Fountain at={[-2.4, floor, 1.9]} />
      <FlowerBed at={[-1.55, floor, -0.35]} length={0.9} />
      <FlowerBed at={[3.5, floor, -0.6]} length={1.1} />
      <FlowerBed at={[0, floor, -4.15]} length={5} />

      {/* Bench. */}
      <Group at={[-4.5, floor, 3.3]} turn={[0, 0.35, 0]}>
        <Box size={[1.1, 0.08, 0.4]} at={[0, 0.3, 0]} color={WOOD} />
        <Box size={[1.1, 0.3, 0.07]} at={[0, 0.55, -0.18]} color={WOOD} />
        {[-0.45, 0.45].map((x) => (
          <Box key={x} size={[0.08, 0.3, 0.34]} at={[x, 0.15, 0]} color="#38505a" />
        ))}
      </Group>
    </group>
  );
}
