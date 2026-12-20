# Guided Route moving blockout - GR12 evidence

## Disposition

**Verification record delivered; route approval pending.**
Automated checks pass.
The required six-size, two-mood production route sampling is recorded, with browser failures and missing coverage below.
This is not approval of framing, pacing, all success criteria, or detailed assets.
Application discoveries require separate focused tasks; no application changes were made here.

- Date: December 19, 2026, America/Los_Angeles (captures extend into December 20 UTC).
- Application commit tested: `097cc2af3a4893d6ef77bdd3c61d8ba016ddfa6d` (supplied GR01–GR11 base).
- Branch: `t3/verify-guided-route-blockout`.
  The commit containing this record changes documentation only.
- Scope: this record, spec status, capability-map status.
  Neither `tasks/plan.md` nor `tasks/todo.md` was edited.
- Skills loaded from their local `SKILL.md`: `task-builder`, `incremental-implementation`, `test-driven-development`, and `git-workflow-and-versioning`.
  The TDD skill explicitly exempts documentation without behavioral impact; no artificial failing test or application fix was added.
- Narrow interpretation: record passes, failures, and unavailable cases; do not turn evidence collection into fixes or treat Andrew's pending judgment as approval.

## Environment and command results

Node `v24.8.0`; npm lockfile installation; local static production output served with `npm run preview -- --host 127.0.0.1 --port 4321`.
Browser: T3 Code preview, Chromium `152.0.7977.169`, Electron `44.10.1`, macOS desktop.
Sizes below are **CSS viewport sizes**, not physical phones.
Captures may have a different raster scale.
No hardware performance budget is established.

| Command | Result on the tested application commit |
| --- | --- |
| `npm ci` | Pass: 580 packages installed. Audit reported four moderate findings; dependency changes are outside GR12. |
| `npm run test` | Pass: 33 files, 588 tests; 5.41 s. Three.js CommonJS deprecation warnings appeared. |
| `npm run lint` | Pass: ESLint and Astro check; 94 files, zero errors/warnings/hints. |
| `npm run build` | Pass: static output, one HTML document; 5.04 s. Vite reported a chunk over 500 kB. |
| `git diff --check` | Pass on the final documentation change before commit. |

The first test/lint/build attempts exited 127 because dependencies were absent (`vitest`, `eslint`, `astro` not found).
Installation resolved that setup condition; all three commands were then run successfully.
No tests were changed, weakened, skipped, or deleted.
Subsequent changes are documentation only, so the same application build remains the subject of the browser evidence.

Both servers started for verification were stopped; the preview browser session was closed.
Screenshots, fixture scripts, and recordings are outside the repository.

## Evidence location and method

Local evidence directory (not a hosted or permanent archive):

`/Users/andrewz/.t3/userdata/browser-artifacts/gr12-097cc2a/`

It contains:

- `matrix.json`: actual progress, camera position/quaternion, mood, canvas identity, overflow, and capture paths for all twelve cases.
- Sixty PNGs named `<width>x<height>-<day|night>-<overview|home|projects|interests|contact>.png`.
- `holds.json`: first hold runs plus settled-dimension camera rechecks.
- `overview-contact-sheet.png`, `home-contact-sheet.png`, `contact-contact-sheet.png`: visual comparisons of every steady stop other than the Project/Interest captures inspected individually.
- `1280x800-night-forward-reverse.mp4`: short scripted scroll traversal for review.
  Its accelerated input is not a comfort or hardware-performance verdict.
- `reduced-motion.png`, `scripts-blocked.png`, `context-loss.png`, `fallback-resume.png`, `route-fault.png`.
- `browser-harness.js` and `production-fixture.mjs`: temporary, external reproduction aids.
  They are not shipped application APIs.

The full route matrix ran once after the final supplied route was assembled.
Each case sampled progress `.04, .14, .25, .35, .525, .705, .805, .895, .97`, then the same points in reverse, using native document `scrollTo`.
Captures cover the five steady stops.
Wheel-style scrolling and native keyboard paging were checked separately; scripted sampling is not proof of physical trackpad, scrollbar dragging, or touch behavior.

Temporary browser evaluation obtained the existing controller through the React host's current state and the existing renderer's camera reference.
Public `controls.hold()` exercised real DOM locks and real ScrollTrigger behavior; it did not replace the document adapter with mocks.
Private access was used only for observation and explicit fault injection.
No second canvas, persistent debug API, or production dialog was added.

