import { describe, it, expect, beforeAll } from 'vitest';
import { renderIndex } from './test/renderIndex';

let html: string;

beforeAll(async () => {
  html = await renderIndex();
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

  it('is the only Night button, outside the header, before the main content', () => {
    expect(html.match(/data-mood-toggle/g)).toHaveLength(1);
    const header = html.match(/<header\b[\s\S]*?<\/header>/)?.[0] ?? '';
    expect(header).not.toContain('data-mood-toggle');
    expect(html.indexOf('</header>')).toBeLessThan(html.indexOf('data-mood-toggle'));
    expect(html.indexOf('data-mood-toggle')).toBeLessThan(html.indexOf('<main'));
  });

  it('leaves the header without a mood listener, so the controller is the only one', () => {
    const header = html.match(/<header\b[\s\S]*?<\/header>/)?.[0] ?? '';
    const afterHeader = html.slice(html.indexOf('</header>'), html.indexOf('<main'));
    expect(header).not.toContain('habitat-mood');
    expect(afterHeader).not.toContain('habitat-mood');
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
