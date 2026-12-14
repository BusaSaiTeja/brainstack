---
name: api-document
description: "Use when an approved API contract (docs/06-api-design/openapi.yaml) is created or changed and its MD.060 API design document must be written or updated. Produces docs/06-api-design/APP-MD060-API-Design.md in the Portal MD.060 structure, with access, failure, concurrency, idempotency, and transaction decisions per operation. Never invents an endpoint or approval, never records deployed facts as design, and never replaces the runtime reference owned by docs-architect/docs-reference."
---

# api-document

## Purpose

Write the MD.060 API design document from the approved canonical contract.
The contract decides operations; this document explains them for reviewers, client teams, and operators.
It follows the Portal MD.060 structure captured in `profiles/documents/nalsoft-structure.json` (catalog entry `api-design` in `profiles/documents/catalog.json`).

```text
approved openapi.yaml + MD.050 access + MD.070 invariants + module manifest
   -> api-document -> docs/06-api-design/<APP>-MD060-API-Design.md
   -> check-design-structure.mjs (structure) -> sdlc-core/doc-coherence (links)
deployed USER_ORDS_* -> docs-architect/docs-reference -> runtime reference (separate file)
```

| Artifact | Owner | Answers |
|---|---|---|
| `docs/06-api-design/openapi.yaml` | `api-architect/api-contract` decisions, `product-owner` and `technical-owner` approval | What the API is specified to be (machine-readable). |
| `docs/06-api-design/<APP>-MD060-API-Design.md` | This skill | Why and how: access, failures, concurrency, transactions, ownership. |
| Runtime API reference (catalog entry `api-reference`) | `docs-architect/docs-reference` | What is actually deployed. |

## Triggers

- An approved OpenAPI operation is added, changed, deprecated, or removed.
- An access rule, error family, paging rule, idempotency rule, or transaction owner changes for an existing operation.
- `sdlc-core/doc-coherence` reports MD.060 out of date with the contract, MD.050, or MD.070.
- The `sdlc-documentation` role routes an API design document task to this skill.

Do not use it to design endpoints (`api-architect/api-contract`), emit handlers (`api-architect/api-emit-handler`), or describe a deployed module (`docs-architect/docs-reference`).

## Inputs

| Input | Source | Required |
|---|---|---|
| Approved contract and its revision | `docs/06-api-design/openapi.yaml` | Yes. Without it, stop: there is nothing approved to document. |
| Contract rules | `plugins/api-architect/skills/api-contract/API-CONTRACT.md` (A1-A23, L1-L3) | Yes |
| Journeys, actors, access cases | `docs/02-application-design/<APP>-MD050-Application-Design.md` | Yes; otherwise `GAP` with `product-owner` |
| Data invariants, locks, receipts | `docs/07-database-design/<APP>-MD070-Database-Design.md` | When an operation writes |
| Module manifest and module file | Project manifest, `database/ords/<module-name>.sql` | When implemented; otherwise mark the source `planned` |
| Identity profile | `rules/standards/identity.md`, project `AGENTS.md` | Yes |
| Structure profile | `profiles/documents/nalsoft-structure.json` (MD.060 entry) | Yes |
| Existing MD.060 | `docs/06-api-design/<APP>-MD060-API-Design.md` | When updating |

## Applicable profiles

| Profile | Use |
|---|---|
| `backend-oracle-ords` | Primary. Endpoint blocks cite the ORDS module file and the domain package. |
| `web-react`, `web-react-pwa`, `web-nextjs`, `mobile-flutter-bloc` | When the product consumes an API it owns; client adapters are cited as consumers, not as the contract. |
| `universal` | Another backend stack keeps the same MD.060 structure; replace ORDS sources with that stack's route and service files. |

The MD.060 structure is a Nalsoft document convention (plan section 4). A project that selects another document profile records that choice in its `AGENTS.md`.

## Authority

