import { experimental_AstroContainer } from 'astro/container';
import { getContainerRenderer } from '@astrojs/react/container-renderer';
import { loadRenderers } from 'astro:container';
import Index from '../pages/index.astro';

/** Renders the index page to static HTML, the way the build does, without running any island. */
export async function renderIndex(): Promise<string> {
  const renderers = await loadRenderers([getContainerRenderer()]);
  const container = await experimental_AstroContainer.create({ renderers });
  return container.renderToString(Index);
}
