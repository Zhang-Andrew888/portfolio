# Spec: Library Interior - V1

This follows [Town in the Clouds](town-in-the-clouds.md), whose look test is approved (2026-12-26).

## Objective

A visitor who reaches the library can go inside, look around, click things to learn about Andrew's education and courses, and leave to carry on.

## Assumptions

- The inside is one cozy room in the same toy-like style, built in code.
- The content is what `education.json` and `courses.json` hold today.
- Sound stays out.
- Phones only need to stay usable.

## Experience

1. At the library, the door glows on hover and an "Enter the library" button is shown.
2. Clicking the door or the button moves the camera through the doorway into the room.
3. The visitor drags to look around, within limits, so they never see outside the room.
4. Each course is one book on the shelves, grouped into three shelves: Computer Science, Pixels & Proofs (INFO, MATH and ENGRI), and Liberal Studies.
   A course from any other department goes on the Liberal Studies shelf.
5. Pointing at a book shows the full name of its course.
   Clicking a book pulls it out and shows its course number and name on a card.
6. A framed diploma on the reading table shows the school, degree, major, minors and graduation year when clicked.
   Andrew's portrait hangs alone above the bookcases, and clicking it opens a card with the first paragraph of the bio.
7. Guinea pigs read and nap in the room.
8. A "Leave" button, the Escape key, or the browser's Back button returns to the same spot outside.
   Escape closes an open card first.

## Rules

- Scrolling does nothing inside the room, and the town keeps its scroll position.
- Every book, the diploma and About me can also be reached with the keyboard.
- Cards are real HTML, so they stay sharp and selectable.
- With reduced motion, entering and leaving are cuts, and books open without animation.
- Without WebGL, the page shows the portrait and bio, and lists the education details and every course as text.
- The town is not drawn while the visitor is inside, so the room can afford more detail.
- Adding a course to `courses.json` adds a book with no other change.

## Testing

- Vitest: every course lands on exactly one shelf.
- Playwright: enter, open a book, open the diploma, open About me from the portrait, leave by button, Escape and Back, and repeat with the keyboard only.
- Visual: screenshots of the room and each card are checked before Andrew sees it.

## Boundaries

- Always: run lint, tests and build before calling it done.
- Ask first: adding a dependency, or writing new text about Andrew.
- Never: add free walking.

## Success Criteria

- [ ] A visitor can enter, read any course and the education details, and leave.
- [ ] Leaving returns them to where they were.
- [ ] The room holds 60 fps on Andrew's laptop.
- [ ] Andrew says the room feels like a library worth exploring.

## Out of Scope (Deferred)

- The workstation, restaurant and post office interiors.
- Descriptions, grades or notes for each course.
- Replacing the current home page.

## Open Questions

- None that block planning.
