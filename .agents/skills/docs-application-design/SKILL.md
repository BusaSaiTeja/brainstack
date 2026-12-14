---
name: docs-application-design
description: "Use when a product needs its MD.050 application design created or changed, including promoting a selected page brainstorm. Produces docs/02-application-design/APP-MD050-Application-Design.md in the captured TimeCapture structure with one stable-ID page block per approved page. Never invents pages, never copies TimeCapture business pages, and never claims implementation or approval."
---

# docs-application-design

## Purpose

Write and maintain the MD.050 application design: scope, access, shared rules, end-to-end flows, page blocks, boundaries, decisions, and traceability.
It turns PRD requirements and selected page directions into a reviewable screen-level contract.
`docs-architect/docs-prd` is the legacy MD.050 writer with an older ten-column field contract. Do not mix the two formats in one document.

## Triggers

| Trigger | Action |
|---|---|
| PRD agreed for a slice (lifecycle stage `design`) | Create the MD.050 or add the slice's page blocks. |
| A page brainstorm reaches `Selected` | Promote the selected direction into its page block. |
| Access, flow, page, or shared-rule change | Update the affected sections in place. |
| A decision-register item is resolved | Update the register row and every page that cites it. |

## Inputs

| Input | Source | When missing |
|---|---|---|
| PRD with FR/QR/D IDs | `docs-architect/docs-product-prd` output | Stop; request the PRD first |
| Approved page inventory with stable page IDs | product-owner | `GAP:` in 1.1; no page block is written |
| Selected brainstorm directions | `docs/02-application-design/design-brainstorm/<PAGE-ID>.md` from `sdlc-core/design-brainstorm` | Page block records `GAP:` for the undecided layout |
| Permission and action rules | product-owner, security-owner | `GAP:` rows in section 1.3 tables |
| Current versus required evidence | project source, legacy evidence | Label the claim as target design only |

## Applicable profiles

All product profiles. Web and Flutter use the same document and the same brainstorm folder.
Structure profile: `nalsoft-timecapture-v1` in `profiles/documents/timecapture-structure.json`.

## Authority

- Read: PRD, brainstorm records, design-system documents, `profiles/documents/timecapture-structure.json`, `profiles/documents/design-brainstorm-page.md`.
- Write: the MD.050 path only, plus traceability updates through `sdlc-core/doc-coherence`.
- Execute: `plugins/docs-architect/skills/docs-scaffold/scripts/check-structure.mjs` with plain `node`.
- Needs human approval: page inventory, selected directions, access rules, decision resolutions, and any `accepted` state.

## Procedure

1. Resolve the path from the `application-design` row in `docs/README.md`; else use the catalog default.
2. If the document exists, go to step 6. If only a legacy `docs-prd` document exists, keep it and ask the product-owner which document is authoritative.
3. Generate the skeleton without overwriting:

   ```text
   node plugins/docs-architect/skills/docs-scaffold/scripts/check-structure.mjs skeleton \
     --kind application-design --param PRODUCT_NAME="<name>" --param APP_CODE=<code> \
     --out docs/02-application-design/<APP_CODE>-MD050-Application-Design.md
   ```

4. Keep this top-level order:

   ```text
   <Product> — Application Design Document   (document control, Version history)
   1. Introduction and scope      1.1 coverage, 1.2 navigation, 1.3 access and record scope, 1.4 shared rules
   2. End-to-end flows            (Journey | Flow | Completion condition)
   Transactions                   ## Page <N>: <approved page>, one block per approved page
   Other information              data/integration boundaries, design boundaries, verification, decision register
   Traceability                   (Design | Requirements | Principal evidence ...)
   ```

5. Write one page block per approved page, in page-number order:
   - First line: the stable ID code span, role, and requirement IDs, for example `` `LT-P03` · List · FR-02, FR-05 ``.
   - Then labelled paragraphs that keep current, required, and target claims apart: **Current behavior**, **Target design**, **Acceptance checks**, **Current gaps**.
   - Add a table only when the page needs one, such as `Action / rule | Design`.
6. To promote a brainstorm, read its "Selected direction / decision" row and its section 9.
   Copy the selected contract into the page block and link the record. Keep rejected options in the record only.
7. For an update, edit only the affected page blocks and shared sections. Append a Version history row.
8. Never renumber pages. A withdrawn page keeps its number and states `Withdrawn` with a pointer to its replacement.
9. Apply the `sdlc-core/doc-coherence` procedure for every page, requirement, and decision link that changed.
10. Run the structure check. Fix every FAIL in place.

## Outputs

