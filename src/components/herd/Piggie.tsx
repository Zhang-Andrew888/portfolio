import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import type { Group } from 'three';
import {
  BODY_RADII,
  HEAD_POSITION,
  HEAD_RADII,
  coatMaterials,
  patchTransform,
  type Coat,
  type SurfaceMaterial,
} from './coat';
import { REST_POSE, idlePose } from './idle';
import { sampleTrajectory } from './trajectory';
import type { TrajectoryPoint } from './settleSpot';

interface PiggieProps {
  coat: Coat;
  position?: [number, number, number];
  /** Turns the Piggie around the vertical axis, in radians; 0 faces +x. */
  rotationY?: number;
  scale?: number;
  /** Offsets the idle animation in time so Piggies do not move in unison. */
  seed?: number;
  /** When false the Piggie holds its rest pose and nothing moves. */
  animate: boolean;
  night?: boolean;
  trajectory?: TrajectoryPoint[];
  /** With no trajectory, jump to `position` and `scale` instead of easing toward them. */
  snap?: boolean;
  onPose?: (pose: TrajectoryPoint) => void;
}

/** How quickly a Piggie eases to a spot it has no route to; about 8% a frame at 60 fps. */
const EASE_PER_SECOND = 5;

function Fur({ color, roughness }: SurfaceMaterial) {
  return <meshStandardMaterial color={color} roughness={roughness} flatShading />;
}

/** A low-poly guinea pig built from three.js primitives, colored from a coat description. */
export default function Piggie({
  coat,
  position = [0, 0, 0],
  rotationY = 0,
  scale = 1,
  seed = 0,
  animate,
  night = false,
  trajectory,
  snap = false,
  onPose,
}: PiggieProps) {
  const materials = coatMaterials(coat);
  const body = useRef<Group>(null);
  const root = useRef<Group>(null);
  const initialized = useRef(false);
  const activeTrajectory = useRef<TrajectoryPoint[] | undefined>(undefined);
  const trajectoryStartedAt = useRef(0);
  const leftEar = useRef<Group>(null);
  const rightEar = useRef<Group>(null);

  useFrame(({ clock }, delta) => {
    const pose = animate ? idlePose(clock.elapsedTime, seed, night) : REST_POSE;
    body.current?.scale.set(1, pose.breath, 1);
    // Ears tilt outward: the left ear (-z) about +x, the right ear (+z) the other way.
    leftEar.current?.rotation.set(-0.5 - pose.leftEar, 0, 0);
    rightEar.current?.rotation.set(0.5 + pose.rightEar, 0, 0);
    if (root.current) {
      if (activeTrajectory.current !== trajectory) {
        activeTrajectory.current = trajectory;
        trajectoryStartedAt.current = clock.elapsedTime;
      }
      if (trajectory) {
        const point = sampleTrajectory(trajectory, (clock.elapsedTime - trajectoryStartedAt.current) / 1.4);
        root.current.position.set(point.x, point.y, 0);
        root.current.scale.setScalar(point.scale);
      } else if (snap) {
        root.current.position.set(position[0], position[1], 0);
        root.current.scale.setScalar(scale);
      } else {
        // Ease toward the spot at a pace that does not depend on the frame rate.
        const ease = 1 - Math.exp(-delta * EASE_PER_SECOND);
        root.current.position.x += (position[0] - root.current.position.x) * ease;
        root.current.position.y += (position[1] - root.current.position.y) * ease;
        root.current.scale.setScalar(root.current.scale.x + (scale - root.current.scale.x) * ease);
      }
      onPose?.({ x: root.current.position.x, y: root.current.position.y, scale: root.current.scale.x });
    }
  });

  return (
    <group
      ref={(group) => {
        root.current = group;
        if (group && !initialized.current) {
          group.position.set(...position);
          group.scale.setScalar(scale);
          initialized.current = true;
        }
      }}
      rotation={[0, rotationY, 0]}
    >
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

      <group position={[HEAD_POSITION[0], HEAD_POSITION[1], HEAD_POSITION[2]]}>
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
          <mesh key={side} position={[0.26, 0.1, side * 0.28]} scale={[0.06, 0.06 * (animate && night ? 0.48 : 1), 0.06]}>
            <icosahedronGeometry args={[1, 1]} />
            <Fur {...materials.eye} />
          </mesh>
        ))}
        <group ref={leftEar} position={[-0.12, 0.28, -0.2]}>
          <mesh position={[0, 0.1, 0]} scale={[0.1, 0.17, 0.13]}>
            <icosahedronGeometry args={[1, 1]} />
            <Fur {...materials.ear} />
          </mesh>
        </group>
        <group ref={rightEar} position={[-0.12, 0.28, 0.2]}>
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
