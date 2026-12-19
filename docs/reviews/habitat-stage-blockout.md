# Habitat Stage V1: Blockout Verification

Status: Verification evidence recorded on December 18, 2026, for Andrew's blockout review.
Andrew's blockout approval is **pending**.
Nothing in this document approves the blockout, the guided route, or detailed assets.

Source: [Habitat Stage spec](../../spec/SPEC-habitat-stage.md). This report records the completed stage verification task T12.
The user subsequently confirmed stage implementation/review complete and instructed removal of its old plan/task files. The default task paths now belong to guided-route; they are not sources for this stage report. The original stage planning records remain in Git history at commit `a8fa3d70c94d6cb8c5da81306550667441e149c5`.

## How to review the blockout

```sh
npm ci
npm run build
npm run preview -- --host 127.0.0.1
```

Open the printed address.
The Habitat Stage is the framed region above The Hutch.
Use the corner button for Day and Night.
Resize the window to see desktop and phone framing.

## Automated checks

All run on the T11 head, from the repository root with Node.js 24.8.0.

| Check | Result |
|---|---|
| `npm run test` | 27 test files, 350 tests, all passed. |
| `npm run lint` | ESLint clean. `astro check` reported 0 errors, 0 warnings, 0 hints across 80 files. |
| `npm run build` | Completed, 1 page built. |
| `git diff --check` | Clean. |

No test was skipped, weakened, or deleted for this verification.

## Intentional replacement of old scene assertions

These replacements happened in earlier layers and are recorded here so a reviewer can find them.

- `src/herd.test.ts` was changed in T02 and T03.
  The Herd island, its empty hidden area inside The Hutch, and its "draws no Herd canvas" assertions were replaced by assertions for the single Habitat Stage island: one labelled region before the first Section with no heading of its own, no server-rendered canvas and no old Herd layer, a `<noscript>` rule that hides the region, and the island loading once the browser is idle.
  Assertions that the skip link, header, and Resume link stay in the HTML were added.
- `src/mood.test.ts` was changed in T10.
  The obsolete "mood button lives in the page header" assertion became "the only Night button, outside the header, before the main content".
  An assertion was added that the header no longer has its own mood listener.
- No content, JSON, or metadata test was changed.
  Title, description, and Open Graph tags are unchanged in the built HTML.

## Browser verification

Method: `npm run preview` of the production build, driven by two Chromium-based tools on one machine.
The T3 Code preview browser (device pixel ratio 2) was used for the first pass: Night screenshots, resizing, the corner control, keyboard order, and the forced failures.
Playwright 1.61.1 with the locally installed Chromium 1243 was used for the second pass: live and at-load reduced motion, a real JavaScript-off context, storage that throws before the page loads, invalid saved values, and Day screenshots at every size.
The Playwright runs used software (SwiftShader) WebGL, so they show that the scene renders and that state is correct, not GPU performance.
No other browser or device was tried.

### Matrix

Every row was loaded fresh, or resized on the same loaded page, with the stage reaching `ready` and exactly one `<canvas>` present.
Horizontal scroll was absent at every size.
The measurements are CSS pixels.

