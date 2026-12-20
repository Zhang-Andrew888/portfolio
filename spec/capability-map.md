# Capability Map: Immersive Scroll

Status: Approved by the user on December 19, 2026 (Gate 1).

Source: [immersive scroll intent](../docs/intent/immersive-scroll.md), confirmed December 19, 2026, including its amendments.
Shared rules for every feature: [SPEC-shared.md](SPEC-shared.md).
Replaces the [December 18 capability map](archive/capability-map-2026-12-18.md), kept as history.

## Objective

Turn the portfolio into one long vertical scroll themed as a guinea pig cage.
Every word is readable directly on the page.
Each of the four Sections gets one small, cute 3D Cage Prop, and the Herd lingers at the bottom of Wheek at Me.

## Features

| Id | Responsibility | Depends on | Spec |
|---|---|---|---|
| `scroll-sections` | The static HTML page: four Sections (Home with About and Education & Skills, The Hay Loft, The Playpen, Wheek at Me), the slim nav with a phone hamburger menu, Plain Mode, one Day palette, the empty Prop Slots and the Cage Floor, and removal of the Resume, Night, the Habitat Stage and the Guided Route from the page. | none | [SPEC-scroll-sections.md](SPEC-scroll-sections.md) |
| `section-stage` | The single hydrated 3D island: one fixed transparent canvas drawing into every Prop Slot and the Cage Floor, the pop-up on entering a Section, idle and on-demand rendering, lighting, and every fallback. | `scroll-sections` (slot markup) | [SPEC-section-stage.md](SPEC-section-stage.md) |
| `cage-props` | The four themed Cage Props: the hidey house, the hay rack, the tunnel and ball, and the mailbox, each with its idle motion. | `section-stage` (prop contract) | [SPEC-cage-props.md](SPEC-cage-props.md) |
| `wheek-herd` | The two Piggies living on the Cage Floor in Wheek at Me: arrival, wandering, munching and napping. | `section-stage` (scene contract), `scroll-sections` (Cage Floor markup) | [SPEC-wheek-herd.md](SPEC-wheek-herd.md) |

No two features depend on each other in both directions.

## Requirement coverage

| Requirement from the intent | Owner |
|---|---|
| One long vertical scroll, four cage-themed Sections, Education & Skills inside Home | `scroll-sections` |
| All content readable directly on the page | `scroll-sections` |
| One cute themed 3D element per Section | `cage-props` (models), `section-stage` (drawing) |
| Desktop: the element pops up at the side while its Section is in view | `section-stage` (pop-up), `scroll-sections` (side column) |
| Phones: a smaller element pops up below the Section heading | `section-stage` (pop-up), `scroll-sections` (slot placement) |
| The Herd only at the bottom of Wheek at Me, in the background | `wheek-herd`, `scroll-sections` (Cage Floor) |
| Phones: the Herd sits below the contact icons | `scroll-sections` (Cage Floor placement), `wheek-herd` |
| One Day palette, no Day/Night toggle (amended) | `scroll-sections`, shared |
| Resume removed (amended) | `scroll-sections` |
| Plain Mode stays (amended) | `scroll-sections` (toggle), `section-stage` (hides 3D) |
| Slim nav with a phone hamburger menu (amended) | `scroll-sections` |
| Desktop is the main canvas, phones feel like the same cage | shared |
| JSON content and the closed sets of Projects and Interests unchanged | shared |
| Habitat Stage code reused only where it helps | `section-stage`, `wheek-herd`; unused code removed in `section-stage` |
| 3D elements and the Herd never get in the way of content | shared, verified in every feature |

Out of scope, per the intent: a camera route, scroll lock or pinned choreography, free-roaming controls, click-to-reveal objects, panels and modals, and Piggies outside Wheek at Me.
