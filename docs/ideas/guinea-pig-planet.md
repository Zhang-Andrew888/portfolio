# Guinea Pig Planet

## Problem Statement

How might we turn Andrew's portfolio into a little world that people want to explore, where the craft itself shows what he can do?

## Audience and Success

The audience is recruiters, peers and engineers on laptops with reliable internet.
Success means visitors explore every place without getting lost, and the site feels like one immersive world.
LinkedIn already serves as the resume, so this site is a creative showcase.

## Recommended Direction

The site opens in space, with the About section beside a small planet that guinea pigs live on.
Scrolling dives to the surface, then turns the planet to bring each place to the visitor.
At each stop, visitors can look around, click things and go inside.

The places are:

- Library: education and courses.
- Workstation: projects and skills.
- Restaurant: interests.
- Post office: contact.

The light moves from dawn to night during the journey.
The tour ends with a pull-back to the whole planet, lit by its windows.

The art style is clean low-poly.
All models are built in code, as Mochi is today.
The planet is built with Three.js, and the camera and scroll choreography use GSAP.
Visual quality wins over load size.

## Key Assumptions to Validate

- [ ] The dive and the turning planet feel immersive.
      Test with a greybox of plain shapes and a working scroll camera.
- [ ] Code-built low-poly models can be good enough to impress.
      Build one place, the library, to final quality.
- [ ] Text and project details stay readable on a curved world.
      Test one real project inside the workstation.
- [ ] Visitors realise they can click and go inside.
      Watch two or three people try it.

## MVP Scope

The first milestone is the opening, the dive, the turning planet in greybox, and the library finished with its interior.
The full launch adds the other three places, the day-to-night light and the closing pull-back.

## Not Doing (and Why)

- Gorges: parked, so the planet stays simple and clear.
- Free-roam controls: visitors could miss the work.
- Blender or licensed model packs: models are built in code.
- Full-quality 3D on phones: the site is designed for laptops, and phones only need to remain usable.
- The old layout and section names: nobody needs to recognise them.

## Open Questions

- What colour palette should the planet use, and how should it change from dawn to night?
