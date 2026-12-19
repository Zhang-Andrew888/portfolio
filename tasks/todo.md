# Habitat Stage — V1: Approved Task Breakdown

Status: Approved by the user on December 18, 2026, together with the technical plan. Ready for implementation in a separate chat session. All implementation tasks are unchecked because no application code has changed. Blockout approval remains a separate review after implementation.

Source: [approved spec](../spec/SPEC-habitat-stage.md) · [technical plan](plan.md)

All paths below are relative to the repository root. No task changes JSON values, adds a dependency, starts a factory, or implements a later capability. Listed files are expected scope, including tests; split a task before expanding materially beyond five files.

## T01: Align the implementation context

- [ ] Task complete
- **Acceptance:** Record the approved intent/spec precedence and the current intermediate HTML exception in `CONTEXT.md` and the factory personas; retain unrelated quality rules and factory configuration. Distinguish confirmed redesign vocabulary from old presentation being migrated.
- **Verify:** Read the three diffs against the approved spec; `git diff --check`. No app tests are needed for this documentation-only slice.
- **Dependencies:** None.
- **Files:** `CONTEXT.md`, `.factory/builder.md`, `.factory/reviewer.md`.
- **Scope:** Medium, three files.

## T02: Show the new renderer shell

- [ ] Task complete
- **Acceptance:** A single lazy scene island shows a simple floor in a finite in-flow labelled region before existing HTML content; remove the old Herd mount atomically. Keep the existing `h1`, metadata, section order, skip link, and portfolio HTML intact, including without JavaScript. Initial HTML contains no server-rendered canvas.
- **Verify:** `npm run test -- src/herd.test.ts src/index.test.ts`; `npm run lint`; `npm run build`. In a browser, confirm a visible floor and one live canvas while all old content remains usable. Inspect installed renderer initialization APIs before wiring them.
- **Dependencies:** T01.
- **Files:** `src/components/habitat/HabitatStage.tsx` (new), `src/components/habitat/HabitatScene.tsx` (new), `src/pages/index.astro`, `src/layouts/BaseLayout.astro`, `src/herd.test.ts`.
- **Scope:** Medium, five files.

## T03: Make renderer failure leave usable HTML

- [ ] Task complete
- **Acceptance:** Publish loading/ready/fallback states with the approved reason codes. Actual renderer construction, lazy import/render failure, and context loss settle into usable fallback without automatic retry; readiness requires actual scene initialization. Teardown cleans listeners/resources and does not leave another live context.
- **Verify:** `npm run test -- src/components/habitat/lifecycle.test.ts src/herd.test.ts`; `npm run lint`; `npm run build`. Exercise unsupported initialization and `WEBGL_lose_context` when available in a browser; verify HTML access and no remount loop. Test state behavior through injected lifecycle boundaries, not a fake GPU success claim.
- **Dependencies:** T02.
- **Files:** `src/components/habitat/contracts.ts` (new), `src/components/habitat/lifecycle.test.ts` (new), `src/components/habitat/HabitatStage.tsx`, `src/components/habitat/HabitatScene.tsx`.
- **Scope:** Medium, four files.

### Checkpoint A: Renderer foundation

- [ ] `npm run test`, `npm run lint`, `npm run build`, and `git diff --check` pass.
- [ ] One scene can initialize; failures preserve readable HTML; no second Herd canvas runs.
- [ ] Review lifecycle evidence before continuing to geometry.

## T04: Establish the shared cage layout

- [ ] Task complete
- **Acceptance:** Show a cage perimeter, bedding-colored floor, and an open central corridor in the shared coordinate system. Publish validated immutable area anchors, object bindings/rest transforms, footprints, and overview target derived from current content ids/order. Build-time validation rejects invalid required bindings; consumers can read the snapshot and place objects by id without mesh searches.
- **Verify:** `npm run test -- src/components/habitat/layout.test.ts src/herd.test.ts`; `npm run lint`; `npm run build`. Check quadrants, finite transforms, unique/complete bindings, footprint bounds, and unobstructed corridor; view cage in a browser. Do not freeze provisional numeric coordinates in tests.
- **Dependencies:** T03.
- **Files:** `src/components/habitat/contracts.ts`, `src/components/habitat/layout.ts` (new), `src/components/habitat/layout.test.ts` (new), `src/components/habitat/HabitatScene.tsx`, `src/pages/index.astro`.
- **Scope:** Medium, five files. The initial cage shell and provider wrapper can remain in the scene file until T05 extracts blockout composition.

## T05: Add the Home blockout

- [ ] Task complete
- **Acceptance:** Front-left Home contains a recognizable hideaway entrance, portrait, one postcard per experience entry, and notebook, positioned through shared object records. The existing name/introduction is visible at the entrance with an HTML equivalent; placeholders are not inactive buttons. Preserve central clearance and use no new biography or assets.
- **Verify:** `npm run test -- src/components/habitat/layout.test.ts src/index.test.ts`; `npm run lint`; `npm run build`. Inspect Home at desktop and phone widths; verify visual object count against data and readable HTML name/introduction.
- **Dependencies:** T04.
- **Files:** `src/components/habitat/HomeBlockout.tsx` (new), `src/components/habitat/HabitatBlockout.tsx` (new), `src/components/habitat/HabitatScene.tsx`.
- **Scope:** Medium, three files.

