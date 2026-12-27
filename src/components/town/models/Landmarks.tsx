import { Ball, Box, Group, Part, Rod, arch, extruded, type Vec3 } from './kit';
import Sway from './Sway';
import { ArchWindow, Door, Lamp, Pot, Roof, TRIM, Tree, WOOD } from './parts';
import { LOTS } from './town-plan';

/** A workshop with a sawtooth roof, a big window and an aerial. */
function Workstation() {
  return (
    <group>
      <Box size={[5.4, 2.6, 3]} at={[0, 1.3, 0]} color="#8fb8d8" radius={0.12} />
      <Box size={[5.6, 0.2, 3.2]} at={[0, 2.65, 0]} color={TRIM} />
      {[-1.8, 0, 1.8].map((x) => (
        <Group key={x} at={[x, 2.72, 0]}>
          <Part
            geometry={extruded('saw', 2.9, (shape) => {
              shape.moveTo(-0.85, 0);
              shape.lineTo(0.85, 0);
              shape.lineTo(0.85, 1.15);
              shape.lineTo(-0.85, 0);
            })}
            color="#3f6f8f"
          />
          <Box size={[0.06, 0.8, 2.5]} at={[0.87, 0.55, 0]} color="#ffe39a" roughness={0.2} />
        </Group>
      ))}
      <Box size={[2.9, 1.7, 0.1]} at={[-0.9, 1.25, 1.52]} color={TRIM} />
      <Box size={[2.65, 1.45, 0.08]} at={[-0.9, 1.25, 1.56]} color="#2e4a63" roughness={0.15} />
      {[0, 1, 2, 3].map((i) => (
        <Box key={i} size={[1.5 - (i % 2) * 0.5, 0.09, 0.03]} at={[-1.3 - (i % 2) * 0.25, 1.75 - i * 0.3, 1.61]} color={['#7fe0a0', '#ffd25e', '#7fd0ff', '#f2667a'][i]} />
      ))}
      <Door at={[1.6, 0, 1.5]} color="#e0a93b" width={0.9} height={1.5} />
      <Rod r={0.05} h={2.4} at={[2.3, 3.9, -1]} color="#38505a" />
      {[4.4, 4.9].map((y) => (
        <Box key={y} size={[0.9, 0.07, 0.07]} at={[2.3, y, -1]} color="#38505a" />
      ))}
      <Ball r={0.14} at={[2.3, 5.2, -1]} color="#f2667a" />
      <Group at={[-3.2, 0, 2]}>
        <Box size={[1.2, 0.12, 0.7]} at={[0, 0.75, 0]} color={WOOD} />
        <Box size={[0.6, 0.4, 0.05]} at={[0, 1.02, -0.1]} color="#38505a" />
        {[-0.5, 0.5].map((x) => (
          <Box key={x} size={[0.09, 0.75, 0.6]} at={[x, 0.37, 0]} color={WOOD} />
        ))}
      </Group>
    </group>
  );
}

function Table({ at, shade }: { at: Vec3; shade: string }) {
  return (
    <Group at={at}>
      <Rod r={0.05} h={1.5} at={[0, 0.75, 0]} color="#38505a" />
      <Rod r={0.5} h={0.07} at={[0, 0.66, 0]} color="#fffaf0" />
      <Rod r={0.95} top={0.04} h={0.45} sides={12} at={[0, 1.65, 0]} color={shade} />
      {[-0.7, 0.7].map((x) => (
        <Rod key={x} r={0.22} h={0.4} at={[x, 0.2, 0]} color={WOOD} />
      ))}
    </Group>
  );
}

/** A trattoria with a striped awning, outdoor tables and a smoking oven chimney. */
function Restaurant() {
  return (
    <group>
      <Box size={[5, 3.2, 3]} at={[0, 1.6, 0]} color="#f08f6e" radius={0.12} />
      <Box size={[5.15, 0.18, 3.15]} at={[0, 3.25, 0]} color={TRIM} />
      <Roof width={5} depth={3} rise={1.35} wall="#f08f6e" at={[0, 3.32, 0]} seed={13} />
      <Door at={[0, 0, 1.5]} color="#3f7d55" width={0.9} height={1.45} />
      <ArchWindow at={[-1.55, 0.4, 1.5]} width={1} height={1.15} />
      <ArchWindow at={[1.55, 0.4, 1.5]} width={1} height={1.15} />
      {[-1.6, 0, 1.6].map((x) => (
        <ArchWindow key={x} at={[x, 2.3, 1.5]} width={0.42} height={0.62} flowers />
      ))}
      {Array.from({ length: 11 }, (_, i) => (
        <Group key={i} at={[-2.3 + i * 0.46, 1.95, 1.95]} turn={[0.45, 0, 0]}>
          <Box size={[0.45, 0.09, 1]} color={i % 2 ? '#fffaf0' : '#c0473a'} />
          <Ball r={0.2} scale={[1.1, 0.6, 0.4]} at={[0, -0.03, 0.5]} color={i % 2 ? '#fffaf0' : '#c0473a'} />
        </Group>
      ))}
      <Box size={[0.8, 2.2, 0.8]} at={[1.7, 4.4, -0.6]} color="#d98a62" />
      <Box size={[1, 0.2, 1]} at={[1.7, 5.55, -0.6]} color={TRIM} />
      <Table at={[-2.6, 0, 3.6]} shade="#c0473a" />
      <Table at={[0.2, 0, 4.4]} shade="#ffd25e" />
      <Table at={[2.8, 0, 3.5]} shade="#3f7d55" />
    </group>
  );
}

