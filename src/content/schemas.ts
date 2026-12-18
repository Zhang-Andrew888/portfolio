import { z } from 'astro/zod';
import { SKILL_ICONS } from '../data/skill-icons';

export const courseSchema = z.object({
  id: z.string().optional(),
  number: z.string().regex(/^[A-Z]{2,5} \d{4}$/),
  name: z.string().min(1),
}).strict();

/** Photos live in src/assets/interests/ so astro:assets can optimize them. */
export const INTEREST_PHOTO_PATH = /^\/src\/assets\/interests\/[\w.-]+\.(jpe?g|png|webp|avif)$/i;

export const interestSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  excerpt: z.discriminatedUnion('kind', [
    z
      .object({
        kind: z.literal('text'),
        text: z.string().min(1),
      })
      .strict(),
    z
      .object({
        kind: z.literal('photo'),
        src: z.string().regex(INTEREST_PHOTO_PATH),
        alt: z.string().min(1),
      })
      .strict(),
  ]),
}).strict();

export const contextBadges = [
  'Hackathon',
  'Hack4Impact client project',
  'Course project',
  'Solo',
] as const;

export const projectSchema = z.object({
  id: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/),
  name: z.string().min(1),
  oneLiner: z.string().min(1),
  contribution: z.string().min(1),
  contextBadge: z.enum(contextBadges),
  headline: z.boolean(),
  sourceUrl: z
    .string()
    .regex(/^https:\/\/github\.com\/[\w.-]+\/[\w.-]+$/)
    .optional(),
  order: z.number(),
  image: z
    .object({
      src: z.string().min(1),
      alt: z.string().min(1),
    })
    .strict()
    .optional(),
}).strict();

export type Project = z.infer<typeof projectSchema>;
export const aboutSchema = z.object({
  photo: z
    .object({
      file: z.string().min(1),
      alt: z.string().min(1),
    })
    .strict(),
  subtitle: z.string().min(1),
  paragraphs: z.array(z.string().min(1)).min(1),
  experienceHeading: z.string().min(1),
  experience: z
    .array(
      z
        .object({
          role: z.string().min(1),
          organization: z.string().min(1),
          period: z.string().min(1),
          description: z.string().min(1),
        })
        .strict(),
    )
    .min(1),
}).strict();

export type About = z.infer<typeof aboutSchema>;
export const contactLinkSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  accessibleName: z.string().min(1),
  href: z.string().regex(/^(https:\/\/\S+|mailto:\S+@\S+)$/),
}).strict();

export const contactSchema = z.object({
  line: z.string().min(1),
  links: z.array(contactLinkSchema).min(1),
  resume: z.object({
    label: z.string().min(1),
    href: z.string().regex(/^\/\S+\.pdf$/),
    isStandIn: z.boolean(),
    standInNote: z.string().min(1),
  }).strict(),
}).strict();

export type Contact = z.infer<typeof contactSchema>;
export const SKILL_GROUPS = ['Languages', 'Frameworks', 'Infrastructure & Tools', 'ML'] as const;

export const skillSchema = z.object({
  name: z.string().min(1),
  group: z.enum(SKILL_GROUPS),
  icon: z.enum(SKILL_ICONS),
}).strict();

export const educationSchema = z.object({
  school: z.string().min(1),
  degree: z.string().min(1),
  major: z.string().min(1),
  minors: z.array(z.string().min(1)),
  expectedGraduation: z.string().regex(/^\d{4}$/),
}).strict();

/** The spots on a Piggie's body or head where a coat patch can sit. */
export const PATCH_PLACEMENTS = [
  'forehead',
  'left-cheek',
  'right-cheek',
  'chin',
  'back',
  'rump',
  'left-flank',
  'right-flank',
] as const;

const hexColor = z.string().regex(/^#[0-9a-f]{6}$/i);

export const coatSchema = z
  .object({
    base: hexColor,
    patches: z
      .array(z.object({ color: hexColor, placement: z.enum(PATCH_PLACEMENTS) }).strict())
      .refine((patches) => new Set(patches.map((p) => p.placement)).size === patches.length, {
        message: 'a coat has at most one patch per placement',
      }),
    ear: hexColor,
    eye: hexColor,
  })
  .strict();

export const piggieSchema = z
  .object({
    id: z.string().min(1),
    name: z.string().min(1),
    coat: coatSchema,
  })
  .strict();

/** The Herd is exactly two Piggies. */
export const herdSchema = z
  .array(piggieSchema)
  .length(2)
  .refine((piggies) => new Set(piggies.map((p) => p.id)).size === piggies.length, {
    message: 'Piggie ids must be unique',
  });