Early 180 ms sampling sometimes read the previous camera pose before the browser completed an update.
The matrix was collected with progress polling and animation-frame synchronization instead.
First hold samples immediately following resize also included pending reframing; the affected camera cases were repeated after dimensions settled.
These preliminary readings are retained in `holds.json`, not presented as camera-freeze failures.
One resize attempt reported “The desktop did not draw the page at the new size”; the orientation hold was repeated successfully.
One fault recheck began before route readiness and raised a harness null-reference error; it was discarded and repeated after a spacer existed.

The external fixture serves the same `dist` assets with no caching.
It can delay the HabitatScene response five seconds, return HTTP 503 for ScrollTrigger, or block scripts with CSP.
It also captures warnings/errors and supplies a controllable reduced-motion `MediaQueryList` substitute.
**That substitute tests the presentation boundary, not native OS preference emulation.
CSP script blocking is not a browser JavaScript-disable setting.**
Those native-setting checks remain not checked.

## Production route matrix

P = pass for the stated numeric/sample check; F = failure; NC = not checked.
These entries do not imply that all acceptance criteria pass.
Each row has both Day and Night captures and forward/reverse samples in `matrix.json`.

| CSS viewport | Day / Night sampled route | Maximum forward/reverse camera-position difference | Maximum requested-progress rounding error | Horizontal overflow | Discoverability review |
| --- | --- | --- | --- | --- | --- |
| 1440 × 900 | P / P | 0 / 0 | 0 / 0 | 0 px | Seven Project pictures and ten Interest tokens visible. |
| 1280 × 800 | P / P | 0 / 0 | 0 / 0 | 0 px | Same counts visible; large empty floor at Projects. |
| 390 × 844 | P / P | 0 / 0 | 0.00004740 / 0.00004740 | 0 px | Seven pictures visible but very small; ten tokens visible. |
| 375 × 667 | P / P | 0 / 0 | 0.00007497 / 0.00007497 | 0 px | Same small-picture limitation; ten tokens visible. |
| 667 × 375 | P / P | 0 / 0 | 0.00013334 / 0.00013334 | 0 px | All ten tokens visible at the steady stop; earlier clipping not reproduced. |
| 844 × 390 | P / P | 0 / 0 | 0.00008548 / 0.00008548 | 0 px | All ten tokens visible at the steady stop; earlier clipping not reproduced. |

The canvas DOM node stayed identical across all sampled mood/size changes; each enhanced case had one spacer.
Camera-position differences are in scene units.
Progress rounding here reflects representable document coordinates, **not** hold-release error; the latter is measured independently below.
The largest ordinary sampling rounding error at 667 × 375 exceeds `0.0001`, but unchanged-dimension hold release returned exactly to its saved representable progress.

### Spatial and pacing review

- **Continuity - P for sampled evidence:** overview shows the same four landmarks and central floor; Home retains cage boundaries, Projects retains the back-left structure, Playpen retains the back boundary/floor, and Wheek at Me retains the mailbox and right boundary.
  Reverse samples return identical camera positions.
  There is no sampled replacement scene or camera-target coincidence.
- **Clearance - P for automated envelopes and sampled views; exhaustive visual clearance NC:** pose tests sample the route above object envelopes and retain a landmark/floor during transitions.
  Steady captures show no hideaway-roof penetration or mailbox hidden behind foreground bars.
  Sparse sampling and the short recording cannot certify every occlusion throughout a physical scrolling visit.
- **Stop-object discoverability - partial/F for usable phone Project framing:** seven picture placeholders can be counted, but phone labels are too small for a useful reading target and most of the frame is empty floor.
  Ten Interest tokens can be counted at every steady-stop capture, including both landscape sizes.
  Token selection and content access belong to later delivery.
- **Comfort - NC for Andrew:** no camera roll or temporal catch-up was found in the measured samples.
  That is not a comfort judgment, motion-sickness assessment, or real-phone verdict.
  Andrew must assess the travel height, angle, scale, and pace.
- **Relative Project dwell - P numerically, Andrew pending:** authored steady shares remain overview 8%, Home 10%, Projects 25%, Interests 9%, contact 6%.
  Projects is the longest.
  At 1280 × 800, progress `.41` and `.64` held the exact same pose over 1104 CSS px (document y 2052 → 3156).
  Total route span is provisional, typically six viewport heights on desktop and five below 768 CSS px.
  Whether this feels sufficient is unapproved.

## Holds, viewport changes, and cessation

