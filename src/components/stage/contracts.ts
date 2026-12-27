import type { ComponentType } from 'react';
import type { SectionId } from '../../data/sections';

export type StageState = 'loading' | 'ready' | 'off';
export type PropState = 'hidden' | 'popping' | 'shown' | 'sinking';
export type HerdState = 'away' | 'arriving' | 'lingering' | 'paused' | 'still';

/** Every Cage Prop is modeled in this box: x and z in [-0.5, 0.5], y in [0, 1], base on y = 0, front facing +z. */
export const PROP_UNIT_BOX = { min: [-0.5, 0, -0.5], max: [0.5, 1, 0.5] } as const;

export interface PropFraming {
  /** Camera distance from `lookAt` along the view direction, in world units. */
  distance: number;
  /** Camera elevation above the horizon, in radians. 0.35 is the default. */
  elevation: number;
  lookAt: readonly [x: number, y: number, z: number];
}

export interface CagePropProps {
  /** False under reduced motion: draw the neutral pose and never animate. */
  motion: boolean;
  /** True while the slot is `popping` or `shown`: idle motion runs only then. */
  shown: boolean;
}

export interface CagePropDefinition {
  id: SectionId;
  Component: ComponentType<CagePropProps>;
  framing: PropFraming;
}

export interface CageFloorSize {
  /** The walkable rectangle on the ground plane, centered on the origin, in world units. It is always fully visible. */
  width: number; // x from -width/2 to width/2
  depth: number; // z from -depth/2 to depth/2
}

export interface HerdProps {
  floor: CageFloorSize;
  motion: boolean;
  /** Wheek at Me is in view, by the same rule as the pop-up. */
  inView: boolean;
  onStateChange(state: HerdState): void;
  /** The Cage Floor element, where Visitor play listens and puts its controls. */
  host?: HTMLElement;
  /** Asks for one more frame; needed only while Visitor play is in progress. */
  wake?(): void;
}
