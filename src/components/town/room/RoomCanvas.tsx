import { createContext, useContext, useEffect, useMemo, type ReactNode } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { NeutralToneMapping } from 'three';
import type { PlaceId } from '../buildings';
import { Moving, useMotionSetting } from '../moving';
import type { Selection } from './items';
import { Gloss, isSoftware } from '../rendering';

const Software = createContext(false);
/** True when the renderer is too slow for shadows. */
export const useSoftware = () => useContext(Software);

function World({ onLost, children }: { onLost(): void; children: ReactNode }) {
  const gl = useThree((state) => state.gl);
  const setDpr = useThree((state) => state.setDpr);
  const software = useMemo(() => isSoftware(gl), [gl]);

  // Removed with the room, because unmounting a canvas drops its context on purpose.
  useEffect(() => {
    const canvas = gl.domElement;
    canvas.addEventListener('webglcontextlost', onLost);
    return () => canvas.removeEventListener('webglcontextlost', onLost);
  }, [gl, onLost]);

  useEffect(() => {
    if (software) setDpr(0.5);
  }, [software, setDpr]);
  useEffect(
    () => () => {
      document.body.style.cursor = '';
    },
    [],
  );

  return (
    <Software.Provider value={software}>
      <Gloss />
      {children}
    </Software.Provider>
  );
}

/** The inside of a building, on its own canvas over the town. */
export default function RoomCanvas({
  place,
  onLost,
  onOpen,
  children,
}: Pick<Selection, 'onOpen'> & { place: PlaceId; onLost(): void; children: ReactNode }) {
  const moving = useMotionSetting();
  useEffect(
    () => () => {
      document.documentElement.removeAttribute(`data-${place}`);
    },
    [place],
  );

  return (
    <Canvas
      aria-hidden="true"
      shadows="percentage"
      dpr={[1, 1.75]}
      camera={{ fov: 52, near: 0.1, far: 60 }}
      style={{ position: 'fixed', inset: 0, zIndex: 2, touchAction: 'none' }}
      // A click that lands on nothing closes what is open. A drag to look around is not a click.
      onPointerMissed={() => onOpen(null)}
      onCreated={({ gl }) => {
        gl.toneMapping = NeutralToneMapping;
        document.documentElement.setAttribute(`data-${place}`, 'ready');
      }}
    >
      <Moving.Provider value={moving}>
        <World onLost={onLost}>{children}</World>
      </Moving.Provider>
    </Canvas>
  );
}
