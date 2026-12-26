import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  type ReactNode,
} from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { needsFrame, type FrameActivity } from './scheduler';

type ReadActivity = () => FrameActivity;

interface Scheduler {
  markDirty(): void;
  register(read: ReadActivity): () => void;
}

const SchedulerContext = createContext<Scheduler | null>(null);

/** Registers a view's live activity and returns the way to request a layout or pose redraw. */
export function useFrameActivity(read: ReadActivity): () => void {
  const scheduler = useContext(SchedulerContext);
  if (!scheduler) throw new Error('A view needs FrameScheduler');
  const latest = useRef(read);
  latest.current = read;
  useEffect(() => scheduler.register(() => latest.current()), [scheduler]);
  return scheduler.markDirty;
}

/** Keeps demand rendering asleep without visible animation, and fully stops it while hidden. */
export default function FrameScheduler({ motion, children }: { motion: boolean; children: ReactNode }) {
  const invalidate = useThree((state) => state.invalidate);
  const setFrameloop = useThree((state) => state.setFrameloop);
  const readers = useRef(new Set<ReadActivity>());
  const dirty = useRef(true);
  const motionRef = useRef(motion);
  motionRef.current = motion;

  const requestFrame = useCallback(() => {
    if (document.hidden) return;
    let popping = false;
    let animatingOnScreen = false;
    for (const read of readers.current) {
      const activity = read();
      popping ||= activity.popping;
      animatingOnScreen ||= activity.animatingOnScreen;
    }
    if (needsFrame({ popping, animatingOnScreen, motion: motionRef.current, dirty: dirty.current })) {
      invalidate();
    }
  }, [invalidate]);

  const scheduler = useMemo<Scheduler>(() => ({
    markDirty() {
      dirty.current = true;
      requestFrame();
    },
    register(read) {
      readers.current.add(read);
      return () => { readers.current.delete(read); };
    },
  }), [requestFrame]);

  useEffect(() => {
    const { markDirty } = scheduler;
    const syncVisibility = () => {
      setFrameloop(document.hidden ? 'never' : 'demand');
      markDirty();
    };
    syncVisibility();
    window.addEventListener('scroll', markDirty, { passive: true });
    window.addEventListener('resize', markDirty);
    window.visualViewport?.addEventListener('resize', markDirty);
    document.addEventListener('visibilitychange', syncVisibility);
    return () => {
      window.removeEventListener('scroll', markDirty);
      window.removeEventListener('resize', markDirty);
      window.visualViewport?.removeEventListener('resize', markDirty);
      document.removeEventListener('visibilitychange', syncVisibility);
    };
  }, [scheduler, setFrameloop]);

  useEffect(() => {
    if (typeof MutationObserver === 'undefined' || typeof ResizeObserver === 'undefined') return;
    const slots = Array.from(document.querySelectorAll<HTMLElement>('[data-prop-slot], [data-cage-floor]'));
    let boxes = slots.map((slot) => slot.getBoundingClientRect());
    const visible = (box: DOMRect) => box.width > 0 && box.height > 0
      && box.bottom > 0 && box.right > 0 && box.top < innerHeight && box.left < innerWidth;
    const measure = () => {
      if (document.hidden) return;
      const next = slots.map((slot) => slot.getBoundingClientRect());
      const changed = next.some((box, index) => {
        const previous = boxes[index];
        return (visible(previous) || visible(box))
          && (box.x !== previous.x || box.y !== previous.y
            || box.width !== previous.width || box.height !== previous.height);
      });
      boxes = next;
      if (changed) scheduler.markDirty();
    };

    // ResizeObserver alone misses position-only reflow inside a fixed-size ancestor.
    // https://developer.mozilla.org/en-US/docs/Web/API/MutationObserver/observe
    const mutations = new MutationObserver(measure);
    mutations.observe(document.documentElement, {
      subtree: true,
      childList: true,
      characterData: true,
      attributes: true,
      attributeFilter: ['class', 'style', 'hidden', 'open'],
    });
    const sizes = new ResizeObserver(measure);
    const ancestors = new Set<Element>();
    for (const slot of slots) {
      for (let element: Element | null = slot; element; element = element.parentElement) {
        ancestors.add(element);
      }
    }
    for (const element of ancestors) sizes.observe(element);
    document.fonts.addEventListener('loadingdone', measure);
    document.addEventListener('load', measure, true);
    document.addEventListener('visibilitychange', measure);
    return () => {
      mutations.disconnect();
      sizes.disconnect();
      document.fonts.removeEventListener('loadingdone', measure);
      document.removeEventListener('load', measure, true);
      document.removeEventListener('visibilitychange', measure);
    };
  }, [scheduler]);

  useEffect(() => scheduler.markDirty(), [motion, scheduler]);

  // Views render at priority 1. Clear the previous layout first, then schedule only after drawing.
  // https://r3f.docs.pmnd.rs/api/hooks#taking-over-the-render-loop
  useFrame(({ gl }) => {
    if (document.hidden) return;
    gl.setScissorTest(false);
    gl.clear(true, true, true);
  }, -1);
  useFrame(() => {
    dirty.current = false;
    requestFrame();
  }, 2);

  return <SchedulerContext.Provider value={scheduler}>{children}</SchedulerContext.Provider>;
}
