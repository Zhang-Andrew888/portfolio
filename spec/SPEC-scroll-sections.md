# Spec: scroll-sections

Status: Implemented on December 26, 2026. Approved by the user on December 19, 2026 (Gate 1).

- Depends on: none
- Consumers: `section-stage` (Prop Slots), `wheek-herd` (Cage Floor)
- Shared rules: [SPEC-shared.md](SPEC-shared.md)

## Objective

Rebuild the static page as one long vertical scroll of four cage-themed Sections, with every word readable inline.
This feature owns all HTML, CSS and small inline scripts on the page.
It leaves one empty Prop Slot per Section and the Cage Floor in Wheek at Me for the 3D features to draw into.
It also removes what the pivot drops from the page: the Resume, Night, the Habitat Stage and the Guided Route.

## Behavior

### Page order and Sections

The page is, in order: skip link, header, `<main>` with four Sections, then the footer inside Wheek at Me.

| Section | id | Heading | Plain Label | Contains |
|---|---|---|---|---|
| Home | `home` | h1 "Andrew Zhang" | none | Intro line and a "See my Projects" button, then About (`#about`), then Education & Skills (`#education-skills`) |
| The Hay Loft | `projects` | h2 "The Hay Loft" | "Projects" | All seven Featured Projects |
| The Playpen | `interests` | h2 "The Playpen" | "Interests" | Every Interest with its icon and Excerpt |
| Wheek at Me | `contact` | h2 "Wheek at Me" | "Contact" | Contact line, contact icons, Cage Floor, footer |

- Every Section is a `<section>` labelled by its heading and, where present, its Plain Label, as `getAriaLabelledBy` does today.
- The Plain Label sits directly beneath the cage name, as today.
- Home's About and Education & Skills are subsections with h2 headings "About" and "Education & Skills" and keep the ids `about` and `education-skills`, so old links still land.
  Home has no heading of its own besides the h1, so the h2 subsections do not skip a level.
- Inside the subsections, the existing content keeps its current order and wording: photo, subtitle, paragraphs and experience in About; school, degree details, Courses and Skills by Skill Group in Education & Skills. Headings below h2 step down accordingly.
- The Hay Loft and The Playpen keep today's content and order: one-liner, then Contribution, then Context Badge for each Project, Source Links only for public repos, and Headline Projects larger than the other four.
- The full-bleed hero photo (`hero.jpg`) and its scrim are removed. The Place names The Hutch, The Nest and The Food Bowl no longer appear on the page.
- `src/data/sections.ts` replaces `src/data/places.ts` as the one ordered list of Sections: id, name, Plain Label, and heading id.

### Prop Slots and the Cage Floor

- Every Section has exactly one Prop Slot: `<div class="prop-slot habitat-decor" data-prop-slot="<section id>" aria-hidden="true"></div>`.
- Phones, below 64rem: the Prop Slot sits directly below the Section heading, or below the Plain Label where there is one. It is centered, `10rem` tall and at most `16rem` wide.
- Desktop, 64rem and up: each Section is a two-column grid. Content goes on the left, and a side column about `20rem` wide on the right holds the Prop Slot, `20rem` square, `position: sticky` and vertically centered in the viewport while its Section is on screen. The slot stays inside its own Section and never overlaps the next one.
- Wheek at Me has the Cage Floor: `<div class="cage-floor habitat-decor" data-cage-floor aria-hidden="true"></div>`, full content width and `14rem` tall, between the contact icons and the footer at every width.
- Slots reserve their size in CSS, so nothing on the page moves when 3D appears or fails.
- When the 3D island reports that it cannot draw, it sets `data-stage="off"` on `<html>`. This feature's CSS then collapses every Prop Slot and the Cage Floor to zero size. Plain Mode collapses them the same way.

### Header and nav

- The header holds the nav and the "Skip the hay" Plain Mode button. It has no Resume link and no mood toggle.
- The nav (`aria-label="Sections"`) has four links in page order: Home (`#home`), Projects (`#projects`), Interests (`#interests`), Contact (`#contact`).
- At 48rem and up, the links show inline.
- Below 48rem, with JavaScript, the links fold behind a hamburger icon button. The button's accessible name is "Menu", and it uses `aria-expanded` and `aria-controls`. The icon is an inline three-line SVG hidden from screen readers.
  - Clicking the button opens and closes the dropdown.
  - Choosing a link closes it.
  - Escape closes it and returns focus to the button.
  - A click outside closes it.
  - The dropdown never covers the page while closed.
