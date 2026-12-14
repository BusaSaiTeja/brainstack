# Backend service obligations

Applies to server-side services: Oracle/ORDS, Next.js Node server paths, and future backend or BFF profiles. Loads when a backend profile or server path is selected.
Related: [Oracle/ORDS](../stack/oracle-ords.md), [API standards](../standards/api.md), [security](../universal/security.md), [identity](../standards/identity.md), [compatibility](../standards/compatibility.md).

The stack file owns database and handler mechanisms. This file owns service integrity, operations, and recovery outcomes.

## Service integrity

| ID | Required service behavior | Enforcer |
|---|---|---|
| BACK-01 | Run each operation in this order: validate structure, resolve identity, check access, check business rules and version, then mutate. | Handler review; direct tests prove that a failed step writes nothing. |
| BACK-02 | Give each request one transaction owner. Helpers, logging, and auth code never commit, except declared autonomous audit or log units. | Failure-injection rollback test; call-chain review ([DB-05](../stack/oracle-ords.md), [DB-06](../stack/oracle-ords.md)). |
| BACK-03 | Establish request context at entry and clear it on every exit path. Never keep identity or authorization in pooled session state. | Sequential requests from different users on a reused session ([DB-11](../stack/oracle-ords.md)); package-global scan. |
| BACK-04 | Bound body size, page size, query time, export size, and concurrent work per request ([SEC-06](../universal/security.md)). | Oversized, slow-query, and concurrency-limit tests. |
| BACK-05 | Give every outbound call a timeout shorter than the caller's deadline. Return a defined error when it expires. | Dependency-latency test asserts the error and no partial success. |

## Operational boundaries

| ID | Required service behavior | Enforcer |
|---|---|---|
| BACK-06 | Deploy schema DDL, data migrations, packages, API metadata, security bootstrap, and seeds as separate units in a recorded order. | Deployment manifest check; Oracle detail in [ORDS-04](../stack/oracle-ords.md). |
| BACK-07 | Serialize deployments per schema, module, and environment. Never run two activations at the same time. | Pipeline concurrency group; deployment lock test. |
| BACK-08 | Restrict production changes to the owned pipeline. Record any emergency manual change and bring it back into source. | Drift audit compares live objects with source ([api-audit](../../plugins/api-architect/skills/api-audit/SKILL.md)). |
| BACK-09 | Deploy only reviewed revisions. Keep untrusted pull request code away from deployment credentials ([SEC-14](../universal/security.md)). | Workflow trust review; environment protection rules. |

## Health and observability

| ID | Required service behavior | Enforcer |
|---|---|---|
| BACK-10 | Provide liveness and readiness checks. Readiness covers required dependencies. Health responses expose no secrets or internal detail. | External health probe after each deployment; response content review. |
| BACK-11 | Accept or create a correlation ID per request. Return it, log it, and pass it to downstream calls. | Test asserts the response header; a log sample shows the same ID. |
| BACK-12 | Write structured, redacted logs with method, path, status, latency, correlation ID, and actor ID ([SEC-12](../universal/security.md)). | Log sampling review for required fields and redaction. |
| BACK-13 | Tag each entry point so operators can attribute load to an endpoint. Oracle uses session module and action tags. | Session view during a load test shows the endpoint tag. |
| BACK-14 | Define service targets, alerts, the on-call owner role, and dashboards before production. | Operations service record review at release readiness. |

## Recovery

| ID | Required service behavior | Enforcer |
|---|---|---|
| BACK-15 | Set recovery point and recovery time targets per data store. Rehearse restore at a risk-based interval. | Restore drill record with measured time and data loss. |
| BACK-16 | Record a forward repair or restore path for each change. Do not promise a generic DDL rollback. | Release record review. |
| BACK-17 | Reconcile external side effects after a crash through an outbox or a repair job ([DB-10](../stack/oracle-ords.md)). | Crash-during-delivery recovery test. |

## Concurrency and capacity

| ID | Required service behavior | Enforcer |
|---|---|---|
| BACK-18 | Execute capacity hardening in `W -> lambda -> L -> Proof` order: reduce query/lock/auth-write/proxy-handshake latency (`W`) first, strip fake storm/boot/export/batch amplification (`lambda`) second, and only then size multi-replica HA topologies, `C_peak` pools (including rolling-deploy overlap, jobs, and shared tenants), aligned `client > proxy > backend` deadlines, and instance-wide CPU/memory/process headroom (`L`), followed by mock-free staged load proof with correlated `$request_id` tracing (`Proof`); override order only during active live drops for emergency edge throttling, retry kill-switches, or minimal pool relief before cutting `W`. | Little's Law sizing record (`L = lambda * W`), correlated end-to-end trace, and a staged peak-user load + failover run showing zero pool starvation, no `5xx` bursts, and bounded DB/service CPU. |

Expansion and removal order follows the [compatibility rules](../standards/compatibility.md). Mocks never prove deployed behavior ([EVID-11](../universal/evidence.md)).
