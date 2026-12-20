# Implementation Plan: Immersive Scroll

Status: Approved by the user on December 19, 2026 (Gate 2).

- Specs (approved at Gate 1): [capability map](../spec/capability-map.md), [shared](../spec/SPEC-shared.md), [scroll-sections](../spec/SPEC-scroll-sections.md), [section-stage](../spec/SPEC-section-stage.md), [cage-props](../spec/SPEC-cage-props.md), [wheek-herd](../spec/SPEC-wheek-herd.md)
- Tasks: [todo.md](todo.md), written in Phase 3
- Superseded Guided Route plan and tasks: [tasks/archive/](archive/)

## Shape of the work

```
foundation ──┬──→ sections ─────────────┐
             ├──→ stage ─────────────────┤
             ├──→ prop-home ─────────────┤
             ├──→ prop-hay-loft ─────────┼──→ integration
             ├──→ prop-playpen ──────────┤
             ├──→ prop-wheek ────────────┤
             └──→ herd ──────────────────┘
```

The foundation is merged first.
Seven lanes then run at the same time, and each one touches only its own files.
Integration runs last, once every lane is merged.

## 1. Contracts

Every place where two lanes meet is listed here.
The foundation lands each contract as code, so the lanes build against the same types and fixtures and never against each other's work.

### C1. Section list (`src/data/sections.ts`)

This is used by `sections` (page and nav), `stage` (one view per Section), the prop lanes (registry keys) and `herd`.

```ts
export const SECTIONS = [
  { id: 'home', name: 'Home', plainLabel: null, headingId: 'home-heading' },
  { id: 'projects', name: 'The Hay Loft', plainLabel: 'Projects', headingId: 'projects-heading' },
  { id: 'interests', name: 'The Playpen', plainLabel: 'Interests', headingId: 'interests-heading' },
  { id: 'contact', name: 'Wheek at Me', plainLabel: 'Contact', headingId: 'contact-heading' },
] as const;
export type SectionId = (typeof SECTIONS)[number]['id']; // 'home' | 'projects' | 'interests' | 'contact'
export function getSection(id: SectionId): (typeof SECTIONS)[number]; // throws on an unknown id
export function getNavLabel(id: SectionId): string; // plainLabel ?? name: Home, Projects, Interests, Contact
```

- Home's visible heading text is `HERO.name` ("Andrew Zhang"). Its `name` is used only as the nav label.
- `src/data/places.ts` stays until the `sections` lane deletes it.

### C2. Page DOM contract

This is the contract between the HTML (`sections`) and the 3D island (`stage`, and through it `herd`).

| Selector or attribute | Written by | Meaning |
|---|---|---|
| `[data-prop-slot="<SectionId>"]` | HTML | Exactly one per Section, empty, `aria-hidden="true"`, class `prop-slot habitat-decor` |
| `[data-cage-floor]` | HTML | Exactly one, inside `#contact`, empty, `aria-hidden="true"`, class `cage-floor habitat-decor` |
| `section#<SectionId>` | HTML | The Section whose visibility drives its slot's pop-up |
| `html[data-plain="true"]` | Plain Mode script | Plain Mode is on (unchanged from today) |
| `html[data-stage]` | Stage | `loading`, `ready` or `off`. Absent before hydration |
| `[data-prop-slot][data-prop-state]` | Stage | `hidden`, `popping`, `shown` or `sinking` |
| `[data-cage-floor][data-herd-state]` | Stage, reported by the Herd | `away`, `arriving`, `lingering`, `paused` or `still` |
| `[data-prop-slot][data-drawn-box]`, `[data-cage-floor][data-drawn-box]` | Stage | `"left top width height"` in CSS pixels, relative to the viewport, rounded to whole pixels, from the scissor rectangle of the view's last drawn frame. Tests compare it with the element's box |

