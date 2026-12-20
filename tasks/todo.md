# Tasks: Immersive Scroll

Status: Approved by the user on December 19, 2026 (Gate 3).

Source: [plan](plan.md) (approved at Gate 2) and the [specs](../spec/capability-map.md) (approved at Gate 1).
Paths are relative to the repository root.
Every task also runs `npm run lint`, `npm run test` and `npm run build`. Once F6 lands, tasks that touch the page or the 3D also run `npm run test:e2e`.
"Frozen" files are written by the foundation and edited by no lane afterwards.

| Order | Lane | Tasks | Owns | Can start when |
|---|---|---|---|---|
| 1 | foundation | 6 | F5's `PropSlot.astro`, `CageFloor.astro` and `SectionStage.tsx` stub (handed to `sections` and `stage` afterwards), `package.json`, `package-lock.json`, `playwright.config.ts`, `e2e/fixtures.ts`, `e2e/smoke.spec.ts`, `src/data/sections.ts`, `src/components/stage/contracts.ts`, `src/components/stage/framing.ts`, `src/components/props/registry.ts`, `src/components/props/Placeholder.tsx`, `src/components/props/palette.ts`, deletion of `src/components/habitat/**` | now |
| 2 | sections | 7 | `src/pages/**`, `src/layouts/**`, `src/styles/**`, `src/components/*.astro`, `src/components/sections/**`, `src/components/places/**`, `src/scripts/habitat-presentation*`, `src/data/site.ts`, `src/data/places.ts`, `src/data/contact.json`, `src/content/schemas.ts`, `public/resume.pdf`, `src/*.test.ts`, `e2e/sections/**` | foundation merged |
| 2 | stage | 5 | `src/components/stage/**` except `contracts.ts` and `framing.ts`, `e2e/stage/**` | foundation merged |
| 2 | prop-home | 2 | `src/components/props/home/**` | foundation merged |
| 2 | prop-hay-loft | 2 | `src/components/props/hay-loft/**` | foundation merged |
| 2 | prop-playpen | 2 | `src/components/props/playpen/**` | foundation merged |
| 2 | prop-wheek | 2 | `src/components/props/wheek/**` | foundation merged |
| 2 | herd | 4 | `src/components/herd/**` | foundation merged |
| 3 | integration | 4 | `e2e/journey/**`, `scripts/check-bundle.mjs`, `package.json` (one script), `docs/reviews/cage-props.md`, spec status lines, `CONTEXT.md` | all lanes merged |

Frozen after the foundation: `src/data/sections.ts`, `src/components/stage/contracts.ts`, `src/components/stage/framing.ts`, `src/components/props/registry.ts`, `src/components/props/Placeholder.tsx`, `src/components/props/palette.ts`, `src/scripts/motion.ts`, `src/data/herd.json`, `e2e/fixtures.ts`, `playwright.config.ts`, `package.json` until integration, and the Day values of the tokens in `src/styles/tokens.css`. The `sections` lane owns that file, but may only remove the Night block.

## Independence check

| Pair | Shared files written | Needs the other's code, data or server | Passes its tests alone | Result |
|---|---|---|---|---|
| sections ↔ stage | none: `tokens.css` `--z-stage` and the slot markup come from the foundation | no: the stage builds against the C2 DOM contract, already on the page after F5 | yes | pass |
| sections ↔ any prop lane | none | no | yes: the prop tests are pure Node | pass |
| sections ↔ herd | none: `herd.json` and its schema are read-only for herd | no: the Cage Floor markup is from F5. The herd's on-page checks wait for integration | yes | pass |
| stage ↔ any prop lane | none: the registry is frozen | no: the stage renders the foundation placeholders until a prop lands | yes | pass |
| stage ↔ herd | none: the stage imports `herd/index.ts` only through the frozen `HerdProps` type | no: the stage tests use `PlaceholderHerd` | yes | pass |
| prop lane ↔ prop lane (6 pairs) | none: separate folders, shared palette and framing helper frozen | no | yes | pass |
| any prop lane ↔ herd | none | no | yes | pass |

Two changes made the pairs pass:
- Every on-page check that needs both the real stage and real props or Herd (props success criterion 5, herd success criteria 1, 2 and 4) moves to integration.
- `herd.json`, `src/scripts/motion.ts` and the Day token values are frozen, so no lane can break another lane's reads.

## Success criteria coverage

| Spec | Criterion | Task |
|---|---|---|
| scroll-sections | 1 | S1, S2, S3 |
| scroll-sections | 2 | S1 |
| scroll-sections | 3 | S1 |
| scroll-sections | 4 | S2 |
| scroll-sections | 5 | S1 (Place names), S5 (`data-mood`, toggle), S6 (Resume) |
| scroll-sections | 6 | S1, S2, S3 |
| scroll-sections | 7 | S7 |
| scroll-sections | 8 | S7 |
| scroll-sections | 9 | S4 |
| scroll-sections | 10 | S4 |
| scroll-sections | 11 | S7 |
| scroll-sections | 12 | S5 |
| scroll-sections | 13 | S3 |
| scroll-sections | 14 | every sections task, I1 |
| section-stage | 1 | ST2, I2 |
| section-stage | 2 | I2 |
| section-stage | 3 | ST2 |
| section-stage | 4 | ST3, I1 |
| section-stage | 5 | ST3, I1 |
| section-stage | 6 | ST3, I1 |
| section-stage | 7 | ST4, I1 |
| section-stage | 8 | ST2, I1 |
| section-stage | 9 | ST2 |
| section-stage | 10 | ST2, I1 |
| section-stage | 11 | ST4, I1 |
| section-stage | 12 | ST4 |
| section-stage | 13 | F1 |
| section-stage | 14 | every stage task, I1 |
| cage-props | 1 | PH2, PL2, PP2, PW2, I1 |
| cage-props | 2 | PH1, PL1, PP1, PW1 |
| cage-props | 3 | PH1, PL1, PP1, PW1 |
| cage-props | 4 | F3 |
| cage-props | 5 | I3 |
| cage-props | 6 | PH2, PL2, PP2, PW2 (neutral pose), I1 (no frames) |
| cage-props | 7 | every prop task, I1 |
| wheek-herd | 1 | I1 |
| wheek-herd | 2 | I1 |
| wheek-herd | 3 | S7 |
| wheek-herd | 4 | H2 (state rules), I1 (on the page) |
| wheek-herd | 5 | H1 |
| wheek-herd | 6 | H2 |
| wheek-herd | 7 | H4 (state and poses), I1 (no frames) |
| wheek-herd | 8 | F1, H3, I4 |
| wheek-herd | 9 | every herd task, I1 |

