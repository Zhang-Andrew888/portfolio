import { useEffect, useMemo, useRef, useState, type ComponentType } from 'react';
import { useFrame } from '@react-three/fiber';
import {
  CanvasTexture,
  ConeGeometry,
  CylinderGeometry,
  DoubleSide,
  LatheGeometry,
  SRGBColorSpace,
  SphereGeometry,
  TextureLoader,
  Vector2,
  type Group as ThreeGroup,
  type Texture,
} from 'three';
import { createRandom } from '../../herd/random';
import { Ball, Box, Group, Part, Rod, Scatter, extruded, tube, type Placement, type Vec3 } from '../models/kit';
import { WOOD } from '../models/parts';
import { useMoving } from '../moving';
import type { Photo } from './dishes';

// Each model stands on y = 0, faces +z, and fits a box about 1.3 wide and 1.2 tall.

const BRASS = '#e6b23c';
const STEEL = '#c9d3d6';
const COPPER = '#d9794a';
const PAPER = '#fffaf0';

const lathe = (points: [number, number][], sides = 40) => new LatheGeometry(points.map(([x, y]) => new Vector2(x, y)), sides);

const pan = lathe([[0, 0], [0.4, 0], [0.47, 0.04], [0.53, 0.2], [0.555, 0.2], [0.5, 0.0], [0.42, -0.04], [0, -0.04]]);
const random = createRandom(7);
const jitter = (size: number) => (random() - 0.5) * size;

/** Spaghetti lying in the pan, wound round and round. */
const nest = Array.from({ length: 11 }, () => {
  const start = random() * Math.PI * 2;
  const reach = 0.16 + random() * 0.26;
  const lean = jitter(0.12);
  return tube(
    Array.from({ length: 15 }, (_, i): Vec3 => {
      const a = start + (i / 14) * Math.PI * 2.7;
      const r = reach * (0.72 + 0.28 * Math.sin(i * 1.3 + start));
      return [Math.cos(a) * r + lean, 0.1 + (0.44 - r) * 0.36 + jitter(0.05), Math.sin(a) * r + jitter(0.06)];
    }),
    0.027,
    64,
    7,
  );
});
/** Spaghetti thrown up out of the pan and folding over in the air. */
const toss = Array.from({ length: 9 }, (_, i) => {
  const z = (i - 4) * 0.045;
  const high = 0.98 + jitter(0.24);
  return tube(
    [
      [-0.26 + jitter(0.12), 0.12, z * 1.6],
      [-0.2 + jitter(0.08), 0.46, z + jitter(0.05)],
      [-0.04 + jitter(0.1), high - 0.08, z + jitter(0.07)],
      [0.16 + jitter(0.1), high, z + jitter(0.07)],
      [0.31 + jitter(0.08), high - 0.2, z + jitter(0.08)],
      [0.3 + jitter(0.14), 0.52 + jitter(0.16), z + jitter(0.1)],
      [0.2 + jitter(0.16), 0.36 + jitter(0.12), z + jitter(0.12)],
    ],
    0.027,
    40,
    7,
  );
});

function Basil({ at, turn }: { at: Vec3; turn?: Vec3 }) {
  return (
    <Group at={at} turn={turn}>
      {[-1, 1].map((side) => (
        <Ball key={side} r={0.075} scale={[1.2, 0.28, 0.75]} at={[side * 0.065, 0, 0]} turn={[0, 0, side * 0.3]} color="#4f9f48" />
      ))}
    </Group>
  );
}

/** A heap of spaghetti with tomatoes and basil. */
export function Nest() {
  return (
    <group>
      {nest.map((geometry, i) => (
        <Part key={i} geometry={geometry} color={i % 3 ? '#f8d479' : '#f3c55f'} roughness={0.35} />
      ))}
      {[[-0.27, 0.2, 0.24], [0.24, 0.2, 0.28], [0.02, 0.2, 0.36]].map(([x, y, z]) => (
        <Ball key={x} r={0.085} at={[x, y, z]} color="#dc4433" roughness={0.18} />
      ))}
      <Basil at={[-0.12, 0.25, 0.3]} turn={[0.3, 0.6, 0]} />
    </group>
  );
}

