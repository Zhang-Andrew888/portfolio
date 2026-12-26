# Guided Route — V1: Draft Task Breakdown

Status: Proposed planning output. Specification approved; plan/task review is pending. No guided-route implementation has started.

Superseded on December 19, 2026 by the [immersive scroll pivot intent](../../docs/intent/immersive-scroll.md). Do not start or resume guided-route tasks.

Source: [approved spec](../../spec/SPEC-guided-route.md) · [technical plan](guided-route-plan.md)

The completed stage task list was removed at the user's explicit instruction. These tasks implement guided-route only. Paths are relative to the repository root; all new route files live under `src/components/habitat/route/`. Preserve existing content values, one island/canvas, and the stage review report. No factory/delegation or deployment is requested.

## GR01: Define the ordered tour

- [ ] Task complete
- **Acceptance:** Add the approved GSAP dependency and lockfile entry. Define typed route controls/snapshot contracts, five ordered stops and nine weighted hold/travel intervals; projects have the longest hold. Validate missing/duplicate stops, malformed boundaries, nonfinite values, and invalid progress inputs without reading browser globals.
- **Verify:** `npm run test -- src/components/habitat/route/definition.test.ts`; `npm run lint`; `npm run build`. Check exact boundary cases and tie-breaking for the nearest stop. Do not initialize GSAP on the server.
- **Dependencies:** None; Habitat Stage is already implemented.
- **Files:** `package.json`, `package-lock.json`, `src/components/habitat/route/contracts.ts` (new), `src/components/habitat/route/definition.ts` (new), `src/components/habitat/route/definition.test.ts` (new).
- **Scope:** Medium, five files.

## GR02: Sample the camera journey

- [ ] Task complete
- **Acceptance:** Derive steady poses and continuous travel curves from stage layout/viewport with no camera roll or time dependence. Steady intervals return exact poses, reverse progress retraces the same path, and targets remain separated from the camera. Include usable-frame insets and conservative object extents so later phone/control framing can refine the same sampler.
- **Verify:** `npm run test -- src/components/habitat/route/poses.test.ts src/components/habitat/route/definition.test.ts`; `npm run lint`; `npm run build`. Sample boundaries, transitions, both progress directions, representative aspect ratios, and clearance envelopes; do not claim tests establish actual visual occlusion.
- **Dependencies:** GR01.
- **Files:** `src/components/habitat/route/poses.ts` (new), `src/components/habitat/route/poses.test.ts` (new), `src/components/habitat/route/contracts.ts` if pose/viewport port types need completion.
- **Scope:** Medium, up to three files.

## GR03: Implement route ownership and holds

- [ ] Task complete
- **Acceptance:** One testable controller publishes stable immutable snapshots, clamped progress, and the spec's modes through typed ports. First hold saves the logical point; nested holds, idempotent releases, inactive no-op holds, and final restore are correct. Disposal invalidates outstanding releases and cannot lock or update the scene later.
- **Verify:** `npm run test -- src/components/habitat/route/controller.test.ts`; `npm run lint`; `npm run build`. Test mid-transition/steady holds, attempted progress while held, subscription cleanup, pending mode changes, and failure/disposal outcomes through injected camera/document adapters.
- **Dependencies:** GR01, GR02.
- **Files:** `src/components/habitat/route/controller.ts` (new), `src/components/habitat/route/controller.test.ts` (new), `src/components/habitat/route/contracts.ts`.
- **Scope:** Medium, three files.

### Checkpoint A: Route contracts

- [ ] Full tests, lint/type checks, build, and whitespace checks pass.
- [ ] The ordered route, pure pose sampling, and nested hold/disposal behavior satisfy their contracts.
- [ ] No browser globals or GSAP initialization leak into the static build.

## GR04: Add restorable document locking

- [ ] Task complete
- **Acceptance:** A browser adapter captures/restores scroll coordinates and relevant inline root/body styles, preserves scrollbar space, and supports nested controller ownership without leaking a lock. Page movement is blocked while internal panel scrolling/typing/focus are permitted. Provide injected environment boundaries and ensure cleanup is idempotent; browser compatibility remains to be proven at Checkpoint B.
- **Verify:** `npm run test -- src/components/habitat/route/scrollLock.test.ts src/components/habitat/route/controller.test.ts`; `npm run lint`; `npm run build`. Assert exact prior-style restoration, both axes, programmatic movement handling, and cleanup following an acquisition failure. Do not use mocked events as proof of touch-browser behavior.
- **Dependencies:** GR03.
- **Files:** `src/components/habitat/route/scrollLock.ts` (new), `src/components/habitat/route/scrollLock.test.ts` (new), `src/components/habitat/route/contracts.ts` only if the document port requires refinement.
- **Scope:** Medium, up to three files.

## GR05: Add the native-scroll adapter

