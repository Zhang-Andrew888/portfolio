import { useLayoutEffect, useMemo, useRef, type RefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import { BoxGeometry, CylinderGeometry, MeshStandardMaterial, Object3D, Path, TorusGeometry, type BufferGeometry, type Group as ThreeGroup, type InstancedMesh } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { useMoving } from '../moving';
import { Glow } from './Fire';
import { Ball, Box, Group, Part, Rod, Scatter, extruded, roundedBox, sphere, tube, type Placement, type Vec3 } from './kit';

const SCARLET = '#c8342b';
const CRIMSON = '#a32722';
const DARK = '#2f3338';
const BRASS = '#e6b24a';
const COPPER = '#c9743f';
const STEEL = '#b4bcc2';
const CREAM = '#fff0cf';
const LIGHT = '#ffe2a0';

const SIDES = [-1, 1] as const;
/** Along the train instead of upright, and out to the side. */
const ALONG: Vec3 = [Math.PI / 2, 0, 0];
const ACROSS: Vec3 = [0, 0, Math.PI / 2];

/** From the back of the engine to the middle of the train, so it can be placed by its middle. */
const MIDDLE = 0.33;
/** The tops of the rails, where the wheels stand. */
const RAIL = 0.24;
const BOILER = 1.06;

const DRIVING = { at: [0.18, 0.7, 1.22], r: 0.25 } as const;
const CRANK = 0.13;
/** From the middle driving wheel to the piston. */
const ROD = 0.86;

const PUFFS = 7;
const steam = new MeshStandardMaterial({ color: '#ffffff', roughness: 1, transparent: true, opacity: 0.6, depthWrite: false });

/** How far the train has gone, in its own units, so its wheels can turn. */
type Travelled = RefObject<number>;

/** Steam from the funnel, blown back along the train. */
function Steam({ at }: { at: Vec3 }) {
  const ref = useRef<InstancedMesh>(null);
  const dummy = useMemo(() => new Object3D(), []);
  const moving = useMoving();
  const place = (time: number) => {
    for (let i = 0; i < PUFFS; i += 1) {
      const age = (time * 0.35 + i / PUFFS) % 1;
      dummy.position.set(0, age * 1.1, -age * age * 1.4);
      dummy.scale.setScalar((0.1 + age * 0.26) * Math.min(1, (1 - age) * 3));
      dummy.updateMatrix();
      ref.current!.setMatrixAt(i, dummy.matrix);
    }
    ref.current!.instanceMatrix.needsUpdate = true;
  };
  useLayoutEffect(() => place(0));
  useFrame(({ clock }) => place(moving ? clock.elapsedTime : 0));
  return <instancedMesh ref={ref} args={[sphere(), steam, PUFFS]} position={at as [number, number, number]} frustumCulled={false} />;
}

/** The spokes, hub and rim of a pair of wheels `r` in radius, on an axle along x, and the tyres around them. */
function wheelPair(r: number, spokes: number) {
  const inner: BufferGeometry[] = [];
  const tyres: BufferGeometry[] = [];
  for (const side of SIDES) {
    const x = side * 0.4;
    for (let i = 0; i < spokes; i += 1) {
      inner.push(new BoxGeometry(0.035, r * 0.8, r * 0.13).translate(0, r * 0.44, 0).rotateX((i / spokes) * Math.PI * 2).translate(x, 0, 0));
    }
    inner.push(new CylinderGeometry(r * 0.24, r * 0.24, 0.12, 16).rotateZ(Math.PI / 2).translate(x, 0, 0));
    inner.push(new TorusGeometry(r * 0.8, r * 0.07, 8, 32).rotateY(Math.PI / 2).translate(x, 0, 0));
    tyres.push(new CylinderGeometry(r, r, 0.08, 32, 1, true).rotateZ(Math.PI / 2).translate(x, 0, 0));
    tyres.push(new TorusGeometry(r * 0.92, r * 0.08, 8, 32).rotateY(Math.PI / 2).translate(x + side * 0.03, 0, 0));
  }
  const pair = { inner: mergeGeometries(inner), tyres: mergeGeometries(tyres) };
  [...inner, ...tyres].forEach((piece) => piece.dispose());
  return pair;
}

const driving = wheelPair(DRIVING.r, 12);
const small = wheelPair(0.15, 8);

function Wheels({ at, r, pair, travelled }: { at: readonly number[]; r: number; pair: typeof driving; travelled?: Travelled }) {
  const ref = useRef<ThreeGroup>(null);
  useFrame(() => {
    for (const axle of ref.current!.children) axle.rotation.x = (travelled?.current ?? 0) / r;
  });
  return (
    <group ref={ref}>
      {at.map((z) => (
        <Group key={z} at={[0, RAIL + r, z]}>
          <Part geometry={pair.inner} color={SCARLET} />
          <Part geometry={pair.tyres} color={DARK} />
        </Group>
      ))}
    </group>
  );
}

/** The rods that join the driving wheels, and push them round from the piston. */
function Rods({ travelled }: { travelled?: Travelled }) {
  const coupling = useRef<ThreeGroup>(null);
  const pushing = useRef<ThreeGroup>(null);
  const piston = useRef<ThreeGroup>(null);
  const [back, middle, front] = DRIVING.at;
  useFrame(() => {
    // Starts partway round, so the rods stand clear of the axles.
    const turn = (travelled?.current ?? 0) / DRIVING.r + 2.4;
    const [y, z] = [CRANK * Math.cos(turn), CRANK * Math.sin(turn)];
    coupling.current!.position.set(0, y, z);
    pushing.current!.position.set(0, y, middle + z);
    pushing.current!.rotation.x = Math.asin(y / ROD);
    piston.current!.position.z = middle + z + Math.sqrt(ROD ** 2 - y ** 2);
  });
  return (
    <Group at={[0, RAIL + DRIVING.r, 0]}>
      <group ref={coupling}>
        {SIDES.map((side) => (
          <Group key={side} at={[side * 0.475, 0, 0]}>
            <Box size={[0.03, 0.05, front - back + 0.08]} at={[0, 0, middle]} color={STEEL} roughness={0.25} radius={0.015} />
            {DRIVING.at.map((z) => (
              <Rod key={z} r={0.042} h={0.06} at={[0, 0, z]} turn={ACROSS} color={STEEL} roughness={0.25} />
            ))}
          </Group>
        ))}
      </group>
      <group ref={pushing}>
        {SIDES.map((side) => (
          <Box key={side} size={[0.03, 0.045, ROD]} at={[side * 0.515, 0, ROD / 2]} color={STEEL} roughness={0.25} radius={0.015} />
        ))}
      </group>
      <group ref={piston}>
        {SIDES.map((side) => (
          <Group key={side} at={[side * 0.515, 0, 0]}>
            <Box size={[0.07, 0.09, 0.09]} color={DARK} radius={0.02} />
            <Rod r={0.016} h={0.3} at={[0, 0, 0.17]} turn={ALONG} color={STEEL} roughness={0.25} />
          </Group>
        ))}
      </group>
    </Group>
  );
}

/** A thin rounded frame on the side of the train, `length` along it. */
const frame = (length: number, height: number, width: number) =>
  extruded(
    `frame:${length}:${height}:${width}`,
    0.012,
    (shape) => {
      const trace = (path: Path, w: number, h: number, r: number) => {
        path.moveTo(-w + r, -h);
        path.lineTo(w - r, -h);
        path.quadraticCurveTo(w, -h, w, -h + r);
        path.lineTo(w, h - r);
        path.quadraticCurveTo(w, h, w - r, h);
        path.lineTo(-w + r, h);
        path.quadraticCurveTo(-w, h, -w, h - r);
        path.lineTo(-w, -h + r);
        path.quadraticCurveTo(-w, -h, -w + r, -h);
      };
      trace(shape, length / 2, height / 2, 0.05);
      const hole = new Path();
      trace(hole, length / 2 - width, height / 2 - width, 0.035);
      shape.holes.push(hole);
    },
    0.004,
  );

/** A gold frame on both sides of the train. */
function Lining({ size: [length, height], at: [x, y, z], width = 0.018 }: { size: readonly [number, number]; at: Vec3; width?: number }) {
  return SIDES.map((side) => <Part key={side} geometry={frame(length, height, width)} at={[side * x, y, z]} turn={[0, Math.PI / 2, 0]} color={BRASS} roughness={0.25} />);
}

/** A lit window on both sides, in a gold frame. */
function Windows({ size: [length, height], at: [x, y, z], curtains = false }: { size: readonly [number, number]; at: Vec3; curtains?: boolean }) {
  return (
    <>
      {SIDES.map((side) => (
        <Group key={side} at={[side * x, y, z]}>
          <Box size={[0.012, height, length]} color={LIGHT} roughness={0.15} radius={0.004} />
          {curtains &&
            SIDES.map((end) => <Box key={end} size={[0.02, height, length * 0.2]} at={[0, 0, end * length * 0.38]} color={CRIMSON} radius={0.008} />)}
        </Group>
      ))}
      <Lining size={[length + 0.05, height + 0.05]} at={[x + 0.008, y, z]} width={0.032} />
    </>
  );
}

/** A curved roof, `length` along the train. */
const roof = (width: number, rise: number, length: number) =>
  extruded(
    `roof:${width}:${rise}`,
    length,
    (shape) => {
      shape.moveTo(-width / 2, 0);
      shape.lineTo(width / 2, 0);
      shape.lineTo(width / 2, 0.05);
      shape.bezierCurveTo(width * 0.4, rise, width * 0.2, rise * 1.12, 0, rise * 1.12);
      shape.bezierCurveTo(-width * 0.2, rise * 1.12, -width * 0.4, rise, -width / 2, 0.05);
    },
    0.02,
  );

/** A pair of round sprung buffers, facing +z. */
function Buffers({ at }: { at: number }) {
  return SIDES.map((side) => (
    <Group key={side} at={[side * 0.3, 0.6, at]} turn={ALONG}>
      <Rod r={0.05} h={0.08} color={DARK} />
      <Rod r={0.028} h={0.16} at={[0, 0.04, 0]} color={STEEL} roughness={0.25} />
      <Rod r={0.085} h={0.025} at={[0, 0.12, 0]} color={STEEL} roughness={0.25} />
    </Group>
  ));
}

function Lantern({ at, r = 0.06 }: { at: Vec3; r?: number }) {
  return (
    <Group at={at}>
      <Rod r={r} h={r * 1.9} color={CREAM} />
      <Rod r={r * 1.1} top={r * 0.4} h={r * 0.7} at={[0, r * 1.25, 0]} color={BRASS} roughness={0.25} />
      <Rod r={r * 0.75} h={r * 0.5} at={[0, 0, r * 0.95]} turn={ALONG} color={BRASS} roughness={0.25} />
      <Glow color="#fff3c0" at={[0, 0, r * 1.15]} scale={[r * 0.58, r * 0.58, r * 0.25]} />
    </Group>
  );
}

const ring = (count: number, r: number, z: number): Placement[] =>
  Array.from({ length: count }, (_, i) => {
    const a = (i / count) * Math.PI * 2;
    return { at: [Math.cos(a) * r, BOILER + Math.sin(a) * r, z], scale: [0.014, 0.014, 0.014], color: '#565d64' };
  });

const rivets: Placement[] = [
  ...ring(24, 0.345, 2.12),
  ...ring(28, 0.375, 1.78),
  ...[-0.44, -0.18, 0, 0.18, 0.44].flatMap((x) => [0.54, 0.66].map((y): Placement => ({ at: [x, y, 2.33], scale: [0.013, 0.013, 0.013], color: BRASS }))),
];

const lip = new TorusGeometry(0.135, 0.032, 10, 32).rotateX(Math.PI / 2);
const handwheel = new TorusGeometry(0.06, 0.012, 8, 24);
/** From the smokebox down to the cylinder. */
const pipes = SIDES.map((side) => tube([[side * 0.3, 1.24, 1.9], [side * 0.42, 1.1, 1.88], [side * 0.45, 0.9, 1.84], [side * 0.47, 0.6, 1.8]], 0.04, 24));

function Boiler() {
  return (
    <>
      <Rod r={0.4} h={0.42} at={[0, BOILER, 0.72]} turn={ALONG} sides={40} color={SCARLET} roughness={0.3} />
      <Rod r={0.4} top={0.35} h={0.86} at={[0, BOILER, 1.34]} turn={[-Math.PI / 2, Math.PI, 0]} sides={40} color={SCARLET} roughness={0.3} />
      {[0.55, 0.92, 1.2, 1.48].map((z, i) => (
        <Rod key={z} r={[0.408, 0.408, 0.392, 0.376][i]} h={0.035} at={[0, BOILER, z]} turn={ALONG} sides={40} color={BRASS} roughness={0.25} />
      ))}
      {/* The smokebox and its door. */}
      <Rod r={0.365} h={0.38} at={[0, BOILER, 1.93]} turn={ALONG} sides={40} color={DARK} />
      <Rod r={0.375} h={0.04} at={[0, BOILER, 1.76]} turn={ALONG} sides={40} color={BRASS} roughness={0.25} />
      <Ball r={0.29} scale={[1, 1, 0.26]} at={[0, BOILER, 2.12]} color="#3d4349" />
      {[-0.1, 0.1].map((y) => (
        <Box key={y} size={[0.34, 0.035, 0.03]} at={[-0.12, BOILER + y, 2.185]} color={STEEL} roughness={0.25} radius={0.012} />
      ))}
      <Part geometry={handwheel} at={[0, BOILER, 2.225]} color={BRASS} roughness={0.25} />
      <Ball r={0.026} at={[0, BOILER, 2.22]} color={BRASS} roughness={0.25} />
      {/* The funnel, with a copper lip. */}
      <Rod r={0.17} top={0.11} h={0.1} at={[0, 1.45, 1.93]} color={DARK} />
      <Rod r={0.1} top={0.125} h={0.34} at={[0, 1.63, 1.93]} color={DARK} />
      <Part geometry={lip} at={[0, 1.79, 1.93]} color={COPPER} roughness={0.22} />
      {/* The dome, safety valves and whistle. */}
      <Rod r={0.17} top={0.14} h={0.08} at={[0, 1.42, 1.32]} color={BRASS} roughness={0.22} />
      <Ball r={0.145} scale={[1, 1.15, 1]} at={[0, 1.47, 1.32]} color={BRASS} roughness={0.22} />
      <Rod r={0.11} top={0.065} h={0.2} at={[0, 1.53, 0.86]} color={BRASS} roughness={0.22} />
      {[-0.03, 0.03].map((x) => (
        <Rod key={x} r={0.016} h={0.08} at={[x, 1.66, 0.86]} color={COPPER} />
      ))}
      <Rod r={0.02} h={0.16} at={[0.15, 1.52, 0.62]} color={BRASS} roughness={0.22} />
      <Ball r={0.032} at={[0.15, 1.61, 0.62]} color={BRASS} roughness={0.22} />
      {SIDES.map((side, i) => (
        <Group key={side}>
          <Rod r={0.013} h={1.5} at={[side * 0.4, 1.24, 1.32]} turn={ALONG} color={STEEL} roughness={0.25} />
          {[0.65, 1.1, 1.55, 2].map((z) => (
            <Ball key={z} r={0.024} at={[side * 0.39, 1.24, z]} color={BRASS} roughness={0.25} />
          ))}
          <Part geometry={pipes[i]} color={COPPER} roughness={0.25} />
        </Group>
      ))}
    </>
  );
}

function Cab() {
  return (
    <>
      <Box size={[0.9, 0.98, 0.54]} at={[0, 1.24, 0.27]} color={SCARLET} roughness={0.3} radius={0.03} />
      <Windows size={[0.3, 0.32]} at={[0.45, 1.45, 0.27]} />
      <Lining size={[0.42, 0.34]} at={[0.45, 1, 0.27]} />
      {SIDES.map((side) => (
        <Group key={side}>
          {/* Round windows that look along the boiler. */}
          <Rod r={0.085} h={0.02} at={[side * 0.29, 1.55, 0.54]} turn={ALONG} color={BRASS} roughness={0.25} />
          <Rod r={0.06} h={0.03} at={[side * 0.29, 1.55, 0.54]} turn={ALONG} color={LIGHT} roughness={0.15} />
          {/* Steps up to the cab. */}
          {[0.4, 0.56].map((y) => (
            <Box key={y} size={[0.1, 0.025, 0.18]} at={[side * 0.47, y, -0.06]} color={DARK} radius={0.01} />
          ))}
          <Rod r={0.012} h={0.62} at={[side * 0.47, 1.1, -0.02]} color={BRASS} roughness={0.25} />
        </Group>
      ))}
      <Part geometry={roof(1.06, 0.17, 0.72)} at={[0, 1.72, 0.24]} color={DARK} />
      <Box size={[1.08, 0.035, 0.76]} at={[0, 1.72, 0.24]} color={BRASS} roughness={0.25} radius={0.015} />
    </>
  );
}

function Engine({ travelled }: { travelled?: Travelled }) {
  return (
    <>
      <Wheels {...DRIVING} pair={driving} travelled={travelled} />
      <Wheels at={[1.64, 2.02]} r={0.15} pair={small} travelled={travelled} />
      <Rods travelled={travelled} />
      <Box size={[0.62, 0.24, 2.2]} at={[0, 0.6, 1.16]} color={DARK} />
      <Box size={[1.02, 0.045, 2.32]} at={[0, 0.78, 1.16]} color={DARK} radius={0.015} />
      <Box size={[1.04, 0.035, 2.3]} at={[0, 0.745, 1.16]} color={SCARLET} radius={0.012} />
      <Box size={[0.5, 0.2, 0.36]} at={[0, 0.82, 1.94]} color={DARK} />
      {SIDES.map((side) => (
        <Group key={side}>
          {/* The cylinder that drives the wheels. */}
          <Rod r={0.115} h={0.34} at={[side * 0.5, 0.52, 1.84]} turn={ALONG} color={SCARLET} roughness={0.3} />
          {[1.67, 2.01].map((z) => (
            <Rod key={z} r={0.122} h={0.03} at={[side * 0.5, 0.52, z]} turn={ALONG} color={BRASS} roughness={0.25} />
          ))}
          <Lantern at={[side * 0.36, 0.86, 2.24]} />
        </Group>
      ))}
      <Boiler />
      <Cab />
      <Box size={[1.02, 0.2, 0.07]} at={[0, 0.6, 2.3]} color={SCARLET} roughness={0.3} radius={0.02} />
      <Buffers at={2.36} />
      <Rod r={0.02} h={0.12} at={[0, 0.58, 2.37]} turn={ALONG} color={STEEL} />
      <Rod r={0.03} h={0.1} at={[0, 0.52, 2.42]} color={STEEL} />
      <Lantern at={[0, 1.49, 2.14]} r={0.072} />
      <Scatter geometry={sphere()} items={rivets} />
    </>
  );
}

const coal: Placement[] = Array.from({ length: 34 }, (_, i) => {
  const [across, along] = [((i * 0.7549) % 1) * 2 - 1, ((i * 0.5698) % 1) * 2 - 1];
  const size = 0.11 + ((i * 7) % 5) * 0.018;
  return {
    at: [across * 0.3, 1.24 + (1 - across ** 2) * (1 - along ** 2) * 0.17, along * 0.29],
    turn: [i * 1.7, i * 2.3, i],
    scale: [size, size * 0.75, size * 0.9],
    color: ['#24272b', '#32363b', '#3d4248'][i % 3],
  };
});

/** Carries the engine's coal. */
function Tender({ at, travelled }: { at: number; travelled?: Travelled }) {
  return (
    <Group at={[0, 0, at]}>
      <Wheels at={[-0.24, 0.24]} r={0.15} pair={small} travelled={travelled} />
      <Box size={[0.66, 0.16, 0.84]} at={[0, 0.6, 0]} color={DARK} />
      <Box size={[0.98, 0.05, 0.86]} at={[0, 0.7, 0]} color={DARK} radius={0.015} />
      <Box size={[0.86, 0.5, 0.78]} at={[0, 0.97, 0]} color={SCARLET} roughness={0.3} radius={0.04} />
      <Box size={[0.92, 0.05, 0.84]} at={[0, 1.22, 0]} color={BRASS} roughness={0.25} radius={0.02} />
      <Lining size={[0.64, 0.34]} at={[0.43, 0.97, 0]} />
      <Scatter geometry={roundedBox([1, 1, 1], 0.2)} items={coal} roughness={0.5} />
      <Box size={[0.14, 0.07, 0.24]} at={[0, 0.6, 0.45]} color={DARK} />
    </Group>
  );
}

const vents: Placement[] = [-0.7, -0.23, 0.23, 0.7].map((z) => ({ at: [0, 1.79, z], scale: [0.09, 0.05, 0.09], color: BRASS }));

function Carriage({ at, travelled }: { at: number; travelled?: Travelled }) {
  return (
    <Group at={[0, 0, at]}>
      <Wheels at={[-0.86, -0.5, 0.5, 0.86]} r={0.15} pair={small} travelled={travelled} />
      <Box size={[0.7, 0.14, 2.06]} at={[0, 0.6, 0]} color={DARK} />
      {/* The frames that hold each set of wheels. */}
      {SIDES.flatMap((side) =>
        [-0.68, 0.68].map((z) => (
          <Group key={`${side}${z}`} at={[side * 0.475, 0.43, z]}>
            <Box size={[0.04, 0.07, 0.62]} color={DARK} radius={0.02} />
            {[-0.18, 0.18].map((end) => (
              <Rod key={end} r={0.045} h={0.03} at={[side * 0.02, -0.04, end]} turn={ACROSS} color={BRASS} roughness={0.25} />
            ))}
          </Group>
        )),
      )}
      <Box size={[0.94, 0.05, 2.14]} at={[0, 0.69, 0]} color={DARK} radius={0.015} />
      <Box size={[0.9, 0.92, 2.1]} at={[0, 1.15, 0]} color={SCARLET} roughness={0.3} radius={0.03} />
      <Box size={[0.915, 0.1, 2.115]} at={[0, 1.55, 0]} color={CREAM} radius={0.02} />
      {/* A door at the front, then three windows. */}
      <Windows size={[0.17, 0.3]} at={[0.45, 1.29, 0.82]} />
      <Lining size={[0.32, 0.76]} at={[0.45, 1.12, 0.82]} />
      {SIDES.map((side) => (
        <Group key={side}>
          <Ball r={0.024} at={[side * 0.47, 1.0, 0.71]} color={BRASS} roughness={0.2} />
          <Box size={[0.12, 0.025, 0.3]} at={[side * 0.5, 0.62, 0.82]} color={DARK} radius={0.01} />
        </Group>
      ))}
      {[0.34, -0.2, -0.74].map((z) => (
        <Group key={z}>
          <Windows size={[0.38, 0.36]} at={[0.45, 1.27, z]} curtains />
          <Lining size={[0.44, 0.2]} at={[0.45, 0.88, z]} />
        </Group>
      ))}
      <Part geometry={roof(1, 0.17, 2.14)} at={[0, 1.6, 0]} color={DARK} />
      <Box size={[1.02, 0.03, 2.2]} at={[0, 1.6, 0]} color={BRASS} roughness={0.25} radius={0.012} />
      <Scatter geometry={sphere()} items={vents} />
      <Box size={[0.14, 0.07, 0.24]} at={[0, 0.6, 1.1]} color={DARK} />
    </Group>
  );
}

/** A little scarlet steam engine with its tender and carriages, standing on rails at y = 0 and facing +z. */
export default function Train({ carriages = 1, travelled }: { carriages?: number; travelled?: Travelled }) {
  return (
    <Group at={[0, 0, MIDDLE]}>
      <Engine travelled={travelled} />
      <Tender at={-0.52} travelled={travelled} />
      {Array.from({ length: carriages }, (_, i) => (
        <Carriage key={i} at={-2.1 - i * 2.26} travelled={travelled} />
      ))}
      <Steam at={[0, 1.84, 1.93]} />
    </Group>
  );
}
