# Backend release: Oracle schema, PL/SQL, and ORDS

Applies to the `backend-oracle-ords` profile. Execution skills: `schema-architect/schema-promote` and `api-architect/api-publish`.
Source: [plan section 6](../DEV-BRAIN-PLAN.md#6-verification-delivery-and-operations) and [Oracle/ORDS rules](../rules/stack/oracle-ords.md).
Related: [backend platform rules](../rules/platform/backend.md), [API rules](../rules/standards/api.md), [compatibility rules](../rules/standards/compatibility.md).

**Capability status:** `candidate`. API/data promotion against a real Oracle/ORDS environment is [phase 5](../DEV-BRAIN-PLAN.md#8-implementation-phases) evidence. Status: `NOT RUN`.

```text
preflight -> compatible schema expansion -> data migration -> package specs -> package bodies
   -> invalid-object check -> complete ORDS module redeploy -> HTTP and contract checks
   -> dependent clients release -> (later) removal, only after supported clients migrate
```

## Promotion steps

| Step | Action | Skill | PASS evidence |
|---|---|---|---|
| 1. Preflight | Inventory target versions, active modules, invalid objects, and a restore point. | `schema-architect/schema-audit` | Baseline inventory recorded. |
| 2. Schema expansion | Apply additive, backward-compatible DDL only. | `schema-architect/schema-promote` | Old and new clients still work. |
| 3. Data migration | Run versioned, rerunnable data scripts. | `schema-architect/schema-promote` | Row counts and invariant checks match. |
| 4. Packages | Compile package specs, then bodies. Check invalid objects and privileges. | `schema-architect/schema-promote` | No new invalid objects. |
| 5. ORDS modules | Redeploy each affected module from its complete file. | `api-architect/api-publish` | Inventory equals the canonical contract. |
| 6. Checks | Run contract parity and direct HTTP checks, including denial and conflict. | `api-architect/api-audit`, `api-architect/api-collection` | Every required check `PASS`. |
| 7. Concurrency & capacity | Verify `W -> lambda -> L -> Proof` causal hardening: cut latency (`W`), strip storm/batch amplification (`lambda`), size multi-node `C_peak`/timeouts/headroom (`L`), enable correlated trace, clear mocks, and pass staged VU load (`BACK-18`). | `sdlc-core/performance-review` | Staged peak load + failover drain `PASS` with correlated trace, bounded DB CPU, and `0` pool wait. |
| 8. Clients | Release dependent web and mobile clients. | [web](release-web.md), [mobile](release-mobile.md) | Client release records reference this backend release. |
| 9. Removal | Remove old columns, handlers, or behavior after supported clients migrate. | `schema-architect/schema-promote` | No supported client uses the removed surface. |

Run checks in a configured test environment first. Use [reusable-api-data-verify.yml](../.github/workflows/reusable-api-data-verify.yml) for contract and database checks.
Use MCP Toolbox for Databases for supported preflight queries and metadata checks across configured assistant hosts.
The plan has no reusable backend deployment workflow. Each product records its executor, permitted operations, and trusted runner.
SELECT-only MCP tools cannot apply migrations, compile packages, or deploy modules; prepare versioned SQL for the approved execution route.
SQLcl is a conditional fallback when the product selects it. Verify client-script support and error handling for the selected executor.
Keep database credentials in the protected environment (SEC-10, SEC-14).

## Complete-module ORDS redeploy

Follow [one complete deployment file per ORDS module](../rules/stack/oracle-ords.md#one-complete-deployment-file-per-ords-module).

- Keep one `database/ords/<module-name>.sql` per actual ORDS module (ORDS-01).
- Put every module definition inside one outer anonymous block. Handler source strings keep their own runtime blocks.
- Redeploy the whole module, even for one changed handler. Never replace a module with a partial endpoint set (ORDS-02).
- Any teardown before redefinition must redeploy the complete inventory in the same run.
- Keep DDL, migrations, shared security bootstrap, packages, and seeds out of module files (ORDS-04).
- Fail the executor on any error (ORDS-05). Apply the verified metadata transaction policy (ORDS-06).
- One outer block does not prove atomic deployment. Keep the previous complete module file for repair.
- Redeploy twice in test. Prove unrelated endpoints and security associations stay intact (ORDS-07).

## Serialization

- Run one deployment at a time per schema and module (ORDS-07). Use one CI concurrency group per schema.
- Do not cancel a running deployment. A cancelled run can leave a module partly redefined.
- Apply steps in the order above. Do not deploy handlers before the packages they call compile.
- Pooled sessions must not keep request identity across deployments or requests (DB-11).

## Forward repair and restore per change

DDL has separate transaction semantics. Do not promise a generic migration rollback.
Record the recovery route for each change before promotion.

| Change type | Default recovery | Precondition |
|---|---|---|
| Additive DDL (new table, nullable column, index) | Forward repair; leave unused objects in place. | None. |
| Data migration | Forward repair script; restore from the restore point when data is damaged. | Restore point and reconciliation query recorded. |
| Package spec or body | Redeploy the previous package source. | Previous source retained with its checksum. |
| ORDS module | Redeploy the previous complete module file. | Previous complete file retained. |
| Destructive DDL (drop, rename, type narrowing) | Restore from backup only. | Run only after clients migrate and a tested backup exists. |
| External side effect | Compensation or manual repair. | Outbox and reconciliation defined (DB-10). |

External calls cannot join a database rollback. Document partial outcomes and compensation.

## Removal after client migration

- Use expand, migrate, then contract. Each phase is a separate release.
- List supported web cached clients and mobile baselines before removal ([mobile route](release-mobile.md#recovery-and-compatibility)).
- Keep removed-field behavior compatible until the last supported client stops using it.
- Record the removal decision and client evidence in the release record.

## Pool sizing, compute headroom, and throttling

Before promoting a backend expected to serve peak simultaneous active users (`BACK-18`), apply changes in `W -> lambda -> L -> Proof` causal order (unless active live drops force emergency throttling/pool relief first):

- **1st — Cut latency (`W`):** Eliminate unpooled edge TLS handshakes (`upstream` `keepalive`), optimize slow queries/plans and sort/composite indexes while dropping unused write-heavy indexes (`DB-12`), stabilize skewed histograms/cursors, replace SQL-in-loop hotspots, remove mutable package globals (`ORA-04068`), split facet queries from pagination, throttle high-frequency per-request autonomous auth/session-touch writes (`SKIP LOCKED`), and stream large exports directly without intermediate JSON/CLOB buffering.
- **2nd — Cut fake throughput (`lambda`):** Confirm clients cap non-compounding retries and avoid shell-mount/reconnect herds (`WEB-16`), shift heavy scheduled batches off peak hours, enforce edge `limit_req` (`429 Retry-After`), and bound concurrent heavy report/export executions (`429 Retry-After` above cap).
- **3rd — Scale concurrency (`L`) last:** Only after `W` and `lambda` shrink, calculate `L = lambda * W` and `C_peak <= B_db` across all replicas, rolling-deploy overlap, scheduled workers, and shared tenants; place replicas across failure domains, pre-warm `InitialLimit`/`MinLimit`, enforce fast pool wait (`~5s`), abandoned cleanup, and SQL timeouts (`<= 15s`) aligned inside `client > proxy > backend` budgets, verify `worker_connections` + OS `ulimit -n`, and check instance-wide (`CDB$ROOT`/cluster) CPU/edition caps (such as Oracle SE2 `16`-thread ceilings), `PROCESSES`/`SESSIONS`, `SGA`, and `PGA`.
- **4th — Observability, mock removal, and load proof (`Proof`):** Disable any staging/prod mock interceptors, enable correlated end-to-end telemetry (`$request_id` -> upstream latency -> pool wait -> DB/store trace), and pass a staged VU ramp plus replica-failover drain test with zero `5xx`/drops and bounded CPU.

## Release record

Write `docs/12-deployment/releases/<RELEASE-ID>.md` with `docs-architect/docs-deployment`.
Record migration order, script and module checksums, supported client/API/data versions, owner, recovery route, and observation.
Follow the [required promotion evidence](../rules/stack/oracle-ords.md#required-promotion-evidence). Linting SQL does not prove deployed behavior.