CSS rules that come with the contract (written in the foundation, owned by `sections` afterwards):
- `html[data-stage='off'] .prop-slot`, `html[data-stage='off'] .cage-floor` and the Plain Mode equivalents have zero size and no margin.
- Slots reserve their size from first paint: the phone sizes in the scroll-sections spec, and on desktop the sticky side column.

### C3. Stage contracts (`src/components/stage/contracts.ts`)

```ts
import type { ComponentType } from 'react';
import type { SectionId } from '../../data/sections';

export type StageState = 'loading' | 'ready' | 'off';
export type PropState = 'hidden' | 'popping' | 'shown' | 'sinking';
export type HerdState = 'away' | 'arriving' | 'lingering' | 'paused' | 'still';

/** Every Cage Prop is modeled in this box: x and z in [-0.5, 0.5], y in [0, 1], base on y = 0, front facing +z. */
export const PROP_UNIT_BOX = { min: [-0.5, 0, -0.5], max: [0.5, 1, 0.5] } as const;

export interface PropFraming {
  /** Camera distance from `lookAt` along the view direction, in world units. */
  distance: number;
  /** Camera elevation above the horizon, in radians. 0.35 is the default. */
  elevation: number;
  lookAt: readonly [x: number, y: number, z: number];
}

export interface CagePropProps {
  /** False under reduced motion: draw the neutral pose and never animate. */
  motion: boolean;
  /** True while the slot is `popping` or `shown`: idle motion runs only then. */
  shown: boolean;
}

export interface CagePropDefinition {
  id: SectionId;
  Component: ComponentType<CagePropProps>;
  framing: PropFraming;
}

export interface CageFloorSize {
  /** The walkable rectangle on the ground plane, centered on the origin, in world units. It is always fully visible. */
  width: number; // x from -width/2 to width/2
  depth: number; // z from -depth/2 to depth/2
}

export interface HerdProps {
  floor: CageFloorSize;
  motion: boolean;
  /** Wheek at Me is in view, by the same rule as the pop-up. */
  inView: boolean;
  onStateChange(state: HerdState): void;
}
```

Rules that go with these types:
- The stage owns the pop-up (scale and lift), lighting, cameras, frame demand and the DOM attributes.
- A Cage Prop or the Herd only draws its model and animates it in `useFrame`. Neither ever calls `invalidate`, reads the DOM, or adds lights.
- The stage frames the Cage Floor with a fixed camera. One world unit is a quarter of the floor's CSS height, and `depth` is always `2.5`. `width` is the floor's CSS aspect ratio × 4 × 0.9, which keeps a 5% margin on each side. A Piggie at scale 1 is then about 35% of the floor's height.
- Each prop's `framing` must show the whole unit box inside both slot sizes, the 20rem square and the 16rem by 10rem phone slot. A shared test helper in the foundation checks this.

### C4. Registry (`src/components/props/registry.ts`) and Herd entry (`src/components/herd/index.ts`)

```ts
// props/registry.ts: written once in the foundation and not edited by any lane after that
import home from './home';
import projects from './hay-loft';
import interests from './playpen';
import contact from './wheek';
export const CAGE_PROPS: Readonly<Record<SectionId, CagePropDefinition>> = { home, projects, interests, contact };
```

- Each `props/<name>/index.ts` default-exports a `CagePropDefinition`. The foundation creates each one pointing at the shared placeholder (`props/Placeholder.tsx`: a softly rounded block filling the unit box, with no motion).
- Each prop lane replaces only its own folder's contents.
- `herd/index.ts` default-exports `ComponentType<HerdProps>`. The foundation points it at `herd/PlaceholderHerd.tsx`, which draws nothing and reports `still` under reduced motion and `lingering` once in view.
- The `herd` lane replaces it.

### C5. Shared 3D palette (`src/components/props/palette.ts`)

- Named Day colors (`hay`, `hayShade`, `cream`, `wood`, `woodDark`, `accent`, `fabric`, `bedding`), each mapped to its source token in `src/styles/tokens.css`.
- A foundation test fails if any value drifts from its token.
- The Day token values that the palette and `--herd-light-*` read are frozen for this work. The `sections` lane removes only the Night block.

