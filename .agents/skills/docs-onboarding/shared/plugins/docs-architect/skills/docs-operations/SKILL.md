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
