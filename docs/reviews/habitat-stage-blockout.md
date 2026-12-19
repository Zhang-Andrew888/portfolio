# Habitat Stage V1: Blockout Verification

Status: Verification evidence recorded on December 18, 2026, for Andrew's blockout review.
Andrew's blockout approval is **pending**.
Nothing in this document approves the blockout, the guided route, or detailed assets.

Source: [spec](../../spec/SPEC-habitat-stage.md) · [plan](../../tasks/plan.md) · [tasks](../../tasks/todo.md) (T12)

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

Method: `npm run preview` of the production build, driven in the T3 Code preview browser (Chromium-based) at a device pixel ratio of 2.
Only Chromium on one machine was used.
WebGL rendered on this machine's GPU.
No other browser, device, or GPU was tried.
The preview tool cannot emulate `prefers-reduced-motion`, so that row is marked not checked.

### Matrix

Every row was loaded fresh, or resized on the same loaded page, with the stage reaching `ready` and exactly one `<canvas>` present.
Horizontal scroll was absent at every size.
The measurements are CSS pixels.

| Viewport | Stage region (w × h) | Night | Day | Notes |
|---|---|---|---|---|
| 1440 × 900 | 1344 × 540 | Screenshot reviewed | Screenshot reviewed | All four landmarks, both proxies, and the central floor sit well inside the region. |
| 1280 × 800 | 1184 × 480 | Screenshot reviewed | State checked only | Same composition as 1440. |
| 390 × 844 | 358 × 506 | Screenshot reviewed | State checked only | Cage fills about 86% of the region width and about 42% of its height. |
| 375 × 667 | 343 × 400 | Screenshot reviewed | Screenshot reviewed | Nearest cage edge is about 20 CSS px from the region edge on the left and about 27 on the right. Cage fills about 86% of the width and about 50% of the height. |
| 667 × 375 (phone landscape) | 635 × 288 | Screenshot reviewed | State checked only | Cage fills about 74% of the width and about 86% of the height. The corner button overlaps the cage's front-right corner (see finding 3). |
| 844 × 390 (phone landscape) | 748 × 288 | State checked only | State checked only | Ready, one canvas, no horizontal scroll. |

Cage proportions above are estimated from screenshots, not measured from projected scene bounds.
"State checked only" means the page reported `ready`, one canvas, and no horizontal scroll, and the screenshot was not inspected.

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
| Keyboard | Tab order is skip link, five navigation links, Resume, "Skip the hay", then Night. Nothing inside the stage takes focus. The canvas is `aria-hidden` with `tabindex -1`. |
| Context loss | `WEBGL_lose_context.loseContext()` moved the stage to `fallback` with reason `context-lost`, removed the canvas, showed the declared message, and left all HTML in place. It stayed in fallback with no retry or remount. |
| Unsupported rendering | A copy of the build whose `HTMLCanvasElement.getContext` returned null reached `fallback` with reason `unsupported`. HTML intact. |
| Scene loading failure | A copy of the build with the scene chunk deleted reached `fallback` with reason `initialization-failed`. HTML intact. |
| JavaScript disabled | Not tested in a browser with scripting off. The built HTML was inspected instead: 0 canvases, one `h1`, The Hutch, The Nest and The Hay Loft present, the Mavuno placeholder present, and a `<noscript>` rule that hides the stage. A copy of the build with all scripts removed (scripting still on) showed 5 navigation links, 7 Project articles, and the Sections The Nest, The Hay Loft, The Food Bowl, The Playpen and Wheek at Me. |
| Console | Empty in the ready-state snapshots. The entries logged by the forced context loss and the forced failures were not inspected. |
| Content and metadata | Title, description and Open Graph tags are unchanged. Resume links in the header and The Hutch are still present. No Food Bowl or Resume object appears inside the cage. |

### Not checked

- **Live reduced motion.**
  The stage published `data-stage-reduced-motion="false"` and nothing else was observed.
  The preference controller and presentation hook have Vitest coverage, but a real browser toggle was not exercised, and neither was the static cage staying visible under it.
- **Blocked storage at page load.**
  Only storage failing after load was exercised in a browser.
  Load-time failure and invalid saved values are covered only by `habitat-presentation.test.ts`.
- **Real JavaScript-off browser behavior.**
  See the JavaScript row above.
- **Touch input, safe-area insets, and the mobile browser toolbar changing the visual viewport.**
  Resizing was done with a freeform window size only.
- **Other browsers, other GPUs, and performance.**
  No frame-rate, download, or loading-time measurement was made.
  Performance budgets remain deferred, as the spec says.
- **Day screenshots at 1280 × 800, 390 × 844 and both landscape sizes.**
  Only state was checked there.

## Findings

These are not fixed in T12, which only verifies.
Each is a candidate for a focused follow-up task.

1. **The fallback leaves a large blank box.**
   After context loss or a forced failure, the stage region keeps its full height (540 px at 1440, 400 to 506 px on phones) with only a one-line message at the bottom.
   The HTML is usable, but a blank frame pushes The Hutch down.
   Suggested follow-up: collapse the region to the message height in fallback.
2. **Without JavaScript, the corner Night button is visible but does nothing.**
   The script-stripped copy still rendered the button.
   The header's "Skip the hay" button has the same property in the built markup, and the stage's own `<noscript>` rule does not cover either button.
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
