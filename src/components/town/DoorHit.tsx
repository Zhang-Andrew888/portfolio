import { useEffect, useState } from 'react';
import { arch } from './models/kit';

/** The library door's place in the town. */
export const DOOR = [0.1, 0.23, -0.57] as const;

const atLibrary = () => document.documentElement.dataset.stage === 'library' && !('room' in document.documentElement.dataset);

/** Lights the library door under the pointer and enters on a click. */
export default function DoorHit({ onEnter }: { onEnter(): void }) {
  const [hover, setHover] = useState(false);

  useEffect(() => {
    if (!hover) return;
    document.body.style.cursor = 'pointer';
    return () => {
      document.body.style.cursor = '';
    };
  }, [hover]);

  return (
    <mesh
      geometry={arch(0.74, 1.32, 0.04)}
      position={DOOR as unknown as [number, number, number]}
      onPointerMove={() => setHover(atLibrary())}
      onPointerOut={() => setHover(false)}
      onClick={() => {
        if (!atLibrary()) return;
        setHover(false);
        onEnter();
      }}
    >
      <meshBasicMaterial color="#ffe9a8" transparent opacity={hover ? 0.55 : 0} depthWrite={false} />
    </mesh>
  );
}
