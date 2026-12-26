# Implementation Plan: Guided Route — V1

Status: Proposed — awaiting human review. The specification is approved; no guided-route implementation has started.

Superseded on December 19, 2026 by the [immersive scroll pivot intent](../../docs/intent/immersive-scroll.md). Do not start or resume guided-route tasks.

- Module id: `guided-route`
- Source: [approved guided-route spec](../../spec/SPEC-guided-route.md)
- Task list target: [tasks/todo.md](guided-route-todo.md)
- Foundation: [implemented Habitat Stage](../../spec/SPEC-habitat-stage.md) and [verification record](../../docs/reviews/habitat-stage-blockout.md)

The user confirmed the old stage plan/tasks are implemented and explicitly authorized their removal. These default paths now belong to guided-route. Stage verification findings remain in their existing report; stale stage task checkboxes are not carried into this work.

## Outcome

Deliver a reversible native-scroll tour through overview, Home, projects, interests, and contact using the existing cage and renderer. Include static dwell intervals, responsive camera poses, reduced-motion alternatives, a skip-tour action, and a tested hold/restore contract for the next module. Preserve the readable HTML below the tour. Stop for review of the moving blockout before detailed assets.

## Architecture Decisions

### One route owner inside the existing island

Keep `HabitatStage` as the only Astro island. Create one route controller per mounted stage, initially inactive and safe to construct without browser globals. The host owns its lifetime and passes the same controller to the lazy scene and the DOM scroll adapter.

`GuidedRouteCamera` renders beneath the existing `OverviewCamera` and stage provider. It obtains layout/presentation from `useHabitatStage()` and camera ownership from `useStageFraming()`. It attaches a camera adapter to the controller, claims ownership before its first write, and invalidates the existing demand renderer after pose changes.

Do not key/remount the canvas when mode, viewport, mood, or progress changes. The route never follows the Piggies. The current `claimCamera()` release does not immediately reapply the overview: returning to overview explicitly applies `overviewPose()` once before releasing, while preserving a mid-tour static view keeps ownership until appropriate cleanup.

Provide the spec's `RouteControls` through one stable context value. Place a provider around the host's DOM children and another around scene consumers, both carrying the same controller; do not assume a new context will automatically cross the renderer boundary. Internal mutation methods stay private to the host/camera adapters. Future panels receive `getSnapshot`, `subscribe`, and `hold`, not camera/GSAP/body references.

### Pure route definition and pose evaluation

Put route code in `src/components/habitat/route/`:

| File | Responsibility |
|---|---|
| `contracts.ts` | Public route types plus small typed internal ports for camera and document integration. |
| `definition.ts` | Ordered stops, segment boundaries, provisional weights, validation, and progress/stop lookup. |
| `poses.ts` | Pure camera/target sampling from route progress, shared layout, viewport, and reserved screen space. |
| `controller.ts` | Snapshot, mode transitions, saved logical position, nested holds, adapter attachment, and disposal. |
| `scrollLock.ts` | Acquisition/restoration of document styles and scroll, with injected browser boundaries for tests. |
| `scroll.ts` | GSAP loading/setup, native document progress, pinning, refresh/activation policy, and owned teardown. |
| `GuidedRouteCamera.tsx` | Stage camera claim, viewport/presentation integration, and imperative pose updates. |
| `RouteContext.tsx` | Stable public controls for DOM and scene consumers. |

Use the approved progress allocation: `0–.08` overview, `.08–.20` travel, `.20–.30` Home, `.30–.40` travel, `.40–.65` projects, `.65–.76` travel, `.76–.85` interests, `.85–.94` travel, `.94–1` contact. Weights are tunable blockout measurements; projects must keep the longest steady interval.

At a steady interval return exactly one pose, independent of elapsed time. For travel, interpolate position and look target along explicit continuous curves with endpoint tangents suitable for entering/exiting steady views. Use fixed world-up and no roll. Reverse sampling follows the identical curve; no velocity-sensitive path or temporal smoothing is required.

Derive targets and framing extents from area bounds and object rest positions, preserving the shared coordinate system. Keep route-specific viewing offsets and safety margins together rather than duplicating cage dimensions or querying mesh trees. Conservative area framing includes the seven project picture placeholders and all interest tokens. Maintain camera clearance above/outside scene geometry; validate sampled travel envelopes and verify visual occlusion in the browser. Floor footprints alone are not proof of three-dimensional clearance.

Validate authored segments in Vitest and from Astro's build entry. Missing areas, nonfinite samples, coincident camera/target, malformed boundaries, and a shorter project dwell must fail visibly during development/build.

### Native progress and progressive pinning

