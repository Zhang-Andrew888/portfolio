import { describe, it, expect, beforeAll } from 'vitest';
import { experimental_AstroContainer } from 'astro/container';
import FoodBowl from './components/places/FoodBowl.astro';
import { SKILL_GROUPS, educationSchema, skillSchema } from './content/schemas';
import coursesData from './data/courses.json';
import educationData from './data/education.json';
import skillsData from './data/skills.json';
import { SKILL_ICON_PATHS } from './data/skill-icons';

let html: string;

const text = (fragment: string) =>
  fragment
    .replace(/<svg[\s\S]*?<\/svg>/g, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim();

/** The visible text of each Skill Group, keyed by its h3, in page order. */
function renderedGroups(): { group: string; skills: string[] }[] {
  return [...html.matchAll(/<h3[^>]*>([\s\S]*?)<\/h3>\s*<ul[^>]*>([\s\S]*?)<\/ul>/g)].map((m) => ({
    group: text(m[1]),
    skills: [...m[2].matchAll(/<li[^>]*>([\s\S]*?)<\/li>/g)].map((li) => text(li[1])),
  }));
}

beforeAll(async () => {
  const container = await experimental_AstroContainer.create();
  html = await container.renderToString(FoodBowl);
});

describe('The Food Bowl', () => {
  it('shows its Place name with the Plain Label directly beneath', () => {
    expect(html).toMatch(
      /<h2 id="education-skills-heading">The Food Bowl<\/h2>\s*<p id="education-skills-label">Education &amp; Skills<\/p>/,
    );
  });

  it('shows the education', () => {
    const body = text(html);
    expect(body).toContain('Cornell University');
    expect(body).toContain('Degree B.A.');
    expect(body).toContain('Major Computer Science');
    expect(body).toContain('Minors Artificial Intelligence, Law & Society');
    expect(body).toContain('Expected graduation 2029');
  });

  it('renders every Course as "number - name" in file order', () => {
    const courses = html.match(/<ul[^>]*class="courses[^"]*"[^>]*>([\s\S]*?)<\/ul>/)?.[1] ?? '';
    const rendered = [...courses.matchAll(/<li[^>]*>([\s\S]*?)<\/li>/g)].map((m) => text(m[1]));
    expect(rendered).toEqual(coursesData.map((c) => `${c.number} - ${c.name}`));
    expect(rendered).toContain('CS 5470 - Systems for Large Scale Machine Learning');
  });

  it('lists the Skill Groups in order, each as an h3', () => {
    expect(renderedGroups().map((g) => g.group)).toEqual([...SKILL_GROUPS]);
  });

  it('shows every Skill by name under exactly one group', () => {
    const groups = renderedGroups();
    for (const skill of skillsData) {
      const homes = groups.filter((g) => g.skills.includes(skill.name));
      expect(homes.map((g) => g.group)).toEqual([skill.group]);
    }
    expect(groups.flatMap((g) => g.skills)).toHaveLength(skillsData.length);
  });

  it('shows the Skills the Visitor expects in each group', () => {
    expect(renderedGroups()).toEqual([
      { group: 'Languages', skills: ['TypeScript', 'JavaScript', 'Python', 'Java', 'OCaml', 'SQL'] },
      { group: 'Frameworks', skills: ['React', 'Next.js', 'Express', 'Three.js', 'JavaFX'] },
      {
        group: 'Infrastructure & Tools',
        skills: ['Git', 'Firebase', 'AWS S3', 'Prisma', 'Vercel'],
      },
      { group: 'ML', skills: ['PyTorch', 'Federated Learning', 'LLM APIs (Claude, OpenAI)'] },
    ]);
  });

  it('gives every Skill a decorative icon next to its name', () => {
    const items = [...html.matchAll(/<li[^>]*>(?:(?!<\/li>)[\s\S])*<svg[\s\S]*?<\/li>/g)].map((m) => m[0]);
    expect(items).toHaveLength(skillsData.length);
    for (const item of items) {
      expect(item).toMatch(/<svg[^>]*aria-hidden="true"/);
    }
  });

  it('shows no proficiency level', () => {
    expect(text(html)).not.toMatch(/beginner|intermediate|advanced|expert|proficien/i);
  });
});

describe('Food Bowl content schemas', () => {
  it('accepts every Skill in skills.json and uses a known icon', () => {
    for (const skill of skillsData) {
      expect(() => skillSchema.parse(skill)).not.toThrow();
      expect(Object.keys(SKILL_ICON_PATHS)).toContain(skill.icon);
    }
  });

  it('rejects a proficiency field', () => {
    expect(() =>
      skillSchema.parse({ name: 'Rust', group: 'Languages', icon: 'generic', proficiency: 'expert' }),
    ).toThrow();
  });

  it('rejects an unknown group', () => {
    expect(() =>
      skillSchema.parse({ name: 'Rust', group: 'Hobbies', icon: 'generic' }),
    ).toThrow();
  });

  it('rejects an unknown icon', () => {
    expect(() =>
      skillSchema.parse({ name: 'Rust', group: 'Languages', icon: 'rust' }),
    ).toThrow();
  });

  it('accepts the education in education.json and rejects unknown keys', () => {
    expect(() => educationSchema.parse(educationData)).not.toThrow();
    expect(() => educationSchema.parse({ ...educationData, gpa: '4.0' })).toThrow();
  });

  it('rejects a malformed graduation year', () => {
    expect(() => educationSchema.parse({ ...educationData, expectedGraduation: 'soon' })).toThrow();
  });
});
