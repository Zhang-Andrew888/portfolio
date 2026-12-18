import { describe, it, expect, beforeAll } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { experimental_AstroContainer } from 'astro/container';
import Index from './pages/index.astro';
import { PLACES } from './data/places';

let html: string;
let header: string;

beforeAll(async () => {
  const container = await experimental_AstroContainer.create();
  html = await container.renderToString(Index);
  header = html.match(/<header\b[\s\S]*?<\/header>/)?.[0] ?? '';
});

function decode(text: string): string {
  return text.replace(/&amp;/g, '&');
}

describe('section navigation', () => {
  it('links to every Section by its Plain Label, in page order', () => {
    const nav = header.match(/<nav\b[\s\S]*?<\/nav>/)?.[0] ?? '';
    const links = [...nav.matchAll(/<a\b[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g)].map((m) => ({
      href: m[1],
      text: decode(m[2].trim()),
    }));
    const expected = PLACES.filter((p) => p.plainLabel !== null).map((p) => ({
      href: `#${p.id}`,
      text: p.plainLabel,
    }));
    expect(links).toEqual(expected);
    expect(links.map((l) => l.text)).toEqual([
      'About',
      'Projects',
      'Education & Skills',
      'Interests',
      'Contact',
    ]);
  });

  it('points every link at a Section that exists on the page', () => {
    for (const [, id] of header.matchAll(/<a\b[^>]*href="#([^"]+)"/g)) {
      expect(html).toMatch(new RegExp(`<section id="${id}"`));
    }
  });

  it('has a labelled navigation landmark', () => {
    expect(header).toMatch(/<nav\b[^>]*aria-label="[^"]+"/);
  });

  it('has a real Menu button that controls the list and starts collapsed', () => {
    const button = header.match(/<button\b[^>]*data-nav-toggle[^>]*>([\s\S]*?)<\/button>/);
    expect(button).not.toBeNull();
    expect(button?.[0]).toMatch(/type="button"/);
    expect(button?.[0]).toMatch(/aria-expanded="false"/);
    expect(button?.[1].trim()).toBe('Menu');
    const controls = button?.[0].match(/aria-controls="([^"]+)"/)?.[1];
    expect(controls).toBeTruthy();
    expect(header).toMatch(new RegExp(`<ul[^>]*id="${controls}"`));
  });

  it('keeps the list reachable when scripts do not run', () => {
    expect(header.match(/<ul\b[^>]*>/)?.[0]).not.toMatch(/\bhidden\b/);
  });
});

describe('navigation without scripts', () => {
  const source = readFileSync(join(__dirname, 'components', 'SiteHeader.astro'), 'utf8');
  const css = source.slice(source.indexOf('<style>'));

  it('does not render the header as enhanced', () => {
    expect(header).not.toContain('data-nav-enhanced');
  });

  it('only floats the list over the page once the script has enhanced it', () => {
    const rules = [...css.matchAll(/([^{}]+){([^{}]*)}/g)];
    const floating = rules.filter(([, , body]) => /position:\s*absolute/.test(body));
    expect(floating.length).toBeGreaterThan(0);
    for (const [, selector] of floating) {
      expect(selector).toContain('[data-nav-enhanced]');
    }
  });

  it('only hides the list on small screens once the script has enhanced it', () => {
    const rules = [...css.matchAll(/([^{}]+){([^{}]*)}/g)];
    const hiding = rules.filter(
      ([, selector, body]) => /\[hidden\]/.test(selector) && /display:\s*none/.test(body),
    );
    for (const [, selector] of hiding) {
      expect(selector).toMatch(/\[data-nav-enhanced\]|\.nav-toggle/);
    }
  });
});

describe('Resume link', () => {
  it('links to the PDF and is not part of the collapsible list', () => {
    const link = header.match(/<a\b[^>]*href="\/resume\.pdf"[^>]*>([\s\S]*?)<\/a>/);
    expect(link?.[1].trim()).toBe('Resume');
    const list = header.match(/<ul\b[\s\S]*?<\/ul>/)?.[0] ?? '';
    expect(list).not.toContain('/resume.pdf');
  });
});

describe('Plain Mode toggle', () => {
  it('is a real button named "Skip the hay" with an unpressed state', () => {
    const match = header.match(/<button\b[^>]*data-plain-toggle[^>]*>([\s\S]*?)<\/button>/);
    expect(match).not.toBeNull();
    expect(match?.[0]).toMatch(/type="button"/);
    expect(match?.[0]).toMatch(/aria-pressed="false"/);
    expect(match?.[1].trim()).toBe('Skip the hay');
  });

  it('is applied before first paint from storage, guarded by try/catch', () => {
    const head = html.match(/<head>([\s\S]*?)<\/head>/)?.[1] ?? '';
    expect(head).toMatch(/dataset\.plain\s*=\s*'true'/);
    expect(head).toMatch(/try\s*{[\s\S]*habitat-plain[\s\S]*}\s*catch/);
  });
});

describe('Plain Mode and reduced motion styles', () => {
  const css = readFileSync(join(__dirname, 'styles', 'global.css'), 'utf8');

  it('hides decorative elements and stops motion in Plain Mode', () => {
    expect(css).toMatch(/\[data-plain='true'\] \.habitat-decor\s*{[^}]*display:\s*none/);
    expect(css).toMatch(/\[data-plain='true'\] \*[\s\S]*?animation:\s*none/);
    expect(css).toMatch(/\[data-plain='true'\] \*[\s\S]*?transition:\s*none/);
  });

  it('stops motion for prefers-reduced-motion', () => {
    const block = css.match(/@media \(prefers-reduced-motion: reduce\)\s*{[\s\S]*?\n}/)?.[0] ?? '';
    expect(block).toMatch(/animation:\s*none/);
    expect(block).toMatch(/transition:\s*none/);
  });

  it('never hides content in Plain Mode', () => {
    const plainRules = css.match(/\[data-plain='true'\][^{]*{[^}]*}/g) ?? [];
    for (const rule of plainRules) {
      if (!rule.includes('.habitat-decor')) expect(rule).not.toMatch(/display:\s*none|visibility/);
    }
  });
});
