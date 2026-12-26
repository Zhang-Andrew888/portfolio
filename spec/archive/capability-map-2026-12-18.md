# Capability Map: Portfolio Redesign

Status: Approved by the user on December 18, 2026.

Superseded on December 19, 2026 by the [immersive scroll pivot intent](../../docs/intent/immersive-scroll.md) and the new [capability map](../capability-map.md). The cage-route module plan below no longer applies.

Source: [Confirmed statement of intent](../../docs/intent/portfolio-redesign.md), December 18, 2026.

## Objective

Reimagine Andrew's portfolio as one cozy, stylized 3D guinea pig cage that Andrew enjoys exploring. Visitors discover the existing portfolio content through a guided scroll route and inviting physical objects.

## Assumptions for Review

- The confirmed intent supersedes conflicting rules in `CONTEXT.md`: Andrew is the primary audience; Hutch and Nest become Home; education, courses, and skills move into Home's notebook; the top navigation, website résumé, and visible Food Bowl are removed.
- The existing Astro, React, and Three.js project is the starting point. GSAP is requested by the intent but is not installed yet; no dependencies change during specification.
- Existing JSON information is preserved. How any experience content maps to the postcards will be resolved in the content-reveals spec without inventing biographical facts.
- The rough blockout is a review checkpoint before committing to measurements, camera framing, pacing, or detailed assets.

## Modules

| Module id | Responsibility | Depends on |
|---|---|---|
| habitat-stage | One shared cage and scene lifecycle; Home, Hay Loft, Playpen, mailbox, and open central floor; object placement; responsive composition; day/night lighting and corner toggle; rendering capability detection. | — |
| guided-route | Scroll-driven camera choreography from overview through the four areas; longest steady stretch at projects; mobile and reduced-motion behavior; holding and restoring the exact route position while content is open. | habitat-stage |
| content-reveals | Connect existing content to the hideaway, portrait, postcards, notebook, project pictures, interest tokens, and mailbox; object reveal/return behavior; readable DOM panels, keyboard/touch access, focus handling, and access to all content when the 3D experience cannot run. | habitat-stage, guided-route |
| living-herd | Two expressive guinea pigs using the shared cage: wandering, eating hay, napping, and occasional object-click reactions; respond to lighting and motion preferences while keeping content and interactions unobstructed. | habitat-stage, content-reveals |

Build order: **habitat-stage → guided-route → content-reveals → living-herd**.

Dependencies describe ownership: the camera route belongs to guided-route, content presentation belongs to content-reveals, and animal behavior belongs to living-herd. Provider specs will define the scene, route-control, and interaction contracts; consumers will use those contracts without creating reverse dependencies. The camera follows its own route independently of the Herd.

## Review Checkpoints

1. Module boundaries, dependency direction, and build order approved on December 18, 2026.
2. Run Specify → Plan → Tasks → Implement for each module in dependency order, with the skill's human review gates at each phase. Approved module specs live at `spec/SPEC-<module-id>.md`.
3. Establish the rough cage blockout in habitat-stage and evaluate its scroll route in guided-route. Review distances, desktop/phone framing, landmarks, and pacing before detailed asset work. Their initial specs must keep these measurements provisional.

## Initiative Boundaries

- Preserve the underlying JSON content, including information formerly displayed in the Food Bowl. Keep all content accessible and readable on desktop and phones.
- Keep the confirmed object direction and route: front-left Home → back-left Hay Loft → back-right Playpen → front-right mailbox, beginning with an overview.
- Exclude free-roaming game controls, a top navigation bar, a résumé on the website, and the Food Bowl as a visible element.
- Do not treat the current Plain Mode or other presentation rules as retained requirements by default. Resolve their relationship to accessibility, reduced motion, and fallback behavior during module specification.
- Map approval authorizes module specification. Each subsequent Specify → Plan → Tasks → Implement phase retains its own human review gate.

## Module Specifications

- [habitat-stage — V1](../SPEC-habitat-stage.md): specification, technical plan, and task breakdown approved on December 18, 2026; implemented in the codebase per the user.
  The V1 blockout is built and verified for review, with evidence and open findings in the [blockout verification](../../docs/reviews/habitat-stage-blockout.md).
  The user reports implementation/review complete and has directed this conversation to proceed to guided-route. Existing verification findings remain recorded; this note does not mark their individual acceptance items resolved.
- [guided-route — V1](../SPEC-guided-route.md): specification approved on December 18, 2026; GR01–GR11 are present on the supplied base. [GR12 moving-blockout evidence](../../docs/reviews/guided-route-blockout.md) records the production matrix, automated passes, unresolved browser failures, and missing native-setting/device coverage. Andrew's route approval remains pending; this is not full module approval.
- content-reveals, living-herd: not yet specified.

## Resume Point for This Conversation

Current phase: **guided-route — moving-blockout review pending**. GR12 verification/documentation is recorded separately from approval in the [moving-blockout review](../../docs/reviews/guided-route-blockout.md). Resolve or explicitly defer its focused findings and obtain Andrew's judgment before detailed assets or later capability implementation. The existing planning/task files remain unchanged by this verification delivery.
