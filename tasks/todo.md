# Tasks: Town in the Clouds, Look Test

Plan: [plan.md](plan.md)

## Task 1: Readable `/town` page

- [x] `/town` shows the About text and photo from `about.json` and the four building names, with and without WebGL.
- [x] The planet page, components and tests are removed, and the home page is unchanged.
- Verify: `npm run lint`, `npm run build`, and a Playwright test.
- Depends on: none.
- Files: `src/pages/town.astro`, `src/components/town/TownStage.tsx`, `e2e/town/page.spec.ts`, removal of `planet`.

## Task 2: Toy style sample

- [x] The library and one street corner show rounded glossy shapes, warm light, soft shadows and the miniature blur.
- [x] The library reads as a library without a label.
- Verify: screenshots from above and up close, no console errors, and a 60 fps check.
- Depends on: 1.
- Files: `TownScene.tsx` in `src/components/town/`, and `kit.tsx`, `Library.tsx` and `Street.tsx` in `src/components/town/models/`.

## Checkpoint A: the look

- [x] Andrew approves the style of the corner, or lists changes.

## Task 3: Journey logic and scroll

- [x] `journeyAt` goes through sky, descent, reveal and library with no jumps, and clamps progress to 0 to 1.
- [x] Scrolling moves the camera that way, and scrolling back reverses it.
- Verify: `npm test` and a Playwright test that scrolls to the library and back.
- Depends on: 2.
- Files: `journey.ts`, `journey.test.ts`, `useScrollProgress.ts` and `TownScene.tsx` in `src/components/town/`, `e2e/town/journey.spec.ts`.

## Task 4: Sky, clouds and descent

- [x] The page opens in a blue sky with layered clouds, and About me rests inside one cloud.
- [x] The camera passes through clouds on the way down, and About me leaves and returns with the scroll.
- Verify: screenshots at the sky, descent and reveal, and the Playwright test.
- Depends on: 3.
- Files: `Sky.tsx` and `Clouds.tsx` in `src/components/town/`, `src/pages/town.astro`.

## Task 5: The town

- [x] A hillside town by the sea with terracotta roofs, stairs, arches, a clock tower, a square and boats.
- [x] The workstation, restaurant and post office stand in it as simple shapes.
- Verify: screenshots at the reveal and approach, and a 60 fps check.
- Depends on: 4.
- Files: `Terrain.tsx`, `Houses.tsx`, `Landmarks.tsx` and `Sea.tsx` in `src/components/town/models/`, `TownScene.tsx`.

## Checkpoint B: the arrival

- [x] Andrew scrolls from the sky to the library and says it feels immersive, or lists changes.

## Task 6: Life and motion

- [x] Guinea pigs walk and sit around town, with gulls, laundry, chimney smoke, swaying trees and drifting clouds.
- Verify: a screen recording and a 60 fps check.
- Depends on: 5.
- Files: `GuineaPigs.tsx` and `Ambient.tsx` in `src/components/town/models/`, `TownScene.tsx`.

## Task 7: Reduced motion

- [x] With reduced motion, the camera steps between stages and ambient motion stops.
- Verify: `npm test` and a Playwright test with reduced motion emulated.
- Depends on: 6.
- Files: `journey.ts`, `journey.test.ts`, `TownScene.tsx`, `e2e/town/journey.spec.ts`.

## Task 8: Final verification

- [x] Every success criterion in the spec is checked, and the existing tests still pass.
- Verify: `npm run lint`, `npm test`, `npm run test:e2e`, `npm run check:bundle`.
- Depends on: 7.
- Files: none expected.

## Checkpoint C

- [x] Andrew approves the look test.

## Library interior

- [x] Task 9: Enter from the door or button, and leave by button, Escape or Back.
- [x] Task 10: The room, with a book per course on three shelves and a diploma, read by click or keyboard.
- [x] Task 11: Education and courses readable without WebGL, and final verification.
- [x] Andrew approves the room.
