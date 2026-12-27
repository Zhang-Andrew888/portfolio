# UI refresh plan

## Intent

Each part of the site feels like its own place, with its own colors, scenery and layout.
The audience is engineers and recruiters.
Projects and readability win over scenery whenever they compete.

Keep the guinea pig theme, Section names, 3D Cage Props, the Herd, "Skip the hay", mobile support, accessibility and performance limits.
Out of scope: a resume, content rewrites, new features, a dark mode toggle and a tech stack change.

## Approved themes, in page order

| Part | Theme | Mockup |
|---|---|---|
| Introduction | Waterfall gorge | [intro-and-post-office.html](mockups/intro-and-post-office.html) |
| About and Experience | Calm, on the gorge colors | none |
| Education and Courses | Library card catalog | [card-catalog.html](mockups/card-catalog.html) |
| Skills | Tools on a pegboard, leading into the workshop | none |
| The Hay Loft | Maker's workshop with blueprints | [bistro-and-workshop.html](mockups/bistro-and-workshop.html) |
| The Playpen | Guinea pig bistro menu | [bistro-and-workshop.html](mockups/bistro-and-workshop.html) |
| Wheek at Me | Night post office | [intro-and-post-office.html](mockups/intro-and-post-office.html) |

Colors are grounded and earthy, not bright.

## Rules for every scene

- Scenery is inline SVG and CSS, with no new image downloads.
- Decorative elements carry `.habitat-decor` and `aria-hidden="true"`, so "Skip the hay" removes them and leaves readable content.
- Text sits on calm surfaces and meets 4.5:1 contrast, checked in `src/styles/tokens.test.ts`.
- Each scene defines its own color tokens in `src/styles/tokens.css`.
- Each scene works at 375px and 1280px with no sideways scroll.
- The 3D lazy bundle stays under 350 KB gzipped.

## Proposed: 3D props and guinea pigs

Each scene keeps its existing 3D Cage Prop, placed as an object inside the scene instead of floating in a side column.
The 3D Herd stays as the only guinea pigs.
The flat guinea pigs in the mockups are stand-ins and do not ship.
If a costume such as the chef hat is wanted, it goes on the 3D model as a later step.

## Tasks

Each task ships on its own and leaves the site working.

1. **Layout foundation.**
   Full-width Sections, per-scene color tokens and new Prop Slot placement.
   Update `e2e/sections/layout.spec.ts` and `palette.spec.ts` to the new behavior.
2. **Introduction and About.**
3. **Card catalog for Education and Courses.**
4. **Skills pegboard and Hay Loft workshop.**
5. **Playpen bistro.**
6. **Night post office.**
   The Cage Floor and Herd must still sit below the contact links.
7. **Polish pass.**
   Transitions between scenes, phone layouts, keyboard focus, "Skip the hay" and reduced motion.

Every task is done when `npm run lint`, `npm test`, `npm run test:e2e`, `npm run build` and `npm run check:bundle` pass, and screenshots at both widths look right.

## Needed from Andrew

- Review the generated hobby lines and project text in `src/data/interests.json` and `src/data/projects.json`.
