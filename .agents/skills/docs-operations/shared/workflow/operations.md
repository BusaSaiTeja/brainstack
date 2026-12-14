# Operations, incidents, maintenance, and retirement

Applies to every product in the `operate` stage. Owner skill: `sdlc-core/maintain`. Document writer: `docs-architect/docs-operations`.
Source: [plan section 6](../DEV-BRAIN-PLAN.md#6-verification-delivery-and-operations). Stage context: [lifecycle](lifecycle.md#stages-owners-and-exit-conditions).
Product records: `docs/14-operations/service.md`, `docs/14-operations/incidents/<INCIDENT-ID>.md`, and `docs/14-operations/retirement.md`.

```text
release -> observe -> steady operation (continuous / weekly / monthly) -> incident? -> recover -> learn
                                                                                            |
                                     product fixes, tests, runbooks, Dev Brain guidance <---+
```

## Define before production

Define these items before production readiness. Each unknown value stays a GAP line; the product cannot release to PROD with it open.

| Item | Required content | Owner role |
|---|---|---|
| Incident ownership | Who is on call, escalation path, decision authority for rollback and emergency release. | `operations-owner` |
| Service targets | Availability, latency, and error targets with workload and measurement method. | `product-owner` |
| RPO | Maximum acceptable data loss, per data class. | `business-owner` |
| RTO | Maximum acceptable restoration time, per service. | `business-owner` |
| Restore drills | Scope, frequency by risk, environment, success condition. | `operations-owner` |
| Emergency release route | Steps, required checks, approvers, exception record. | `release-owner` |
| Monitoring and alerts | Signals, thresholds, receivers, runbook links. | `operations-owner` |

Default line: `GAP: <item> - owner: <role> - acceptance: value recorded in docs/14-operations/service.md`.

## Monitoring

| Target | Signals | Source |
|---|---|---|
| Web | Externally served route, health endpoint, version, client error reports, security headers. | Selected reporter; [web route](release-web.md) |
| Mobile | Crash-free sessions, symbolicated crashes, store vitals, patch adoption. | Crash reporter; [mobile route](release-mobile.md) |
| Oracle/ORDS | HTTP error rates, invalid objects, lock waits, slow queries, job failures. | Database and ORDS logs; DB-12 |
| Node.js service | `/health/ready`, 429/5xx rates, store/upstream timeouts, redacted JSON logs. | Process and proxy logs; [Node service route](release-node-service.md) |
| Identity | Refresh failures, denial spikes, revocation lag. | Server logs; ID-05, ID-13 |

Redact logs, telemetry, and crash reports (SEC-12). Alerts link to the runbook step that answers them.

## Maintenance cadence

| Cadence | Work | Skills and rules |
|---|---|---|
| Continuous | Health, crashes, errors, and alert response. | `sdlc-core/maintain` |
| Weekly | Triage dependency and security findings by severity, exploitability, owner, and expiry. | `sdlc-core/dependency-audit`, `sdlc-core/secret-scan`; SEC-13, SEC-15 |
| Monthly | Review capacity, certificates, cost, backups, and support load. | `sdlc-core/maintain`; SEC-11 |
| By risk | Restore drills against the recorded RPO and RTO. | `sdlc-core/maintain`; SEC-16 |
| Each release | Observation window and release-record result. | Release routes |
| On upstream change | Review retained upstream changes and provenance. | `sdlc-core/vendoring-freshness` |

Record each review result with date, owner, findings, and the next due date in `service.md`.

## Incident flow

```text
detect -> assign incident owner -> classify severity and impact -> contain -> recover -> verify
   -> communicate -> record -> correct and learn
```

1. Assign one incident owner. Record the start time.
2. Classify severity by user impact, data loss, and exposure.
3. Contain: halt a staged rollout, disable the feature, or block the route.
4. Preserve evidence. Redact credentials and personal data (SEC-12).
5. Rotate and revoke exposed credentials at once (SEC-10).
6. Select recovery: restore image, roll back patch, forward repair, or emergency release.
7. Find the cause with `sdlc-core/systematic-debugging`. Reproduce it before the fix.
8. Verify recovery on the externally served route or real device.
9. Inform the `business-owner` and affected users.
10. Write the incident record with `docs-architect/docs-operations`.

## Emergency release route

- Use the normal pipeline. Do not build on a workstation or bypass the protected environment.
- Run every required check. A skipped check needs an exception with scope, approver, and expiry (SEC-15).
- Never bypass release signing or credential protection.
- Run the full check set after the incident. Re-review the emergency change (GLOBAL-09).
- Mobile binary fixes can need store review. Use a Shorebird patch only when the change is eligible.

## Post-incident learning

- Correct product behavior and add a regression test for the cause.
- Update the runbook, monitoring, and alert thresholds that failed to detect or guide.
- Record whether service targets, RPO, and RTO held. Record breaches with their impact.
- Propose reusable guidance to the `dev-brain-maintainer` only when the cause applies beyond this product.

## Retirement

1. Record the retirement decision, date, and `business-owner` approval.
2. Inform users. Stop new sign-ins or remove the app from store distribution.
3. Keep API compatibility until the last supported client stops.
4. Revoke credentials, service accounts, signing access, and runner access (SEC-16).
5. Remove unused infrastructure, DNS records, certificates, and scheduled jobs.
6. Export or delete data per the retention policy (SEC-11). Preserve required records.
7. Record the result in `docs/14-operations/retirement.md`.
