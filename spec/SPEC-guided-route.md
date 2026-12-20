# Spec: Guided Route — V1

Status: Specification approved on December 18, 2026. GR01–GR11 are present on the supplied implementation base. GR12 production verification is recorded in the [moving-blockout review](../docs/reviews/guided-route-blockout.md), including failures and missing native-setting/device coverage. Andrew's route approval remains pending; detailed assets and later capabilities remain gated.

Superseded on December 19, 2026 by the [immersive scroll pivot intent](../docs/intent/immersive-scroll.md), which drops the camera route and scroll lock. Kept as a historical record; do not implement further.

- Module id: `guided-route`
- Depends on: `habitat-stage`
- Consumer: `content-reveals`
- Initiative: [approved capability map](archive/capability-map-2026-12-18.md)
- Intent: [confirmed redesign](../docs/intent/portfolio-redesign.md)
- Baseline evidence: [stage blockout verification](../docs/reviews/habitat-stage-blockout.md)

## Objective

Turn the static cage blockout into a scroll-guided visit through one miniature habitat: overview → Home → Hay Loft → Playpen → Wheek at Me. Andrew remains the primary audience. Visitors control the pace, can stop to watch the habitat, and can reverse their journey simply by scrolling back.

Deliver the moving blockout, responsive camera framing, and a reliable camera/scroll hold contract for future content panels. Review this route's framing and pacing before detailed assets. Project selection, panels, interest modals, and animal behavior remain separate modules.

## Assumptions for Review

1. Native document scrolling drives a pinned stage during the tour. It is not an autoplay sequence, a custom scrolling surface, or a snapping slideshow.
2. The current HTML portfolio remains after the tour as the intermediate readable content and rendering fallback. This module adds an explicit way to skip the tour; final replacement of the old header and content layout belongs to `content-reveals`.
3. Use GSAP and ScrollTrigger, as requested in the intent. GSAP is not installed yet; approval of this spec includes adding that dependency for this module. Additional animation/state dependencies are not required.
4. Reduced motion means no traveling camera or long pinned tour: initially show the static overview and allow ordinary scrolling to the HTML. A live preference change stops motion without animating back through the route.
5. The user's instruction to move on authorizes guided-route specification. Existing stage findings remain recorded; it does not silently mark every old review checkbox complete or require fixing those findings in this specification turn.

## Current Behavior and Integration Boundary

The stage is now implemented. `HabitatStage` is the single `client:idle` island above the HTML Places. `HabitatScene` uses a demand-driven React Three Fiber canvas with no pointer input. It renders the shared cage, four areas, objects, and two static proxies. The stage region currently has a finite height and never pins or intercepts scrolling.

Use these implemented providers rather than the earlier plan's proposed API names:

- `useHabitatStage()` exposes `HabitatLayout` and `StagePresentation`, including effective mood, reduced motion, and the measured stage viewport.
- `useStageFraming()` exposes the shared layout, viewport subscription, and `claimCamera()`. Claiming prevents the overview from writing the camera; its returned release is idempotent. Releasing alone does not immediately reapply the overview, so restoration must be explicit.
- `HabitatLayout` contains the overview target, four area anchors/bounds, cage geometry, object rest transforms, and floor footprints. Do not copy cage coordinates into a separate route world or locate objects by mesh names.
- The host exposes loading/ready/fallback lifecycle state. Route activation and teardown must coordinate with that host; do not infer availability merely from a canvas element existing.

The route necessarily replaces the stage's finite in-flow presentation with a pinned tour **while enhancement is active**. This is the guided-route change anticipated by the stage spec's deferred work. Preserve a finite unpinned stage for loading, reduced motion, and fallback. No stage remount, second canvas, or change to JSON information is required.

## Required Behavior

### Scroll and camera ownership

