import ActivityBlockout from './ActivityBlockout';
import ContactBlockout from './ContactBlockout';
import type { Footprint, HabitatLayout } from './contracts';
import { BEDDING, CORRIDOR_FLOOR, WOOD } from './HabitatStageContext';
import HomeBlockout from './HomeBlockout';
import ProjectLoftBlockout from './ProjectLoftBlockout';
import ScalePiggies from './ScalePiggies';

function Slab({ bounds, y, height, color }: { bounds: Footprint; y: number; height: number; color: string }) {
  return (
    <mesh position={[(bounds.minX + bounds.maxX) / 2, y + height / 2, (bounds.minZ + bounds.maxZ) / 2]}>
      <boxGeometry args={[bounds.maxX - bounds.minX, height, bounds.maxZ - bounds.minZ]} />
      <meshStandardMaterial color={color} />
    </mesh>
  );
}

/** The cage's bedding floor, the open corridor across it, and a low wooden wall all round. */
function Cage({ layout }: { layout: HabitatLayout }) {
  const { width, depth, wallHeight, floorY } = layout.cage;
  const [halfW, halfD, thick] = [width / 2, depth / 2, 0.15];
  // The front wall is lower still, so the camera sees over it into the cage.
  const frontHeight = wallHeight / 2;
  const walls: [Footprint, number][] = [
    [{ minX: -halfW - thick, maxX: halfW + thick, minZ: -halfD - thick, maxZ: -halfD }, wallHeight],
    [{ minX: -halfW - thick, maxX: halfW + thick, minZ: halfD, maxZ: halfD + thick }, frontHeight],
    [{ minX: -halfW - thick, maxX: -halfW, minZ: -halfD, maxZ: halfD }, wallHeight],
    [{ minX: halfW, maxX: halfW + thick, minZ: -halfD, maxZ: halfD }, wallHeight],
  ];
  return (
    <group>
      <Slab bounds={{ minX: -halfW, maxX: halfW, minZ: -halfD, maxZ: halfD }} y={floorY - 0.1} height={0.1} color={BEDDING} />
      {layout.corridor.map((strip, index) => (
        <Slab key={index} bounds={strip} y={floorY} height={0.01} color={CORRIDOR_FLOOR} />
      ))}
      {walls.map(([bounds, height], index) => (
        <Slab key={index} bounds={bounds} y={floorY} height={height} color={WOOD} />
      ))}
    </group>
  );
}

/** Everything in the cage, as simple forms placed through the shared layout's object records. */
export default function HabitatBlockout({ layout }: { layout: HabitatLayout }) {
  return (
    <group>
      <Cage layout={layout} />
      <HomeBlockout />
      <ProjectLoftBlockout />
      <ActivityBlockout />
      <ContactBlockout />
      <ScalePiggies />
    </group>
  );
}