### C6. Motion and environment helpers (frozen)

- `src/scripts/motion.ts` (`isPlainMode`, `shouldRunMotion`, `REDUCED_MOTION_QUERY`) keeps its current API. No lane edits it.
- `src/components/stage/webgl.ts` (`detectWebGL`, moved from `herd/canRenderHerd.ts`) and `src/components/stage/lighting.ts` (`parseLighting` and `readPageLighting` with no mood input, moved from `herd/lighting.ts`) are foundation files that the `stage` lane owns afterwards. No other lane imports them.

### C7. End-to-end fixtures (`e2e/fixtures.ts`, `playwright.config.ts`)

- Projects:
  - `desktop`: 1280x800.
  - `phone`: 375x812 with touch.
  - `no-webgl`: desktop, with Chromium launched with WebGL disabled.
  - The WebGL projects launch Chromium's software renderer (`--use-angle=swiftshader --enable-unsafe-swiftshader`).
- `webServer`: `npm run build && npm run preview -- --port 4321`.
- Helpers:
  - `gotoHome(page)`: loads the page and waits for `data-stage` to be `ready` or `off`.
  - `scrollToSection(page, id)`: native scroll, no anchor jump.
  - `countFrames(page, ms)`: wraps `requestAnimationFrame` through an init script and counts calls.
  - `expectNoSideScroll(page)`.
  - `collectConsoleErrors(page)`.
  - `boxOf(locator)`.
  - `drawnBox(locator)`: parses `data-drawn-box`.
- Each lane adds specs only under its own folder: `e2e/sections/`, `e2e/stage/`, `e2e/props/`, `e2e/herd/`. Integration adds `e2e/journey/`.

## 2. Foundation

This is the minimum every lane needs. It is three steps, merged in order. [todo.md](todo.md) splits them into six tasks, F1 to F6, to keep each one PR-sized.

1. **Tooling and legacy removal**
   - Add `@playwright/test` and the `test:e2e` script, and remove `gsap`.
   - Delete the Guided Route (`src/components/habitat/route/**`) and the rest of `src/components/habitat/**`, plus their tests.
   - Move `createStageLifecycle`, `classifyStageFailure` and `watchContextLoss` with their tests into `src/components/stage/lifecycle.ts`.
   - Delete the unmounted follower-Herd modules that would otherwise break: `HerdLayer`, `HerdScene`, `canRenderHerd`, `useMotionAllowed`, `retarget`, `settleSpot`, herd `stage`, `lighting`, and their tests. Move `detectWebGL` and `parseLighting` into `src/components/stage/` first.
   - Remove `HabitatStage` and the old layout and route validation from `index.astro`, and update the static HTML tests that asserted on the stage.
   - The page keeps working as today's HTML Places.
   - `Piggie`, `coat`, `idle` and `trajectory` stay for the `herd` lane.
2. **Contracts and placeholders**
   - Land C1, C3, C4 (registry, four placeholder prop folders, placeholder Herd), C5, and the C3 framing test helper (`src/components/stage/framing.ts`, pure) with unit tests.
3. **Page skeleton and e2e harness**
   - Add `PropSlot.astro` and `CageFloor.astro`, with the C2 markup and CSS, and the `--z-stage` token in `tokens.css`, between `--z-content` and `--z-header`.
   - Place one slot in each of today's Places that maps to a Section: The Hutch for `home`, The Hay Loft, The Playpen and Wheek at Me. Place the Cage Floor after the contact links in Wheek at Me.
   - Mount `<SectionStage client:idle />` in `index.astro`. It is a stub that sets `data-stage="off"` and renders nothing.
   - Land C7 with one smoke e2e spec per project: page loads, no sideways scroll, no console errors, `data-stage` set.

After the foundation, `index.astro` mounts the island once and the page has every slot.
No lane needs to touch the island mount line, the registry file or the contracts.

## 3. Plan per feature

### scroll-sections: lane `sections`

