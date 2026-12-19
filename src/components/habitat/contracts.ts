import type { PresentationState } from '../../scripts/habitat-presentation';

/** Why the 3D stage is unavailable. The portfolio's HTML works whatever the reason. */
export type FallbackReason = 'unsupported' | 'initialization-failed' | 'context-lost';

export type StageStatus =
  | { kind: 'loading' }
  | { kind: 'ready' }
  | { kind: 'fallback'; reason: FallbackReason };

export interface StageLifecycle {
  status(): StageStatus;
  /** The scene has initialized and can render. Only counts while still loading. */
  ready(): void;
  /** The stage cannot continue. Fallback is final for the visit: nothing retries. */
  fail(reason: FallbackReason): void;
  /** Teardown. Later reports are ignored, including the context loss teardown itself causes. */
  dispose(): void;
}

/** Tracks the stage's status and reports each change once. `loading` moves to `ready` or `fallback`; `ready` can only move to `fallback`. */
export function createStageLifecycle(onChange: (status: StageStatus) => void): StageLifecycle {
  let status: StageStatus = { kind: 'loading' };
  let disposed = false;

  const settle = (next: StageStatus) => {
    status = next;
    onChange(next);
  };

  return {
    status: () => status,
    ready() {
      if (!disposed && status.kind === 'loading') settle({ kind: 'ready' });
    },
    fail(reason) {
      if (!disposed && status.kind !== 'fallback') settle({ kind: 'fallback', reason });
    },
    dispose() {
      disposed = true;
    },
  };
}

/** Maps whatever the scene failed with to a reason code. Only the renderer being unable to get WebGL is `unsupported`; messages and stacks are never shown. */
export function classifyStageFailure(error: unknown): FallbackReason {
  const message = error instanceof Error ? error.message : '';
  return /error creating webgl context|webgl.*(not supported|unavailable)/i.test(message)
    ? 'unsupported'
    : 'initialization-failed';
}

/** Calls `onLost` when the canvas loses its WebGL context. Returns the function that stops listening. */
export function watchContextLoss(canvas: EventTarget, onLost: () => void): () => void {
  canvas.addEventListener('webglcontextlost', onLost);
  return () => canvas.removeEventListener('webglcontextlost', onLost);
}

export type HabitatAreaId = 'home' | 'projects' | 'interests' | 'contact';

/** A point in the shared world: origin at the floor centre, +Y up, +X to the right, +Z to the front. */
export type WorldPoint = readonly [x: number, y: number, z: number];

/** A rectangle on the floor, in the X/Z plane. */
export interface Footprint {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

/** Where an object sits at rest. Consumers animate beneath it and never change it. */
export interface RestTransform {
  position: WorldPoint;
  rotationY: number;
}

export interface HabitatObjectRecord {
  /** `project:<id>`, `interest:<id>`, `experience:<index>`, `contact:<link id>`, or a fixed id. */
  id: string;
  area: HabitatAreaId;
  label: string;
  rest: RestTransform;
  /** The floor this object occupies, or null for something hung on a wall or tucked in another object. */
  footprint: Footprint | null;
}

export interface HabitatArea {
  /** The point of interest a camera looks at. */
  anchor: WorldPoint;
  /** The quadrant's floor, up to the cage wall and the edge of the corridor. */
  bounds: Footprint;
}

/** One consistent, read-only snapshot of the cage. Dimensions are provisional world units. */
export interface HabitatLayout {
  revision: number;
  cage: { width: number; depth: number; wallHeight: number; floorY: number };
  /** Two crossing strips of floor that stay clear, so every area connects to every other. */
  corridor: readonly [lengthwise: Footprint, crosswise: Footprint];
  areas: Record<HabitatAreaId, HabitatArea>;
  overview: { target: WorldPoint };
  objects: readonly HabitatObjectRecord[];
}

/** The stage's drawing area in CSS pixels. Visitors' window, orientation and mobile browser bars all change it. */
export interface StageViewport {
  width: number;
  height: number;
}

/**
 * What consumers read about presentation: the one effective mood, the live reduced-motion setting and
 * the stage's viewport (null before the first usable one). A new snapshot is published on any change.
 */
export interface StagePresentation extends PresentationState {
  readonly viewport: StageViewport | null;
}

/** What the stage provides to scene children: the shared layout and the presentation snapshot. */
export interface HabitatStageValue {
  readonly layout: HabitatLayout;
  readonly presentation: StagePresentation;
}

/** Where the camera sits and what it looks at. */
export interface OverviewPose {
  position: WorldPoint;
  target: WorldPoint;
}

/**
 * Default framing and its handoff. The stage writes the overview pose until a consumer claims the
 * camera; after that it only publishes the layout and viewport, so there is never a second camera writer.
 */
export interface StageFraming {
  readonly layout: HabitatLayout;
  /** The latest usable viewport, or null before the first one. */
  viewport(): StageViewport | null;
  /** Calls `listener` whenever the viewport changes. Returns the function that stops listening. */
  subscribe(listener: () => void): () => void;
  /** Takes the camera from the stage. Returns the release, and the stage writes again once every claim is released. */
  claimCamera(): () => void;
}