- Use native wheel, trackpad, scrollbar, touch scrolling, and standard keyboard page scrolling. Scrolling down advances and scrolling up retraces the same camera path. No input speed multiplier, forced snapping, or smooth-scroll replacement is added.
- Map tour scroll distance to a clamped normalized progress in `[0, 1]`. Camera position and look target are deterministic functions of progress, current layout, and viewport. Stops use constant poses over a nonzero scroll interval.
- Do not advance while scrolling is still. Geometric easing may shape a transition, but there is no time-based catch-up that keeps the camera traveling after input stops. GSAP must not autoplay the route on load or after release from a hold.
- Claim camera ownership before writing the first guided pose. The overview and route must never compete to write the camera. Keep the camera independent of the Piggies.
- Pin only the stage region for the defined tour span. Entering starts at the overview; finishing leaves the camera at the mailbox while the page can continue to the HTML. Scrolling back re-enters the route at the corresponding endpoint.
- Initialize from actual document position, including restored browser scroll. Never reset the page to the top on hydration. If the visitor has already scrolled beyond the stage before its lazy code is ready, do not insert tour spacing that moves their reading position; arm the enhancement when they return to the tour instead.
- Invalidate the existing demand renderer when the pose changes. Do not introduce a second renderer or require continuous animation while the route is idle or the document is hidden.

### Choreography and steady stops

| Segment | Camera behavior |
|---|---|
| Overview | Show the whole cage, all four area landmarks, and central floor before moving closer. |
| Overview → Home | Approach the front-left hideaway. Keep the cage's orientation understandable rather than cutting to a disconnected close-up. |
| Home | Hold a view of the entrance, portrait/postcards, and notebook, with room for later object selection. |
| Home → Hay Loft | Rise slightly toward the back-left strings and project pictures. Do not pass through the hideaway roof or wooden supports. |
| Hay Loft | Give the project collection the longest steady viewing stretch. All seven picture placeholders must remain discoverable without a new camera navigation control. |
| Hay Loft → Playpen | Arc across the cage toward the back-right activity mat, keeping a familiar landmark or central floor boundary visible. |
| Playpen | Hold a view that keeps all interest tokens discoverable and leaves space around future touch targets. |
| Playpen → Wheek at Me | Move toward the front-right mailbox without crossing cage walls or obscuring the mailbox behind foreground bars. |
| Wheek at Me | Finish at a steady view with room for the mailbox door and future envelopes. Ordinary scrolling can then leave the tour. |

The desktop route has no camera roll, abrupt cuts, camera/target coincidences, or clipping through geometry. Keep at least one recognizable area landmark or cage boundary visible during each transition. The stage remains one cage throughout.

Proposed starting progress allocation, **provisional until route review**: overview hold 8%, travel to Home 12%, Home hold 10%, travel to projects 10%, project hold 25%, travel to Playpen 11%, Playpen hold 9%, travel to mailbox 9%, mailbox hold 6%. This totals 100%; project hold is longer than every other hold. Total document scroll length and numeric poses are selected during planning/blockout work and remain centralized and tunable, not final measurements.

### Phones, viewport changes, and controls

- Phones traverse the same areas in the same order using higher/wider framing, gentler height changes, and shorter travel distances where needed. Do not substitute isolated scenes or rearrange the cage.
- Steady stops frame the associated objects within usable viewport space. Reserve the corner occupied by the day/night control, including phone landscape and safe areas; the existing overlap finding must not be carried into an obscured tour target.
- Orientation and viewport changes preserve logical tour progress. Refresh scroll measurements and recompute poses from the new viewport without returning to Home, replaying transitions, or recreating the renderer. A mobile browser toolbar changing height must not cause repeated route jumps.
- Mood changes update lighting without changing route progress, camera ownership, or scroll position.
- A visible, keyboard-accessible **Skip habitat tour** link outside the canvas takes the visitor directly to the HTML portfolio and transfers focus to a stable content target. It bypasses the full pinned distance in one action. Existing skip-to-main behavior also remains intact.
- Provide a simple HTML cue that scrolling explores the habitat. No top navigation bar, orbit controls, drag-to-roam, or added game controls are introduced. Do not announce per-frame progress to screen readers.
- Native focus navigation to content below the tour and hash links must remain usable; do not pull the visitor back into the tour after they leave it.

### Hold and restore for content reveals

Expose a small route-control contract that `content-reveals` can use from DOM and scene code without touching the GSAP timeline, camera, or global body styles directly.

