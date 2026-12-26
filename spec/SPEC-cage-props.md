# Spec: cage-props

Status: Implemented on December 26, 2026. Approved by the user on December 19, 2026 (Gate 1). Andrew's visual approval remains pending in the [Cage Prop and Herd review](../docs/reviews/cage-props.md).

- Depends on: `section-stage` (Cage Prop contract)
- Consumers: none
- Shared rules: [SPEC-shared.md](SPEC-shared.md)

## Objective

Build the four small, cute, themed Cage Props, one per Section, each with a subtle idle motion.
Together they make the scroll feel like walking past the areas of one guinea pig cage, without getting in the way of the content.

## Behavior

### The four Cage Props

| Section | Cage Prop | Idle motion |
|---|---|---|
| Home | A little wooden hidey house with a pitched roof and an arched door | A gentle bob of about 2% of its height, one cycle every 3 to 4 seconds |
| The Hay Loft | A wooden hay rack stuffed with hay, with a tiny ladder leaning on it | Hay strands at the top sway slightly, each out of step with its neighbors |
| The Playpen | A short fabric tunnel lying on its side, with a woven ball next to it | The ball rolls a short way toward the tunnel mouth and back, about every 4 seconds |
| Wheek at Me | A little mailbox on a post with a red flag | The flag wiggles up and down briefly every 5 to 7 seconds, at random within that range, and is still between wiggles |

### Style

- Stylized, softly rounded low-poly shapes built from three.js primitives in code, with flat or lightly smooth shading. They match the proportions and feel of the existing Piggie.
- Colors come from one shared 3D palette module in `src/components/props/palette.ts`.
  - Its values are taken from the Day tokens in `src/styles/tokens.css`: hay, cream, wood, accent.
  - A unit test checks they stay in step with the tokens.
  - No color is written inline in a prop.
- No image textures, no text, no letters or numbers on any Cage Prop.
- Each Cage Prop has fewer than 2,000 triangles, counted by a unit test that builds its geometry.
- Each Cage Prop fits a unit box centered on its base, so the stage's framing shows all of it at both slot sizes with a small margin and nothing clipped. Its front faces the camera.

### Motion rules

- Idle motion is a pure function of time and a per-prop seed, in a `.ts` file with no browser globals, so it is unit-testable and continuous with no jumps when it loops.
- Idle motion runs only when the stage says motion is allowed and the Cage Prop is shown.
- Otherwise the Cage Prop rests in its neutral pose: house level, hay still, ball at rest by the tunnel, flag down.
- Idle motion never moves any part outside the Cage Prop's unit box.

### Registration

- Each Cage Prop registers in the stage's Cage Prop registry under its Section id, replacing the foundation's placeholder for that Section.
- It provides its component and framing as the contract in [SPEC-section-stage.md](SPEC-section-stage.md) describes.

### Review

- Each Cage Prop's task captures screenshots of it in its slot at 1280x800 and 375x812, in its neutral pose and mid idle motion, and adds them to `docs/reviews/cage-props.md`.
- After all four exist, that note collects them with a checklist for Andrew's visual approval. That approval is recorded separately from spec, plan and task approvals.

## Success criteria

1. The registry has exactly four Cage Props, keyed `home`, `projects`, `interests` and `contact`, and none of them is the placeholder.
2. Each Cage Prop's geometry builds in a unit test with fewer than 2,000 triangles, no textures and no text geometry, and fits its unit box in both its neutral pose and its idle extremes.
3. Each idle motion function is continuous across its loop boundary (no jump larger than one frame's motion) and returns the neutral pose when motion is not allowed.
4. The palette test fails if a palette value drifts from its source token in `tokens.css`.
5. At 1280x800 and 375x812, each Cage Prop is fully visible inside its slot after its pop-up, with no part clipped. The screenshots in `docs/reviews/cage-props.md` show this.
6. With reduced motion, each Cage Prop shows in its neutral pose, and the stage requests no frames while the page is still.
7. `npm run lint`, `npm run test`, `npm run build` and `npm run test:e2e` pass.

## Out of scope

- The pop-up animation, lighting, framing math and rendering loop (`section-stage`).
- Piggies (`wheek-herd`).
- Clickable or hoverable props and any click-to-reveal content.
- Authored model files (glTF) or an asset pipeline.

## Open questions

None that would change the plan.
Andrew's visual approval of the four Cage Props comes after they are built, in the review note.
