# API contract standards

Applies to every HTTP API that a product owns or consumes, in every stack. Loads for API, integration, and client transport work.
Related: [api-contract rules A1-A23](../../plugins/api-architect/skills/api-contract/API-CONTRACT.md), [Oracle/ORDS](../stack/oracle-ords.md), [identity](identity.md), [compatibility](compatibility.md), [backend](../platform/backend.md), [cross-stack contracts](../../DEV-BRAIN-PLAN.md#cross-stack-contracts).

This file sets cross-stack obligations. The api-contract rules hold the rationale and ORDS bindings; cite them by number (A1-A23, L1-L3).

## Contract location and compatibility

| ID | Required API behavior | Enforcer |
|---|---|---|
| API-01 | Keep one canonical contract per service, owned by the service owner, for example `docs/06-api-design/openapi.yaml`. Clients, collections, and documents derive from it. | Live drift audit and collection audit against the canonical file. |
| API-02 | Design new surfaces contract-first. Treat hand-written DTOs on existing surfaces as a tracked retrofit (A21). | Review; generated-type diff check in CI. |
| API-03 | Prefer additive changes. A breaking change needs a new version (A17) and a [compatibility](compatibility.md) plan. | Contract diff review against the previous release names each breaking change. |

## Errors

| ID | Required API behavior | Enforcer |
|---|---|---|
| API-04 | Let the HTTP status carry the result (A4). New endpoints return RFC 9457 `application/problem+json` errors (A5). | Contract tests assert the status and media type for every documented error. |
| API-05 | Keep legacy shapes, such as always-200 bodies or the centralized auth envelope, until a coordinated per-endpoint migration. Clients map them through one legacy adapter. | Adapter tests per legacy shape; a migration register lists each endpoint's convention. |
| API-06 | Distinguish malformed (400), invalid (422), unauthenticated (401), forbidden (403, or 404 to hide existence), conflict (409 or 412), rate-limited (429), and unavailable (503). | Direct failure test for each documented class. |
| API-07 | Never return `SQLERRM`, stack traces, secrets, or schema details. Return a correlation ID instead. | Fault-injection test inspects the error body. |

## Collections and validation

| ID | Required API behavior | Enforcer |
|---|---|---|
| API-08 | Classify each collection by boundedness (A23). Paginate unbounded collections with a declared default and a clamped maximum page size. | Test requests a page size above the maximum and asserts the clamp. |
| API-09 | Use cursor pagination on a stable unique sort key for large or actively changing collections (A7). | Insert-during-paging test finds no skipped or duplicate rows. |
| API-10 | Validate structure, then business rules, then identity and version, before any mutation (A19). Document unknown-field handling (A15). | Malformed and unknown-field tests assert that nothing was written. |
| API-11 | Serve bulk exports through an asynchronous job or a stream, not one synchronous response. | Review of export endpoints against A23. |

## Concurrency, idempotency, and limits

| ID | Required API behavior | Enforcer |
|---|---|---|
| API-12 | Guard contested updates with `ETag` and `If-Match` or a version field. A mismatch returns 409 or 412 with problem details (A11). | Stale-version update test. |
| API-13 | Accept an `Idempotency-Key` on retryable unsafe operations. Scope it to actor and action; reject a reused key with a changed payload ([DB-09](../stack/oracle-ords.md)). | Duplicate, changed-payload, and lost-response tests. |
| API-14 | Declare body size, rate, and time limits. Return 429 with `Retry-After` when a rate limit applies (A12). | Limit test for each declared limit. |

## Timeouts and retries

| ID | Required API behavior | Enforcer |
|---|---|---|
| API-15 | Give every call a timeout and cancellation. Cancellation does not undo a server write. | Transport failure tests ([REACT-07](../stack/react.md), [FLUTTER-04](../stack/flutter.md)). |
| API-16 | Assign one retry owner per call path. Retry only safe or idempotency-keyed operations, with bounded attempts, backoff, and `Retry-After`. | Concurrent-failure test counts attempts and finds no stacked retry layers. |

Authentication endpoints stay outside refresh and retry loops ([ID-08](identity.md)). Identity always comes from the validated credential (A9).
