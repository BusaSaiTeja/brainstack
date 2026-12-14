# React SPA and PWA implementation

Applies to the React SPA profile. PWA capabilities add explicit storage/worker obligations.
Package versions become supported only after the pinned combination passes its profile fixtures.

## Boundaries and files

```text
src/app/                       composition, router, providers, boot, error boundaries
src/features/<feature>/
  api/                         endpoint DTOs, request builders, transport calls
  models/                      frontend domain/read models and validators
  adapters/                    explicit wire-to-model and model-to-command mapping
  hooks/                       query keys, queries, mutations, feature orchestration
  components/ and pages/       feature UI and route composition
  __tests__/                   behavior and contract fixtures
src/shared/
  api/                         configured Axios, errors, auth/retry, key conventions
  config/ and storage/         validated public settings and storage ports
  lib/ and store/              owned utilities and client-only Zustand stores
  ui/ and navigation/          accessible primitives, route constants, access interpreter
src/styles/                    semantic tokens, typography, global foundations
```

Create folders only for actual responsibilities. A small feature can colocate its adapter and models without losing ownership.
App composes features; features never import siblings; shared imports neither features nor app.
Shared modules state their purpose and limits. Promote code only after a real shared responsibility exists.
Keep transport packages out of components. Avoid repositories, generic service bases, or hooks that merely rename a single call.

## State, hooks, models, and transport

| ID | Required choice or behavior | Enforcer |
|---|---|---|
| REACT-01 | Use strict TypeScript, React Router, Vite, and the locked compatible toolchain. Preserve adoption differences. | Types, production build, runtime-config fixtures. |
| REACT-02 | TanStack Query owns remote data. Zustand owns shared client-only state. Component state owns transient interaction. | State ownership review. |
| REACT-03 | URL state owns shareable filters/paging; React Hook Form and Zod own form input validation. Derive computed values. | Navigation, validation, and reload tests. |
| REACT-04 | Feature adapters map DTO naming, nulls, decimals, dates/timezones, collections, and independent version fields. | Adapter contract tests and boundary validation. |
| REACT-05 | Custom hooks own reusable behavior, not copies of server data. Follow hook rules and clean up external subscriptions. | Hook lint and lifecycle tests where affected. |
| REACT-06 | Effects synchronize external systems. Perform user actions in handlers; avoid effect chains and derived-state synchronization. | Focused code review. |
| REACT-07 | Use one configured Axios boundary per service/identity context, typed request options, cancellation, timeouts, and redacted diagnostics. | Transport failure tests. |
| REACT-08 | Use the shared identity protocol and one bounded retry owner. Retry only contract-safe operations, respecting delay and cancellation. | No refresh loops or multiplied retries under concurrent failures. |
| REACT-09 | Query keys contain identity/scope plus every response-changing filter, sort, page, and parameter. | Key and cross-user isolation tests. |
| REACT-10 | Define freshness, garbage collection, refetch triggers, dependent invalidation, and optimistic rollback per domain. | Mutation/list/detail/counter tests. |
| REACT-11 | Prevent old requests from updating a newer identity or selection. Disable duplicate submission; server concurrency remains authoritative. | Response-order, logout, and double-submit cases. |
| REACT-12 | Validate public runtime settings at startup. Production must reject missing required settings and unauthorized mocks. | Startup and production configuration checks. |

Use generated OpenAPI types where appropriate; types do not validate unknown responses or authorize business actions.
Keep Zod boundary validation proportional to risk. Never use casts to hide unknown wire data.
Keep one central error model; preserve validation, conflict, denial, session expiry, gateway rejection, network failure, and cancellation differences.
Do not automatically retry a non-idempotent mutation after an ambiguous result without a backend idempotency contract.
TanStack Query has its own retry behavior; configure it explicitly when transport owns retry.
See [React effects](https://react.dev/learn/you-might-not-need-an-effect) and [Query retries](https://tanstack.com/query/latest/docs/framework/react/guides/query-retries).

## UI and access

Use existing accessible primitives, semantic design tokens, and documented page patterns.
Model loading, empty, error, denied, and loaded states; also cover pending writes, conflict, and retained drafts when relevant.
Gate protected routes and actions from server authority. Validate redirect destinations; hiding controls never replaces backend authorization.
Check keyboard/focus behavior, readable errors, labels, reduced motion, contrast, localization, RTL where needed, and phone/desktop layouts.
Use feature error boundaries and deliberate recovery; preserve entered data after failed writes.
Success requires server-confirmed persistence unless an approved optimistic contract explains pending and failed outcomes.

## Cache, PWA, and performance

Keep disposable Query caches separate from durable drafts/outbox records and credentials.
PWA uses candidate `vite-plugin-pwa`/Workbox and Dexie only when the selected capability requires them.
Define caching by data class: public assets, versioned shell, public reads, private reads, credentials, and pending writes.
Specify TTL, capacity, identity namespace, encryption needs, eviction, migrations, and account-change cleanup.
Never treat connectivity status as server reachability or browser storage as guaranteed durable storage.
Test worker updates with old clients, active drafts, offline reload, cache eviction, and recovery after schema upgrades.
Never silently discard unsent work during logout, worker activation, or storage cleanup.

Agree product budgets for startup, Core Web Vitals, interactions, bundle bytes, API latency, and representative large datasets.
Profile the production build; inspect network waterfalls, query duplication, long tasks, retained memory, images, fonts, and route chunks.
Use pagination, lazy routes, bounded queries, and appropriately sized media. Add virtualization or memoization when measurements justify them.
Record before/after evidence on supported low-end targets; do not use blanket `useMemo`, `React.memo`, or empty dependency arrays.

## Verification and release

Use ESLint/boundary checks, strict types, Vitest, Testing Library, MSW, and critical Playwright journeys with applicable accessibility checks.
Keep mocks aligned with real DTOs, errors, access scope, and state transitions. Authentication stays real in the Nalsoft profile.
Passing MSW tests never proves deployed endpoints or credentials work.
Verify direct routes, gateway headers/cookies, runtime settings, CSP/security headers, release identity, and externally served health on the VM.
Apply the [identity rules](../standards/identity.md), [security rules](../universal/security.md), and [review protocol](../../workflow/code-review.md).

Reference applications: Nalsoft Portal for mature slices and review mechanisms; TimeCapture for portable foundations and explicit contract gaps.
Do not promote app IDs, routes, business fields, or unfinished TimeCapture APIs into universal defaults.
