# Spec: Workstation - V1

This follows [Library Interior](library-interior.md), which is approved.
Status: approved 2026-12-26.

## Objective

After the library, the visitor flies on to the workstation, goes inside, and learns what Andrew has built and which tools they use.
A recruiter should see the three headline projects first, without being told where to look.

## Assumptions

- The content is what `projects.json` and `skills.json` hold today: 7 projects, 3 of them headline, and 19 skills in 4 groups.
- Each project is shown as a small handmade model of what it is about, because there are no project images.
- The style, camera limits and controls match the library room.
- Sound stays out, and phones only need to stay usable.

## The room

A sunny maker's workshop, lit from above by the sawtooth roof windows.
It uses cool blue walls and yellow accents, so it does not feel like the library again.

```
        roof windows, with sun falling through them
+-----------+-------------------------------+-----------+
| Languages |  shelf: Mavuno   Anabel's     | Tools     |
|  6 tags   |         AnyCard  Menuvo       |  5 tags   |
+-----------+-------------------------------+-----------+
| Frameworks|  bench:                       | ML        |
|  5 tags   |  EMBER   BURGER.AI   WALDO    |  3 tags   |
+-----------+-------------------------------+-----------+
       guinea pigs building, soldering and napping
```

### Projects

The three headline projects are large models on the workbench, each under its own lamp.
The other four are smaller models on the shelf above.
Every model has a nameplate.

| Project | Model |
| --- | --- |
| Ember | A forest hill with a glowing fire and a little fire engine on its way up. |
| Burger.AI | A big glossy burger behind a shield. |
| Waldo Guidewire Policy | An X-ray lightbox with a branching vessel and a wire threaded through it. |
| Mavuno | A crate of sprouting vegetables with a phone leaning on it. |
| Anabel's Grocery | A full grocery basket. |
| AnyCard | A fan of colourful cards. |
| Menuvo | An open recipe book with a small cooking pot. |

### Skills

Four pegboards hang beside the bench, one per skill group.
Each skill is an enamel tag with its logo and name, so all 19 can be seen without clicking.

## What is clickable

| Click | What happens | What the card shows |
| --- | --- | --- |
| A project model (7) | It lifts off its stand and turns slowly. | Badge, name, one-liner, Andrew's contribution, and a Source link that opens in a new tab. |
| A skill board (4) | It moves forward and its tags light up. | The group name and every skill in it, with logos. |
| Leave, Escape or Back | The visitor returns to the same spot outside. | Nothing. Escape closes an open card first. |

Mavuno has no source link in the data, so its card has none.
Single skills are not clickable, because the data holds only a name and logo for each.

## The exterior

The building keeps its sawtooth roof and blue walls, so it is still recognisable from the air.
It gains the same level of detail as the library:

- A big shop window showing the workbench and models inside.
- A gear and wrench over the door, as a sign with no words.
- Framed roof windows, a stone base, trim, a downpipe and an air vent.
- Outside, a workbench with a laptop, a toolbox, a cart of parts and an unfinished wooden boat.
- A clickable door that glows on hover, and an "Enter the workstation" button.

## The flight

1. From the library door, the camera rises back over the rooftops.
2. It turns west over the stairs and up to the second terrace.
3. It comes down to the workstation door, about as close as it stops at the library.

- The approved sky, reveal and library part keeps its path and its scroll distance.
- The page gets longer to make room for the new part.
- The Enter button is hidden while flying between buildings.
- Scrolling back reverses the flight exactly.
- For now the route ends at the workstation, and the restaurant will extend it.

## Shared code

The door, visit, enter and leave, look-around and card code is made general once here, and the library moves onto it.
Each building then only supplies its door position, its route stop, its room and its cards.
The library must look and behave exactly as it does now.

## Rules

- All text about Andrew comes from the data files.
- Every project and skill board can also be reached with the keyboard.
- Cards are real HTML, and an open card never covers the model it describes.
- With reduced motion, everything cuts, and models do not turn.
- Without WebGL, the page lists every project with its contribution and link, and every skill by group.
- Adding a skill adds a tag with no other change.
- Adding a project adds a plain crate with its nameplate, until it gets a model of its own.

## Testing

- Vitest: the route visits the stops in order with no jumps, and its first part is unchanged.
- Vitest: every project has one stand and every skill has one tag.
- Playwright: enter, open a headline project, a shelf project and a skill board, and leave by button, Escape and Back, by mouse and by keyboard only.
- Playwright: fly from the library to the workstation and back, and the right Enter button shows at each.
- Playwright: the library tests still pass.
- Visual: the exterior, flight, room and every card are checked at 1280x800 and 375x812 before Andrew sees them.

## Boundaries

- Always: run lint, tests, build and the bundle check before calling it done.
- Ask first: adding a dependency, or writing new text about Andrew.
- Never: add free walking, or load models or textures from outside the repo.

## Success Criteria

- [x] The building reads as a workshop without any label, up close and from the air.
- [x] A visitor can fly there, enter, read any project and skill group, leave, and scroll back to the library.
- [x] The three headline projects are the first things noticed in the room.
- [x] Each model can be matched to its project.
- [x] The town and the room hold 60 fps on Andrew's laptop.
- [x] Andrew says the workstation is at least as good as the library.

## Out of Scope (Deferred)

- The restaurant and post office.
- Project screenshots, videos or live demos.
- Replacing the current home page.

## Open Questions

- None that block planning.