## T06: Add the project loft blockout

- [ ] Task complete
- **Acceptance:** Back-left Hay Loft has wooden supports, strings, and all seven clipped picture placeholders in existing order. Pictures use project-id rest transforms and labels; the scene reserves forward reveal space without implementing unclip/panels. Missing project images remain identifiable placeholders.
- **Verify:** `npm run test -- src/components/habitat/layout.test.ts src/content.test.ts`; `npm run lint`; `npm run build`. Inspect all pictures and support placement in a browser; preserve the central corridor.
- **Dependencies:** T04, T05 for extracted blockout composition.
- **Files:** `src/components/habitat/ProjectLoftBlockout.tsx` (new), `src/components/habitat/HabitatBlockout.tsx`, `src/components/habitat/layout.test.ts` if additional binding assertions are needed.
- **Scope:** Medium, up to three files.

### Checkpoint B: Home and projects

- [ ] Full tests, lint/type checks, build, and whitespace checks pass.
- [ ] Home and all project objects have recognizable forms and correct bindings; corridor dimensions match the rendered geometry.
- [ ] Review the provisional scale before adding the remaining objects. This is not final asset approval.

## T07: Complete the remaining static blockout

- [ ] Task complete
- **Acceptance:** Back-right Playpen contains a fleece mat and ten interest tokens; front-right mailbox attaches to a cage wall with three envelope positions and future opening space. Include two static guinea pig scale proxies, without page-plane movement or per-frame animal behavior. All forms use existing content identity and leave central clearance intact.
- **Verify:** `npm run test -- src/components/habitat/layout.test.ts src/content.test.ts`; `npm run lint`; `npm run build`. Inspect the four landmarks, tokens, mailbox, and both proxies; confirm no Food Bowl, résumé object, or inactive interactive control appears in the cage.
- **Dependencies:** T04, T05.
- **Files:** `src/components/habitat/ActivityBlockout.tsx` (new), `src/components/habitat/ContactBlockout.tsx` (new), `src/components/habitat/ScalePiggies.tsx` (new), `src/components/habitat/HabitatBlockout.tsx`.
- **Scope:** Medium, four files in the same static scene slice. No interaction subsystem is included.

## T08: Fit the overview to desktop and phones

- [ ] Task complete
- **Acceptance:** All landmarks and the central floor fit with margin at 1440 × 900, 1280 × 800, 390 × 844, and 375 × 667; phone composition is higher/wider relative to the cage. Resize/orientation and visual viewport changes update framing without moving area quadrants or recreating the renderer. Consumer camera ownership disables stage camera writes while continuing to publish viewport/layout updates.
- **Verify:** `npm run test -- src/components/habitat/framing.test.ts`; `npm run lint`; `npm run build`. Assert projected cage bounds, zero-size handling, and camera ownership in focused tests; inspect portrait sizes and phone landscape in a browser.
- **Dependencies:** T04, T07 for the complete visual bounds.
- **Files:** `src/components/habitat/framing.ts` (new), `src/components/habitat/framing.test.ts` (new), `src/components/habitat/OverviewCamera.tsx` (new), `src/components/habitat/HabitatScene.tsx`, `src/components/habitat/contracts.ts`.
- **Scope:** Medium, five files.

### Checkpoint C: Complete responsive geometry

- [ ] Full tests, lint/type checks, build, and whitespace checks pass.
- [ ] All four areas, two proxies, and the central floor remain recognizable on desktop and phones in the static overview.
- [ ] Renderer identity remains stable across viewport changes; no game controls exist.

## T09: Establish the preference controller

- [ ] Task complete
- **Acceptance:** A typed runtime controller manages saved/system/manual mood precedence, guarded storage, in-memory manual override, root mood, and reduced-motion preference. It can initialize from the existing first-paint result and publish changes to subscribers with teardown. Provide injected browser/storage boundaries for tests; do not activate a second mood writer alongside the existing header yet.
- **Verify:** `npm run test -- src/scripts/habitat-presentation.test.ts`; `npm run lint`; `npm run build`. Test invalid saved data, blocked storage, live system changes, unsubscribe/cleanup, and manual override while storage is unavailable.
- **Dependencies:** T02.
- **Files:** `src/scripts/habitat-presentation.ts` (new), `src/scripts/habitat-presentation.test.ts` (new).
- **Scope:** Small, two files. T10 immediately wires this tested contract into the live page.

## T10: Move the mood control to a screen corner