| Output | Path |
|---|---|
| Application design | `docs/02-application-design/<APP_CODE>-MD050-Application-Design.md` (or the mapped path) |
| Brainstorm links | Page blocks link `docs/02-application-design/design-brainstorm/<PAGE-ID>.md` |
| Traceability changes | Through `sdlc-core/doc-coherence` |
| Report | Pages added or changed, promoted brainstorms, open `GAP:` items with owner, check results |

## Checks

| Check | Command or method | PASS condition |
|---|---|---|
| Structure | `node plugins/docs-architect/skills/docs-scaffold/scripts/check-structure.mjs check --kind application-design --file <MD050> --root <project>` | Exit 0; page blocks have matching stable IDs; numbers only increase |
| Readiness | Same command with `--ready` | No placeholder, unfinished marker, or malformed `GAP:` |
| Brainstorm promotion | Compare each promoted page with its record's selected direction | Every promoted page links a record whose status is `Selected` |
| Traceability | `sdlc-core/doc-coherence` checks | Every page ID resolves to requirements |

Unrun checks report `NOT RUN`.

## Failure handling

| Failure | Response |
|---|---|
| Page not in the agreed inventory | Do not write the block. Raise `GAP:` to product-owner. |
| Brainstorm not selected | Write the page's layout as `GAP:` with the design owner. Do not choose an option. |
| PRD and MD.050 disagree | Add a decision-register row with an owner. Do not edit the PRD from this skill. |
| Structure check FAIL | Restore the structure in place. Never delete authored content to pass. |

## Owner

Skill maintenance: `dev-brain-maintainer`. Document acceptance: `product-owner`; `security-owner` for section 1.3.

## Provenance

Authored for Dev Brain on 2026-11-12 from DEV-BRAIN-PLAN.md section 5 and `workflow/documentation.md`.
Structure source: `profiles/documents/timecapture-structure.json`.
Page-block labels adapt labels read in the TimeCapture reference (Target design, Acceptance checks, Current gaps). The checker enforces only the stable-ID line.
No upstream method was adapted. No upstream files were copied.

<!-- dev-brain:export -->
## Exported shared resources

Repository paths named in this skill resolve inside this folder under `shared/`.

