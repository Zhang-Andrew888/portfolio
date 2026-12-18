import { describe, it, expect, beforeAll } from 'vitest';
import { experimental_AstroContainer } from 'astro/container';
import Index from './pages/index.astro';

let html: string;

beforeAll(async () => {
  const container = await experimental_AstroContainer.create();
  html = await container.renderToString(Index);
});

describe('Day/Night toggle', () => {
  it('renders as a real button with an accessible name and pressed state', () => {
    const match = html.match(/<button\b[^>]*data-mood-toggle[^>]*>([\s\S]*?)<\/button>/);
    expect(match).not.toBeNull();
    expect(match?.[0]).toMatch(/type="button"/);
    expect(match?.[0]).toMatch(/aria-pressed="false"/);
    expect(match?.[1].replace(/<svg[\s\S]*?<\/svg>/, '').replace(/<[^>]+>/g, '').trim()).toBe(
      'Night',
    );
  });

  it('hides the toggle icon from assistive technology', () => {
    const button = html.match(/<button\b[^>]*data-mood-toggle[\s\S]*?<\/button>/)?.[0] ?? '';
    expect(button).toMatch(/<svg[^>]*aria-hidden="true"/);
  });

  it('lives in the page header, before the main content', () => {
    expect(html.indexOf('<header')).toBeLessThan(html.indexOf('data-mood-toggle'));
    expect(html.indexOf('data-mood-toggle')).toBeLessThan(html.indexOf('<main'));
  });
});

describe('no-flash mood script', () => {
  it('sits in the head and sets data-mood from storage or the system setting', () => {
    const head = html.match(/<head>([\s\S]*?)<\/head>/)?.[1] ?? '';
    expect(head).toMatch(/<script[^>]*>[\s\S]*dataset\.mood[\s\S]*<\/script>/);
    expect(head).toContain('prefers-color-scheme: dark');
    expect(head).toContain('localStorage');
  });

  it('guards storage access with try/catch', () => {
    const head = html.match(/<head>([\s\S]*?)<\/head>/)?.[1] ?? '';
    expect(head).toMatch(/try\s*{[\s\S]*localStorage[\s\S]*}\s*catch/);
  });
});

describe('skip link', () => {
  it('is the first focusable element and targets the main content', () => {
    const body = html.slice(html.indexOf('<body'));
    expect(body.indexOf('href="#main"')).toBeLessThan(body.indexOf('<button'));
    expect(html).toMatch(/<main[^>]*id="main"/);
    expect(html).toMatch(/<a[^>]*href="#main"[^>]*>Skip to main content<\/a>/);
  });
});
