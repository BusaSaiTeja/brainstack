---
name: api-audit
description: "Use before and after api-publish, and whenever a review must confirm what an ORDS module actually serves. Checks the complete module inventory against the manifest and the canonical OpenAPI contract (static and live), proves a repeated complete redeploy leaves no orphaned or missing handler and keeps other modules intact, scans for reserved binds and pooled-session package state, and runs direct HTTP denial cases. Never changes ORDS metadata and never reports an unrun check as a pass."
---

# api-audit

**Verb: audit.**

## What this skill checks

```text
static (no database)        ords-module.mjs check: module file <-> manifest <-> OpenAPI
live inventory (database)   audit-ords-drift.sql: manifest <-> USER_ORDS_*, other modules, privilege
repeated deployment         audit-ords-drift.sql section 5: BEFORE / AFTER / AFTER2 snapshots
runtime behavior (HTTP)     templates/denial-cases.http + api-publish smoke-test.http
```

| Area | Resource | PASS condition |
|---|---|---|
| Module file structure | `node plugins/api-architect/skills/api-emit-handler/scripts/ords-module.mjs check --file database/ords/<module>.sql` | `CHECK structure: PASS` |
| Manifest parity (static) | same command with `--manifest <manifest.json>` | No `MISSING_IN_MODULE`, `NOT_IN_MANIFEST`, or `MANIFEST_MODULE_MISMATCH` |
| Contract parity (static) | same command with `--openapi docs/06-api-design/openapi.yaml` | No `MISSING_IN_MODULE` or `NOT_IN_CONTRACT` |
| Live drift | `scripts/audit-ords-drift.sql` sections 1-2 | 0 `FILE_ONLY` and 0 `LIVE_ONLY` rows |
| Live counts | section 2B | One module; template and handler counts equal the manifest |
| Competing definitions | section 2C | 0 rows: no other module on the same base path |
| Pooled-session state | section 3 (3A PL/Scope, 3B fallback) | No per-request package variable (P17, DB-11) |
| Reserved binds | section 4 | 0 rows |
| Repeated deployment | section 5, run three times | AFTER2 vs AFTER: 0 rows. AFTER vs BEFORE: only intended rows of this module |
| Module privilege | section 6 | Expected association present |
| Denial and failure behavior | `templates/denial-cases.http` | Each request returns its documented status; data unchanged where stated |

The manifest is `api-manifest.example.json` in shape (`module_name`, `endpoints[].{path, method}`).
`api-architect/api-collection` and `api-architect/api-emit-handler` read the same file (rule C2).

## Complete inventory after repeated deployment

`DEFINE_MODULE` replaces a module's templates, so a complete redeploy removes stale handlers by construction.
That holds only when the deployed file is complete and no other script defines the same module. Prove both.

1. Run the static checks. They prove the file carries the manifest and contract inventory before anything deploys.
2. Section 5 with `SNAPSHOT_LABEL = 'BEFORE-<release>'`.
3. `api-architect/api-publish` deploys the complete file.
4. Sections 1-2C, 4, 6, then section 5 with `AFTER-<release>`, compared with `BEFORE-<release>`.
5. In the test environment, publish the same file again. Section 5 with `AFTER2-<release>`, compared with `AFTER-<release>`.
6. Report each section's row count, even at zero.

| Finding | Meaning | Action |
|---|---|---|
| `FILE_ONLY` row | Declared endpoint missing live: partial run, wrong schema, or a failed block. | Failed publish. Redeploy the complete file. |
| `LIVE_ONLY` row | Live endpoint not declared: an orphan or a hand-created handler. | Add it to the manifest through review, or remove it with a complete redeploy. |
| Section 2C row | A competing module serves the same base path. | Consolidate per ORDS-02 before the next publish. |
| Section 5 row for another module | The publish touched an unrelated module. | Stop. Investigate shared-script side effects. |
| AFTER2 differs from AFTER | Deployment is not repeatable. | Stop. Fix the module file or executor. |

## Denial and failure cases

Run `templates/denial-cases.http` against a test environment with test identities.
It covers missing, malformed, expired, and unauthorized credentials; cross-record reads and writes; actor spoofing in the body; malformed and oversized bodies; stale versions; and idempotency replay.
Follow SEC-02, ID-02, and DB-03: deny unverifiable authority on the server. A browser route gate proves nothing.
Record existence-hiding (403 or 404) per endpoint in MD.060. Then test that exact answer.

## Contract parity

The canonical contract is `docs/06-api-design/openapi.yaml`. The manifest and the module file must agree with it.
The static check compares method and path shape; `{id}` and `:id` match.
Use `--openapi-prefix </base>` when OpenAPI paths carry the base path.
A JSON contract or block-style YAML is supported. Flow-style YAML or path-item `$ref` reports `NOT RUN`; resolve it with the contract tooling first.
Contract parity does not prove payload shapes. Payload and status examples belong to `api-architect/api-collection` and real HTTP checks.

## How to run the live script

