# {{PRODUCT_NAME}} — Service record

| Document control | Value |
|---|---|
| Product / environments | {{PRODUCT_AND_ENVIRONMENTS}} |
| Version / source revision | {{VERSION_AND_SOURCE}} |
| Operations owner / product owner | {{OWNERS}} |
| Status | Draft; service targets are not met until monitoring evidence exists |
| Related documents | {{RUNBOOK_SECURITY_ARCHITECTURE_LINKS}} |

## 1. Service ownership and SLOs

| Service or journey | Indicator | Target | Measurement method | Owner |
|---|---|---|---|---|
| {{SERVICE}} | {{SLI}} | {{TARGET_OR_GAP}} | {{METHOD}} | {{OWNER}} |

Use agreed product targets. Do not invent universal thresholds.

## 2. Alerts, dashboards and escalation

| Alert or dashboard | Signal and threshold | Responder role | Escalation | Runbook step |
|---|---|---|---|---|
| {{ALERT}} | {{SIGNAL}} | {{ROLE}} | {{ESCALATION}} | {{RUNBOOK_LINK}} |

## 3. Capacity, cost, certificates and dependencies

| Item | Current evidence | Limit or expiry | Review cadence | Owner |
|---|---|---|---|---|
| {{ITEM}} | {{EVIDENCE}} | {{LIMIT_OR_EXPIRY}} | {{CADENCE}} | {{OWNER}} |

## 4. Backup, restore, recovery targets and drills

| Data or component | Backup method | Recovery point / time target | Last drill and result | Owner |
|---|---|---|---|---|
| {{DATA}} | {{METHOD}} | {{RPO_RTO_OR_GAP}} | NOT RUN | {{OWNER}} |

## 5. Incident impact, timeline, response and corrections

| Incident ID | Severity | Status | Record |
|---|---|---|---|
| {{INCIDENT_ID}} | {{SEVERITY}} | {{STATUS}} | {{INCIDENT_RECORD_LINK}} |

Each incident has its own record under `docs/14-operations/incidents/`. This table is an index only.

## 6. Retention, access revocation and retirement evidence

State the retention rules that apply in service, the access-revocation process, and the retirement record link when retirement starts.
