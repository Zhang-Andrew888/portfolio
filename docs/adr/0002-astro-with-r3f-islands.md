# Astro static site with React Three Fiber islands

The site is built with Astro and TypeScript, with the 3D Herd rendered by React Three Fiber inside Astro islands, and deployed to Vercel.
Content never varies per Visitor, so the page ships as static HTML that renders and indexes instantly, and the only hydrated island is a single persistent 3D layer for the Herd, loaded after first paint, which roams across every Place as the Visitor scrolls.
Projects and Interests live as schema-validated content files in the repo, so a malformed entry fails the build rather than shipping.

## Considered Options

- Next.js - capable, but an app framework for a site with no backend; keeping the first load light against a heavy 3D bundle means fighting its defaults.
- Vite + React SPA - an empty HTML shell hurts link previews and SEO unless prerendering is added on top.