| Action | Limit |
|---|---|
| Read | The inputs above, contract history, and source files they cite. |
| Write | `docs/06-api-design/<APP>-MD060-API-Design.md` only. |
| Execute | `node plugins/api-architect/skills/api-document/scripts/check-design-structure.mjs` and read-only searches. |
| Needs human approval | Marking the document `accepted`; any change to the contract itself; any business rule not already approved. |
| Never | Edit `openapi.yaml`, MD.050, MD.070, or the runtime reference; invent operations, owners, or approval status; copy another product's endpoints. |

## Procedure

1. Read the contract revision and list its operations by tag. Record the revision in the header table.
2. Start from `templates/md060-skeleton.md`, or open the existing document and keep its authored decisions and history.
3. Fill the header table: application, base path, artifact state, scope, contract revision, writer.
4. Fill section 1 from approved cross-cutting decisions: transport, identity, error families, paging, dates, versions.
5. Create one `2.N Domain` section per tag or capability, in contract order.
6. Write one `2.N.M` endpoint block per approved operation. Use the six labeled parts in the skeleton.
7. For each write, state the version or lock rule, the idempotency rule, and the transaction owner. Use MD.070 section 8.
8. Record existence-hiding (403 or 404) per scoped read. `api-architect/api-audit` tests that exact answer.
9. Fill section 3 with package owners and the transaction policy. Do not copy package SQL.
10. Fill section 4 with contract, module, and traceability links. Do not copy a screen-to-table matrix.
11. Fill section 5 with verification limits. Deployment and denial checks stay `NOT RUN` until `api-architect/api-audit` reports.
12. Write every unknown as `GAP: <what> - owner: <role> - acceptance: <condition>`.
13. Run the structure check. Fix every finding.
14. Run `sdlc-core/doc-coherence`. Then ask the owning roles to review.

Updating an existing document: change only affected blocks, keep stable section numbers, and mark a removed operation as retired instead of renumbering.

## Outputs

- `docs/06-api-design/<APP>-MD060-API-Design.md` with the Portal MD.060 headings, order, and fixed table layouts.
- A list of `GAP` markers with owner roles, for the `sdlc-documentation` role.
- Structure check output, bound to the document content.

## Checks

| Check | Command or method | PASS condition |
|---|---|---|
| Structure | `node plugins/api-architect/skills/api-document/scripts/check-design-structure.mjs --kind md060 --file docs/06-api-design/<APP>-MD060-API-Design.md --final` | `RESULT: PASS` |
| Operation coverage | Compare section 2 endpoint blocks with the contract operations | Every operation has one block; no block lacks an operation |
| Module parity | `api-architect/api-emit-handler` `ords-module.mjs check --openapi` | `PASS`, or `NOT RUN` before implementation |
| Cross-document links | `sdlc-core/doc-coherence` | No broken references between MD.050, MD.060, MD.070, and traceability |
| Skill fixture | `node --test "plugins/api-architect/skills/api-document/tests/*.test.mjs"` | All tests pass |
| Human review | `product-owner`, `technical-owner`, `security-owner` | Recorded decision; never assumed |

The structure check proves headings and table layouts only. It does not prove that the content is correct or approved.

## Failure handling

| Situation | Action |
|---|---|
| No approved contract | Stop. Report `GAP: approved OpenAPI contract - owner: product-owner - acceptance: reviewed openapi.yaml revision recorded`. |
| Contract and implementation disagree | Document the contract. Record the drift in section 5. Hand the drift to `api-architect/api-audit`. |
| Structure check `FAIL` | Fix the document. Do not change the profile to fit the document. |
| Structure check `NOT RUN` (profile missing) | Report `NOT RUN`. The document stays `in progress`. |
| A needed section does not fit the profile | Add a heading titled `Extension: <name>` and report it for profile review. |
| Legacy always-200 endpoints | Document the delivered envelope as legacy (L1). Never describe the intended contract as delivered. |

## Owner

`dev-brain-maintainer` owns this skill. Each product's `technical-owner` owns its MD.060 content; the `product-owner` accepts it.

