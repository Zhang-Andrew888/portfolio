import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { MathUtils } from 'three';
import type { Vec3 } from '../models/kit';
import { useMoving } from '../moving';

/**
 * Drag turns the view, held inside the room. It also turns to `gaze`, so what is open is on screen.
 * `dip` is how far it then looks down, to lift what is open above the card. Cards are taller on a narrow screen.
 */
export default function LookAround({ gaze, dip = { wide: 0, narrow: 0.18 } }: { gaze?: Vec3; dip?: { wide: number; narrow: number } }) {
  const { camera, gl, size } = useThree();
  const look = useRef({ yaw: 0, pitch: 0 });
  const eased = useRef({ yaw: 0, pitch: 0, dip: 0, enter: 0 });
  const moving = useMoving();
  const narrow = size.width / size.height < 1;

  useEffect(() => {
    const element = gl.domElement;
    let last: [number, number] | null = null;
    const down = (event: PointerEvent) => {
      // Stops the drag from selecting the words over the room.
      event.preventDefault();
      last = [event.clientX, event.clientY];
    };
    const move = (event: PointerEvent) => {
      if (!last) return;
      const limit = narrow ? 0.42 : 0.5;
      const rate = 1.8 / element.clientWidth;
      look.current.yaw = MathUtils.clamp(look.current.yaw + (event.clientX - last[0]) * rate, -limit, limit);
      look.current.pitch = MathUtils.clamp(look.current.pitch + (event.clientY - last[1]) * rate, -0.22, 0.2);
      last = [event.clientX, event.clientY];
    };
    const up = () => {
      last = null;
    };
    element.addEventListener('pointerdown', down);
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    return () => {
      element.removeEventListener('pointerdown', down);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
    };
  }, [gl, narrow]);

  useEffect(() => {
    if (!gaze) return;
    const toward = Math.atan2(-gaze[0], (narrow ? 6.2 : 5.2) - gaze[2]);
    // How far to the side it can be and still be easy to see.
    const reach = Math.atan(Math.tan(MathUtils.degToRad(26)) * (size.width / size.height)) * (narrow ? 0.2 : 0.6);
    look.current.yaw = MathUtils.clamp(look.current.yaw, toward - reach, toward + reach);
  }, [gaze, narrow, size]);

  useFrame((_, delta) => {
    const now = eased.current;
    const k = moving ? 1 - Math.exp(-delta * 10) : 1;
    now.yaw += (look.current.yaw - now.yaw) * k;
    now.pitch += (look.current.pitch - now.pitch) * k;
    now.dip += ((gaze ? -dip[narrow ? 'narrow' : 'wide'] : 0) - now.dip) * k;
    // Walks in a few steps from the doorway.
    now.enter = moving ? Math.min(1, now.enter + delta / 1.4) : 1;
    const step = 1 - (1 - now.enter) ** 3;
    camera.position.set(0, 2.05, (narrow ? 6.2 : 5.2) + (1 - step) * 1.6);
    camera.rotation.set(-0.07 + now.pitch + now.dip, now.yaw, 0, 'YXZ');
  });
  return null;
}
