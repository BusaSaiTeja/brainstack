# Nalsoft organization conventions

Applies to products that select a Nalsoft profile. Loads after universal, platform, and stack rules; project choices and exceptions load last.
Related: [Oracle/ORDS](../stack/oracle-ords.md), [Nalsoft identity evidence](../standards/identity.md#nalsoft-evidence-and-adoption), [documentation workflow](../../workflow/documentation.md), [change authority](../universal/change-authority.md).

Every convention below cites a file in this repository. A convention absent from these files is a `GAP` line; do not invent prefixes, IDs, or mappings.

| Source | Provides |
|---|---|
| [schema-model](../../plugins/schema-architect/skills/schema-model/SKILL.md) | Data-object suffixes, WHO columns, soft deletion, reserved words |
| [plsql-conventions](../../plugins/schema-architect/skills/plsql-conventions/PLSQL-CONVENTIONS.md) | Program-unit suffixes, scope prefixes, ORDS bind names (P1-P4) |
| [schema-document](../../plugins/schema-architect/skills/schema-document/SCHEMA-DOCUMENT.md) | MD.070 section contract S1-S22 with `XXNPT` examples |
| [api-contract](../../plugins/api-architect/skills/api-contract/API-CONTRACT.md) | REST rules A1-A23 and legacy patterns L1-L3 |
| [Nalsoft structure](../../profiles/documents/nalsoft-structure.json) | Portal MD.060 and MD.070 headings, tables, and source hashes |
| [TimeCapture structure](../../profiles/documents/timecapture-structure.json) | PRD, MD.050, and architecture structures |

## Naming and object prefixes

| ID | Nalsoft convention | Enforcer |
|---|---|---|
| NAL-01 | Name data objects with the registered prefix and the suffix contract: `_T`, `_SEQ`, `_TRG`, `_V`, `_PK`, `_UK`, `_FK`, `_CK`, `_IDX` (schema-document S2). | MD.070 naming-legend review; `schema-audit` run with the project prefix. |
| NAL-02 | Name program units and identifiers per plsql-conventions P1-P4: `_p`, `_f`, `_pkg` suffixes and `p_`, `l_`, `g_`, `c_` scope prefixes. | Review cites the violated P-rule number. |
| NAL-03 | Use only the product's registered object prefix. [Certain] Portal sources show `XXNPT_` product objects, `XXINT_` objects owned outside the product, and `XXCUST_APPLICATIONS_T`. | Schema review; traceability `ORPHAN-TABLE` check (schema-document S22). |
| NAL-04 | Never name a column after a reserved word; use qualified forms such as `STATUS_CODE` and `COMMENTS`. Never quote identifiers. | `audit-conventions.sql` CHECK 9; review for quoted identifiers. |

GAP: registered prefix list with owning schema and meaning - owner: technical-owner - acceptance: reviewed prefix registry linked from the Nalsoft profile.

## Audit columns, soft deletion, and versions

| ID | Nalsoft convention | Enforcer |
|---|---|---|
| NAL-05 | Put five `NOT NULL` WHO columns on every table, including lookups and junctions: `CREATED_BY`, `CREATION_DATE`, `LAST_UPDATED_BY`, `LAST_UPDATE_DATE`, `OBJECT_VERSION_NUMBER`. | `audit-conventions.sql` CHECKs 1, 4, and 5. |
| NAL-06 | Populate `CREATED_BY` and `LAST_UPDATED_BY` from the server-resolved identity, never the request body (A9). Size them as a documented parameter. | Forged `created_by` request test; `audit-conventions.sql` CHECK 2. |
| NAL-07 | Use one audit timestamp type per prefix. New schemas use `TIMESTAMP WITH TIME ZONE`; adopted `DATE` schemas stay consistent (schema-model section 4). | `audit-conventions.sql` CHECK 7. |
| NAL-08 | Soft-delete business and junction rows with `ACTIVE_FLAG CHAR(1)`, values `'Y'` and `'N'`, default `'Y'`. Shared lookup rows use the lookup table's enable flag. | Schema review; `audit-conventions.sql` CHECK 6 for flag types. |
| NAL-09 | Make soft deletion work: exclude inactive rows consistently, scope uniqueness to active rows or forbid key reuse, and state child rules for inactive parents. | Test that re-creates a soft-deleted natural key; MD.070 relationship matrix review. |
| NAL-10 | Increment `OBJECT_VERSION_NUMBER` on every update and guard contested writes with it. Zero updated rows means a conflict ([DB-07](../stack/oracle-ords.md), [API-12](../standards/api.md)). | Stale-version update test. |
| NAL-11 | Mark references across schema grants as `app-enforced, no DB constraint` and validate them in PL/SQL (schema-document S16). | Parity check between MD.070 sections 5 and 6 (S18). |

GAP: Portal audit column types, `CREATED_BY` width, and history-table mode (not captured) - owner: technical-owner - acceptance: reviewed values in the Nalsoft profile.

## HTTP and ORDS conventions

| ID | Nalsoft convention | Enforcer |
|---|---|---|
| NAL-12 | Bind ORDS search and paging parameters as `:search`, `:p_page`, and `:p_limit`. Never bind `:q`, `:page`, `:limit`, or `:offset` (P2). | `api-audit` reserved parameter bind scan. |
| NAL-13 | Emit responses through one reviewed emitter, such as `xxint_http_pkg.emit_p`. Keep the centralized auth envelope until a coordinated migration ([API-05](../standards/api.md)). | Handler review; legacy adapter tests. |
| NAL-14 | Inventory every active Portal route before replacing its ORDS deployment sequence. Recreating `nalsoft-portal` removes routes installed by other scripts. | Route inventory compared before and after redeployment ([ORDS-07](../stack/oracle-ords.md)). |

GAP: ORDS schema alias and base-path convention; only an example (`/ords/xxnpt/npt`) exists - owner: technical-owner - acceptance: approved convention in the Nalsoft profile.

## Identity mappings

| ID | Nalsoft convention | Enforcer |
|---|---|---|
| NAL-15 | Apply the Nalsoft browser identity profile. Keep application IDs, cookie names, header names such as `X-SESSION-TOKEN`, IDCS mappings, and lifetimes in the project profile. | Identity contract review ([ID-01](../standards/identity.md)); shared rules hold no product values. |
| NAL-16 | Write an application ID only as registered. Write `unassigned` until the platform team allocates one (schema-document S1). | Document review rejects invented application IDs. |
| NAL-17 | Record IDCS access in the MD.050 "Functional IDCS catalogue" tables: proposed group, functional area, and additional rules, then access or migration rules. | MD.050 table validation against the TimeCapture structure profile. |
| NAL-18 | Treat IDCS group membership as input to server authorization. Client group checks only shape the interface ([ID-02](../standards/identity.md)). | Direct HTTP denial test with a user outside the group. |

GAP: IDCS group naming, group-to-action mapping, and provisioning owner - owner: security-owner - acceptance: approved mapping table referenced from the project profile.

## MD document conventions

| ID | Nalsoft convention | Enforcer |
|---|---|---|
| NAL-19 | Write MD.050 at `docs/02-application-design/<APP>-MD050-Application-Design.md` in the TimeCapture structure. The writer is `docs-application-design`; `docs-prd` stays a compatibility name. | Heading and table validation against the TimeCapture profile. |
| NAL-20 | Write MD.060 at `docs/06-api-design/<APP>-MD060-API-Design.md` in the Portal structure, with `api-document` as the writer. The OpenAPI file stays the canonical contract. | Heading and table validation against the Nalsoft profile. |
| NAL-21 | Write MD.070 at `docs/07-database-design/<APP>-MD070-Database-Design.md` in the Portal twelve-section structure, with `schema-document` as the writer. | Heading validation; FK parity between sections 5 and 6 (S18). |
| NAL-22 | Repeat endpoint, table, and page blocks for the approved target model only. Never copy Portal or TimeCapture entities, routes, application IDs, or approval status. | Review against each structure profile's `fidelityRules`. |
| NAL-23 | Mark required unknowns as `GAP` with owner and acceptance; mark irrelevant sections with a justified `NOT APPLICABLE`. Never delete sections. | [Structural fidelity](../../workflow/documentation.md#structural-fidelity-and-product-parameters) validation. |
| NAL-24 | Link manifests and collections to stable page unit IDs from MD.050. [Certain] Portal examples use the form `NPT-P07`. | `api-collection` audit against the manifest units. |

GAP: MD.060 and MD.070 document-control fields (profile list is empty) - owner: dev-brain-maintainer - acceptance: profile revision captures them with source hashes.

## Release control

| ID | Nalsoft convention | Enforcer |
|---|---|---|
| NAL-25 | Keep commits, pushes, merges, and production releases under human control ([CHANGE-07](../universal/change-authority.md)). | Branch protection and environment approval rules. |

GAP: production release approver roles and the release record location for Nalsoft products - owner: release-owner - acceptance: recorded release policy in the Nalsoft profile.