/** The post office, under the town's clock tower. */
function PostOffice() {
  return (
    <group>
      <Box size={[4.6, 2.5, 2.8]} at={[0.9, 1.25, 0]} color="#fbefd8" radius={0.12} />
      <Box size={[4.75, 0.18, 2.95]} at={[0.9, 2.55, 0]} color={TRIM} />
      <Roof width={4.6} depth={2.8} rise={1.15} wall="#fbefd8" at={[0.9, 2.62, 0]} seed={19} />
      <Door at={[0.4, 0, 1.4]} color="#c0473a" width={0.95} height={1.5} />
      <ArchWindow at={[2.3, 0.5, 1.4]} width={0.8} height={1.1} shutters="#c0473a" />
      {/* Envelope sign. */}
      <Group at={[0.4, 2.12, 1.48]}>
        <Box size={[1.1, 0.7, 0.1]} color="#fffaf0" />
        {[-1, 1].map((side) => (
          <Box key={side} size={[0.66, 0.07, 0.04]} at={[side * 0.26, 0.11, 0.07]} turn={[0, 0, side * 0.45]} color="#c0473a" />
        ))}
        <Ball r={0.1} at={[0, -0.02, 0.07]} scale={[1, 1, 0.5]} color="#c0473a" />
      </Group>

      <Box size={[2, 6.4, 2]} at={[-2.4, 3.2, 0]} color="#e2735a" radius={0.12} />
      <Box size={[2.25, 0.2, 2.25]} at={[-2.4, 6.45, 0]} color={TRIM} />
      <Rod r={0.75} h={0.12} at={[-2.4, 5.4, 1.02]} turn={[Math.PI / 2, 0, 0]} color={TRIM} />
      <Rod r={0.62} h={0.12} at={[-2.4, 5.4, 1.06]} turn={[Math.PI / 2, 0, 0]} color="#fffaf0" />
      <Box size={[0.08, 0.45, 0.04]} at={[-2.4, 5.6, 1.14]} color="#38505a" />
      <Box size={[0.36, 0.08, 0.04]} at={[-2.26, 5.4, 1.14]} color="#38505a" />
      <Part geometry={arch(0.7, 1.1, 0.1)} at={[-2.4, 3, 1]} color="#5a3a30" />
      <Rod r={1.7} top={0.05} h={2} sides={4} at={[-2.4, 7.55, 0]} turn={[0, Math.PI / 4, 0]} color="#2f8f86" />
      <Ball r={0.16} at={[-2.4, 8.7, 0]} color="#f3c85b" roughness={0.2} />

      <Group at={[2.9, 0, 2.6]}>
        <Rod r={0.34} h={0.9} at={[0, 0.45, 0]} color="#c0473a" />
        <Ball r={0.34} at={[0, 0.9, 0]} color="#c0473a" />
        <Box size={[0.36, 0.07, 0.05]} at={[0, 0.7, 0.33]} color="#38505a" />
      </Group>
    </group>
  );
}

export default function Landmarks() {
  const places = [
    { lot: LOTS.workstation, Building: Workstation },
    { lot: LOTS.restaurant, Building: Restaurant },
    { lot: LOTS.postOffice, Building: PostOffice },
  ];
  return (
    <group>
      {places.map(({ lot, Building }) => (
        <Group key={lot.at[0]} at={lot.at}>
          <Group at={[0, 0, -1.8]} scale={1.2}>
            <Building />
          </Group>
          <Lamp at={[-4, 0, 3.6]} />
          <Lamp at={[4, 0, 3.6]} />
          <Sway at={[-4.3, 0, -1.5]} tilt={[0, 0, 0.025]} phase={lot.at[0]}>
            <Tree at={[0, 0, 0]} scale={1.3} />
          </Sway>
          <Sway at={[4.4, 0, -2]} tilt={[0, 0, 0.025]} phase={lot.at[0] + 2}>
            <Tree at={[0, 0, 0]} scale={1.1} />
          </Sway>
          <Pot at={[-1.6, 0, 1.2]} bloom="#f2667a" />
          <Pot at={[1.8, 0, 1.2]} bloom="#ffd25e" />
        </Group>
      ))}
    </group>
  );
}
