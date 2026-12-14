# Node.js backend service implementation

Applies when the Node.js backend service profile is selected or a service runs a Node.js HTTP gateway, BFF, API, or worker process.
Related: [backend obligations](../platform/backend.md), [API standards](../standards/api.md), [identity contract](../standards/identity.md), [security rules](../universal/security.md), [compatibility rules](../standards/compatibility.md), [Node service release](../../workflow/release-node-service.md).

Use this file for Node.js backend services (for example OIDC/BFF gateways, Redis-backed session brokers, and HTTP adapters). Stack rules own runtime, listener, store, proxy, and lifecycle boundaries.

## Runtime, startup, and configuration

| ID | Required Node service behavior | Enforcer |
|---|---|---|
| NODE-01 | Pin one active Node.js LTS major across `.node-version` or `.nvmrc`, `package.json` `engines.node`, container `FROM` tags, and CI. Use `"type": "module"` and a committed `package-lock.json` (`npm ci`). | Startup/CI version check and lockfile audit (`sdlc-core/dependency-audit`). |
| NODE-02 | Validate all environment variables, URLs, numeric bounds, and file-based secrets synchronously in one startup loader before listening. Fail closed on missing or invalid settings; keep secrets in protected files (`*_FILE`), never committed `.env` files, source, or client bundles ([SEC-10](../universal/security.md)). | Config validation tests covering missing, malformed, and insecure-URL failures; `sdlc-core/secret-scan`. |
| NODE-03 | Bind public browser routes and privileged internal/machine routes to separate listeners or explicit host/auth boundaries when both exist. Never rely solely on reverse-proxy rules to hide an internal endpoint ([SEC-02](../universal/security.md)). | Direct listener tests verify internal endpoints return `404` on the public port. |

## HTTP boundary and identity

| ID | Required Node service behavior | Enforcer |
|---|---|---|
| NODE-04 | Enforce method allowlists (`405` + `Allow`), `Content-Type` checks (`415`), bounded streaming body reads (`413`), and strict input patterns before parsing or domain calls. Emit RFC 9457 `application/problem+json` errors without stack traces, SQL/store details, or internal host names ([API-04](../standards/api.md), [API-07](../standards/api.md)). | Malformed, wrong-method, wrong-media-type, and oversized-body HTTP tests. |
| NODE-05 | Keep identity and secret enforcement server-side: use `crypto.timingSafeEqual` over equal-length digests for shared credentials, hash bearer/session tokens (SHA-256) before storage or downstream forwarding ([ID-04](../standards/identity.md)), scope cookies narrowly (`__Host-`/`__Secure-`, `HttpOnly`, `Secure`, `SameSite`), validate redirect paths against open redirects ([SEC-04](../universal/security.md)), and enforce origin/CSRF checks on state-changing routes. | Replay, forged-cookie, timing-mismatch, bad-origin, and open-redirect tests. |

## Shared state, outbound calls, and concurrency

| ID | Required Node service behavior | Enforcer |
|---|---|---|
| NODE-06 | Keep shared ephemeral state (attempts, sessions, one-time codes, rate counters) atomic in the store via Lua scripts, `SET ... NX EX`, `GETDEL`, or `KEEPTTL`; namespace keys by service prefix (`{prefix}:type:id`). Disable offline command buffering (`disableOfflineQueue: true`), bound queue depth, and set short command/connect timeouts so store outages fail closed without heap growth ([BACK-04](../platform/backend.md)). | Concurrent race, replay, and store-outage tests confirm fail-closed `503` and single-use consumption. |
| NODE-07 | Give every outbound `fetch` or upstream call an explicit `AbortSignal.timeout(...)` shorter than the caller/proxy budget, disable unsafe redirects (`redirect: 'error'`), allowlist trusted origins ([SEC-09](../universal/security.md)), drain unread response bodies on error paths (`body?.cancel()`), and never replay non-idempotent exchanges after an ambiguous outcome ([ID-09](../standards/identity.md)). | Upstream timeout, redirect-rejection, and ambiguous-outcome tests. |
| NODE-08 | Harden service concurrency in `W -> lambda -> L -> Proof` order ([BACK-18](../platform/backend.md)): eliminate repeated TLS handshakes (`upstream` `keepalive`) and multi-round-trip store chats (`W`), enforce admission/rate limits (`429 Retry-After`) and zero stacked client retries (`lambda`), align timeouts (`client > nginx proxy > service server > upstream`) with `worker_connections` + `ulimit -n` and `server.keepAliveTimeout` (`L`), and verify with correlated `$request_id` logs under staged load without mocks (`Proof`). | Proxy config inspection (`nginx -T`, `ulimit -n`), fault-injection `429` tests, and staged load proof. |

## Health, observability, lifecycle, and verification

| ID | Required Node service behavior | Enforcer |
|---|---|---|
| NODE-09 | Expose `/health/live` (process up) and `/health/ready` (verifies critical dependencies such as Redis or required registries) returning `200` or `503` with zero secrets, stack traces, or dependency URLs ([BACK-10](../platform/backend.md)). | Startup and dependency-outage readiness probes. |
| NODE-10 | Emit structured single-line JSON logs with timestamp, event, status, latency, and correlation/request ID. Never log cookies, `Authorization` headers, tokens, query strings carrying codes/state, or raw credentials ([SEC-12](../universal/security.md)). | Log-capture and nginx access/error-log inspections confirm query/token redaction. |
| NODE-11 | Handle `SIGTERM`/`SIGINT` cleanly: clear background `setInterval`/watcher timers, call `server.close(...)`, close store clients, and enforce a bounded exit deadline aligned with `TimeoutStopSec` or container `stop_grace_period`. Run under an unprivileged OS/container user with restricted filesystem/privilege flags. | Shutdown signal test and unit/Dockerfile inspection. |
| NODE-12 | Keep fast deterministic local checks (`node --check` + `node --test` against synthetic upstream/OIDC doubles), and run separate real-store (for example `TEST_REDIS_URL_FILE`) and staging proxy checks. Synthetic passes never claim live store, IdP, or host readiness ([EVID-11](../universal/evidence.md)). | `node-sdlc/node-verify` gate report plus separate live-store and staging smoke records. |
