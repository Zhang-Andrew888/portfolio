# Implementation Plan: Habitat Stage — V1

Status: Approved by the user on December 18, 2026, together with the task breakdown. Implementation will take place in a separate chat session; it has not started in this conversation.

- Source spec: [approved Habitat Stage — V1](../spec/SPEC-habitat-stage.md)
- Module id: `habitat-stage`
- Task list target: [tasks/todo.md](todo.md), using the repository's default Markdown convention. No external tracker or factory run is requested.

## Overview

Deliver one persistent, responsive 3D cage blockout in the existing Astro page, with shared layout contracts, a static overview, day/night lighting, explicit renderer failure states, and usable HTML throughout. Stop for Andrew's blockout review before detailed assets. This plan does not implement the guided route, content panels, or animal behavior.

## Architecture Decisions

### Integrate into the current page

Mount `HabitatStage` as the page's single client island, above the existing HTML Places inside `main`. Remove the old `HerdLayer` mount in the same change; retain its unmounted implementation and tests unless a later scoped migration replaces them. Keep metadata, skip-link behavior, all JSON values, and existing content available before JavaScript and after renderer failure.

The stage is a finite-height in-flow region for this blockout, sized with dynamic viewport units and a safe fallback. It does not pin the page or intercept scrolling. Its wrapper uses a labelled region without adding a second `h1` or breaking the existing HTML section order. The old header and résumé links remain only in the temporary HTML presentation, as allowed by the approved spec. No new navigation or résumé object is added to the cage.

`HabitatStage` renders a useful loading/failure message and lazily imports the browser-only `HabitatScene`. Hydration uses the existing `client:idle` pattern; the static HTML remains the working portfolio while the island starts. The blockout host itself is not marked `habitat-decor`, so the old Plain Mode CSS cannot hide the content-bearing cage.

### One renderer and explicit lifecycle

`HabitatScene` owns one React Three Fiber canvas. Use demand rendering for the static blockout. Mood, viewport, asset readiness, and scene changes invalidate it; hidden documents do not schedule continuous work.

The actual renderer initialization determines readiness. During the early renderer slice, verify the installed Fiber/Three initialization and error hooks before choosing their exact wiring. Handle unsupported graphics, renderer construction failure, lazy-import/render failure, and context loss through the spec's `StageStatus` union. A React error boundary alone is not sufficient to catch asynchronous initialization or context-loss events. On failure, unmount the scene, retain HTML, and do not retry automatically.

The host reports status in an accessible HTML region and exposes it to consumers. Resize and mood changes update inputs without changing the canvas key or recreating the renderer. Teardown removes owned listeners and releases owned resources. Capability probing must not leave a second context alive.

### Shared layout and content identity

Keep stage code in `src/components/habitat/`:

- `contracts.ts`: area ids, world points, rest transforms, floor footprints, presentation snapshot, stage status, and camera ownership types.
- `layout.ts`: `createHabitatLayout` and the immutable authored layout snapshot, derived from existing validated JSON ids and order. Run the same validation from Astro's server entry so bad bindings fail the build, not just the client.
- `HabitatBlockout.tsx` and focused area components: cage structure and simple recognizable objects, using the layout snapshot rather than copied coordinates.
- `framing.ts` and `OverviewCamera.tsx`: testable overview calculations and the default camera adapter.
- `HabitatStage.tsx` / `HabitatScene.tsx`: HTML host, scene lifecycle, shared React context, and renderer integration.

Use the spec's coordinate system. Keep numeric dimensions provisional and centralized. Floor bounds and obstacle footprints describe real occupied space; reserve an explicit connected central corridor and check that obstacles do not intrude into it. Rendering geometry and published footprints must share the same dimensions.

Use existing project/interest ids, ordered experience indices, and contact link ids. Identity keys select typed object records, never scene-tree names. Each record contains its owning area, rest transform, footprint where relevant, and a label derived from existing content. Do not copy content facts into a new data source.

Use primitive geometry and local placeholders; do not introduce remote models, fonts, textures, or new dependencies. Static guinea pig proxies are simple geometry informed by existing coat colors. Reusing `Piggie` directly would carry its page-plane positioning and per-frame behavior into the stage, so keep that implementation unchanged for now.

