# Immersive scroll pivot - statement of intent

Status: Confirmed by the user on December 19, 2026, and amended the same day during specification (see [Amendments](#amendments)).
This supersedes the [December 18 portfolio redesign intent](portfolio-redesign.md) and the [Guided Route V1 spec](../../spec/SPEC-guided-route.md).

## Outcome

Turn the portfolio into one long vertical scroll that still feels like the guinea pig cage.
Each Section stays themed as an area of the cage: Home, The Hay Loft (Projects), The Playpen (Interests), and Wheek at Me (Contact).
Education & Skills stays part of Home, as in the December 18 intent, rather than becoming its own Section.

## Why

One long vertical scroll portrays Andrew's skills better than a camera route through a single 3D cage, and it aligns better with Andrew's goals for the website.

## Experience

- All content is readable directly on the page while scrolling.
- Click-to-reveal objects (the portrait, unclipping project pictures, the opening mailbox, interest modals) are deferred for now and may return later.
- Each Section has one cute, themed 3D element, for example a little house for Home.
- On desktop, a Section's 3D element pops up at the side of the page while that Section is in view.
- On phones, a smaller version of the 3D element pops up below that Section's heading.
- The Herd appears only at the bottom of the page in Wheek at Me, lingering in the background.
- On phones, the Herd sits below the contact icons.
- The site uses one color scheme, the Day palette. There is no Day/Night toggle and no Night mood (amended).

## Success

A Visitor scrolling from top to bottom can read Andrew's bio, projects, skills, and interests without digging for them.
The 3D elements and the Herd add personality without getting in the way of the content.

## Constraints

- Desktop is the main canvas; phones should still feel like the same cage.
- The existing JSON content and the closed sets of Projects and Interests do not change.
- Habitat Stage code is reused only where it helps render the 3D elements or the Herd.

## Out of scope

- A camera route through one 3D cage.
- Scroll lock or pinned scroll choreography.
- Free-roaming game controls.
- Click-to-open content panels and modals.
- Guinea pigs outside Wheek at Me.

## Amendments

Recorded on December 19, 2026, while specifying the pivot. The specs in [spec/capability-map.md](../../spec/capability-map.md) follow these.

- Day/Night is removed. The site ships the Day palette only, ignores the system dark-mode setting, and has no mood toggle. This replaces "The Day/Night toggle stays."
- The Resume is removed from the site: the header link, the Home button, the Wheek at Me download, the PDF and its JSON field.
- Plain Mode ("Skip the hay") stays. It hides the 3D elements and the Herd and stops motion, never changing content.
- A slim top nav stays, with one link per Section. On phones it folds into a hamburger menu.
