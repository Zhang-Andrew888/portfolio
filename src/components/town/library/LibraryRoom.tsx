import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { MathUtils, SRGBColorSpace, TextureLoader, type Group as ThreeGroup, type Texture } from 'three';
import { useMoving } from '../moving';
import { GuineaPig, type Resident } from '../models/GuineaPigs';
import { Ball, Box, Group, Rod, Scatter, roundedBox, type Placement } from '../models/kit';
import { Pot, WOOD } from '../models/parts';
import LookAround from '../room/LookAround';
import RoomCanvas from '../room/RoomCanvas';
import Shell from '../room/Shell';
import type { Selection } from '../room/items';
import { reading } from '../room/reading';
import { lettering } from '../room/textures';
import type { Book, Shelf } from './shelves';

const DARK_WOOD = '#7a4a2e';
const SPINES = ['#c0473a', '#2f6f8f', '#e0a93b', '#4f8a5b', '#7b4f8c', '#d9713c', '#8fb7c9', '#f1e3c2'];

/** Books a bookcase's reading rows can hold, and the height of each row in filling order. */
const PER_ROW = 7;
const SLOT = 0.345;
const ROWS = [1.62, 2.4, 0.84, 0.06];
const BOARDS = [0.02, 0.8, 1.58, 2.36, 3.02];
const CASE_WIDTH = 2.7;

interface Props extends Selection {
  photo?: string;
  school: string;
  shelves: Shelf[];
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
  const sign = useMemo(() => lettering([shelf.label], [2.4, 0.34], '#2f7d78', '#fffaf0'), [shelf.label]);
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
        <boxGeometry args={[2.4, 0.34, 0.08]} />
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

  // Stands at the back of the reading table.
  return (
    <group position={[-1.92, 1.11, 0]} rotation={[0, 0.35, 0]} scale={lit ? 0.68 : 0.64} {...reading('diploma', props)}>
      <Box size={[1.46, 0.96, 0.08]} color="#e0a93b" roughness={0.25} />
      <mesh position={[0, 0, 0.045]}>
        <planeGeometry args={[1.28, 0.8]} />
        <meshStandardMaterial map={paper} emissive="#ffffff" emissiveMap={paper} emissiveIntensity={lit ? 0.3 : 0.05} />
      </mesh>
      <Ball r={0.09} scale={[1, 1, 0.4]} at={[0, -0.24, 0.07]} color="#c0473a" />
    </group>
  );
}

/** The part of the photo with the face and shoulders, from its bottom left, as fractions of its size. */
const CROP = { x: 0.16, y: 0.19, width: 0.59, height: 0.5575 };

/** The photo, or null until it arrives. The frame stays empty if it never does. */
function usePhoto(src?: string): Texture | null {
  const [photo, setPhoto] = useState<Texture | null>(null);
  useEffect(() => {
    if (!src) return;
    let gone = false;
    const texture = new TextureLoader().load(src, () => {
      if (!gone) setPhoto(texture);
    });
    texture.colorSpace = SRGBColorSpace;
    texture.anisotropy = 8;
    texture.offset.set(CROP.x, CROP.y);
    texture.repeat.set(CROP.width, CROP.height);
    return () => {
      gone = true;
      texture.dispose();
    };
  }, [src]);
  return photo;
}

/** My portrait. It opens the card about me. */
function Portrait({ photo: src, ...props }: Props) {
  const photo = usePhoto(src);
  const lit = props.focus === 'about' || props.open === 'about';

  return (
    <group position={[0, 4.53, -3.05]} scale={lit ? 1.05 : 1} {...reading('about', props)}>
      <Box size={[1.24, 1.5, 0.1]} color="#e0a93b" roughness={0.25} />
      <Box size={[1.08, 1.34, 0.1]} at={[0, 0, 0.02]} color={DARK_WOOD} />
      {photo && (
        <mesh position={[0, 0, 0.075]}>
          <planeGeometry args={[1, 1.26]} />
          {/* Unlit, so the room does not wash the face out. */}
          <meshBasicMaterial map={photo} toneMapped={false} />
        </mesh>
      )}
    </group>
  );
}

const COLORS = {
  background: '#2f2415',
  wall: '#f3dcae',
  sides: '#efd39c',
  ceiling: '#f7e8c6',
  skirting: WOOD,
  beams: DARK_WOOD,
  planks: ['#c98d58', '#bd8250', '#d39a63'],
} as const;

function Furnishings() {
  return (
    <group>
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
      <Rod r={2.3} h={0.04} sides={48} at={[0, 0.02, 0.2]} color="#b5473c" />
      <Rod r={1.85} h={0.05} sides={48} at={[0, 0.025, 0.2]} color="#f1e3c2" />
      <Rod r={1.55} h={0.06} sides={48} at={[0, 0.03, 0.2]} color="#2f7d78" />

      {/* Reading table. */}
      <Group at={[-2.82, 0, 0]}>
        <Rod r={1.35} h={0.12} at={[0, 0.74, 0]} color={WOOD} />
        <Rod r={0.18} h={0.7} at={[0, 0.35, 0]} color={DARK_WOOD} />
        <Rod r={0.6} h={0.08} at={[0, 0.04, 0]} color={DARK_WOOD} />
        {[-1, 1].map((side) => (
          <Box key={side} size={[0.36, 0.05, 0.48]} at={[side * 0.18 - 0.2, 0.83, 0.3]} turn={[0, 0, side * 0.12]} color="#fffaf0" />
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
  { coat: 'original', scale: 0.55, from: [-3.07, 0.8, 0.15], to: [-3.07, 0.8, 0.15], rest: 9, pastime: 'idle', facing: -Math.PI / 2 + 0.55 },
  { coat: 'cream', scale: 0.5, from: [3.5, 0.72, -0.35], to: [3.5, 0.72, -0.35], rest: 9, pastime: 'nap', facing: -Math.PI / 2 - 0.55 },
  { coat: 'tortoiseshell-white', scale: 0.55, from: [-0.9, 0.06, 0.4], to: [1.5, 0.06, 0.1], rest: 5, pastime: 'idle' },
];

function Room(props: Props) {
  return (
    <>
      <Shell {...COLORS} />
      <LookAround />
      <Furnishings />
      {props.shelves.map((shelf, i) => (
        <Bookcase key={shelf.label} {...props} shelf={shelf} index={i} x={(i - 1) * 3.05} />
      ))}
      <Diploma {...props} />
      <Portrait {...props} />
      {READERS.map((resident, i) => (
        <GuineaPig key={resident.coat} resident={resident} seed={i + 1} />
      ))}
    </>
  );
}

export default function LibraryRoom({ onLost, ...props }: Props & { onLost(): void }) {
  return (
    <RoomCanvas place="library" onLost={onLost} onOpen={props.onOpen}>
      <Room {...props} />
    </RoomCanvas>
  );
}
