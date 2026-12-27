# Spec: Guinea Pig Planet Greybox - V1

Status: superseded by [Town in the Clouds](town-in-the-clouds.md).

Source: [Guinea Pig Planet](../ideas/guinea-pig-planet.md).

## Objective

Prove that the journey feels immersive before any detailed modelling.
The visitor starts in space with the About section beside a small planet, scrolls to dive to its surface, and travels around it to four places.
Andrew is the judge of whether it feels right.

## Assumptions

- The greybox lives at a new `/planet` route, and the current home page stays unchanged until launch.
- Places and guinea pigs are plain low-poly shapes with simple flat colours.
- Text is HTML laid over the 3D scene, so it stays sharp and selectable.
- The order is library, workstation, restaurant, post office.
- Going inside places, the day-to-night light and the closing pull-back come in later milestones.

## Tech Stack

- Astro 7, React 19, Three.js 0.187 and React Three Fiber 9, all already in the repo.
- New dependency: `gsap`, using its `ScrollTrigger` plugin.
- Node 24.

## Commands

```bash
npm ci
npm run dev            # open /planet
npm run lint
npm test
npm run build
npm run test:e2e
npm run check:bundle   # still guards the current home page
```

## Project Structure

```
src/pages/planet.astro      new route, with About and place labels as HTML
src/components/planet/      journey.ts, scene, camera, scroll binding, unit tests
e2e/planet/                 Playwright tests for the route
```

## Journey

| Stage       | What the visitor sees                                              |
| ----------- | ------------------------------------------------------------------ |
| Opening     | The whole planet in space, slowly turning, with About beside it.   |
| Dive        | The camera falls toward the surface, and About leaves the screen.  |
| Four stops  | The planet turns to bring each place forward, and its name shows.  |

Scrolling backwards reverses the journey exactly.
The camera holds still for a stretch of scroll at each stop.

## Code Style

The journey is a pure function of scroll progress, so it can be tested without a browser.
The scene only reads its result.

```ts
export type StopId = 'library' | 'workstation' | 'restaurant' | 'post-office';

export interface JourneyFrame {
  camera: readonly [number, number, number];
  target: readonly [number, number, number];
  planetTurn: number;
  dive: number; // 0 in space, 1 at the surface
  stop: StopId | null;
}

export function journeyAt(progress: number): JourneyFrame;
```

GSAP supplies the scroll progress and easing.
It does not move scene objects from anywhere else.

## Testing Strategy

- Vitest, next to the source: stop order, continuity with no jumps, holds at each stop, and clamping outside 0 to 1.
- Playwright: the route loads without console errors, scrolling reaches all four stop names in order and back, and About stays readable without WebGL.
- Manual: Andrew scrolls through it on a laptop.

## Boundaries

- Always: run lint, tests and build before calling it done, and reuse the existing About data.
- Ask first: adding any dependency besides `gsap`, or changing the current home page.
- Never: add free-roam controls, or load models or textures from outside the repo.

## Success Criteria

- [ ] `/planet` opens on the planet with the About text and photo readable beside it.
- [ ] One continuous scroll goes from the opening through the dive to all four places, with no cuts.
- [ ] Each place is in clear view, with its name shown, while the camera holds.
- [ ] Scrolling holds 60 fps on Andrew's laptop.
- [ ] With reduced motion, the camera steps between stops instead of flying.
- [ ] Without WebGL, About and the place names are still readable.
- [ ] The current home page and its tests are unaffected.
- [ ] Andrew says the dive and the turning planet feel immersive.

## Out of Scope (Deferred)

- Detailed models, including the finished library.
- Clicking things and going inside places.
- Day-to-night light and the closing pull-back.
- Real project, skill, course, interest and contact content at the stops.
- Guinea pig behaviour and animation.
- Phone-specific design.
- Replacing the current home page.

## Open Questions

- None that block planning.