### Provider seam for later modules

Expose `useHabitatStage()` inside the shared scene for the immutable layout and presentation snapshot. Consumers render scene children beneath the same context/canvas through React composition; React children are composed inside the client entry rather than serialized through Astro island props.

Provide a typed `HabitatObject` wrapper for id-based placement. It applies the object's recorded rest transform to its outer group; consumer-owned transforms and animation live beneath it. Returning a consumer transform to identity restores the object's rest pose without mutating the registry or searching for meshes. Unknown required ids fail authored validation.

Camera ownership is an explicit host input: `overview` by default, `consumer` when a later module supplies a camera controller. `OverviewCamera` writes only in overview mode. Layout/viewport updates still publish in consumer mode, but do not reset the camera. No route logic, event bus, or third-party state store is needed.

### Responsive overview

Compute camera distance from the cage's three-dimensional bounds, vertical field of view, aspect ratio, view direction, and a margin. Test projected bounds rather than hard-coded camera distances. Phone composition uses a higher viewing angle and wider relative margin; the cage itself retains the same geometry and quadrants.

Measure the rendered host with `ResizeObserver`; account for window/visual viewport changes and orientation, guarding zero dimensions. Publish CSS pixel dimensions. The corner control respects safe-area insets; camera margin accounts for its occupied corner. No orbit controls or navigation helpers are added.

### One mood controller

Retain the existing guarded head script for first-paint mood initialization. Move ongoing preference behavior out of `SiteHeader.astro` into `src/scripts/habitat-presentation.ts`, with injected browser/storage boundaries for unit tests. One runtime controller owns manual overrides, system changes, root `data-mood`, and reduced-motion updates.

A manual mood choice remains authoritative in memory even if saving it fails; the current header script's reread-from-storage behavior does not guarantee this. The controller must not overwrite a new manual choice if the island hydrates later. Scene consumers read the same effective mood used by HTML tokens.

Extract the native button into `MoodToggle.astro`, mounted once from the document shell, fixed in a safe corner with the existing Night label/pressed-state convention. Remove the header's old mood control and listener while retaining its temporary navigation and Plain Mode behavior. A lightweight React hook subscribes to presentation changes, and the scene updates lighting without remounting. Reduced motion publishes state but does not disable rendering.

## Dependency Graph and Delivery Order

```text
T01 align implementation context
  → T02 visible renderer shell
    → T03 renderer failure behavior
      → T04 shared cage/layout
        → T05 Home
        → T06 project loft
        → T07 Playpen and mailbox
        → T08 responsive overview
T02 → T09 preference controller → T10 corner control → T11 scene presentation
T03 + T05 + T06 + T07 + T08 + T11 → T12 verification and blockout review
```

Recommended execution: **T01 → T02 → T03 → T04 → T05 → T06 → T07 → T08 → T09 → T10 → T11 → T12**.

The ordered task index and acceptance criteria live in [todo.md](todo.md). Each slice changes approximately five or fewer files and leaves the page usable. Foundations are limited to contracts required for the next visible slice; no standalone framework is built in advance.

## Verification Checkpoints

1. **After T01–T03:** the new single island shows a basic stage; actual renderer failure and context loss leave readable HTML. Verify before building more scene content.
2. **After T04–T06:** cage, Home, and all seven project pictures use validated bindings; the open corridor remains connected. Review geometry and tests before adding the remaining objects.
3. **After T07–T08:** all four areas and the two proxies fit at the specified desktop/phone sizes; orientation changes preserve layout.
4. **After T09–T11:** one keyboard/touch mood control updates HTML and scene, including blocked storage and live preference changes, without a renderer remount.
5. **After T12:** complete the spec's browser matrix and record Andrew's blockout feedback. Keep the visual review pending until he has seen the blockout. No detailed asset work proceeds from an automated check alone.

Run the full test suite, lint/type checks, build, and whitespace check at each checkpoint. Focused tests precede implementation for behavior changes; do not add tests that merely mirror primitive geometry. The stage should be inspected in a real browser during implementation, using available browser tools under their applicable instructions. Planning itself does not start a server or open a browser.

