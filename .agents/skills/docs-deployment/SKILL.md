---
name: docs-deployment
description: "Use when a product needs its deployment runbook created or changed, or when a release needs its release record written from actual promotion evidence. Produces docs/12-deployment/runbook.md (environments, configuration, compatibility, deployment, smoke checks, recovery, owners) and docs/12-deployment/releases/RELEASE-ID.md. Never runs a deployment, never stores secret values, and never records a release decision on behalf of the release owner."
---

# docs-deployment

## Purpose

Write and maintain the deployment runbook and per-release records.
The runbook states how a release is built, configured, promoted, checked, observed, and recovered.
The release record states what actually happened for one release.
Stack ship skills (`react-sdlc/react-ship`, `flutter-sdlc/flutter-ship`, `api-architect/api-publish`, `schema-architect/schema-promote`) perform deployments.

## Triggers

| Trigger | Action |
|---|---|
| Hosting, store, or service target selected (lifecycle stage `platform` or `foundation`) | Create the runbook from the template. |
| Environment, configuration, migration order, or recovery path changes | Update the affected runbook sections in place. |
| A release is promoted (lifecycle stage `release`) | Write the release record from actual output. |
| An incident changes a recovery step | Update runbook section 6 and link the incident record. |

## Inputs

| Input | Source | When missing |
|---|---|---|
| Targets and environments | architecture chapter 13, operations-owner | `GAP:` row in section 1 |
| Configuration names and protected stores | operations-owner, security-owner | `GAP:` row in section 2; never the secret value |
| Migration order and supported versions | MD.070, MD.060, release-owner | `GAP:` row in section 3 |
| Smoke checks and observation signals | test plan section 11, service record | `GAP:` row in section 5 |
| Actual promotion output | ship skills, CI logs | Release record results stay `NOT RUN` |
| Release decision | release-owner | Decision stays `Pending` |

## Applicable profiles

| Profile | Runbook focus |
|---|---|
| `web-react`, `web-react-pwa` | Identified image or static bundle, VM promotion, worker update for older cached clients |
| `web-nextjs` | Selected static or server mode, direct routes, cache isolation |
| `mobile-flutter-bloc` | Signed builds, internal tracks, staged rollout, symbols, eligible patches, new-release recovery |
| `backend-oracle-ords` | Expand-then-contract schema order, full module redeploy, forward repair |

## Authority

- Read: architecture, contracts, test plan, run records, CI output supplied by the user or ship skills.
- Write: `docs/12-deployment/runbook.md` and `docs/12-deployment/releases/<RELEASE-ID>.md` (or mapped paths) only.
- Execute: `plugins/docs-architect/skills/docs-scaffold/scripts/check-structure.mjs` with plain `node`. It never deploys.
- Needs human approval: promotion authority, recovery strategy, and every release decision (release-owner).

## Procedure

1. Resolve paths from the `deployment-runbook` row in `docs/README.md`; else use catalog defaults.
2. Create a missing runbook without overwriting:

   ```text
   node plugins/docs-architect/skills/docs-scaffold/scripts/check-structure.mjs skeleton \
     --kind deployment-runbook --param PRODUCT_NAME="<name>" --out docs/12-deployment/runbook.md
   ```

3. Keep the seven runbook sections from `plugins/docs-architect/skills/docs-deployment/templates/runbook.md`:

   ```text
   1 Environment and artifact identity       5 Smoke checks and observation
   2 Configuration and protected prereqs     6 Repair, restore and mobile recovery
   3 Compatibility and migration order       7 Owners, escalation and release evidence
   4 Preflight and authorized deployment
   ```

4. Name each secret's protected store. Never write a secret value, token, or connection string with credentials.
5. State when rollback is not instant, such as schema changes and mobile binaries. Record the forward-repair route.
6. For a release, create the record from `plugins/docs-architect/skills/docs-deployment/templates/release-record.md`:

   ```text
   node plugins/docs-architect/skills/docs-scaffold/scripts/check-structure.mjs skeleton \
     --kind deployment-runbook --output "docs/12-deployment/releases/{{RELEASE_ID}}.md" \
     --param PRODUCT_NAME="<name>" --param RELEASE_ID=<id> --out docs/12-deployment/releases/<id>.md
   ```

7. Fill the release record from actual output only. Record artifact identity, brain/profile version, supported versions, migration order, operator role, observations, and recovery outcome.
8. Keep the release decision `Pending` until the release-owner records it.
9. For an update, edit only affected runbook rows. Keep earlier release records unchanged.
10. Apply the `sdlc-core/doc-coherence` procedure to link the release to its run record, UAT record, and requirement IDs.
11. Run the structure checks. Fix every FAIL in place.

## Outputs

| Output | Path |
|---|---|
| Deployment runbook | `docs/12-deployment/runbook.md` |
| Release record | `docs/12-deployment/releases/<RELEASE-ID>.md` |
| Report | Sections changed, release facts recorded with sources, open gaps with owner, check results |

## Checks

| Check | Command or method | PASS condition |
|---|---|---|
| Runbook structure | `node plugins/docs-architect/skills/docs-scaffold/scripts/check-structure.mjs check --kind deployment-runbook --file docs/12-deployment/runbook.md --root <project>` | Exit 0; seven sections and tables present |
| Release record structure | Same command with the release record path | Exit 0 |
| Readiness | Either command with `--ready` | No placeholder, unfinished marker, or malformed `GAP:` |
| Secret exposure | `sdlc-core/secret-scan` on the changed files | No finding |

Unrun checks report `NOT RUN`.

## Failure handling

| Failure | Response |
|---|---|
| Unknown target or authority | `GAP: <item> - owner: release-owner - acceptance: <condition>`. |
| No promotion output | Keep the release record results `NOT RUN`. Do not describe a deployment that did not run. |
| Secret value in an input | Stop. Do not copy it. Report its location to the security-owner. |
| Structure check FAIL | Restore the section or table in place. |

## Owner

Skill maintenance: `dev-brain-maintainer`. Runbook acceptance: `operations-owner`. Release decisions: `release-owner`.

## Provenance

Authored for Dev Brain on 2026-11-12 from DEV-BRAIN-PLAN.md sections 5 and 6 and the catalog `deployment-runbook` sections.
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