**Approach.**
Replace `src/components/places/**` with `src/components/sections/**`, one Astro component per Section, all built from C1.
Home composes the old Hutch, Nest and Food Bowl content as two h3 subsections.
CSS grid gives each Section a content column and, at 64rem and up, a `20rem` side column whose slot is `position: sticky; top: calc(50vh - 10rem)`.
The slot stays in its own grid cell, so it can never leave its Section.

**Key decisions.**
- The `sections` lane owns `index.astro`, `BaseLayout.astro`, the header, styles, `site.ts`, the Resume data, and `PropSlot.astro` and `CageFloor.astro` after the foundation. It must keep the island mount line and the C2 markup unchanged.
- The hamburger stays an inline script plus CSS, with no React, as the ADRs require. The current Menu script's behavior is kept and only the button's content changes to an SVG.
- The Night removal goes in one task: tokens Night block, mood scripts, `MoodToggle.astro`, `habitat-presentation.ts`, `mood.test.ts`, and `color-scheme: light`.
- The Resume removal is one task covering data, schema, PDF and copy. It is the only JSON or schema change.

**Risks.**
- Sticky elements inside grid cells break if an ancestor has `overflow: hidden`. Today's Hutch has one, so the new Sections must not.
- The narrower Hay Loft grid on desktop must keep the three Headline Projects larger than the other four.
- Rewriting the static HTML tests is a large share of the work. The old Place assertions are replaced, never weakened.

### section-stage: lane `stage`

**Approach.**
- `SectionStage.tsx` is the island. After hydration, it checks Plain Mode, WebGL and reduced motion, then lazily imports `StageCanvas.tsx`.
- `StageCanvas` is one `<Canvas frameloop="demand">` in a fixed, transparent, `pointer-events: none` layer. It contains one drei `<View track={ref}>` per element found by C2's selectors. Each `ref` is `{ current: element }`.
- Visibility comes from a pure hysteresis function, in view at 1/3 and out below 1/10, fed by `IntersectionObserver` with fine thresholds plus a scroll fallback.
- Pop-up is a pure `popProgress(state, elapsed)` with an overshoot curve, applied to a wrapper group around each Cage Prop.
- A small frame scheduler calls `invalidate()` only while there is a reason to draw:
  - a pop-up or sink is running;
  - an on-screen prop or the Herd is animating with motion allowed;
  - a scroll or resize happened.

**Key decisions.**
- The canvas sits above the Section content in z-order but below the header and dropdown (`--z-stage` sits between `--z-content` and `--z-header`). Slots hold no content, so drawing above it never covers words, and opaque Section backgrounds can't hide the props.
  - This means one new z-index token. The foundation adds it to `tokens.css` so the `sections` lane is not edited by `stage`.
- `data-drawn-box` is written from the scissor rectangle the View used for its last drawn frame, so alignment can be tested without pixels.
- Failures go through the moved `createStageLifecycle`. Every failure ends at `data-stage="off"`, with the canvas unmounted and the context released.

**Risks.**
- On demand rendering plus a fixed canvas means scroll must trigger a redraw so views track their slots. Success criterion 12 and the drawn-box checks cover this.
- iOS URL bar resizes. The canvas uses `100lvh` and redraws on `visualViewport` resize.
- Software WebGL in Playwright is slow, so tests assert on states with timeouts, never on frame timing alone.
- The 350 KB budget: import drei's `View` from its deep path, avoid barrel imports, and measure in integration.

### cage-props: lanes `prop-home`, `prop-hay-loft`, `prop-playpen`, `prop-wheek`

**Approach.**
Each Cage Prop is a folder:
- `model.ts`: a pure three.js `createModel()` that returns a `Group` with named parts.
- `motion.ts`: a pure `pose(seconds, seed)` and a `NEUTRAL` pose.
- `<Name>.tsx`: wraps the model in `<primitive>` and applies the pose in `useFrame` when `motion && shown`.
- `index.ts`: the definition and its framing.