| Viewport | Stage region (w × h) | Night | Day | Notes |
|---|---|---|---|---|
| 1440 × 900 | 1344 × 540 | Screenshot reviewed | Screenshot reviewed | All four landmarks, both proxies, and the central floor sit well inside the region. |
| 1280 × 800 | 1184 × 480 | Screenshot reviewed | Screenshot reviewed | Same composition as 1440. In Day the four landmarks stay distinguishable: the hideaway and portrait wall are the darkest browns, the fleece mat is green, the loft pictures are pale cards, and the central floor is a lighter tan than the area floors. The pale proxy has lower contrast against the bedding than the brown proxy, but its outline reads. |
| 390 × 844 | 358 × 506 | Screenshot reviewed | Screenshot reviewed | Cage fills about 86% of the region width and about 42% of its height. Day framing matches Night, with the cage centered and clear of the region edges. The Hutch's heading, Place name and introduction are dark on a light tint and readable below the stage. |
| 375 × 667 | 343 × 400 | Screenshot reviewed | Screenshot reviewed | Nearest cage edge is about 20 CSS px from the region edge on the left and about 27 on the right. Cage fills about 86% of the width and about 50% of the height. |
| 667 × 375 (phone landscape) | 635 × 288 | Screenshot reviewed | Screenshot reviewed | Cage fills about 74% of the width and about 86% of the height. The corner button overlaps the cage's front-right corner in both moods (see finding 3). Day text and controls are readable. |
| 844 × 390 (phone landscape) | 748 × 288 | State checked only | Screenshot reviewed | Cage is centered with clear margin on all sides, and the full desktop-style header fits. The corner button sits at the region's lower-right edge and does not cover the cage. Night was checked by state only at this size. |

Cage proportions above are estimated from screenshots, not measured from projected scene bounds.
"State checked only" means the page reported `ready`, one canvas, and no horizontal scroll, and the screenshot was not inspected.
The Day screenshots at 1280 × 800, 390 × 844, 667 × 375 and 844 × 390 were taken with Playwright and inspected.
Their stage regions measured the same as the Night rows above, and none logged a page error.

The phone composition is higher and wider relative to the cage than the desktop composition, as the spec requires.

### Behavior checks

| Check | Result |
|---|---|
| Renderer identity across resize and orientation | The same `<canvas>` element survived 1440 → 1280 → 390 → 375 → 667 landscape, 844 landscape, and back to 1280. No second canvas appeared. |
| Renderer identity across a mood change | The same canvas element survived a Night to Day click. |
| Corner control | Exactly one Night button. 101 × 44 CSS px, which meets the 44 px minimum on both axes. Visible 3 px focus outline. `aria-pressed` exposes the state. Safe-area insets were not exercised. |
| Click | Night to Day updated the page and the stage together (`data-mood` and `data-stage-mood`) and saved `habitat-mood=day`. |
| Saved choice on reload | Reload with `day` saved came up Day with the stage `ready`. |
| System preference | With no saved value, switching the system color scheme to light and back to dark changed the page and stage mood each time, with no remount. |
| Manual choice vs system | After a manual choice, a later system change did not override it. |
| Blocked storage at runtime | After making `localStorage` throw, clicking the button still switched the page and stage mood for the session, with the same canvas. |
| Blocked storage at page load | With `localStorage` and `sessionStorage` throwing before any page script ran, the page loaded with the stage `ready` and one canvas, and no page error or console error. It followed the system (Night), the button reported `aria-pressed="true"`, a click switched page and stage to Day on the same canvas, and a later system change to light kept Day. |
| Invalid saved value | With `habitat-mood` set to `purple` before load, the page and stage followed the system: Night under a dark system and Day under a light one. |
| Live reduced motion | On a loaded page at 1280 × 800, `emulateMedia({ reducedMotion: 'reduce' })` flipped `data-stage-reduced-motion` from `false` to `true`, and switching back flipped it to `false`. The stage stayed `ready`, the canvas stayed the same element (one canvas throughout), the mood did not change, and no page error was logged. The cage stayed fully visible in a screenshot taken while reduced motion was on. Loading with reduced motion already on gave `true`, `ready`, and the cage visible. No animation exists in V1 to remove, so what was observed is the preference publishing and the static cage staying. |
| Keyboard | Tab order is skip link, five navigation links, Resume, "Skip the hay", then Night. Nothing inside the stage takes focus. The canvas is `aria-hidden` with `tabindex -1`. |
| Context loss | `WEBGL_lose_context.loseContext()` moved the stage to `fallback` with reason `context-lost`, removed the canvas, showed the declared message, and left all HTML in place. It stayed in fallback with no retry or remount. |
| Unsupported rendering | A copy of the build whose `HTMLCanvasElement.getContext` returned null reached `fallback` with reason `unsupported`. HTML intact. |
| Scene loading failure | A copy of the build with the scene chunk deleted reached `fallback` with reason `initialization-failed`. HTML intact. |
| JavaScript disabled | A Playwright context with `javaScriptEnabled: false` loaded the production page with the stage hidden (the `<noscript>` rule applied), 0 canvases, the `h1` "Andrew Zhang", 5 navigation links, 3 Resume links, 7 Project articles, and the Sections The Nest, The Hay Loft, The Food Bowl, The Playpen and Wheek at Me. The built HTML also contains 0 canvases and the Mavuno placeholder. The corner Night button and the header's "Skip the hay" button were both still visible (see finding 2). |
| Console | Empty in the ready-state snapshots. The entries logged by the forced context loss and the forced failures were not inspected. |
| Content and metadata | Title, description and Open Graph tags are unchanged. Resume links in the header and The Hutch are still present. No Food Bowl or Resume object appears inside the cage. |

