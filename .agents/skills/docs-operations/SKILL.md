---
name: docs-operations
description: "Use when a product needs its service record created or changed before production, when an incident needs its record written, or when a service or feature retires. Produces docs/14-operations/service.md, incidents/id.md, and retirement.md with ownership, SLOs, alerts, capacity, recovery drills, incident timelines, corrective actions, and retirement evidence. Never performs operational actions and never invents targets, timelines, or causes."
---

# docs-operations

## Purpose

Write and maintain operations documents in three modes: service, incident, and retirement.
`sdlc-core/maintain` owns operational execution. This skill records the obligations and the evidence.

## Triggers

| Trigger | Mode | Action |
|---|---|---|
| Production readiness planned (lifecycle stage `release`) | service | Create the service record. |
| SLO, alert, dependency, certificate, backup, or owner change (stage `operate`) | service | Update the affected rows in place. |
| An incident is declared | incident | Create the incident record and add an index row in service section 5. |
| Incident corrective action completes | incident | Update the action row with evidence. |
| Retirement decided | retirement | Create the retirement record and link it from service section 6. |

## Inputs

| Input | Source | When missing |
|---|---|---|
| Service targets and indicators | product-owner, operations-owner | `GAP:` target in section 1 |
| Alerts, dashboards, escalation routes | operations-owner | `GAP:` row in section 2 |
| Backup method and recovery targets | operations-owner, data owner | `GAP:` row in section 4; drill result `NOT RUN` |
| Incident facts and timeline | incident owner, logs, monitoring | Mark estimates; label an unconfirmed cause as a hypothesis |
| Retirement decision and data rules | business-owner, security-owner | Retirement record status stays `not started` |

## Applicable profiles

All product profiles. Mobile profiles add store, crash reporting, and supported-baseline rows. ORDS profiles add database and module rows.

## Authority

- Read: runbook, architecture, threat model, monitoring evidence supplied by the user or `sdlc-core/maintain`.
- Write: `docs/14-operations/service.md`, `docs/14-operations/incidents/<INCIDENT-ID>.md`, `docs/14-operations/retirement.md` (or mapped paths).
- Execute: `plugins/docs-architect/skills/docs-scaffold/scripts/check-structure.mjs` with plain `node`.
- Needs human approval: service targets, incident severity and closure, retirement decision, and record deletion.

## Procedure

1. Resolve paths from the `operations` row in `docs/README.md`; else use catalog defaults.
2. Create the service record when missing, without overwriting:

   ```text
   node plugins/docs-architect/skills/docs-scaffold/scripts/check-structure.mjs skeleton \
     --kind operations --param PRODUCT_NAME="<name>" --out docs/14-operations/service.md
   ```

3. Keep the six service sections from `plugins/docs-architect/skills/docs-operations/templates/service.md`:

   ```text
   1 Service ownership and SLOs                 4 Backup, restore, recovery targets and drills
   2 Alerts, dashboards and escalation          5 Incident impact, timeline, response and corrections (index)
   3 Capacity, cost, certificates, dependencies 6 Retention, access revocation and retirement evidence
   ```

4. For an incident, create the record with `--output "docs/14-operations/incidents/{{INCIDENT_ID}}.md" --param INCIDENT_ID=<id>`.
   The template is `plugins/docs-architect/skills/docs-operations/templates/incident.md`.
5. Record the timeline from evidence with timezone. Mark estimates. Keep cause separate from hypothesis.
6. Link each corrective action to a regression case, a runbook change, or a guidance change. Add the index row in service section 5.
7. For retirement, create `docs/14-operations/retirement.md` with `--output docs/14-operations/retirement.md`.
   The template is `plugins/docs-architect/skills/docs-operations/templates/retirement.md`.
8. Record holders of access as roles, never personal names. Never record credentials.
9. For an update, edit only affected rows. Keep closed incident records unchanged except their closure evidence.
10. Apply the `sdlc-core/doc-coherence` procedure for new regression cases and release links.
11. Run the structure checks. Fix every FAIL in place.

## Outputs

