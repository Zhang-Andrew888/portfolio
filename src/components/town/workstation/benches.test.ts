import { describe, expect, it } from 'vitest';
import { projectSchema, skillSchema } from '../../../content/schemas';
import projectData from '../../../data/projects.json';
import skillData from '../../../data/skills.json';
import { BOARD, arrange, hang } from './benches';

const projects = projectData.map((project) => projectSchema.parse(project));
const skills = skillData.map((skill) => skillSchema.parse(skill));

describe('arrange', () => {
  it('gives every project exactly one stand of its own', () => {
    const stands = arrange(projects);
    expect(stands.map(({ project }) => project.id).sort()).toEqual(projects.map(({ id }) => id).sort());
    expect(new Set(stands.map(({ at }) => at.join())).size).toBe(projects.length);
  });

  it('puts the headline projects on the workbench in order, larger than the rest', () => {
    const [bench, shelf] = [true, false].map((headline) => arrange(projects).filter((stand) => stand.headline === headline));
    expect(bench.map(({ project }) => project.id)).toEqual(['ember', 'burger-ai', 'waldo-guidewire-policy']);
    expect(bench[0].scale).toBeGreaterThan(shelf[0].scale);
  });
});

describe('hang', () => {
  it('gives every skill exactly one tag, on its group board', () => {
    const tags = hang(skills).flatMap((board) => board.tags.map(({ skill }) => `${board.group}/${skill.name}`));
    expect(tags.sort()).toEqual(skills.map(({ group, name }) => `${group}/${name}`).sort());
  });

  it('keeps tags on the board, even with many skills', () => {
    const many = Array.from({ length: 13 }, (_, i) => ({ ...skills[0], name: `Skill ${i}` }));
    for (const { tags } of hang([...skills, ...many])) {
      for (const { at, size } of tags) {
        expect(Math.abs(at[0]) + size[0] / 2).toBeLessThanOrEqual(BOARD.width / 2);
        expect(Math.abs(at[1]) + size[1] / 2).toBeLessThanOrEqual(BOARD.height / 2);
      }
    }
  });
});
