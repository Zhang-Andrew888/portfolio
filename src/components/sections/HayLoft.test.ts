import { describe, it, expect, beforeAll, vi } from 'vitest';
import { experimental_AstroContainer } from 'astro/container';
import HayLoft from './HayLoft.astro';
import ProjectCard from '../ProjectCard.astro';
import type { Project } from '../../content/schemas';
import projectsData from '../../data/projects.json';

vi.mock('astro:content', async () => (await import('../../test-support/astro-content')).astroContentMock);

const names = [
  'Ember',
  'Burger.AI',
  'Waldo Guidewire Policy',
  'Mavuno',
  "Anabel's Grocery",
  'AnyCard',
  'Menuvo',
];

const escape = (text: string) => text.replace(/&/g, '&amp;').replace(/'/g, '&#39;');

// Scoped styles add data-astro-cid-* attributes; a Visitor never sees them.
const plain = (html: string) => html.replace(/ data-astro-cid-\w+/g, '');

let container: Awaited<ReturnType<typeof experimental_AstroContainer.create>>;
let cards: string[];

beforeAll(async () => {
  container = await experimental_AstroContainer.create();
  const html = plain(await container.renderToString(HayLoft));
  cards = html.split('<article').slice(1);
});

describe('The Hay Loft', () => {
  it('shows the Place name with its Plain Label directly beneath', async () => {
    const html = plain(await container.renderToString(HayLoft));
    expect(html).toMatch(/<h2 id="projects-heading">The Hay Loft<\/h2>\s*<p id="projects-label">Projects<\/p>/);
  });

  it('puts its id and heading group from the Section list, with one slot right after the heading group', async () => {
    const html = plain(await container.renderToString(HayLoft));
    expect(html).toMatch(/<section id="projects" aria-labelledby="projects-heading projects-label">/);
    expect(html).toMatch(/<\/hgroup>\s*<div[^>]*data-prop-slot="projects"[^>]*><\/div>/);
    expect(html.match(/data-prop-slot=/g)).toHaveLength(1);
  });

  it('shows seven Project cards in order, each with an h3 name', () => {
    expect(cards).toHaveLength(7);
    cards.forEach((card, i) => {
      expect(card).toContain(`<h3>${escape(names[i])}</h3>`);
    });
  });

  it('shows one-liner, then Contribution, then Context Badge in each card', () => {
    cards.forEach((card, i) => {
      const project = projectsData[i];
      const oneLiner = card.indexOf(escape(project.oneLiner));
      const label = card.indexOf('What I built');
      const contribution = card.indexOf(escape(project.contribution));
      const badge = card.indexOf(`>${project.contextBadge}</p>`);
      expect(oneLiner).toBeGreaterThan(card.indexOf('</h3>'));
      expect(label).toBeGreaterThan(oneLiner);
      expect(contribution).toBeGreaterThan(label);
      expect(badge).toBeGreaterThan(contribution);
    });
  });

  it('renders Placeholder text as-is', () => {
    expect(cards[3]).toContain('Placeholder: one line on what Mavuno does.');
    expect(cards[3]).toContain('Placeholder: what Andrew built on Mavuno.');
  });

  it('gives a Source Link only to Projects with a public repo, never Mavuno', () => {
    cards.forEach((card, i) => {
      const project = projectsData[i];
      const links = [...card.matchAll(/<a [^>]*>/g)];
      if ('sourceUrl' in project) {
        expect(links).toHaveLength(1);
        expect(links[0][0]).toContain(`href="${project.sourceUrl}"`);
        expect(links[0][0]).toContain(`aria-label="Source code for ${project.name}"`);
        expect(links[0][0]).toContain('target="_blank"');
        expect(links[0][0]).toContain('rel="noopener noreferrer"');
      } else {
        expect(project.name).toBe('Mavuno');
        expect(links).toHaveLength(0);
        expect(card).not.toContain('Source');
      }
    });
  });

  it('marks exactly the three Headline Projects as headline', () => {
    const headline = cards.filter((card) => card.includes('data-headline="true"'));
    expect(headline).toHaveLength(3);
    expect(headline.map((card) => card.match(/<h3>(.*?)<\/h3>/)?.[1])).toEqual([
      'Ember',
      'Burger.AI',
      'Waldo Guidewire Policy',
    ]);
  });

  it('renders no images for the seven Projects as shipped', () => {
    expect(cards.join('')).not.toContain('<img');
  });
});

describe('Project card', () => {
  const base: Project = {
    id: 'sample',
    name: 'Sample',
    oneLiner: 'A sample Project.',
    contribution: 'Built the sample.',
    contextBadge: 'Solo',
    headline: false,
    order: 1,
  };

  it('renders an image with its alt text when present', async () => {
    const html = plain(await container.renderToString(ProjectCard, {
      props: { project: { ...base, image: { src: '/sample.png', alt: 'Screenshot of Sample' } } },
    }));
    expect(html).toMatch(/<img [^>]*src="\/sample\.png"[^>]*alt="Screenshot of Sample"/);
  });

  it('lays out without an image or a Source Link and leaves no empty element', async () => {
    const html = plain(await container.renderToString(ProjectCard, { props: { project: base } }));
    expect(html).not.toContain('<img');
    expect(html).not.toContain('<figure');
    expect(html).not.toContain('<a ');
    expect(html).not.toMatch(/<(p|div|h3)[^>]*>\s*<\/\1>/);
  });

  it('keeps long names and Contributions in the card text', async () => {
    const name = 'Supercalifragilisticexpialidocious'.repeat(4);
    const contribution = 'Shipped '.repeat(200);
    const html = plain(
      await container.renderToString(ProjectCard, {
        props: { project: { ...base, name, contribution } },
      }),
    );
    expect(html).toContain(`<h3>${name}</h3>`);
    expect(html).toContain(contribution);
  });
});