| Output | Path |
|---|---|
| Service record | `docs/14-operations/service.md` |
| Incident record | `docs/14-operations/incidents/<INCIDENT-ID>.md` |
| Retirement record | `docs/14-operations/retirement.md` |
| Report | Mode, rows changed, open gaps with owner, check results |

## Checks

| Check | Command or method | PASS condition |
|---|---|---|
| Service structure | `node plugins/docs-architect/skills/docs-scaffold/scripts/check-structure.mjs check --kind operations --file docs/14-operations/service.md --root <project>` | Exit 0; six sections and tables present |
| Incident structure | Same command with the incident record path | Exit 0 |
| Retirement structure | Same command with the retirement record path | Exit 0 |
| Readiness | Any command with `--ready` | No placeholder, unfinished marker, or malformed `GAP:` |
| Index consistency | Compare service section 5 with `docs/14-operations/incidents/` | Every incident record has one index row |

Unrun checks report `NOT RUN`.

## Failure handling

| Failure | Response |
|---|---|
| Missing target or owner | `GAP: <item> - owner: operations-owner - acceptance: <condition>`. |
| Unconfirmed cause | Label it a hypothesis and keep the incident `in progress`. |
| Personal data or credentials in evidence | Redact before writing. Report the source location to the security-owner. |
| Structure check FAIL | Restore the section or table in place. |

## Owner

Skill maintenance: `dev-brain-maintainer`. Service and incident records: `operations-owner`. Retirement decision: `business-owner` with `security-owner`.

## Provenance