| Repository path | Exported copy |
|---|---|
| `DEV-BRAIN-PLAN.md` | `shared/DEV-BRAIN-PLAN.md` |
| `plugins/docs-architect/skills/docs-delivery-plan/SKILL.md` | `shared/plugins/docs-architect/skills/docs-delivery-plan/SKILL.md` |
| `plugins/docs-architect/skills/docs-delivery-plan/templates/delivery-plan.md` | `shared/plugins/docs-architect/skills/docs-delivery-plan/templates/delivery-plan.md` |
| `plugins/docs-architect/skills/docs-deployment/SKILL.md` | `shared/plugins/docs-architect/skills/docs-deployment/SKILL.md` |
| `plugins/docs-architect/skills/docs-deployment/templates/release-record.md` | `shared/plugins/docs-architect/skills/docs-deployment/templates/release-record.md` |
| `plugins/docs-architect/skills/docs-deployment/templates/runbook.md` | `shared/plugins/docs-architect/skills/docs-deployment/templates/runbook.md` |
| `plugins/docs-architect/skills/docs-operations/SKILL.md` | `shared/plugins/docs-architect/skills/docs-operations/SKILL.md` |
| `plugins/docs-architect/skills/docs-operations/templates/incident.md` | `shared/plugins/docs-architect/skills/docs-operations/templates/incident.md` |
| `plugins/docs-architect/skills/docs-operations/templates/retirement.md` | `shared/plugins/docs-architect/skills/docs-operations/templates/retirement.md` |
| `plugins/docs-architect/skills/docs-operations/templates/service.md` | `shared/plugins/docs-architect/skills/docs-operations/templates/service.md` |
| `plugins/docs-architect/skills/docs-scaffold/SKILL.md` | `shared/plugins/docs-architect/skills/docs-scaffold/SKILL.md` |
| `plugins/docs-architect/skills/docs-scaffold/scripts/check-structure.mjs` | `shared/plugins/docs-architect/skills/docs-scaffold/scripts/check-structure.mjs` |
| `plugins/docs-architect/skills/docs-scaffold/scripts/check-structure.test.mjs` | `shared/plugins/docs-architect/skills/docs-scaffold/scripts/check-structure.test.mjs` |
| `plugins/docs-architect/skills/docs-scaffold/scripts/structure-overlay.json` | `shared/plugins/docs-architect/skills/docs-scaffold/scripts/structure-overlay.json` |
| `plugins/docs-architect/skills/docs-scaffold/templates/AGENTS.template.md` | `shared/plugins/docs-architect/skills/docs-scaffold/templates/AGENTS.template.md` |
| `plugins/docs-architect/skills/docs-scaffold/templates/API.template.md` | `shared/plugins/docs-architect/skills/docs-scaffold/templates/API.template.md` |
| `plugins/docs-architect/skills/docs-scaffold/templates/ARCHITECTURE.template.md` | `shared/plugins/docs-architect/skills/docs-scaffold/templates/ARCHITECTURE.template.md` |
| `plugins/docs-architect/skills/docs-scaffold/templates/CODE_STYLE.template.md` | `shared/plugins/docs-architect/skills/docs-scaffold/templates/CODE_STYLE.template.md` |
| `plugins/docs-architect/skills/docs-scaffold/templates/DATABASE.template.md` | `shared/plugins/docs-architect/skills/docs-scaffold/templates/DATABASE.template.md` |
| `plugins/docs-architect/skills/docs-scaffold/templates/DESIGN_SYSTEM.template.md` | `shared/plugins/docs-architect/skills/docs-scaffold/templates/DESIGN_SYSTEM.template.md` |
| `plugins/docs-architect/skills/docs-scaffold/templates/PRD.template.md` | `shared/plugins/docs-architect/skills/docs-scaffold/templates/PRD.template.md` |
| `plugins/docs-architect/skills/docs-scaffold/templates/SECURITY.template.md` | `shared/plugins/docs-architect/skills/docs-scaffold/templates/SECURITY.template.md` |
| `plugins/docs-architect/skills/docs-scaffold/templates/TESTING.template.md` | `shared/plugins/docs-architect/skills/docs-scaffold/templates/TESTING.template.md` |
| `plugins/docs-architect/skills/docs-scaffold/templates/UX_FLOWS.template.md` | `shared/plugins/docs-architect/skills/docs-scaffold/templates/UX_FLOWS.template.md` |
| `plugins/docs-architect/skills/docs-scaffold/templates/product-docs/README.template.md` | `shared/plugins/docs-architect/skills/docs-scaffold/templates/product-docs/README.template.md` |
| `plugins/docs-architect/skills/docs-security/SKILL.md` | `shared/plugins/docs-architect/skills/docs-security/SKILL.md` |
| `plugins/docs-architect/skills/docs-security/templates/threat-model.md` | `shared/plugins/docs-architect/skills/docs-security/templates/threat-model.md` |
| `plugins/sdlc-core/skills/design-brainstorm/SKILL.md` | `shared/plugins/sdlc-core/skills/design-brainstorm/SKILL.md` |
| `plugins/sdlc-core/skills/design-brainstorm/templates/brainstorm-index.md` | `shared/plugins/sdlc-core/skills/design-brainstorm/templates/brainstorm-index.md` |
| `plugins/sdlc-core/skills/design-system/SKILL.md` | `shared/plugins/sdlc-core/skills/design-system/SKILL.md` |
| `plugins/sdlc-core/skills/design-system/templates/components.md` | `shared/plugins/sdlc-core/skills/design-system/templates/components.md` |
| `plugins/sdlc-core/skills/design-system/templates/tokens.md` | `shared/plugins/sdlc-core/skills/design-system/templates/tokens.md` |
| `plugins/sdlc-core/skills/doc-coherence/SKILL.md` | `shared/plugins/sdlc-core/skills/doc-coherence/SKILL.md` |
| `plugins/sdlc-core/skills/doc-coherence/scripts/check-coherence.ps1` | `shared/plugins/sdlc-core/skills/doc-coherence/scripts/check-coherence.ps1` |
| `plugins/sdlc-core/skills/doc-coherence/scripts/check-coherence.test.mjs` | `shared/plugins/sdlc-core/skills/doc-coherence/scripts/check-coherence.test.mjs` |
| `plugins/sdlc-core/skills/doc-coherence/scripts/migrate-traceability.ps1` | `shared/plugins/sdlc-core/skills/doc-coherence/scripts/migrate-traceability.ps1` |
| `plugins/sdlc-core/skills/doc-coherence/templates/traceability-legacy.schema.json` | `shared/plugins/sdlc-core/skills/doc-coherence/templates/traceability-legacy.schema.json` |
| `plugins/sdlc-core/skills/doc-coherence/templates/traceability.schema.json` | `shared/plugins/sdlc-core/skills/doc-coherence/templates/traceability.schema.json` |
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