function Spaghetti() {
  const air = useRef<ThreeGroup>(null);
  const moving = useMoving();
  useFrame(({ clock }) => {
    air.current!.position.y = moving ? Math.sin(clock.elapsedTime * 2.2) * 0.035 : 0;
  });
  return (
    <Group at={[-0.06, 0.06, 0]}>
      <mesh geometry={pan} castShadow receiveShadow>
        <meshStandardMaterial color={COPPER} roughness={0.16} metalness={0.25} side={DoubleSide} />
      </mesh>
      <Rod r={0.045} top={0.035} h={0.44} at={[0.7, 0.22, 0.12]} turn={[0, -0.18, -1.35]} color="#38505a" />
      <Ball r={0.04} at={[0.92, 0.27, 0.16]} color={BRASS} roughness={0.2} />
      <Rod r={0.46} h={0.02} at={[0, 0.075, 0]} color="#d8452f" />
      <Nest />
      <group ref={air}>
        {toss.map((geometry, i) => (
          <Part key={i} geometry={geometry} color={i % 3 ? '#f8d479' : '#f3c55f'} roughness={0.35} />
        ))}
        <Ball r={0.075} at={[-0.28, 0.86, 0.1]} color="#dc4433" roughness={0.18} />
        <Ball r={0.065} at={[0.5, 0.92, 0.05]} color="#dc4433" roughness={0.18} />
        <Basil at={[-0.12, 1.12, 0.05]} turn={[0.5, 0.3, 0.4]} />
        <Basil at={[0.5, 0.62, 0.16]} turn={[0.7, 0, -0.5]} />
      </group>
    </Group>
  );
}

function Bread() {
  return (
    <group>
      <Box size={[1.22, 0.08, 0.86]} at={[0, 0.04, 0]} color="#c98a50" />
      <Box size={[0.24, 0.08, 0.16]} at={[-0.7, 0.04, 0]} color="#c98a50" />
      <Ball r={0.4} scale={[1.2, 0.03, 0.8]} at={[0, 0.085, 0.06]} color={PAPER} roughness={0.9} />
      <Ball r={0.42} scale={[1.08, 0.78, 0.76]} at={[-0.04, 0.33, -0.12]} color="#d98c3f" roughness={0.5} />
      {/* Slashes, where the crust opened. */}
      {[-0.26, -0.04, 0.18].map((x) => {
        const drop = ((x + 0.04) / 0.46) ** 2;
        return (
          <Group key={x} at={[x, 0.33 + 0.325 * Math.sqrt(1 - drop), -0.08]} turn={[0.1, 0.5, -(x + 0.04) * 1.1]}>
            <Ball r={0.17} scale={[0.32, 0.22, 1]} color="#f6dca6" roughness={0.8} />
          </Group>
        );
      })}
      {/* A slice, cut from the loaf. */}
      <Group at={[0.36, 0.28, 0.18]} turn={[-0.32, -0.35, 0]}>
        <Ball r={0.21} scale={[1, 0.98, 0.24]} color="#d98c3f" roughness={0.5} />
        <Ball r={0.18} scale={[1, 0.98, 0.24]} at={[0, 0, 0.02]} color="#fbe9c3" roughness={0.9} />
      </Group>
      <Group at={[-0.18, 0.165, 0.33]} turn={[0, 0.14, Math.PI / 2]}>
        <Rod r={0.08} h={0.62} color="#e3b478" />
        {[-1, 1].map((side) => (
          <group key={side}>
            <Rod r={0.036} h={0.16} at={[0, side * 0.38, 0]} color="#c0473a" />
            <Ball r={0.046} at={[0, side * 0.46, 0]} color="#c0473a" />
          </group>
        ))}
      </Group>
    </group>
  );
}