1. Copy `api-manifest.example.json`, then replace the example entries with the module's real endpoints.
2. Set `MODULE_NAME`, `MANIFEST_DIRECTORY`, `MANIFEST_FILE`, `SNAPSHOT_LABEL`, `COMPARE_LABEL`, and `PRIVILEGE_NAME`.
3. Without DIRECTORY access, assign the manifest JSON to `l_clob` as a literal (comment in section 1).
4. If section 3A returns nothing for a package you expect to have state, recompile with PL/Scope first (statements in the script).
5. Cite actual rows (`uri_template`, `method`, `matched_reserved`, `identifier_name`) in findings.

The script writes only its staging tables `api_audit_manifest_stg` and `api_audit_inventory_snap`. It never changes ORDS metadata.
Verify the section 2C and 6 view and column names against the installed ORDS version. Until verified, report those sections `NOT RUN`.

## Authority

| Action | Limit |
|---|---|
| Read | Repository files, the manifest, the contract, and `USER_ORDS_*` / `USER_IDENTIFIERS` / `USER_SOURCE` in the target schema. |
| Write | The two staging tables and the audit report. Never ORDS metadata, packages, or business data, except rows a denial case creates in a test environment. |
| Needs human approval | Running against any shared environment; creating the DIRECTORY object (DBA). |

## What this skill does not do

- It does not detect identity read from the payload (A9) by query. Denial case D7 tests it over HTTP; code review covers the rest.
- It does not deploy. `api-architect/api-publish` deploys the complete module file.
- It does not prove transaction, lock, or idempotency behavior inside packages. Those need database tests (DB-05 to DB-09).

## Stop conditions

- `USER_ORDS_MODULES` has zero rows for the module. Report "module not published"; an empty diff is not a match.
- The manifest cannot load (DIRECTORY grant, filename, JSON). Report the load failure and stop.
- PL/Scope metadata is absent and recompiling is not allowed. Report 3A `NOT RUN`, run 3B, and name the method that produced each finding.
- A required check did not run. Report it `NOT RUN`; release stays blocked.

<!-- dev-brain:export -->
## Exported shared resources

Repository paths named in this skill resolve inside this folder under `shared/`.

| Repository path | Exported copy |
|---|---|
| `plugins/api-architect/skills/api-contract/API-CONTRACT.md` | `shared/plugins/api-architect/skills/api-contract/API-CONTRACT.md` |
| `plugins/api-architect/skills/api-contract/SKILL.md` | `shared/plugins/api-architect/skills/api-contract/SKILL.md` |
| `plugins/api-architect/skills/api-emit-handler/SKILL.md` | `shared/plugins/api-architect/skills/api-emit-handler/SKILL.md` |
| `plugins/api-architect/skills/api-emit-handler/scripts/ords-module.mjs` | `shared/plugins/api-architect/skills/api-emit-handler/scripts/ords-module.mjs` |
| `plugins/api-architect/skills/api-emit-handler/templates/engine-procedure-template.sql` | `shared/plugins/api-architect/skills/api-emit-handler/templates/engine-procedure-template.sql` |
| `plugins/api-architect/skills/api-emit-handler/templates/get-by-id.sql` | `shared/plugins/api-architect/skills/api-emit-handler/templates/get-by-id.sql` |
| `plugins/api-architect/skills/api-emit-handler/templates/get-collection-paginated.sql` | `shared/plugins/api-architect/skills/api-emit-handler/templates/get-collection-paginated.sql` |
| `plugins/api-architect/skills/api-emit-handler/templates/ords-module.sql` | `shared/plugins/api-architect/skills/api-emit-handler/templates/ords-module.sql` |
| `plugins/api-architect/skills/api-emit-handler/templates/problem-json-helper.sql` | `shared/plugins/api-architect/skills/api-emit-handler/templates/problem-json-helper.sql` |
| `plugins/api-architect/skills/api-emit-handler/templates/write-operations.sql` | `shared/plugins/api-architect/skills/api-emit-handler/templates/write-operations.sql` |
| `plugins/api-architect/skills/api-emit-handler/tests/fixtures/orders-api.manifest.json` | `shared/plugins/api-architect/skills/api-emit-handler/tests/fixtures/orders-api.manifest.json` |
| `plugins/api-architect/skills/api-emit-handler/tests/fixtures/orders-api.openapi.yaml` | `shared/plugins/api-architect/skills/api-emit-handler/tests/fixtures/orders-api.openapi.yaml` |
| `plugins/api-architect/skills/api-emit-handler/tests/ords-module.test.mjs` | `shared/plugins/api-architect/skills/api-emit-handler/tests/ords-module.test.mjs` |
| `profiles/documents/catalog.json` | `shared/profiles/documents/catalog.json` |
| `rules/stack/oracle-ords.md` | `shared/rules/stack/oracle-ords.md` |
| `rules/standards/identity.md` | `shared/rules/standards/identity.md` |
| `rules/universal/security.md` | `shared/rules/universal/security.md` |
| `workflow/code-review.md` | `shared/workflow/code-review.md` |
