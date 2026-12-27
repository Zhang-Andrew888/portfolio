import type { Project } from '../../../content/schemas';
import type { SkillIcon } from '../../../data/skill-icons';
import type { Vec3 } from '../models/kit';

export interface Skill {
  name: string;
  group: string;
  icon: SkillIcon;
}

export interface Stand {
  project: Project;
  at: Vec3;
  /** Headline projects stand large on the workbench, and the rest small on the shelf. */
  headline: boolean;
  scale: number;
}

export const BENCH = { width: 5.3, top: 1, z: -2.35 };
export const SHELF = { width: 5.3, top: 2.96, z: -2.75 };

const spread = (count: number, width: number, i: number) => (i - (count - 1) / 2) * (width / count);

/** Every project gets exactly one stand. Models shrink when a row gets crowded. */
export function arrange(projects: readonly Project[]): Stand[] {
  const ordered = [...projects].sort((a, b) => a.order - b.order);
  return [true, false].flatMap((headline) => {
    const row = ordered.filter((project) => project.headline === headline);
    const { width, top, z } = headline ? BENCH : SHELF;
    const scale = headline ? Math.min(1, 3 / row.length) : Math.min(0.66, 2.64 / row.length);
    return row.map((project, i) => ({ project, headline, scale, at: [spread(row.length, width, i), top, z] as const }));
  });
}

export interface Tag {
  skill: Skill;
  /** The tag's middle, from the middle of the board's tag area. */
  at: readonly [number, number];
  size: readonly [number, number];
}

export interface Board {
  id: string;
  group: string;
  tags: Tag[];
}

export const BOARD = { width: 2.42, height: 1.36 };

/** One board per skill group, and one tag per skill. */
export function hang(skills: readonly Skill[]): Board[] {
  return [...new Set(skills.map((skill) => skill.group))].map((group) => {
    const members = skills.filter((skill) => skill.group === group);
    const columns = members.length <= 3 ? 1 : 2;
    const rows = Math.max(3, Math.ceil(members.length / columns));
    const [width, height] = [BOARD.width / columns, BOARD.height / rows];
    return {
      id: `skills-${group}`,
      group,
      tags: members.map((skill, i) => ({
        skill,
        at: [((i % columns) - (columns - 1) / 2) * width, ((rows - 1) / 2 - Math.floor(i / columns)) * height],
        size: [width - 0.08, height - 0.08],
      })),
    };
  });
}
