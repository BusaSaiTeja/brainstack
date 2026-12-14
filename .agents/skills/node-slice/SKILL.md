---
name: node-slice
description: Implement or change one Node.js backend service slice end to end across validated config, atomic store transitions, bounded upstream clients, listener-isolated HTTP handlers, structured redacted logging, and deterministic denial/replay/race tests.
---

## Purpose

Carry one backend capability or route safely from configuration and store invariants through HTTP validation and failure tests without leaking secrets, race conditions, or unbounded waits.

## Triggers

Use when adding or modifying an endpoint, OIDC/auth transition, session/cache store operation, upstream API adapter, rate limiter, health probe, or deployment configuration in a Node.js backend service.

## Inputs

- Endpoint or capability contract, allowed HTTP methods, payload limits, error codes (`API-06`), and caller/listener boundary (`public` vs `internal/machine`).
- Configuration schema (`NODE-02`), store atomicity and TTL requirements (`NODE-06`), upstream timeout/SSRF constraints (`NODE-07`), and target tests.

## Applicable profiles

Use `backend-node-service` or `universal` (with `backend-oracle-ords` when the change spans Oracle packages or ORDS handlers). Read `rules/stack/node-service.md`, `rules/platform/backend.md`, `rules/standards/api.md`, and `rules/standards/identity.md`.

## Authority

Edit product `src/`, `test/`, `.env.example`, and `deploy/` templates within the approved plan scope. Secret values, live systemd/nginx reloads, and Oracle promotions require separate authorization.

## Procedure

1. **Config first (`NODE-02`):** Add any new setting or `*_FILE` secret path to `src/config.js` and `.env.example`. Validate types, ranges, URL schemes (`https:` / TLS), and non-empty secrets synchronously at startup; fail closed on invalid input.
2. **Store and atomic transitions (`NODE-06`):** Keep shared state transitions atomic in the store (Redis Lua `EVAL`, `SET ... NX EX`, `GETDEL`, `KEEPTTL`) with prefixed keys (`{prefix}:type:id`). Never split check-then-set across concurrent async calls; keep `disableOfflineQueue: true` and bounded command timeouts.
3. **Upstream adapters (`NODE-07`):** Wrap outbound `fetch` calls with `AbortSignal.timeout(...)` shorter than the proxy/service budget, set `redirect: 'error'`, validate origins against allowlists, drain unused error response bodies (`body?.cancel()`), and compare secrets with `crypto.timingSafeEqual` over fixed-length digests.
4. **HTTP boundary and listeners (`NODE-03`, `NODE-04`, `NODE-05`):** Bind internal/machine routes to the dedicated machine listener only (`404` on the browser port). Enforce method (`405`), `Content-Type` (`415`), streaming body caps (`413`), regex input checks (`400`), CSRF/origin and strict cookie attributes, and `application/problem+json` error payloads with zero stack traces.
5. **Logs, health, and shutdown (`NODE-09`, `NODE-10`, `NODE-11`):** Emit single-line JSON logs with correlation/request ID while stripping cookies, `Authorization`, tokens, and query strings. Keep `/health/ready` fail-closed on required dependencies and register timer/connection cleanup on `SIGTERM`/`SIGINT`.
6. **Verify (`NODE-12`):** Add deterministic `node --test` cases covering happy paths, invalid config, malformed payloads, wrong listener `404`, replay/race conflicts, upstream timeout/error, and store-outage `503`. Run `node-sdlc/node-verify`.

## Outputs

Updated `src/` modules, `.env.example` / `deploy/` definitions if touched, and deterministic `node --test` coverage for success and failure boundaries.

## Checks

Run `node-sdlc/node-verify` (syntax + unit/contract tests + `secret-scan` + conditional `dependency-audit`). Test real-store behavior (for example via `TEST_REDIS_URL_FILE`) separately when store logic changed.

## Failure handling

Stop and raise a decision or `GAP` if listener isolation, secret delivery, upstream timeout budget, or session-key compatibility (`REDIS_KEY_PREFIX` bump) is undefined.

## Owner

Product technical owner for implementation; security owner for identity and listener boundaries.

## Provenance

Authored for Dev Brain from `nalsoft-sso-service` (`src/config.js`, `src/http.js`, `src/store.js`, `src/iam.js`) and `rules/stack/node-service.md`.

<!-- dev-brain:export -->
## Exported shared resources

Repository paths named in this skill resolve inside this folder under `shared/`.

| Repository path | Exported copy |
|---|---|
| `DEV-BRAIN-PLAN.md` | `shared/DEV-BRAIN-PLAN.md` |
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
| `workflow/code-review.md` | `shared/workflow/code-review.md` |
| `workflow/design.md` | `shared/workflow/design.md` |
| `workflow/documentation.md` | `shared/workflow/documentation.md` |
| `workflow/release-backend.md` | `shared/workflow/release-backend.md` |
| `workflow/release-mcp.md` | `shared/workflow/release-mcp.md` |
| `workflow/release-mobile.md` | `shared/workflow/release-mobile.md` |
| `workflow/release-node-service.md` | `shared/workflow/release-node-service.md` |
| `workflow/release-web.md` | `shared/workflow/release-web.md` |
| `workflow/task-routing.md` | `shared/workflow/task-routing.md` |
