import {
  siC,
  siDjango,
  siDocker,
  siExpress,
  siGit,
  siKubernetes,
  siNextdotjs,
  siOcaml,
  siPrisma,
  siPython,
  siPytorch,
  siReact,
  siRedis,
  siRust,
  siSpringboot,
  siTypescript,
} from 'simple-icons';

/** Skills without a simple-icons logo use the generic glyph. */
export const GENERIC_SKILL_ICON = 'generic';

/** Icon slugs a Skill may use, mapped to their simple-icons SVG path (24x24 viewBox). */
export const SKILL_ICON_PATHS = {
  [GENERIC_SKILL_ICON]:
    'M12 2 21 7v10l-9 5-9-5V7l9-5Zm0 3.2L5.5 8.6v6.8l6.5 3.4 6.5-3.4V8.6L12 5.2ZM12 9.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5Z',
  c: siC.path,
  django: siDjango.path,
  docker: siDocker.path,
  express: siExpress.path,
  git: siGit.path,
  kubernetes: siKubernetes.path,
  nextdotjs: siNextdotjs.path,
  ocaml: siOcaml.path,
  prisma: siPrisma.path,
  python: siPython.path,
  pytorch: siPytorch.path,
  react: siReact.path,
  redis: siRedis.path,
  rust: siRust.path,
  springboot: siSpringboot.path,
  typescript: siTypescript.path,
} as const;

export type SkillIcon = keyof typeof SKILL_ICON_PATHS;

export const SKILL_ICONS = Object.keys(SKILL_ICON_PATHS) as [SkillIcon, ...SkillIcon[]];
