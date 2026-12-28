import type { ReactNode } from 'react';
import { Group, type Vec3 } from './kit';
import Sway from './Sway';
import { Lamp, Pot, Tree } from './parts';
import PostOffice from './PostOffice';
import Restaurant from './Restaurant';
import { IRON } from './station-look';
import TrainStation from './TrainStation';
import Workstation from './Workstation';
import { LOTS } from './town-plan';

export default function Landmarks() {
  const places: {
    lot: (typeof LOTS)[keyof typeof LOTS];
    Building: () => ReactNode;
    pots: readonly [Vec3, Vec3];
    lamps: readonly number[];
    /** The color of the lamp posts. */
    iron?: string;
    trees?: readonly [Vec3, Vec3];
  }[] = [
    // Pots stand by the door, and lamps and trees clear of the building and its yard.
    { lot: LOTS.trainStation, Building: TrainStation, pots: [[-1.35, 0, 3.95], [1.35, 0, 3.95]], lamps: [-3.12, 3.12], iron: IRON, trees: [[-4.4, 0, -4.1], [6.8, 0, 2.3]] },
    { lot: LOTS.workstation, Building: Workstation, pots: [[1.05, 0, 0.55], [2.75, 0, 0.55]], lamps: [-4, 5.7] },
    { lot: LOTS.restaurant, Building: Restaurant, pots: [[-2.75, 0, 0.5], [-1, 0, 0.5]], lamps: [-5.2, 5.2] },
    { lot: LOTS.postOffice, Building: PostOffice, pots: [[-1.4, 0, 0.55], [0.1, 0, 0.55]], lamps: [4.7], trees: [[-4.75, 0, -1.4], [4.75, 0, -2]] },
  ];
  return (
    <group>
      {places.map(({ lot, Building, pots, lamps, iron, trees = [[-4.3, 0, -1.5], [4.4, 0, -2]] }) => (
        <Group key={lot.at[0]} at={lot.at}>
          <Group at={[0, 0, -1.8]} scale={1.2}>
            <Building />
          </Group>
          {lamps.map((x) => (
            <Lamp key={x} at={[x, 0, 3.6]} color={iron} />
          ))}
          <Sway at={trees[0]} tilt={[0, 0, 0.025]} phase={lot.at[0]}>
            <Tree at={[0, 0, 0]} scale={1.3} />
          </Sway>
          <Sway at={trees[1]} tilt={[0, 0, 0.025]} phase={lot.at[0] + 2}>
            <Tree at={[0, 0, 0]} scale={1.1} />
          </Sway>
          <Pot at={pots[0]} bloom="#f2667a" />
          <Pot at={pots[1]} bloom="#ffd25e" />
        </Group>
      ))}
    </group>
  );
}
