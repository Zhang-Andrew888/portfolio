# Cage Prop and Herd visual review

Captured December 26, 2026 from the static production build based on `94975ed`.
Visual approval by Andrew is pending.
This review is separate from spec, plan and task approvals.

## Reproduce

```sh
REVIEW_SHOTS=1 npm run test:e2e -- e2e/journey/screenshots.spec.ts
```

The capture tests run only with `REVIEW_SHOTS=1` and exclude the WebGL-disabled configuration.
Chromium uses software WebGL at 1280x800 and 375x812, saving full-viewport PNGs at one image pixel per CSS pixel.
Each capture has an isolated browser context and shows the actual Cage Prop or Herd, not a substitute.
Neutral captures use reduced motion, with each Cage Prop already shown and both Piggies still.
Mid-motion captures allow motion, wait for the pop-up or Herd arrival to finish, and advance the browser clock before holding the frame for capture.
The approximate capture times after the first stage draw are 1.75 seconds for Home, 0.75 seconds for The Hay Loft, 2 seconds for The Playpen, 5.85 seconds for the mailbox flag wiggle and 4 seconds for the lingering Herd.
The clock controls timers and animation frames together, following [Playwright's clock guidance](https://playwright.dev/docs/clock).

The tests require each whole Prop Slot or Cage Floor to be in view, a nonempty drawn box contained within it, no sideways scrolling, no console errors and PNG dimensions matching the viewport.
The drawn box describes the rendered viewport, not the Cage Prop's silhouette.
The visual inspection below checks the silhouette and its margin; these images are review evidence, not GPU-sensitive pixel baselines.

The approved shared spec uses Day only, so no Night captures apply.
Plain Mode hides the Cage Props and Herd, so it is not used for these captures.
Existing placeholder Contributions and Excerpts remain unchanged.

## Home: hidey house

The complete pitched roof, walls and arched doorway are inside the Prop Slot at both sizes, in the neutral pose and during the bob.
Nothing is clipped or overlaps content.

| Viewport | Neutral, reduced motion | Mid-motion |
| --- | --- | --- |
| 1280x800 | ![Home hidey house, neutral, 1280x800](cage-props/home-1280x800-neutral.png) | ![Home hidey house, bobbing, 1280x800](cage-props/home-1280x800-mid-motion.png) |
| 375x812 | ![Home hidey house, neutral, 375x812](cage-props/home-375x812-neutral.png) | ![Home hidey house, bobbing, 375x812](cage-props/home-375x812-mid-motion.png) |

## The Hay Loft: hay rack and ladder

The complete rack, top hay strands and leaning ladder are inside the Prop Slot at both sizes, with the hay still and swaying.
Nothing is clipped or overlaps the Projects.

| Viewport | Neutral, reduced motion | Mid-motion |
| --- | --- | --- |
| 1280x800 | ![The Hay Loft hay rack and ladder, neutral, 1280x800](cage-props/projects-1280x800-neutral.png) | ![The Hay Loft hay rack and ladder, hay swaying, 1280x800](cage-props/projects-1280x800-mid-motion.png) |
| 375x812 | ![The Hay Loft hay rack and ladder, neutral, 375x812](cage-props/projects-375x812-neutral.png) | ![The Hay Loft hay rack and ladder, hay swaying, 375x812](cage-props/projects-375x812-mid-motion.png) |

## The Playpen: tunnel and woven ball

The complete fabric tunnel and woven ball are inside the Prop Slot at both sizes, with the ball resting and rolling toward the tunnel.
Nothing is clipped or overlaps the Interests.
The Cage Prop is particularly small at phone width; its scale remains a visual decision for Andrew.

| Viewport | Neutral, reduced motion | Mid-motion |
| --- | --- | --- |
| 1280x800 | ![The Playpen tunnel and ball, neutral, 1280x800](cage-props/interests-1280x800-neutral.png) | ![The Playpen tunnel and ball, ball rolling, 1280x800](cage-props/interests-1280x800-mid-motion.png) |
| 375x812 | ![The Playpen tunnel and ball, neutral, 375x812](cage-props/interests-375x812-neutral.png) | ![The Playpen tunnel and ball, ball rolling, 375x812](cage-props/interests-375x812-mid-motion.png) |

## Wheek at Me: mailbox

The complete mailbox, post and flag are inside the Prop Slot at both sizes, with the flag down and during its wiggle.
Nothing is clipped or overlaps the contact links.
The flag's movement is subtle at phone width.

| Viewport | Neutral, reduced motion | Mid-motion |
| --- | --- | --- |
| 1280x800 | ![Wheek at Me mailbox, flag down, 1280x800](cage-props/contact-1280x800-neutral.png) | ![Wheek at Me mailbox, flag wiggling, 1280x800](cage-props/contact-1280x800-mid-motion.png) |
| 375x812 | ![Wheek at Me mailbox, flag down, 375x812](cage-props/contact-375x812-neutral.png) | ![Wheek at Me mailbox, flag wiggling, 375x812](cage-props/contact-375x812-mid-motion.png) |

## Cage Floor: Herd

Both Piggies are fully visible inside the Cage Floor at both sizes, still under reduced motion and lingering after arrival with motion allowed.
Their ears, noses and feet remain visible with margin.
Neither Piggie is clipped or covers content or contact links.
These dedicated captures show the whole Cage Floor even when another capture is centered on a Prop Slot.

| Viewport | Neutral, reduced motion | Mid-motion |
| --- | --- | --- |
| 1280x800 | ![Herd on the Cage Floor, still, 1280x800](cage-props/herd-1280x800-neutral.png) | ![Herd on the Cage Floor, lingering with motion, 1280x800](cage-props/herd-1280x800-mid-motion.png) |
| 375x812 | ![Herd on the Cage Floor, still, 375x812](cage-props/herd-375x812-neutral.png) | ![Herd on the Cage Floor, lingering with motion, 375x812](cage-props/herd-375x812-mid-motion.png) |

## Andrew's visual approval

All items intentionally remain unchecked for Andrew.
Passing automated checks and the containment inspection above do not grant visual approval or alter spec, plan or task approvals.

- [ ] Andrew approves the Home hidey house at both sizes and in both poses.
- [ ] Andrew approves The Hay Loft hay rack, hay and ladder at both sizes and in both poses.
- [ ] Andrew approves The Playpen tunnel and woven ball, including phone scale, at both sizes and in both poses.
- [ ] Andrew approves the Wheek at Me mailbox and flag at both sizes and in both poses.
- [ ] Andrew approves both Piggies and the Cage Floor composition at both sizes, still and mid-motion.
- [ ] Andrew confirms that all four Cage Props and the Herd have sufficient margin with nothing clipped or covering content.
- [ ] Andrew records visual approval here separately from spec, plan and task approvals.
