# Spec: Habitat Stage — V1

Status: Specification, technical plan, and task breakdown approved by the user on December 18, 2026.

Superseded on December 19, 2026 by the [immersive scroll pivot intent](../docs/intent/immersive-scroll.md). The implemented code is reused only where it helps render the per-Section 3D elements or the Herd.
The V1 blockout is built and its automated and browser verification is recorded in the [blockout verification](../docs/reviews/habitat-stage-blockout.md).
A few browser checks are not done and follow-up findings are open, as listed there.
Andrew's review and blockout approval are pending; no blockout approval is implied.

- Module id: `habitat-stage`
- Depends on: none
- Consumers: `guided-route`, `content-reveals`, `living-herd`
- Initiative: [approved capability map](archive/capability-map-2026-12-18.md)
- Intent: [portfolio redesign](../docs/intent/portfolio-redesign.md)

## Objective

Build the shared 3D foundation of Andrew's redesigned portfolio: one open rectangular guinea pig cage whose four recognizable areas surround a clear central floor. Andrew is the primary audience; other visitors discover his projects and personality within the habitat.

V1 delivers a rough, responsive blockout and the stage's scene, lighting, and layout contracts. It makes scale, spatial relationships, desktop/phone framing, and day/night lighting reviewable before detailed assets are made. It is the foundation for the redesign, not the finished portfolio experience. Scroll choreography, content reveals, and animal behavior belong to the other modules.

The stage is ready for its consumer modules when they can share one renderer, find stable area and object anchors, read the same layout and presentation state, and handle rendering failure without knowing the scene's internal mesh structure.

## Assumptions for Review

1. Retain Astro's static output with a client-side React/React Three Fiber scene using the existing Three.js dependency. No framework migration or server service is needed.
2. Start with simple geometry, flat placeholder images, and two static guinea pig scale proxies. Detailed models, textures, and animation follow the blockout review.
3. Retain the existing `habitat-mood` preference behavior: a saved day/night choice overrides the system setting; otherwise follow the system. The control moves to a screen corner in the redesigned experience.
4. A reduced-motion request suppresses animation rather than excluding the cage itself. Rendering capability and animation preference are separate decisions. The later camera and Herd specs define their reduced-motion behavior.
5. Preserve the current JSON content and schema. The blockout may identify objects without opening their content; the existing HTML remains usable during this intermediate delivery.

The confirmed intent overrides conflicting presentation and audience rules in `CONTEXT.md`. It does not authorize inventing new biography, project, or experience information.

## Current Behavior

- `src/pages/index.astro` renders six HTML Places: Hutch, Nest, Hay Loft, Food Bowl, Playpen, and Wheek at Me.
- `src/layouts/BaseLayout.astro` mounts a separate decorative `HerdLayer` behind that content. Its camera and animal positions are calculated from HTML section rectangles and page scroll.
- `HerdLayer` is hidden from assistive technology, cannot receive pointer events, and is disabled for Plain Mode or reduced motion. Those decorative-layer assumptions cannot govern the new content-bearing habitat.
- Day/night colors, lighting tokens, system preference detection, and local preference storage already exist. They are starting material for the shared stage.
- No GSAP dependency exists yet. It is requested for `guided-route`, not needed for this static stage blockout.

## Required Behavior

### One cage and a coherent miniature

- Present one continuous, open rectangular cage with a floor, low boundary walls or bars, soft-looking bedding represented by simple forms/colors, and a clear central movement area.
- Place Home at the front left, Hay Loft at the back left, Playpen at the back right, and Wheek at Me at the front right. Front/back and left/right refer to the initial overview, not the visitor's later camera heading.
- Keep those relationships and recognizable silhouettes consistent across screen sizes. Phones show the same cage, not a separate list of disconnected miniature scenes.
- Establish warm wood, cream/hay bedding, and fleece color/material cues. Use silhouette, simple shading, and soft lighting for depth; photorealistic textures and detailed decoration are not V1 requirements.
- Use low or selectively unobtrusive front boundaries so the camera can see inside. No wall, roof, or foreground decoration may hide the entire central floor or one of the four area landmarks in the initial overview.
- Keep a connected clear floor corridor between all four areas. Tunnel/ramp placeholders may suggest future activity, but their footprints must not block that corridor.
- Show two static guinea pig proxies at a plausible scale to judge clearances. They are not a behavior implementation or final character design.

