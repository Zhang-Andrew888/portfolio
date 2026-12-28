import { useMemo } from 'react';
import { BoxGeometry, BufferAttribute, CylinderGeometry, ExtrudeGeometry, Matrix4, MeshStandardMaterial, Shape, SphereGeometry, type BufferGeometry } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createRandom } from '../../../scripts/random';
import { Scatter, arch, roundedBox, type Placement, type Vec3 } from './kit';
import { HOUSE, planTown, within } from './town-plan';

const { width: W, depth: D, height: H, rise: RISE } = HOUSE;

/** The tiled roof of Roof in one piece, so a whole town of them is one draw call. */
function roofGeometry(): BufferGeometry {
  const random = createRandom(6);
  const angle = Math.atan2(RISE, D / 2);
  const length = Math.hypot(D / 2, RISE) + 0.24;
  const span = W + 0.3;
  const pieces: BufferGeometry[] = [];
  const add = (geometry: BufferGeometry, shade: number, matrix: Matrix4) => {
    const piece = geometry.toNonIndexed().applyMatrix4(matrix);
    const colors = new Float32Array(piece.getAttribute('position').count * 3);
    for (let i = 0; i < colors.length; i += 3) colors.set([shade, shade * 0.96, shade * 0.94], i);
    piece.setAttribute('color', new BufferAttribute(colors, 3));
    pieces.push(piece);
    geometry.dispose();
  };

  for (const spin of [0, Math.PI]) {
    const slope = new Matrix4()
      .makeRotationY(spin)
      .multiply(new Matrix4().makeTranslation(0, RISE / 2, D / 4))
      .multiply(new Matrix4().makeRotationX(angle))
      .multiply(new Matrix4().makeTranslation(0, 0, 0.12));
    add(new BoxGeometry(span, 0.09, length), 0.7, slope);
    const rows = 5;
    const columns = 9;
    for (let row = 0; row < rows; row += 1) {
      for (let column = 0; column < columns; column += 1) {
        const tile = new Matrix4()
          .makeTranslation(-span / 2 + (column + 0.5) * (span / columns), 0.07, -length / 2 + (row + 0.5) * (length / rows))
          .multiply(new Matrix4().makeRotationX(Math.PI / 2 - 0.09))
          .multiply(new Matrix4().makeScale(1, 1, 0.6));
        add(new CylinderGeometry(span / columns / 2.2, span / columns / 1.8, length / rows, 8), 0.85 + random() * 0.15, slope.clone().multiply(tile));
      }
    }
  }
  add(new CylinderGeometry(0.11, 0.11, span + 0.08, 10), 0.8, new Matrix4().makeTranslation(0, RISE + 0.06, 0).multiply(new Matrix4().makeRotationZ(Math.PI / 2)));
  const merged = mergeGeometries(pieces);
  pieces.forEach((piece) => piece.dispose());
  return merged;
}

function gableGeometry(): BufferGeometry {
  const shape = new Shape();
  shape.moveTo(-D / 2, 0);
  shape.lineTo(D / 2, 0);
  shape.lineTo(0, RISE);
  shape.lineTo(-D / 2, 0);
  return new ExtrudeGeometry(shape, { depth: W - 0.02, bevelEnabled: false })
    .translate(0, 0, -(W - 0.02) / 2)
    .rotateY(Math.PI / 2);
}

export default function Houses() {
  const shapes = useMemo(
    () => ({
      roof: roofGeometry(),
      gable: gableGeometry(),
      crown: new SphereGeometry(1, 14, 10),
      trunk: new CylinderGeometry(0.08, 0.12, 0.6, 8),
      tiles: new MeshStandardMaterial({ color: '#dd6a40', roughness: 0.45, vertexColors: true }),
    }),
    [],
  );

  const items = useMemo(() => {
    const { houses, trees } = planTown();
    const walls: Placement[] = [];
    const roofs: Placement[] = [];
    const gables: Placement[] = [];
    const frames: Placement[] = [];
    const glass: Placement[] = [];
    const chimneys: Placement[] = [];
    const trunks: Placement[] = [];
    const crowns: Placement[] = [];

    for (const house of houses) {
      const turn: Vec3 = [0, house.turn, 0];
      const [sx, sy, sz] = house.scale;
      walls.push({ at: within(house, [0, H / 2, 0]), turn, scale: [W * sx, H * sy, D * sz], color: house.wall });
      roofs.push({ at: within(house, [0, H, 0]), turn, scale: house.scale, color: house.roof });
      gables.push({ at: within(house, [0, H, 0]), turn, scale: house.scale, color: house.wall });
      frames.push({ at: within(house, [-0.45, 0, D / 2]), turn, color: '#fff3dc' });
      glass.push({ at: within(house, [-0.45, 0, D / 2 + 0.04]), turn, scale: [0.76, 0.9, 1], color: house.door });
      for (const [x, y] of [[0.45, 0.45], [-0.45, 1.15], [0.45, 1.15]] as const) {
        frames.push({ at: within(house, [x, y, D / 2]), turn, scale: [0.86, 0.56, 1], color: '#fff3dc' });
        glass.push({ at: within(house, [x, y + 0.04 / sy, D / 2 + 0.04]), turn, scale: [0.62, 0.46, 1], color: '#5fa8cf' });
      }
      chimneys.push({ at: within(house, [0.6, H + 0.65, -0.3]), turn, scale: [0.28, 0.6, 0.28], color: '#d98a62' });
    }

    for (const { at: [x, y, z], scale, cypress } of trees) {
      trunks.push({ at: [x, y + 0.3 * scale, z], scale: [scale, scale, scale], color: '#8a5634' });
      if (cypress) {
        crowns.push({ at: [x, y + 1.35 * scale, z], scale: [0.4 * scale, 1.2 * scale, 0.4 * scale], color: '#3f7d55' });
      } else {
        for (const [dx, dy, r, color] of [[0, 1.05, 0.65, '#5fae4e'], [0.4, 0.8, 0.42, '#4f9a45'], [-0.3, 1.4, 0.42, '#7cc25a']] as const) {
          crowns.push({ at: [x + dx * scale, y + dy * scale, z + 0.1], scale: [r * scale, r * scale, r * scale], color });
        }
      }
    }
    return { walls, roofs, gables, frames, glass, chimneys, trunks, crowns };
  }, []);

  return (
    <group>
      <Scatter geometry={roundedBox([1, 1, 1], 0.05)} items={items.walls} />
      <Scatter geometry={shapes.roof} items={items.roofs} material={shapes.tiles} />
      <Scatter geometry={shapes.gable} items={items.gables} />
      <Scatter geometry={arch(0.58, 0.95, 0.08)} items={items.frames} />
      <Scatter geometry={arch(0.5, 0.86, 0.06)} items={items.glass} roughness={0.2} />
      <Scatter geometry={roundedBox([1, 1, 1], 0.08)} items={items.chimneys} />
      <Scatter geometry={shapes.trunk} items={items.trunks} />
      <Scatter geometry={shapes.crown} items={items.crowns} />
    </group>
  );
}
