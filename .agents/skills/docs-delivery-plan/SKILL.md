---
name: docs-delivery-plan
description: "Use when a selected task or slice needs a delivery plan before implementation, or when its scope, dependencies, owners, or rollout change. Produces docs/09-delivery-plans/task.md with slice scope, requirement links, dependencies, tasks, owners, verification, rollout, and readiness. Never records fictional dates, estimates, people, or completed tasks, and never replaces the implementation approval plan."
---

# docs-delivery-plan

## Purpose

Write and maintain the delivery plan for one demonstrable slice.
It states what the slice delivers, what blocks it, who owns each interface, and what evidence completes it.
The `sdlc-plan` role in `sdlc-core` writes the implementation approval plan (currently `docs/plans/<task-id>.md`).
This document links that plan. It does not copy its file list or execution strategy.

## Triggers

| Trigger | Action |
|---|---|
| A task is selected for implementation (lifecycle stage `implement`) | Create the plan from the template. |
| A dependency, decision, owner, or interface changes | Update sections 3 and 5 in place. |
| Verification or documentation scope changes | Update section 6. |
| Slice completes or is blocked | Update the artifact state and section 8 with evidence links. |

## Inputs

| Input | Source | When missing |
|---|---|---|
| Task ID and requirement/page IDs | PRD, MD.050, product-owner | Stop; a plan needs at least one requirement link |
| Current behavior evidence | project source, run records | State "not established" in section 2 |
| Decisions and dependencies | decision register, ADRs, owners | `GAP:` row in section 3 with owner |
| Interfaces and contracts | MD.060, MD.070, architecture | `GAP:` row in section 5 |
| Verification scope | `docs/10-testing/test-plan.md` | Section 6 rows stay `NOT RUN` |

## Applicable profiles

All product profiles. Use the stack slice skills named by the selected profile, such as `react-sdlc/react-slice` or `flutter-sdlc/flutter-slice`, in section 4.

## Authority

- Read: PRD, MD.050, architecture, ADRs, test plan, implementation approval plan.
- Write: `docs/09-delivery-plans/<TASK_ID>.md` (or the mapped path) only, plus traceability through `sdlc-core/doc-coherence`.
- Execute: `plugins/docs-architect/skills/docs-scaffold/scripts/check-structure.mjs` with plain `node`.
- Needs human approval: scope, sequencing, owners, rollout route, and the `accepted` state.

## Procedure

1. Resolve the path from the `delivery-plan` row in `docs/README.md`; else use `docs/09-delivery-plans/<TASK_ID>.md`.
2. If an existing project keeps plans in another folder, use that folder and add the mapping row. Do not duplicate plans.
3. If the file exists, go to step 6. Otherwise generate it without overwriting:

   ```text
   node plugins/docs-architect/skills/docs-scaffold/scripts/check-structure.mjs skeleton \
     --kind delivery-plan --param TASK_ID=<id> --param TASK_TITLE="<title>" \
     --out docs/09-delivery-plans/<TASK_ID>.md
   ```

4. Keep the eight sections from `plugins/docs-architect/skills/docs-delivery-plan/templates/delivery-plan.md`:

   ```text
   1 Scope and requirement links      5 Owners and interfaces
   2 Current state and acceptance     6 Verification and documentation impact
   3 Decisions and dependencies       7 Rollout and recovery
   4 Vertical slices and tasks        8 Risks, gaps and completion evidence
   ```

5. Order section 4 as a vertical slice: data, API, client model, state, UI, tests, documents. Integrate one real journey early.
6. For an update, edit only affected rows. Keep earlier decisions and their dates as recorded by their owners.
7. Set the artifact state to `not started`, `in progress`, `blocked`, or `accepted`. Only the delivery owner sets `accepted`.
8. Link evidence in section 8. Never mark a task done without a run record, review, or merged change reference.
9. Apply the `sdlc-core/doc-coherence` procedure for new task-to-requirement links.
10. Run the structure check. Fix every FAIL in place.

In section 3, name the task IDs that genuinely block each task. Continue tasks whose blockers are resolved.
In section 4, make each slice independently demonstrable or verifiable. Use an early thin integration to test the riskiest interface.
Keep each slice small enough for its implementation, verification, and handoff context to remain clear.
For wide mechanical refactors, sequence compatible expansion, caller migration, then removal after all callers migrate.
If intermediate changes cannot pass alone, record an integration branch and the final verification gate explicitly.
Keep these details inside the existing eight sections. Publishing tracker issues remains a separate authorized action.

## Outputs

| Output | Path |
|---|---|
| Delivery plan | `docs/09-delivery-plans/<TASK_ID>.md` (or the mapped path) |
| Report | Scope, blockers with owners, artifact state, check results |

## Checks

| Check | Command or method | PASS condition |
|---|---|---|
| Structure | `node plugins/docs-architect/skills/docs-scaffold/scripts/check-structure.mjs check --kind delivery-plan --file <plan> --root <project>` | Exit 0; eight sections and tables present |
| Readiness | Same command with `--ready` | No placeholder, unfinished marker, or malformed `GAP:` |
| Requirement links | Read section 1 | Every row cites an existing FR, QR, or page ID |
| No fiction | Read sections 4 and 8 | No invented date, estimate, person, or completion claim |

Unrun checks report `NOT RUN`.

## Failure handling

| Failure | Response |
|---|---|
| Missing decision | Add a section 3 row with owner and the blocked task IDs. Continue independent tasks. |
| Requirement absent from the PRD | Stop that row. Request the requirement from `docs-architect/docs-product-prd`. |
| Conflicting implementation plan | Report the conflict to the delivery owner. Do not edit `docs/plans/`. |
| Structure check FAIL | Restore the section or table in place. |

## Owner

Skill maintenance: `dev-brain-maintainer`. Document acceptance: `technical-owner` as delivery owner, with `product-owner` for scope.

## Provenance

Authored for Dev Brain on 2026-11-12 from DEV-BRAIN-PLAN.md section 5, `workflow/documentation.md`, and the catalog `delivery-plan` sections.
Referenced from repo [mattpocock/skills](https://github.com/mattpocock/skills/blob/5863806dd4e15c63174bee4e7515a4256792ecfa/skills/engineering/to-tickets/SKILL.md) — independently verifiable slices, explicit blocking dependencies, and expand-migrate-contract refactors.
Methods adapted in owned words. No upstream files were copied.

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
