import { z } from 'astro:content';

export const courseSchema = z
  .object({
    number: z.string().regex(/^[A-Z]{2,5} \d{4}$/),
    name: z.string().min(1),
  })
  .strict();

export const interestSchema = z
  .object({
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
  })
  .strict();
