import { z } from 'astro/zod';

export const courseSchema = z.object({
  id: z.string().optional(),
  number: z.string().regex(/^[A-Z]{2,5} \d{4}$/),
  name: z.string().min(1),
}).strict();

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
        src: z.string().min(1),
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
