import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import { MathUtils, NeutralToneMapping, type Group as ThreeGroup } from 'three';
import { Moving, useMotionSetting, useMoving } from '../moving';
import { GuineaPig, type Resident } from '../models/GuineaPigs';
import { Ball, Box, Group, Rod, Scatter, arch, Part, roundedBox, type Placement, type Vec3 } from '../models/kit';
import { Pot, TRIM, WOOD } from '../models/parts';
import { Gloss, isSoftware } from '../TownScene';
import type { Book, Item, Shelf } from './shelves';
import { lettering } from './textures';

const WALL = '#f3dcae';
const DARK_WOOD = '#7a4a2e';
const SPINES = ['#c0473a', '#2f6f8f', '#e0a93b', '#4f8a5b', '#7b4f8c', '#d9713c', '#8fb7c9', '#f1e3c2'];

/** Books a bookcase's reading rows can hold, and the height of each row in filling order. */
const PER_ROW = 7;
const SLOT = 0.345;
const ROWS = [1.62, 2.4, 0.84, 0.06];
const BOARDS = [0.02, 0.8, 1.58, 2.36, 3.02];
const CASE_WIDTH = 2.7;

interface Props {
  school: string;
  shelves: Shelf[];
  focus: Item | null;
  open: Item | null;
  onFocus(item: Item | null): void;
  onOpen(item: Item | null): void;
}

/** Drag turns the view, held inside the room. */
function LookAround() {
  const { camera, gl, size } = useThree();
  const look = useRef({ yaw: 0, pitch: 0 });
  const eased = useRef({ yaw: 0, pitch: 0, enter: 0 });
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

  useFrame((_, delta) => {
    const now = eased.current;
    const k = moving ? 1 - Math.exp(-delta * 10) : 1;
    now.yaw += (look.current.yaw - now.yaw) * k;
    now.pitch += (look.current.pitch - now.pitch) * k;
    // Walks in a few steps from the doorway.
    now.enter = moving ? Math.min(1, now.enter + delta / 1.4) : 1;
    const step = 1 - (1 - now.enter) ** 3;
    camera.position.set(0, 2.05, (narrow ? 6.2 : 5.2) + (1 - step) * 1.6);
    camera.rotation.set(-0.07 + now.pitch, now.yaw, 0, 'YXZ');
  });
  return null;
}

/** Pointer handlers for something that can be read. */
function reading(item: Item, { open, onFocus, onOpen }: Pick<Props, 'open' | 'onFocus' | 'onOpen'>) {
  return {
    onPointerOver: (event: ThreeEvent<PointerEvent>) => {
      event.stopPropagation();
      document.body.style.cursor = 'pointer';
      onFocus(item);
    },
    onPointerOut: () => {
      document.body.style.cursor = '';
      onFocus(null);
    },
    onClick: (event: ThreeEvent<MouseEvent>) => {
      event.stopPropagation();
      // A drag to look around is not a click.
      if (event.delta < 6) onOpen(open === item ? null : item);
    },
  };
}

function CourseBook({ book, x, y, color, ...props }: Props & { book: Book; x: number; y: number; color: string }) {
  const ref = useRef<ThreeGroup>(null);
  const moving = useMoving();
  const spine = useMemo(() => lettering([book.number], [0.28, 0.66], color, '#fffaf0', true), [book.number, color]);
  useEffect(() => () => spine.dispose(), [spine]);
  const lit = props.focus === book.id;
  const open = props.open === book.id;

  useFrame((_, delta) => {
    const out = open ? 0.34 : lit ? 0.12 : 0;
    ref.current!.position.z = moving ? MathUtils.damp(ref.current!.position.z, out, 12, delta) : out;
  });

  return (
    <group position={[x, y, 0]}>
      <group ref={ref}>
        <group {...reading(book.id, props)}>
          <Box size={[0.32, 0.68, 0.34]} at={[0, 0.34, 0.14]} color={color} />
          <mesh position={[0, 0.34, 0.314]}>
            <planeGeometry args={[0.28, 0.66]} />
            <meshStandardMaterial map={spine} emissive="#ffffff" emissiveMap={spine} emissiveIntensity={lit || open ? 0.35 : 0} />
          </mesh>
        </group>
      </group>
    </group>
  );
}

