---
name: api-emit-handler
description: "Use when a plan adds or changes an ORDS endpoint and its backing PL/SQL procedure. Produces one complete database/ords/module-name.sql per actual ORDS module, with every module, template, handler, and parameter definition inside one outer anonymous block, plus thin-handler and engine-procedure templates. Never emits a partial endpoint set that replaces a module, and never puts DDL, migrations, shared security bootstrap, packages, or seeds in a module file."
---

# api-emit-handler

**Verb: emit-handler.**

## What this skill is

It emits the deployment file for one ORDS module and the PL/SQL behind each handler.
The ORDS deployment rules are `rules/stack/oracle-ords.md` ORDS-01 to ORDS-07.
The HTTP rules are `api-architect/api-contract` (`API-CONTRACT.md`, A1-A23).
The PL/SQL rules are `schema-architect/plsql-conventions` (P1-P20).

```text
manifest (module + every endpoint + handler source)
   -> scripts/ords-module.mjs emit   -> database/ords/<module-name>.sql
   -> scripts/ords-module.mjs check  -> structure, manifest parity, contract parity
   -> api-architect/api-publish      -> deploy the complete file
   -> api-architect/api-audit        -> live inventory, denial, and contract checks
```

| Resource | Purpose |
|---|---|
| `scripts/ords-module.mjs` | `emit`: the complete module file from the manifest. `check`: static checks on any module file. Node 20+, no dependencies. |
| `templates/ords-module.sql` | Hand-written form of the same file: one outer block, header inventory, capability groups. |
| `templates/get-collection-paginated.sql` | Handler fragment: `GET /<resources>`, offset or cursor paging (A7, A23). |
| `templates/get-by-id.sql` | Handler fragment: `GET /<resources>/:id` (A2, A4). |
| `templates/write-operations.sql` | Handler fragments: `POST`, `PUT`, `PATCH`, `DELETE` with idempotency and version headers (A3, A10, A11). |
| `templates/engine-procedure-template.sql` | Domain procedure: tracing, identity, savepoint, idempotency receipt, validation, concurrency, DML, response. |
| `templates/problem-json-helper.sql` | RFC 9457 `application/problem+json` builder (A5). |
| `tests/` | `node --test "plugins/api-architect/skills/api-emit-handler/tests/*.test.mjs"` |

The handler fragments are not deployment files. They hold no outer block and define no template.
Paste them into the module file, or copy their `p_source` into the manifest and emit.

## One complete file per ORDS module

[Certain] `ORDS.DEFINE_MODULE` replaces the module's existing templates. `ORDS.DEFINE_TEMPLATE` replaces the template's existing handlers.
A file that defines only the changed endpoints therefore deletes every endpoint it omits.

| Rule | Emitter behavior | Checker finding when broken |
|---|---|---|
| One file per actual `p_module_name` (ORDS-01) | Output must be named `<module_name>.sql`. | `MODULE_NAME_MISMATCH` |
| Header lists module, base path, ORDS version, owner, complete inventory | Always written; `owner` and `ords_version` are required (use `GAP:` when unknown). | `HEADER_MISSING`, `HEADER_INVENTORY_MISMATCH` |
| One outer anonymous block, one `/` | Always. Handler `p_source` strings keep their own runtime blocks. | `BLOCK_COUNT`, `NOT_ANONYMOUS_BLOCK`, `STATEMENT_OUTSIDE_BLOCK` |
| `DEFINE_MODULE` once, first; each template once, before its handlers | Templates are emitted on first use; handlers grouped by capability (`folder`). | `MODULE_DEFINITION_COUNT`, `MODULE_NOT_FIRST`, `TEMPLATE_REDEFINED`, `HANDLER_WITHOUT_TEMPLATE`, `HANDLER_DUPLICATE` |
| Never a partial endpoint set (ORDS-02) | Refuses a spec with no endpoints or an endpoint without `ords.source`. | `MISSING_IN_MODULE` against the manifest |
| Separate concerns (ORDS-04) | Emits only module metadata and the module-owned privilege association. | `SEPARATE_CONCERN` for DDL, grants, DML, `ENABLE_SCHEMA`, `DELETE_MODULE`, privilege or role definitions |
| Fail on errors (ORDS-05) | `whenever sqlerror exit failure rollback`; outer handler re-raises. | `SWALLOWED_EXCEPTION` |
| One metadata `COMMIT`, at the block's end (ORDS-06) | `ords.metadata_commit`: `end-of-block` (default) or `none`. | `COMMIT_COUNT`, `COMMIT_POSITION` |
| No reserved binds in PL/SQL handlers (A7) | Refuses `:q`, `:limit`, `:page`, `:offset`, `:page_size`, `:page_offset`, `:fetch_offset`, `:fetch_size`, `:row_offset`, `:row_count`. | `RESERVED_BIND` |

One outer block is a packaging rule. It does not prove atomic deployment across ORDS versions, DDL, packages, or external systems.

## Manifest fields this skill reads

The manifest is the one `api-architect/api-collection` and `api-architect/api-audit` read (rule C2). This skill adds the optional `ords` objects.

| Field | Meaning |
|---|---|
| `module_name` | Actual ORDS `p_module_name`; also the file name. |
| `ords.base_path`, `ords.items_per_page`, `ords.status`, `ords.comments` | `DEFINE_MODULE` arguments. `base_path` is ORDS-relative and ends with `/`. |
| `ords.owner`, `ords.ords_version` | Owner role and installed-version prerequisite, written to the header. |
| `ords.metadata_commit` | `end-of-block` or `none`, after the verification below. |
| `ords.module_privilege` | Optional `ORDS.SET_MODULE_PRIVILEGE` association. The privilege itself lives in the shared security bootstrap. |
| `endpoints[].path`, `.method`, `.folder` | ORDS template pattern (`:name` form), HTTP method, capability group. |
| `endpoints[].ords.source`, `.source_type`, `.parameters[]` | Handler source (default `plsql`) and header/response parameters. |

