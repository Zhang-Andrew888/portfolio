/** The one suitcase, which holds a different role's object each time it opens. */
export interface Packing {
  /** From 0, shut, to 1, wide open. */
  progress: number;
  /** The role whose object is packed inside. */
  role: string | null;
}

const SECONDS = { open: 1, shut: 0.5 };
/** It swings its lid back and then raises what is inside. */
export const STEPS = { lid: [0, 0.5], rise: [0.28, 1] } as const;

/** Moves toward the open role. To change roles it first packs up and shuts its lid. */
export function pack({ progress, role }: Packing, open: string | null, delta: number, moving: boolean): Packing {
  if (!moving) return { progress: open === null ? 0 : 1, role: open };
  if (open === null) return { progress: Math.max(0, progress - delta / SECONDS.shut), role };
  if (role === open) return { progress: Math.min(1, progress + delta / SECONDS.open), role };
  if (progress > 0) return { progress: Math.max(0, progress - delta / SECONDS.shut), role };
  return { progress, role: open };
}