- The first hold captures logical route progress, current guided pose, and the relevant page scroll position, then prevents document scrolling and route advancement. Freeze immediately, including when acquired during a transition.
- Hold remains independent of content rendering: modal focus, Escape/close behavior, object selection, and inner-panel scrolling belong to `content-reveals`. Its panel must still be able to scroll internally while document scrolling is locked.
- Overlapping holds are reference-counted. Releasing one does not resume the route until the final hold is released. Each release function is idempotent, and acquiring/releasing a nested hold does not replace the original saved position.
- While held, wheel, touch inertia, page-scroll keys, and programmatic document scroll changes must not advance the camera or accumulate a deferred jump. Do not block typing, Tab, or internal panel navigation.
- Final release restores the saved tour point and then ordinary scrolling. At unchanged dimensions, restore document scroll to within 1 CSS pixel and progress to within `0.0001` of its saved value, with no release animation or lingering catch-up. Discard attempted scroll advancement from the hold.
- If the viewport changed during the hold, preserve logical progress and area rather than the obsolete pixel offset. Reframe for the new aspect ratio and restore the matching new scroll position; do not advance to the next stop.
- With reduced motion active, the same hold/release ownership can suspend ordinary document scrolling for a future panel without creating a camera journey or pin spacer.
- Route failure or unmount releases every lock/style/listener owned by this module, makes outstanding release functions harmless, and restores normal page access. A disposed controller cannot lock the document again.

V1 verifies this contract with tests and a temporary development harness if necessary; it does not ship placeholder content dialogs or inactive production controls merely to demonstrate a hold.

### Reduced motion and progressive enhancement

- On an initial reduced-motion preference, keep the cage visible in its static overview, omit the traveling timeline and long tour spacer, and retain immediate HTML access. Do not disable WebGL simply because motion is reduced.
- If reduction is enabled during the tour, stop travel immediately and retain the current static view while restoring ordinary page flow. Preserve the current reading/focus context rather than flying back to the start.
- If the preference changes while content is held open, stop camera motion immediately but defer disruptive page-flow restoration until the hold releases. Preserve the held content and logical position.
- If motion is later allowed, reactivate only in the appropriate tour context. Do not drag a visitor who is already reading HTML back into the cage.
- Create tour pinning/spacing only after the scene and route are usable. Without JavaScript, while loading, or if the scene/route fails, the portfolio remains readable without traversing a long empty pinned region.
- Scene context loss or GSAP initialization failure removes route-owned pinning, spacers, listeners, and scroll locks. A route-only error may retain a static stage; it must not destroy working HTML or require an automatic retry loop.
- Existing stage follow-ups, such as the finite fallback box and inert no-JavaScript mood/Plain Mode controls, stay recorded separately. This module must clean up **its own** added spacing and controls; it must not claim that those older findings are fixed without verification.

## Provider Contract

Proposed public contract, finalized in the technical plan before consumers are implemented:

```typescript
type RouteMode = 'guided' | 'reduced-motion' | 'inactive';
type RouteStopId = 'overview' | 'home' | 'projects' | 'interests' | 'contact';

interface RouteSnapshot {
  readonly mode: RouteMode;
  readonly progress: number;
  readonly stop: RouteStopId;
  readonly isHeld: boolean;
}

interface RouteControls {
  getSnapshot(): RouteSnapshot;
  subscribe(listener: () => void): () => void;
  hold(): () => void;
}
```

- `progress` is clamped finite normalized route progress, retained as the last logical point when not guided; a never-started route reports `0`. It is not a timestamp or document pixel offset.
- `stop` identifies the steady view whose midpoint is closest to progress; ties choose the earlier stop. This is an orientation hint, not permission for a content object to activate only at that stop.
- `inactive` covers route loading, failure, or disposal. `hold()` is harmless in this mode and returns a no-op release. Guided and reduced-motion modes support holds as defined above.
- `getSnapshot()` returns the same immutable snapshot until its values change. Subscriptions report changes and return idempotent unsubscribe functions. No consumer gets a mutable timeline or renderer reference.
- The route is the only owner of document locks acquired through this API. It does not lock on mount, while simply passing through a stop, or after the visitor leaves the tour.
- Invalid authored routes—missing stops, nonfinite poses, duplicate/nonmonotonic boundaries, zero-length holds, or a project hold shorter than another hold—fail tests/build validation with a useful developer error. Runtime inability to enhance transitions to inactive and preserves HTML; do not leak raw errors into visitor text.