### Area and object blockout

| Area | Required recognizable forms and reserved object locations |
|---|---|
| Home | Wooden hideaway with an entrance, Andrew's existing name and short introduction at the entrance, a portrait, experience postcards, and a notebook in a corner. Reserve a postcard for each existing experience entry. |
| Hay Loft | Wooden supports with strings and one clipped picture placeholder per existing project, preserving project ids and order. The current dataset has seven projects. Provide space for a future picture to move forward without moving the supports. |
| Playpen | Fleece activity mat and one wooden icon token placeholder per existing interest. The current dataset has ten interests. |
| Wheek at Me | Mailbox attached to the cage wall, with space for its door to open and Email, GitHub, and LinkedIn envelopes to fan out later. |

V1 identifies the objects and reserves their rest positions and future reveal space. Clicking to unclip a project, open a notebook, fan envelopes, or reveal a panel belongs to `content-reveals`. Do not expose inactive placeholder objects as working buttons. Andrew's name and introduction must have readable HTML equivalents rather than existing only as tiny texture text.

The visible Food Bowl is absent from the new cage. Its education, course, and skill information remains intact for the Home notebook. Do not render a résumé object or add a top navigation bar to the new stage.

### Layout and overview

- Use a single shared world coordinate system: origin at the floor center, +Y up, +X toward the right side of the initial overview, and +Z toward the front of the cage. Units and numeric dimensions remain provisional.
- Keep cage dimensions, area positions, object rest transforms, and occupied floor footprints in a shared layout definition. Consumers must not copy numeric positions or derive world locations from old HTML section rectangles.
- Provide a static initial overview that contains all four landmarks and the central floor with margin from the viewport edges. On phones it is higher and wider relative to the cage, so objects retain context.
- Recalculate framing for resize and orientation changes, including mobile browser viewport changes. Do not distort the cage or move areas to different quadrants to fit a screen.
- Stage framing is the initial/default camera pose. Once `guided-route` owns the camera, the stage provides updated layout/viewport information without resetting the route or fighting it with a second camera writer.
- No orbit, WASD, drag-to-roam, pointer-lock, or other game controls are introduced.

### Day/night and motion

- Provide a native, keyboard-operable day/night button fixed in a screen corner. It has a clear accessible name, visible focus, and an exposed current state. It respects device safe areas and has at least a 44 × 44 CSS pixel target.
- A valid saved `day` or `night` value wins on load. With no valid saved value, follow `prefers-color-scheme`, including changes while the page is open until a manual choice is made. If storage access fails, the control still works for the current session.
- Apply one effective mood to both scene lighting and surrounding HTML. Changing it must not reset the scene, object transforms, or a consumer's camera position.
- Day reads as warm daylight; night reads as a dusky, warmly lit miniature. Keep all four landmarks distinguishable in both. Unlike the older context's provisional night mood, this redesign includes both moods.
- The V1 blockout uses immediate mood changes and no ambient animation. Publish the live reduced-motion preference for consumer modules; changing it does not require a scene remount.
- Do not make the new stage depend on the old `canRenderHerd` policy, which conflates motion preferences with availability of a decorative scene. The future role of a user-selectable Plain Mode remains a question for `content-reveals`; no new Plain Mode control is added here.

### Scene lifecycle and failure behavior

- Use one persistent scene host and at most one live habitat WebGL renderer. Consumer areas and the Herd share it. Do not leave the old decorative Herd canvas running alongside the new stage.
- Render useful HTML before the 3D scene is ready. Import browser-only scene code on the client; server rendering and the static build must not read browser globals.
- Treat successful initialization of the actual renderer as the readiness check. A generic WebGL probe alone is insufficient evidence that the installed renderer can run.
- Handle unsupported rendering, initialization errors, scene-loading errors, and WebGL context loss. An unavailable stage exposes an explicit fallback state and leaves the HTML usable, without an endless loading screen or automatic remount loop.
- For V1, context loss transitions to fallback for the rest of the visit. Reload may retry; automatic recovery and an explicit retry interface are deferred.
- Release owned resources and listeners on teardown. Resize and mood changes must not create additional live renderers. Avoid continuous render work while the document is hidden; a static blockout redraws when its inputs change.
- During this intermediate delivery, keep existing portfolio content available in HTML, including with JavaScript disabled. `content-reveals` owns the final equivalent HTML access and its presentation. The old header and résumé links, if still needed by that temporary HTML, are not elements of the new cage and must be removed at final redesign integration.

