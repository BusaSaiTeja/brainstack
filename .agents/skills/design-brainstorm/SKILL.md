---
name: design-brainstorm
description: "Use when a new or changed web or Flutter page needs layout and interaction alternatives before its direction enters MD.050. Produces docs/02-application-design/design-brainstorm/PAGE-ID.md with comparable options, state coverage, comparison, selection rationale, and promotion links, plus the folder index. Never stores records under explanations/, invents alternatives to fill a quota, or marks a direction selected without the owner's decision."
---

# design-brainstorm

## Purpose

Explore meaningful alternatives for one page before its direction becomes contract.
Compare options under the same task, data, access, and device constraints.
Promote the selected direction into MD.050 and the design system. Keep rejected options as rationale.
The record holds exploration. MD.050 and the design system hold the implementation contract.

```text
PRD page inventory -> Constraints -> Option A | Option B | (Option C)
      -> State coverage -> Comparison -> Owner selection
      -> MD.050 page block + design-system patterns + traceability
```

## Triggers

- Application design adds a new page or a consequential page change.
- A page direction is disputed or uncertain.
- Platform targets differ for a page, for example web console and Flutter phone.
- `sdlc-core/ui-ux-review` finds a structural interaction problem, not a polish defect.

Do not use this skill for polish of an approved page. Use `sdlc-core/ui-ux-review`.
For an approved reusable pattern, record reuse and the focused alternatives considered.

## Inputs

| Input | Source | Required |
|---|---|---|
| Stable page ID and requirement IDs | PRD and page inventory | Yes; stop when absent |
| Journeys, actors, access rules | PRD and MD.050 scope sections | Yes |
| Platform target | Platform ADR: web or Flutter | Yes |
| Design-system constraints | `docs/08-design-system/` | When present; otherwise `GAP` for `sdlc-core/design-system` |
| Data, API, and storage constraints | OpenAPI, MD.070, access rules | When the page reads or writes data |
| Current interface evidence | Existing page source and captures | When the page exists |

## Applicable profiles

| Profile | Execution skill and constraints |
|---|---|
| `web-react`, `web-react-pwa`, `web-nextjs` | `sdlc-core/ui-ux-web`; browser input, keyboard, responsive layout, offline states for PWA. |
| `mobile-flutter-bloc` | `sdlc-core/ui-ux-mobile`; touch, back navigation, safe areas, text scaling, lifecycle states. |
| `backend-oracle-ords`, `universal` | `NOT APPLICABLE` unless the product has a user interface. |

## Authority

| Action | Limit |
|---|---|
| Read | PRD, MD.050, design system, contracts, current page source and captures. |
| Execute | Local prototypes and captures in a disposable location. |
| Write | `docs/02-application-design/design-brainstorm/<PAGE-ID>.md`, its `README.md` index, and `assets/`. |
| Needs human approval | Selection of a direction, use of production screenshots, external design tools that upload content. |
| Never | Write under `explanations/`, edit MD.050 or product source directly, include personal data, commit. |

Promotion edits to MD.050 go through `docs-architect/docs-application-design`.

## Procedure

1. Confirm the page ID, requirement IDs, and platform target. Stop when the page ID is missing.
2. Open the existing record for the page when present. Update it in place.
3. Otherwise copy `profiles/documents/design-brainstorm-page.md` to the page record path.
4. Fill section 1 with users, task, entry and exit, authority, completion, and failure recovery.
5. Fill section 2 with tokens, reusable patterns, data density, input methods, and device targets.
6. Keep business, permission, API, and storage constraints visible in section 2.
7. Select one primary authoring source for the platform, per `workflow/design.md`.
8. Prepare representative content with realistic volume. Use sanitized or synthetic values only.
9. Write Option A with layout, hierarchy, navigation, action feedback, and draft handling.
10. Write Option B with a different layout or interaction model, not a different palette.
11. Add another option only for a real uncertainty. Otherwise record why two options suffice.
12. Draw each option as an ASCII wireframe. Use supported captures or prototypes when needed.
13. Name each asset `assets/<PAGE-ID>-<option>.<ext>`. Label its evidence status.
14. Fill the state table for every option. Write justified `NOT APPLICABLE` for irrelevant rows.
15. Fill the comparison table with evidence for each assessment.
16. Recommend a direction with reasons and risks. Leave the status as reviewed.
17. Record the owner's decision. Set status selected only after that record exists.
18. Promote the selected direction through `docs-architect/docs-application-design` into the MD.050 page block.
19. Send new tokens, components, or patterns to `sdlc-core/design-system`.
20. Send requirement, page, and record links to `sdlc-core/doc-coherence`.
21. Update the index from `templates/brainstorm-index.md`.

Wireframe example:

```text
+--------------------------------------------------+
| Page title                  [Filter] [New item]  |
+--------------------------------------------------+
| Summary: 3 pending | 12 approved | 1 rejected    |
+------------+-------------------------------------+
| List       | Detail of selected record           |
| > Row 1    | Fields, status, history             |
|   Row 2    | [Approve] [Reject] (with reason)    |
+------------+-------------------------------------+
```

