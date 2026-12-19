import { createContext, useContext, type ReactNode } from 'react';
import type { HabitatObjectRecord, HabitatStageValue } from './contracts';
import { getHabitatObject } from './layout';

// Blockout materials: warm wood, cream hay bedding, and a lighter strip for the open corridor.
export const BEDDING = '#e6d3a3';
export const CORRIDOR_FLOOR = '#f1e4c0';
export const WOOD = '#8a5a30';

// A consumer sees the shared layout through this context, never through the scene's meshes.
export const HabitatStageContext = createContext<HabitatStageValue | null>(null);

/** The shared layout and presentation snapshots, for scene children rendered inside the stage. */
export function useHabitatStage(): HabitatStageValue {
  const stage = useContext(HabitatStageContext);
  if (!stage) throw new Error('useHabitatStage must be used inside the Habitat Stage.');
  return stage;
}

/** The record for `id` in the stage's layout, for sizing a part to where its object rests. */
export function useHabitatRecord(id: string): HabitatObjectRecord {
  return getHabitatObject(useHabitatStage().layout, id);
}

/** Places its children at the rest transform of the object with this id. Animate beneath it, never on it. */
export function HabitatObject({ id, children }: { id: string; children?: ReactNode }) {
  const { rest } = useHabitatRecord(id);
  return (
    <group position={[...rest.position]} rotation={[0, rest.rotationY, 0]}>
      {children}
    </group>
  );
}