---

## Foundation

Owns: the files listed in the table above. The six tasks merge in order.

- [ ] F1: Remove the Habitat Stage, the Guided Route and the follower Herd
  - Description:
    - Delete `src/components/habitat/**`, including `route/`, the blockouts and `HabitatStage`, and their tests.
    - Move `createStageLifecycle`, `classifyStageFailure` and `watchContextLoss` from `src/components/habitat/contracts.ts` into `src/components/stage/lifecycle.ts`, with their tests (from `lifecycle.test.ts`).
    - Move `detectWebGL` (and `WebGLProbeCanvas`) from `src/components/herd/canRenderHerd.ts` to `src/components/stage/webgl.ts`, with its tests.
    - Move `parseLighting` from `src/components/herd/lighting.ts` to `src/components/stage/lighting.ts`, with its tests. `readPageLighting` reads `:root` and ignores `data-mood`.
    - Delete `HerdLayer.tsx`, `HerdScene.tsx`, `canRenderHerd.ts`, `useMotionAllowed.ts`, `retarget.ts`, `settleSpot.ts`, `herd/stage.ts`, `herd/lighting.ts` and their tests.
    - Keep `Piggie.tsx`, `coat.ts`, `idle.ts` and `trajectory.ts` unchanged.
    - Remove `HabitatStage`, `getHabitatLayout`, `validateRouteDefinition`, `#portfolio-content` and the `.habitat-stage*` styles from `src/pages/index.astro`, and the `.habitat-stage` noscript rule from `BaseLayout.astro`.
    - Remove `gsap` from `package.json` and the lockfile.
    - Update or delete only the static HTML tests that asserted on the removed stage.
  - Contract: C6 (moved helpers keep their behavior)
  - Acceptance:
    - The page renders today's six HTML Places with no 3D and no console errors.
    - `src/components/habitat/` no longer exists, and `gsap` is gone.
    - The moved helpers' tests pass from their new paths.
  - Verify: `npm run lint && npm run test && npm run build`, then `git ls-files src/components/habitat` prints nothing and `grep gsap package.json` prints nothing. Open `npm run dev` at 1280px and 375px and confirm every Place reads as before.
  - Files: `package.json`, `package-lock.json`, `src/pages/index.astro`, `src/layouts/BaseLayout.astro`, `src/components/stage/{lifecycle,webgl,lighting}.ts` with tests (moved), plus deletions
  - Depends on: none

- [ ] F2: Section list, stage contracts and the framing helper
  - Description:
    - Add `src/data/sections.ts` exactly as C1 in the plan.
    - Add `src/components/stage/contracts.ts` exactly as C3.
    - Add `src/components/stage/framing.ts`, a pure helper with no WebGL:
      - `fitsSlot(framing, aspect, fov)` checks that the eight corners of `PROP_UNIT_BOX` project inside the view with a 4% margin.
      - `SLOT_ASPECTS = { desktop: 1, phone: 1.6 }` and `PROP_FOV = 30`.
      - `DEFAULT_FRAMING` passes for both aspects.
    - Unit-test both files: `getSection` throws on an unknown id, `getNavLabel` gives Home, Projects, Interests and Contact, and the framing helper accepts the default and rejects a framing that is too close.
  - Contract: C1, C3
  - Acceptance: both modules export exactly the plan's names and types, and the tests pass.
  - Verify: `npm run test -- src/data/sections.test.ts src/components/stage/framing.test.ts`
  - Files: `src/data/sections.ts`, `src/data/sections.test.ts`, `src/components/stage/contracts.ts`, `src/components/stage/framing.ts`, `src/components/stage/framing.test.ts`
  - Depends on: F1

- [ ] F3: Cage Prop registry, placeholder and palette
  - Description:
    - Add `src/components/props/palette.ts` (C5): named Day colors, each with its source token name.
    - The palette test reads `src/styles/tokens.css`, parses the `:root` block and fails if any value differs from its token.
    - Add `src/components/props/Placeholder.tsx`: a softly rounded block filling the unit box in `palette.wood`, with no motion.
    - Add `src/components/props/{home,hay-loft,playpen,wheek}/index.ts`, each default-exporting `{ id, Component: Placeholder, framing: DEFAULT_FRAMING }` with its Section id.
    - Add `src/components/props/registry.ts` as C4.
  - Contract: C4, C5
  - Acceptance:
    - `CAGE_PROPS` has exactly the keys `home`, `projects`, `interests` and `contact`, each `id` matching its key.
    - Changing any palette value makes the palette test fail.
  - Verify: `npm run test -- src/components/props`. Temporarily edit one palette value and confirm the test fails, then revert.
  - Files: `src/components/props/palette.ts`, `src/components/props/palette.test.ts`, `src/components/props/Placeholder.tsx`, `src/components/props/registry.ts` with `registry.test.ts`, the four `index.ts` files (one line each)
  - Depends on: F2

