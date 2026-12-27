# Spec: Restaurant - V1

This follows [Workstation](workstation.md), which is approved.
Status: approved 2026-12-26.

## Objective

After the workstation, the visitor flies down to the waterfront restaurant, goes inside, and learns what Andrew enjoys outside work.
The visitor should leave with a sense of Andrew as a person, and remember that they cook Italian food.

## Assumptions

- The content is `interests.json` without Cats and Guinea Pigs, which Andrew asked to leave out, plus Film from `town-interests.json`: 9 interests, 8 with a sentence and 1 with a photo.
- Cats and guinea pigs still live in the town and the room, and stay on the current home page.
- The town has its own menu of three courses: From the Kitchen, Fresh Air and Quiet Table.
- The style, camera limits and controls match the library and workstation rooms.
- Sound stays out, and phones only need to stay usable.

## The room

A small Italian trattoria in the early evening sun, with an open kitchen at the back.
It uses warm terracotta, cream and olive green, with checked tablecloths and strings of warm bulbs.
A window looks out on the sea.

Each interest is served as a dish: a small handmade model on a plate or board, with a nameplate.
Each course has its own spot in the room, so 9 dishes read as three groups.

```
+-------------+-----------------------------+-------------+
|  sea window |  FROM THE KITCHEN           |  chalkboard |
|             |  brick oven with a fire     |  menu       |
|             |  Cooking      Baking        |             |
+-------------+-----------------------------+-------------+
| FRESH AIR   |                             | QUIET TABLE |
| Hiking      |  two guinea pigs sharing    | Reading     |
| Weightlift. |  spaghetti by candlelight   | Music       |
| Side Quests |                             | Photography |
|             |                             | Film        |
+-------------+-----------------------------+-------------+
```

### Dishes

| Course | Interest | Model |
| --- | --- | --- |
| From the Kitchen | Cooking | A copper pan of spaghetti, mid-toss. |
| From the Kitchen | Baking | A crusty loaf and a rolling pin on a floury board. |
| Fresh Air | Hiking | A green mountain with a trail and a flag on top. |
| Fresh Air | Weightlifting | A barbell whose plates are wheels of cheese. |
| Fresh Air | Side Questing & Exploring | A folded map with a dotted detour and a compass. |
| Quiet Table | Reading | An open book with a ribbon and a small stack beside it. |
| Quiet Table | Classical Music | A gramophone with a brass horn. |
| Quiet Table | Photography | A camera beside Andrew's San Juan photo in a small frame. |
| Quiet Table | Film | A clapperboard that snaps shut, and a tub of popcorn. |

The kitchen is in the middle and best lit, because cooking is the interest that is also Andrew's work.
The chalkboard shows the three courses and the names of their dishes, so all 9 can be read without clicking.

## What is clickable

| Click | What happens | What the card shows |
| --- | --- | --- |
| A dish (8 with a sentence) | It lifts off its plate and turns slowly. | The course, the name and Andrew's sentence. |
| Photography | It lifts off its plate and turns slowly. | The course, the name, and the San Juan photo with its existing caption. |
| Leave, Escape or Back | The visitor returns to the same spot outside. | Nothing. Escape closes an open card first. |

The chalkboard is not clickable, because the dishes already are.

## The exterior

The building keeps its coral walls, striped awning, brick chimney and three umbrella tables, so it is still recognisable from the air.
It gains the same level of detail as the library and workstation:

- A big front window showing the oven glow and laid tables inside.
- A fork and a twirl of spaghetti over the door, as a sign with no words.
- A tiled roof, shutters, flower boxes, a stone base and climbing vines.
- Outside, laid tables with checked cloths, strings of bulbs, a menu stand, a herb garden and crates of tomatoes and lemons.
- Guinea pigs eating at the tables, and a cat asleep in the sun.
- A clickable door that glows on hover, and an "Enter the restaurant" button.

## The flight

1. From the workstation door, the camera rises back over the rooftops.
2. It glides east along the waterfront, past the library, with the sea in view.
3. It comes down to the restaurant door, about as close as it stops at the other two.

- The approved route up to the workstation keeps its path and its scroll distance.
- The page gets longer to make room for the new part.
- The Enter button is hidden while flying between buildings.
- Scrolling back reverses the flight exactly.
- For now the route ends at the restaurant, and the post office will extend it.

## Rules

- All text about Andrew comes from the data files.
- The town's course names and groups live in `src/data/menu.ts`, and the current home page keeps its own.
- The current home page looks exactly as it does now.
- Every dish can also be reached with the keyboard.
- Cards are real HTML, and an open card never covers the dish it describes.
- The photo is resized when the site is built, because the original is 19 MB.
- With reduced motion, everything cuts, and dishes do not turn.
- Without WebGL, the page lists every course and dish with its sentence or photo.
- Adding an interest adds a covered dish with its nameplate, until it gets a model of its own.

## Testing

- Vitest: the route visits the stops in order with no jumps, and its earlier part is unchanged.
- Vitest: every interest it is given has one dish, in one course, including interests that no course lists.
- Playwright: enter, open a dish from each course and the photo, and leave by button, Escape and Back, by mouse and by keyboard only.
- Playwright: fly from the workstation to the restaurant and back, and the right Enter button shows at each.
- Playwright: the home page, library and workstation tests still pass.
- Visual: the exterior, flight, room and every card are checked at 1280x800 and 375x812 before Andrew sees them.

## Boundaries

- Always: run lint, tests, build and the bundle check before calling it done.
- Ask first: adding a dependency, or writing new text about Andrew.
- Never: add free walking, or load models or textures from outside the repo.

## Success Criteria

- [x] The building reads as an Italian restaurant without any label, up close and from the air.
- [x] A visitor can fly there, enter, read any interest, leave, and scroll back to the workstation.
- [x] The kitchen and its cooking dish are the first things noticed in the room.
- [x] Each model can be matched to its interest.
- [x] The town and the room hold 60 fps on Andrew's laptop.
- [x] Andrew says the restaurant is at least as good as the library and workstation.

## Out of Scope (Deferred)

- The post office.
- New interests, photos or recipes.
- Replacing the current home page.

## Open Questions

- None that block planning.
