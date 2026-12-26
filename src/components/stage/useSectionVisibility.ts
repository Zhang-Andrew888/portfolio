import { useEffect, useRef, type RefObject } from 'react';
import { nextInView, visibleHeight } from './visibility';

/** Fine steps, so the observer wakes often enough while a Section slides across the viewport. */
const THRESHOLDS = Array.from({ length: 41 }, (_, step) => step / 40);

/**
 * Tracks whether a Section is in view, by the stage's hysteresis rule. The observer wakes the
 * measurement as the Section crosses the viewport, and scroll and resize events cover the cases
 * where its fixed steps are too coarse (tall Sections). `onChange` fires on each change, after
 * the ref holds the new value.
 */
export function useSectionVisibility(
  section: Element | null,
  onChange: (inView: boolean) => void,
): RefObject<boolean> {
  const inView = useRef(false);
  const notify = useRef(onChange);
  notify.current = onChange;

  useEffect(() => {
    if (!section) return;

    const measure = () => {
      const rect = section.getBoundingClientRect();
      const viewportHeight = window.innerHeight;
      const next = nextInView(
        inView.current,
        visibleHeight(rect, viewportHeight),
        rect.height,
        viewportHeight,
      );
      if (next === inView.current) return;
      inView.current = next;
      notify.current(next);
    };

    measure();
    const observer =
      typeof IntersectionObserver === 'undefined'
        ? null
        : new IntersectionObserver(measure, { threshold: THRESHOLDS });
    observer?.observe(section);
    window.addEventListener('scroll', measure, { passive: true });
    window.addEventListener('resize', measure);
    return () => {
      observer?.disconnect();
      window.removeEventListener('scroll', measure);
      window.removeEventListener('resize', measure);
      inView.current = false;
    };
  }, [section]);

  return inView;
}