- [ ] F4: Placeholder Herd entry
  - Description:
    - Add `src/components/herd/PlaceholderHerd.tsx`, a `ComponentType<HerdProps>` that draws nothing.
    - It calls `onStateChange('still')` when `motion` is false and `onStateChange('lingering')` when `inView` first becomes true, and otherwise reports `away`.
    - Add `src/components/herd/index.ts`, which default-exports it.
    - Put the state rule in a pure `placeholderState(motion, inView, arrived)` so it is unit-testable.
  - Contract: C3 `HerdProps`, C4 Herd entry
  - Acceptance: the state rule's unit test covers all three outcomes, and the default export type-checks as `ComponentType<HerdProps>`.
  - Verify: `npm run test -- src/components/herd/PlaceholderHerd.test.ts && npm run lint`
  - Files: `src/components/herd/PlaceholderHerd.tsx`, `src/components/herd/PlaceholderHerd.test.ts`, `src/components/herd/index.ts`
  - Depends on: F2

- [ ] F5: Prop Slots, Cage Floor and the island stub on today's page
  - Description:
    - Add `src/components/PropSlot.astro`: props `section: SectionId`, rendering the C2 slot markup. It reserves `10rem` by at most `16rem`, centered, and has zero size under `html[data-stage='off']` and `html[data-plain='true']`.
    - Add `src/components/CageFloor.astro`: the C2 floor markup, full width and `14rem` tall, with the same collapse rules.
    - Add `--z-stage` to `src/styles/tokens.css`, between `--z-content` and `--z-header`.
    - Place one `PropSlot` after the heading of The Hutch (`home`), The Hay Loft, The Playpen and Wheek at Me, and the `CageFloor` after Wheek at Me's contact links and before its footer.
    - Add `src/components/stage/SectionStage.tsx`, a stub island that sets `data-stage="off"` on `<html>` after hydration and renders nothing.
    - Mount it once in `index.astro` with `client:idle`.
    - Add static HTML tests for the slot and floor markup.
  - Contract: C2
  - Acceptance:
    - The static HTML has exactly four `[data-prop-slot]` elements, one per Section id, and one `[data-cage-floor]` inside Wheek at Me, all empty and `aria-hidden`.
    - After hydration, `html[data-stage="off"]` and every slot has zero height.
    - The page is otherwise unchanged.
  - Verify: `npm run test -- src/index.test.ts`. In `npm run dev`, check that `document.documentElement.dataset.stage === 'off'` and that slots measure 0px tall.
  - Files: `src/components/PropSlot.astro`, `src/components/CageFloor.astro`, `src/styles/tokens.css`, `src/components/stage/SectionStage.tsx`, `src/pages/index.astro`, plus the four Place files (one line each) and `src/index.test.ts`
  - Depends on: F2

- [ ] F6: Playwright harness and smoke test
  - Description:
    - Add `@playwright/test` as a dev dependency and the `test:e2e` script (`playwright test`).
    - Add `playwright.config.ts` with the `desktop`, `phone` and `no-webgl` projects and the `webServer` from C7.
    - Add `e2e/fixtures.ts` with every C7 helper.
    - Add `e2e/smoke.spec.ts`: in every project the page loads, `data-stage` is set, there is no sideways scroll, and there are no console errors.
    - Add `test-results/` and `playwright-report/` to `.gitignore`.
  - Contract: C7
  - Acceptance: `npm run test:e2e` passes in all three projects from a clean checkout after `npx playwright install chromium`.
  - Verify: `npx playwright install chromium && npm run test:e2e`
  - Files: `package.json`, `package-lock.json`, `playwright.config.ts`, `e2e/fixtures.ts`, `e2e/smoke.spec.ts`, `.gitignore`
  - Depends on: F5

---

## Lane: sections

Owns: `src/pages/**`, `src/layouts/**`, `src/styles/**`, `src/components/*.astro`, `src/components/sections/**`, `src/components/places/**`, `src/scripts/habitat-presentation*`, `src/data/site.ts`, `src/data/places.ts`, `src/data/contact.json`, `src/content/schemas.ts`, `public/resume.pdf`, `src/*.test.ts`, `e2e/sections/**`

Never edit: the island mount line in `index.astro`, the C2 markup in `PropSlot.astro` and `CageFloor.astro`, `src/data/sections.ts`, `src/scripts/motion.ts`, or the Day token values.

- [ ] S1: Home Section
  - Description:
    - Add `src/components/sections/Home.astro`, the `home` Section:
      - h1 "Andrew Zhang" (`HERO.name`) with id `home-heading`, the intro, and the "See my Projects" button.
      - The `PropSlot` for `home`.
      - An About subsection (`id="about"`, h3 "About") with today's Nest content and order.
      - An Education & Skills subsection (`id="education-skills"`, h3 "Education & Skills") with today's Food Bowl content and order.
      - Lower headings step down so no level is skipped.
    - Drop `hero.jpg`, the scrim and the old `herd-area`.
    - Render `Home` in `index.astro` in place of The Hutch, The Nest and The Food Bowl.
    - Delete `Hutch.astro`, `Nest.astro` and `FoodBowl.astro` with their tests and `src/food-bowl.test.ts` and `src/herd.test.ts`. Their content checks move into `Home.test.ts`.
    - The Resume button stays until S6.
  - Contract: C1, C2
  - Acceptance:
    - `#home` is first, with one h1 and no skipped heading levels.
    - `#about` and `#education-skills` sit inside `#home` with JSON values unchanged.
    - "The Hutch", "The Nest" and "The Food Bowl" do not appear.
    - Exactly one `[data-prop-slot="home"]`.
  - Verify: `npm run test -- src/components/sections/Home.test.ts src/index.test.ts`, then read the page at 375px and 1280px in `npm run dev`.
  - Files: `src/components/sections/Home.astro`, `src/components/sections/Home.test.ts`, `src/pages/index.astro`, `src/index.test.ts`, plus deletions
  - Depends on: foundation

