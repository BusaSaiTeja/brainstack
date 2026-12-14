---
name: performance-review
description: "Use when a requirement, change, or incident affects startup, interaction, network, memory, storage, bundle or binary size, build time, or API and SQL latency. Produces product budgets with workloads, before and after measurements on the weakest supported targets, and regression limits in the test plan and run report. Never invents universal numbers, optimizes without measurement, or claims an improvement smaller than measured variation."
---

# performance-review

## Purpose

Hold performance to product budgets with measured evidence.
Each budget names a target, a workload, a weakest supported target, a method, an owner, and a regression limit.
Each optimization shows a reproducible bottleneck and a measured improvement.

```text
Requirement -> Budget and workload -> Baseline (before) -> Profile bottleneck
      -> Single change -> After measurement -> Compare with budget and limit -> Guard
```

## Triggers

- A PRD or design sets or changes a nonfunctional target.
- `sdlc-core/code-review` selects the cost, latency, rendering, or query trigger.
- A change adds a dependency, large asset, new query, new list, or new background work.
- `sdlc-core/maintain` reports capacity or latency drift.
- A user or monitor reports slowness.

Do not add caching, memoization, isolates, or indexes without a measured bottleneck.

## Inputs

| Input | Source | Required |
|---|---|---|
| Budgets | PRD quality requirements; `docs/10-testing/test-plan.md` section 10 | Yes; otherwise `GAP` for `product-owner` |
| Workload | Data volume, concurrency, network profile, from product owners | Yes; otherwise `GAP` |
| Weakest supported targets | Platform ADR under `docs/04-decisions/` | Yes |
| Baseline revision | Reference revision before the change | For before/after comparison |
| Environment identity | Build mode, device, browser, database, configuration | Yes |
| Stack rules | `rules/stack/react.md`, `rules/stack/flutter.md`, `rules/stack/oracle-ords.md`, `rules/stack/node-service.md` | When affected |

## Applicable profiles

All selected profiles. Measure in production-equivalent build modes:

| Profile | Build mode and typical tools |
|---|---|
| `web-react`, `web-react-pwa` | Production `vite build` served statically; browser Performance and Network panels; Web Vitals; bundle output report. |
| `web-nextjs` | Selected static or Node production build; server timing; hydration cost; route payloads. |
| `mobile-flutter-bloc` | Profile or release mode on a physical device; Flutter DevTools frame, memory, and network views; build size analysis. |
| `backend-oracle-ords` | Actual execution plans, round trips, lock waits, and HTTP latency under representative load. |
| `backend-node-service` | Node event-loop/request latency, store Lua/pipeline round trips, proxy `keepalive`/`429`, and timeout chain under load. |
| `universal` | Product-selected tools with recorded identity. |

## Authority

| Action | Limit |
|---|---|
| Read | Source, budgets, previous run reports, monitoring data through authorized access. |
| Execute | Local builds, profilers, benchmarks, and load tests against non-production environments. |
| Write | Budget rows in `docs/10-testing/test-plan.md` section 10 and run reports under `docs/10-testing/runs/`. |
| Optimizations | Through the implementation skill in authorized scope. |
| Needs human approval | Load tests on shared environments, any production measurement that adds load, paid tooling. |
| Never | Set a budget value on the owner's behalf, commit, or publish measurements with personal data. |

## Procedure

1. List the affected dimensions from the dimension table.
2. Find the agreed target for each dimension in the PRD or test plan.
3. Record each missing target as `GAP` with owner role and acceptance condition. Do not invent a value.
4. Define the workload: data volume, concurrency, network profile, and cache state.
5. Select the weakest supported target from the platform ADR.
6. Fix the measurement method, build mode, and environment identity before measuring.
7. Measure the baseline revision. Repeat runs and record count, median, and worst value.
8. Profile to locate the bottleneck. Record the evidence, not a guess.
9. State one hypothesis that links the bottleneck to the dimension.
10. Make one change through the implementation skill.
11. Measure the changed revision with the same workload, method, and run count.
12. Compare the result with the budget and with the baseline spread.
13. Treat a difference inside the observed spread as no change.
14. Compare with the regression limit. A result past the limit is `FAIL`.
15. Add an automated guard where the stack allows one. Examples: bundle size check, query plan check.
16. For production concurrency readiness (`WEB-16`, `BACK-18`), audit in strict `W -> lambda -> L -> Proof` causal order before sign-off (only override order during an active live outage to apply emergency edge `limit_req`, retry kill-switches, or minimal pool relief before cutting `W`):
    - 1st — Cut latency (`W`): eliminate unpooled proxy TLS handshakes (`upstream` `keepalive`), per-request autonomous auth commits (use throttled updates + `SKIP LOCKED`), repeated permission checks, missing/unaligned indexes (prefer composite SARGable and `ORDER BY` sort-aligned indexes, avoid function-wrapped predicates, drop unused write-heavy indexes), skewed-predicate histogram/cursor instability, row-by-row SQL loops, mutable package globals (`ORA-04068`), unsplit facet scans on pagination, and heavy intermediate export JSON/CLOB buffering.
    - 2nd — Eliminate fake throughput (`lambda`): enforce single-owner non-compounding retries, zero auto-retries on heavy exports/blobs, no heavy feature fetches on global app-shell mount, no reconnect/focus refetch herds, bounded search cache TTLs, off-peak batch job schedules, bounded concurrent heavy-export admission (`429 Retry-After`), and edge `limit_req` throttling (`429 Retry-After` + gzip `application/problem+json`).
    - 3rd — Scale concurrency (`L`) & hardware headroom: compute Little's Law (`L = lambda * W` and `C_peak` across all replicas, rolling-deploy overlap, scheduled workers, and shared tenants) on measured clean `W` and `lambda`; enforce multi-node HA across failure domains, pre-warm pools, set fail-fast wait (`~5s`) and SQL/upstream deadlines (`<= 15s`) aligned with `client > proxy > backend` timeouts, raise `worker_connections` with matching OS `ulimit -n`, and size instance-wide (`CDB$ROOT`/cluster) CPU/edition caps, `PROCESSES`/`SESSIONS`, and cache/workarea (`SGA`/`PGA` or store memory).
    - 4th — Peak load verification (`Proof`): disable all mock/stub interceptors, enable correlated end-to-end telemetry (`$request_id` -> upstream latency -> mid-tier pool wait -> DB/store trace), and pass a staged multi-user VU ramp plus replica-failover drain test proving zero `5xx`/drops, `p95` within budget, bounded DB/service CPU, and zero pool waits.
