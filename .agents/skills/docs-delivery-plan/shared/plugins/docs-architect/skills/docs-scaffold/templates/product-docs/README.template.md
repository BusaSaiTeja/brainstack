# {{PRODUCT_NAME}} documentation

This file routes readers to the authoritative document for each concern.
Numbered folders define reading order. They are navigation, not sequential approval gates.
A listed path does not mean the document exists, is complete, or is approved. Check its artifact state.

## Document routing

The routing table is the project path mapping. Writers and `check-structure.mjs` read it.
Change a path here only when the project adopts an existing authoritative document. Never keep two copies.

| Stage folder | Artifact ID | Authoritative path | Owner skill | Artifact state |
|---|---|---|---|---|
| 01-product | `product-prd` | `docs/01-product/{{APP_CODE}}-PRD.md` | `docs-architect/docs-product-prd` | not started |
| 02-application-design | `application-design` | `docs/02-application-design/{{APP_CODE}}-MD050-Application-Design.md` | `docs-architect/docs-application-design` | not started |
| 02-application-design | `design-brainstorm` | `docs/02-application-design/design-brainstorm/README.md` | `sdlc-core/design-brainstorm` | not started |
| 03-architecture | `architecture` | `docs/03-architecture` | `docs-architect/docs-architecture` | not started |
| 04-decisions | `decision` | `docs/04-decisions/ADR-<ID>.md` | `sdlc-core/arbitration` | not started |
| 05-security | `security-design` | `docs/05-security/threat-model.md` | `docs-architect/docs-security` | not started |
| 06-api-design | `api-design` | `docs/06-api-design/{{APP_CODE}}-MD060-API-Design.md` | `api-architect/api-document` | not started |
| 06-api-design | `api-reference` | `docs/06-api-design/reference.md` | `docs-architect/docs-reference` | not started |
| 07-database-design | `database-design` | `docs/07-database-design/{{APP_CODE}}-MD070-Database-Design.md` | `schema-architect/schema-document` | not started |
| 07-database-design | `schema-reference` | `docs/07-database-design/reference.md` | `docs-architect/docs-reference` | not started |
| 08-design-system | `design-system` | `docs/08-design-system/README.md` | `sdlc-core/design-system` | not started |
| 09-delivery-plans | `delivery-plan` | `docs/09-delivery-plans/<TASK-ID>.md` | `docs-architect/docs-delivery-plan` | not started |
| 10-testing | `test-plan` | `docs/10-testing/test-plan.md`, `docs/10-testing/test-cases.md` | `docs-architect/docs-test-plan` | not started |
| 10-testing | `test-execution-report` | `docs/10-testing/runs/<RUN-ID>.md` | `docs-architect/docs-test-plan` | not started |
| 10-testing | `uat-record` | `docs/10-testing/uat/<RELEASE-ID>.md` | `docs-architect/docs-test-plan` | not started |
| 11-code-reviews | `review-report` | `docs/11-code-reviews/<TASK-ID>.md` | `sdlc-core/code-review` | not started |
| 12-deployment | `deployment-runbook` | `docs/12-deployment/runbook.md` | `docs-architect/docs-deployment` | not started |
| 13-traceability | `traceability` | `docs/13-traceability/traceability.json` | `sdlc-core/doc-coherence` | not started |
| 14-operations | `operations` | `docs/14-operations/service.md` | `docs-architect/docs-operations` | not started |
| 15-user-guides | `user-guide` | `docs/15-user-guides/<TASK>.md` | `docs-architect/docs-guide` | not started |

Artifact states are `not started`, `in progress`, `blocked`, and `accepted`.
Only the accountable owner role sets `accepted`. Generated text is not acceptance.

## Open gaps

| Gap | Owner | Acceptance condition |
|---|---|---|
| GAP: product owners not yet recorded - owner: product-owner - acceptance: owner roles listed for each accepted artifact | product-owner | Each row with state `accepted` names its accepting role |