- [ ] S2: The Hay Loft and The Playpen as Sections
  - Description:
    - Move `HayLoft.astro` and `Playpen.astro` with their tests to `src/components/sections/`.
    - Give them ids and heading ids from `src/data/sections.ts`.
    - Replace `PlaceHeading.astro` with `SectionHeading.astro`, which shows the cage name and the Plain Label beneath it, labelled as today.
    - Keep each `PropSlot` directly below the heading and Plain Label.
    - Content, order, Headline Project sizing and the missing-image script stay unchanged.
  - Contract: C1, C2
  - Acceptance:
    - `#projects` ("The Hay Loft" / "Projects") holds all seven Featured Projects and `#interests` ("The Playpen" / "Interests") holds every Interest, with today's text.
    - Each has one slot right after its heading group.
  - Verify: `npm run test -- src/components/sections src/index.test.ts`
  - Files: `src/components/sections/HayLoft.astro` with test, `src/components/sections/Playpen.astro` with test, `src/components/SectionHeading.astro`, plus deletions under `src/components/places/` and `PlaceHeading.astro`
  - Depends on: S1

- [ ] S3: Wheek at Me with contact icons
  - Description:
    - Move `WheekAtMe.astro` and its test to `src/components/sections/` as the `contact` Section, with `SectionHeading`.
    - Render each `contact.json` link, in file order, as an icon-plus-label link at least 44px tall:
      - GitHub and LinkedIn icons from `simple-icons`.
      - An inline envelope SVG for Email.
      - Icons `aria-hidden`.
      - Labels, accessible names, `href`, `target` and `rel` unchanged.
    - Keep the `CageFloor` between the contact links and the footer.
    - Delete `src/data/places.ts` and every remaining import of it. The header switches to `sections.ts` in S4, so only the minimal import change happens here.
  - Contract: C1, C2
  - Acceptance:
    - `#contact` is the last Section.
    - It shows GitHub, Email and LinkedIn with their existing accessible names and `href`s.
    - There is exactly one `[data-cage-floor]`, after the links and before the footer.
    - `places.ts` is gone.
  - Verify: `npm run test -- src/components/sections src/index.test.ts src/header.test.ts`. At 375px, the icons wrap with no sideways scroll.
  - Files: `src/components/sections/WheekAtMe.astro` with test, `src/components/SiteHeader.astro` (import only), `src/components/ContactIcon.astro`, plus the deletion of `src/data/places.ts`
  - Depends on: S2

- [ ] S4: Slim nav with a phone hamburger menu
  - Description:
    - Build the nav from `SECTIONS` with `getNavLabel`: Home, Projects, Interests, Contact.
    - Replace the text "Menu" button with an inline three-line SVG icon button. Its accessible name is "Menu" (`NAV_MENU_LABEL`), and it keeps `aria-expanded` and `aria-controls`.
    - Keep today's script behavior: click, link choice, Escape returning focus, and click outside. Without JavaScript, the links show inline and the button stays hidden.
    - Remove the mood toggle from the header area only if S5 has not. Leave the Resume link for S6.
    - Add `e2e/sections/nav.spec.ts`.
  - Contract: C1, C7
  - Acceptance: scroll-sections success criteria 9 and 10.
  - Verify: `npm run test -- src/header.test.ts && npm run test:e2e -- e2e/sections/nav.spec.ts`. The spec covers the `phone` project with each close path and focus return, the `desktop` project with inline links and no visible button, and a JavaScript-disabled context.
  - Files: `src/components/SiteHeader.astro`, `src/data/site.ts`, `src/header.test.ts`, `e2e/sections/nav.spec.ts`
  - Depends on: S3

- [ ] S5: One Day palette
  - Description:
    - Remove the `[data-mood='night']` block from `tokens.css`, keeping every Day value unchanged.
    - Delete `MoodToggle.astro`, `src/scripts/habitat-presentation.ts` and its test, and `src/mood.test.ts`.
    - Remove the mood first-paint script from `BaseLayout.astro`, and `MOOD_STORAGE_KEY` and `MOOD_TOGGLE_LABEL` from `site.ts`.
    - Set `color-scheme: light` on `:root`.
    - Update `src/styles/tokens.test.ts` so it asserts there are no Night values.
    - Add `e2e/sections/palette.spec.ts`: with `colorScheme: 'dark'` emulated, the body background and text colors equal the light-scheme values.
  - Contract: C5 (Day values frozen)
  - Acceptance: scroll-sections criteria 5 (`data-mood` and the toggle) and 12. The F3 palette test still passes.
  - Verify: `npm run test && npm run test:e2e -- e2e/sections/palette.spec.ts`
  - Files: `src/styles/tokens.css`, `src/styles/tokens.test.ts`, `src/layouts/BaseLayout.astro`, `src/data/site.ts`, `e2e/sections/palette.spec.ts`, plus deletions
  - Depends on: S4

- [ ] S6: Remove the Resume
  - Description:
    - Remove the Resume link from the header, the "Resume" button from Home, and the resume block from Wheek at Me.
    - Remove `RESUME_HREF` and `RESUME_LABEL` and the Resume CTA from `site.ts`.
    - Remove the `resume` field from `contact.json` and from `contactSchema` in `src/content/schemas.ts`, so the strict schema rejects it if it reappears.
    - Delete `public/resume.pdf`.
    - Update `src/content.test.ts` and the Section tests.
  - Contract: none
  - Acceptance:
    - The static HTML has no "Resume" and no `resume.pdf`.
    - `/resume.pdf` returns 404 in `npm run preview`.
    - `contact.json` differs from before only by the removed `resume` object.
  - Verify: `npm run test && npm run build && git diff main -- src/data/contact.json`, showing only the `resume` removal.
  - Files: `src/data/contact.json`, `src/content/schemas.ts`, `src/content.test.ts`, `src/data/site.ts`, `src/components/sections/{Home,WheekAtMe}.astro`, `src/components/SiteHeader.astro`, plus the deletion of `public/resume.pdf`
  - Depends on: S5

