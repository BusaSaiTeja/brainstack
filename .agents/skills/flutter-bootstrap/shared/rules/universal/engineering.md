# Engineering outcomes

Applies to every stack and every task that changes behavior. Loads with the universal profile for planning, implementation, and review.
Expands [GLOBAL-02 and GLOBAL-03](../global.md). Related: [security](security.md), [evidence](evidence.md), [change authority](change-authority.md), [API standards](../standards/api.md), [review protocol](../../workflow/code-review.md).

```text
Requirement or defect -> Acceptance examples -> Boundaries and owners -> Invariants
    -> Concurrency policy -> Failure and recovery -> Tests -> Evidence
```

Rules here state outcomes. Stack and standard rules own the mechanisms; link to them instead of copying their detail.

## Requirements and scope

| ID | Required outcome | Enforcer |
|---|---|---|
| ENG-01 | Trace each behavior change to a requirement ID, a reproduced defect, or a recorded decision. Do not add untraced behavior. | Plan review: each changed behavior cites a requirement, defect, or ADR in the traceability record. |
| ENG-02 | Write acceptance examples before implementation. Include success, invalid input, denial, conflict, and duplicate outcomes where they apply. | Each example maps to a stable case in the [test-case template](../../profiles/documents/test-cases.md). |
| ENG-03 | Give each nonfunctional requirement a target, workload or device, measurement method, owner role, and release gate. Do not use arbitrary universal numbers. | Requirement review; stack verification compares the measurement with the recorded target. |
| ENG-04 | Keep missing business decisions as `GAP` lines with an owner role. Never derive an approved schema or API from placeholder screens. | Document validation lists open `GAP` lines; readiness review blocks dependent work. |
| ENG-05 | Start a bug fix with reproduction and cause. State the preserved behavior before a refactor. Use consumer examples for API-only work. | A regression test fails before the fix and passes after it; refactor tests pass unchanged. |

## Boundaries and ownership

| ID | Required outcome | Enforcer |
|---|---|---|
| ENG-06 | Record each feature's state owner, data contract, authorization, failure behavior, cache policy, concurrency policy, tests, documentation, and operational impact. | Delivery-plan checklist; [review](../../workflow/code-review.md) layer 4 reports a missing owner. |
| ENG-07 | Give each responsibility one owner: one transaction owner, one retry owner, one state owner per datum, and one canonical contract. | Review step names each owner; two owners for one responsibility is a blocking finding. |
| ENG-08 | Keep dependency direction one way. Composition depends on features; features never import sibling features; shared code imports neither. | Stack boundary lint or import check in CI ([React](../stack/react.md), [Flutter](../stack/flutter.md)). |
| ENG-09 | Put each check at its owning boundary: structure at transport, business rules in the domain, essential invariants in database constraints. Client checks only assist users. | Direct backend tests that bypass the client; detail in [SEC-03](security.md) and [DB-02](../stack/oracle-ords.md). |
| ENG-10 | Keep product business rules (approvals, calendars, limits, employee scope, tenancy) in the product repository. Shared Dev Brain resources hold no product rule. | Review and scaffold content checks reject product facts in shared resources. |

## Data integrity and invariants

| ID | Required outcome | Enforcer |
|---|---|---|
| ENG-11 | Write each invariant as a testable statement. Name the layer that enforces it: constraint, domain package, or service. | An invariant test attempts the violation directly against the enforcing layer. |
| ENG-12 | Define legal state transitions per aggregate and the version or lock that guards them. Reject illegal transitions on the server. | Transition-table tests with stale-version cases; Oracle detail in [DB-07 and DB-08](../stack/oracle-ords.md). |
| ENG-13 | Define precision, rounding, time zone, calendar date, and identifier contracts end to end. Do not convert values silently between layers. | Adapter round-trip tests with boundary values, for example [REACT-04](../stack/react.md). |
| ENG-14 | Report success only after the owning store confirms persistence. Show queued, pending, and confirmed outcomes as distinct states. | Failure-injection test: a failed write never shows a success message. |
| ENG-15 | List every external side effect. It cannot join a local rollback; document partial outcomes, compensation, and reconciliation. | Tests with dependency failure before and after the local commit; see [DB-10](../stack/oracle-ords.md). |

## Concurrency and recovery

| ID | Required outcome | Enforcer |
|---|---|---|
| ENG-16 | Select a policy for each applicable row of the [plan's concurrency table](../../DEV-BRAIN-PLAN.md#implementation-standards). An unselected policy is an open decision. | One race test per selected policy, for example response order, two-session write, or duplicate command. |
| ENG-17 | Define recovery for each consequential operation: retry, resume, repair, or restore. Name the owner role and the proving evidence. | Recovery test or rehearsal record linked from the release record. |
| ENG-18 | Reuse a mechanism only after inspecting its invariant, callers, and tests. Record its source and why the invariant applies here. | Review notes cite the source file and its test; see [GLOBAL-05](../global.md). |

For external inspiration under ENG-18, add one line per source to each affected skill, rule, or document:

```text
Referenced from repo [owner/name](immutable source URL) — <adapted method>.
```

For shared Dev Brain adaptations, record the exact revision and reviewed paths in Dev Brain's `third-party/upstream.json`.
For product-specific adaptations, use the product's owned provenance record.
A candidate recommendation alone does not mean the capability was adopted or verified.

## Scope, interfaces, and tests

| ID | Required outcome | Enforcer |
|---|---|---|
| ENG-19 | Make the smallest complete change. Prefer existing project mechanisms, platform features, then installed dependencies before adding code or dependencies. Preserve validation, recovery, security, and accessibility. | Review includes affected callers, fixtures, configuration, and exports; rejects speculative options and incomplete shortcuts. |
| ENG-20 | Hide real complexity behind a small interface. Preserve established architecture; add abstractions for demonstrated variation or complexity. | For an affected module, ask whether deletion removes complexity or spreads it into callers. Record the reason for retaining a wrapper. |
| ENG-21 | For warranted tests, prefer supported interfaces and independent expected results. Avoid assertions that repeat the implementation. | Tests describe observable outcomes and survive internal refactoring. Expected results come from requirements, worked examples, or independently established fixtures. |

Test effort follows risk and changed behavior. These rules do not require tests for trivial edits or impose test-first development.

Record an unresolved owner or decision as `GAP: <what is missing> - owner: <role> - acceptance: <condition>`.
Missing evidence follows the [evidence rules](evidence.md); it never becomes an assumed pass.

## Provenance

Referenced from repo [DietrichGebert/ponytail](https://github.com/DietrichGebert/ponytail/blob/96608e078b2d5ea607c5c3b8b5a54d1c1fba6846/skills/ponytail/SKILL.md) — smallest complete changes, reuse order, and preserved safeguards.
Referenced from repo [mattpocock/skills](https://github.com/mattpocock/skills/tree/5863806dd4e15c63174bee4e7515a4256792ecfa/skills/engineering) — interface depth, the deletion test, and behavior tests with independent expectations.

Methods adapted in owned words. No upstream files were copied.