Status values come from the page template: exploring, reviewed, selected, superseded.

## Outputs

- `docs/02-application-design/design-brainstorm/<PAGE-ID>.md`, using `profiles/documents/design-brainstorm-page.md`.
- `docs/02-application-design/design-brainstorm/README.md`, using `templates/brainstorm-index.md`.
- `docs/02-application-design/design-brainstorm/assets/<PAGE-ID>-<option>.<ext>` only when needed.
- Promotion requests to the MD.050 writer, the design system, and traceability.

Placement follows `workflow/documentation.md` and DESIGN-13 in `rules/standards/design.md`.

## Checks

| ID | Check | PASS condition |
|---|---|---|
| C1 | Placement | The record path is under `docs/02-application-design/design-brainstorm/` and not under `explanations/`. |
| C2 | Template structure | The record has the document-control table and the ten template sections in order. |
| C3 | Distinct options | Options differ in layout or interaction model, or the record justifies a single reuse. |
| C4 | Same constraints | All options use the same task, content, access rules, and device targets. |
| C5 | State coverage | Every state row has behavior or justified `NOT APPLICABLE` for each option. |
| C6 | Evidence labels | Each capture, prototype, and assessment states its evidence status. |
| C7 | Selection authority | Status selected appears only with a recorded owner decision. |
| C8 | Promotion | The selected direction links to its MD.050 page block, design-system entries, and traceability. |
| C9 | Index | The README index lists the page, its status, and its selected direction. |
| C10 | Data hygiene | Records and assets contain no credentials or personal data. |

## Failure handling

| Condition | Action |
|---|---|
| Page ID or requirement IDs missing | Stop. Request them from `product-owner` through the PRD writer. |
| Design system absent | Record `GAP` for `sdlc-core/design-system`. Explore with stated assumptions. |
| API or data contract undecided | Record `GAP` with the service owner role. Do not invent fields. |
| Owner decision pending | Keep status reviewed. Record the open decision in section 10. |
| Only one sensible option exists | Record reuse and the focused alternatives considered. |
| Platform target changes later | Mark the record superseded. Start a new record version. |

## Owner

Skill owner: `dev-brain-maintainer`. Direction decision: `product-owner`.
Technical feasibility review: `technical-owner`.

## Provenance

Authored for Dev Brain on 2026-11-12 from DEV-BRAIN-PLAN.md section 4 (Design skill selection) and section 5 (Product documentation).
Uses `profiles/documents/design-brainstorm-page.md`, `workflow/design.md`, and `workflow/documentation.md`.
No upstream method is adapted. No upstream files were copied. Registry status: `authored`.

<!-- dev-brain:export -->
## Exported shared resources

Repository paths named in this skill resolve inside this folder under `shared/`.

| Repository path | Exported copy |
|---|---|
| `DEV-BRAIN-PLAN.md` | `shared/DEV-BRAIN-PLAN.md` |
| `plugins/sdlc-core/skills/design-system/SKILL.md` | `shared/plugins/sdlc-core/skills/design-system/SKILL.md` |
| `plugins/sdlc-core/skills/design-system/templates/components.md` | `shared/plugins/sdlc-core/skills/design-system/templates/components.md` |
| `plugins/sdlc-core/skills/design-system/templates/tokens.md` | `shared/plugins/sdlc-core/skills/design-system/templates/tokens.md` |
| `profiles/documents/catalog.json` | `shared/profiles/documents/catalog.json` |
| `profiles/documents/design-brainstorm-page.md` | `shared/profiles/documents/design-brainstorm-page.md` |
| `profiles/documents/nalsoft-structure.json` | `shared/profiles/documents/nalsoft-structure.json` |
| `profiles/documents/test-cases.md` | `shared/profiles/documents/test-cases.md` |
| `profiles/documents/test-plan.md` | `shared/profiles/documents/test-plan.md` |
| `profiles/documents/test-report.md` | `shared/profiles/documents/test-report.md` |
| `profiles/documents/timecapture-structure.json` | `shared/profiles/documents/timecapture-structure.json` |
| `profiles/documents/uat.md` | `shared/profiles/documents/uat.md` |
| `rules/stack/flutter.md` | `shared/rules/stack/flutter.md` |
| `rules/stack/react.md` | `shared/rules/stack/react.md` |
| `rules/standards/design.md` | `shared/rules/standards/design.md` |
| `rules/standards/identity.md` | `shared/rules/standards/identity.md` |
| `rules/universal/security.md` | `shared/rules/universal/security.md` |
| `workflow/code-review.md` | `shared/workflow/code-review.md` |
| `workflow/design.md` | `shared/workflow/design.md` |
| `workflow/documentation.md` | `shared/workflow/documentation.md` |