- [ ] S7: Desktop side column and responsive slot placement
  - Description:
    - At 64rem and up, lay out each Section as a grid with the content column and a `20rem` side column.
    - The side column holds the `PropSlot`, sized `20rem` square, `position: sticky` and vertically centered (`top: calc(50vh - 10rem)`), and never leaving its Section.
    - Below 64rem, the slot stays below the heading as in F5.
    - No Section ancestor of a slot may use `overflow: hidden`.
    - The Hay Loft's Headline Projects stay larger than the other four in the narrower column.
    - The Cage Floor spans the content width at every size.
    - Add `e2e/sections/layout.spec.ts` with these checks:
      - Slot positions at `phone` and `desktop`, against the heading, first content element and content column boxes.
      - No sideways scroll at 320, 375, 768, 1024, 1280 and 1920.
      - With Plain Mode on, every slot and the floor have 0 height, the content text is unchanged, and the choice survives a reload.
      - At 375x812, the Cage Floor's top is below the last contact link's bottom.
  - Contract: C2, C7
  - Acceptance: scroll-sections criteria 7, 8 and 11, and wheek-herd criterion 3.
  - Verify: `npm run test:e2e -- e2e/sections/layout.spec.ts`. Read the page in `npm run dev` at 1280px and 375px.
  - Files: `src/styles/global.css`, `src/components/PropSlot.astro` (layout CSS only), `src/components/sections/HayLoft.astro` (grid CSS), `e2e/sections/layout.spec.ts`
  - Depends on: S6

## Lane: stage

Owns: `src/components/stage/**` except `contracts.ts` and `framing.ts`, and `e2e/stage/**`

The tests run against the foundation's page and placeholders. Never edit the registry, the contracts or `herd/**`.

- [ ] ST1: In-view and pop-up math
  - Description:
    - Add `src/components/stage/visibility.ts`:
      - `nextInView(wasInView, visibleHeight, sectionHeight, viewportHeight)`, which enters at ≥ 1/3 of the viewport or with the Section fully visible, and leaves below 1/10.
      - `visibleHeight(rect, viewportHeight)`.
    - Add `src/components/stage/pop.ts`:
      - `popStep(state, progress, dt, motion)`, which walks the `PropState` and progress, at 0.6 seconds up and 0.4 seconds down, and reverses mid-way with no jump.
      - `popTransform(progress)`, which gives scale and lift with overshoot at most 8%.
      - With `motion` false it goes straight to `shown` or `hidden`.
  - Contract: C3 `PropState`
  - Acceptance:
    - Unit tests cover both thresholds and the gap between them, Sections taller than the viewport, full visibility of short Sections, the reversal continuity, overshoot at most 1.08, and reduced motion skipping `popping`.
  - Verify: `npm run test -- src/components/stage/visibility.test.ts src/components/stage/pop.test.ts`
  - Files: `src/components/stage/visibility.ts` with test, `src/components/stage/pop.ts` with test
  - Depends on: foundation

- [ ] ST2: The island, gating and fallbacks
  - Description:
    - Replace the `SectionStage.tsx` stub. After hydration it does the following:
      - It sets `data-stage="loading"`.
      - It reads Plain Mode and reduced motion through `src/scripts/motion.ts` and `detectWebGL`.
      - When Plain Mode is off and WebGL works, it lazily imports `StageCanvas.tsx`.
    - `StageCanvas` is one transparent `<Canvas frameloop="demand">` in a fixed, `pointer-events: none`, `aria-hidden` layer at `z-index: var(--z-stage)`. It reports `ready` on the first drawn frame.
    - Every failure goes through `createStageLifecycle` to `data-stage="off"` with no retry: no WebGL, a failed import, a render error (error boundary), and context loss (`watchContextLoss`).
    - A Plain Mode `MutationObserver` unmounts the canvas when Plain Mode is on and remounts it when it is off.
    - Add `e2e/stage/lifecycle.spec.ts`.
  - Contract: C2 `data-stage`, C6
  - Acceptance: section-stage criteria 3, 8, 9 and 10, and the "only after hydration and with WebGL" part of 1.
  - Verify: `npm run test -- src/components/stage && npm run test:e2e -- e2e/stage/lifecycle.spec.ts`. The spec checks:
    - In `desktop`, one canvas and `ready`.
    - In `no-webgl`, `off` with no canvas, zero-height slots, no console errors, and no request for the 3D chunk.
    - Context loss through `WEBGL_lose_context` gives `off`, removes the canvas, and leaves `scrollY` and `document.activeElement` unchanged.
    - Toggling Plain Mode removes and restores the canvas.
  - Files: `src/components/stage/SectionStage.tsx`, `src/components/stage/StageCanvas.tsx`, `src/components/stage/gate.ts` (pure gating) with test, `e2e/stage/lifecycle.spec.ts`
  - Depends on: ST1

- [ ] ST3: Views, lighting and the pop-up on the page
  - Description:
    - In `StageCanvas`, find every `[data-prop-slot]` and render a drei `<View track={{ current: el }}>` per slot. Import from drei's deep path.
    - Each View gets:
      - A perspective camera at `PROP_FOV` from the prop's `framing`.
      - The daylight from `readPageLighting`, as hemisphere plus key light, and a soft contact shadow.
      - A group with `popTransform`, wrapping `CAGE_PROPS[id].Component` with `{ motion, shown }`.
    - Add `src/components/stage/useSectionVisibility.ts`: an `IntersectionObserver` with fine thresholds plus a scroll fallback, feeding `nextInView` per Section.
    - Write `data-prop-state` on each slot.
    - Reduced motion is read live, with no reload.
    - Add `e2e/stage/popup.spec.ts`.
  - Contract: C2 `data-prop-state`, C3, C4
  - Acceptance: section-stage criteria 4, 5 and 6, using the placeholder props.
  - Verify: `npm run test:e2e -- e2e/stage/popup.spec.ts`. The spec checks:
    - In `desktop` and `phone`, a native scroll down and back up gives `shown` within 1 second of each Section entering and `hidden` after it leaves.
    - A nav jump to `#contact` gives `shown` within 1 second.
    - With `reducedMotion: 'reduce'`, the state never passes through `popping`.
  - Files: `src/components/stage/StageCanvas.tsx`, `src/components/stage/PropView.tsx`, `src/components/stage/useSectionVisibility.ts`, `src/components/stage/Daylight.tsx`, `e2e/stage/popup.spec.ts`
  - Depends on: ST2

