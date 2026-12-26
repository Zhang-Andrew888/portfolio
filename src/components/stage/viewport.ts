import { useEffect, useLayoutEffect, useState } from 'react';
import { useThree } from '@react-three/fiber';
import { Vector2, Vector4 } from 'three';

export function isBoxOnScreen(box: DOMRect): boolean {
  return box.width > 0 && box.height > 0 && box.bottom > 0 && box.right > 0
    && box.top < window.innerHeight && box.left < window.innerWidth;
}

export function isOnScreen(element: HTMLElement): boolean {
  return isBoxOnScreen(element.getBoundingClientRect());
}

/** True while the element's box is inside the viewport of a visible page. */
export function useOnScreen(element: HTMLElement): boolean {
  const [onScreen, setOnScreen] = useState(() => !document.hidden && isOnScreen(element));
  useEffect(() => {
    let previous = !document.hidden && isOnScreen(element);
    setOnScreen(previous);
    const measure = () => {
      const next = !document.hidden && isOnScreen(element);
      if (next === previous) return;
      previous = next;
      setOnScreen(next);
    };
    const observer = typeof IntersectionObserver === 'undefined' ? null : new IntersectionObserver(measure);
    observer?.observe(element);
    window.addEventListener('scroll', measure, { passive: true });
    window.addEventListener('resize', measure);
    window.visualViewport?.addEventListener('resize', measure);
    document.addEventListener('visibilitychange', measure);
    return () => {
      observer?.disconnect();
      window.removeEventListener('scroll', measure);
      window.removeEventListener('resize', measure);
      window.visualViewport?.removeEventListener('resize', measure);
      document.removeEventListener('visibilitychange', measure);
    };
  }, [element]);
  return onScreen;
}

/** Writes the box this view's scene was drawn into as the element's `data-drawn-box`. */
export function useDrawnBox(element: HTMLElement): void {
  const { gl, scene } = useThree();
  useLayoutEffect(() => {
    const previous = scene.onAfterRender;
    const scissor = new Vector4();
    const size = new Vector2();
    // Capture the renderer's actual scissor, not a second measurement of the element.
    // https://threejs.org/docs/pages/WebGLRenderer.html#getScissor
    scene.onAfterRender = (...args) => {
      previous.apply(scene, args);
      if (!scene.visible) return;
      gl.getScissor(scissor);
      gl.getSize(size);
      const canvas = gl.domElement.getBoundingClientRect();
      element.dataset.drawnBox = [
        canvas.left + scissor.x * canvas.width / size.x,
        canvas.top + (size.y - scissor.y - scissor.w) * canvas.height / size.y,
        scissor.z * canvas.width / size.x,
        scissor.w * canvas.height / size.y,
      ].map(Math.round).join(' ');
    };
    return () => {
      scene.onAfterRender = previous;
      delete element.dataset.drawnBox;
    };
  }, [gl, scene, element]);
}
