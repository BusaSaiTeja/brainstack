---
name: docs-test-plan
description: "Use when requirements, design, contracts, or a slice need test coverage planned, or when actual verification results or business acceptance must be recorded in a structured document. Produces docs/10-testing/test-plan.md, test-cases.md, runs/RUN-ID.md, and uat/RELEASE-ID.md from the profiles/documents templates. Never manufactures execution results, never marks a required unrun check as passed, and never infers business approval."
---

# docs-test-plan

## Purpose

Own the structure of four testing documents: the plan, the case catalog, run reports, and UAT records.
Verification skills produce actual results. The authorized business owner supplies UAT decisions.
This skill formats those facts. It does not create them.

## Triggers

| Trigger | Action |
|---|---|
| Requirements or design agreed (lifecycle stages `intake`, `design`) | Create or extend the plan and case catalog. |
| A slice changes requirements, UI, API, schema, identity, or deployment | Update affected plan sections and cases in place. |
| A verification run finishes (lifecycle stage `verify`) | Write a run report from the actual output. |
| A release candidate enters UAT (lifecycle stage `release`) | Create the UAT record with decision `Pending`. |
| An incident yields a regression | Add a case and link the incident. |

## Inputs

| Input | Source | When missing |
|---|---|---|
| FR/QR IDs and acceptance criteria | PRD | Section 2 row with `GAP:` |
| Journeys, page IDs, access rules | MD.050, selected brainstorms | Section 5 scenario with `GAP:` |
| Architecture, API, schema, threat contracts | chapter 02, MD.060, MD.070, threat model | Sections 6, 7, 11 rows with `GAP:` |
| Devices, workloads, budgets | product-owner, technical-owner | Section 10 target `GAP:` with owner |
| Environments, accounts, fixtures | operations-owner | Section 4 gap; never real credentials |
| Actual run output | `react-sdlc/react-verify`, `flutter-sdlc/flutter-verify`, `api-architect/api-audit`, `schema-architect/schema-audit` | Run results stay `NOT RUN` |
| UAT observations and decision | business-owner, product-owner | UAT decision stays `Pending` |

## Applicable profiles

All product profiles. Section 3 rows select React, Flutter, Oracle/ORDS, and E2E levels from the selected profiles.
Mark a level `NOT APPLICABLE` with a reason when the profile excludes it.

## Authority

- Read: PRD, MD.050, architecture, contracts, threat model, run output, existing tracker references.
- Write: the four testing document paths only, plus traceability through `sdlc-core/doc-coherence`.
- Execute: `plugins/docs-architect/skills/docs-scaffold/scripts/check-structure.mjs` with plain `node`. It does not run product tests.
- Needs human approval: release criteria, exceptions, and every UAT decision.

## Procedure

1. Resolve paths from the `test-plan`, `test-execution-report`, and `uat-record` rows in `docs/README.md`; else use catalog defaults.
2. Use an existing authoritative test tracker when present. Generate linked views instead of a second case registry.
3. Create missing documents from the shared templates without overwriting:

   | Document | Template | Skeleton command (add `--out <path>`) |
   |---|---|---|
   | Plan | `profiles/documents/test-plan.md` | `skeleton --kind test-plan` |
   | Case catalog | `profiles/documents/test-cases.md` | `skeleton --kind test-plan --output test-cases.md` |
   | Run report | `profiles/documents/test-report.md` | `skeleton --kind test-execution-report --param RUN_ID=<id>` |
   | UAT record | `profiles/documents/uat.md` | `skeleton --kind uat-record --param RELEASE_ID=<id>` |

   Run each command as `node plugins/docs-architect/skills/docs-scaffold/scripts/check-structure.mjs <command>`.
4. Keep the plan's fourteen sections in order. They cover functional, negative, boundary, security, concurrency, identity, offline and lifecycle, accessibility, performance, migration, compatibility, deployment, and recovery checks.
5. Give each case a stable `Case <CASE-ID>: <name>` block with its `Field | Contract` table. Link source tests instead of copying assertions.
6. Write a run report only from actual output. Record content, artifact, environment, and executor identity.
7. Use `PASS`, `FAIL`, `NOT RUN`, or justified `NOT APPLICABLE`. Record blocked prerequisites as `NOT RUN` with the blocker.
8. Never overwrite a failed historical result. Add a re-test run and link the fix.
9. Keep the UAT decision `Pending` until the authorized owner records it. Automated success is not UAT approval.
10. When content changes, mark affected earlier results stale in the new run report.
11. Apply the `sdlc-core/doc-coherence` procedure to link case IDs to FR/QR and page IDs.
12. Run the structure checks. Fix every FAIL in place.

## Outputs

| Output | Path |
|---|---|
| Test plan and case catalog | `docs/10-testing/test-plan.md`, `docs/10-testing/test-cases.md` |
| Run report | `docs/10-testing/runs/<RUN-ID>.md` |
| UAT record | `docs/10-testing/uat/<RELEASE-ID>.md` |
| Report | Changed sections and cases, results recorded with sources, open gaps with owner, check results |

## Checks

| Check | Command or method | PASS condition |
|---|---|---|
| Plan structure | `node plugins/docs-architect/skills/docs-scaffold/scripts/check-structure.mjs check --kind test-plan --file docs/10-testing/test-plan.md --root <project>` | Exit 0; fourteen sections and tables present |
| Case structure | Same, with `--file docs/10-testing/test-cases.md` | Exit 0; every case block has its table |
| Run structure | `check --kind test-execution-report --file <run>` | Exit 0 |
| UAT structure | `check --kind uat-record --file <uat>` | Exit 0 |
| Evidence honesty | Compare each `PASS`/`FAIL` with its cited output | Every result cites actual output; no inferred approval |

Unrun checks report `NOT RUN`.

## Failure handling

| Failure | Response |
|---|---|
| No execution output | Keep results `NOT RUN`. Name the producing skill and owner. |
| Missing budget or environment | `GAP: <item> - owner: <role> - acceptance: <condition>` in sections 4 or 10. |
| Credential or personal data in evidence | Do not copy it. Redact and report the location to the security-owner. |
| Structure check FAIL | Restore the section or table in place. |

## Owner

Skill maintenance: `dev-brain-maintainer`. Plan acceptance: `technical-owner` with `product-owner`.
UAT decision: `business-owner` or the authorized `product-owner` named in the project.

## Provenance

Authored for Dev Brain on 2026-11-12 from DEV-BRAIN-PLAN.md section 5 and `workflow/documentation.md` (testing documents and ownership).
Templates: `profiles/documents/test-plan.md`, `profiles/documents/test-cases.md`, `profiles/documents/test-report.md`, `profiles/documents/uat.md`.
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
