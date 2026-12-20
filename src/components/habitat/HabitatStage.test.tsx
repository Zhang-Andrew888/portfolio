import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { Children, isValidElement, type FocusEvent, type MouseEvent, type ReactElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { RouteController } from './route/contracts';

const visit = vi.hoisted(() => ({
  effects: [] as Array<() => void | (() => void)>,
  status: 'loading' as 'loading' | 'fallback' | 'ready',
  stateIndex: 0,
  tourReady: false,
  controller: null as RouteController | null,
}));

// Exercise the host's effects before a scene can attach, without requiring WebGL.
vi.mock('react', async (original) => ({
  ...await original<typeof import('react')>(),
  useEffect: (effect: () => void | (() => void)) => { visit.effects.push(effect); },
  useCallback: (callback: unknown) => callback,
  useRef: (current: unknown) => ({ current }),
  useState: (initial: unknown) => {
    const index = visit.stateIndex++;
    if (index === 3) return [visit.tourReady, (ready: boolean) => { visit.tourReady = ready; }];
    const value = typeof initial === 'function' ? initial() : initial;
    if (value && typeof value === 'object' && 'controls' in value) visit.controller = value as RouteController;
    const state = value && typeof value === 'object' && 'kind' in value
      ? { kind: visit.status, reason: 'unsupported' }
      : value;
    return [state, () => {}];
  },
}));
vi.mock('./useHabitatPresentation', () => ({
  useHabitatPresentation: () => ({ mood: 'day', reducedMotion: true }),
}));

import HabitatStage from './HabitatStage';

beforeEach(() => {
  visit.effects = [];
  visit.stateIndex = 0;
  visit.tourReady = false;
  visit.controller = null;
  vi.stubGlobal('window', { dispatchEvent: vi.fn() });
});
afterEach(() => { vi.unstubAllGlobals(); });

it.each(['loading', 'fallback'] as const)('keeps holds harmless while the Habitat is %s with reduced motion', (status) => {
  visit.status = status;
  HabitatStage();
  // The lifecycle effect needs a mounted scene; run only presentation and route effects.
  visit.effects[1]();
  visit.effects[2]();
  const controls = visit.controller!.controls;
  expect(controls.getSnapshot()).toMatchObject({ mode: 'inactive', isHeld: false });
  const release = controls.hold();
  expect(controls.getSnapshot()).toMatchObject({ mode: 'inactive', isHeld: false });
  release();
  expect(controls.getSnapshot()).toMatchObject({ mode: 'inactive', isHeld: false });
});

it('dismisses the static Habitat guide after focus leaves the skip link', () => {
  visit.status = 'ready';
  visit.tourReady = true;
  const renderStage = () => {
    visit.stateIndex = 0;
    return HabitatStage().props.children as ReactElement<{ children: ReactNode }>;
  };
  const stage = renderStage();
  const guide = Children.toArray(stage.props.children).find((child) =>
    isValidElement(child) && renderToStaticMarkup(child).includes('Skip habitat tour'));
  expect(renderToStaticMarkup(stage)).toContain('Scroll to explore the Habitat.');
  expect(isValidElement(guide)).toBe(true);
  if (!isValidElement<{ onBlur: (event: Pick<FocusEvent<HTMLDivElement>, 'currentTarget' | 'relatedTarget'>) => void }>(guide)) {
    throw new Error('The Habitat guide must be available to the Visitor.');
  }
  visit.controller!.setMode('guided');
  visit.controller!.setMode('reduced-motion');
  const skipLink = {} as HTMLElement;
  const outsideLink = {} as HTMLElement;
  const currentTarget = { contains: (target: Node | null) => target === skipLink } as HTMLDivElement;
  guide.props.onBlur({ currentTarget, relatedTarget: skipLink });
  expect(renderToStaticMarkup(renderStage())).toContain('Skip habitat tour');
  guide.props.onBlur({ currentTarget, relatedTarget: outsideLink });
  expect(renderToStaticMarkup(renderStage())).not.toContain('Skip habitat tour');
  expect(renderToStaticMarkup(renderStage())).not.toContain('Scroll to explore the Habitat.');
});

it('keeps Skip habitat tour native and transfers focus without another history entry', () => {
  visit.status = 'ready';
  visit.tourReady = true;
  const focus = vi.fn();
  const location = { hash: '' };
  vi.stubGlobal('document', { getElementById: () => ({ focus }) });
  vi.stubGlobal('window', { location });
  const stage = HabitatStage().props.children as ReactElement<{ children: ReactNode }>;
  const guide = Children.toArray(stage.props.children).find((child) =>
    isValidElement(child) && renderToStaticMarkup(child).includes('Skip habitat tour'));
  if (!isValidElement<{ children: ReactNode }>(guide)) throw new Error('Missing Habitat guide.');
  const link = Children.toArray(guide.props.children).find((child) => isValidElement(child) && child.type === 'a');
  if (!isValidElement<{ href: string; onClick: (event: MouseEvent<HTMLAnchorElement>) => void }>(link)) {
    throw new Error('Missing Skip habitat tour link.');
  }
  const preventDefault = vi.fn();
  link.props.onClick({ preventDefault, button: 0 } as unknown as MouseEvent<HTMLAnchorElement>);
  expect(link.props.href).toBe('#portfolio-content');
  expect(preventDefault).not.toHaveBeenCalled();
  expect(location.hash).toBe('');
  expect(focus).toHaveBeenCalledWith({ preventScroll: true });
});

it.each(['metaKey', 'ctrlKey', 'shiftKey', 'altKey', 'defaultPrevented'])('preserves native Skip habitat tour navigation with %s', (modifier) => {
  visit.status = 'ready';
  visit.tourReady = true;
  const focus = vi.fn();
  vi.stubGlobal('document', { getElementById: () => ({ focus }) });
  const stage = HabitatStage().props.children as ReactElement<{ children: ReactNode }>;
  const guide = Children.toArray(stage.props.children).find((child) =>
    isValidElement(child) && renderToStaticMarkup(child).includes('Skip habitat tour'));
  if (!isValidElement<{ children: ReactNode }>(guide)) throw new Error('Missing Habitat guide.');
  const link = Children.toArray(guide.props.children).find((child) => isValidElement(child) && child.type === 'a');
  if (!isValidElement<{ onClick: (event: MouseEvent<HTMLAnchorElement>) => void }>(link)) {
    throw new Error('Missing Skip habitat tour link.');
  }
  link.props.onClick({ button: 0, [modifier]: true } as unknown as MouseEvent<HTMLAnchorElement>);
  expect(focus).not.toHaveBeenCalled();
});
