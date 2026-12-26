import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import type { Group, Mesh } from 'three';
import {
  BODY_RADII,
  HEAD_POSITION,
  HEAD_RADII,
  coatMaterials,
  patchTransform,
  type Coat,
  type SurfaceMaterial,
} from './coat';
import { REST_POSE, activityPose } from './idle';
import type { PiggieActivity } from './behavior';

interface PiggieProps {
  coat: Coat;
  activity: PiggieActivity;
  position?: readonly [number, number, number];
  /** Turns the Piggie around the vertical axis, in radians; 0 faces +x. */
  heading?: number;
  scale?: number;
  /** Offsets the idle animation in time so Piggies do not move in unison. */
  seed?: number;
  /** When false the Piggie holds its rest pose and nothing moves. */
  animate: boolean;
}

function Fur({ color, roughness }: SurfaceMaterial) {
  return <meshStandardMaterial color={color} roughness={roughness} flatShading />;
}

/** A low-poly guinea pig built from three.js primitives, colored from a coat description. */
export default function Piggie({
  coat,
  activity,
  position = [0, 0, 0],
  heading = 0,
  scale = 1,
  seed = 0,
  animate,
}: PiggieProps) {
  const materials = coatMaterials(coat);
  const body = useRef<Group>(null);
  const root = useRef<Group>(null);
  const head = useRef<Group>(null);
  const leftEar = useRef<Group>(null);
  const rightEar = useRef<Group>(null);
  const leftEye = useRef<Mesh>(null);
  const rightEye = useRef<Mesh>(null);

  useFrame(({ clock }) => {
    const pose = animate ? activityPose(activity, clock.elapsedTime, seed) : REST_POSE;
    body.current?.scale.set(1, pose.breath, 1);
    if (body.current) body.current.position.y = pose.bodyY;
    if (head.current) {
      head.current.position.y = HEAD_POSITION[1] + pose.bodyY;
      head.current.rotation.z = -pose.headDip;
    }
    leftEye.current?.scale.set(0.06, 0.06 * pose.eyeHeight, 0.06);
    rightEye.current?.scale.set(0.06, 0.06 * pose.eyeHeight, 0.06);
    // Ears tilt outward: the left ear (-z) about +x, the right ear (+z) the other way.
    leftEar.current?.rotation.set(-0.5 - pose.leftEar, 0, 0);
    rightEar.current?.rotation.set(0.5 + pose.rightEar, 0, 0);
    if (root.current) {
      root.current.position.set(...position);
      root.current.rotation.y = heading;
      root.current.scale.setScalar(scale);
    }
  });

  return (
    <group ref={root} position={[...position]} rotation={[0, heading, 0]} scale={scale}>
      <group ref={body}>
        <mesh scale={BODY_RADII}>
          <icosahedronGeometry args={[1, 1]} />
          <Fur {...materials.body} />
        </mesh>
        {materials.patches
          .filter(({ placement }) => patchTransform(placement).part === 'body')
          .map(({ placement, ...material }) => {
            const { position: at, radius } = patchTransform(placement);
            return (
              <mesh key={placement} position={at} scale={radius}>
                <icosahedronGeometry args={[1, 1]} />
                <Fur {...material} />
              </mesh>
            );
          })}
      </group>

      <group ref={head} position={[HEAD_POSITION[0], HEAD_POSITION[1], HEAD_POSITION[2]]}>
        <mesh scale={HEAD_RADII}>
          <icosahedronGeometry args={[1, 1]} />
          <Fur {...materials.body} />
        </mesh>
        {materials.patches
          .filter(({ placement }) => patchTransform(placement).part === 'head')
          .map(({ placement, ...material }) => {
            const { position: at, radius } = patchTransform(placement);
            return (
              <mesh key={placement} position={at} scale={radius}>
                <icosahedronGeometry args={[1, 1]} />
                <Fur {...material} />
              </mesh>
            );
          })}
        <mesh position={[0.4, -0.08, 0]} scale={[0.14, 0.11, 0.13]}>
          <icosahedronGeometry args={[1, 0]} />
          <Fur {...materials.skin} />
        </mesh>
        {([-1, 1] as const).map((side) => (
          <mesh
            key={side}
            ref={side === -1 ? leftEye : rightEye}
            position={[0.26, 0.1, side * 0.28]}
            scale={[0.06, 0.06, 0.06]}
          >
            <icosahedronGeometry args={[1, 1]} />
            <Fur {...materials.eye} />
          </mesh>
        ))}
        <group ref={leftEar} position={[-0.12, 0.28, -0.2]} rotation={[-0.5, 0, 0]}>
          <mesh position={[0, 0.1, 0]} scale={[0.1, 0.17, 0.13]}>
            <icosahedronGeometry args={[1, 1]} />
            <Fur {...materials.ear} />
          </mesh>
        </group>
        <group ref={rightEar} position={[-0.12, 0.28, 0.2]} rotation={[0.5, 0, 0]}>
          <mesh position={[0, 0.1, 0]} scale={[0.1, 0.17, 0.13]}>
            <icosahedronGeometry args={[1, 1]} />
            <Fur {...materials.ear} />
          </mesh>
        </group>
      </group>

      {([-1, 1] as const).flatMap((side) =>
        [-0.5, 0.6].map((x) => (
          <mesh key={`${side}${x}`} position={[x, -0.6, side * 0.34]} scale={[0.16, 0.12, 0.13]}>
            <icosahedronGeometry args={[1, 0]} />
            <Fur {...materials.skin} />
          </mesh>
        )),
      )}
    </group>
  );
}