/** Small books that only fill the space around the courses. */
function filler(courses: number, seed: number): Placement[] {
  const items: Placement[] = [];
  let n = seed;
  const fill = (from: number, to: number, y: number) => {
    let x = from;
    while (x < to - 0.1) {
      n = (n * 37 + 11) % 101;
      const width = 0.09 + (n % 5) * 0.018;
      const height = 0.4 + (n % 7) * 0.035;
      items.push({ at: [x + width / 2, y + height / 2, 0.08], scale: [width, height, 0.3], color: SPINES[n % SPINES.length] });
      x += width + 0.012;
    }
  };
  const half = CASE_WIDTH / 2 - 0.12;
  ROWS.forEach((y, row) => {
    const taken = Math.min(PER_ROW, Math.max(0, courses - row * PER_ROW));
    if (!taken) return fill(-half, half, y);
    fill(-half + taken * SLOT + 0.08, half, y);
  });
  return items;
}

function Bookcase({ shelf, x, index, ...props }: Props & { shelf: Shelf; x: number; index: number }) {
  const sign = useMemo(() => lettering([shelf.label], [1.9, 0.34], '#2f7d78', '#fffaf0'), [shelf.label]);
  useEffect(() => () => sign.dispose(), [sign]);
  const fill = useMemo(() => filler(shelf.books.length, 7 + index * 13), [shelf.books.length, index]);
  const half = CASE_WIDTH / 2;

  return (
    <group position={[x, 0, -2.9]}>
      <Box size={[CASE_WIDTH, 3.1, 0.1]} at={[0, 1.55, -0.2]} color="#5c3621" />
      {[-half, half].map((side) => (
        <Box key={side} size={[0.14, 3.16, 0.56]} at={[side, 1.58, 0.04]} color={DARK_WOOD} />
      ))}
      {BOARDS.map((y) => (
        <Box key={y} size={[CASE_WIDTH, 0.08, 0.54]} at={[0, y, 0.04]} color={WOOD} />
      ))}
      <Box size={[CASE_WIDTH + 0.28, 0.16, 0.66]} at={[0, 3.16, 0.04]} color={WOOD} />
      <mesh position={[0, 3.45, 0.2]}>
        <boxGeometry args={[1.9, 0.34, 0.08]} />
        <meshStandardMaterial map={sign} />
      </mesh>
      <Scatter geometry={roundedBox([1, 1, 1], 0.08)} items={fill} />
      {shelf.books.map((book, i) => (
        <CourseBook
          key={book.id}
          {...props}
          book={book}
          x={-half + 0.22 + (i % PER_ROW) * SLOT}
          y={ROWS[Math.floor(i / PER_ROW) % ROWS.length]}
          color={SPINES[(book.id + index) % (SPINES.length - 2)]}
        />
      ))}
    </group>
  );
}

function Diploma({ school, ...props }: Props & { school: string }) {
  const paper = useMemo(() => lettering([...school.split(' '), ' '], [1.28, 0.8], '#fff6dd', '#5c3621'), [school]);
  useEffect(() => () => paper.dispose(), [paper]);
  const lit = props.focus === 'diploma' || props.open === 'diploma';

  return (
    <group position={[0, 4.25, -3.05]} scale={lit ? 1.08 : 1} {...reading('diploma', props)}>
      <Box size={[1.46, 0.96, 0.08]} color="#e0a93b" roughness={0.25} />
      <mesh position={[0, 0, 0.045]}>
        <planeGeometry args={[1.28, 0.8]} />
        <meshStandardMaterial map={paper} emissive="#ffffff" emissiveMap={paper} emissiveIntensity={lit ? 0.3 : 0.05} />
      </mesh>
      <Ball r={0.09} scale={[1, 1, 0.4]} at={[0, -0.24, 0.07]} color="#c0473a" />
    </group>
  );
}

