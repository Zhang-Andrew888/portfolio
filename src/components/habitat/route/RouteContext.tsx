import { createContext, useContext, type ReactNode } from 'react';
import type { RouteControls } from './contracts';

const RouteContext = createContext<RouteControls | null>(null);

/** Both renderers receive the host's same stable public controls, never its mutation methods. */
export function RouteProvider({ controls, children }: { controls: RouteControls; children?: ReactNode }) {
  return <RouteContext.Provider value={controls}>{children}</RouteContext.Provider>;
}

/** Public holds and snapshot subscriptions for DOM and scene consumers inside the Habitat Stage. */
export function useRouteControls(): RouteControls {
  const controls = useContext(RouteContext);
  if (!controls) throw new Error('useRouteControls must be used inside the Habitat Stage RouteProvider.');
  return controls;
}