## Provider Contracts

These are required semantic contracts. Exact exported symbol names and file placement will be settled in the technical plan; consumers must not depend on internal mesh names, scene-tree searches, or implementation-specific store objects.

```typescript
type HabitatAreaId = 'home' | 'projects' | 'interests' | 'contact';
type Mood = 'day' | 'night';
type WorldPoint = readonly [x: number, y: number, z: number];

type StageStatus =
  | { kind: 'loading' }
  | { kind: 'ready' }
  | {
      kind: 'fallback';
      reason: 'unsupported' | 'initialization-failed' | 'context-lost';
    };
```

| Surface | Input/output and guarantees |
|---|---|
| Scene host | Accepts consumer-owned scene content into the same renderer and coordinate system. Stage owns renderer setup/teardown, lighting, and default framing; consumers own their camera choreography, object interactions, and animal behavior. |
| Layout snapshot | Read-only cage bounds, floor elevation, area ids and anchor positions, object rest transforms, and occupied floor footprints. Coordinates are finite. Floor footprints use the X/Z plane. Snapshots reflect a single consistent layout revision. |
| Object identity | Stable ids derived from existing content ids, namespaced by kind: `project:<id>`, `interest:<id>`, and `experience:<index>` for the current ordered experience entries without ids. Fixed objects use `home:portrait`, `home:notebook`, and `contact:mailbox`; envelope ids use existing contact link ids. Stage maps identities to placement, not copied descriptions or URLs. |
| Area framing anchors | One overview target and a point-of-interest anchor for each area. These describe what to look at, not route timing, scroll lengths, or final cinematic camera poses. |
| Presentation state | Current mood, reduced-motion preference, and viewport dimensions in CSS pixels, available initially and updated when they change. Consumers have one effective mood source; they do not maintain separate storage preferences. |
| Render status | `loading` before initialization; `ready` only after the scene can render; `fallback` on an unrecoverable failure. Failure reasons use the union above. Loading/import/render errors map to `initialization-failed`; do not expose stack traces as visitor-facing content. |

Object-local transforms may change under `content-reveals`, but their recorded rest transforms remain unchanged so objects can be returned. The stage does not open panels, suspend scrolling, or emit click-reaction events; those contracts belong to their provider modules.

Invalid authored layout data or unknown required content bindings must fail validation/test/build with a useful developer error, not silently place an object at the origin. Expected runtime rendering failures use `StageStatus`, preserving HTML access. Missing optional project images use identifiable placeholders rather than failing the stage.

## Tech Stack

Repository baseline from `package.json`, not a dependency upgrade request:

| Concern | Existing declaration |
|---|---|
| Runtime | Node.js 24 (`.nvmrc` and `engines`) |
| Static site | Astro `^7.5.2`, `@astrojs/react` `^7.1.10` |
| Client UI | React and React DOM `^19.3.1` |
| Rendering | Three.js `^0.187.0`, React Three Fiber `^9.8.2`, Drei `^10.7.9` |
| Types and checks | TypeScript `^5.7.3`, Astro Check `^0.9.12`, ESLint `^9.20.0` |
| Tests | Vitest `^5.1.2` |

Use the versions resolved by `package-lock.json`. Retain the current static build and strict TypeScript setup. GSAP belongs to the later guided-route work; this module requires no new runtime dependency.

## Commands

Run from the repository root with Node.js 24:

```sh
npm ci
npm run dev -- --host 127.0.0.1
npm run test
npm run lint
npm run build
npm run preview -- --host 127.0.0.1
git diff --check
```

`npm run test` runs Vitest once. `npm run lint` runs ESLint and `astro check`; it does not auto-fix. `npm run preview` serves a previously built static site. No coverage script or browser test runner is configured; do not claim one exists.

