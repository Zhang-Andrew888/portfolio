# Andrew Zhang's Portfolio

A personal portfolio site that shows recruiters and fellow developers who Andrew is, what Andrew has built, and what Andrew loves outside of code.
The site is themed around guinea pigs, Andrew's spirit animal.

## Precedence

The site is one long vertical scroll themed as a guinea pig cage, with a small 3D Cage Prop per Section.
Where this file disagrees with the approved intent, the approved intent wins:

1. [Immersive scroll pivot intent](docs/intent/immersive-scroll.md), confirmed December 19, 2026, with its amendments.
2. The immersive scroll specs listed in the [capability map](spec/capability-map.md), with [SPEC-shared.md](spec/SPEC-shared.md).
3. This file, for everything those do not change.
A proposed plan/task list does not authorize implementation before its review gate.

Superseded and kept only as history: the [December 18 portfolio redesign intent](docs/intent/portfolio-redesign.md), the [December 18 capability map](spec/archive/capability-map-2026-12-18.md), the [Guided Route V1 spec](spec/SPEC-guided-route.md) with its plan and tasks in `tasks/archive/`, and the [Habitat Stage V1 spec](spec/SPEC-habitat-stage.md), whose code is reused only where it helps render the 3D elements or the Herd.

The four cage-themed Sections are Home (including About and Education & Skills), The Hay Loft (Projects), The Playpen (Interests) and Wheek at Me (Contact).
The navigation has one link per Section and folds into a hamburger menu on phones.
All content remains readable without JavaScript or WebGL.
The closed sets of Projects and Interests remain hand-curated.

## Language

**Cage Prop**:
The one small, themed 3D element that belongs to a Section: the hidey house in Home, the hay rack in The Hay Loft, the tunnel and ball in The Playpen, and the mailbox in Wheek at Me.
_Avoid_: widget, model (in copy)

**Prop Slot**:
The reserved box in a Section where its Cage Prop is drawn, beside content on desktop and below the Section heading on phones.

**Cage Floor**:
The full-width band below the contact links in Wheek at Me where the Herd lives.

**Visitor**:
Anyone viewing the site, chiefly a recruiter or a fellow developer.
_Avoid_: User, reader

**Project**:
A piece of software Andrew built or contributed to, shown on the site.
The set of Projects is hand-curated and closed: only the seven listed below appear, and nothing is pulled in automatically from GitHub.
_Avoid_: Repo, work

**Featured Projects** (the closed set):
Ember, Mavuno, Anabel's Grocery, Waldo Guidewire Policy, Burger.AI, AnyCard, Menuvo.

**Section**:
One of the four top-level parts of the single scrolling page, in this order: Home, The Hay Loft (Projects), The Playpen (Interests), Wheek at Me (Contact).
Home contains About and Education & Skills.
_Avoid_: Page, tab

**Habitat**:
The site presented as one guinea pig living space containing the four Sections.
_Avoid_: Theme, world

**Plain Label**:
The ordinary name shown directly beneath a themed Section heading: Projects beneath The Hay Loft, Interests beneath The Playpen, and Contact beneath Wheek at Me.
Home uses Andrew's name as its heading and has no Plain Label.

**Plain Mode**:
A Visitor-controlled setting ("Skip the hay") that hides the Cage Props and the Herd, collapses the Prop Slots and Cage Floor, and stops their motion without changing any content.
_Avoid_: Recruiter mode, boring mode

**Day**:
The Habitat's single warm hay-and-cream daylight palette.
It ignores the system color setting and has no mood toggle.
_Avoid_: Light mode, dark mode, theme

**Herd**:
The two guinea pig characters who live in the Habitat, one modeled on each of Andrew's two real guinea pigs.
Each member of the Herd is a **Piggie**.
The Herd appears only on the Cage Floor in Wheek at Me, arriving once per visit and then wandering, munching and napping while in view.
With reduced motion, both Piggies remain still.
_Avoid_: Mascot (implies a single character), pets

**Interest**:
Something Andrew loves outside of code, shown in the Interests Section.
Hobbies and animals are both Interests: reading, cooking, baking, hiking, weightlifting, classical music, side questing and exploring, photography, cats, and guinea pigs.
Each Interest is shown as an icon with one **Excerpt**.
_Avoid_: Hobby (as a separate category from animals)

**Excerpt**:
The single short artifact attached to an Interest: either a line or two on why Andrew loves it, or one photo of something about it.
_Avoid_: Blurb, card, gallery

**Headline Project**:
One of the three Featured Projects given the most prominence in The Hay Loft: Ember, Burger.AI, and Waldo Guidewire Policy.
The other four are shown at a smaller size.

**Contribution**:
What Andrew personally built on a Project, stated as outcomes.
Every Project has one, and it is the first thing a Visitor reads after the Project's one-liner, because most Projects are team efforts.
_Avoid_: Role, responsibilities

**Context Badge**:
The circumstance a Project was made in: Hackathon, Hack4Impact client project, Course project, or Solo.

**Course**:
A university course Andrew has taken, shown in Home's Education & Skills as its course number followed by its name (e.g. "CS 5470 - ...").
_Avoid_: Class

**Skill**:
A technology Andrew works with, shown in Home's Education & Skills as an icon and a name, with no proficiency level.
Every Skill belongs to exactly one **Skill Group**: Languages, Frameworks, Infrastructure & Tools, or ML.
_Avoid_: Tech, tool (as the umbrella term)

**Source Link**:
A link from a Project to its public code repository.
A Project whose repository is private (Mavuno) has no Source Link.

## Relationships

- A **Project** has exactly one **Contribution**, exactly one **Context Badge**, and zero or one **Source Link**
- The site is one page made of **Sections**; the Projects Section holds every **Featured Project** and the Interests Section holds every **Interest**
- Every **Section** has one **Cage Prop** drawn inside its **Prop Slot**, never covering content
- The **Herd** lives only on the **Cage Floor** below the contact links in Wheek at Me, never covering content
- Home holds Andrew's education, every **Course**, and every **Skill** grouped by **Skill Group**
- An **Interest** has exactly one icon and exactly one **Excerpt**
- **Plain Mode** changes presentation only, never which **Projects** or **Interests** are shown
- A **Project** may live under Andrew's account, a teammate's account, or an organization's account

## Example dialogue

> **Recruiter:** "Can I see the code for Mavuno?"
> **Andrew:** "Mavuno's repository is private to Cornell Hack4Impact, so that Project has no Source Link - the card describes what I built instead."

## Flagged ambiguities

- "inmybeli" was used for the recipe-sharing iOS app - resolved: the site calls it **Menuvo**, matching its repository and product name.
