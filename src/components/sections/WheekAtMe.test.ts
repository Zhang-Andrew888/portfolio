import { describe, it, expect, beforeAll } from 'vitest';
import { experimental_AstroContainer } from 'astro/container';
import WheekAtMe from './WheekAtMe.astro';
import { contactSchema } from '../../content/schemas';
import contactData from '../../data/contact.json';

let container: Awaited<ReturnType<typeof experimental_AstroContainer.create>>;
let html: string;

function linkTag(markup: string, name: string): string {
  const tags = markup.match(/<a\b[^>]*>/g) ?? [];
  const tag = tags.find((t) => t.includes(`aria-label="${name}"`));
  expect(tag, `link named "${name}"`).toBeDefined();
  return tag as string;
}

beforeAll(async () => {
  container = await experimental_AstroContainer.create();
  html = await container.renderToString(WheekAtMe);
});

describe('Wheek at Me', () => {
  it('shows the Place name with its Plain Label directly beneath', () => {
    expect(html).toMatch(/<h2 id="contact-heading">Wheek at Me<\/h2>\s*<p id="contact-label">Contact<\/p>/);
  });

  it('labels the contact Section with its heading and Plain Label', () => {
    expect(html).toMatch(/<section id="contact" aria-labelledby="contact-heading contact-label"[^>]*>/);
  });

  it('shows each contact icon and label in file order without changing its accessible name', () => {
    const links = [...html.matchAll(/<a\b[^>]*aria-label="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g)];
    expect(links.map(([, name]) => name)).toEqual(contactData.links.map((link) => link.accessibleName));
    for (const [index, [, , content]] of links.entries()) {
      expect(content).toMatch(/<svg\b[^>]*aria-hidden="true"[^>]*>/);
      expect(content).toMatch(/<svg\b[^>]*focusable="false"[^>]*>/);
      expect(content).toMatch(/<path\b[^>]*d="[^"]+"/);
      expect(content.replace(/<[^>]*>/g, '').trim()).toBe(contactData.links[index].label);
    }
  });

  it('keeps exactly one empty Cage Floor after the contact links and before the footer', () => {
    expect(html.match(/data-cage-floor/g)).toHaveLength(1);
    expect(html).toMatch(/<div\b[^>]*data-cage-floor[^>]*aria-hidden="true"[^>]*><\/div>/);
    expect(html.indexOf('data-cage-floor')).toBeGreaterThan(html.indexOf('</ul>'));
    expect(html.indexOf('data-cage-floor')).toBeLessThan(html.indexOf('<footer'));
  });

  it('shows the short line inviting a Visitor to reach out', () => {
    expect(html).toContain('Want to talk about a role, a project or guinea pigs? Reach out.');
  });

  it('links to GitHub in a new tab', () => {
    const tag = linkTag(html, 'Andrew on GitHub');
    expect(tag).toContain('href="https://github.com/Zhang-Andrew888"');
    expect(tag).toContain('target="_blank"');
    expect(tag).toContain('rel="noopener noreferrer"');
  });

  it('links to LinkedIn in a new tab', () => {
    const tag = linkTag(html, 'Andrew on LinkedIn');
    expect(tag).toContain('href="https://www.linkedin.com/in/andrew-zhang-1888c/"');
    expect(tag).toContain('target="_blank"');
    expect(tag).toContain('rel="noopener noreferrer"');
  });

  it('offers email as a mailto link that stays in the same tab', () => {
    const tag = linkTag(html, 'Email Andrew');
    expect(tag).toContain('href="mailto:azhappy888@gmail.com"');
    expect(tag).not.toContain('target=');
    expect(tag).not.toContain('rel=');
  });

  it('offers a downloadable Resume link', () => {
    const tag = (html.match(/<a\b[^>]*>/g) ?? []).find((t) => t.includes('href="/resume.pdf"'));
    expect(tag).toBeDefined();
    expect(tag).toMatch(/\sdownload[\s>=]/);
    expect(html).toMatch(/<a\b[^>]*href="\/resume\.pdf"[^>]*>Download Resume<\/a>/);
  });

  it('shows the placeholder note next to the Resume link while it is a stand-in', () => {
    expect(html).toContain('Placeholder resume');
  });

  it('hides the placeholder note once the Resume is the real file', async () => {
    const contact = contactSchema.parse({
      ...contactData,
      resume: { ...contactData.resume, isStandIn: false },
    });
    const real = await container.renderToString(WheekAtMe, { props: { contact } });
    expect(real).not.toContain('Placeholder resume');
    expect(real).toContain('Download Resume');
  });

  it('shows a footer with the current year', () => {
    expect(html).toMatch(
      new RegExp(`<footer[^>]*>\\s*<p[^>]*>&copy; ${new Date().getFullYear()} Andrew Zhang</p>\\s*</footer>`),
    );
  });
});

describe('contact schema', () => {
  it('accepts contact.json', () => {
    expect(() => contactSchema.parse(contactData)).not.toThrow();
  });

  it('rejects unknown keys', () => {
    expect(() => contactSchema.parse({ ...contactData, extra: true })).toThrow();
  });

  it('rejects a link that is neither https nor mailto', () => {
    const links = [{ ...contactData.links[0], href: 'javascript:alert(1)' }];
    expect(() => contactSchema.parse({ ...contactData, links })).toThrow();
  });

  it('rejects a link without an accessible name', () => {
    const links = [{ ...contactData.links[0], accessibleName: '' }];
    expect(() => contactSchema.parse({ ...contactData, links })).toThrow();
  });
});
