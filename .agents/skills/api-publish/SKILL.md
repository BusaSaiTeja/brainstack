---
name: api-publish
description: "Use to deploy an ORDS module change after its packages compile — redeploys the complete database/ords/module-name.sql (one outer block, every endpoint) in the backend promotion order, serialized per schema and module, then confirms inventory parity, repeated-deployment stability, and HTTP smoke results through api-audit. Never runs a standalone DELETE_MODULE teardown, never deploys a partial endpoint set, and never hand-edits a live module."
---

# api-publish

**Verb: publish.**

## The one rule

**The checked-in complete module file is truth** (API-CONTRACT.md A20, ORDS-01).
If the live module and `database/ords/<module-name>.sql` disagree, redeploy the complete file.
Never hand-edit the live module to match what runs. That recreates the drift `api-architect/api-audit` exists to find.

## Where publishing sits

Follow `workflow/release-backend.md`. This skill owns its ORDS module step only.

```text
preflight -> compatible schema expansion -> data migration -> package specs -> package bodies
   -> invalid-object check                      (schema-architect/schema-promote)
   -> complete module redeploy -> inventory checks          (api-architect/api-publish)
   -> HTTP smoke, denial, and contract checks               (api-architect/api-audit)
   -> dependent clients release -> (later) removal after supported clients migrate
```

Do not deploy a handler before the package it calls compiles. Do not remove an endpoint while a supported client still calls it.

## No standalone teardown

The retained skill ran `ORDS.DELETE_MODULE` as an "idempotent teardown" step before redefinition. That step is removed.

| Old step | Risk | Replacement |
|---|---|---|
| `DELETE_MODULE` in its own block, then redefinition later | A failure between the two leaves no module or a partial module. | `DEFINE_MODULE` at the start of the complete file replaces existing templates. Every template and handler follows in the same outer block. |
| `ENABLE_SCHEMA` with a `COMMIT` on every publish | Shared security changes ride along with one module. | `templates/ords-schema-bootstrap.sql`, run once per schema and environment by its owner. |
| "Run the handler file" as a separate step | The handler file can carry only some endpoints. | The module file carries the complete inventory; `ords-module.mjs check` proves it before deployment. |

Retiring a whole module is a removal, not a publish step.
Run `ORDS.DELETE_MODULE` in its own reviewed retirement script, only after supported clients migrate. Record it in the release record.
Renaming a module is two changes: publish the new complete module, then retire the old one after clients move.

## Files

| File | Purpose |
|---|---|
| `templates/publish-module.sql` | One publish run: preconditions, optional `DBMS_LOCK` serialization, snapshots, `@database/ords/<module-name>.sql`, audit, repair notes. |
| `templates/ords-schema-bootstrap.sql` | Shared bootstrap: `ENABLE_SCHEMA`, shared role, shared privilege. Not run per publish. |
| `templates/smoke-test.http` | Direct HTTP smoke requests after the publish. |

## Procedure

1. Confirm `schema-architect/schema-promote` reports expansion, packages, and invalid objects = 0 as `PASS` for this release.
2. Run `ords-module.mjs check` with `--manifest` and `--openapi` (see `api-architect/api-emit-handler`). Stop on `FAIL` or `NOT RUN`.
3. Confirm the previous complete module file and its checksum are retained for repair.
4. Confirm the metadata transaction behavior is recorded for the installed ORDS version. Otherwise report it `NOT RUN`.
5. Take one CI concurrency slot per schema. Do not cancel a running publish.
6. Run `templates/publish-module.sql <module-name> <release-id>` as the schema that owns the module.
7. Run `api-architect/api-audit` sections 1-2C and the AFTER snapshot. Require zero `FILE_ONLY` and `LIVE_ONLY` rows.
8. In the test environment, publish the same file a second time. Require an identical inventory snapshot (ORDS-07).
9. Run `templates/smoke-test.http` and `api-architect/api-audit` `templates/denial-cases.http`.
10. Record module checksum, inventory hash, ORDS version, results, and repair route in the release record.

## Forward repair and restore

| Failure | Repair |
|---|---|
| The module file fails during deployment | The executor stops. Redeploy the previous complete file, or the corrected complete file, with the same script. |
| Inventory audit shows `FILE_ONLY` or `LIVE_ONLY` | Treat the publish as failed. Find the cause (wrong schema, partial run, competing script), then redeploy the complete file. |
| HTTP smoke or denial check fails | Redeploy the previous complete file if the previous packages are still compatible. Otherwise repair forward. |
| A package change caused the failure | Recovery belongs to `schema-architect/schema-promote` (previous package source), then redeploy the module. |

One outer block does not prove atomic deployment. Never report a rollback that the recorded ORDS behavior does not support.

## Checks

| Check | Method | PASS condition |
|---|---|---|
| Static module check | `ords-module.mjs check --file ... --manifest ... --openapi ...` | `RESULT: PASS` |
| Promotion prerequisites | `schema-architect/schema-promote` results | Expansion, packages, invalid objects `PASS` |
| Inventory after publish | `api-architect/api-audit` sections 1-2C | Zero drift rows; counts equal the manifest |
| Repeated publish | `api-architect/api-audit` section 5, twice | Identical snapshots; other modules unchanged |
| HTTP smoke and denial | `templates/smoke-test.http`, `denial-cases.http` | Expected status lines and bodies |

Database and HTTP checks are `NOT RUN` without a configured environment. A required `NOT RUN` check blocks release.

## Non-negotiables

- Never run `ORDS.DELETE_MODULE` as part of a publish.
- Never deploy a file that defines only the changed endpoints.
- Never hardcode a schema alias, application ID, or tenant ID in a checked-in script. Pass per-environment values at run time.
- Never put `ENABLE_SCHEMA`, roles, privileges, DDL, packages, or seeds in a module file (ORDS-03, ORDS-04).
- Never assume a status-code convention. Know whether each endpoint is A4 or legacy L1 before reading the smoke result.

## Authority

Publishing changes a shared environment. It needs explicit human approval from the `release-owner` role for each environment.
Database credentials stay in the protected CI environment (SEC-10, SEC-14).

## Stop conditions

- The drift audit after publish shows any `FILE_ONLY` or `LIVE_ONLY` row. Report the mismatch and its cause; do not report the publish as done.
- The target schema or environment is unknown. Record `NEEDS-DECISION`; never default to the last one used.
- Another active script defines templates or handlers for the same module. Consolidate before publishing (ORDS-02).
- The smoke result differs from the intended change. Treat it as a failed publish; check the token, but do not assume it away.

<!-- dev-brain:export -->
## Exported shared resources

Repository paths named in this skill resolve inside this folder under `shared/`.

| Repository path | Exported copy |
|---|---|
| `DEV-BRAIN-PLAN.md` | `shared/DEV-BRAIN-PLAN.md` |
| `plugins/api-architect/skills/api-audit/SKILL.md` | `shared/plugins/api-architect/skills/api-audit/SKILL.md` |
| `plugins/api-architect/skills/api-audit/api-manifest.example.json` | `shared/plugins/api-architect/skills/api-audit/api-manifest.example.json` |
| `plugins/api-architect/skills/api-audit/scripts/audit-ords-drift.sql` | `shared/plugins/api-architect/skills/api-audit/scripts/audit-ords-drift.sql` |
| `plugins/api-architect/skills/api-audit/templates/denial-cases.http` | `shared/plugins/api-architect/skills/api-audit/templates/denial-cases.http` |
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
