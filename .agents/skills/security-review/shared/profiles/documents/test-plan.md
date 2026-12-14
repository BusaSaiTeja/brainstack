# {{PRODUCT_NAME}} — Test strategy and plan

| Document control | Value |
|---|---|
| Product / selected profiles | {{PRODUCT_AND_PROFILES}} |
| Scope / requirement IDs | {{SCOPE_AND_IDS}} |
| Plan version / source revision | {{PLAN_VERSION_AND_SOURCE}} |
| Owner / reviewers | {{OWNERS}} |
| Status | Draft; required execution is not established by this document |
| Related contracts | {{PRD_MD050_ARCHITECTURE_API_SCHEMA_SECURITY_LINKS}} |

Draft this plan during requirements and design. Refine it per slice, then capture actual execution separately.
Keep this document at the existing canonical testing path when adopting a project.

## 1. Scope and acceptance

Define included journeys, changed boundaries, exclusions with reasons, and product acceptance conditions.
Separate mock-backed, real-service, device, database, and deployed-environment readiness.

## 2. Risks and traceability

| Risk / requirement / page | Expected behavior or invariant | Case IDs / executable tests | Owner | Required gate |
|---|---|---|---|---|
| {{RISK_AND_IDS}} | {{EXPECTED_OUTCOME}} | {{CASE_OR_TEST_REFERENCES}} | {{OWNER}} | {{GATE}} |

Prioritize data integrity, denied access, money or personal data, concurrency, irreversible actions, recovery, and affected business journeys.
Coverage percentages alone do not establish behavioral coverage.

## 3. Test levels and responsibilities

| Boundary | Required approach when affected | Execution owner |
|---|---|---|
| Domain logic and validation | Unit tests for meaningful invariants, transitions, and failure cases | {{OWNER}} |
| React UI and hooks | Component/integration tests for interaction and state ownership | {{OWNER}} |
| Flutter widgets and state | Widget, Cubit/Bloc, repository, host and affected package tests | {{OWNER}} |
| Models and contracts | DTO/serialization/runtime-boundary and consumer/provider checks | {{OWNER}} |
| Oracle and ORDS | Compilation, constraints, transactions, complete module inventory and real HTTP checks | {{OWNER}} |
| Complete business journey | Relevant browser/device/integration/E2E tests with real dependencies | {{OWNER}} |
| Human acceptance | Business scenarios with a named decision owner and actual observations | {{OWNER}} |

Use risk-appropriate tests; do not create duplicate tests that merely mirror implementation.

## 4. Environments, devices, and test data

Record build/artifact identities, configuration, backend revisions, prerequisites, test accounts/roles, fixtures, and reset/cleanup procedures.
Define supported browsers, devices, OS versions, viewports, input methods, locales, themes, and representative data volumes.
Use isolated data and approved access. Keep credentials and personal data outside documents, screenshots, logs, and fixtures.
Mark unavailable environments or dependencies as gaps with an owner and acceptance condition.

## 5. Scenario catalog

Maintain stable case IDs in the companion case catalog or existing test-management system.
Link automated cases to source tests instead of copying every assertion into prose.
Include happy paths, invalid/missing/boundary values, denied actions, empty data, dependency failure, recovery, and regression cases.
Record preconditions, expected results, test level, automation status, and the evidence required for each critical scenario.

## 6. Identity and security

Cover login, expiry, refresh rotation, simultaneous requests/tabs, ambiguous refresh outcomes, revocation, logout failure, and account switching.
Test server application/record/tenant/action authority directly; route and button checks alone do not prove authorization.
Include applicable cookie, CSRF/CORS, redirect, injection/XSS, file access, upload, secret exposure, dependency, and resource-limit cases.
Link each selected threat control to its verification; state justified exclusions and owned exceptions.

## 7. Concurrency and data integrity