| Case | Browser result and tolerance | Verdict |
| --- | --- | --- |
| Mid-transition hold at `.35`, all six sizes × both moods | First hold froze logical progress synchronously. Nested hold retained the first point; releasing one twice left the second active. Attempted `scrollTo(0, 9999)` did not advance the camera/progress. Final release: **0 CSS px scroll error, 0 progress error** in every case. Required bounds: ≤1 px and ≤0.0001. | P for scroll/progress |
| Camera while held at settled dimensions | Immediate sample unchanged. Settled rechecks at 1280 × 800, 390 × 844, 375 × 667, 667 × 375: maximum held camera-position difference **0**. No deferred movement after release. | P for measured cases |
| Focus through unchanged-dimension release | Focused Skip habitat tour remained focused during the hold but became `BODY` on final release; the link remained connected in the isolated recheck. This occurred across the first twelve hold runs. | **F**, separate follow-up |
| Nested hold across 375 × 667 → 667 × 375 | Saved `.5250374813`, final `.5250666667`; error **0.00002919**. Document y 1835 → 1068.5, still Projects; same canvas. A prior mid-travel orientation case had error **0.00005838**, still Home. Spacer temporarily absent while held, restored after final release. | P for logical restoration; visible held-pin continuity needs review |
| Mood change while held, 667 × 375 | Night → Day retained `.3501333333`, same camera and canvas; final y restored to 740.5. | P |
| Stop input mid-transition, 1280 × 800 | One 60 px document step advanced `.35` → `.3625`; after two animation frames, 30 more frames had maximum camera-position difference **0**. Separate idle 30-frame sample at `.14` also had difference 0. | P for no measured catch-up; no hardware latency claim |
| Small height resize, 375 × 667 → 375 × 627 | Progress `.3500749625` → `.3500797448`, error **0.00000479**; same canvas. Span changed 3335 → 3135 px, y 1251.5 → 1181.5. | P for logical point; real browser-toolbar churn NC |
| Internal panel and typing during hold | Temporary labelled input accepted “Habitat verification”; inner overflow scrolled to 120 px while document/camera remained held. Removed after checking. | P for synthetic DOM fixture; touch inertia NC |
| Fixed control / gutter | Measured control x shift was 0 px in settled checks. This macOS session had a **0 px scrollbar gutter**. A temporary 2000 px-wide element produced document overflow, but hold still computed zero gutter and no control x shift. | No reproduction here; nonzero-gutter coverage NC |

## Preferences, startup, native navigation, and failures

