import { useEffect } from 'react';

/** Stub island: marks the 3D stage as off until the real stage lands. Renders nothing. */
export default function SectionStage() {
  useEffect(() => {
    document.documentElement.dataset.stage = 'off';
  }, []);

  return null;
}