## Project Structure

| Location | Responsibility |
|---|---|
| `src/pages/index.astro` | Existing single-page entry and eventual stage integration. |
| `src/layouts/BaseLayout.astro` | Document shell, metadata, initial preference handling, and current scene mount. |
| `src/components/habitat/` (new) | Stage host, cage blockout, layout contracts, and their focused tests. Exact files are a planning decision. |
| `src/components/herd/` | Existing animal geometry/behavior; reuse suitable geometry for scale references without carrying forward the page-coordinate behavior. |
| `src/components/places/` | Existing readable HTML content retained during the intermediate delivery. |
| `src/data/` | Authored portfolio information and stable content ids. Preserve JSON values. |
| `src/content/schemas.ts`, `src/content.config.ts` | Existing content validation and collections. |
| `src/styles/`, `src/scripts/` | Shared tokens, HTML styling, and existing preference/motion utilities. |
| `src/assets/`, `public/` | Existing images and static files; no detailed asset production in V1. |
| `spec/`, `docs/intent/` | Module specifications, approved capability map, and confirmed intent. |

Unit tests remain colocated as `*.test.ts`. Existing static HTML render support lives in `src/test-support/` and `src/test/`. Do not create a parallel app, backend, or content source.

## Code Style

Follow strict TypeScript, ES modules, single-quoted imports/strings, semicolons, two-space indentation, named helpers, and explicit types at module boundaries. React/Astro components use PascalCase; functions and data fields use camelCase. Keep layout math testable without mounting WebGL. Avoid new `any`, suppression comments, and per-frame React state updates.

Real existing style, from `src/components/herd/lighting.ts`:

```typescript
function intensity(value: string, fallback: number): number {
  const parsed = Number.parseFloat(value);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : fallback;
}
```

Keep defensive parsing at configuration/browser boundaries; internal consumers use typed stage contracts. Separate immutable layout information from mutable animation transforms. Do not modify or delete unrelated behavior while introducing the stage.

## Testing Strategy

- **Unit/contract tests, Vitest:** area quadrants and bounds; connected central clearance; unique object bindings and complete coverage of project/interest/experience ids; finite transforms; placeholder image handling; mood precedence and storage exceptions; render-status transitions; viewport/framing calculations. Test meaningful invariants rather than exact provisional coordinates or mesh snapshots.
- **Integration checks:** successful static build and Astro type checking, readable initial HTML, exactly one live habitat renderer, shared mood updates, and renderer/listener cleanup. Existing tests tied to six Places or the decorative Herd require a documented replacement only when that behavior is intentionally migrated; do not delete them merely to make the suite pass.
- **Browser review:** inspect desktop at 1440 × 900 and 1280 × 800, phone at 390 × 844 and 375 × 667, plus a phone landscape orientation. Check both moods, resize/orientation, a reduced-motion setting, keyboard focus and the corner control, unsupported rendering, and simulated context loss. Check HTML access with JavaScript disabled.
- **Blockout review:** use the running blockout to judge cage scale, landmark recognition, open-floor clearances, and desktop/phone overview composition. Record Andrew's feedback and unresolved measurements. Route pacing remains a later guided-route review and is not claimed as verified here.
- **Coverage expectation:** every provider contract and failure transition above has a relevant automated assertion or explicit browser verification. No repository coverage percentage exists; this spec introduces no arbitrary percentage. Tests, lint/type checks, and build must pass before a commit. Docs-only specification edits require link/content review and `git diff --check`, not an application test run.

## Boundaries

### Always

- Use the approved four-area arrangement and one shared scene; preserve existing content data and metadata.
- Keep meaningful HTML available during loading, failure, and this intermediate delivery.
- Test stage contracts and failure paths, run the required checks before implementation commits, and document blockout review results.
- Keep dimensions provisional until reviewed; update the spec before changing approved behavior or scope.
- Record new scene assets and licensing if any are introduced later.

### Ask First

- Change the capability boundaries, audience, cage layout, or approved object direction.
- Add dependencies, change the static hosting/build architecture, or change CI configuration.
- Modify JSON information or schemas, remove accessible content, or introduce a new user-facing mode.
- Begin detailed asset production before the blockout and guided-route review checkpoints, or treat unreviewed camera measurements as final.

