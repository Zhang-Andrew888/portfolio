import { describe, it, expect, beforeAll } from 'vitest';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { experimental_AstroContainer } from 'astro/container';
import Home from './Home.astro';
import { renderIndex } from '../../test/renderIndex';
import { SKILL_GROUPS, aboutSchema, educationSchema, skillSchema } from '../../content/schemas';
import aboutData from '../../data/about.json';
import coursesData from '../../data/courses.json';
import educationData from '../../data/education.json';
import skillsData from '../../data/skills.json';
import { SKILL_ICON_PATHS } from '../../data/skill-icons';

let html: string;
let pageHtml: string;
let container: Awaited<ReturnType<typeof experimental_AstroContainer.create>>;

beforeAll(async () => {
  container = await experimental_AstroContainer.create();
  html = await container.renderToString(Home);
  pageHtml = await renderIndex();
});

const text = (markup: string) =>
  markup
    .replace(/<svg[\s\S]*?<\/svg>/g, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&#39;|&#x27;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim();

function sourceFiles(directory: string): string[] {
  return readdirSync(directory).flatMap((name) => {
    const path = `${directory}/${name}`;
    if (statSync(path).isDirectory()) return sourceFiles(path);
    return /\.(astro|css)$/.test(name) ? [path] : [];
  });
}

/** The markup of one subsection of Home, from its opening tag to the next subsection or the end. */
function subsection(id: string): string {
  const start = html.indexOf(`id="${id}"`);
  expect(start).toBeGreaterThanOrEqual(0);
  const next = html.indexOf('<div id="', start + 1);
  return html.slice(start, next === -1 ? undefined : next);
}

function link(text: string): string | undefined {
  const match = [...html.matchAll(/<a\b([^>]*)>\s*([^<]*?)\s*<\/a>/g)].find((m) => m[2] === text);
  return match?.[1].match(/href="([^"]*)"/)?.[1];
}

/** The visible text of each Skill Group, keyed by its h3, in page order. */
function renderedGroups(): { group: string; skills: string[] }[] {
  return [...html.matchAll(/<h3[^>]*>([\s\S]*?)<\/h3>\s*<ul[^>]*>([\s\S]*?)<\/ul>/g)]
    .map((m) => ({
      group: text(m[1]),
      skills: [...m[2].matchAll(/<li[^>]*>([\s\S]*?)<\/li>/g)].map((li) => text(li[1])),
    }))
    .filter(({ group }) => (SKILL_GROUPS as readonly string[]).includes(group));
}

