import type { Interest } from '../../../content/schemas';
import { serve } from '../../../data/menu';
import type { Vec3 } from '../models/kit';

/** A photo sized for the web when the site was built. */
export interface Photo {
  src: string;
  width: number;
  height: number;
}

export interface Dish {
  interest: Interest;
  course: string;
  photo?: Photo;
  /** Where it stands on its table. */
  at: Vec3;
  /** The same spot, in the room. */
  gaze: Vec3;
  /** Set back on a stand, to be seen over the dishes in front. */
  raised: number;
  scale: number;
}

interface Place {
  at: Vec3;
  turn: number;
  width: number;
  depth: number;
  top: number;
  /** The most a dish may grow to. */
  scale: number;
  /** Sets every other dish back and up. */
  tiered?: boolean;
}

export interface Table extends Place {
  id: string;
  label: string;
  dishes: Dish[];
}

/** Each course's spot in the room. Courses that are not listed here share the trolley. */
const PLACES: Record<string, Place> = {
  kitchen: { at: [0, 0, -1.95], turn: 0, width: 3.5, depth: 1, top: 1.26, scale: 0.92 },
  'fresh-air': { at: [-3.28, 0, -1.2], turn: 0.24, width: 2.35, depth: 1.25, top: 0.84, scale: 0.7, tiered: true },
  'quiet-table': { at: [3.08, 0, -1.05], turn: -0.24, width: 2.6, depth: 1.25, top: 0.84, scale: 0.7, tiered: true },
};
const TROLLEY: Place = { at: [2.9, 0, 1.5], turn: -0.5, width: 1.5, depth: 0.8, top: 0.7, scale: 0.6 };

/** Every interest gets exactly one dish, on its course's table. Dishes shrink when a table gets crowded. */
export function lay(interests: readonly Interest[], photos: Readonly<Record<string, Photo>> = {}): Table[] {
  return serve(interests).map(({ id, label, dishes }) => {
    const place = PLACES[id] ?? TROLLEY;
    const pitch = place.width / dishes.length;
    const scale = Math.min(place.scale, (pitch * (place.tiered ? 1.25 : 1)) / 1.35);
    return {
      ...place,
      id,
      label,
      dishes: dishes.map((interest, i) => {
        const back = place.tiered === true && i % 2 === 1;
        const raised = back ? 0.42 : 0;
        const at = [(i - (dishes.length - 1) / 2) * pitch, place.top + raised, back ? -0.24 : 0.02] as const;
        const [cos, sin] = [Math.cos(place.turn), Math.sin(place.turn)];
        return {
          interest,
          course: label,
          photo: interest.excerpt.kind === 'photo' ? photos[interest.excerpt.src] : undefined,
          at,
          gaze: [place.at[0] + at[0] * cos + at[2] * sin, at[1], place.at[2] - at[0] * sin + at[2] * cos] as const,
          raised,
          scale,
        };
      }),
    };
  });
}