17. Record results in a run report. Update budget rows when owners agree new values.

| Dimension | Measure examples | Notes |
|---|---|---|
| Startup | Time to first useful screen; cold and warm start; LCP media `fetchpriority` / preload sequencing | Measure cold start on the weakest device. |
| Interaction | Input-to-response time (INP); frame time; long tasks (`scheduler.yield` chunking); off-screen `content-visibility: auto` + `contain-intrinsic-size` | Include list scroll, form input, and complex-layout reflow checks. |
| Network | Request count, bytes, waterfall, duplicate calls | Use the product network profile. |
| Memory | Peak and retained memory after a journey | Repeat the journey to detect growth. |
| Storage | Local database, cache, and IndexedDB size; quota behavior | Include eviction and upgrade cases. |
| Bundle or binary | Compressed web bundle per route; app download and install size | Record per platform and architecture. |
| Build | CI wall time for verify and release builds | Record cache state. |
| API and SQL | Latency percentiles, throughput, plans, logical reads, lock waits | Use representative data volume and concurrency. |

Budget row format, matching test plan section 10:

```text
| <Measure> | <target>; regression limit <value or GAP> | <workload / device> | <method / environment> | <owner role / evidence link> |
```

Regression limits are product decisions. Propose a value from measured variation; the owner accepts it.

## Outputs

- Budget rows in `docs/10-testing/test-plan.md` section 10, structure owned by `docs-architect/docs-test-plan`.
- Run reports at `docs/10-testing/runs/<RUN-ID>.md`, using `profiles/documents/test-report.md`.
- Performance findings in `docs/11-code-reviews/<task>.md` when part of a review.
- `GAP` entries for missing targets, workloads, or regression limits.

## Checks

| ID | Check | PASS condition |
|---|---|---|
| C1 | Budget source | Every measured dimension has an owner-agreed target or a `GAP` with owner. |
| C2 | Workload | Every measurement names data volume, concurrency, network profile, and target device or environment. |
| C3 | Weakest target | Measurements ran on the weakest supported target, or the run report records the limit. |
| C4 | Build mode | Measurements used a production, profile, or release build as applicable. |
| C5 | Before and after | Both measurements use the same workload, method, and run count. |
| C6 | Variation | The report states run count, median, and worst value for both revisions. |
| C7 | Budget result | Each dimension shows `PASS`, `FAIL`, or `NOT RUN` against its target and regression limit. |
| C8 | Evidence identity | Each result names the content fingerprint and environment identity. |
| C9 | Multi-user concurrency readiness | Before production release under concurrent load, latency (`W`), fake load (`lambda`), post-cleanup `C_peak`/CPU/proxy concurrency (`L`), and staged peak VU load proof are `PASS` in causal order (`WEB-16`, `BACK-18`). |

## Failure handling

| Condition | Action |
|---|---|
| No agreed target | Record `GAP` for `product-owner`. Report the measured value without a pass claim. |
| Weakest target unavailable | Measure on the nearest target. Record `NOT RUN` for the required target. |
| Variation hides the effect | Increase runs or reduce noise sources. Do not claim improvement. |
| Optimization breaks behavior | Revert through implementation. Send the defect to `sdlc-core/systematic-debugging`. |
| Shared-environment load test not approved | Record `NOT RUN` with the blocker. |
| Bottleneck is in another owner's service | Record the evidence. Route it to that owner role. |

## Owner

Skill owner: `dev-brain-maintainer`. Budget values: `product-owner` with `technical-owner`.
Capacity in operation: `operations-owner`.

## Provenance

Authored for Dev Brain on 2026-11-12 from DEV-BRAIN-PLAN.md section 4 (Implementation standards) and sections 5 and 6.
Uses test plan section 10 from `profiles/documents/test-plan.md` and the run report from `profiles/documents/test-report.md`.
No upstream files were copied. Referenced from repo [GoogleChrome/modern-web-guidance](https://github.com/GoogleChrome/modern-web-guidance/blob/583b65a74d801452949eee62242c1e432b804b1e/skills/modern-web-guidance/SKILL.md) — web INP chunking (`scheduler.yield`), `content-visibility: auto`, and LCP priority complements. Registry status: `authored`.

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
