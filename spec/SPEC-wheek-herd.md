# Spec: wheek-herd

Status: Implemented on December 26, 2026. Approved by the user on December 19, 2026 (Gate 1). Criterion 8 remains incomplete: `herd.json` matches `main`, but `settleSpot`, `stage` and their tests remain; removing them is outside I4's allowed files.

- Depends on: `section-stage` (Herd contract), `scroll-sections` (Cage Floor markup)
- Consumers: none
- Shared rules: [SPEC-shared.md](SPEC-shared.md)

## Objective

Let the Herd, Andrew's two Piggies, live quietly on the Cage Floor at the bottom of Wheek at Me.
They arrive the first time a Visitor reaches the end of the page and then linger in the background: wandering, munching and napping.
They add personality without competing with the contact links.

## Behavior

### Placement and look

- Both Piggies from `herd.json` are drawn in the Cage Floor view and nowhere else. The JSON stays unchanged.
- The Cage Floor is a full-width band below the contact icons at every width (see [SPEC-scroll-sections.md](SPEC-scroll-sections.md)). On phones, that puts the Herd below the contact icons.
- **Background feel:** the camera sits farther back than for the Cage Props. Each Piggie's body is about 35% of the floor's height, with slightly softer contrast from the shared daylight. A thin bedding strip in the shared palette gives them something to stand on.
- No Piggie names or other text are shown. The Herd is decoration and stays hidden from screen readers.

### Arrival

- The first time Wheek at Me comes into view (by the rule in [SPEC-section-stage.md](SPEC-section-stage.md)), the two Piggies trot in over about 1.5 seconds. One comes from the left edge and the other from the right, each to its own resting spot inside the floor.
- Later times in the same visit, they are already on the floor and keep lingering.
- A reload starts a new visit.

### Lingering

The Herd loops through calm behaviors while Wheek at Me is in view:

- **Wander:** walk slowly to a new random spot inside the floor, facing the direction of travel.
- **Munch:** stop and dip the head a few times, as if eating hay.
- **Nap:** settle lower, close the eyes and breathe more slowly for a while.
- **Idle:** the existing breathing and ear twitches from `idle.ts`.

Rules for every behavior:

- Each pause between moves lasts 3 to 8 seconds.
- The two Piggies choose behaviors on their own, so they rarely do the same thing at once.
- Piggies always stay fully inside the Cage Floor box and never overlap each other.
- While Wheek at Me is out of view, the Herd pauses and the stage draws nothing for it.
- When Wheek at Me comes back into view, they pick up from where they paused.
- Behavior is a pure function of time, seed and floor size, in `.ts` files with no browser globals. A given seed and time always give the same positions and poses.
- The behavior adapts to the floor's size. On an abrupt floor shrink, containment wins: both Piggies must end inside the new floor. If that requires a jump larger than one frame of walking, that jump is allowed. Gradual resizes still keep movement within one frame of walking when containment allows it.

### Reduced motion and Plain Mode

- With reduced motion, both Piggies are drawn still from the first time Wheek at Me is in view. They stand awake at their resting spots, with no arrival, no wandering and no breathing.
- With Plain Mode, the Cage Floor is collapsed and the Herd is not drawn, which `section-stage` and `scroll-sections` handle.

### State reported

The Cage Floor's `data-herd-state` is one of these:

- `away`: before the first arrival.
- `arriving`
- `lingering`
- `paused`: out of view after arriving.
- `still`: reduced motion.

`herdState` may take visit history, such as `hasPaused`, in addition to `motion`, `inView`, `arrivedAt` and `now`. Those four fields cannot tell a first arrival from a return after an interrupted arrival. Returning during an interrupted arrival reports `lingering`, with no second arrival.

### Code retirement

- The code that made the Herd follow the Visitor down the page is deleted with its tests: `trajectory`, `settleSpot`, `retarget`, `stage`, `HerdLayer`, `HerdScene`, `canRenderHerd` and `useMotionAllowed`.
- `detectWebGL` moves to `section-stage` first.
- `Piggie`, `coat` and `idle` are kept and updated:
  - The Night parameters are removed.
  - Munch and nap poses are added.
  - The trajectory props are replaced by the new behavior.

## Success criteria

1. On the page, the Herd is drawn only in the Cage Floor view. No Piggie geometry exists in any Prop Slot view.
2. At 1280x800 and 375x812, scrolling to Wheek at Me for the first time moves `data-herd-state` from `away` through `arriving` to `lingering` within 2 seconds.
3. At 375x812, the Cage Floor's top is below the bottom of the last contact link.
4. Leaving Wheek at Me sets `paused` and stops Herd frames. Returning sets `lingering` again with no new arrival. Returning during an interrupted arrival reports `lingering`, with no second arrival. The state function may take visit history, such as `hasPaused`, because the four fields `motion`, `inView`, `arrivedAt` and `now` cannot distinguish those cases.
5. Unit tests prove the following for 10 minutes of simulated time, across many seeds and floor sizes from 320px to 1920px wide:
   - Both Piggies stay inside the floor box.
   - They never overlap.
   - Every pause is between 3 and 8 seconds.
   - Motion is continuous, with no jump larger than one frame's walk.
6. Resizing the floor mid-walk keeps both Piggies inside the new box. A gradual resize moves them with no jump larger than one frame of walking. An abrupt shrink may jump farther than one frame of walking when that is required to keep them inside the new box.
7. With reduced motion, `data-herd-state` is `still`, the poses equal the rest pose, and no frame is requested while the page is still.
8. `herd.json` is byte-for-byte unchanged, and none of the deleted modules remain.
9. `npm run lint`, `npm run test`, `npm run build` and `npm run test:e2e` pass.

## Out of scope

- Piggies anywhere outside Wheek at Me.
- Reacting to clicks, the cursor or other Cage Props.
- Showing Piggie names. They stay as placeholders in `herd.json` until Andrew supplies them.
- Detailed fur, textures or authored models.

## Open questions

None that would change the plan.
