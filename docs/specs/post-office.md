# Spec: Post Office - V1

This follows [Restaurant](restaurant.md), which is approved.
Status: approved 2026-12-26.

## Objective

After the restaurant, the visitor flies up to the post office, the last stop, goes inside, and gets in touch with Andrew.
A recruiter should be able to email Andrew within two clicks of walking in.

## Assumptions

- The content is what `contact.json` holds today: one line, "Want to talk about a role, a project or guinea pigs? Reach out.", and three links: Email, GitHub and LinkedIn.
- The three action labels are the ones on the current home page: "Send a letter", "See my code" and "Connect".
- There is no message form, because the site has no server to receive one.
- The style, camera limits and controls match the other three rooms.
- Sound stays out, and phones only need to stay usable.

## The room

A small harbour-town post office in clear morning light, with a long wooden counter.
It uses cream walls, pillar-box red and brass, with teal accents from the clock tower roof.
Three things to read is far fewer than in the other rooms, so each one is large, and the rest of the room is scenery.

```
+----------------+--------------------------+----------------+
|  arched window |  wall of pigeonholes     |  big clock     |
|  on the town   |  filled with letters     |  and pendulum  |
|  and sea       |                          |                |
+----------------+--------------------------+----------------+
|  GITHUB        |  EMAIL                   |  LINKEDIN      |
|  parcel        |  letter and red postbox  |  postcard rack |
+----------------+--------------------------+----------------+
     guinea pigs sorting, stamping and napping in a mail sack
```

### The three items

| Link | Model | What it does when opened |
| --- | --- | --- |
| Email | A large cream envelope with a wax seal, in front of a glossy red postbox. | The flap opens and a letter slides up. |
| GitHub | A brown paper parcel tied with string, with the GitHub logo on its stamp. | The string loosens and the lid lifts on a small glowing laptop. |
| LinkedIn | A brass rack of postcards, with the LinkedIn logo on the front card's stamp. | The front postcard lifts out and turns. |

Email is in the middle, the largest and the best lit, because it is what a recruiter needs most.
Each item has a nameplate, so all three can be read without clicking.
Andrew's line is lettered on a sign hanging over the counter.

## What is clickable

| Click | What happens | What the card shows |
| --- | --- | --- |
| Email | The envelope opens. | "Send a letter", the address in full, a button that starts an email, and a button that copies the address. |
| GitHub | The parcel opens. | "See my code", and a link that opens in a new tab. |
| LinkedIn | The postcard lifts out. | "Connect", and a link that opens in a new tab. |
| Leave, Escape or Back | The visitor returns to the same spot outside. | Nothing. Escape closes an open card first. |

The copy button is new.
It is there because an email link does nothing on a laptop with no mail app set up, which would lose a recruiter without either side knowing.

## The exterior

The building keeps its cream walls, red door and tall coral clock tower with a teal roof, so it is still recognisable from the air.
It gains the same level of detail as the other three:

- A big front window showing the counter and pigeonholes inside.
- The envelope over the door, as a sign with no words.
- A clock face with a numbered ring and moving hands, and a bell in the open arch below the roof.
- A tiled roof, shutters, flower boxes, a stone base and trim.
- Outside, the red postbox, a delivery bicycle with a full basket, stacked parcels, mail sacks and a bench with a view of the sea.
- Guinea pigs carrying letters, and one napping on a mail sack.
- A clickable door that glows on hover, and an "Enter the post office" button.

## The flight

1. From the restaurant door, the camera rises over the waterfront.
2. It climbs the hillside, over the stairs and rooftops, with the clock tower ahead.
3. It comes down to the post office door, about as close as it stops at the other three.

- The approved route up to the restaurant keeps its path and its scroll distance.
- The page gets longer to make room for the new part.
- The Enter button is hidden while flying between buildings.
- Scrolling back reverses the flight exactly.
- The journey ends here.

## Rules

- All text about Andrew comes from the data files.
- The current home page looks exactly as it does now.
- Every item can also be reached with the keyboard.
- Cards are real HTML, and an open card never covers the item it describes.
- The copy button says when it has worked, on screen and to screen readers.
- If copying is blocked, the address stays selectable as plain text.
- With reduced motion, everything cuts, and items do not move.
- Without WebGL, the page lists Andrew's line, the three links and the full email address.
- Adding a link adds a plain letter with its nameplate, until it gets a model of its own.

## Testing

- Vitest: the route visits the stops in order with no jumps, and its earlier part is unchanged.
- Vitest: every link has one item, including links with no model of their own.
- Playwright: enter, open all three items, and leave by button, Escape and Back, by mouse and by keyboard only.
- Playwright: each link has the right address, and the copy button copies the email address.
- Playwright: fly from the restaurant to the post office and back, and the right Enter button shows at each.
- Playwright: the home page and the other three buildings' tests still pass.
- Visual: the exterior, flight, room and every card are checked at 1280x800 and 375x812 before Andrew sees them.

## Boundaries

- Always: run lint, tests, build and the bundle check before calling it done.
- Ask first: adding a dependency, or writing new text about Andrew.
- Never: add free walking, or load models or textures from outside the repo.

## Success Criteria

- [ ] The building reads as a post office without any label, up close and from the air.
- [ ] A visitor can fly there, enter, use any link, leave, and scroll back to the restaurant.
- [ ] Email is the first thing noticed in the room.
- [ ] A visitor can start or copy an email within two clicks of entering.
- [ ] The town and the room hold 60 fps on Andrew's laptop.
- [ ] Andrew says the post office is at least as good as the other three buildings.

## Out of Scope (Deferred)

- A message form.
- A resume download.
- Replacing the current home page.

## Open Questions

- None that block planning.