- [ ] Task complete
- **Acceptance:** A scoped browser-only ScrollTrigger adapter maps actual document position to normalized route progress, owns one pin/spacer, and restores its own DOM/listeners on teardown. Support activation, bounds refresh, suspension while held, and nonresetting restore through the controller ports. No autoplay, timed scrub catch-up, snapping, or global animation teardown is introduced.
- **Verify:** `npm run test -- src/components/habitat/route/scroll.test.ts`; `npm run lint`; `npm run build`. Exercise progress/bounds/cleanup outcomes with injected scroll and trigger boundaries; inspect installed GSAP enable/disable/revert behavior before wiring hold suspension. Actual pin/scroll correctness is checked in GR06.
- **Dependencies:** GR03, GR04.
- **Files:** `src/components/habitat/route/scroll.ts` (new), `src/components/habitat/route/scroll.test.ts` (new), `src/components/habitat/route/contracts.ts` if adapter types need completion.
- **Scope:** Medium, up to three files.

## GR06: Connect the first working tour

- [ ] Task complete
- **Acceptance:** Mount a camera bridge in the existing scene and connect the host/controller/scroll readiness handshake; claim the camera before route writes. Activate a viewport-height tour only when usable, retain finite stage/HTML on initial reduced motion or failure, and keep one canvas. Add the scroll cue, a real skip-tour link, a focusable `portfolio-content` target, and server/build route validation without changing section ids/headings/content.
- **Verify:** `npm run test -- src/herd.test.ts src/index.test.ts src/components/habitat/route/controller.test.ts`; `npm run lint`; `npm run build`. Traverse forward/backward in a browser, stop input during travel/dwell, leave/re-enter the tour, and verify one unchanged canvas and no HTML trap. Use a temporary development harness to exercise a mid-transition hold, nested release, and document restoration; remove it before commit.
- **Dependencies:** GR02–GR05.
- **Files:** `src/components/habitat/route/GuidedRouteCamera.tsx` (new), `src/components/habitat/HabitatStage.tsx`, `src/components/habitat/HabitatScene.tsx`, `src/pages/index.astro`, `src/herd.test.ts`.
- **Scope:** Medium, five files. Keep this the minimal complete integration; split further if implementation grows beyond one focused session.

### Checkpoint B: Native tour and restoration risk

- [ ] Full tests, lint/type checks, build, and whitespace checks pass.
- [ ] Native forward/backward scrolling works with steady stops; camera stops when scroll stops; overview cannot compete for ownership.
- [ ] The first hold/restoration works in a browser, without a page jump or second canvas. Initial reduced motion, JavaScript-off, and rendering failure leave HTML access.
- [ ] Resolve failed lock/pin assumptions before visual tuning; record any unavailable touch coverage.

## GR07: Expose public route holds

- [ ] Task complete
- **Acceptance:** A stable context exposes only the spec's public controls to both DOM and scene consumers, sharing one controller. Test overlapping holds, no-op releases, and restoration within 1 CSS pixel / `0.0001` progress at unchanged dimensions, including attempted programmatic scrolling and inertia. Do not ship placeholder modals, production debug globals, or inactive controls.
- **Verify:** `npm run test -- src/components/habitat/route/controller.test.ts src/components/habitat/route/scrollLock.test.ts`; `npm run lint`; `npm run build`. Exercise actual page locking and internal scroll/typing/focus using a temporary development harness; verify public subscription and late cleanup behavior.
- **Dependencies:** GR06.
- **Files:** `src/components/habitat/route/RouteContext.tsx` (new), `src/components/habitat/HabitatStage.tsx`, `src/components/habitat/HabitatScene.tsx`, `src/components/habitat/route/controller.test.ts`, `src/components/habitat/route/scrollLock.test.ts`.
- **Scope:** Medium, five files.

## GR08: Preserve progress across responsive changes

- [ ] Task complete
- **Acceptance:** Frame all relevant stop objects within usable screen space at desktop/phone sizes, reserving the corner control area and safe margins. Distinguish viewport-only reframing from tour-span refresh so mobile toolbar movement does not repeatedly jump progress. Real resize/orientation, including while held, restores the same logical point and leaves HTML reading anchors stable outside the tour.
- **Verify:** `npm run test -- src/components/habitat/route/poses.test.ts src/components/habitat/route/scroll.test.ts`; `npm run lint`; `npm run build`. In both moods inspect 1440 × 900, 1280 × 800, 390 × 844, 375 × 667, 667 × 375, and 844 × 390; resize mid-transition/while held. Verify projected object bounds and control overlap, not only canvas readiness.
- **Dependencies:** GR06, GR07.
- **Files:** `src/components/habitat/route/poses.ts`, `src/components/habitat/route/poses.test.ts`, `src/components/habitat/route/scroll.ts`, `src/components/habitat/route/scroll.test.ts`, `src/pages/index.astro` if tour presentation needs adjustment.
- **Scope:** Medium, up to five files.

## GR09: Handle live reduced-motion changes

