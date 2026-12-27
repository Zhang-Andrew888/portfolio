/** Mochi's coat presets. `mode` selects the marking the fur shader paints. */
export const COAT_PATTERNS = { dutch: 0, tortoiseshell: 1, agouti: 2, self: 3 } as const;

export interface MochiCoat {
  id: string;
  name: string;
  pattern: keyof typeof COAT_PATTERNS;
  base: string;
  /** Second fur color; self coats have none. */
  accent?: string;
  /** Tint of the ears and, for coats without white feet, the paws. */
  skin: string;
  /** Overrides the right ear, which sits on a dark patch of the tortoiseshell coat. */
  rightEar?: string;
}

const PALE = '#ffffff';

export const COATS = [
  { id: 'tortoiseshell-white', name: 'Tortoiseshell & white', pattern: 'tortoiseshell', base: '#ba5727', accent: '#302d31', skin: PALE, rightEar: '#786469' },
  { id: 'original', name: 'Original', pattern: 'dutch', base: '#e78a29', accent: '#fffaf5', skin: PALE },
  { id: 'black-dutch', name: 'Black Dutch', pattern: 'dutch', base: '#302d31', accent: '#fffaf5', skin: '#695961' },
  { id: 'chocolate-dutch', name: 'Chocolate Dutch', pattern: 'dutch', base: '#643d2f', accent: '#fffaf5', skin: '#a07870' },
  { id: 'golden-agouti', name: 'Golden agouti', pattern: 'agouti', base: '#402b21', accent: '#de9044', skin: '#695961' },
  { id: 'silver-agouti', name: 'Silver agouti', pattern: 'agouti', base: '#333237', accent: '#deddd9', skin: '#695961' },
  { id: 'cream', name: 'Cream', pattern: 'self', base: '#f1d2a0', skin: PALE },
  { id: 'red', name: 'Red', pattern: 'self', base: '#b54e22', skin: PALE },
  { id: 'chocolate', name: 'Chocolate', pattern: 'self', base: '#603b30', skin: '#a07870' },
  { id: 'black', name: 'Black', pattern: 'self', base: '#302d31', skin: '#695961' },
] as const satisfies readonly MochiCoat[];

export type CoatId = (typeof COATS)[number]['id'];

export const COAT_IDS = COATS.map((coat) => coat.id) as [CoatId, ...CoatId[]];

export function coatById(id: CoatId): MochiCoat {
  return COATS.find((coat) => coat.id === id)!;
}