## Test Migration

- `src/herd.test.ts`: replace the old single `HerdLayer`/`HerdScene` bundle assertions with single `HabitatStage`/lazy scene assertions. Retain the pre-hydration HTML and no-server-canvas guarantees. Existing hidden Hutch space can remain temporarily.
- `src/mood.test.ts`: replace the assertion that the control lives inside the header with assertions for exactly one native corner control. Retain no-flash, storage-guard, icon, skip-link, and accessible-state coverage.
- `src/header.test.ts`: keep temporary HTML navigation, résumé, and Plain Mode checks while those features remain. They do not impose new cage controls or final redesign requirements.
- Existing content and section-order tests remain valid because the intermediate HTML is preserved. Unmounted Herd unit tests remain meaningful for retained code and should not be deleted.
- Add colocated contract, framing, lifecycle, and preference tests. Use existing Vitest and render helpers; do not add a browser-test dependency just to implement this blockout. GPU-specific behavior receives explicit browser verification.

## Risks and Mitigations

| Risk | Impact | Mitigation |
|---|---|---|
| Installed renderer failures bypass a React boundary | Blank or permanently loading stage | Exercise actual initialization and context loss in T02–T03, before detailed geometry. Confirm API behavior against installed source/official documentation during implementation. |
| Old canvas or old scene CSS remains active | Duplicate rendering or a hidden stage | Remove the old mount atomically, keep a distinct stage wrapper, and check the live DOM/resource lifecycle. |
| Mood listeners compete or manual choices disappear when storage is blocked | Scene/HTML mismatch and unexpected toggles | Single runtime owner, in-memory override, and preference tests before scene integration. |
| Registry and geometry drift apart | Wrong object targets or blocked Herd corridor | Shared dimensions/rest transforms; finite/bounds/identity tests; no duplicated placement tables. |
| Desktop composition fails on narrow phones | Clipped landmarks and lost spatial context | Projected-bounds framing tests plus the required portrait/landscape browser matrix. |
| Broad old tests encode obsolete presentation | Passing code blocked or regressions hidden by weakened tests | Migrate only assertions whose behavior changes, with replacements listed above. Keep content guarantees. |
| Current factory/context files enforce the old design | Later implementation reintroduces excluded features | T01 records the approved intent/spec precedence without changing unrelated factory settings or starting a factory. |
| Placeholder blockout is mistaken for final design | Detailed work starts from unreviewed measurements | Explicit blockout label and review record; no final assets, route timing, or performance claims in this delivery. |

## Parallelization

No delegation or parallel agent execution is requested. Execute sequentially by default.

After T04, Home, loft, and activity/contact geometry could be developed independently if later authorized, provided only their own component files change and their layout bindings are already fixed. Framing and preference-controller tests can also be developed independently after their contracts exist. Scene integration, document shell changes, shared layout edits, and test migrations require a single owner and sequential integration.

## Scope and Open Questions

No blocking question remains for the technical approach. Detailed measurements stay provisional; Andrew's approval of a built blockout remains separate from plan approval. Route timing, final fallback/Plain Mode presentation, and representative hardware/performance targets remain with their specified later reviews.

The user approved this plan and the task breakdown and will use a separate chat session to implement [todo.md](todo.md). No additional plan/task approval is pending. The built blockout still requires its own human review.

## Session Handoff

- **Implementation session:** Follow the approved spec and tasks T01–T12 in this checkout. Keep task completion and verification evidence current. All tasks were unstarted at handoff; no application code was changed by this planning session.
- **This conversation on resume:** Move to specification of `guided-route`, the next module in the approved capability map. First read the actual stage contracts and latest task/review status so the route spec matches the implementation. Do not restart stage implementation unless the user requests it.
- **Planning files:** These default task paths currently belong to habitat-stage. Do not overwrite them with a guided-route plan while stage tasks remain incomplete. The next feature begins with its own spec at `spec/SPEC-guided-route.md`.
- **Checkout:** The planning artifacts are saved in this worktree and are not yet committed. A session using a different checkout must first be given these artifacts or their eventual commit.