Use a standalone GSAP ScrollTrigger instance scoped to the stage. Its native document progress drives the pure sampler directly. No autoplay tween, timed scrub lag, snapping, ScrollSmoother, `normalizeScroll`, or custom wheel velocity layer is needed. One trigger owns the stage's pinning and spacing; avoid a second manual spacer.

Load GSAP/ScrollTrigger only in the browser. The approved dependency addition is `npm install gsap`; record the exact resolved version in the lockfile during implementation. No installation occurs in this planning turn, and no additional wrapper package is proposed.

The host, scene camera adapter, and scroll adapter must all be ready before activation. Default styles remain finite-height and in-flow. Activate a viewport-height stage only with the tour, keeping the same canvas. Initially try six viewport heights of scroll distance on desktop and five on phones, captured from the activation viewport and explicitly provisional for review. These are starting measurements, not a requirement to stretch a poor composition.

The old header stays before the tour as intermediate HTML, then naturally scrolls out of view. It is not pinned or replicated inside the cage. Existing HTML remains after the tour with the same section ids and one `h1`.

Activation checks actual stage position. If lazy startup completes after the visitor has passed it or followed an HTML hash link, remain armed without inserting tour space above their reading position. Activate only on a later return to the stage. On browser scroll restoration, synchronize with the actual location rather than scrolling to zero. Skip/focus/hash navigation is an intentional exit, not an error to correct.

### Holds freeze both progress and document movement

The controller implements nested, idempotent hold/release before panels exist. First acquisition captures progress, current pose, scroll coordinates, measured tour bounds, and relevant inline styles. A nested acquisition reuses that snapshot.

The document adapter suspends trigger updates without reverting its visible pin state, then applies a restorable document lock. Verify the installed GSAP instance API's revert/reset flags rather than assuming default disable/enable calls preserve the pin. Preserve scrollbar space so acquiring a hold does not change framing.

Use a scoped, restorable body/root lock that prevents page movement on touch browsers as well as desktop. If a fixed-body offset is required, preserve both axes and the current pinned presentation; restore the captured inline values exactly. Do not rely on a wheel handler or `overflow: hidden` alone without touch-browser evidence. Do not globally cancel touch/keyboard input: nested panel scrolling, text editing, and focus movement must remain possible.

Final release restores styles and the saved scroll coordinate, reapplies the saved logical pose, then resumes trigger updates without resetting progress. Programmatic scroll and touch inertia during the hold must not create deferred advancement. In unchanged dimensions, verify the spec's 1 CSS pixel / `0.0001` progress tolerances. A resized tour restores its logical progress against the new bounds instead.

Treat this as a high-risk browser integration. Exercise it during the first working-tour checkpoint, before visual tuning. A temporary development harness may acquire/release controls, but no modal-demo button or global debug API ships in production. Teardown/failure releases all owned locks and makes stale release callbacks inert.

### Resize, corner space, and reduced motion

Measure the actual stage viewport and the corner button's occupied rectangle; pass reserved screen-space insets to pose sampling. Reframe targets around that space in both phone orientations. Do not change the cage layout to fit the screen.

Separate camera reframing from tour-distance refresh. For orientation/real layout resize, capture logical progress, refresh bounds, and restore its matching scroll coordinate only while the visitor is in the tour. If reading HTML, preserve that content's viewport anchor instead. For transient mobile toolbar height changes, update usable framing without repeatedly changing the tour span. Batch resize work to avoid refresh/scroll feedback loops.

Initial reduced motion never activates the pin or traveling route; the stage uses its overview. Live reduction freezes the currently sampled pose immediately. Remove pinning/spacing while preserving the visible reading/focus anchor. If a panel holds the route, defer the structural page-flow change until final release. Re-enabling motion can re-arm the tour but cannot pull a visitor back from HTML.

Mood changes flow through the existing presentation source and affect lighting only. Do not create another preference store or revive the old motion policy that disables WebGL for reduced motion. Plain Mode's final product behavior remains deferred to content-reveals.

### Accessible exit and failure cleanup

Add a visible `Skip habitat tour` link outside the canvas and a stable `portfolio-content` focus target immediately after the stage. The target can be a non-heading element, preserving current heading and section-order guarantees. Keep it a real hash link that works without enhancement; enhanced focus transfer must not create a second history entry.

Show a brief scroll cue only when the tour is usable. Neither cue nor route state is a live per-frame announcement. Normal Tab, native page scrolling, and existing HTML anchors must remain usable. New controls appear only when functional.

A route-only initialization error returns to the static stage/HTML. Stage failure or unmount also destroys route-owned triggers, spacers, observers, handlers, styles, and locks. Preserve reading position when removing a long tour span; cleanup is not complete merely because the scroll trigger was killed. Never globally kill unrelated animations or change persistent browser scroll-restoration settings.

## Delivery Order and Dependencies