/** An arched window onto the bright sky. */
function Window({ at, turn }: { at: Vec3; turn: number }) {
  return (
    <Group at={at} turn={[0, turn, 0]}>
      <Part geometry={arch(1.5, 2.4, 0.08)} color={TRIM} />
      <mesh geometry={arch(1.24, 2.22, 0.04)} position={[0, 0.1, 0.05]}>
        <meshBasicMaterial color="#a8dcf5" />
      </mesh>
      <Box size={[0.07, 2.2, 0.05]} at={[0, 1.2, 0.09]} color={TRIM} />
      <Box size={[1.24, 0.07, 0.05]} at={[0, 1.1, 0.09]} color={TRIM} />
      <Box size={[1.7, 0.12, 0.3]} at={[0, -0.02, 0.1]} color={WOOD} />
    </Group>
  );
}

const planks: Placement[] = Array.from({ length: 26 * 3 }, (_, i) => {
  const column = i % 26;
  const row = Math.floor(i / 26);
  return {
    at: [-6.25 + column * 0.5, -0.05, -1.6 + row * 3.8 - (column % 2) * 0.9],
    scale: [0.49, 0.1, 3.76],
    color: ['#c98d58', '#bd8250', '#d39a63'][(column * 7 + row * 3) % 3],
  };
});

function Furnishings() {
  return (
    <group>
      <Scatter geometry={roundedBox([1, 1, 1], 0.01)} items={planks} roughness={0.55} />
      <Box size={[13, 6.4, 0.3]} at={[0, 3.2, -3.35]} color={WALL} />
      {[-5.6, 5.6].map((x) => (
        <Box key={x} size={[0.3, 6.4, 13]} at={[x, 3.2, 3]} color="#efd39c" />
      ))}
      <Box size={[13, 0.24, 0.12]} at={[0, 0.12, -3.14]} color={WOOD} />
      <Box size={[13, 0.3, 13]} at={[0, 6.4, 3]} color="#f7e8c6" />
      {[-2.4, 0.4, 3.2].map((z) => (
        <Box key={z} size={[12, 0.24, 0.3]} at={[0, 5.55, z]} color={DARK_WOOD} />
      ))}
      {[-3, 3].map((x) => (
        <Group key={x} at={[x, 0, -1.2]}>
          <Rod r={0.015} h={1.2} at={[0, 5, 0]} color={DARK_WOOD} />
          <Rod r={0.34} top={0.12} h={0.32} at={[0, 4.3, 0]} color="#2f7d78" />
          <mesh position={[0, 4.14, 0]} scale={0.14}>
            <sphereGeometry />
            <meshBasicMaterial color="#fff0bd" />
          </mesh>
          <pointLight position={[0, 4, 0.2]} color="#ffd38a" intensity={7} distance={8} />
        </Group>
      ))}
      <Window at={[-5.42, 1.3, 0.6]} turn={Math.PI / 2} />
      <Window at={[5.42, 1.3, 0.6]} turn={-Math.PI / 2} />

      <Rod r={2.3} h={0.04} sides={48} at={[0, 0.02, 0.2]} color="#b5473c" />
      <Rod r={1.85} h={0.05} sides={48} at={[0, 0.025, 0.2]} color="#f1e3c2" />
      <Rod r={1.55} h={0.06} sides={48} at={[0, 0.03, 0.2]} color="#2f7d78" />

      {/* Reading table. */}
      <Group at={[-3.1, 0, 0]}>
        <Rod r={0.9} h={0.12} at={[0, 0.74, 0]} color={WOOD} />
        <Rod r={0.14} h={0.7} at={[0, 0.35, 0]} color={DARK_WOOD} />
        <Rod r={0.45} h={0.08} at={[0, 0.04, 0]} color={DARK_WOOD} />
        {[-1, 1].map((side) => (
          <Box key={side} size={[0.36, 0.05, 0.48]} at={[side * 0.18 + 0.1, 0.83, 0.3]} turn={[0, 0, side * 0.12]} color="#fffaf0" />
        ))}
        <Rod r={0.03} h={0.5} at={[-0.45, 1.05, -0.2]} color="#f3c85b" />
        <Rod r={0.24} top={0.1} h={0.22} at={[-0.45, 1.36, -0.2]} color="#4f8a5b" />
      </Group>

      {/* Armchair. */}
      <Group at={[3.5, 0, -0.5]} turn={[0, -0.6, 0]}>
        <Box size={[1.3, 0.45, 1.1]} at={[0, 0.34, 0]} color="#c0473a" radius={0.18} />
        <Box size={[1.3, 1.1, 0.34]} at={[0, 0.9, -0.45]} color="#c0473a" radius={0.16} />
        {[-0.68, 0.68].map((x) => (
          <Box key={x} size={[0.28, 0.62, 1.1]} at={[x, 0.55, 0]} color="#a93d33" radius={0.13} />
        ))}
        <Box size={[0.86, 0.18, 0.72]} at={[0, 0.63, 0.12]} color="#f1c96b" radius={0.09} />
      </Group>

      <Group at={[-4.7, 0, -2.5]} scale={2.6}>
        <Pot at={[0, 0, 0]} bloom="#f08aa0" />
      </Group>
      <Group at={[4.7, 0, -2.5]} scale={2.6}>
        <Pot at={[0, 0, 0]} bloom="#f08aa0" />
      </Group>
      {[0, 1, 2, 3].map((i) => (
        <Box key={i} size={[0.7 - i * 0.05, 0.14, 0.5]} at={[2.4, 0.12 + i * 0.15, 1.1]} turn={[0, (i % 3) * 0.25, 0]} color={SPINES[i + 1]} />
      ))}
    </group>
  );
}

