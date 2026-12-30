import { z } from 'astro/zod';
import { SKILL_ICONS } from '../data/skill-icons';

export const courseSchema = z.object({
  id: z.string().optional(),
  number: z.string().regex(/^[A-Z]{2,5} \d{4}$/),
  name: z.string().min(1),
}).strict();

export const interestSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  text: z.string().min(1),
  /** Where to see more of it. */
  link: z
    .object({
      label: z.string().min(1),
      accessibleName: z.string().min(1),
      href: z.string().regex(/^https:\/\/\S+$/),
    })
    .strict()
    .optional(),
}).strict();
export type Interest = z.infer<typeof interestSchema>;

export const contextBadges = [
  'Hackathon',
  'Hack4Impact client project',
  'Course project',
  'Solo',
] as const;

export const projectSchema = z.object({
  id: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/),
  name: z.string().min(1),
  description: z.string().min(1),
  techStack: z.array(z.string().min(1)).min(1),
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
}).strict();

export type About = z.infer<typeof aboutSchema>;

export const roleSchema = z.object({
  id: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/),
  role: z.string().min(1),
  organization: z.string().min(1),
  period: z.string().min(1),
  text: z.string().min(1).optional(),
  courses: z.array(z.object({
    code: z.string().min(1),
    term: z.string().min(1),
    text: z.string().min(1),
  }).strict()).min(1).optional(),
}).strict().refine((role) => role.text !== undefined || role.courses !== undefined, 'a Role needs text or courses');
export type Role = z.infer<typeof roleSchema>;

export const contactLinkSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  accessibleName: z.string().min(1),
  href: z.string().regex(/^(https:\/\/\S+|mailto:\S+@\S+)$/),
}).strict();

export const contactSchema = z.object({
  line: z.string().min(1),
  links: z.array(contactLinkSchema).min(1),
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