```text
GR01 route definition / dependency
  → GR02 pose sampling
  → GR03 controller
  → GR04 document lock
  → GR05 native-scroll adapter
  → GR06 first working tour
  → GR07 public hold integration
  → GR08 responsive refresh
  → GR09 live reduced motion
  → GR10 late activation / navigation
  → GR11 failure cleanup
  → GR12 moving-blockout verification and review
```

The detailed, unchecked task list is [todo.md](guided-route-todo.md). Each task has acceptance, executable verification, dependencies, and approximately five or fewer likely files. Initial pure contracts are limited to what the first visible tour needs; browser-risk verification at GR06 precedes further presentation work.

## Verification Checkpoints

1. **GR01–GR03:** ordered route, reversible sampling, exact dwell poses, and hold/disposal state pass focused tests; invalid authoring is rejected.
2. **GR04–GR06:** a native-scroll pinned tour works in the existing canvas; exercise document hold/restoration with a temporary harness and verify fallback/no-JavaScript access before continuing.
3. **GR07–GR09:** public holds, phone framing, resize-while-held, toolbar changes, and live reduced motion satisfy the spec without remounting.
4. **GR10–GR11:** delayed startup, restored scroll, hash/focus exit, context loss while held, and failure cleanup leave ordinary HTML access.
5. **GR12:** production browser matrix and route review evidence are recorded. Andrew reviews the moving blockout before detailed assets; unavailable touch/device checks remain explicitly unverified.

At checkpoints run `npm run test`, `npm run lint`, `npm run build`, and `git diff --check`. For logic changes, begin with the relevant failing test. Existing HTML/content/metadata tests remain; migrate only the static stage sizing/no-pinning assertions whose behavior intentionally changes. Do not replace actual browser hold/scroll evidence with assertions about private GSAP calls.

## Risks and Mitigations

| Risk | Consequence | Mitigation |
|---|---|---|
| Scroll lock changes the pinned element's coordinate system | Camera/page jumps on close, especially on phones | Prove restoration with the first working tour; separate logical progress from document offsets and preserve pin presentation during holds. |
| Scene readiness and lazy scroll setup race | Wrong pose, long blank spacing, or lost saved scroll | Explicit host/camera/scroll readiness handshake; do not activate after the visitor has passed the stage. |
| Resize refresh feeds another resize/scroll | Repeated jumps and unstable phone composition | Batch updates, distinguish toolbar changes from route-span changes, preserve logical progress only inside the tour. |
| Releasing the camera does not restore overview immediately | Static/failure mode retains an unintended view | Explicitly apply the appropriate static pose before handing ownership back. |
| Existing geometry hides targets at close range | Pictures/tokens cannot be discovered | Conservative target extents, sampled clearance checks, reserved control space, and human route review. |
| Context loss or disposal leaves body locked | HTML becomes unusable | Idempotent teardown through one controller, including active holds and failed imports; force failures in browser checks. |
| Stage review gaps are mistaken for route evidence | Unsupported mobile/performance claims | Keep the old findings, independently verify the moving route, and label missing device coverage. |

## Parallelization and Scope

No delegation or parallel execution is requested. Execute sequentially by default. Definition/pose tests and the document-lock adapter could be developed independently after their ports exist, if later authorized; host, scroll, and controller changes require a single integration owner.

Out of scope: real dialogs/object activation, final accessible presentation replacing the old HTML, Herd behavior, detailed assets, unrelated stage follow-ups, deployment, and final hardware performance budgets. The approved spec governs those boundaries.

No product question blocks this plan. Numeric poses, margins, and total scroll distance remain provisional; scroll-lock compatibility is an implementation risk to verify, not an assumption of success.

## Review and Handoff

The plan and draft tasks await review. Do not begin application implementation until the plan/task gates are satisfied. The user previously used separate implementation chats; these files are self-contained for the same workflow, without automatically creating a thread or running a factory.

After guided-route implementation and review, this conversation proceeds to Specify for `content-reveals`, using the implemented route-control contract.

## Official API References

The proposed native progress/pinning adapter follows [ScrollTrigger's documented capabilities](https://gsap.com/docs/v3/Plugins/ScrollTrigger/). Its instance [refresh](https://gsap.com/docs/v3/Plugins/ScrollTrigger/refresh()/) recalculates bounds, while [kill](https://gsap.com/docs/v3/Plugins/ScrollTrigger/kill()/) restores owned pin changes and removes its listeners. [enable](https://gsap.com/docs/v3/Plugins/ScrollTrigger/enable()/) can reset progress when requested, so restoration must deliberately avoid that reset. These APIs do not themselves guarantee the project's logical-progress, body-style, or reading-position restoration; those outcomes require the tests and browser checks above.
