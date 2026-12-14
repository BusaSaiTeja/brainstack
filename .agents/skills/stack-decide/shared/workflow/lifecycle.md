# Requirements-to-maintenance lifecycle

Applies to every product that adopts Dev Brain. It sets the order of acceptance; stack rules and product decisions keep their own owners.
Source: [plan section 5](../DEV-BRAIN-PLAN.md#5-development-workflow) and [plan section 6](../DEV-BRAIN-PLAN.md#6-verification-delivery-and-operations).
Skill choice per task lives in [task routing](task-routing.md). Readiness checks live in [checklists](checklists.md).

```text
intake -> platform -> design -> foundation -> implement -> verify -> review -> release -> operate
   ^                                                                                       |
   +------------------ incidents, defects, change requests, retirement --------------------+
```

## Stages, owners, and exit conditions

Plan stage 6 ("Verify and review") uses two stage IDs: `verify` and `review`. The executing role does the work; the accepting owner records the exit.
The plan names "developer" and "reviewer/tester" as stage owners. Dev Brain treats them as executing roles; `technical-owner` accepts their exits.

| # | Stage ID | Main work and artifacts | Executes | Accepting owner: exit condition |
|---|---|---|---|---|
| 1 | `intake` | Existing behavior, PRD, business rules, permission cases, requirement IDs, acceptance examples. | `sdlc-documentation` | `business-owner`: selected scope agreed. |
| 2 | `platform` | Capability spike, platform ADR, selected profiles, package conditions. See [stack decision](stack-decision.md). | `sdlc-plan` | `technical-owner`: hard requirements demonstrated feasible. |
| 3 | `design` | UX/prototype, page brainstorms, architecture, threats, API, schema, test scenarios. | `sdlc-plan`, `sdlc-documentation` | Each relevant owner: slice contracts agree and blockers are resolved. |
| 4 | `foundation` | Locked brain/profile, existing architecture inventory, runnable skeleton, scripts, CI. | `sdlc-developer` | `technical-owner`: applicable baseline checks ran honestly. |
| 5 | `implement` | Plan within authorized scope; API/data/client vertical slice; meaningful tests. | `sdlc-developer` | `technical-owner`: a real business journey integrates early. |
| 6a | `verify` | Relevant checks with recorded results and limits. | `sdlc-verify` | `technical-owner`: required checks PASS or carry an authorized exception. |
| 6b | `review` | Six-layer [review](code-review.md): data, HTTP, models, state/cache, UI, access. | `sdlc-review` | `technical-owner` (`security-owner` for security findings): blocking findings resolved against final content. |
| 7 | `release` | Real-service integration, UAT, release manifest, configuration, compatibility, recovery, notes. | `sdlc-developer` with release skills | `business-owner` records acceptance; `release-owner` records operational readiness. |
| 8 | `operate` | Rollout observation, incidents, dependencies, recovery drills, documentation, retirement. See [operations](operations.md). | `sdlc-core/maintain` procedure | `operations-owner` and `product-owner`: measurable service and recovery obligations met. |

## Artifact states

```text
not started --> in progress --> accepted
                  |      ^          |
                  v      |          | relevant change invalidates its evidence (GLOBAL-09)
               blocked --+          v
                               in progress
```

- `accepted` needs the accepting owner's recorded decision and current evidence. Generated text is not acceptance.
- `blocked` needs a line in the form `GAP: <what is missing> - owner: <role> - acceptance: <condition>`.
- Artifact state and check result are separate. Checks use `PASS`, `FAIL`, `NOT RUN`, or `NOT APPLICABLE` (GLOBAL-08).

## Per-slice flow

Work per demonstrable slice: one business journey across data, API, client, and tests.

```text
Slice selected (requirement IDs)
  -> Contracts: page brainstorm -> MD.050 block -> API operation -> schema change -> test cases
  -> Plan (sdlc-plan): files, owners, checks, rollout
  -> Implement (sdlc-developer): schema -> packages -> handler -> DTO/adapter -> state -> UI -> tests
  -> Verify (sdlc-verify)  ||  Review (sdlc-review)
  -> Fix -> re-verify and re-review the affected content
  -> Walkthrough + traceability update
  -> Joins a release: release-web.md | release-mobile.md | release-backend.md
```

- Bugs start with reproduction and cause analysis (`sdlc-core/systematic-debugging`). Refactors state the preserved behavior first.
- API-only tasks use consumer examples, not invented UI. Release routes: [web](release-web.md), [mobile](release-mobile.md), [backend](release-backend.md).

## Coverage across stages

Apply each [required design and delivery coverage](../DEV-BRAIN-PLAN.md#required-design-and-delivery-coverage) row to every affected slice; record a reason and owner when it does not apply.
The table below shows where each row starts and where it closes. The plan table holds the artifacts and skills per row.

| Plan workstream | Starts | Closes | Product evidence location |
|---|---|---|---|
| Product and feasibility | `intake` | `platform` | `docs/01-product/`, `docs/04-decisions/` |
| UX and interaction | `design` | `review` | `docs/02-application-design/` |
| Schema and domain | `design` | `release` | `docs/07-database-design/`, migrations |
| API and integration | `design` | `release` | `docs/06-api-design/openapi.yaml` |
| Frontend architecture | `platform` | `review` | `docs/03-architecture/` |
| Cache and offline | `design` | `operate` | `docs/03-architecture/`, `docs/10-testing/runs/` |
| Security and concurrency | `intake` | `operate` | `docs/05-security/threat-model.md` |
| Performance and capacity | `intake` (targets) | `operate` | `docs/10-testing/runs/`, `docs/14-operations/service.md` |
| Verification and acceptance | `intake` (draft) | `release` | `docs/10-testing/` |
| Review and documentation | `design` | `release` | `docs/11-code-reviews/`, `docs/13-traceability/` |
| Release and operation | `design` (plan) | `operate` | `docs/12-deployment/`, `docs/14-operations/` |

## How stages overlap

- Stages order acceptance. They do not forbid early work on a later stage. Draft tests, threats, and targets during `intake`.
- A platform spike can run while the PRD finishes. Platform exit still needs requirement IDs for each hard requirement.
- Later slices can be in `design` while earlier slices are in `implement`. One slice's exit does not accept the next slice.

## Blocking rules

| Condition | Effect |
|---|---|
| Missing business decision (approval, calendar, limit, scope, tenancy) | Block dependent work. Record a GAP line. Continue independent authorized work. |
| Placeholder screen without an approved API or schema | Never invent the schema or API. Block that slice's contract work. |
| Consequential choice without a record | Block the affected implementation (GLOBAL-03). |
| Required check is `FAIL` or `NOT RUN` | The stage cannot exit (GLOBAL-08). |
| Blocking review finding | Fix it, or record an authorized exception with approver and expiry (SEC-15). |
| Platform capability not demonstrated | Block dependent slices. The profile stays `candidate`. |
| Content changed after evidence | Re-run affected checks and re-review (GLOBAL-09). |

## Evidence recording

Record at each stage exit: inputs, selected skills, owners, content fingerprint, results, findings, and release reference.
Follow [evidence rules](../rules/universal/evidence.md) and `sdlc-core/evidence-contract`.

| Evidence | Product location | Writer skill |
|---|---|---|
| Per-run check output | `.brain/evidence/` (ignored); publish as CI artifacts | `sdlc-core/evidence-contract` |
| Test run | `docs/10-testing/runs/<RUN-ID>.md` ([template](../profiles/documents/test-report.md)) | `docs-architect/docs-test-plan` |
| UAT decision | `docs/10-testing/uat/<RELEASE-ID>.md` ([template](../profiles/documents/uat.md)) | `docs-architect/docs-test-plan`; `business-owner` decides |
| Review record | `docs/11-code-reviews/<task>.md` | `sdlc-core/code-review` |
| Task walkthrough | `docs/walkthroughs/<task-id>.md` | `sdlc-core/walkthrough` |
| Release record | `docs/12-deployment/releases/<RELEASE-ID>.md` | `docs-architect/docs-deployment` |
| Traceability | `docs/13-traceability/traceability.json` | `sdlc-core/doc-coherence` |

## Skills by stage

Registry IDs use `<plugin>/<skill>`. Select the minimal applicable set; do not invoke every skill on every edit.

| Stage | Skill IDs |
|---|---|
| `intake` | `docs-architect/docs-product-prd`, `sdlc-core/arbitration`, `docs-architect/docs-test-plan`, `sdlc-core/doc-coherence`, `docs-architect/docs-scaffold` |
| `platform` | `sdlc-core/stack-decide`, `sdlc-core/arbitration`, `docs-architect/docs-architecture` |
| `design` | `sdlc-core/design-system`, `sdlc-core/design-brainstorm`, `docs-architect/docs-application-design`, `sdlc-core/ui-ux-web`, `sdlc-core/ui-ux-mobile`, `docs-architect/docs-security`, `api-architect/api-contract`, `api-architect/api-document`, `schema-architect/schema-model`, `schema-architect/schema-document`, `docs-architect/docs-delivery-plan` |
| `foundation` | `react-sdlc/react-bootstrap`, `flutter-sdlc/flutter-bootstrap`, `docs-architect/docs-onboarding`, `docs-architect/docs-context`, `sdlc-core/vendoring-freshness`, `sdlc-core/dependency-audit` |
| `implement` | `react-sdlc/react-slice`, `flutter-sdlc/flutter-slice`, `schema-architect/schema-emit`, `schema-architect/plsql-conventions`, `api-architect/api-emit-handler`, `api-architect/api-collection`, `sdlc-core/systematic-debugging` |
| `verify` | `react-sdlc/react-verify`, `flutter-sdlc/flutter-verify`, `api-architect/api-audit`, `schema-architect/schema-audit`, `sdlc-core/performance-review`, `sdlc-core/secret-scan`, `sdlc-core/evidence-contract` |
| `review` | `sdlc-core/code-review`, `sdlc-core/security-review`, `sdlc-core/ui-ux-review`, `sdlc-core/doc-coherence`, `sdlc-core/walkthrough` |
| `release` | `react-sdlc/react-ship`, `flutter-sdlc/flutter-ship`, `schema-architect/schema-promote`, `api-architect/api-publish`, `docs-architect/docs-deployment` |
| `operate` | `sdlc-core/maintain`, `docs-architect/docs-operations`, `sdlc-core/systematic-debugging`, `sdlc-core/dependency-audit`, `docs-architect/docs-guide`, `docs-architect/docs-reference` |

`agent-sdlc/*` skills apply only when the product requires an AI runtime. Installing that plugin does not enable agent delegation.