Cover competing edits/transitions, stale versions, lock ordering/timeouts, duplicate commands, idempotency fingerprints, and lost responses.
Use independent sessions for database contention tests; a sequential client test does not demonstrate concurrent database behavior.
Check hidden commits, mandatory audit atomicity, rollback, pooled-session identity isolation, and external partial outcomes.
Test outbox/deduplication/reconciliation when the operation requires reliable side effects.

## 8. Cache, offline, and application lifecycle

Cover query keys/invalidation, list/detail/counter consistency, bounded freshness, and cleanup after identity changes.
When applicable, test durable pending work, duplicate replay, conflicts, storage exhaustion/eviction, migration, and account isolation.
For PWA, include worker updates and older cached clients. For Flutter, include resume, process death, deep links, and permission changes.
Distinguish queued local work from server-confirmed persistence; verify retained drafts and recovery notices.

## 9. Interaction, accessibility, and localization

Check loading, empty, error, denied, and loaded states, plus relevant pending/validation/conflict/offline states.
Verify keyboard/focus, screen-reader names and states, touch/back behavior, contrast, text scaling, reduced motion, and long content.
Test supported responsive/adaptive layouts, themes, formats, locales, timezones, and RTL where required.
Link selected page brainstorm decisions and MD.050 behavior to their corresponding checks.

## 10. Performance, reliability, and capacity

| Measure | Agreed target | Workload / device | Method / environment | Owner / evidence |
|---|---|---|---|---|
| {{MEASURE}} | {{TARGET_OR_OWNED_GAP}} | {{REALISTIC_WORKLOAD}} | {{METHOD}} | {{OWNER_AND_EVIDENCE}} |

Select relevant startup, interaction/frame time, API latency/throughput, SQL plans/lock waits, memory, storage, network, battery, and artifact-size measures.
Measure representative targets; avoid invented universal thresholds or a single happy-path timing.
Include dependency timeout, retry limits, degradation, and recovery under the expected workload.

## 11. Migration, compatibility, deployment, and recovery

Cover fresh install, upgrade, persisted-data migration, supported older clients, API/schema compatibility, and partial migration failure.
For ORDS, redeploy the full module twice and compare active endpoints, bindings, and security associations.
Verify applicable VM smoke checks, artifact promotion/restore, mobile internal distribution, and eligible baseline-specific patch checks.
Record repair/restore prerequisites and observations; do not assume schema or mobile binary changes support instant rollback.

## 12. Commands and execution evidence

| Check / case set | Exact command or manual procedure | Prerequisites | Required result / artifact | Owner |
|---|---|---|---|---|
| {{CHECK}} | {{COMMAND_OR_LINKED_PROCEDURE}} | {{PREREQUISITES}} | {{RESULT_AND_EVIDENCE}} | {{OWNER}} |

Use the selected stack tools and project scripts. Never include live secrets in commands.
Capture actual runs under the project's evidence policy with revision/artifact identity, environment, results, and limitations.
Use `PASS`, `FAIL`, `NOT RUN`, or justified `NOT APPLICABLE`. Required checks without execution evidence cannot pass.
Relevant source, configuration, contract, or artifact changes invalidate affected evidence.

## 13. Defects, UAT, and release criteria

Link defects to the authoritative tracker with severity, trigger, impact, owner, status, fix revision, and re-test evidence.
Do not create a competing defect log. Keep failed, blocked, flaky, and quarantined required checks visible.
Define entry/exit criteria, required checks, blocker policy, authorized exceptions, UAT scenarios, and release decision ownership.
Business acceptance requires its own recorded decision; automated test success does not imply UAT approval.

## 14. Gaps, owners, and maintenance

| Gap / exception | Risk | Owner | Acceptance or compensating control | Review point / status |
|---|---|---|---|---|
| {{ITEM}} | {{IMPACT}} | {{OWNER}} | {{CONDITION}} | {{REVIEW_POINT}} |

Update affected scenarios and traceability when requirements, UI, API, schema, identity, or deployment behavior changes.
Add confirmed incident regressions and retire obsolete cases with a recorded reason.
