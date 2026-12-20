# Andrew Zhang's Portfolio

A personal portfolio site that shows recruiters and fellow developers who Andrew is, what Andrew has built, and what Andrew loves outside of code.
The site is themed around guinea pigs, Andrew's spirit animal.

## Precedence during the redesign

The site is being redesigned as one long vertical scroll themed as a guinea pig cage, with a small 3D element per Section.
Where this file disagrees with the approved intent, the approved intent wins:

1. [Immersive scroll pivot intent](docs/intent/immersive-scroll.md), confirmed December 19, 2026, with its amendments.
2. The immersive scroll specs listed in the [capability map](spec/capability-map.md), once approved, with [SPEC-shared.md](spec/SPEC-shared.md).
3. This file, for everything those do not change. A proposed plan/task list does not authorize implementation before its review gate.

Superseded and kept only as history: the [December 18 portfolio redesign intent](docs/intent/portfolio-redesign.md), the [December 18 capability map](spec/archive/capability-map-2026-12-18.md), the [Guided Route V1 spec](spec/SPEC-guided-route.md) with its plan and tasks in `tasks/archive/`, and the [Habitat Stage V1 spec](spec/SPEC-habitat-stage.md), whose code is reused only where it helps render the 3D elements or the Herd.

Confirmed pivot vocabulary: four cage-themed Sections, Home (including Education & Skills), The Hay Loft (Projects), The Playpen (Interests) and Wheek at Me (Contact), the **Herd** and each **Piggie**, **Plain Mode**, and every term not listed under "Old presentation" below.

New pivot terms:

- **Cage Prop**: the one small, themed 3D element that belongs to a Section, such as the hidey house in Home. _Avoid_: widget, model (in copy)
- **Prop Slot**: the empty, fixed-size box in a Section where its Cage Prop is drawn.
- **Cage Floor**: the empty, full-width band at the bottom of Wheek at Me where the Herd lives.

Old presentation being migrated, still described below until its replacing task lands:

- Six Places with a Plain Label under each, replaced by four Sections (The Hutch and The Nest become Home; The Food Bowl is no longer a visible Place and its content lives in Home).
- The Herd following the Visitor down the page, replaced by the Herd lingering in the background of Wheek at Me only.
- Day and Night, replaced by the Day palette only: no Night mood and no mood toggle.
- The Resume, removed from the site entirely.
- The six-link navigation, replaced by a slim nav with one link per Section that folds into a hamburger menu on phones.
- Plain Mode stays, but now hides the Cage Props and the Herd and no longer mentions the Resume.

Until the pivot spec lands, the existing HTML Places, header, Resume link and JSON content stay in the page unchanged and usable, including without JavaScript or WebGL.
The closed sets of Projects and Interests and the existing JSON values are not changed by the redesign.

## Language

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
One of the top-level parts of the single scrolling page, in this order: Hero, About, Projects, Education & Skills, Interests, Contact.
_Avoid_: Page, tab

**Habitat**:
The site presented as one guinea pig living space; every Section is a Place in the Habitat.
_Avoid_: Theme, world

**Place**:
The in-Habitat name for a Section: The Hutch (Hero), The Nest (About), The Hay Loft (Projects), The Food Bowl (Education & Skills), The Playpen (Interests), Wheek at Me (Contact).
_Avoid_: Room, area

**Plain Label**:
The ordinary name of a Section (About, Projects, Education & Skills, Interests, Contact), always shown directly beneath its Place name so a Visitor can scan without decoding the theme.

**Plain Mode**:
A Visitor-controlled setting ("skip the hay") that turns down the Habitat's illustrations and motion without changing any content.
_Avoid_: Recruiter mode, boring mode

**Day** / **Night**:
The Habitat's two lighting moods: Day is warm hay-and-cream daylight, Night is a dusky lamplit hutch where the Herd grows sleepy.
They follow the Visitor's system setting, and the Visitor can switch between them; both keep every word fully readable.
Night is provisional: if it does not look good, the Habitat ships Day only.
_Avoid_: Light mode, dark mode, theme

**Herd**:
The two guinea pig characters who live in the Habitat, one modeled on each of Andrew's two real guinea pigs.
Each member of the Herd is a **Piggie**.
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
A university course Andrew has taken, shown in The Food Bowl as its course number followed by its name (e.g. "CS 5470 - ...").
_Avoid_: Class

**Skill**:
A technology Andrew works with, shown in The Food Bowl as an icon and a name, with no proficiency level.
Every Skill belongs to exactly one **Skill Group**: Languages, Frameworks, Infrastructure & Tools, or ML.
_Avoid_: Tech, tool (as the umbrella term)

**Resume**:
Andrew's resume as a downloadable PDF, linked from the navigation and from Wheek at Me, and never hidden by Plain Mode.
Until Andrew supplies the real file, a clearly marked stand-in fills its place.

**Source Link**:
A link from a Project to its public code repository.
A Project whose repository is private (Mavuno) has no Source Link.

## Relationships

- A **Project** has exactly one **Contribution**, exactly one **Context Badge**, and zero or one **Source Link**
- The site is one page made of **Sections**; the Projects Section holds every **Featured Project** and the Interests Section holds every **Interest**
- Every **Section** is exactly one **Place**; every Place except The Hutch carries a **Plain Label**
- The **Herd** is one continuous presence that follows the Visitor down the page; as each **Place** comes into view, a **Piggie** runs to it and settles there without ever covering content
- The Food Bowl holds Andrew's education, every **Course**, and every **Skill** grouped by **Skill Group**
- An **Interest** has exactly one icon and exactly one **Excerpt**
- **Plain Mode** changes presentation only, never which **Projects** or **Interests** are shown
- A **Project** may live under Andrew's account, a teammate's account, or an organization's account

## Example dialogue

> **Recruiter:** "Can I see the code for Mavuno?"
> **Andrew:** "Mavuno's repository is private to Cornell Hack4Impact, so that Project has no Source Link - the card describes what I built instead."

## Flagged ambiguities

- "inmybeli" was used for the recipe-sharing iOS app - resolved: the site calls it **Menuvo**, matching its repository and product name.
