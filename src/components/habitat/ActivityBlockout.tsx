import type { Footprint, HabitatObjectRecord } from './contracts';
import { HabitatObject, useHabitatStage, WOOD } from './HabitatStageContext';

// The fleece mat and the lighter wood of a token's face.
const FLEECE = '#7fa6a0';
const TOKEN_FACE = '#c89a62';

const MAT_MARGIN = 0.4;
const MAT_HEIGHT = 0.04;
const TOKEN_RADIUS = 0.22;

/** The fleece mat's floor, drawn around every token with a margin, from the tokens' own footprints. */
export function matFootprint(tokens: readonly HabitatObjectRecord[]): Footprint {
  const footprints = tokens.flatMap((token) => (token.footprint ? [token.footprint] : []));
  return {
    minX: Math.min(...footprints.map((f) => f.minX)) - MAT_MARGIN,
    maxX: Math.max(...footprints.map((f) => f.maxX)) + MAT_MARGIN,
    minZ: Math.min(...footprints.map((f) => f.minZ)) - MAT_MARGIN,
    maxZ: Math.max(...footprints.map((f) => f.maxZ)) + MAT_MARGIN,
  };
}

/** A wooden disc with a lighter face, standing in for an Interest's icon. Not a button: it opens nothing yet. */
function Token({ id }: { id: string }) {
  return (
    <HabitatObject id={id}>
      <mesh position={[0, 0.03, 0]}>
        <cylinderGeometry args={[TOKEN_RADIUS, TOKEN_RADIUS, 0.1, 24]} />
        <meshStandardMaterial color={WOOD} />
      </mesh>
      <mesh position={[0, 0.085, 0]}>
        <cylinderGeometry args={[TOKEN_RADIUS * 0.7, TOKEN_RADIUS * 0.7, 0.012, 24]} />
        <meshStandardMaterial color={TOKEN_FACE} />
      </mesh>
    </HabitatObject>
  );
}

/** Back-right Playpen: a fleece mat with one wooden token per Interest. */
export default function ActivityBlockout() {
  const { layout } = useHabitatStage();
  const tokens = layout.objects.filter((object) => object.id.startsWith('interest:'));
  if (tokens.length === 0) return null;
  const mat = matFootprint(tokens);
  return (
    <group>
      <mesh position={[(mat.minX + mat.maxX) / 2, MAT_HEIGHT / 2, (mat.minZ + mat.maxZ) / 2]}>
        <boxGeometry args={[mat.maxX - mat.minX, MAT_HEIGHT, mat.maxZ - mat.minZ]} />
        <meshStandardMaterial color={FLEECE} />
      </mesh>
      {tokens.map((token) => (
        <Token key={token.id} id={token.id} />
      ))}
    </group>
  );
}