Authored for Dev Brain on 2026-11-12 from DEV-BRAIN-PLAN.md sections 5 and 6 and the catalog `operations` sections.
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
| `plugins/sdlc-core/skills/dependency-audit/SKILL.md` | `shared/plugins/sdlc-core/skills/dependency-audit/SKILL.md` |
| `plugins/sdlc-core/skills/dependency-audit/scripts/dependency-audit.ps1` | `shared/plugins/sdlc-core/skills/dependency-audit/scripts/dependency-audit.ps1` |
| `plugins/sdlc-core/skills/dependency-audit/templates/audit-allowlist.json` | `shared/plugins/sdlc-core/skills/dependency-audit/templates/audit-allowlist.json` |
| `plugins/sdlc-core/skills/dependency-audit/templates/scheduled-audit.yml` | `shared/plugins/sdlc-core/skills/dependency-audit/templates/scheduled-audit.yml` |
| `plugins/sdlc-core/skills/doc-coherence/SKILL.md` | `shared/plugins/sdlc-core/skills/doc-coherence/SKILL.md` |
| `plugins/sdlc-core/skills/doc-coherence/scripts/check-coherence.ps1` | `shared/plugins/sdlc-core/skills/doc-coherence/scripts/check-coherence.ps1` |
| `plugins/sdlc-core/skills/doc-coherence/scripts/check-coherence.test.mjs` | `shared/plugins/sdlc-core/skills/doc-coherence/scripts/check-coherence.test.mjs` |
| `plugins/sdlc-core/skills/doc-coherence/scripts/migrate-traceability.ps1` | `shared/plugins/sdlc-core/skills/doc-coherence/scripts/migrate-traceability.ps1` |
| `plugins/sdlc-core/skills/doc-coherence/templates/traceability-legacy.schema.json` | `shared/plugins/sdlc-core/skills/doc-coherence/templates/traceability-legacy.schema.json` |
| `plugins/sdlc-core/skills/doc-coherence/templates/traceability.schema.json` | `shared/plugins/sdlc-core/skills/doc-coherence/templates/traceability.schema.json` |
| `plugins/sdlc-core/skills/evidence-contract/SKILL.md` | `shared/plugins/sdlc-core/skills/evidence-contract/SKILL.md` |
| `plugins/sdlc-core/skills/evidence-contract/scripts/change-manifest.mjs` | `shared/plugins/sdlc-core/skills/evidence-contract/scripts/change-manifest.mjs` |
| `plugins/sdlc-core/skills/evidence-contract/scripts/change-manifest.test.mjs` | `shared/plugins/sdlc-core/skills/evidence-contract/scripts/change-manifest.test.mjs` |
| `plugins/sdlc-core/skills/maintain/SKILL.md` | `shared/plugins/sdlc-core/skills/maintain/SKILL.md` |
| `plugins/sdlc-core/skills/secret-scan/SKILL.md` | `shared/plugins/sdlc-core/skills/secret-scan/SKILL.md` |
| `plugins/sdlc-core/skills/secret-scan/scripts/scan-secrets.ps1` | `shared/plugins/sdlc-core/skills/secret-scan/scripts/scan-secrets.ps1` |
| `plugins/sdlc-core/skills/systematic-debugging/SKILL.md` | `shared/plugins/sdlc-core/skills/systematic-debugging/SKILL.md` |
| `profiles/documents/catalog.json` | `shared/profiles/documents/catalog.json` |
| `profiles/documents/design-brainstorm-page.md` | `shared/profiles/documents/design-brainstorm-page.md` |
| `profiles/documents/nalsoft-structure.json` | `shared/profiles/documents/nalsoft-structure.json` |
| `profiles/documents/test-cases.md` | `shared/profiles/documents/test-cases.md` |
| `profiles/documents/test-plan.md` | `shared/profiles/documents/test-plan.md` |
| `profiles/documents/test-report.md` | `shared/profiles/documents/test-report.md` |
| `profiles/documents/timecapture-structure.json` | `shared/profiles/documents/timecapture-structure.json` |
| `profiles/documents/uat.md` | `shared/profiles/documents/uat.md` |
| `rules/global.md` | `shared/rules/global.md` |
| `rules/organizations/nalsoft.md` | `shared/rules/organizations/nalsoft.md` |
| `rules/platform/backend.md` | `shared/rules/platform/backend.md` |
| `rules/platform/mobile.md` | `shared/rules/platform/mobile.md` |
| `rules/platform/web.md` | `shared/rules/platform/web.md` |
| `rules/stack/flutter.md` | `shared/rules/stack/flutter.md` |
| `rules/stack/mcp-fastmcp.md` | `shared/rules/stack/mcp-fastmcp.md` |
| `rules/stack/nextjs.md` | `shared/rules/stack/nextjs.md` |
| `rules/stack/node-service.md` | `shared/rules/stack/node-service.md` |
| `rules/stack/oracle-ords.md` | `shared/rules/stack/oracle-ords.md` |
| `rules/stack/react-pwa.md` | `shared/rules/stack/react-pwa.md` |
| `rules/stack/react.md` | `shared/rules/stack/react.md` |
| `rules/standards/api.md` | `shared/rules/standards/api.md` |
| `rules/standards/compatibility.md` | `shared/rules/standards/compatibility.md` |
| `rules/standards/design.md` | `shared/rules/standards/design.md` |
| `rules/standards/identity.md` | `shared/rules/standards/identity.md` |
| `rules/standards/offline-sync.md` | `shared/rules/standards/offline-sync.md` |
| `rules/universal/change-authority.md` | `shared/rules/universal/change-authority.md` |
| `rules/universal/evidence.md` | `shared/rules/universal/evidence.md` |
| `rules/universal/security.md` | `shared/rules/universal/security.md` |
| `workflow/auto-routing.md` | `shared/workflow/auto-routing.md` |
| `workflow/branching-and-environments.md` | `shared/workflow/branching-and-environments.md` |
| `workflow/checklists.md` | `shared/workflow/checklists.md` |
| `workflow/code-review.md` | `shared/workflow/code-review.md` |
| `workflow/design.md` | `shared/workflow/design.md` |
| `workflow/documentation.md` | `shared/workflow/documentation.md` |
| `workflow/lifecycle.md` | `shared/workflow/lifecycle.md` |
| `workflow/operations.md` | `shared/workflow/operations.md` |
| `workflow/release-backend.md` | `shared/workflow/release-backend.md` |
| `workflow/release-mcp.md` | `shared/workflow/release-mcp.md` |
| `workflow/release-mobile.md` | `shared/workflow/release-mobile.md` |
| `workflow/release-node-service.md` | `shared/workflow/release-node-service.md` |
| `workflow/release-web.md` | `shared/workflow/release-web.md` |
| `workflow/stack-decision.md` | `shared/workflow/stack-decision.md` |
| `workflow/task-routing.md` | `shared/workflow/task-routing.md` |