## Procedure

1. Read the approved contract (`docs/06-api-design/openapi.yaml`) and the manifest. A missing operation is `GAP:` with the `product-owner` role.
2. List every endpoint of the actual ORDS module, not only the changed ones.
3. Write each handler as a thin call to one domain procedure. Use the fragments for the `p_source` shape.
4. Fill `templates/engine-procedure-template.sql` for each write. Keep its section order.
5. Route every error path through `templates/problem-json-helper.sql`. Never return `SQLERRM` to a client.
6. Emit: `node plugins/api-architect/skills/api-emit-handler/scripts/ords-module.mjs emit --spec <manifest.json> --out database/ords/<module-name>.sql`.
7. Check: `node .../ords-module.mjs check --file database/ords/<module-name>.sql --manifest <manifest.json> --openapi docs/06-api-design/openapi.yaml`.
8. Remove any other active script that defines templates or handlers for the same module (ORDS-02).
9. Hand off to `api-architect/api-publish`. It deploys the file and runs `api-architect/api-audit`.

Use `--openapi-prefix </base>` when OpenAPI paths include the module base path.
Contract parity compares path shape and method; parameter names may differ between `{id}` and `:id`.
The OpenAPI reader accepts JSON or block-style YAML. A flow-style `paths` or a path-item `$ref` reports `NOT RUN`.

## Verify metadata transaction behavior

[Guessing] Whether ORDS metadata procedures commit internally differs by installed version. Do not assume either answer.
Record the result for each installed ORDS version before choosing `ords.metadata_commit`. Without a database this check is `NOT RUN`.

1. In a disposable test schema, deploy module file version N. Record the `USER_ORDS_*` inventory.
2. Emit version N+1 with `--fault-after <k>`. It raises error -20990 after handler k.
3. Run it. The executor must stop with a non-zero exit code.
4. Read the inventory again and classify the outcome:

| Inventory after the failed run | Meaning | Required repair |
|---|---|---|
| Equals version N | Metadata calls rolled back together. | None. Record `atomic` for this ORDS version. |
| Partial N+1 or empty module | Calls committed internally. | Redeploy the previous complete file (N) or the corrected N+1 in the same run. |

5. Record ORDS version, outcome, and evidence in the release record. Keep the previous complete module file for repair.

The checker reports `FAULT_INJECTION_PRESENT` for a fault-injected file. Never deploy one outside the test schema.

## Non-negotiables in handler code

1. Every emitted procedure opens with tracing (A18).
2. Structural validation, then business validation, both before any DML (A19).
3. Identity comes from the validated credential, never from the payload (A9). Check record and tenant scope on the server (DB-03).
4. New endpoints use real HTTP status codes (A4) and RFC 9457 bodies (A5). The legacy always-200 shape (L1) stays on existing endpoints only.
5. Prefer resource-oriented verbs (A3). Emit the legacy `/save` shape only for a resource that already uses it.
6. Retryable writes accept an idempotency key. The receipt stores actor, operation, key, request fingerprint, and outcome in the business transaction (A10, DB-09).
7. Contested updates use a version predicate or a scoped row lock, and check affected rows (A11, DB-07).
8. The domain procedure does not commit. The handler call owns the transaction (DB-05, P8).
9. Field casing is translated at exactly one boundary (A6).

Before relying on `:status_code`, confirm the installed ORDS version supports it (A4). Report an unconfirmed version as a precondition.

## PL/SQL rules that bite hardest

- **P1** — program-unit suffixes follow the target schema's convention.
- **P13** — a collection body is a `CLOB` out-bind, never `VARCHAR2`.
- **P17** — no request state in package globals under pooled connections. `api-architect/api-audit` scans for this.
- **P12** — chunk internal fetches with `BULK COLLECT ... LIMIT`.

## Checks

| Check | Command or method | PASS condition |
|---|---|---|
| Module structure | `ords-module.mjs check --file <module file>` | `CHECK structure: PASS` |
| Manifest parity | `... --manifest <manifest.json>` | No `MISSING_IN_MODULE` or `NOT_IN_MANIFEST` |
| Contract parity | `... --openapi docs/06-api-design/openapi.yaml` | No `MISSING_IN_MODULE` or `NOT_IN_CONTRACT` |
| Emitter tests | `node --test "plugins/api-architect/skills/api-emit-handler/tests/*.test.mjs"` | All tests pass |
| Package compile, deploy, metadata transaction | Database steps above and `api-architect/api-audit` | `NOT RUN` without a database; never inferred from static checks |

## Stop conditions

- A handler binds a reserved ORDS name. Rename it (`:search`, `:p_page`, `:p_limit`, `:p_offset`).
- The task needs a path shape outside A1-A3 (nested sub-resource, bulk command). Record `NEEDS-DECISION`.
- A collection handler returns a `SYS_REFCURSOR`. ORDS does not paginate it (A7).
- Real status codes are requested and the ORDS version is unconfirmed. Surface the precondition.
- A new endpoint is asked to copy the always-200 shape "for consistency". Push back (A4, L1).
- The complete endpoint inventory of the module is unknown. Do not emit; a partial file deletes live endpoints.
- Another active script defines the same module. Consolidate it before deployment (ORDS-02).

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
