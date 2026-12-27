# Implementation Plan: Town in the Clouds, Look Test

Source spec: [docs/specs/town-in-the-clouds.md](../docs/specs/town-in-the-clouds.md)

## Overview

Build a `/town` route where scrolling drops from a cloudy sky to a toy-like hillside town and swoops down to a finished library.
The current home page stays unchanged.

## Architecture Decisions

- The page is readable HTML first, and the 3D scene loads on top of it.
- `journeyAt(progress)` is the only source of camera position, camera target and stage.
- All models share one small toy kit of rounded shapes, glossy materials and a single palette, so the town looks like one set.
- Repeated objects are instanced.
- The miniature blur uses the tilt-shift shaders that ship with Three.js, so no dependency is added.

## Order

1. Readable page, replacing the planet code.
2. Toy style sample: the library and one street corner.
3. Review of the look by Andrew.
4. Journey logic and scroll.
5. Sky, clouds and descent.
6. The town around the library.
7. Life and motion.
8. Reduced motion.
9. Final verification.

The look is the biggest risk, so a small corner is judged before the whole town is built in that style.
The tasks run one after another.

## Risks and Mitigations

| Risk | Impact | Mitigation |
| --- | --- | --- |
| The look does not impress | High | Review one finished corner at Checkpoint A, before building more. |
| Soft clouds look flat or cheap | High | Screenshot them early in Task 5, and layer several depths. |
| Shadows, blur and a dense town drop below 60 fps | Medium | Instance repeated objects, cap the pixel ratio, and measure after Tasks 2 and 6. |
| Software WebGL makes browser tests slow or flaky | Medium | Assert on page state, not pixels, and skip the blur and shadows when rendering is software. |

## Open Questions

- None.

## Library interior

Spec: `docs/specs/library-interior.md`, approved 2026-12-26.
The room is a second canvas mounted over the town, so the town stops rendering while the visitor is inside and the room has its own lights.
Visiting is driven by the `#library` hash, so Back works without extra code paths.
All text is HTML over the canvas.

## Workstation

Spec: `docs/specs/workstation.md`, approved 2026-12-26.
The route is measured in screens scrolled, so a new stop adds keys at the end and never changes the part before it.
Every building shares one door, visit, room shell and overlay, and only supplies its place, its room and its guide.

## Restaurant

Spec: `docs/specs/restaurant.md`, approved 2026-12-26.
Which interest goes on which course lives in `src/data/menu.ts`, and the home page keeps its own menu.
An interest that no course lists still gets a dish, on a trolley.

## Post office

Spec: `docs/specs/post-office.md`, approved 2026-12-26.
Each link's logo and action live in `src/data/contact-links.ts`, which the home page and the town share.
A link that has no model of its own still gets a plain letter on the counter.

## Where the town lives

Andrew decided on 2026-12-27 to keep the town at `/town` for now, so `/` stays as it is.
Before the town ever replaces `/`, `check:bundle` must cover its chunks.
