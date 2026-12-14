---
name: docs-product-prd
description: "Use when a product needs its standalone product requirements document created or changed. Produces docs/01-product/APP-PRD.md in the captured TimeCapture ten-section structure with document control, subsections, and requirement acceptance tables. Never designs page layouts, never decides physical schema fields, and never records stakeholder approval."
---

# docs-product-prd

## Purpose

Write and maintain the product PRD: outcomes, users, access principles, scope, requirements, acceptance, risks, and decisions.
The PRD states what the product must achieve and how acceptance is judged.
Page layouts belong to `docs-architect/docs-application-design`. Physical types belong to `schema-architect/schema-model`.
This skill is not `docs-architect/docs-prd`. That legacy name keeps its MD.050 page-design behavior.

## Triggers

| Trigger | Action |
|---|---|
| New product intake (lifecycle stage `intake`) | Create the PRD from the skeleton. |
| Scope, user group, access principle, requirement, or acceptance change | Update the affected sections in place. |
| A decision in section 9 is resolved | Update the decision row and every requirement that cites it. |
| `docs-architect/docs-application-design` reports a requirement gap | Add or correct the requirement, then refresh traceability. |

## Inputs

| Input | Source | When missing |
|---|---|---|
| Product brief, problem, and promise | business-owner, product-owner | `GAP:` in section 1 |
| Actors, outcomes, and measures | product-owner | `GAP:` row in the section 2 table |
| Access model (application ID, groups, scopes, session rules) | product-owner, security-owner | `GAP:` rows in section 3 tables |
| Scope and priorities | product-owner | `GAP:` row in section 4 |
| Business rules and acceptance examples | business-owner | Requirement row with a `GAP:` acceptance cell |
| Risk and decision owners | product-owner | Decision row with `GAP:` owner |
| Existing PRD or legacy evidence | project repository | Treat the project as greenfield and state that in section 1 |

Product parameters: `PRODUCT_NAME`, `APP_CODE`, `APPLICATION_ID`, `PRIMARY_FEATURE`, `PRIMARY_DETAIL`, `DECISION_ACTOR`, `REFERENCE_APP`.
They come from the product. Never copy TimeCapture values into another product.

## Applicable profiles

All product profiles: `web-react`, `web-react-pwa`, `web-nextjs`, `mobile-flutter-bloc`, `backend-oracle-ords`.
Structure profile: `nalsoft-timecapture-v1` in `profiles/documents/timecapture-structure.json`.

## Authority

- Read: the product repository, `profiles/documents/catalog.json`, `profiles/documents/timecapture-structure.json`, `workflow/documentation.md`.
- Write: the PRD path only, plus traceability updates through the `sdlc-core/doc-coherence` procedure.
- Execute: `plugins/docs-architect/skills/docs-scaffold/scripts/check-structure.mjs` with plain `node`.
- Needs human approval: scope, priorities, acceptance criteria, decision resolutions, and any `accepted` state.

## Procedure

1. Resolve the path. Use the `product-prd` row in `docs/README.md` when present; else `docs/01-product/<APP_CODE>-PRD.md`.
2. If a PRD exists at that path, go to step 7. Never create a second PRD.
3. Generate the skeleton without overwriting:

   ```text
   node plugins/docs-architect/skills/docs-scaffold/scripts/check-structure.mjs skeleton \
     --kind product-prd --param PRODUCT_NAME="<name>" --param APPLICATION_ID=<id> \
     --param PRIMARY_FEATURE="<feature>" --out docs/01-product/<APP_CODE>-PRD.md
   ```

4. Fill document control: Product, Document type, File format, Version, Status, Prepared, Revised, Audience, Accountability.
5. Fill the ten sections in order. Keep every subsection and table, including the ones that do not apply:

   ```text
   1. Product summary and problem          6. Quality and control requirements (QR-NN table)
   2. Outcomes and success measures        7. Data ownership and dependencies
   3. Users and access principles          8. Release approach and acceptance
      3.1 .. 3.6 (access, scopes, session, 9. Risks and decisions required (D-NN table)
      provisioning, legacy roles)          10. Supporting documents and change control
   4. Scope and priorities
   5. Functional requirements and acceptance (FR-NN table)
   ```

6. Write each requirement as one testable statement with acceptance criteria. Use `FR-NN`, `QR-NN`, and `D-NN` IDs.
7. For an update, edit only the affected rows and paragraphs. Keep authored wording, IDs, and history.
8. Move `Revised` and `Version` in document control. Never renumber or reuse an ID; mark a dropped requirement `Withdrawn`.
9. Use `NOT APPLICABLE` with a reason for a section that does not apply, such as 3.6 for a greenfield product.
10. Apply the `sdlc-core/doc-coherence` procedure. Update `docs/13-traceability/traceability.json` for every added or changed ID.
11. Run the structure check in the Checks section. Fix every FAIL before you report the PRD as structurally valid.

## Outputs

| Output | Path |
|---|---|
| Product PRD | `docs/01-product/<APP_CODE>-PRD.md` (or the mapped path) |
| Traceability changes | `docs/13-traceability/traceability.json`, through `sdlc-core/doc-coherence` |
| Report | Changed sections, IDs added or changed, open `GAP:` items with owner, check results |

## Checks

| Check | Command or method | PASS condition |
|---|---|---|
| Structure | `node plugins/docs-architect/skills/docs-scaffold/scripts/check-structure.mjs check --kind product-prd --file <PRD> --root <project>` | Exit 0; headings, tables, document control, IDs, links, paths all PASS |
| Readiness | Same command with `--ready` | No placeholder, unfinished marker, or malformed `GAP:` |
| Traceability | `sdlc-core/doc-coherence` checks (`npm run traceability:check` when the project defines it) | Every FR/QR ID resolves; result recorded |
| Scope boundary | Read the diff | No page layout, field type, or approval claim was added |

A check that did not run reports `NOT RUN`. A required check that did not run is never a pass.

## Failure handling

| Failure | Response |
|---|---|
| Missing business fact | Write `GAP: <what> - owner: <role> - acceptance: <condition>` in place. Do not invent it. |
| Structure check FAIL | Restore the missing heading, table, column, or field in place. Do not delete content to pass. |
| Conflict with MD.050 or architecture | Record the conflict as a section 9 decision row with an owner. Do not pick a winner. |
| Checker cannot run (no `node`) | Report the structure check `NOT RUN` and stop short of a readiness claim. |

## Owner

Skill maintenance: `dev-brain-maintainer`. Document acceptance: `product-owner` with `business-owner`.
`security-owner` accepts access principles in section 3.

## Provenance

Authored for Dev Brain on 2026-11-12 from DEV-BRAIN-PLAN.md section 5 and `workflow/documentation.md`.
Structure source: `profiles/documents/timecapture-structure.json` (captured from the TimeCapture PRD, hash-bound).
No upstream method was adapted. No upstream files were copied.

<!-- dev-brain:export -->
## Exported shared resources

Repository paths named in this skill resolve inside this folder under `shared/`.

| Repository path | Exported copy |
|---|---|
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
| `plugins/sdlc-core/skills/arbitration/SKILL.md` | `shared/plugins/sdlc-core/skills/arbitration/SKILL.md` |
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
| `rules/standards/identity.md` | `shared/rules/standards/identity.md` |
| `rules/universal/security.md` | `shared/rules/universal/security.md` |
| `workflow/documentation.md` | `shared/workflow/documentation.md` |