- [ ] ST4: On-demand frames, drawn boxes and layout tracking
  - Description:
    - Add `src/components/stage/scheduler.ts`, a pure `needsFrame({ popping, animatingOnScreen, motion, dirty })` with tests.
    - Add a `FrameScheduler` component that calls `invalidate()` only when that rule says to. It marks the frame dirty on scroll, `resize` and `visualViewport` resize, and stops when `document.hidden`.
    - Off-screen views neither draw nor run idle motion: `shown` is false for props whose Section is out of view.
    - After each drawn frame, write each view's scissor rectangle to `data-drawn-box` in CSS pixels.
    - The canvas uses `100lvh` height.
    - Add `e2e/stage/frames.spec.ts`.
  - Contract: C2 `data-drawn-box`
  - Acceptance: section-stage criteria 7, 11 and 12.
  - Verify: `npm run test -- src/components/stage/scheduler.test.ts && npm run test:e2e -- e2e/stage/frames.spec.ts`. The spec checks:
    - With reduced motion, `countFrames` over 2 seconds of stillness is 0.
    - Every visible slot's `drawnBox` matches `boxOf` within 1px at 375px and 1280px, and after resizing 1280 → 375 → 1280.
  - Files: `src/components/stage/scheduler.ts` with test, `src/components/stage/FrameScheduler.tsx`, `src/components/stage/PropView.tsx`, `e2e/stage/frames.spec.ts`
  - Depends on: ST3

- [ ] ST5: Cage Floor view for the Herd
  - Description:
    - Render one more `<View>` tracking `[data-cage-floor]`, with the fixed floor camera from C3: a quarter of the floor's CSS height per world unit, `depth` 2.5, and `width` = aspect × 4 × 0.9.
    - The camera sits farther back and lower in contrast than the prop views.
    - Render `herd/index.ts`'s default export with `{ floor, motion, inView, onStateChange }`, where `inView` uses the same visibility rule for `#contact`.
    - Write `data-herd-state` from `onStateChange`. The floor view counts as animating while its state is `arriving` or `lingering` and it is on screen.
    - Add a pure `floorSize(cssWidth, cssHeight)` with tests.
    - Add `e2e/stage/floor.spec.ts`.
  - Contract: C3 `HerdProps`, `CageFloorSize`, C4 Herd entry
  - Acceptance:
    - With `PlaceholderHerd`, scrolling to Wheek at Me sets `data-herd-state="lingering"`, or `still` under reduced motion.
    - The floor's `drawnBox` matches its box within 1px.
  - Verify: `npm run test -- src/components/stage/floor.test.ts && npm run test:e2e -- e2e/stage/floor.spec.ts`
  - Files: `src/components/stage/floor.ts` with test, `src/components/stage/FloorView.tsx`, `src/components/stage/StageCanvas.tsx`, `e2e/stage/floor.spec.ts`
  - Depends on: ST4

## Lane: prop-home

Owns: `src/components/props/home/**`

Style checklist for every prop lane:
- Softly rounded low-poly primitives.
- Colors only from `palette.ts`.
- No textures and no text.
- Proportions that sit naturally next to a Piggie.
- The front faces +z.

- [ ] PH1: Hidey house model and motion
  - Description:
    - `model.ts`: `createModel()` returns a three.js `Group` for a little wooden hidey house with a pitched roof and an arched door. Its named parts are `body`, `roof` and `door`.
    - `motion.ts`: `NEUTRAL` and `pose(seconds, seed)`, a gentle bob of about 2% of the height on a 3.5-second cycle, and `applyPose(group, pose)`.
  - Contract: C3 `PROP_UNIT_BOX`, C5
  - Acceptance:
    - Fewer than 2,000 triangles, and no textures or text geometry.
    - The bounding box sits inside `PROP_UNIT_BOX` at `NEUTRAL` and at the pose extremes (sampled over 2 cycles at 60 Hz).
    - The pose is continuous, with no step larger than one frame's motion, including across the loop boundary.
  - Verify: `npm run test -- src/components/props/home`
  - Files: `src/components/props/home/model.ts`, `motion.ts`, `model.test.ts`, `motion.test.ts`
  - Depends on: foundation

- [ ] PH2: Register the hidey house
  - Description:
    - `HideyHouse.tsx` renders `createModel()` once with `<primitive>`. In `useFrame`, it applies `pose` when `motion && shown` and `NEUTRAL` otherwise.
    - `index.ts` exports the definition with a `framing` that passes `fitsSlot` for both slot aspects.
    - Look at it in `npm run dev`, with the stage lane's work if it has landed and the placeholder layout otherwise. Note what you saw in the summary.
  - Contract: C3 `CagePropDefinition`, C4
  - Acceptance: `CAGE_PROPS.home.Component` is not the placeholder, its framing passes `fitsSlot` at both aspects, and it shows `NEUTRAL` when `motion` is false.
  - Verify: `npm run test -- src/components/props && npm run lint`
  - Files: `src/components/props/home/HideyHouse.tsx`, `src/components/props/home/index.ts`, `src/components/props/home/index.test.ts`
  - Depends on: PH1

## Lane: prop-hay-loft

Owns: `src/components/props/hay-loft/**`

- [ ] PL1: Hay rack model and motion
  - Description:
    - `createModel()` builds a wooden hay rack stuffed with hay, with a tiny ladder leaning on it. Its named parts are `rack`, `ladder` and `strand-0`…`strand-n`.
    - `pose` sways each top strand slightly, out of step with its neighbors (a phase offset per strand), looping smoothly.
  - Contract: C3, C5
  - Acceptance: the same checks as PH1. The strands are thick enough to stay visible at the phone framing: each at least 0.02 units across.
  - Verify: `npm run test -- src/components/props/hay-loft`
  - Files: `src/components/props/hay-loft/model.ts`, `motion.ts`, `model.test.ts`, `motion.test.ts`
  - Depends on: foundation

