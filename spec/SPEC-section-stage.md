# Spec: section-stage

Status: Implemented on December 26, 2026. Approved by the user on December 19, 2026 (Gate 1).

- Depends on: `scroll-sections` (Prop Slot and Cage Floor markup)
- Consumers: `cage-props` (draws each Cage Prop through this stage), `wheek-herd` (draws the Herd through this stage)
- Shared rules: [SPEC-shared.md](SPEC-shared.md)

## Objective

Provide the page's single hydrated 3D island.
It draws every Cage Prop into its Prop Slot and the Herd onto the Cage Floor through one WebGL context.
It pops each Cage Prop up when its Section comes into view and keeps the GPU idle when nothing moves.
It fails silently to the plain HTML page.
It also retires the Habitat Stage and Guided Route code that the pivot no longer uses.

## Behavior

### Mounting and loading

- `index.astro` mounts one island, `SectionStage`, with `client:idle`. It renders nothing on the server and on the first client render.
- After hydration, it checks for WebGL with the existing `detectWebGL`. Only then does it lazily import the 3D chunk (three, React Three Fiber, drei and the scene).
- The scene is one `<Canvas>` with a transparent background, fixed to the viewport (`position: fixed; inset: 0`), behind the content, with `pointer-events: none`.
- The canvas is `aria-hidden` and never receives focus.
- Each Prop Slot gets one drei `<View>` tracking that slot's box, and the Cage Floor gets one more. Cage Props and the Herd render only inside those views, clipped to their boxes.

### Stage state

- `<html data-stage>` reports the stage's state for CSS and tests:
  - `loading` once hydrated.
  - `ready` after the first frame is drawn.
  - `off` when it will not draw.
- Every slot carries `data-prop-state`, set to `hidden`, `popping`, `shown` or `sinking`.
- The Cage Floor carries `data-herd-state`, which `wheek-herd` defines.
- These attributes are the test surface. Tests read them instead of pixels.

### Pop-up

- A Section counts as **in view** once its visible height is at least a third of the viewport height, or the whole Section is visible.
- It stops counting as in view once its visible height drops below a tenth of the viewport height. The gap between the two thresholds stops flicker at the boundary.
- On entering view, the Section's Cage Prop pops up over 0.6 seconds: it rises from below its slot and grows from 0 to full size with a small overshoot (no more than 8%).
- On leaving view, the Cage Prop sinks back down over 0.4 seconds.
- This repeats every time the Section enters or leaves view, in both scroll directions.
- Jumping by nav link or anchor triggers the same pop-up for the destination Section.
- A pop-up that is interrupted reverses from where it is, with no jump.
- Several Sections can be in view at once, for example on a tall desktop window. Each pops on its own.

### Idle motion and rendering

- While shown, each Cage Prop runs its own idle motion (defined in `cage-props`).
- The canvas uses on-demand rendering. It draws only while a pop-up, an idle motion or the Herd is animating, and only for views that are on screen.
- When no view is on screen, the stage requests no frames.
- Off-screen views do not draw, and their idle motion pauses.
- When the browser tab is hidden, rendering stops.

### Lighting

- One warm daylight setup: soft hay-colored key light, cream ambient fill, and a gentle shadow under each Cage Prop.
- The light colors and intensities come from the existing `--herd-light-*` Day tokens, read through today's `parseLighting`.
- No Night lighting and no mood input.

### Reduced motion and Plain Mode

- With `prefers-reduced-motion: reduce`, Cage Props are drawn still and already shown (`data-prop-state="shown"`), with no pop-up and no idle motion.
- Changing the setting live takes effect without a reload.
- With Plain Mode on, the stage unmounts the canvas and releases the WebGL context.
- Turning Plain Mode off mounts the canvas again, with pop-up behavior from the current scroll position.

### Fallbacks

- The stage sets `data-stage="off"`, draws nothing, shows no message and never retries during the visit when any of these happens:
  - WebGL is unavailable.
  - The 3D chunk fails to load.
  - A render error is thrown.
  - The WebGL context is lost.
- With `data-stage="off"`, `scroll-sections` CSS collapses every slot, so no empty boxes remain.
- Failures never throw into the page and never change scroll position or focus.

### Layout changes

- Resizing, rotating a phone, or the phone URL bar showing or hiding keeps every view aligned with its slot, with no visible lag of more than one frame.
- Crossing the 64rem breakpoint moves each view to the slot's new position.

### Contracts for consumers

- **Cage Prop contract (`cage-props`):** one registry entry per Section id. Each entry gives the React component that draws the Cage Prop at unit scale and a framing (camera distance and look-at) for its view. The component receives whether motion is allowed and whether it is shown. The stage owns the pop-up, scale and lighting, and the Cage Prop owns only its model and idle motion.
- **Herd contract (`wheek-herd`):** one component drawn in the Cage Floor view. It receives the floor's size in world units, whether motion is allowed, and whether Wheek at Me is in view, using the same in-view rule. It sets `data-herd-state` through a callback the stage passes in.
- The plan defines both contracts as TypeScript types in the foundation, with a placeholder Cage Prop (a simple rounded block) and a placeholder Herd component.

### Code retirement

- The old Guided Route (`src/components/habitat/route/**`), the Habitat Stage camera, blockout and layout code, and the `gsap` dependency are deleted.
- Parts worth keeping move under `src/components/stage/` with their tests: the lifecycle and failure classification (`createStageLifecycle`, `classifyStageFailure`, `watchContextLoss`), `detectWebGL`, `parseLighting` without its mood input, and the reduced-motion and Plain Mode reading.

## Success criteria

1. The built page's HTML has no inline script or style for 3D except the island placeholder. The 3D chunk is requested only after hydration and only when WebGL is available.
2. The 3D JavaScript (three, React Three Fiber, drei, the stage, the Cage Props and the Herd) is at most 350 KB gzipped, and none of it blocks first paint.
3. Exactly one `<canvas>` and one WebGL context exist on the page at any time.
4. At 1280x800 and 375x812, scrolling from top to bottom moves each slot's `data-prop-state` to `shown` within 1 second of its Section entering view. Scrolling away moves it to `hidden`, in both directions.
5. Jumping to `#contact` from the nav shows the Wheek at Me Cage Prop within 1 second.
6. With reduced motion, every slot reports `shown` on entering view without passing through `popping`, and no frame is requested while the page is still.
7. When the page is still and no animation is running, the stage requests no animation frames for at least 2 seconds (checked by counting `requestAnimationFrame` calls).
8. With WebGL disabled, `data-stage="off"`, no canvas exists, every slot has zero height, there is no console error, and all content is readable.
9. Losing the WebGL context (through `WEBGL_lose_context`) sets `data-stage="off"`, removes the canvas, and leaves scroll position and focus unchanged.
10. Turning Plain Mode on removes the canvas, and turning it off brings it back, with pop-ups working.
11. At 375px and 1280px, no Cage Prop pixel is drawn outside its slot's box, checked by comparing each view's scissor rectangle to the slot's box.
12. After resizing from 1280px to 375px and back, every view's scissor rectangle matches its slot's box within 1px.
13. No file under `src/components/habitat/route/` remains, `gsap` is gone from `package.json`, and every kept helper has its tests.
14. `npm run lint`, `npm run test`, `npm run build` and `npm run test:e2e` pass with no console errors.

## Out of scope

- The look and idle motion of each Cage Prop (`cage-props`).
- Piggie models and behavior (`wheek-herd`).
- The HTML, CSS and sizes of the slots (`scroll-sections`).
- Any clicking on, hovering over or dragging of 3D.

## Open questions

None that would change the plan.