| Case | New browser evidence | Verdict |
| --- | --- | --- |
| Initial reduced motion | Fixture's reduced-motion input at 375 × 667: visible static overview, existing canvas, zero spacers, reduced-motion controller; ordinary HTML directly below. Hold/release did not create a journey or spacing. | P at simulated boundary; native preference NC |
| Live reduction mid-travel | At 667 × 375, `.3501333333` and camera retained; one spacer → zero, y 740.5 → 84. Focused Skip habitat tour stayed connected/focused in this specific reduction case. | P for measured case; not a general focus pass |
| Live reduction during nested holds | At `.14`, camera and original spacer/lock retained until final release; first release left held; final release removed spacer/lock and retained the static pose. | P at simulated boundary |
| Allow motion while reading HTML | Projects anchor top `0.234375` px and focused Source Link unchanged; no spacer or pullback into the Habitat. Returning to the start later re-armed enhancement. | P at simulated boundary |
| Delayed startup | Five-second HabitatScene response delay at 375 × 667: scrolled to Projects while status was loading. Anchor top remained **−0.0234375 px**, y 2614.5 after ready; zero spacers. Returning to top activated one spacer. | P |
| Restored scroll, no hash | Reload while Projects top was −0.21875 px at y 6216.5. After restored startup: top −0.0234375 px, y 2614.5, zero spacers, ready; anchor difference **0.1953125 px**. No reset to top. | P for this reload; back/forward cache NC |
| Direct HTML hash and Tab | `/#projects` left heading top −0.0234375 px, zero spacers; Tab reached Ember's Source Link without re-entering the route. | P |
| Native wheel-style and paging | At 667 × 375, 210 px browser scroll advanced `.14` → `.252`; PageDown advanced to `.4413333333`. | P; physical wheel/trackpad/scrollbar drag NC |
| Keyboard Skip habitat tour | Focus then Enter changed hash to `#portfolio-content`, focused that stable target, history length 2 → 3, and bypassed the pinned distance (y 911.5 → 2350). | P |
| Scripts blocked | CSP `script-src 'none'` at 375 × 667 and 1280 × 800: no canvas, no spacer; all six HTML Sections reachable, seven Projects, Resume retained, no sideways overflow. Finite empty stage remained (400.1953125 px at 375 × 667). Appearance overrides did not change the unenhanced Day colors. | P for access; **JavaScript-disabled setting NC**, Night/control limitation retained |
| Plain Mode | At 375 × 667, Visitor toggle set Plain Mode; all six Sections traversed without horizontal overflow, seven Projects, ten Interests, three Resume links retained. Final Habitat treatment of Plain Mode is deferred. | P for content retention only |
| Context loss while held | Real `WEBGL_lose_context` call at `.3501333333`: fallback, inactive, no spacer, no fixed-body lock. Old release/new inactive hold harmless; document subsequently scrolled 150 px. Focused Skip habitat tour disappeared, focus became BODY. | P cleanup/access; **F focus** |
| Context loss while reading HTML | 375 × 667: Projects top −0.21875 → −0.0234375 px (**0.1953125 px**); focused HTML Source Link preserved. Spacer removed. | P for this anchor/focus case |
| Blocked ScrollTrigger import | Fixture returned confirmed HTTP 503 for `ScrollTrigger.BOvJxiQg.js`: scene remained static/ready, controller inactive, no tour guide, zero spacers, no body lock. | P for observed cleanup |
| Route-only fault during hold | Temporary throwing camera port made controller inactive and released body lock; static canvas remained. **One spacer still existed at the subsequent 1 s snapshot**, y 1764, despite inactive state. In the first run a later scroll collapsed the span and returned y to 84. Repeated after readiness with the same retained-spacer observation. | **F immediate complete cleanup**; no claim of clean route-only teardown |
| Live unmount during hold | Dispatched Astro's actual `astro:unmount` event on the island (its React renderer handles that event). At 375 × 667 and 1280 × 800: canvas/spacer removed, controller inactive, lock released, stale release harmless; scrolling remained possible. **React threw `NotFoundError: Failed to execute 'removeChild' on 'Node': The node to be removed is not a child of this node.`** | **F console-clean unmount**, access cleanup passed |

Failure injection is deliberate; it does not constitute coverage of every loading race.
Listener disposal/inert callbacks are also tested automatically; no complete browser listener inventory was measured.
No real-device, touch, inertia, notch/safe-area, virtual keyboard, or cross-browser claim is made.

### Console results

Normal instrumented production startup emitted `THREE.Clock: This module has been deprecated. Please use THREE.Timer instead.`
No additional captured normal-path application errors/rejections appeared in that session.
The original matrix preview snapshots bounded diagnostics and omitted one console entry, so their empty returned arrays are **not** evidence of a completely clean console.

Forced context loss added `THREE.WebGLRenderer: WEBGL_lose_context extension not supported.` during teardown.
The call itself did lose the context and produced fallback.
The blocked import is a confirmed HTTP 503 resource failure, even though the fixture's console wrapper captured no application rejection.
CSP blocking intentionally causes script-policy diagnostics.
Live unmount generated the `NotFoundError` above twice; the detailed stack began at `client.BkvBnUF6.js:8:106764`, through React removal calls.
That error is unresolved, not dismissed as an expected failure diagnostic.

## Queued findings and reproducible follow-ups

No finding below was fixed by this documentation delivery.

1. **Phone Project framing - reproduced/F:** use 375 × 667 or 390 × 844, either mood, progress `.525`.
   Seven pictures occupy a small strip while most of the frame is empty floor.
   See the named Project PNGs.
   Separate framing task; no detailed assets as a workaround.
2. **Landscape Interest clipping - not reproduced in these steady captures:** use `.805` at 667 × 375 and 844 × 390 in either mood; all ten tokens visible.
   Keep the earlier queued finding pending comparison with Andrew's exact prior framing/input conditions; no fix is claimed.
3. **Fixed mood control over HTML - reproduced/F:** initial reduced-motion capture shows it covering the phone Hero text; context-loss capture also overlaps HTML text.
   At the measured contact Resume position, its rectangle did **not** overlap the Resume rectangle (0 px² intersection); the queued Resume variant remains unresolved, not certified absent in all states.
   Script-blocked controls are inert and remain Day even with a Night appearance override.
4. **Scrollbar-width control shift - not reproduced, NC for nonzero gutter:** this desktop uses an overlay scrollbar with zero gutter.
   Repeat on a browser with a persistent-width scrollbar, acquiring a hold mid-travel while observing the fixed control before/during/after acquisition.