- [ ] PL2: Register the hay rack
  - Description: `HayRack.tsx` and `index.ts`, exactly as PH2, for `projects`.
  - Contract: C3, C4
  - Acceptance: `CAGE_PROPS.projects` is the hay rack, its framing passes both aspects, and it is neutral without motion.
  - Verify: `npm run test -- src/components/props && npm run lint`
  - Files: `src/components/props/hay-loft/HayRack.tsx`, `index.ts`, `index.test.ts`
  - Depends on: PL1

## Lane: prop-playpen

Owns: `src/components/props/playpen/**`

- [ ] PP1: Tunnel and ball model and motion
  - Description:
    - `createModel()` builds a short fabric tunnel lying on its side and a woven ball next to it. Its named parts are `tunnel` and `ball`.
    - `pose` rolls the ball a short way toward the tunnel mouth and back about every 4 seconds. The rotation matches the distance rolled, so the ball does not slide.
  - Contract: C3, C5
  - Acceptance: the same checks as PH1, plus the ball never intersects the tunnel's bounding box.
  - Verify: `npm run test -- src/components/props/playpen`
  - Files: `src/components/props/playpen/model.ts`, `motion.ts`, `model.test.ts`, `motion.test.ts`
  - Depends on: foundation

- [ ] PP2: Register the tunnel and ball
  - Description: `TunnelAndBall.tsx` and `index.ts`, exactly as PH2, for `interests`.
  - Contract: C3, C4
  - Acceptance: `CAGE_PROPS.interests` is the tunnel and ball, its framing passes both aspects, and it is neutral without motion.
  - Verify: `npm run test -- src/components/props && npm run lint`
  - Files: `src/components/props/playpen/TunnelAndBall.tsx`, `index.ts`, `index.test.ts`
  - Depends on: PP1

## Lane: prop-wheek

Owns: `src/components/props/wheek/**`

- [ ] PW1: Mailbox model and motion
  - Description:
    - `createModel()` builds a little mailbox on a post with a red flag (`palette.accent`). Its named parts are `post`, `box` and `flag`.
    - `pose(seconds, seed)` wiggles the flag up and down briefly every 5 to 7 seconds. The interval within that range comes from a seeded PRNG keyed by seed and cycle index, never `Math.random`. The flag is down and still between wiggles.
  - Contract: C3, C5
  - Acceptance: the same checks as PH1, plus repeated calls with the same arguments give identical poses, and every gap between wiggles is between 5 and 7 seconds over 10 simulated minutes.
  - Verify: `npm run test -- src/components/props/wheek`
  - Files: `src/components/props/wheek/model.ts`, `motion.ts`, `model.test.ts`, `motion.test.ts`
  - Depends on: foundation

- [ ] PW2: Register the mailbox
  - Description: `Mailbox.tsx` and `index.ts`, exactly as PH2, for `contact`.
  - Contract: C3, C4
  - Acceptance: `CAGE_PROPS.contact` is the mailbox, its framing passes both aspects, and it is neutral without motion.
  - Verify: `npm run test -- src/components/props && npm run lint`
  - Files: `src/components/props/wheek/Mailbox.tsx`, `index.ts`, `index.test.ts`
  - Depends on: PW1

## Lane: herd

Owns: `src/components/herd/**`

Never edit `src/data/herd.json` or `src/content/schemas.ts`.

- [ ] H1: Seeded Herd behavior planner
  - Description:
    - Add `src/components/herd/random.ts`, a small seeded PRNG.
    - Add `src/components/herd/behavior.ts`, with `planHerd(seed, floor: CageFloorSize)` returning `at(seconds)`. It gives each of the two Piggies its position, heading and activity (`walk`, `munch`, `nap`, `idle`).
    - Each Piggie keeps to its own half of the floor, with a middle buffer at least one body width wide and an edge margin, so they cannot overlap or leave the floor.
    - Pauses between moves last 3 to 8 seconds, and the walk speed is constant and slow.
    - The two Piggies' choices are independent.
  - Contract: C3 `CageFloorSize`
  - Acceptance: wheek-herd criterion 5, checked at 60 Hz over 10 simulated minutes, for 50 seeds and floor widths mapped from 320px to 1920px.
  - Verify: `npm run test -- src/components/herd/behavior.test.ts src/components/herd/random.test.ts`
  - Files: `src/components/herd/random.ts` with test, `src/components/herd/behavior.ts` with test
  - Depends on: foundation

- [ ] H2: Arrival, pausing and resize
  - Description:
    - Extend the planner with an arrival segment: about 1.5 seconds, from the left and right edges to each Piggie's resting spot.
    - Add a herd clock that only advances while `inView`, so returning to view continues from the pause.
    - Add `resizeFloor(from, to)`, which maps positions proportionally and limits each step to one frame's walk.
    - Add a pure `herdState({ motion, inView, arrivedAt, now })` that returns `away`, `arriving`, `lingering`, `paused` or `still`. Arrival happens only once per visit.
  - Contract: C3 `HerdState`
  - Acceptance:
    - Wheek-herd criterion 6.
    - Unit tests for every state transition in criterion 4: leaving gives `paused`, and returning gives `lingering` with no second arrival.
    - The arrival finishes within 2 seconds.
  - Verify: `npm run test -- src/components/herd`
  - Files: `src/components/herd/behavior.ts`, `src/components/herd/clock.ts` with test, `src/components/herd/state.ts` with test, `src/components/herd/behavior.test.ts`
  - Depends on: H1

- [ ] H3: Piggie poses for munch and nap
  - Description:
    - In `idle.ts`, remove the `night` parameter and add `activityPose(activity, seconds, seed)`:
      - `munch`: the head dips a few times.
      - `nap`: the body settles lower, the eyes close and breathing slows.
      - `walk`: a small body bob.
      - `idle`: today's breathing and ear twitches.
    - In `Piggie.tsx`, replace the `night`, `trajectory`, `snap` and `onPose` props with `activity`, `position` and `heading`, applied each frame. With `animate` false it rests in `REST_POSE`.
    - Delete `trajectory.ts` and its test.
  - Contract: none, internal to the lane
  - Acceptance:
    - The poses are continuous and stay within the Piggie's body bounds.
    - `REST_POSE` is used when not animating.
    - No `night` or trajectory code remains.
    - `herd.json` is unchanged.
  - Verify: `npm run test -- src/components/herd && npm run lint && git diff --exit-code main -- src/data/herd.json`
  - Files: `src/components/herd/idle.ts`, `src/components/herd/idle.test.ts`, `src/components/herd/Piggie.tsx`, plus the deletion of `trajectory.ts` and its test
  - Depends on: H2

