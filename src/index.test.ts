import { describe, it, expect, beforeAll } from 'vitest';
import { experimental_AstroContainer } from 'astro/container';
import Index from './pages/index.astro';

let html: string;

beforeAll(async () => {
  const container = await experimental_AstroContainer.create();
  html = await container.renderToString(Index);
});

describe('index page', () => {
  it('renders h1 with Andrew Zhang', () => {
    expect(html).toContain('<h1>Andrew Zhang</h1>');
  });

  it('renders page title', () => {
    expect(html).toMatch(/<title>Andrew Zhang - Software Engineer<\/title>/);
  });

  it('renders meta description', () => {
    const metaDescRegex =
      /<meta name="description" content="Portfolio of Andrew Zhang, a Computer Science student at Cornell University: projects, skills, and interests\."/;
    expect(html).toMatch(metaDescRegex);
  });

  it('renders og:title meta tag', () => {
    const ogTitleRegex =
      /<meta property="og:title" content="Andrew Zhang - Software Engineer"/;
    expect(html).toMatch(ogTitleRegex);
  });

  it('renders og:description meta tag', () => {
    const ogDescRegex =
      /<meta property="og:description" content="Portfolio of Andrew Zhang, a Computer Science student at Cornell University: projects, skills, and interests\."/;
    expect(html).toMatch(ogDescRegex);
  });

  it('renders og:type meta tag', () => {
    const ogTypeRegex = /<meta property="og:type" content="website"/;
    expect(html).toMatch(ogTypeRegex);
  });

  it('contains no Habitat theme words in key content', () => {
    const habitatWords = [
      'Hutch',
      'Nest',
      'Hay Loft',
      'Food Bowl',
      'Playpen',
      'Wheek',
    ];
    const h1Match = html.match(/<h1>(.*?)<\/h1>/);
    const titleMatch = html.match(/<title>(.*?)<\/title>/);
    const descMatch = html.match(
      /<meta name="description" content="(.*?)"/,
    );
    const ogTitleMatch = html.match(
      /<meta property="og:title" content="(.*?)"/,
    );
    const ogDescMatch = html.match(
      /<meta property="og:description" content="(.*?)"/,
    );

    const contentStrings = [
      h1Match?.[1] || '',
      titleMatch?.[1] || '',
      descMatch?.[1] || '',
      ogTitleMatch?.[1] || '',
      ogDescMatch?.[1] || '',
    ];

    for (const word of habitatWords) {
      for (const content of contentStrings) {
        expect(content).not.toContain(word);
      }
    }
  });
});
