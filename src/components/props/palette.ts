/** Day colors shared by every Cage Prop. Each value is copied from its source token in `src/styles/tokens.css`; `palette.test.ts` fails if one drifts. */
export const palette = {
  hay: '#d9b779',
  hayShade: '#9a8150',
  cream: '#fbf3e0',
  wood: '#6a5738',
  woodDark: '#2f2415',
  accent: '#8a4a06',
  fabric: '#1c5aa6',
  bedding: '#fff4d6',
} as const;

export type PaletteColor = keyof typeof palette;

/** The `:root` token each palette color is taken from. */
export const PALETTE_TOKENS: Readonly<Record<PaletteColor, string>> = {
  hay: '--herd-light-ground',
  hayShade: '--color-border',
  cream: '--color-background',
  wood: '--color-text-muted',
  woodDark: '--color-text',
  accent: '--color-accent',
  fabric: '--color-focus-ring',
  bedding: '--herd-light-sky',
};