The existing stage provider remains responsible for layout, lighting, renderer lifecycle, and overview framing. The route claims/releases its camera via `StageFraming`; content-reveals holds/releases the route through `RouteControls`. This direction avoids reverse dependencies.

## Tech Stack and Commands

Retain Node.js 24, static Astro `^7.5.2`, React `^19.3.1`, React Three Fiber `^9.8.2`, Three.js `^0.187.0`, TypeScript, and Vitest as declared in `package.json`. Add GSAP with its ScrollTrigger plugin through npm during implementation; select and lock the exact compatible version then. No backend, smooth-scroll package, extra React animation wrapper, or browser test dependency is required by this spec.

From the repository root:

```sh
npm ci
npm run dev -- --host 127.0.0.1
npm run test
npm run lint
npm run build
npm run preview -- --host 127.0.0.1
git diff --check
```

For implementation only, `npm install gsap` records the approved new dependency and lockfile change. Test is Vitest run-once; lint includes ESLint and Astro type checks. No coverage threshold or browser runner is currently configured.

## Project Structure and Code Style

- `src/components/habitat/`: existing scene, overview framing, layout, provider contracts, and lifecycle. Integrate the route without creating another island/canvas.
- `src/components/habitat/route/` (new): route data/contracts, pure pose/progress evaluation, scroll/hold adapter, and scene camera consumer. Exact files belong to planning; do not duplicate layout geometry.
- `src/pages/index.astro`, `src/styles/`: progressive tour region, pinning presentation, cue, and skip target; retain existing HTML/content metadata.
- `src/scripts/habitat-presentation.ts`: current mood/reduced-motion source; subscribe rather than introduce another preference owner.
- Colocated `*.test.ts`: route invariants, restoration, responsive evaluation, and lifecycle behavior. Existing static rendering helpers remain in `src/test/` and `src/test-support/`.
- `docs/reviews/`: moving-blockout verification and user feedback. This spec lives in `spec/`; current stage planning files remain intact during Specify.

Use strict TypeScript, ES modules, single quotes, semicolons, two-space indentation, descriptive named helpers, and explicit provider types. Keep pure route evaluation separate from browser scroll mutations. Update camera objects outside per-frame React state; keep authored measurements in one tunable definition.

Real implemented style, from `src/components/habitat/HabitatStageContext.tsx`:

```typescript
export function useHabitatStage(): HabitatStageValue {
  const stage = useContext(HabitatStageContext);
  if (!stage) throw new Error('useHabitatStage must be used inside the Habitat Stage.');
  return stage;
}
```

## Testing Strategy

- **Pure Vitest tests:** complete ordered stops, valid boundaries, longest project hold, clamped/reversible progress, exact steady poses, finite camera/target separation, responsive framing, and deterministic evaluation independent of elapsed time.
- **Lifecycle/contract tests:** claim/release behavior, no competing overview writes, holds during transitions and steady intervals, nested/idempotent releases, resize while held, blocked scroll attempts, reduced-motion changes, unmount/failure while held, and inert disposed controllers. Inject browser boundaries so tests verify restoration outcomes without pretending to render a GPU.
- **Static integration:** preserve the single island, HTML portfolio, heading order, metadata, skip link, no server canvas, and no long unenhanced tour spacer. Add explicit cue/skip-tour checks and build-time route validation.
- **Browser verification:** production build in both moods at 1440 × 900, 1280 × 800, 390 × 844, 375 × 667, and phone landscape at 667 × 375 and 844 × 390. Traverse forward/backward, stop during transitions/holds, drag the scrollbar, use keyboard paging and skip/focus links, resize/orient mid-route and while held, and verify real touch scrolling/safe-area behavior where available. Report any unavailable device coverage honestly.
- **Failure/preference verification:** reduced motion at load and live, delayed hydration after scrolling past the stage, restored browser scroll, JavaScript disabled, route-loading failure, context loss at mid-route/while held, cleanup of pin styles, and the same canvas across mood/resize changes. Check browser console for forced failures as well as the normal path.
- **Human route review:** judge spatial continuity, framing, comfort, discoverability of pictures/tokens, and project dwell length on desktop and phones. Record numeric tuning as provisional until reviewed. The existing static-stage verification does not verify a moving route.