- [ ] H4: The Cage Floor Herd component
  - Description:
    - Add `CageFloorHerd.tsx`, a `ComponentType<HerdProps>`:
      - It parses `herd.json` with `herdSchema`.
      - It builds the plan from a fixed seed and the `floor` size, and reads the herd clock.
      - It renders two `Piggie`s with their coat, position, heading and activity, plus a thin bedding strip in `palette.bedding`.
      - It reports `herdState` through `onStateChange` only when the state changes.
    - With `motion` false, both Piggies stand at their resting spots in `REST_POSE` and the state is `still`.
    - Point `herd/index.ts` at it and delete `PlaceholderHerd`.
    - Put the per-frame mapping in a pure `herdFrame(plan, clock, motion)` so it is unit-testable.
  - Contract: C3 `HerdProps`, C4 Herd entry, C5
  - Acceptance:
    - `herd/index.ts` exports `CageFloorHerd`.
    - `herdFrame` returns rest poses and the `still` state when motion is not allowed.
    - The state callback fires once per change.
    - Look at it in `npm run dev` if the stage lane has landed, and note what you saw.
  - Verify: `npm run test -- src/components/herd && npm run lint && npm run build`
  - Files: `src/components/herd/CageFloorHerd.tsx`, `src/components/herd/frame.ts` with test, `src/components/herd/index.ts`, plus the deletion of `PlaceholderHerd.tsx` and its test
  - Depends on: H3

---

## Integration

Owns: `e2e/journey/**`, `scripts/check-bundle.mjs`, one `package.json` script, `docs/reviews/cage-props.md`, the spec status lines, `CONTEXT.md`

- [ ] I1: End-to-end journey with the real props and Herd
  - Description: add `e2e/journey/journey.spec.ts`, which runs in `desktop`, `phone` and `no-webgl`.
  - Contract: C2, C7
  - Acceptance: in `desktop` and `phone`:
    - A slow native scroll from top to bottom turns every slot `shown`, and `data-herd-state` goes `away` → `arriving` → `lingering` within 2 seconds of reaching Wheek at Me.
    - Scrolling back up sinks the props and pops them again, and the Herd goes `paused`, then `lingering` again with no second arrival.
    - A nav jump to `#contact` shows the mailbox within 1 second.
    - Plain Mode off, then on, then off again keeps pop-ups working.
    - With reduced motion, the states go straight to `shown` and `still`, and there are 0 frames over 2 still seconds.
    - Every `drawnBox` stays inside its slot.
    - The registry has no placeholders.
    - There is no sideways scroll and there are no console errors.
  - In `no-webgl`, the same scroll reads all content with every slot collapsed.
  - Verify: `npm run test:e2e -- e2e/journey/journey.spec.ts`
  - Files: `e2e/journey/journey.spec.ts`
  - Depends on: all lanes

- [ ] I2: 3D bundle budget and first paint
  - Description:
    - Add `scripts/check-bundle.mjs`, which finds the chunks loaded only by the island's lazy import in `dist/` and fails if their total is over 350 KB gzipped. It also checks that `dist/index.html` has no `<script>` or `<link rel="modulepreload">` for those chunks.
    - Add a `check:bundle` script to `package.json`.
    - If it fails, report the largest modules. Do not raise the limit.
  - Contract: none
  - Acceptance: section-stage criteria 1 and 2 pass on the built site.
  - Verify: `npm run build && npm run check:bundle`
  - Files: `scripts/check-bundle.mjs`, `package.json`
  - Depends on: all lanes

- [ ] I3: Cage Prop and Herd review note
  - Description:
    - Add `e2e/journey/screenshots.spec.ts`, which runs only when `REVIEW_SHOTS=1`. It captures each slot and the Cage Floor at 1280x800 and 375x812, in the neutral pose under reduced motion and mid-motion, into `docs/reviews/cage-props/`.
    - Write `docs/reviews/cage-props.md`:
      - The screenshots.
      - A note confirming each prop is fully inside its slot with nothing clipped.
      - An unchecked approval checklist for Andrew, separate from spec, plan and task approvals.
  - Contract: none
  - Acceptance: cage-props criterion 5. The note shows all four Cage Props and the Herd at both sizes.
  - Verify: `REVIEW_SHOTS=1 npm run test:e2e -- e2e/journey/screenshots.spec.ts`, then open the note and check each image.
  - Files: `e2e/journey/screenshots.spec.ts`, `docs/reviews/cage-props.md`, `docs/reviews/cage-props/*.png`
  - Depends on: I1

- [ ] I4: Docs status and final checks
  - Description:
    - Mark each spec "Implemented" with the date.
    - In CONTEXT.md:
      - Remove the "Old presentation being migrated" entries that are now gone.
      - Remove or reword the glossary entries that describe removed presentation: Place, Day / Night, Resume, the Food Bowl wording in Course and Skill, and the follower Herd relationship.
      - Drop the intermediate HTML exception sentence.
    - Remove the intermediate HTML exception from `.factory/builder.md` and `.factory/reviewer.md`.
    - Confirm `herd.json` is unchanged from `main`.
  - Contract: none
  - Acceptance: CONTEXT.md describes only what is on the page, and wheek-herd criterion 8 passes.
  - Verify: `git diff --exit-code main -- src/data/herd.json && npm run lint && npm run test && npm run build && npm run test:e2e`
  - Files: `CONTEXT.md`, `spec/*.md` status lines, `.factory/builder.md`, `.factory/reviewer.md`
  - Depends on: I1, I2, I3
