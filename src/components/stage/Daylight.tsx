import { useMemo } from 'react';
import { readPageLighting } from './lighting';

/** The one warm daylight: a cream hemisphere fill and a soft hay-colored key light, from the Day tokens. */
export default function Daylight() {
  const light = useMemo(readPageLighting, []);
  return (
    <>
      <hemisphereLight args={[light.sky, light.ground, light.ambientIntensity]} />
      <directionalLight color={light.key} intensity={light.keyIntensity} position={[2, 4, 3]} />
    </>
  );
}
