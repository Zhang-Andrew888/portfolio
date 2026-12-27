# Spec: Town in the Clouds, Look Test - V1

This replaces [Guinea Pig Planet Greybox](guinea-pig-planet-greybox.md).

## Objective

Prove that the look and the arrival are good enough to impress before building the whole town.
The visitor starts in a bright sky with Andrew's name written in clouds, scrolls down through the clouds, and arrives above a warm storybook town where the library stands finished.
The audience is recruiters, peers and engineers on laptops with good internet.
Andrew is the judge of whether it looks and feels right.

### The full experience this leads to

The visitor flies over the town on a set scroll route and reaches four buildings: library (education and courses), workstation (projects and skills), restaurant (interests) and post office (contact).
At each one they click the door, go inside, look around, click things, and leave to carry on.
This spec covers only the first milestone of that.

## Assumptions

- The route moves from `/planet` to `/town`, and the home page stays unchanged until launch.
- Scrolling moves the camera, and there is no free walking or flying.
- The look is a detailed toy-like diorama, with every model built in code.
- The library's exterior is finished in this milestone, and its interior comes in the next one.
- The other three buildings stand in the town as simple shapes, so the layout and route can be judged.
- The welcome line is real HTML, so it stays sharp and selectable.
- Phones only need to stay usable.

### Change to the sky (2026-12-27)

"Andrew Zhang" is written in an arch of 3D cloud letters, with "Welcome to my portfolio" and "Scroll to explore" below it.
About me moved into the [library](library-interior.md), so the first note below no longer applies.

### Feedback on the first sample (2026-12-26)

The About text floats in the sky inside a cloud, with clouds on every side of the visitor.
The town is vast, far larger than what the route visits.
Only four buildings carry content and receive close-up detail: library, workstation, restaurant and post office.
Everything else is background and is drawn with instancing.

## Tech Stack

- Astro 7, React 19, Three.js 0.187, React Three Fiber 9, drei and GSAP, all already in the worktree.
- Node 24.
- No new dependencies.

## Commands

```bash
npm ci
npm run dev            # open /town
npm run lint
npm test
npm run build
npm run test:e2e
npm run check:bundle   # still guards the current home page
```

## Project Structure

```
src/pages/town.astro            route, with the welcome and the plain page as HTML
src/components/town/            journey.ts, scene, sky and clouds, scroll binding, unit tests
src/components/town/models/     library, houses, street props, trees, guinea pigs
e2e/town/                       Playwright tests for the route
```

The planet components, page and tests from the greybox are removed.
Its scroll binding, WebGL fallback and readable-page approach carry over.

## Journey

| Stage    | What the visitor sees                                                             |
| -------- | --------------------------------------------------------------------------------- |
| Sky      | Bright daytime sky, layered fluffy clouds, and the name written in cloud letters. |
| Descent  | The camera drops through clouds that pass close by, and the welcome fades.        |
| Reveal   | The clouds part and the whole town appears below, seen from above at an angle.    |
| Approach | The camera flies over the streets and swoops down to the library.                 |

Scrolling backwards reverses the journey exactly.

## Look

The town combines two references.
They guide the style, and every model is our own.

**Toy-like diorama, from Link's Awakening:**

- Chunky, rounded shapes with a smooth, glossy finish, like hand-painted toys, in place of sharp faceted low-poly.
- Everything in focus from the near edge to the far one, with no depth-of-field blur.
- Oversized details such as round trees, thick roofs and big flowers.

**Mood and town, from Kiki's Delivery Service:**

- A sunny European town by the sea, built up a hillside.
- Terracotta roofs, pale plaster walls, cobbled streets, stairs, arches and a clock tower.
- A wide blue sky with towering white clouds, warm light and soft shadows.
- A breezy, calm feeling, with gulls, laundry on lines, chimney smoke and boats on the water.

**In both:**

- A dense town with lamps, fences, gardens and a small square.
- A library that is clearly a library from above and up close, with windows, a door, a detailed roof, and books or signs outside.
- Guinea pigs walking, sitting and doing things around town.

## Code Style

The camera route is a pure function of scroll progress, so it can be tested without a browser.
The scene only reads its result.
Each model is one component in its own file, with repeated objects instanced.

```ts
export interface JourneyFrame {
  camera: readonly [number, number, number];
  target: readonly [number, number, number];
  stage: 'sky' | 'descent' | 'reveal' | 'library';
}

export function journeyAt(progress: number): JourneyFrame;
```

## Testing Strategy

- Vitest, next to the source: stage order, continuity with no jumps, and clamping outside 0 to 1.
- Playwright: no console errors, scrolling reaches the library and returns, and About me stays readable without WebGL.
- Visual: screenshots of every stage are checked before Andrew sees it.
- Manual: Andrew scrolls through it on a laptop.

## Boundaries

- Always: run lint, tests and build before calling it done, and reuse the existing About data.
- Ask first: adding a dependency, or changing the current home page.
- Never: add free-roam controls, or load models or textures from outside the repo.

## Success Criteria

- [ ] `/town` opens in the sky with the name readable in cloud letters and the welcome below it.
- [ ] One continuous scroll goes through the clouds to the town and down to the library, with no cuts.
- [ ] The library reads as a library without any label.
- [ ] Scrolling holds 60 fps on Andrew's laptop.
- [ ] With reduced motion, the camera steps between stages and ambient motion stops.
- [ ] Without WebGL, About me and the building names are still readable.
- [ ] The current home page and its tests are unaffected.
- [ ] Andrew says the arrival feels immersive and the look is impressive.

## Out of Scope (Deferred)

- Library interior and clicking things: the next milestone, after the look is approved.
- Finished workstation, restaurant and post office.
- Real course, project, skill, interest and contact content.
- Replacing the current home page.
- Sound.
- Phone-specific design.

## Open Questions

- None that block planning.
