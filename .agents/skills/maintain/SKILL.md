---
name: maintain
description: "Use when a released product needs monitoring review, weekly dependency and security triage, monthly operational review, incident response, a restore drill, or retirement. Produces operational records under docs/14-operations/, including incidents/id.md, with owners, evidence, and corrective actions. Never changes production, restores data, revokes access, or removes infrastructure without recorded human approval."
---

# maintain

## Purpose

Keep a released product within its service and recovery obligations.
Run recurring reviews, respond to incidents, rehearse restoration, and retire services safely.
The stage procedure lives in `workflow/operations.md`. This skill executes it.
Document structure for `docs/14-operations/` belongs to `docs-architect/docs-operations`.

```text
Monitor -> Weekly triage -> Monthly review -> Restore drill
   |                                              |
Incident -> Contain -> Recover -> Root cause -> Corrective actions
   |
Retirement decision -> Revoke -> Remove -> Retain records -> Verify
```

## Triggers

| Mode | Trigger |
|---|---|
| Monitor | An alert, crash spike, or health-check failure appears. |
| Weekly triage | The weekly schedule runs, or a new advisory names a used dependency. |
| Monthly review | The monthly schedule runs. |
| Incident | Users lose a service, data is wrong or exposed, or a release causes harm. |
| Restore drill | The risk-based drill schedule runs, or backup configuration changes. |
| Retirement | The `business-owner` records a retirement decision. |

## Inputs

| Input | Source | Required |
|---|---|---|
| Service record: owners, SLOs, alerts, recovery targets | `docs/14-operations/service.md` | Yes; otherwise `GAP` for `operations-owner` |
| Deployment runbook and release records | `docs/12-deployment/runbook.md`, `docs/12-deployment/releases/<RELEASE-ID>.md` | Yes |
| Monitoring and crash data | Product monitoring tools through authorized access | Monitor and incident modes |
| Dependency and secret results | `sdlc-core/dependency-audit`, `sdlc-core/secret-scan` | Weekly triage |
| Defect tracker | Project authoritative tracker | Yes |
| Retention policy | Product data classification and threat model | Retirement and restore modes |

## Applicable profiles

All selected profiles. Stack items for recurring review:

| Profile | Recurring items |
|---|---|
| `web-react`, `web-react-pwa`, `web-nextjs` | Browser support, Node LTS and toolchain, security headers, TLS certificates, worker update path, old cached clients. |
| `mobile-flutter-bloc` | Flutter/Dart SDK, Android/iOS SDK and store policy dates, signing certificates, symbol upload, crash reporting, patch eligibility. |
| `backend-oracle-ords` | Database and ORDS support windows, invalid objects, grants, backups, wallet and certificate expiry, query plan regressions. |
| `backend-node-service` | Node LTS security patches, npm production advisories, secret file permissions, Redis/TLS availability, proxy `429`/`5xx` and log redaction. |
| `universal` | Dependencies, certificates, costs, backups, support load. |

## Authority

| Action | Limit |
|---|---|
| Read | Monitoring, logs, dashboards, and records through access the product grants. |
| Execute | Read-only queries and checks; scans; restore drills in isolated non-production environments. |
| Write | Records under `docs/14-operations/`, and triage entries in the authoritative tracker when authorized. |
| Needs human approval | Production rollback, restore, data repair, configuration change, access revocation, infrastructure removal, user notices. |
| Never | Store credentials or personal data in records, delete records under retention, commit, or push. |

Approvals come from `operations-owner` or `release-owner` per the runbook. Retirement also needs `business-owner`.

## Procedure

Before production:

1. Check the "Define before production" items in `workflow/operations.md` against `service.md`.
2. Record each missing item as `GAP` with its owner role. An open item blocks production release.

Monitor:

3. Read health, error, and crash signals from the monitoring table in `workflow/operations.md`.
4. Compare the signals with the `service.md` alert thresholds.
5. Open an incident when a signal meets the incident condition. Otherwise record the observation.

Weekly triage:

6. Run `sdlc-core/dependency-audit` in scheduled mode for each product ecosystem.
7. Run `sdlc-core/secret-scan` over changes since the last triage.
8. Send each new security finding to `sdlc-core/security-review` for analysis.
9. Give each finding an owner role, severity, and due date or exception expiry.
10. Review expiring exceptions. Renew only with a recorded approver; otherwise schedule the fix.

Monthly review:

11. Review capacity, cost, certificate expiry, backup success, and support volume.
12. Review the stack items for the product profile.
13. Send measured capacity or latency drift to `sdlc-core/performance-review`.
14. Run `sdlc-core/vendoring-freshness` when retained upstream sources changed.
15. Record each result, owner role, and next due date in `service.md`.