5. **Gutter with horizontal overflow - not reproduced for this fixture:** add an absolute 2000 px-wide element, then hold.
   Measured root client width 375, scroll width 2000; control x stayed 257.7578125 and lock used zero gutter.
   Remove the element after testing.
   Nonzero gutter plus overflow and actual horizontal restoration remain NC.
6. **Initial cue below fold - reproduced/F:** 1280 × 800 at document top: cue top **826.6015625**, bottom **867**; viewport bottom 800.
   The cue becomes visible after entering the pinned span.
   Separate presentation task.
7. **Focus on final hold release - new F:** focus Skip habitat tour, acquire two public holds, release first twice, release final.
   Focus becomes BODY even though the link remains connected in the isolated case.
   Preserve this separately from future panel focus ownership.
8. **Failure focus limitation - confirmed F:** the prior GR11 narrative called focus preserved, but its observed disappearing focused Skip habitat tour and BODY active element are a limitation.
   The new held context-loss run reproduces that outcome.
   Stable HTML Source Link focus in a different case does not repair it.
9. **Live unmount removal error - new F:** after guided activation and hold, dispatch `astro:unmount` on the island.
   Both measured sizes produced the React `removeChild` error while releasing access.
   Focused teardown task required.
10. **Route-only fault retained spacer - new F:** acquire hold at `.35`, attach a temporary camera port whose `apply` throws.
    Record inactive mode, body unlocked, and one remaining spacer after 1 s before another scroll.
    A focused failure-cleanup task must establish immediate spacing removal and reading position.

## Spec success criteria and completion record

| Spec criterion | Status | Evidence / remaining gate |
| --- | --- | --- |
| 1: ordered reversible tour, one canvas, exit | P for scripted route and keyboard exit; NC physical scrollbar/touch | Twelve matrix cases and native navigation checks. |
| 2: steady stops, longest Projects, cessation, clearance | P automated/sample mechanics; NC exhaustive visual clearance and comfort | Route tests, 30-frame samples, dwell measurement; Andrew review pending. |
| 3: continuity and discoverable usable framing | **F / partial** | Small phone Project targets; landscape clipping not reproduced; no final touch-target approval. |
| 4: resize/mood continuity | P for measured cases; NC real toolbar/safe-area behavior | Same canvas, logical restoration errors above. |
| 5: holds and exact restore/disposal | P numeric restoration; **F focus**, unmount limitation | All twelve unchanged-dimension restorations exact; nested orientation retained stop. |
| 6: reduced-motion alternative/context | P at simulated boundary; **NC native setting**, focus caveats | Visible static stage, deferred held-flow change, no HTML pullback. |
| 7: startup/native navigation/HTML | P for measured checks; NC physical inputs and back/forward cache | Delayed response, reload, hash, Tab, Enter. |
| 8: failure/unmount/JavaScript-off access | **F / partial; NC actual JavaScript-disable setting** | Access cleanup generally passes; retained route-fault spacer, focus loss, unmount error remain. |
| 9: recorded evidence and Andrew review | Evidence recorded; **Andrew pending**, missing hardware explicit | This report and external assets. Module not fully approved. |

- [x] GR12 verification/documentation delivery recorded on the supplied application commit.
- [x] Required test, lint, production build, and final whitespace results recorded.
- [x] Six viewport sizes × Day/Night sampled once; changed/failed harness cases repeated as described.
- [x] Earlier proof distinguished from new evidence; queued findings remain explicit.
- [ ] Native JavaScript-disable and reduced-motion setting coverage completed.
- [ ] Real-device/touch and nonzero-scrollbar-gutter coverage completed.
- [ ] Focus, route-only failure spacing, and live-unmount findings resolved in focused tasks.
- [ ] Andrew approves spatial continuity, clearance, phone framing, comfort, discoverability, and Project dwell.
- [ ] Route approved for detailed assets or the next capability.
  **Not authorized by this record.**

Earlier GR09 proof did not establish real holds, nested/resized restoration, cessation, focus, canvas identity, or the full mood/size matrix.
Earlier GR10 stopped without a browser verdict.
Earlier GR11 covered several forced failures but lacked live unmount and real hardware evidence; its reported approximately 0.2 px phone HTML-anchor change is consistent with the new 0.1953125 px measurement.
Those earlier summaries are context supplied for this task, not independent new measurements or blanket passes carried into this record.
