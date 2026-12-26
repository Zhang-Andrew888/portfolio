/** The soft lighting for the Herd's scene, read from the Habitat's lighting tokens. */
export interface HerdLighting {
  sky: string;
  ground: string;
  key: string;
  ambientIntensity: number;
  keyIntensity: number;
}

const FALLBACK: HerdLighting = {
  sky: '#ffffff',
  ground: '#808080',
  key: '#ffffff',
  ambientIntensity: 0.8,
  keyIntensity: 0.6,
};

function color(value: string, fallback: string): string {
  return /^#[0-9a-f]{6}$/i.test(value) ? value : fallback;
}

function intensity(value: string, fallback: number): number {
  const parsed = Number.parseFloat(value);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : fallback;
}

/** `read` returns the computed value of a CSS custom property, as getPropertyValue does. */
export function parseLighting(read: (name: string) => string): HerdLighting {
  const get = (name: string) => read(name).trim();
  return {
    sky: color(get('--herd-light-sky'), FALLBACK.sky),
    ground: color(get('--herd-light-ground'), FALLBACK.ground),
    key: color(get('--herd-light-key'), FALLBACK.key),
    ambientIntensity: intensity(get('--herd-light-ambient'), FALLBACK.ambientIntensity),
    keyIntensity: intensity(get('--herd-light-key-intensity'), FALLBACK.keyIntensity),
  };
}

/** Reads the lighting tokens from `:root`. The mood (`data-mood`) is not an input. */
export function readPageLighting(): HerdLighting {
  const style = getComputedStyle(document.documentElement);
  return parseLighting((name) => style.getPropertyValue(name));
}
