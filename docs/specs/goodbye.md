# Spec: Goodbye - V1

This follows [Post Office](post-office.md), and replaces its rule that the journey ends there.
Status: approved 2026-12-27.
Changed the same day: the guinea pigs no longer gather and wave, because Andrew found the waving too weird.
The stop at the library's square is gone too, so the camera goes straight from the post office to the clouds, and the goodbye is one sentence instead of two thank yous.

## Objective

After the post office, the journey ends on purpose instead of stopping at a door.
The camera rises straight from the post office into golden light, until the whole town is below and a thank you is written in clouds above it.
Everyone who scrolls all the way through should leave with a warm feeling.

## Assumptions

- The ending asks for nothing, so it has no links or buttons.
- The clouds say "Thanks for spending some time in my little town", and there is no other text.
- Sound stays out, and phones only need to stay usable.

## The flight

| Stage | Screens | What the visitor sees |
| --- | --- | --- |
| `post-office` | 17.1 to 17.5 | The door, with a short pause like the other three buildings have. |
| `thank-you` | 17.5 to 19.9 | The camera backs away and up over the rooftops, and the light turns golden. |
| `thank-you` | 19.9 to 21.5 | The whole town settles below, and the cloud letters form. |

- The screen counts are a starting point, and can be tuned by eye.
- Everything up to the post office keeps its approved path and scroll distance.
- The last 0.4 screens hold still, so the ending settles before the page stops.
- Scrolling back reverses the flight, the light and the letters.

## The guinea pigs

- They carry on with their day: munching, napping and strolling where they already live.
- Nobody gathers, looks up or waves, so the view and the words carry the goodbye.

## The light

- Daylight turns to golden hour as the camera rises, and is fully golden before the letters form.
- The sunlight, sky, haze and clouds change together, so nothing looks left behind in daylight.
- The sun changes color but not position, so shadows never slide while scrolling.
- The town stays bright and readable, since this is late afternoon and not dusk.

## The thank you

```
+--------------------------------------------------+
|                                                  |
|   T h a n k s  for  spending  some  time         |   cloud letters
|            in  my  little  town                  |
|                                                  |
|        the whole town, golden, with the sea      |
|        and the guinea pigs small in the square   |
+--------------------------------------------------+
```

- The sentence uses the same cloud lettering and arch as the name in the opening.
- It takes two lines, or four on a phone held upright, so the letters stay large enough to read.
- The letters fade in during the rise, and are fully hidden during the rest of the journey, because the opening descent looks through the same air.
- The town stays in view below the words, which is what makes this ending different from the opening.
- The list of building names at the bottom of the page is hidden from view while the 3D town is running, so it does not sit over the ending.
  Screen readers still get it.

## Rules

- The sentence lives in `src/data/site.ts`, next to the welcome.
- It is also a real heading on the page, read last by screen readers.
- With reduced motion, the camera cuts between stages and the guinea pigs hold still.
- Without WebGL, the page ends with the same heading, after the post office section and the list of buildings.
- On a narrow screen the letters fit without being cut off.
- The Enter button is hidden once the camera leaves the post office.
- The current home page looks exactly as it does now.

## Where it goes

```
src/data/site.ts                          the sentence
src/pages/town.astro                      the heading, and hiding the building list
src/components/town/journey.ts            new keys, stages and resting views
src/components/town/farewell.ts           new: light and letters as pure functions of scroll
src/components/town/skywriting.ts         the new letters, and breaking words into lines
src/components/town/Clouds.tsx            the second set of letters, and their fade
src/components/town/TownScene.tsx         sunlight and haze
src/components/town/Sky.tsx               sky colors
```

## Testing

- Vitest: the stages run in order with no jumps, and the route up to the post office door is unchanged.
- Vitest: the light and letters are at 0 at the post office door and at every point before it, and at 1 by the end.
- Vitest: every letter of the sentence is drawn, and it breaks into the right lines.
- Playwright: fly from the post office to the thank you and back, and the Enter button shows only at the post office.
- Playwright: the heading is on the page at the end, with 3D, with reduced motion and without WebGL.
- Playwright: the home page and the other town tests still pass.
- Visual: the rise and the thank you are checked at 1280x800 and 375x812 before Andrew sees them.

## Boundaries

- Always: run lint, tests, build and the bundle check before calling it done.
- Ask first: adding a dependency, changing the approved route, or adding any other text.
- Never: change the home page, or load models or textures from outside the repo.

## Success Criteria

- [ ] The end feels like a goodbye, and not like the page ran out.
- [ ] The cloud sentence is readable, with the golden town in view below them.
- [ ] Scrolling back returns to the post office in daylight.
- [ ] The ending holds 60 fps on Andrew's laptop.
- [ ] Andrew says it leaves a warm feeling.

## Out of Scope

- Contact or resume links.
- A "back to the start" button.
- Sound.
- New buildings, or new guinea pigs.
- Changes to the home page at `/`.

## Open Questions

- None that block planning.
