# Portfolio redesign — statement of intent

Status: Confirmed by the user on December 18, 2026.

Superseded on December 19, 2026 by the [immersive scroll pivot intent](immersive-scroll.md). Kept as a historical record.

## Outcome and audience

Reimagine the personal portfolio as a cozy, stylized 3D guinea pig habitat that its owner personally enjoys exploring. The owner is the primary audience; other visitors discover their work and personality through the world.

The existing information flow works. This iteration should make the experience more ambitious and introduce imaginative ways to reveal content.

## Experience

- Use Three.js and GSAP to guide the camera along a choreographed route as visitors scroll through different areas **within one cage**.
- Pause at meaningful areas where visitors can click objects and watch the guinea pigs without needing game controls.
- Make the habitat feel like a lovingly crafted miniature diorama: soft bedding, wooden shelters, tunnels, little ramps, and expressive guinea pigs.
- Give the guinea pigs personality through wandering, eating hay, napping, and occasional reactions to clicked objects. The camera follows its own route rather than following a guinea pig.
- Keep a simple day/night toggle fixed in a screen corner.

## Content and interactions

- Combine Hutch and Nest into one section named Home.
- Represent projects as pictures on physical objects in the habitat. Placeholder project images are acceptable initially.
- Clicking a project brings its object closer and opens a readable panel with images, a short description, and links. Closing the panel returns the visitor to the same point in the cage.
- Use wooden icon tokens in Playpen to open small modals containing each interest's icon, name, and short description or existing photo.
- Reveal other content through clickable objects that reflect each section's theme.
- Preserve the underlying JSON content, including the raw information associated with the removed food bowl.

## Confirmed object direction

- Home: a wooden hideaway with the name and short introduction visible at the entrance, a portrait that opens the biography, postcards that reveal experience, and a notebook in the corner for education, courses, and skills.
- Hay Loft: project pictures clipped to strings between wooden supports. Selecting a picture unclips it and brings it forward to readable details; closing returns it to its clip.
- Playpen: wooden icon tokens on a fleece activity mat, opening small interest modals within the portfolio.
- Wheek at Me: a cage-wall mailbox that opens and fans out Email, GitHub, and LinkedIn envelopes.
- Opening content holds the camera and scrolling. Closing restores the same position.

## Confirmed layout and route

Use one open rectangular cage: Home at the front left, Hay Loft at the back left, Playpen at the back right, and contact at the front right. Leave the central floor open for guinea pigs to move between the areas.

Begin with a whole-cage overview, approach Home, rise slightly toward the loft, arc across to Playpen, and finish at the mailbox. Keep familiar landmarks in view during transitions. Give projects the longest steady viewing stretch and let visitors control their pace through scrolling. Use a higher, wider composition on phones, with gentler changes in height.

The user approved creating a rough 3D blockout to evaluate distances, framing, and pacing before detailed assets. Those measurements remain provisional until the blockout is reviewed.

## Constraints

Desktop is the main canvas, but phones should still feel like the same miniature world. Use simpler animation and touch-friendly interactions where needed, and keep all content accessible.

## Out of scope

- Free-roaming game controls.
- A top navigation bar.
- A résumé on the website.
- The food bowl as a visible website element.

## Success

Exploring the site feels like moving through a miniature habitat that is alive. Its guinea pigs and inviting objects make the world enjoyable in its own right, while projects and personal information belong naturally within it and remain readable when opened.

## User-supplied references

- [Lance Stroll](https://www.lancestroll.com/)
- [Lando Norris](https://landonorris.com/)
- [Henry Heffernan](https://henryheffernan.com/)
- [Oryzo](https://oryzo.ai/)

These links record the user's inspiration for a guided experience; they are not an implementation specification.