const slope = new ConeGeometry(1, 1, 40, 1, true);
const pine = new ConeGeometry(1, 1, 12);
/** The path winds one and a half times round the cone, narrowing to the top. */
const trail = tube(
  Array.from({ length: 34 }, (_, i): Vec3 => {
    const t = i / 33;
    const a = Math.PI * 0.62 - t * Math.PI * 3.2;
    const y = 0.13 + t * 0.7;
    const r = 0.6 * (1 - y / 1.06) + 0.012;
    return [Math.cos(a) * r, y, Math.sin(a) * r];
  }),
  0.032,
  120,
  8,
);
const pines: Placement[] = [
  [-0.5, 0.42, 1], [-0.62, 0.2, 0.9], [0.55, 0.32, 1], [0.42, 0.5, 0.8], [0.64, 0.06, 0.8], [-0.28, 0.6, 0.72],
].flatMap(([x, z, size]) =>
  [0, 1].map((tier) => ({
    at: [x, 0.13 + (0.06 + tier * 0.1) * size, z] as const,
    scale: [(0.1 - tier * 0.025) * size, 0.18 * size, (0.1 - tier * 0.025) * size] as const,
    color: ['#357049', '#4c9160'][tier],
  })),
);

function Mountain() {
  return (
    <group>
      <Rod r={0.7} top={0.68} h={0.1} sides={48} at={[0, 0.05, 0]} color="#8fc46a" />
      <Part geometry={slope} scale={[0.6, 1, 0.6]} at={[0, 0.56, 0]} color="#6fae58" />
      <Part geometry={slope} scale={[0.17, 0.28, 0.17]} at={[0, 0.94, 0]} color="#ffffff" roughness={0.7} />
      {Array.from({ length: 9 }, (_, i) => (
        <Ball key={i} r={0.05} scale={[0.9, 1.1, 0.5]} at={[Math.cos(i * 0.698) * 0.15, 0.81, Math.sin(i * 0.698) * 0.15]} turn={[0, -i * 0.698 + Math.PI / 2, 0]} color="#ffffff" roughness={0.7} />
      ))}
      <Part geometry={trail} color="#f3d79c" roughness={0.8} />
      <Scatter geometry={pine} items={pines} />
      <Rod r={0.014} h={0.3} at={[0, 1.18, 0]} color={WOOD} />
      <Part
        geometry={extruded('pennant', 0.01, (shape) => {
          shape.moveTo(0, -0.08);
          shape.lineTo(0.24, 0);
          shape.lineTo(0, 0.08);
          shape.lineTo(0, -0.08);
        })}
        at={[0.02, 1.25, 0]}
        color="#e2473a"
      />
    </group>
  );
}

const CUT = 0.7;
const wheel = new CylinderGeometry(1, 1, 1, 40, 1, false, Math.PI / 2 + CUT / 2, Math.PI * 2 - CUT);

/** A wheel of cheese with a wedge gone, lying on its side so it can be a weight. */
function Cheese({ r, h, x, color, rind }: { r: number; h: number; x: number; color: string; rind: string }) {
  const outward = Math.sign(x);
  return (
    <Group at={[x, 0, 0]} turn={[0, 0, -Math.PI / 2]}>
      <Part geometry={wheel} scale={[r, h, r]} turn={[0, 0.75, 0]} color={rind} roughness={0.3} />
      <Part geometry={wheel} scale={[r * 0.93, h + 0.012, r * 0.93]} turn={[0, 0.75, 0]} color={color} roughness={0.4} />
      {[-1, 1].map((side) => (
        <Group key={side} turn={[0, 0.75 + (side * CUT) / 2, 0]}>
          <Box size={[r * 0.96, h * 0.98, 0.012]} at={[r * 0.48, 0, 0]} color={color} radius={0.004} />
        </Group>
      ))}
      {[[0.55, 0.5, 0.055], [-0.35, 0.62, 0.04], [-0.6, -0.1, 0.06], [0.1, -0.62, 0.05], [0.62, -0.3, 0.035]].map(([a, b, size]) => (
        <Ball key={a} r={size} scale={[1, 0.25, 1]} at={[a * r, outward * (h / 2 + 0.006), b * r]} color="#d99a26" />
      ))}
    </Group>
  );
}

