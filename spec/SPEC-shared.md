# Shared Spec: Immersive Scroll

Status: Implemented on December 26, 2026. Approved by the user on December 19, 2026 (Gate 1).

Applies to every feature in the [capability map](capability-map.md).
Feature specs refer to this file instead of repeating it.
Where this file and [CONTEXT.md](../CONTEXT.md) disagree, this file and the [intent](../docs/intent/immersive-scroll.md) win.

## Vocabulary

Use the CONTEXT.md vocabulary in code, copy, tests and docs.
This work adds three terms, recorded in CONTEXT.md:

- **Cage Prop**: the one small, themed 3D element that belongs to a Section, such as the hidey house in Home.
- **Prop Slot**: the empty, fixed-size HTML box in a Section where its Cage Prop is drawn.
- **Cage Floor**: the empty, full-width band at the bottom of Wheek at Me where the Herd lives.

## Tech stack

- Astro 7 with static output, deployed to Vercel. Every Section is plain Astro that renders to HTML.
- React 19, React Three Fiber 9, drei 10 and three 0.187, used only inside the single 3D island.
- TypeScript in strict mode, ESLint with `eslint-plugin-astro`, and `astro check`.
- Vitest 5 for unit and static HTML tests.
- Playwright (`@playwright/test`, new dev dependency) for end-to-end tests in Chromium.
- `gsap` is removed with the Guided Route code. No other dependency is added without a task that says so.
- Node 24, per `.nvmrc` and `package.json`.

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | Astro dev server |
| `npm run build` | Static build into `dist/` |
| `npm run preview` | Serves `dist/` |
| `npm run lint` | `eslint .` and `astro check` |
| `npm run test` | Vitest, all unit and HTML tests |
| `npm run test:e2e` | New. Builds, serves the build with `astro preview`, and runs Playwright against it |

## Project structure

| Path | Owner | Holds |
|---|---|---|
| `src/pages/index.astro`, `src/layouts/BaseLayout.astro` | `scroll-sections` | The single page and its head |
| `src/components/sections/**` | `scroll-sections` | Home, The Hay Loft, The Playpen, Wheek at Me (replacing `src/components/places/**`) |
| `src/components/SiteHeader.astro`, `src/components/*.astro` | `scroll-sections` | Nav, Plain Mode toggle, shared HTML components |
| `src/data/sections.ts` | `scroll-sections` | The four Sections in page order (replacing `src/data/places.ts`) |
| `src/styles/**` | `scroll-sections` | Tokens and global styles, Day palette only |
| `src/components/stage/**` | `section-stage` | The 3D island, canvas, views, pop-up, fallbacks |
| `src/components/props/**` | `cage-props` | The four Cage Props and the shared 3D palette |
| `src/components/herd/**` | `wheek-herd` | Piggie, coat, idle and the Cage Floor scene |
| `e2e/**`, `playwright.config.ts` | shared, see the plan | Playwright tests |
| `src/data/*.json`, `src/content/**` | nobody, except the Resume removal in `scroll-sections` | Content and schemas |

The plan may refine paths, but each path keeps exactly one owner.

## Code style

- Match the surrounding code: small modules, named exports for logic, a default export for each React or Astro component, and a short doc comment on each exported function or component that says what it guarantees.
- Pure logic (timing curves, visibility rules, layout math) lives in plain `.ts` files with no browser globals, so it can be unit-tested.
- Browser access goes through small injectable environments, as `src/scripts/motion.ts` and `src/scripts/habitat-presentation.ts` do today.
- Colors and spacing in HTML come from CSS custom properties in `src/styles/tokens.css`. 3D colors come from one shared palette module owned by `cage-props`.
- Copy lives in `src/data/site.ts` or the JSON content files, never inline in markup.
- No `@ts-ignore`, `eslint-disable`, skipped tests or weakened assertions.

## Experience rules for every feature

- **One palette.** The site uses today's Day palette only. It ignores `prefers-color-scheme` and has no mood toggle.
- **Content first.** Every word is in the static HTML and readable before any script runs, without JavaScript, and without WebGL.
- **Nothing covers content.** Cage Props are drawn only inside Prop Slots and the Herd only on the Cage Floor. Neither ever overlaps text, links or images, at any width.
- **3D is decoration.** Prop Slots, the Cage Floor and the canvas carry `aria-hidden="true"` and the `habitat-decor` class. They never contain words, links or focusable elements.
- **Plain Mode** ("Skip the hay") hides every Cage Prop and the Herd, collapses their slots, and stops all motion. It never changes which Projects or Interests show.
- **Reduced motion.** With `prefers-reduced-motion: reduce`, Cage Props and the Herd are shown still, already in place, with no pop-up, idle motion or arrival.
- **Widths.** Desktop (1280px) is the main canvas, and phones (375px) must feel like the same cage. There is never sideways scrolling from 320px to 1920px.
- **Breakpoints.** The nav switches to the hamburger menu below 48rem. Below 64rem, the phone layout puts the Prop Slot below the Section heading. At 64rem and up, the desktop side column holds it.
- **Accessibility.** WCAG 2.2 AA: real headings in order, real buttons and links, visible focus, 44px targets, AA contrast, alt text on content images.
- **Closed sets.** Exactly the seven Featured Projects and the listed Interests. JSON values do not change, except removing the `resume` field from `contact.json` as `scroll-sections` specifies.

## Testing strategy

| Layer | Tool | Covers |
|---|---|---|
| Unit | Vitest | Pure logic: pop-up timing, visibility rules, prop and Herd motion functions, palette, lifecycle and fallback rules |
| Static HTML | Vitest with `renderIndex()` (`src/test/renderIndex.ts`) | Section order, headings, ids, nav links, slot markup, removed Resume and Night, content from JSON |
| End to end | Playwright, Chromium, against the production build | 375x812 and 1280x800 viewports; pop-up when scrolling into each Section; nav and hamburger by mouse and keyboard; Plain Mode; reduced motion; JavaScript disabled; WebGL disabled; no sideways scroll; no console errors |

- E2E tests assert what a Visitor sees and does: visible text, roles, focus, element boxes, and the canvas's drawn state reported through a `data-` attribute.
- E2E tests do not compare 3D pixels against stored baselines, because WebGL output varies by GPU and makes tests flaky.
- WebGL in CI-like runs uses Chromium's software renderer. The WebGL-off case launches Chromium with WebGL disabled.
- Visual review of the 3D happens through screenshots in a `docs/reviews/` note that Andrew approves separately from spec, plan and task approvals.
- Every task runs `npm run lint`, `npm run test` and `npm run build`. Tasks that touch the page or the 3D also run `npm run test:e2e`.

## Boundaries

- **Always:** keep the page readable without JavaScript and WebGL, use CONTEXT.md vocabulary, write a failing test first, and run lint, tests and build before committing.
- **Ask first:** any new dependency other than Playwright, any JSON or schema change other than the Resume removal, and any new hydrated island.
- **Never:** a camera route, scroll lock or pinning, free-roaming controls, click-to-open panels or modals, Piggies outside Wheek at Me, a second WebGL canvas, text inside 3D, or content hard-coded in markup.