All relevant tests, lint/type checks, build, and whitespace checks must pass before implementation commits. No arbitrary coverage percentage is added. Test meaningful pose/scroll outcomes, not private GSAP call sequences. This specification-only edit requires document/link/whitespace checks, not an application test run.

## Boundaries

- **Always:** use the stage's actual anchors, presentation, and camera claim; preserve one renderer and existing JSON/HTML; keep native scrolling reversible and keyboard access intact; release owned pinning and locks on failure; review the moving blockout before detailed assets.
- **Ask first:** change the approved area order/layout, add autoplay/snapping/free camera movement, introduce dependencies beyond GSAP, alter existing content/schema, remove intermediate HTML, change CI/hosting, or treat unreviewed camera measurements as final.
- **Never:** trap visitors in the tour, accumulate scrolling while a panel is held, reset the page on hydration, hide all content for reduced motion, expose inactive production demo controls, remove tests to conceal regressions, or commit secrets/generated/vendor edits.

## Success Criteria

1. One pinned native-scroll tour visits overview, Home, projects, interests, and contact in order, and retraces the same poses in reverse. It begins/ends without a page trap and preserves the same canvas.
2. Every area has a nonzero steady interval; the project interval is longest. Stopping input stops camera travel. No autoplay, snapping, roll, abrupt cuts, or geometry clipping appears in the reviewed route.
3. Landmarks maintain spatial continuity during transitions. At steady stops all relevant object placeholders are discoverable, with phone framing gentler/higher/wider and clear of the corner control.
4. Resize/orientation and mood changes preserve logical progress and ownership without replay/remount. Mobile viewport-height changes do not cause repeated jumps.
5. Holds freeze document scroll and camera immediately; nested/idempotent release and disposal work. At unchanged dimensions final release meets the 1 CSS pixel / `0.0001` progress tolerances; changed dimensions preserve the logical point instead.
6. Reduced motion shows a visible static cage without a traveling pinned tour or long spacer. Live preference changes stop motion and preserve reading/focus context, including while held.
7. Skip-tour, native keyboard/focus navigation, and the HTML content remain usable. Hydration/restored scrolling does not move a visitor back to the start or insert spacing that displaces someone already reading below.
8. Unavailable scene, context loss, route failure, JavaScript disabled, and unmount leave ordinary HTML access and no route-owned scroll lock or long empty pin spacer. The route does not falsely claim older stage follow-ups are resolved.
9. Contract/unit/integration checks and the stated browser matrix are recorded, with any unverified touch/device cases explicit. Andrew reviews framing and pacing before detailed assets are started.

## Out of Scope (Deferred)

- Content panels, object unclip/return, interest modals, mailbox interaction, and focus trapping: `content-reveals` consumes the hold API later.
- Wandering, eating, napping, and click reactions: `living-herd`; the camera never follows a Piggie.
- Detailed models, textures, and final visual polish: wait for moving-blockout feedback.
- Final replacement of the temporary HTML/header/résumé and Plain Mode presentation: `content-reveals`.
- Existing finite fallback-box and no-JavaScript control findings: preserve in the stage review record; avoid adding new route versions of them.
- Route bookmarking, URL progress synchronization, alternate routes, free camera controls, sound, and cinematic autoplay: unnecessary for the V1 guided visit.
- Final numeric scroll lengths/poses and hardware performance budgets: settle from reviewed blockout measurements and named devices, not guesses in this spec.

## Open Questions

Approval should confirm the proposed pinned native-scroll presentation, the reduced-motion static alternative, and the provisional stop allocation. No final numeric poses are required to begin planning.

After seeing the moving blockout: are transitions comfortable, do projects have enough steady space, are all picture/token objects discoverable on phones, and does the same cage remain understandable throughout? Those questions require the built route, not another reading of the static-stage evidence.

## Official References

GSAP documents scroll-linked scrubbing and pinning in [ScrollTrigger](https://gsap.com/docs/v3/Plugins/ScrollTrigger/). [gsap.context()](https://gsap.com/docs/v3/GSAP/gsap.context()/) documents scoped animation/trigger teardown, and [gsap.matchMedia()](https://gsap.com/docs/v3/GSAP/gsap.matchMedia()/) documents responsive setup and reversion. These support the implementation approach; the required native-scroll, reduced-motion, hold, and restoration behavior above is this project's contract rather than a guarantee supplied by GSAP alone.