function Barbell() {
  return (
    <group>
      <Rod r={0.68} top={0.66} h={0.06} sides={48} at={[0, 0.03, 0]} color="#c98a50" />
      {[-0.2, 0.2].map((x) => (
        <group key={x}>
          <Box size={[0.1, 0.44, 0.16]} at={[x, 0.28, 0]} color={WOOD} />
          <Box size={[0.12, 0.07, 0.4]} at={[x, 0.09, 0]} color={WOOD} />
        </group>
      ))}
      <Group at={[0, 0.54, 0]}>
        <Rod r={0.036} h={1.36} turn={[0, 0, Math.PI / 2]} color={STEEL} roughness={0.15} />
        {[-1, 1].map((side) => (
          <group key={side}>
            <Cheese r={0.42} h={0.17} x={side * 0.4} color="#ffcf4d" rind="#e8a92c" />
            <Cheese r={0.29} h={0.12} x={side * 0.56} color="#ffe08a" rind="#c93f35" />
            <Rod r={0.062} h={0.06} at={[side * 0.655, 0, 0]} turn={[0, 0, Math.PI / 2]} color="#38505a" />
          </group>
        ))}
      </Group>
    </group>
  );
}

/** A made-up treasure map, with the long way round marked. */
function drawMap(): Texture {
  const canvas = document.createElement('canvas');
  canvas.width = 640;
  canvas.height = 400;
  const c = canvas.getContext('2d')!;
  const blob = (color: string, points: number[][]) => {
    c.fillStyle = color;
    c.beginPath();
    points.forEach(([x, y], i) => {
      const [nx, ny] = points[(i + 1) % points.length];
      if (!i) c.moveTo((x + points.at(-1)![0]) / 2, (y + points.at(-1)![1]) / 2);
      c.quadraticCurveTo(x, y, (x + nx) / 2, (y + ny) / 2);
    });
    c.fill();
  };
  c.fillStyle = '#8fd0e4';
  c.fillRect(0, 0, 640, 400);
  blob('#fbeec6', [[20, 60], [200, 0], [360, 50], [560, 10], [640, 130], [600, 330], [420, 400], [250, 340], [80, 400], [0, 250]]);
  blob('#a8d48a', [[60, 100], [190, 40], [290, 110], [250, 230], [110, 250]]);
  blob('#a8d48a', [[400, 90], [540, 60], [590, 170], [500, 260], [390, 200]]);
  c.strokeStyle = '#7cc4dd';
  c.lineWidth = 22;
  c.beginPath();
  c.moveTo(330, 0);
  c.bezierCurveTo(300, 130, 390, 210, 330, 400);
  c.stroke();
  c.lineCap = 'round';
  c.strokeStyle = '#d8402f';
  c.lineWidth = 15;
  c.setLineDash([24, 26]);
  c.beginPath();
  c.moveTo(80, 310);
  c.bezierCurveTo(140, 40, 260, 110, 235, 215);
  c.bezierCurveTo(205, 340, 420, 380, 425, 245);
  c.bezierCurveTo(430, 110, 520, 110, 545, 95);
  c.stroke();
  c.setLineDash([]);
  c.lineWidth = 20;
  c.beginPath();
  c.moveTo(535, 60);
  c.lineTo(590, 118);
  c.moveTo(590, 60);
  c.lineTo(535, 118);
  c.stroke();
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

const FOLDS = 4;

function TreasureMap() {
  const slices = useMemo(() => {
    const map = drawMap();
    return Array.from({ length: FOLDS }, (_, i) => {
      const slice = map.clone();
      slice.repeat.set(1 / FOLDS, 1);
      slice.offset.set(i / FOLDS, 0);
      return slice;
    });
  }, []);
  useEffect(() => () => slices.forEach((slice) => slice.dispose()), [slices]);
  const panel = 0.34;
  const bend = 0.3;
  return (
    <group>
      <Box size={[1.3, 0.07, 0.62]} at={[0, 0.035, 0]} color="#c98a50" />
      <Group at={[0, 0.5, -0.1]} turn={[-0.24, 0, 0]}>
        {slices.map((slice, i) => (
          <Group key={i} at={[(i - (FOLDS - 1) / 2) * panel * Math.cos(bend), 0, 0]} turn={[0, i % 2 ? -bend : bend, 0]}>
            <Box size={[panel, 0.86, 0.02]} color={PAPER} radius={0.004} />
            <mesh position={[0, 0, 0.012]}>
              <planeGeometry args={[panel, 0.82]} />
              <meshStandardMaterial map={slice} roughness={0.7} />
            </mesh>
          </Group>
        ))}
      </Group>
      {/* A compass. */}
      <Group at={[0.36, 0.24, 0.27]} turn={[1.05, 0, 0]}>
        <Rod r={0.2} h={0.08} sides={36} color={BRASS} roughness={0.18} />
        <Rod r={0.165} h={0.084} sides={36} color={PAPER} />
        <Group at={[0, 0.055, 0]} turn={[0, 0.6, 0]}>
          <Rod r={0.036} top={0} h={0.14} sides={4} at={[0, 0, -0.07]} turn={[-Math.PI / 2, 0, 0]} color="#d8402f" />
          <Rod r={0.036} top={0} h={0.14} sides={4} at={[0, 0, 0.07]} turn={[Math.PI / 2, 0, 0]} color="#38505a" />
          <Ball r={0.024} color={BRASS} roughness={0.2} />
        </Group>
        <Rod r={0.03} h={0.06} at={[0, 0, -0.22]} turn={[Math.PI / 2, 0, 0]} color={BRASS} roughness={0.18} />
      </Group>
    </group>
  );
}

const leaves = extruded('leaves', 0.62, (shape) => {
  shape.moveTo(0, 0);
  shape.bezierCurveTo(0.06, 0.16, 0.2, 0.17, 0.3, 0.12);
  shape.quadraticCurveTo(0.42, 0.06, 0.52, 0.07);
  shape.lineTo(0.52, 0);
  shape.lineTo(0, 0);
});
/** Lines of print, following the curve of the page: x, height and slope. */
const PRINT = [[0.16, 0.146, 0.02], [0.27, 0.142, -0.26], [0.38, 0.105, -0.34]] as const;

function Books() {
  return (
    <group>
      {[['#2f6f8f', 0.09, 0.08], ['#e0a93b', 0.25, -0.14]].map(([color, y, turn]) => (
        <Group key={color} at={[-0.02, Number(y), -0.06]} turn={[0, Number(turn), 0]}>
          <Box size={[0.94, 0.15, 0.66]} color={String(color)} radius={0.04} />
          <Box size={[0.9, 0.09, 0.03]} at={[0.02, 0, 0.32]} color={PAPER} radius={0.01} />
        </Group>
      ))}
      <Group at={[0, 0.53, 0.04]} turn={[0.62, 0, 0]}>
        {[-1, 1].map((side) => (
          <group key={side}>
            <Box size={[0.57, 0.035, 0.72]} at={[side * 0.285, -0.035, 0]} color="#c0473a" />
            {/* The left page is the right one turned round. */}
            <Group turn={[0, side < 0 ? Math.PI : 0, 0]}>
              <Part geometry={leaves} color={PAPER} roughness={0.8} />
              {[-0.2, -0.1, 0, 0.1, 0.2].map((z) =>
                PRINT.map(([x, y, tilt]) => (
                  <Box key={`${z}${x}`} size={[0.115, 0.012, 0.026]} at={[x, y + 0.004, z]} turn={[0, 0, tilt]} color="#b9a98e" radius={0.004} />
                )),
              )}
            </Group>
          </group>
        ))}
        <Box size={[0.07, 0.012, 0.86]} at={[0.05, 0.13, 0.06]} color="#2f8f86" radius={0.004} />
        <Box size={[0.07, 0.16, 0.012]} at={[0.05, 0.055, 0.485]} color="#2f8f86" radius={0.004} />
      </Group>
    </group>
  );
}

const horn = lathe([[0.035, 0], [0.045, 0.16], [0.075, 0.32], [0.13, 0.45], [0.23, 0.56], [0.36, 0.63], [0.4, 0.635], [0.4, 0.62], [0.24, 0.53], [0.15, 0.43], [0.09, 0.3], [0.02, 0.1]], 48);
const neck = tube([[-0.3, 0.32, -0.24], [-0.3, 0.52, -0.26], [-0.2, 0.62, -0.26], [-0.08, 0.62, -0.18]], 0.035);

function Note({ at, scale, color }: { at: Vec3; scale: number; color: string }) {
  return (
    <Group at={at} scale={scale} turn={[0, 0, 0.12]}>
      <Ball r={0.08} scale={[1.25, 0.9, 0.7]} turn={[0, 0, 0.35]} color={color} />
      <Box size={[0.034, 0.32, 0.034]} at={[0.085, 0.17, 0]} color={color} radius={0.01} />
      <Box size={[0.13, 0.06, 0.034]} at={[0.135, 0.3, 0]} turn={[0, 0, -0.5]} color={color} radius={0.02} />
    </Group>
  );
}

function Gramophone() {
  const record = useRef<ThreeGroup>(null);
  const notes = useRef<ThreeGroup>(null);
  const moving = useMoving();
  useFrame(({ clock }) => {
    const t = moving ? clock.elapsedTime : 0;
    record.current!.rotation.y = -t * 2.4;
    notes.current!.position.y = Math.sin(t * 1.8) * 0.04;
  });
  return (
    <group>
      <Box size={[0.98, 0.07, 0.8]} at={[0, 0.035, 0]} color="#6f3f24" />
      <Box size={[0.88, 0.24, 0.7]} at={[0, 0.17, 0]} color="#a25f33" roughness={0.25} />
      <Box size={[0.94, 0.05, 0.76]} at={[0, 0.3, 0]} color="#6f3f24" />
      <Box size={[0.5, 0.1, 0.02]} at={[0, 0.17, 0.352]} color={BRASS} roughness={0.2} />
      <group ref={record} position={[0.04, 0.35, 0.04]}>
        <Rod r={0.33} h={0.035} sides={48} color="#26272c" roughness={0.18} />
        <Rod r={0.23} h={0.038} sides={48} color="#33353b" roughness={0.18} />
        <Rod r={0.12} h={0.042} sides={32} color="#d8402f" />
        <Ball r={0.022} at={[0.07, 0.02, 0]} color={PAPER} />
      </group>
      <Part geometry={neck} color={BRASS} roughness={0.18} />
      <Group at={[-0.12, 0.62, -0.2]} turn={[0.82, 0.32, -0.12]}>
        <mesh geometry={horn} castShadow receiveShadow>
          <meshStandardMaterial color={BRASS} roughness={0.2} metalness={0.2} side={DoubleSide} />
        </mesh>
      </Group>
      <Rod r={0.018} h={0.24} at={[0.52, 0.16, 0.05]} turn={[0, 0, Math.PI / 2]} color={STEEL} roughness={0.2} />
      <Ball r={0.045} at={[0.62, 0.2, 0.05]} color="#d8402f" />
      <group ref={notes}>
        <Note at={[0.4, 0.86, 0.1]} scale={0.8} color="#d8402f" />
        <Note at={[0.55, 0.6, 0.18]} scale={0.6} color="#2f8f86" />
      </group>
    </group>
  );
}

function usePhoto(photo?: Photo): Texture | null {
  const [texture, setTexture] = useState<Texture | null>(null);
  const src = photo?.src;
  useEffect(() => {
    if (!src) return;
    let gone = false;
    const loaded = new TextureLoader().load(src, () => {
      loaded.colorSpace = SRGBColorSpace;
      loaded.anisotropy = 8;
      if (!gone) setTexture(loaded);
    });
    return () => {
      gone = true;
      setTexture(null);
      loaded.dispose();
    };
  }, [src]);
  return texture;
}

function Camera({ photo }: { photo?: Photo }) {
  const picture = usePhoto(photo);
  const height = 0.84;
  const width = photo ? (height * photo.width) / photo.height : 0.58;
  return (
    <group>
      <Rod r={0.7} top={0.68} h={0.06} sides={48} at={[0, 0.03, 0]} color="#c98a50" />
      <Group at={[-0.3, 0.55, -0.16]} turn={[-0.14, 0.2, 0]}>
        <Box size={[width + 0.16, height + 0.16, 0.06]} color={BRASS} roughness={0.25} />
        <Box size={[width + 0.08, height + 0.08, 0.03]} at={[0, 0, 0.025]} color={PAPER} radius={0.01} />
        {picture && (
          <mesh position={[0, 0, 0.043]}>
            <planeGeometry args={[width, height]} />
            <meshStandardMaterial map={picture} roughness={0.5} />
          </mesh>
        )}
      </Group>
      <Group at={[0.28, 0.27, 0.16]} turn={[0, -0.16, 0]}>
        <Box size={[0.68, 0.42, 0.26]} color="#2d333b" radius={0.06} />
        <Box size={[0.69, 0.12, 0.27]} at={[0, 0.17, 0]} color={STEEL} roughness={0.2} />
        <Box size={[0.24, 0.12, 0.2]} at={[0, 0.27, 0]} color={STEEL} roughness={0.2} />
        <Rod r={0.05} h={0.05} at={[0.23, 0.25, 0]} color="#d8402f" />
        <Rod r={0.055} h={0.05} at={[-0.23, 0.25, 0]} color="#2d333b" />
        <Group at={[0, -0.02, 0.18]} turn={[Math.PI / 2, 0, 0]}>
          <Rod r={0.18} h={0.12} sides={36} color="#3c434c" roughness={0.25} />
          <Rod r={0.155} h={0.17} sides={36} at={[0, 0.02, 0]} color={STEEL} roughness={0.2} />
          <Rod r={0.13} h={0.18} sides={36} at={[0, 0.022, 0]} color="#1d2733" roughness={0.1} />
          <Ball r={0.105} scale={[1, 0.35, 1]} at={[0, 0.105, 0]} color="#3f7fae" roughness={0.05} />
          <Ball r={0.026} scale={[1, 0.4, 1]} at={[-0.04, 0.142, -0.04]} color="#ffffff" roughness={0.1} />
        </Group>
      </Group>
    </group>
  );
}

const tub = { r: 0.23, top: 0.32, h: 0.52 };
/** Paper stripes round the tub. */
const stripes = Array.from({ length: 16 }, (_, i) => new CylinderGeometry(tub.top, tub.r, tub.h, 3, 1, true, (i / 16) * Math.PI * 2, Math.PI / 8));
const popcornBall = new SphereGeometry(1, 12, 9);
const popcorn: Placement[] = Array.from({ length: 46 }, (_, i) => {
  // Rings from the middle out, heaped in a dome.
  const reach = Math.sqrt((i + 0.5) / 46);
  const angle = i * 2.4;
  const size = 0.055 + random() * 0.022;
  return {
    at: [Math.cos(angle) * reach * 0.29, tub.h + 0.05 + (1 - reach ** 2) * 0.17 + jitter(0.03), Math.sin(angle) * reach * 0.29],
    scale: [size, size * 0.85, size],
    color: ['#fff6dc', '#ffe9a8', '#fffaf0'][i % 3],
  };
});
const slant = extruded('clapper stripe', 0.012, (shape) => {
  shape.moveTo(0, 0);
  shape.lineTo(0.09, 0);
  shape.lineTo(0.15, 0.13);
  shape.lineTo(0.06, 0.13);
  shape.lineTo(0, 0);
});
const play = extruded('play', 0.012, (shape) => {
  shape.moveTo(-0.08, -0.11);
  shape.lineTo(0.12, 0);
  shape.lineTo(-0.08, 0.11);
  shape.lineTo(-0.08, -0.11);
});

/** One striped bar of the clapperboard, from its hinge at x = 0. */
function Clapper() {
  return (
    <group>
      <Box size={[0.8, 0.13, 0.06]} at={[0.4, 0.065, 0]} color="#2d333b" radius={0.01} />
      {[0, 1, 2, 3].map((i) => (
        <Part key={i} geometry={slant} at={[0.04 + i * 0.19, 0, 0.032]} color={PAPER} />
      ))}
    </group>
  );
}

/** A clapperboard about to snap shut, and a tub of popcorn. */
function Film() {
  const arm = useRef<ThreeGroup>(null);
  const moving = useMoving();
  useFrame(({ clock }) => {
    // Snaps shut every few seconds, then opens slowly.
    const t = moving ? clock.elapsedTime % 5 : 2.5;
    arm.current!.rotation.z = 0.4 * Math.min(1, Math.max(0, t < 4.85 ? (t - 0.2) / 0.9 : (5 - t) / 0.15));
  });
  return (
    <group>
      <Rod r={0.7} top={0.68} h={0.06} sides={48} at={[0, 0.03, 0]} color="#c98a50" />
      <Group at={[-0.62, 0.06, -0.1]} turn={[-0.12, 0.12, 0]}>
        <Box size={[0.8, 0.56, 0.05]} at={[0.4, 0.28, 0]} color="#38505a" radius={0.02} />
        <Box size={[0.68, 0.025, 0.02]} at={[0.4, 0.44, 0.022]} color={PAPER} radius={0.004} />
        <Part geometry={play} at={[0.32, 0.23, 0.03]} color="#ffd25e" />
        <Group at={[0, 0.56, 0]}>
          <Clapper />
        </Group>
        <group ref={arm} position={[0.02, 0.7, 0]}>
          <Clapper />
        </group>
        <Rod r={0.035} h={0.08} at={[0.045, 0.69, 0]} turn={[Math.PI / 2, 0, 0]} color={BRASS} roughness={0.2} />
      </Group>
      <Group at={[0.36, 0.06, 0.16]}>
        {stripes.map((geometry, i) => (
          <Part key={i} geometry={geometry} at={[0, tub.h / 2, 0]} color={i % 2 ? '#d8402f' : PAPER} />
        ))}
        <Rod r={tub.top * 0.96} h={0.02} at={[0, tub.h - 0.02, 0]} color="#ffe9a8" />
        <Scatter geometry={popcornBall} items={popcorn} roughness={0.7} />
        <Ball r={0.06} scale={[1.1, 0.8, 1]} at={[-0.36, 0.05, 0.22]} color="#fff6dc" roughness={0.7} />
        <Ball r={0.05} scale={[1, 0.85, 1]} at={[-0.24, 0.045, 0.3]} color="#ffe9a8" roughness={0.7} />
      </Group>
    </group>
  );
}

const cover = new SphereGeometry(1, 36, 16, 0, Math.PI * 2, 0, Math.PI / 2);

/** Stands in for an interest that has no model of its own yet. */
function Covered() {
  return (
    <group>
      <Rod r={0.62} h={0.05} sides={48} at={[0, 0.025, 0]} color={STEEL} roughness={0.15} />
      <Part geometry={cover} scale={[0.54, 0.5, 0.54]} at={[0, 0.05, 0]} color={STEEL} roughness={0.12} />
      <Ball r={0.07} at={[0, 0.6, 0]} color={BRASS} roughness={0.15} />
    </group>
  );
}

const MODELS: Record<string, ComponentType<{ photo?: Photo }>> = {
  cooking: Spaghetti,
  baking: Bread,
  hiking: Mountain,
  weightlifting: Barbell,
  'side-quests': TreasureMap,
  reading: Books,
  'classical-music': Gramophone,
  photography: Camera,
  film: Film,
};

/** A small handmade model of an interest, served as a dish. */
export default function DishModel({ id, photo }: { id: string; photo?: Photo }) {
  const Model = MODELS[id] ?? Covered;
  return <Model photo={photo} />;
}