### Never

- Add free-roaming game controls, a top navigation bar to the redesigned experience, a résumé in the cage, or a visible Food Bowl.
- Invent biography, experience, project facts, or external links.
- Make the canvas the only source of personal information, trap keyboard users, or leave visitors at an indefinite loading screen.
- Commit secrets, edit generated/vendor directories, suppress errors to pass checks, or remove failing tests without accounting for the intended behavior change.

## Success Criteria

1. The blockout shows one cage with the four areas in their confirmed quadrants, recognizable area forms, a connected open central floor, and two scale proxies.
2. Each current project, interest, and experience entry has a unique reserved object binding; portrait, notebook, and mailbox positions are present. JSON values remain unchanged and missing project images have identifiable placeholders.
3. At every stated desktop/phone portrait test size, all four landmarks and the central floor fit inside the static overview without stretching the geometry. Landscape/resize keeps a coherent, usable composition. Phone framing is visibly higher/wider than desktop relative to the cage.
4. Both moods are usable. Keyboard and touch can operate the corner control; mood persistence, system preference following, invalid saved values, and blocked storage behave as specified. The scene and HTML share one mood.
5. Reduced motion leaves the static cage visible and publishes the correct preference without creating a second renderer or triggering decorative animation.
6. Unsupported rendering, initialization/loading failure, and context loss produce the declared fallback status and leave existing HTML accessible. JavaScript-disabled HTML still exposes the portfolio information.
7. The stage uses at most one live habitat renderer. Mood/resize changes do not remount it; teardown releases its resources and listeners; the old decorative canvas does not run alongside it.
8. Consumers can obtain the documented layout, anchor, object identity, presentation, and status information without reading mesh internals or HTML section rectangles. Camera handoff permits a consumer to own camera updates without competing stage writes.
9. Relevant automated tests, `npm run test`, `npm run lint`, `npm run build`, and `git diff --check` pass for the implementation. Browser checks and blockout feedback are recorded with unresolved measurements clearly marked.
10. Andrew reviews the rough blockout before any detailed asset pass. Approval of this specification does not count as approval of a blockout that has not yet been built.

## Out of Scope (Deferred)

- **guided-route:** GSAP, scroll distances, camera paths, content-open camera holds, and pace review belong to that module.
- **content-reveals:** project unclip/return animation, readable panels, interest modals, postcard/notebook contents, mailbox/envelope interactions, keyboard object activation, and final HTML fallback presentation belong to that module.
- **living-herd:** expressive final Piggies, wandering, eating, napping, interaction reactions, and navigation around obstacles belong to that module.
- **Detailed stage assets:** fur, modeled bedding, detailed wood/fleece textures, decorative tunnels/ramps, and final material polish wait for blockout and route feedback. Follow-up stage scope requires a reviewed spec update or delta.
- **Performance budgets:** final frame-rate, download, and loading-time thresholds need a representative scene and named test hardware; record observations in blockout review before setting those thresholds in the appropriate later spec. V1 still avoids duplicate renderers and idle continuous rendering.
- **Plain Mode product behavior:** decide alongside final accessible content access; do not silently preserve the old behavior that disables the decorative Herd.
- **Automatic WebGL recovery:** a reload can retry V1; recovery loops and retry UI add lifecycle complexity before the initial scene is proven.
- **Deployment, navigation redesign, and résumé file cleanup:** no publication or deletion of the existing PDF asset in this module. Final removal of old website navigation/résumé links accompanies content integration.

## Open Questions

No unanswered product question blocks a stage plan if the assumptions above are approved. Review should confirm those assumptions, especially static reduced-motion presentation and retention of the existing mood preference behavior.

The following decisions intentionally await evidence rather than guesses:

- After seeing the blockout, are cage proportions, object spacing, proxy scale, and desktop/phone overview angles right?
- After the guided-route blockout, do transitions retain landmarks and give the projects enough steady viewing time? That module owns this review.
- What reference desktop and phone should define later performance budgets?
- Should final accessible content access retain a visitor-controlled Plain Mode, replace it, or expose another presentation? Resolve in `content-reveals` without hiding content.