- [ ] Task complete
- **Acceptance:** Initial reduced motion remains static/unpinned; enabling it mid-tour stops travel immediately and removes tour spacing without losing reading/focus context. While held, defer structural page-flow changes until final release while retaining the current static view. Re-enabling motion re-arms only in the appropriate tour context and cannot pull readers back from HTML; mood changes remain lighting-only.
- **Verify:** `npm run test -- src/components/habitat/route/controller.test.ts src/components/habitat/route/scroll.test.ts`; `npm run lint`; `npm run build`. Change reduced motion at load, mid-travel, mid-hold, and while reading below; verify the same canvas, stable content/focus, and no autoplay on reactivation.
- **Dependencies:** GR07, GR08.
- **Files:** `src/components/habitat/route/controller.ts`, `src/components/habitat/route/controller.test.ts`, `src/components/habitat/route/scroll.ts`, `src/components/habitat/route/scroll.test.ts`, `src/components/habitat/route/GuidedRouteCamera.tsx`.
- **Scope:** Medium, five files.

### Checkpoint C: Public controls and phone behavior

- [ ] Full tests, lint/type checks, build, and whitespace checks pass.
- [ ] Nested holds, current-pose preservation, resized restoration, and corner-space framing meet the spec.
- [ ] Reduced-motion changes never hide all content, remount the canvas, or create an unintended camera journey.

## GR10: Preserve native navigation and late startup

- [ ] Task complete
- **Acceptance:** Lazy startup after scrolling past the stage adds no tour spacing above the current reading position; enhancement waits until a return. Browser-restored scroll, keyboard focus, existing hash links, and skip-tour exit work without resetting the page or re-entering the tour unexpectedly. A new cue/skip enhancement is shown only when functional, and static HTML remains usable without JavaScript.
- **Verify:** `npm run test -- src/components/habitat/route/scroll.test.ts src/herd.test.ts src/index.test.ts`; `npm run lint`; `npm run build`. Delay scene/GSAP loading, reload at a restored position, use direct HTML hashes, Tab past the stage, activate skip-tour by keyboard, and check focus/history behavior in a browser.
- **Dependencies:** GR06, GR09.
- **Files:** `src/components/habitat/route/scroll.ts`, `src/components/habitat/route/scroll.test.ts`, `src/components/habitat/HabitatStage.tsx`, `src/pages/index.astro`, `src/herd.test.ts`.
- **Scope:** Medium, five files.

## GR11: Guarantee cleanup after failures

- [ ] Task complete
- **Acceptance:** Context loss, route import/setup failure, unmount, and failure while held dispose only this route's pin/spacer/listeners/styles/locks. Stale releases and callbacks cannot revive it, and a route-only failure may leave the static cage. Removing the tour span preserves ordinary HTML access and does not leave the reader at an obsolete scroll coordinate or locked document.
- **Verify:** `npm run test -- src/components/habitat/route/controller.test.ts src/components/habitat/route/scroll.test.ts src/components/habitat/lifecycle.test.ts`; `npm run lint`; `npm run build`. Force context loss and failed route loading at mid-tour and during a hold; inspect actual body styles, spacer removal, focus/reading position, console errors, and absence of retry loops.
- **Dependencies:** GR07–GR10.
- **Files:** `src/components/habitat/HabitatStage.tsx`, `src/components/habitat/route/controller.ts`, `src/components/habitat/route/controller.test.ts`, `src/components/habitat/route/scroll.ts`, `src/components/habitat/route/scroll.test.ts`.
- **Scope:** Medium, five files.

### Checkpoint D: Progressive enhancement

- [ ] Full tests, lint/type checks, build, and whitespace checks pass.
- [ ] Delayed/restored startup, native focus/hash navigation, and skip-tour preserve access without jumps.
- [ ] Forced failure during an active hold leaves no route-owned lock/spacer and no remount/retry loop.

## GR12: Verify the moving blockout for review

- [ ] Task complete
- **Acceptance:** Record production-browser evidence for the spec's matrix and review the route's spatial continuity, clearance, stop object discoverability, comfort, and relative project dwell. Clearly distinguish automated assertions, observed browser behavior, missing touch/device coverage, and Andrew's pending judgment. Leave detailed assets and later capability implementation out of this delivery.
- **Verify:** `npm run test`; `npm run lint`; `npm run build`; `git diff --check`. Repeat the full required browser matrix only once the final route is assembled; repeat failed or changed cases as needed. Record forward/reverse, holds/restoration tolerances, both moods, viewport changes, reduced motion, delayed/restored startup, JavaScript-off, native navigation, failure cleanup, and console results. Fix discoveries in focused tasks rather than expanding this verification into a large patch.
- **Dependencies:** GR08–GR11.
- **Files:** `docs/reviews/guided-route-blockout.md` (new), `spec/SPEC-guided-route.md` for verified status, `spec/capability-map.md` for module status, `tasks/todo.md` for evidence/task completion.
- **Scope:** Medium, four documentation files after verification.

### Checkpoint E: Human route review

- [ ] Automated and browser evidence is recorded, including limitations and unresolved findings.
- [ ] Andrew has reviewed desktop/phone framing, path continuity, comfort, and project dwell length on the moving blockout.
- [ ] Requested route adjustments are resolved or explicitly deferred; reviewed numeric tuning is recorded.
- [ ] Route approval is recorded separately from spec/plan/task approval. Detailed assets remain gated by blockout review; content-reveals is the next capability.
