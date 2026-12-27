import { useEffect, useState } from 'react';
import { PLACES, type PlaceId } from './buildings';
import { arch } from './models/kit';

/** Lights a building's door under the pointer and enters on a click. */
export default function DoorHit({ place, onEnter }: { place: PlaceId; onEnter(place: PlaceId): void }) {
  const [hover, setHover] = useState(false);
  const { at, width, height } = PLACES[place].door;
  const isNear = () => document.documentElement.dataset.stage === place && !('room' in document.documentElement.dataset);

  useEffect(() => {
    if (!hover) return;
    document.body.style.cursor = 'pointer';
    return () => {
      document.body.style.cursor = '';
    };
  }, [hover]);

  return (
    <mesh
      geometry={arch(width, height, 0.04)}
      position={at as unknown as [number, number, number]}
      onPointerMove={() => setHover(isNear())}
      onPointerOut={() => setHover(false)}
      onClick={() => {
        if (!isNear()) return;
        setHover(false);
        onEnter(place);
      }}
    >
      <meshBasicMaterial color="#ffe9a8" transparent opacity={hover ? 0.55 : 0} depthWrite={false} />
    </mesh>
  );
}