describe('Home', () => {
  it('is the section with id "home", labelled by its h1', () => {
    expect(html).toMatch(/<section id="home"[^>]*aria-labelledby="home-heading"/);
    expect(html).toMatch(/<h1 id="home-heading"[^>]*>Andrew Zhang<\/h1>/);
  });

  it('shows Andrew Zhang as the only h1 on the page', () => {
    expect(pageHtml.match(/<h1[\s>]/g)).toHaveLength(1);
  });

  it('is the first Section on the page', () => {
    expect(pageHtml.match(/<section id="([^"]+)"/)?.[1]).toBe('home');
  });

  it('shows no Plain Label and none of the old Place names', () => {
    expect(html).not.toContain('home-label');
    for (const old of ['The Hutch', 'The Nest', 'The Food Bowl']) {
      expect(html).not.toContain(old);
      expect(pageHtml).not.toContain(old);
    }
  });

  it('shows the one-line intro after the name', () => {
    const intro =
      'Computer Science at Cornell University, building systems, full-stack apps and machine learning models.';
    expect(html).toContain(intro);
    expect(html.indexOf('Andrew Zhang')).toBeLessThan(html.indexOf(intro));
  });

  it('links "See my Projects" to the Projects Section', () => {
    expect(link('See my Projects')).toBe('#projects');
    expect(pageHtml).toMatch(/<section id="projects"/);
  });

  it('has no Resume button', () => {
    expect(link('Resume')).toBeUndefined();
    expect(html).not.toContain('Resume');
    expect(html).not.toContain('resume.pdf');
  });

  it('renders exactly one empty, hidden Prop Slot for home, right after the heading', () => {
    expect(html.match(/data-prop-slot="/g)).toHaveLength(1);
    const tag = html.match(/<div\b[^>]*data-prop-slot="home"[^>]*><\/div>/)?.[0];
    expect(tag).toBeDefined();
    expect(tag).toContain('aria-hidden="true"');
    expect(tag).toMatch(/class="[^"]*\bprop-slot\b[^"]*\bhabitat-decor\b/);
    expect(html.indexOf('data-prop-slot=')).toBeGreaterThan(html.indexOf('</h1>'));
    expect(html.indexOf('data-prop-slot=')).toBeLessThan(html.indexOf('building systems'));
  });

  it('has no hero photo, scrim or Herd area', () => {
    expect(html).not.toContain('<img class="hutch-backdrop');
    expect(html).not.toMatch(/scrim|data-herd-area|hero/i);
  });

  it('uses no one-off Plain Mode selectors in any component or stylesheet', () => {
    const sources = sourceFiles(new URL('../../', import.meta.url).pathname);
    for (const source of sources) {
      expect(readFileSync(source, 'utf8'), source).not.toContain('data-plain-mode');
    }
  });

  it('puts About and Education & Skills inside Home, in that order, as h2 headings', () => {
    const home = pageHtml.slice(
      pageHtml.indexOf('<section id="home"'),
      pageHtml.indexOf('<section id="projects"'),
    );
    expect(home).toMatch(/<h2 id="about-heading"[^>]*>About<\/h2>/);
    expect(home).toMatch(/<h2 id="education-skills-heading"[^>]*>Education &amp; Skills<\/h2>/);
    expect(home.indexOf('id="about"')).toBeGreaterThan(home.indexOf('</h1>'));
    expect(home.indexOf('id="education-skills"')).toBeGreaterThan(home.indexOf('id="about"'));
    expect(home.match(/<section\b/g)).toHaveLength(1);
  });

  it('steps headings down without skipping a level', () => {
    const levels = [...html.matchAll(/<h([1-6])[\s>]/g)].map((m) => Number(m[1]));
    // h1, About h2 with its Experience h3, Education & Skills h2 with the four Skill Group h3s.
    expect(levels).toEqual([1, 2, 3, 2, 3, 3, 3, 3]);
  });
});

describe('Home: About', () => {
  it('shows the subtitle and the bio', () => {
    const visible = text(subsection('about'));
    expect(visible).toContain('Computer Science at Cornell University');
    for (const paragraph of aboutData.paragraphs) {
      expect(visible).toContain(paragraph);
    }
  });

  it('shows the portrait with its alt text in the introduction', () => {
    expect(html.slice(0, html.indexOf('id="about"'))).toMatch(/<img[^>]*alt="Andrew Zhang"/);
  });

  it('lists both Experience entries under an h3 heading', () => {
    const about = subsection('about');
    expect(about).toMatch(/<h3[^>]*>Experience<\/h3>/);
    const visible = text(about);
    for (const entry of aboutData.experience) {
      expect(visible).toContain(entry.role);
      expect(visible).toContain(entry.organization);
      expect(visible).toContain(entry.period);
      expect(visible).toContain(entry.description);
    }
    expect(about.match(/<li[\s>]/g)).toHaveLength(2);
  });

  it('still shows all the text when the portrait file is missing', async () => {
    const missing = await container.renderToString(Home, {
      props: { about: { ...aboutData, photo: { file: 'missing.png', alt: 'Andrew Zhang' } } },
    });
    expect(missing).not.toContain('<img');
    const visible = text(missing);
    for (const paragraph of aboutData.paragraphs) {
      expect(visible).toContain(paragraph);
    }
    expect(visible).toContain('Researcher');
  });
});

describe('Home: Education & Skills', () => {
  it('shows the education', () => {
    const body = text(subsection('education-skills'));
    expect(body).toContain('Cornell University');
    expect(body).toContain('Degree B.A.');
    expect(body).toContain('Major Computer Science');
    expect(body).toContain('Minors Artificial Intelligence, Law & Society');
    expect(body).toContain('Expected graduation 2029');
  });

  it('files every Course once as "number - name", one drawer per subject', () => {
    const drawers = [...html.matchAll(/<ul[^>]*class="courses[^"]*"[^>]*>([\s\S]*?)<\/ul>/g)].map(
      (m) => [...m[1].matchAll(/<li[^>]*>([\s\S]*?)<\/li>/g)].map((li) => text(li[1])),
    );
    const named = (prefixes: string[]) =>
      coursesData
        .filter((c) => prefixes.includes(c.number.split(' ')[0]))
        .map((c) => `${c.number} - ${c.name}`);
    expect(drawers).toEqual([named(['CS']), named(['INFO']), named(['MATH', 'ENGRI']), named(['GERST', 'CLASS', 'HD', 'ITAL'])]);
    expect(drawers.flat()).toHaveLength(coursesData.length);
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
      { group: 'Languages', skills: ['TypeScript', 'Python', 'Java', 'C', 'Rust', 'OCaml'] },
      { group: 'Frameworks', skills: ['React', 'Next.js', 'Express', 'Django', 'Spring Boot', 'JavaFX'] },
      { group: 'Infrastructure & Tools', skills: ['Git', 'Docker', 'Kubernetes', 'AWS S3', 'Redis', 'Prisma'] },
      { group: 'ML', skills: ['PyTorch', 'Federated Learning', 'AI Agents', 'Agent Harnesses'] },
    ]);
  });

  it('gives every Skill a decorative icon next to its name', () => {
    const items = [
      ...subsection('education-skills').matchAll(/<li[^>]*>(?:(?!<\/li>)[\s\S])*<svg[\s\S]*?<\/li>/g),
    ].map((m) => m[0]);
    expect(items).toHaveLength(skillsData.length);
    for (const item of items) {
      expect(item).toMatch(/<svg[^>]*aria-hidden="true"/);
    }
  });

  it('shows no proficiency level', () => {
    expect(text(html)).not.toMatch(/beginner|intermediate|advanced|expert|proficien/i);
  });
});

describe('Home content schemas', () => {
  it('validates about.json', () => {
    expect(() => aboutSchema.parse(aboutData)).not.toThrow();
  });

  it('rejects a portrait with empty alt text', () => {
    expect(() =>
      aboutSchema.parse({ ...aboutData, photo: { file: 'profile_pic.png', alt: '' } }),
    ).toThrow();
  });

  it('rejects unknown keys in about.json', () => {
    expect(() => aboutSchema.parse({ ...aboutData, extra: 'key' })).toThrow();
  });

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
    expect(() => skillSchema.parse({ name: 'Rust', group: 'Hobbies', icon: 'generic' })).toThrow();
  });

  it('rejects an unknown icon', () => {
    expect(() => skillSchema.parse({ name: 'Rust', group: 'Languages', icon: 'cobol' })).toThrow();
  });

  it('accepts the education in education.json and rejects unknown keys', () => {
    expect(() => educationSchema.parse(educationData)).not.toThrow();
    expect(() => educationSchema.parse({ ...educationData, gpa: '4.0' })).toThrow();
  });

  it('rejects a malformed graduation year', () => {
    expect(() => educationSchema.parse({ ...educationData, expectedGraduation: 'soon' })).toThrow();
  });
});