**Key decisions.**
- Tests build the model in Node, with no WebGL. They count triangles, check the bounding box against `PROP_UNIT_BOX` at the neutral pose and the pose extremes, check that the geometry has no textures, and run the C3 framing helper.
- Each prop is its own lane because the registry imports fixed folder paths. Four agents can work at once with no shared file.
- Screenshots for Andrew's review need the real stage, so they move to integration.

**Risks.**
- The four props may drift apart in style. The shared palette and a short style checklist in each task reduce this, and the integration review settles it.
- Thin parts like hay strands or the flag can flicker at the 10rem phone size. Each lane checks its geometry at the phone framing in the unit test and in a local dev run.

### wheek-herd: lane `herd`

**Approach.**
- `behavior.ts` is a pure, seeded planner. `planHerd(seed, floor)` returns a function `at(seconds)` that gives each Piggie's position, heading and activity (`walk`, `munch`, `nap`, `idle`).
- Arrival is the first segment of the plan.
- Paused time is removed from the clock, so returning to view continues from where the Herd paused.
- `CageFloorHerd.tsx` turns the planner and `HerdProps` into two `Piggie`s and reports `HerdState`.

**Key decisions.**
- No overlap is guaranteed by construction: each Piggie keeps to its own half of the floor, with a shared middle buffer.
- Resizing is handled by mapping each Piggie's position proportionally into the new floor. The planner limits movement to one frame's walking distance, so nothing jumps.
- `Piggie.tsx` drops the `night` and trajectory props and gains `activity` poses (munch head dip, nap). `trajectory.ts` is deleted.

**Risks.**
- The randomness must stay repeatable in tests, so it uses a seeded PRNG and never `Math.random`.
- The success criteria cover 10 minutes of simulated time over many seeds, so the planner must be cheap. Tests sample at 60 Hz in pure code.

## 4. Integration

Placeholders are replaced lane by lane, because each prop and Herd lane swaps its own registry entry, so there is no separate mock-removal step.
Integration proves everything works together:

1. **Journey e2e (`e2e/journey/`)**, at `desktop` and `phone`:
   - Load, then scroll slowly top to bottom: every slot goes to `shown` and the Herd goes `away` → `arriving` → `lingering`.
   - Scroll back up: the props sink and pop again.
   - Jump from the nav to `#contact`.
   - Turn Plain Mode on and off.
   - Repeat with reduced motion.
   - Throughout: no sideways scroll, no console errors, and every `data-drawn-box` inside its slot.
   - The `no-webgl` project covers the same journey with every slot collapsed and all content readable.
2. **Bundle budget check:** a script measures the gzipped size of the lazily loaded 3D chunks in `dist/` and fails over 350 KB.
3. **Visual review note** `docs/reviews/cage-props.md`: Playwright screenshots of each Cage Prop and the Herd at 1280x800 and 375x812, neutral and mid-motion, with Andrew's approval checklist.
4. **Docs status:** mark the specs implemented, and remove from CONTEXT.md's "Old presentation" list and its glossary the entries that are now gone (Places, Night, the Resume, the follower Herd).

## Gate 2 check: every dependency in the capability map is covered

| Dependency | Covered by |
|---|---|
| `section-stage` → `scroll-sections` (slot markup) | C2 DOM contract, with slots placed on today's page by foundation task 3 |
| `section-stage` → `scroll-sections` (Section ids) | C1 in the foundation |
| `cage-props` → `section-stage` (prop contract) | C3 types, C4 registry with placeholders, C5 palette, framing helper |
| `wheek-herd` → `section-stage` (scene contract) | C3 `HerdProps` and floor framing, C4 Herd entry with a placeholder |
| `wheek-herd` → `scroll-sections` (Cage Floor markup) | C2 `[data-cage-floor]`, placed by foundation task 3 |
| Shared files several lanes would edit (`package.json`, `index.astro` mount, `tokens.css` z-index, registry) | All changed once in the foundation, then owned by a single lane or frozen |