Incident:

16. Open `docs/14-operations/incidents/<id>.md`. Record detection time, reporter role, symptoms, and impact.
17. Assign one incident owner. Default role: `operations-owner`.
18. Classify severity by user impact, data loss, and exposure.
19. Contain with runbook actions approved for that role. Request approval for any other action.
20. Preserve evidence. Redact credentials and personal data.
21. Request immediate rotation and revocation of exposed credentials from `security-owner`.
22. Recover through the runbook rollback, restore, forward repair, or emergency release route.
23. Record the recovered artifact identity. Verify recovery on the externally served route or real device.
24. Inform the `business-owner`. Inform affected users through the approved channel.
25. Find the cause with `sdlc-core/systematic-debugging` after containment.
26. Record corrective actions: product fix, regression test, runbook, monitoring, reusable guidance.
27. Send reusable guidance changes to `dev-brain-maintainer` when the cause applies beyond this product.
28. Close the incident when recovery evidence exists and every action has an owner.

Restore drill:

29. Select the component and data set by risk. Name the recovery point and time targets.
30. Restore into an isolated non-production environment with sanitized or approved data.
31. Measure recovery time and recovery point. Run data integrity checks.
32. Record results against targets. Treat a failed drill as an incident corrective action.

Retirement:

33. Confirm the recorded `business-owner` decision and the retention policy.
34. Inventory users, data, integrations, credentials, infrastructure, DNS, certificates, and store listings.
35. Notify users. Stop new sign-ins or request store removal after approval.
36. Keep API compatibility until the last supported client stops.
37. Export and retain required records. Record their location and retention period.
38. Revoke credentials and access. Remove infrastructure after approval.
39. Verify that endpoints, credentials, and listings no longer work. Record the evidence.

Minimum incident record fields when the `docs-architect/docs-operations` structure is unavailable:

```text
Incident <id> | Severity: <product scale or GAP> | Owner role: <role>
Detected: <time, source>   Impact: <users, data, duration>
Timeline: <time - event - actor role>
Containment and recovery: <action, approval, artifact identity, evidence>
Cause: <link to systematic-debugging record>
Corrective actions: <action - owner role - due - status>
Status: in progress | blocked | accepted
```

## Outputs

- `docs/14-operations/service.md` updates: triage, monthly review, drills, and stack items.
- `docs/14-operations/incidents/<id>.md` for each incident.
- `docs/14-operations/retirement.md` for retirement evidence.
- Tracker entries for findings and corrective actions when authorized.

## Checks

| ID | Check | PASS condition |
|---|---|---|
| C1 | Triage cadence | Each week in scope has a triage record with dependency and secret results. |
| C2 | Scan honesty | Each scan result is `PASS`, `FAIL`, or `NOT RUN`; `NOT RUN` never counts as a pass. |
| C3 | Finding ownership | Every open finding has an owner role and a due date or exception expiry. |
| C4 | Incident record | The record has impact, timeline, recovery evidence, cause link, and owned corrective actions. |
| C5 | Restore drill | Measured recovery time and point exist beside targets, plus an integrity check result. |
| C6 | Retirement | Each access path has revocation evidence; retained records have a location and period. |
| C7 | Approval record | Every production action has a recorded approver role before execution. |
| C8 | Record hygiene | Records contain no credentials, tokens, or personal data. |
| C9 | Production readiness | Every "Define before production" item has a value, or the release stays blocked. |

## Failure handling

| Condition | Action |
|---|---|
| Service targets or alert thresholds absent | Record `GAP` for `operations-owner`. Do not invent targets. |
| Monitoring access missing | Record the mode as `NOT RUN` with the blocker. |
| Approval unavailable during an incident | Escalate per runbook. Continue only with pre-approved containment actions. |
| Recovery fails | Keep the incident open. Escalate to `release-owner` and `technical-owner`. |
| Drill environment unavailable | Record the drill as `NOT RUN`. Raise the recovery risk in `service.md`. |
| Retention policy unclear | Stop retirement before data removal. Record `GAP` for `business-owner`. |

## Owner

Skill owner: `dev-brain-maintainer`. Execution owner: `operations-owner`.
Release recovery: `release-owner`. Retirement decision: `business-owner`. Security exceptions: `security-owner`.

## Provenance

Authored for Dev Brain on 2026-11-12 from DEV-BRAIN-PLAN.md section 6 (Operations) and section 5.
Executes `workflow/operations.md`. Uses the operations artifact contract in `profiles/documents/catalog.json` (artifact `operations`).
No upstream method is adapted. No upstream files were copied. Registry status: `authored`.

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