### Not checked

- **Touch input, safe-area insets, and the mobile browser toolbar changing the visual viewport.**
  Resizing was done with freeform window sizes only.
- **Other browsers, other GPUs, and performance.**
  No frame-rate, download, or loading-time measurement was made.
  Performance budgets remain deferred, as the spec says.
- **Night at 844 × 390.**
  Checked by state only.
- **Console output during the forced failures.**
  The entries logged by the context loss and the forced failures were not inspected.
- **Reduced motion with animation.**
  V1 has no ambient animation, so only the published preference and the visible static cage could be observed.

## Findings

These are not fixed in T12, which only verifies.
Each is a candidate for a focused follow-up task.

1. **The fallback leaves a large blank box.**
   After context loss or a forced failure, the stage region keeps its full height (540 px at 1440, 400 to 506 px on phones) with only a one-line message at the bottom.
   The HTML is usable, but a blank frame pushes The Hutch down.
   Suggested follow-up: collapse the region to the message height in fallback.
2. **Without JavaScript, the corner Night button is visible but does nothing.**
   Confirmed in a real JavaScript-off browser context: the Night button and the header's "Skip the hay" button were both visible.
   The stage's own `<noscript>` rule hides the stage but does not cover either button.
   Suggested follow-up: hide both until their scripts run, or confirm the old header behavior is accepted until final integration.
3. **Phone landscape overlap.**
   At 667 × 375 the fixed corner button covers the cage's front-right corner.
   The mailbox itself stays visible.
   It is inherent to a fixed corner control over a full-screen stage and clears on scroll, so it is recorded for Andrew's judgment rather than as a defect.
4. **Phone portrait leaves a lot of empty stage.**
   The cage is width-limited on phones, so it fills only about 42% to 50% of the region height.
   This is a composition question for Andrew, not a failure of the "fits with margin" criterion.
5. **The corner button reads "Night" in both moods.**
   Its state is exposed through `aria-pressed`, which is the existing design, so it is not a defect.
   Andrew may prefer a label that changes.

No failure needed a fix during this verification.

## Remaining provisional measurements

All numeric positions, cage dimensions, camera height and angle, and framing margins remain provisional until Andrew reviews them.
The percentages above come from screenshots and are not a specification.
No performance threshold has been set.
The reference desktop and phone for later performance budgets are still undecided.

## Questions for Andrew

- Are the cage proportions, object spacing, and the scale of the two guinea pig proxies right?
- Do the desktop and phone overview angles show the four landmarks well enough, and is the empty space on phones acceptable?
- In Day, is the pale proxy readable enough against the bedding?
- Should findings 1 and 2 become follow-up tasks before guided-route work starts?

## Review state

- [ ] Andrew has reviewed cage proportions, spacing, proxy scale, and desktop and phone overview composition.
- [ ] Requested blockout changes are resolved or explicitly deferred by Andrew.
- [ ] Blockout approval is recorded by Andrew, separate from specification, plan, and task approvals.

Route pacing and detailed assets remain deferred.
