# Oracle schema, PL/SQL, and ORDS

Applies when the Oracle/ORDS profile is selected. Bind guidance to the deployed Oracle, ORDS, and executor versions.
Use the [identity contract](../standards/identity.md), [security rules](../universal/security.md), and [review protocol](../../workflow/code-review.md).

## Database access through MCP

Use MCP Toolbox for Databases as the primary database access path in Claude Code, Codex, Antigravity, and other configured MCP clients.
Use exposed tools for queries, schema inspection, and supported checks. Inspect tool definitions and confirm the target schema before execution.
The configured toolset and database grants determine permitted operations; MCP access does not imply unrestricted SQL execution.

Honor SELECT-only tools. Generate versioned `.sql` files for DDL/DML, package compilation, and ORDS deployment when tools cannot execute them.
Run those files through the product's approved executor and release workflow. SQLcl is a conditional fallback when explicitly selected.
Never bypass a tool restriction through another connection without authorization for that operation and environment.
SQLcl/SQL*Plus templates contain client commands; verify executor compatibility before running them. Do not send client scripts to query tools.

Record the Toolbox version, selected toolset, target environment/schema, allowed operations, and discovery evidence for each host.
Keep connection credentials outside repository files. Dev Brain installation does not configure or verify the host's MCP connection.
Source: [MCP Toolbox for Databases](https://github.com/googleapis/mcp-toolbox). Product configuration still requires its own acceptance evidence.

## One complete deployment file per ORDS module

**ORDS-01:** Maintain one authoritative `database/ords/<module-name>.sql` for each actual `p_module_name`.
List the module name, base path, version prerequisites, owner, and complete endpoint inventory in that file.
UI features and business domains can share a module; they do not receive separate partial deployment scripts for that module.

Put all module metadata calls inside **one outer anonymous `BEGIN ... END;` block**, terminated by `/`.
An optional `DECLARE` section belongs to that same block.
Define the module once, each template once, and every method, parameter, and module-owned security association in dependency order.
Keep handlers grouped by business capability within the file.
Handler `p_source` strings contain their own runtime PL/SQL blocks; these do not count as extra deployment blocks.
Nested exception handling is allowed; do not scatter independent top-level installation blocks across the file.

`DEFINE_MODULE` replaces existing templates; `DEFINE_TEMPLATE` replaces existing handlers.
This makes partial redefinitions unsafe unless all affected definitions are restored. See [Oracle's package reference](https://docs.oracle.com/en/database/oracle/oracle-rest-data-services/25.3/orddg/ORDS-reference.html).

| ID | Deployment rule | Enforcer |
|---|---|---|
| ORDS-02 | Keep every active handler in the canonical module file; remove competing partial scripts from the active deployment route. | SQL-aware inventory check against the canonical API contract. |
| ORDS-03 | Keep shared roles/privileges under one schema owner. Map module-owned associations here; avoid redefining shared privileges from multiple files. | Deployment ownership and privilege review. |
| ORDS-04 | Separate schema DDL, data migrations, shared security bootstrap, packages, and seed/grant changes from module metadata. | Migration/deployment manifest check. |
| ORDS-05 | Fail the executor on errors. Never hide unexpected deployment failures with `WHEN OTHERS THEN NULL`. | Executor fixture with an injected failure. |
| ORDS-06 | Apply the verified metadata transaction policy; place any explicit metadata `COMMIT` once, at the outer block's end. | Installed-version rollback/failure tests. |
| ORDS-07 | Serialize deployment per schema/module. Check both fresh install and complete repeated deployment. | Real test-schema metadata comparison and HTTP smoke tests. |

One outer block is a packaging rule. It does not establish atomic deployment across ORDS versions, DDL, packages, and external systems.
Record partial-failure repair and the previous complete module artifact. Restrict direct metadata deployment to the owned pipeline.

## Proven domain patterns

Before writing a handler, identify the operation: read, aggregate write, transition, approval, bulk command, file transfer, or integration.
Inspect a current equivalent package and its tests. Record what invariant it protects and whether this operation shares that invariant.
Reuse the mechanism through an owned shared helper or a reviewed pattern; do not copy application-specific authority assumptions.
When no verified equivalent exists, design the contract, add failure examples, and prove the new pattern before reuse.

| ID | Required backend behavior | Evidence |
|---|---|---|
| DB-01 | Model ownership, keys, cardinality, nullability, uniqueness, checks, referential integrity, dates/timezones, numeric precision, retention, and deletion. | Schema review and invariant tests. |
| DB-02 | Define aggregate boundaries and legal state transitions. Validate before DML; enforce essential invariants with database constraints. | Invalid input/state and duplicate tests. |
| DB-03 | Derive trusted actor/application context server-side. Enforce operation, record, and tenant scope inside the domain boundary. | Direct cross-record/cross-tenant denial tests. |
| DB-04 | Use bound values. Allowlist dynamic SQL identifiers, sort columns, and directions. Bound search, paging, body, and export sizes. | Injection and resource-limit tests. |
| DB-05 | Define one transaction owner. Keep business DML and mandatory audit atomic; domain helpers never commit independently. | Failure injection proves rollback. |
| DB-06 | Inspect authorization, logging, shared packages, and triggers for hidden commits or autonomous transactions before business DML. | Call-chain and transaction review. |
| DB-07 | Use version predicates or scoped row locks for contested writes. Check affected rows; acquire multiple locks in a stable order. | Two-session race and conflict tests. |
| DB-08 | Define aggregate revision rules, lock timeouts, retry safety, and conflict responses. Do not lock ordinary reads without a reason. | Parallel transition and stale-version tests. |
| DB-09 | For retryable commands, scope idempotency keys to actor/action, verify request fingerprints, and persist command outcomes atomically. | Duplicate, changed-payload, and response-loss tests. |
| DB-10 | Separate external side effects through a transactional outbox where delivery is required. Define retries, deduplication, and reconciliation. | Dependency outage and crash recovery tests. |
| DB-11 | Never retain user identity or authorization in pooled package globals. Establish and clear any request context on all exits. | Sequential requests from different users on reused sessions. |
| DB-12 | Measure representative query plans, round trips, lock waits, and pagination. Add indexes for demonstrated access paths. | Explain/actual plans and load evidence. |

DDL has separate transaction semantics. Use reviewed expand/migrate/contract changes; do not promise a generic migration rollback.
Scope audit columns, object prefixes, soft deletion, and `OBJECT_VERSION_NUMBER` to the applicable schema contract.
External calls cannot join a database rollback; document partial outcomes and compensation rather than reporting false atomic success.

## Thin HTTP handlers

Domain packages own business rules; handlers own HTTP bindings and response emission.
Use package OUT values for status, content type, and body where that pattern is selected.
Assign the returned status to `:status_code`; use one reviewed emitter such as the Nalsoft `xxint_http_pkg.emit_p`.
Bind bodies once, validate JSON and limits, and map documented header/query/path parameters explicitly.
Verify installed ORDS implicit/reserved bind names; preserve approved alternatives such as `p_page` and `p_limit`.
Emit exact content types, supported status codes, correct null/collection shapes, and contract-specific errors.
Use RFC 9457 for contracts that select it; preserve the centralized auth envelope until coordinated migration.
Never expose `SQLERRM`, stack traces, secrets, or internal schema details to clients. Log redacted details with a correlation ID.
Send headers before the body; test real `Set-Cookie`, content type, and non-ASCII/large response handling.

## Required promotion evidence

- Compile package specs/bodies; inspect invalid objects and privileges against the intended schema.
- Compare the complete path/method/binding inventory against OpenAPI and the previous module.
- Redeploy twice; prove unrelated active endpoints and security associations remain intact.
- Exercise malformed, missing, expired, denied, conflicting, duplicate, and oversized requests directly over HTTP.
- Test transaction failure, two-session contention, pooled-session isolation, and any outbox recovery path.
- Record migration ordering, supported client versions, artifact identity, owner, repair/restore, and observation.

Primary agent access: MCP Toolbox for Databases. Candidate tooling includes Redocly CLI, generated client/collection tooling, and approved utPLSQL.
SQLcl is conditional on the product's selected execution route.
Linting SQL or passing frontend mocks does not prove compiled packages, ORDS metadata, or deployed behavior.

## Nalsoft source basis

[Certain] Portal's `database/ords/npt-ords-auth.sql` warns that recreating `nalsoft-portal` removes routes installed by other scripts.
Consolidation must inventory every active route before replacing that deployment sequence.
Portal's `database/packages/xxint-http-pkg.sql` separates status, content type, and body emission.
Its `docs/03-architecture/16-code-review-protocol.md` identifies shared-auth commits as a transaction hazard.
These are inspected patterns and risks; the new consolidated deployment file still needs a real environment pilot.