const READERS: readonly Resident[] = [
  { coat: 'original', scale: 0.55, from: [-3.05, 0.8, 0.15], to: [-3.05, 0.8, 0.15], rest: 9, pastime: 'munch' },
  { coat: 'cream', scale: 0.5, from: [3.5, 0.72, -0.35], to: [3.5, 0.72, -0.35], rest: 9, pastime: 'nap' },
  { coat: 'tortoiseshell-white', scale: 0.55, from: [-1.6, 0.06, 0.4], to: [1.5, 0.06, 0.1], rest: 5, pastime: 'idle' },
];

function Room(props: Props & { software: boolean }) {
  return (
    <>
      <color attach="background" args={['#2f2415']} />
      <Gloss />
      <hemisphereLight args={['#fff2d8', '#8a5a38', 1.1]} />
      <directionalLight
        position={[3, 7, 6]}
        color="#ffe7c0"
        intensity={1.4}
        castShadow={!props.software}
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-7}
        shadow-camera-right={7}
        shadow-camera-top={7}
        shadow-camera-bottom={-3}
        shadow-bias={-0.0004}
        shadow-normalBias={0.04}
      />
      <LookAround />
      <Furnishings />
      {props.shelves.map((shelf, i) => (
        <Bookcase key={shelf.label} {...props} shelf={shelf} index={i} x={(i - 1) * 3.05} />
      ))}
      <Diploma {...props} />
      {READERS.map((resident, i) => (
        <GuineaPig key={resident.coat} resident={resident} seed={i + 1} />
      ))}
    </>
  );
}

function World({ onLost, ...props }: Props & { onLost(): void }) {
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

  return <Room {...props} software={software} />;
}

export default function LibraryRoom({ onLost, ...props }: Props & { onLost(): void }) {
  const moving = useMotionSetting();

  return (
    <Canvas
      aria-hidden="true"
      shadows="percentage"
      dpr={[1, 1.75]}
      camera={{ fov: 52, near: 0.1, far: 60 }}
      style={{ position: 'fixed', inset: 0, zIndex: 2, touchAction: 'none' }}
      onCreated={({ gl }) => {
        gl.toneMapping = NeutralToneMapping;
        document.documentElement.dataset.library = 'ready';
      }}
    >
      <Moving.Provider value={moving}>
        <World {...props} onLost={onLost} />
      </Moving.Provider>
    </Canvas>
  );
}