- [ ] Task complete
- **Acceptance:** Exactly one native Night button moves from the header to a fixed safe corner with visible focus, exposed state, and a 44 × 44 CSS pixel minimum target. The new control uses T09's controller; remove the header's old mood listener in the same change. Preserve guarded first-paint initialization, skip-link order, temporary navigation, and Plain Mode behavior.
- **Verify:** `npm run test -- src/scripts/habitat-presentation.test.ts src/header.test.ts src/mood.test.ts`; `npm run lint`; `npm run build`. Replace only the obsolete header-location assertion with corner-control/uniqueness checks. Verify keyboard/touch use, blocked storage, live system changes, and a manual click before scene hydration in a browser.
- **Dependencies:** T09.
- **Files:** `src/components/MoodToggle.astro` (new), `src/components/SiteHeader.astro`, `src/layouts/BaseLayout.astro`, `src/mood.test.ts`.
- **Scope:** Medium, four files.

## T11: Connect scene presentation without a remount

- [ ] Task complete
- **Acceptance:** Scene lighting and surrounding HTML share the effective mood; reduced-motion updates publish without hiding the static cage. Preference and viewport snapshots are available through the provider seam. Demand rendering updates when needed without continuous hidden-document work; resize/mood updates do not reset consumer camera position or object transforms.
- **Verify:** `npm run test -- src/scripts/habitat-presentation.test.ts src/mood.test.ts src/herd.test.ts`; `npm run lint`; `npm run build`. Test one corner control and unchanged no-flash/skip-link coverage; inspect both moods, live reduced motion, blocked storage, and renderer identity in a browser.
- **Dependencies:** T03, T08, T10.
- **Files:** `src/components/habitat/useHabitatPresentation.ts` (new), `src/components/habitat/HabitatStage.tsx`, `src/components/habitat/HabitatScene.tsx`, `src/components/habitat/contracts.ts` if presentation typing needs completion.
- **Scope:** Medium, up to four files. Preference behavior is already tested by T09; GPU redraw/remount behavior receives browser verification.

### Checkpoint D: Presentation behavior

- [ ] Full tests, lint/type checks, build, and whitespace checks pass.
- [ ] Both moods, storage failure, manual preference precedence, live reduced-motion changes, and keyboard access are verified.
- [ ] No duplicate controls, canvas remount, hidden content, or continuous idle animation is introduced.

## T12: Verify the blockout for human review

- [x] Task complete
- **Acceptance:** Complete the spec's browser matrix and record measured observations, failures/fixes, and remaining provisional measurements. Preserve all content/metadata and document any intentional replacement of old scene assertions. Present the built blockout for Andrew's review; leave his approval unchecked until received, and do not proceed to detailed assets.
- **Verify:** `npm run test`; `npm run lint`; `npm run build`; `git diff --check`. Check both moods at all required portrait sizes and phone landscape, keyboard focus, blocked storage, JavaScript disabled, renderer initialization failure/context loss, resize/orientation, and live reduced motion. Fix discoveries in focused follow-up tasks rather than expanding this verification task into a large patch.
- **Dependencies:** T03, T05, T06, T07, T08, T11.
- **Files:** `docs/reviews/habitat-stage-blockout.md` (new), `spec/SPEC-habitat-stage.md` for verified status, `spec/capability-map.md` for module status, and this task list for verification evidence. No test-only changes unless a newly discovered concern justifies them.
- **Scope:** Medium, four documentation files after checks.

### T12 verification evidence

Recorded on December 18, 2026.
Full detail, measurements, and the list of unchecked items are in the [blockout verification](../docs/reviews/habitat-stage-blockout.md).

- `npm run test` (27 files, 350 tests), `npm run lint` (0 errors, 0 warnings, 0 hints), `npm run build`, and `git diff --check` all passed.
- Browser matrix on the production build: Night and Day at 1440 × 900, 1280 × 800, 390 × 844, 375 × 667 and 667 × 375, plus Day at 844 × 390, all with screenshots inspected; Night at 844 × 390 by state only.
  Every size reached `ready` with one canvas, the same canvas element across all resizes and a mood change, and no horizontal scroll.
- Corner control, saved choice, system following, manual precedence, invalid saved value, storage failing both after load and before load, and keyboard order passed.
- Live reduced motion flipped the published preference with the same canvas and the cage still visible; a real JavaScript-off context showed all content and a hidden stage.
- Context loss, unsupported rendering, and scene loading failure each reached the declared fallback with the HTML intact.
- Not checked: touch and safe-area behavior, other browsers, performance, and Night at 844 × 390 by screenshot.
- Open findings for focused follow-up tasks: the fallback keeps a blank stage box; without JavaScript the Night button and "Skip the hay" are visible but inert; the phone-landscape corner button overlaps the cage corner; phones leave empty stage space.
- Andrew's review items and approvals remain unchecked below.

### Checkpoint E: Blockout review

- [x] Automated and browser verification evidence is recorded; unresolved limitations are explicit.
- [ ] Andrew has reviewed cage proportions, spacing, proxy scale, and desktop/phone overview composition.
- [ ] Requested blockout changes are resolved or explicitly deferred by Andrew.
- [ ] Stage blockout approval is recorded separately from specification, plan, and task approvals. Route pacing and detailed assets remain deferred.
