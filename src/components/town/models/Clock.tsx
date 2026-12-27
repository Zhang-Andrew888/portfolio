import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { CanvasTexture, SRGBColorSpace, type Group as ThreeGroup } from 'three';
import { useMoving } from '../moving';
import { Ball, Box, Group, Rod, type Vec3 } from './kit';
import { TRIM } from './parts';

const INK = '#38505a';

/** The numbers and minute marks. */
function drawDial() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 512;
  const context = canvas.getContext('2d')!;
  context.fillStyle = '#fffaf0';
  context.fillRect(0, 0, 512, 512);
  context.translate(256, 256);
  context.fillStyle = INK;
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.font = '700 74px Georgia, serif';
  for (let i = 0; i < 60; i += 1) {
    const angle = (i / 60) * Math.PI * 2;
    context.save();
    context.rotate(angle);
    context.fillRect(i % 5 ? -2 : -5, -246, i % 5 ? 4 : 10, i % 5 ? 14 : 24);
    context.restore();
    if (i % 5 === 0) context.fillText(String(i / 5 || 12), Math.sin(angle) * 180, -Math.cos(angle) * 180 + 4);
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

/** A clock on a wall, facing +z, that tells the visitor's own time. */
export default function Clock({ r, at, rim = TRIM }: { r: number; at: Vec3; rim?: string }) {
  const dial = useMemo(drawDial, []);
  useEffect(() => () => dial.dispose(), [dial]);
  const hours = useRef<ThreeGroup>(null);
  const minutes = useRef<ThreeGroup>(null);
  const seconds = useRef<ThreeGroup>(null);
  const started = useRef(false);
  const moving = useMoving();

  useFrame(() => {
    if (started.current && !moving) return;
    started.current = true;
    const now = new Date();
    const second = now.getSeconds();
    const minute = now.getMinutes() + second / 60;
    const turn = Math.PI * 2;
    hours.current!.rotation.z = (-((now.getHours() % 12) + minute / 60) / 12) * turn;
    minutes.current!.rotation.z = (-minute / 60) * turn;
    if (seconds.current) seconds.current.rotation.z = (-second / 60) * turn;
  });

  return (
    <Group at={at} scale={r}>
      <Rod r={1.14} h={0.16} sides={56} turn={[Math.PI / 2, 0, 0]} color={rim} roughness={0.25} />
      <mesh position={[0, 0, 0.085]} receiveShadow>
        <circleGeometry args={[1, 56]} />
        <meshStandardMaterial map={dial} roughness={0.5} />
      </mesh>
      <group ref={hours}>
        <Box size={[0.085, 0.56, 0.04]} at={[0, 0.2, 0.12]} color={INK} />
      </group>
      <group ref={minutes}>
        <Box size={[0.06, 0.86, 0.04]} at={[0, 0.32, 0.16]} color={INK} />
      </group>
      {moving && (
        <group ref={seconds}>
          <Box size={[0.025, 0.94, 0.02]} at={[0, 0.3, 0.2]} color="#cf3a2e" />
        </group>
      )}
      <Ball r={0.075} at={[0, 0, 0.2]} color="#f3c85b" roughness={0.2} />
    </Group>
  );
}
