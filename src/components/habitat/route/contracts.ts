import type { OverviewPose } from '../contracts';

/** `inactive` covers the route loading, failing or being disposed of. */
export type RouteMode = 'guided' | 'reduced-motion' | 'inactive';

export type RouteStopId = 'overview' | 'home' | 'projects' | 'interests' | 'contact';

/** What the route reports. A new object is published only when a value changes. */
export interface RouteSnapshot {
  /** Clamped, finite and normalized to [0, 1]. The last logical point when not guided; 0 for a route that never started. Not a timestamp or a pixel offset. */
  readonly progress: number;
  readonly mode: RouteMode;
  /** The stop whose steady view is nearest to `progress`. An orientation hint only. */
  readonly stop: RouteStopId;
  readonly isHeld: boolean;
}

/** All that DOM and scene consumers get of the route: no timeline, camera or document references. */
export interface RouteControls {
  getSnapshot(): RouteSnapshot;
  /** Calls `listener` whenever the snapshot changes. Returns an idempotent unsubscribe. */
  subscribe(listener: () => void): () => void;
  /** Freezes the route and the document until every hold is released. Release functions are idempotent. A no-op while inactive. */
  hold(): () => void;
}

/** A steady view: the camera stays on one pose for the whole interval. */
export interface RouteHoldInterval {
  readonly kind: 'hold';
  readonly stop: RouteStopId;
  /** Progress where the interval begins, inclusive. */
  readonly start: number;
  /** Progress where the interval ends. The next interval begins here. */
  readonly end: number;
}

/** A move from one steady view to the next. */
export interface RouteTravelInterval {
  readonly kind: 'travel';
  readonly from: RouteStopId;
  readonly to: RouteStopId;
  readonly start: number;
  readonly end: number;
}

export type RouteInterval = RouteHoldInterval | RouteTravelInterval;

/** The stops in order, and the intervals that tile progress 0 to 1: hold, travel, hold, and so on, ending on a hold. */
export interface RouteDefinition {
  readonly stops: readonly RouteStopId[];
  readonly intervals: readonly RouteInterval[];
}

/** Where a progress value falls: its interval, and how far through that interval it is (0 to 1). */
export type RouteLocation = RouteInterval & {
  readonly index: number;
  readonly local: number;
};

/** CSS pixels at each edge of the stage kept clear of the tour's subjects: controls, safe areas and the like. */
export interface RouteInsets {
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
  readonly left: number;
}

/** Where the camera sits and what it looks at. Up is always world +Y, so a pose can never roll. */
export type RoutePose = OverviewPose;

/** What the controller needs of the scene: apply the camera view for a logical progress. Never called once the controller is disposed or detached. */
export interface RouteCameraPort {
  apply(progress: number): void;
}

/** A document lock the controller holds on behalf of every outstanding hold. */
export interface RouteDocumentLock {
  /** Gives the document back: styles and the saved scroll position. Runs before the camera pose is reapplied. */
  restore(): void;
  /** Lets scroll-driven updates run again, without resetting progress. Runs after the pose is reapplied. Skipped on disposal. */
  resume(): void;
}

/** What the controller needs of the document: freeze it and hand back a way to undo that. May throw, and then nothing is held. */
export interface RouteDocumentPort {
  lock(): RouteDocumentLock;
}

export interface RouteControllerOptions {
  /** Called with contained scene/document adapter failures or a throwing listener. Adapter failures deactivate the route. */
  readonly onFault?: (error: unknown) => void;
}

/**
 * Owns the route's mode, logical progress, holds and ports. `controls` is the only part meant for panels and other consumers;
 * the rest belongs to the host, scroll and camera adapters.
 */
export interface RouteController {
  readonly controls: RouteControls;
  /** Returns an idempotent detach. A guided route shows its current progress as soon as a camera attaches. */
  attachCamera(port: RouteCameraPort): () => void;
  attachDocument(port: RouteDocumentPort): () => void;
  /** `inactive` applies at once and drops every hold. Switching between `guided` and `reduced-motion` waits for the final release. */
  setMode(mode: RouteMode): void;
  /** Ignored unless guided and not held. Throws for a non-finite value. */
  setProgress(progress: number): void;
  /** Drops every hold without touching the scene, invalidates outstanding releases and ignores everything after. Idempotent. */
  dispose(): void;
}