## Provenance

Authored for Dev Brain on 2026-11-12 from DEV-BRAIN-PLAN.md sections 2 and 5 (Product documentation) and `workflow/documentation.md`.
The structure source is the Portal MD.060 snapshot in `profiles/documents/nalsoft-structure.json` (source hash recorded there).
`scripts/check-design-structure.mjs` is Dev Brain code; `schema-architect/schema-document` reuses it for MD.070.
No upstream files were copied.

<!-- dev-brain:export -->
## Exported shared resources

Repository paths named in this skill resolve inside this folder under `shared/`.

| Repository path | Exported copy |
|---|---|
| `plugins/api-architect/skills/api-contract/API-CONTRACT.md` | `shared/plugins/api-architect/skills/api-contract/API-CONTRACT.md` |
| `plugins/api-architect/skills/api-contract/SKILL.md` | `shared/plugins/api-architect/skills/api-contract/SKILL.md` |
| `plugins/api-architect/skills/api-document/SKILL.md` | `shared/plugins/api-architect/skills/api-document/SKILL.md` |
| `plugins/api-architect/skills/api-document/scripts/check-design-structure.mjs` | `shared/plugins/api-architect/skills/api-document/scripts/check-design-structure.mjs` |
| `plugins/api-architect/skills/api-document/templates/md060-skeleton.md` | `shared/plugins/api-architect/skills/api-document/templates/md060-skeleton.md` |
| `plugins/api-architect/skills/api-document/tests/check-design-structure.test.mjs` | `shared/plugins/api-architect/skills/api-document/tests/check-design-structure.test.mjs` |
| `plugins/sdlc-core/skills/doc-coherence/SKILL.md` | `shared/plugins/sdlc-core/skills/doc-coherence/SKILL.md` |
| `plugins/sdlc-core/skills/doc-coherence/scripts/check-coherence.ps1` | `shared/plugins/sdlc-core/skills/doc-coherence/scripts/check-coherence.ps1` |
| `plugins/sdlc-core/skills/doc-coherence/scripts/check-coherence.test.mjs` | `shared/plugins/sdlc-core/skills/doc-coherence/scripts/check-coherence.test.mjs` |
| `plugins/sdlc-core/skills/doc-coherence/scripts/migrate-traceability.ps1` | `shared/plugins/sdlc-core/skills/doc-coherence/scripts/migrate-traceability.ps1` |
| `plugins/sdlc-core/skills/doc-coherence/templates/traceability-legacy.schema.json` | `shared/plugins/sdlc-core/skills/doc-coherence/templates/traceability-legacy.schema.json` |
| `plugins/sdlc-core/skills/doc-coherence/templates/traceability.schema.json` | `shared/plugins/sdlc-core/skills/doc-coherence/templates/traceability.schema.json` |
| `profiles/documents/catalog.json` | `shared/profiles/documents/catalog.json` |
| `profiles/documents/design-brainstorm-page.md` | `shared/profiles/documents/design-brainstorm-page.md` |
| `profiles/documents/nalsoft-structure.json` | `shared/profiles/documents/nalsoft-structure.json` |
| `profiles/documents/test-cases.md` | `shared/profiles/documents/test-cases.md` |
| `profiles/documents/test-plan.md` | `shared/profiles/documents/test-plan.md` |
| `profiles/documents/test-report.md` | `shared/profiles/documents/test-report.md` |
| `profiles/documents/timecapture-structure.json` | `shared/profiles/documents/timecapture-structure.json` |
| `profiles/documents/uat.md` | `shared/profiles/documents/uat.md` |
| `rules/stack/oracle-ords.md` | `shared/rules/stack/oracle-ords.md` |
| `rules/standards/identity.md` | `shared/rules/standards/identity.md` |
| `rules/universal/security.md` | `shared/rules/universal/security.md` |
| `workflow/code-review.md` | `shared/workflow/code-review.md` |
| `workflow/documentation.md` | `shared/workflow/documentation.md` |