- Without JavaScript, the links stay visible inline at every width, and the hamburger button stays hidden.

### Plain Mode

- The "Skip the hay" button keeps its current behavior: `aria-pressed`, the `data-plain="true"` attribute on `<html>`, the saved choice in storage, and the first-paint script.
- With Plain Mode on, every Prop Slot and the Cage Floor collapse, and all motion stops. Content does not change.

### Contact icons

- Wheek at Me shows each contact link as an icon-plus-label link, in `contact.json` order (GitHub, Email, LinkedIn).
- GitHub and LinkedIn icons come from `simple-icons`, and Email uses an inline envelope SVG. The icons are hidden from screen readers.
- Each link keeps its current label, accessible name, `href`, and `target` and `rel` rules from `contact.json`.
- Each link is at least 44px tall, and on phones the row wraps without sideways scroll.

### One palette

- `src/styles/tokens.css` keeps only the Day values. The `[data-mood='night']` block is removed.
- The mood toggle button, the mood first-paint script, `MOOD_STORAGE_KEY`, `MOOD_TOGGLE_LABEL` and the mood parts of `src/scripts/habitat-presentation.ts` are removed. Reduced-motion reading stays wherever the 3D still needs it.
- The page sets `color-scheme: light`, so form controls and scrollbars stay light under a dark system setting.

### Resume removal

- The page has no link to a Resume: none in the header, Home or Wheek at Me.
- `public/resume.pdf`, `RESUME_HREF`, `RESUME_LABEL`, the Home "Resume" button and the `resume` field in `contact.json` and its schema are removed.
- `SITE_DESCRIPTION` and other metadata stay as they are.

### Removed from the page

- `index.astro` no longer renders `HabitatStage`. It no longer validates the old habitat layout or route, and it no longer has the `#portfolio-content` target or the `.habitat-stage` styles.
- The page mounts nothing in its place. `section-stage` adds the new island.

### Empty and error states

- A missing project image is removed at load, as today, and the card still reads correctly.
- A missing About or Interest photo shows today's placeholder text.
- Long names and text wrap inside their column at 320px with no sideways scroll.
- With JavaScript off, the page is complete and the nav links show inline.

## Success criteria

1. `renderIndex()` shows exactly four `<section>` elements with ids `home`, `projects`, `interests` and `contact`, in that order, each labelled as described in the table.
2. The page has one h1, "Andrew Zhang", and the heading levels never skip.
3. `#about` and `#education-skills` exist inside `#home` and contain today's About and Education & Skills content, with the values unchanged from JSON.
4. The Hay Loft shows the seven Featured Projects and The Playpen shows every Interest, with the same text as today.
5. The static HTML contains no "The Hutch", "The Nest", "The Food Bowl", "Resume", `resume.pdf`, `data-mood` or mood toggle.
6. Each Section contains exactly one `[data-prop-slot]` with its own id, and `#contact` contains exactly one `[data-cage-floor]` after the contact icons and before the footer. All of them are `aria-hidden` and empty.
7. At 375x812, every Prop Slot is below its Section's heading and above its first content element. At 1280x800, every Prop Slot is to the right of all its Section's content and does not overlap it.
8. At 320, 375, 768, 1024, 1280 and 1920 pixels wide, `document.documentElement.scrollWidth` equals the viewport width.
9. At 375px, the hamburger menu opens and closes by click, link choice, Escape (focus returns to the button) and a click outside. At 1280px, the four links show inline and no menu button is visible.
10. With JavaScript disabled, the four nav links are visible and every Section's content is present.
11. With Plain Mode on, every Prop Slot and the Cage Floor have zero height, all content is unchanged, and the choice survives a reload.
12. Under a dark system color scheme, the page renders the same Day palette.
13. Contact icons show GitHub, Email and LinkedIn with their existing accessible names and `href`s.
14. `npm run lint`, `npm run test`, `npm run build` and `npm run test:e2e` pass.

## Out of scope

- Drawing anything into the Prop Slots or the Cage Floor (`section-stage`, `cage-props`, `wheek-herd`).
- Deleting the unused Habitat Stage, Guided Route and Herd source files (`section-stage` and `wheek-herd`).
- New content, copy changes, or new Projects or Interests.
- Click-to-reveal objects, panels and modals.

## Open questions

None that would change the plan.
