---
name: doc-coherence
description: "Use whenever a product document set (PRD, MD.050 application design, API design or reference, database design, API collection) is created or CHANGED — owns the versioned, backend-neutral traceability registry at docs/13-traceability/traceability.json that binds requirements to capabilities, contracts, data entities, source files, and evidence, its migration from the legacy flat registry, and the propagation contract that makes a changed fact edit every document that references it instead of leaving the others stale. Load before a document writer changes a fact, and again after."
---

# doc-coherence

**Verb: reconcile.**

## The registry: one schema, one canonical path

| Format | Path | Schema | Status |
|---|---|---|---|
| schemaVersion 1 (backend-neutral) | `docs/13-traceability/traceability.json` | `templates/traceability.schema.json` | **Canonical** for new and migrated products. |
| Legacy flat (`app`, `artifacts`, `units`) | `docs/traceability.json` | `templates/traceability-legacy.schema.json` | Frozen. Still read by the checker until a reviewed migration. |

Inspect the existing documentation and registry before applying this skill. Map an existing authoritative path instead of creating a second registry.
A product still on an older path, such as `docs/10-traceability/traceability.json`, keeps it until a reviewed migration. Pass that path to the checker with `-Registry`.
Never keep two registries for one product. The checker reports `NOT RUN` when it finds both default paths.

```text
requirements[] --capabilityIds--> capabilities[] --> apiOperations, dataEntities,
      |                                 |             collectionRequests, sourceFiles
      v                                 v
verificationEvidence / releaseEvidence  pageId --> documents.applicationDesign
```

schemaVersion 1 in one table:

| Element | Fields |
|---|---|
| Registry | `schemaVersion: 1`, `project`, `status`, `documents{prd, applicationDesign, apiDesign, apiReference, openapi, databaseDesign, apiCollection, ...}`, `sharedEntityPrefixes`, `extensions` |
| Requirement | `id`, `title`, `status` (`proposed`, `approved`, `withdrawn`), `capabilityIds`, `acceptance`, `verificationEvidence`, `releaseEvidence`, `workItems`, `notes` |
| Capability | `id`, `name`, `pageId`, `designLocator`, `route`/`routes`, `access` (policy name or `{roles, permissions, mode, admin, derived}`), `status` (`planned`, `starter`, `in progress`, `implemented`, `withdrawn`), `requirementIds`, `sourceFiles`, `plannedSourceFiles`, `apiOperations`, `dataEntities`, `collectionRequests`, `verificationEvidence` |
| Evidence item | A repository-relative path, or `{path, kind, result, contentFingerprint}`. `result` uses `PASS`, `FAIL`, `NOT RUN`, `NOT APPLICABLE`; `contentFingerprint` is the change-manifest fingerprint from `evidence-contract`. |
| Backend facts | Under `extensions.<profile-id>`, for example `extensions.backend-oracle-ords.{appId, objectPrefix, groupPrefix}`. Never in the neutral fields. |

The React bootstrap template already writes this shape. Its own `scripts/traceability.mjs` (`npm run traceability:check`, `traceability:report`) reads it and the legacy `units` shape at the same path, and also owns `openapi-links.json` and the supplemental `requirements.json`.
Run the product's own checks when configured; run `scripts/check-coherence.ps1` for document propagation. Links and reports do not prove endpoint behavior, deployment, acceptance, or tracker state.
Do not fabricate requirements, endpoints, migration state, or test results. Report missing prerequisites and unrun checks as `NOT RUN`.

## Migrating a legacy registry

`scripts/migrate-traceability.ps1` writes `docs/13-traceability/traceability.json` from `docs/traceability.json`. It never overwrites an output and never deletes the input.

| Legacy | schemaVersion 1 |
|---|---|
| `app.code` | `project` |
| `app.appId`, `objectPrefix`, `groupPrefix` | `extensions.backend-oracle-ords` |
| `artifacts.prd` (the MD.050), `schema`, `api`, `collection` | `documents.applicationDesign`, `databaseDesign`, `apiReference`, `apiCollection` |
| Central `XXINT_`/`XXCUST_` exemption | `sharedEntityPrefixes` |
| `units[].id` | `capabilities[].id` and `pageId` — the join key does not change |
| `screen`, `prdPage` | `name`, `designLocator: "Page <n>"` |
| `TO BE BUILT`, `BUILT`, `WITHDRAWN` | `planned`, `implemented`, `withdrawn` |
| `access.personas`, `groups`, `accessType V/M`, `isAdmin`, `derived` | `access.roles`, `permissions`, `mode view/modify`, `admin`, `derived` (lower case) |
| `tables`, `endpoints` | `dataEntities`, `apiOperations` |
| `sourceFiles` | `sourceFiles` when `BUILT`; otherwise `plannedSourceFiles` |
| (none) | `requirements: []` plus a printed `GAP` for the product owner |

Procedure:

1. Run `migrate-traceability.ps1` from the product root. Read the printed `GAP`.
2. Run `check-coherence.ps1 -Registry docs/13-traceability/traceability.json`. It must return the same document findings as the legacy run.
3. Add requirements from the PRD with the product owner's IDs. Do not invent them.
4. Retire `docs/traceability.json` in the same reviewed change. A human commits it.
5. Point writer sections that say "generated from `docs/traceability.json`" at the new path.

The legacy sections below keep their meaning. In schemaVersion 1, read "unit" as "capability", "PRD" as `documents.applicationDesign`, "page number" as `pageId`, and "tables" as `dataEntities`.

## The rule that makes this skill worth having

**A change to an architectural fact is not done when one document reflects it.
It is done when every document the registry links to that fact has been
edited.**

Four documents describing one system will always drift, because drift is
cheaper than propagation at the moment of the edit. Someone renames a column,
updates the schema doc because that is the file they had open, and the PRD's
Field Properties table keeps the old name forever. Six weeks later two
documents disagree and nobody knows which one the build followed.

Traceability sections do not fix this. A section listing what relates to what
is a *record* of coherence, not a *mechanism* for it — it goes stale by exactly
the same means as everything else. What fixes it is a machine-readable registry
plus a checker that fails, and that is what this skill owns.

## Why this lives in `sdlc-core` and not in one of the three plugins

The registry spans `docs-architect` (PRD), `schema-architect` (schema doc) and
`api-architect` (API reference + collection). If each plugin carried its own
copy of the format, the three copies would drift from each other — the same
defect `output-contracts` exists to prevent among the four agent bodies. One
owner, three consumers, referenced by scoped name.

## The legacy registry

For the legacy flat profile, `docs/traceability.json` is the single source. Everything else — including the
human-readable `docs/traceability.md` — is generated from it.

One entry per **unit**, where a unit is one screen and everything that screen
needs to exist. Schema in `templates/traceability-legacy.schema.json`.

```json
{
  "app":       { "code": "NPT", "appId": 74, "objectPrefix": "XXNPT", "groupPrefix": "NPT_" },
  "artifacts": {
    "prd":        "docs/NPT-MD050-Application-Design.md",
    "schema":     "docs/NPT-schema-design.md",
    "api":        "docs/reference/api.md",
    "collection": "docs/api/npt-postman-collection.json"
  },
  "units": [
    {
      "id":     "NPT-P07",
      "screen": "Leave Request",
      "prdPage": 7,
      "status": "TO BE BUILT",
      "access": {
        "personas":   ["EMPLOYEE"],
        "groups":     ["NPT_LEAVE_REQUEST"],
        "accessType": "M",
        "isAdmin":    false
      },
      "tables":             ["XXNPT_LEAVE_REQUEST_T", "XXNPT_LEAVE_BALANCE_T"],
      "endpoints":          ["POST /npt/leave/requests", "GET /npt/leave/balances"],
      "collectionRequests": ["Leave / Create request", "Leave / Get balances"],
      "sourceFiles":        ["src/features/leave/components/LeaveRequestPage.tsx"]
    }
  ]
}
```

### The id is the join key, and it is immutable

`<APP>-P<NN>`, zero-padded, assigned once. A single `grep NPT-P07` across the
repo must return the PRD page, the schema tables, the API endpoints and the
collection request. That property is the whole design, and it survives exactly
as long as ids do not move.

**Page numbers are never renumbered.** Not to close a gap, not to reorder
sections, not to make the document read better. Renumbering invalidates every
id in the registry and every cross-reference in three other documents at once,
and there is no way to review that diff.

- A new screen **appends** the next id, wherever it belongs in reading order.
  Ordering is a presentation concern; give the page a position and leave its
  number alone.
- A removed screen becomes `Page N : <name> — WITHDRAWN` with a pointer to
  what replaced it, and its unit stays in the registry with
  `"status": "WITHDRAWN"`. Deleting the entry orphans every inbound reference.

### `status` values

| Value | Meaning |
|---|---|
| `TO BE BUILT` | Specified, no code yet. `sourceFiles` may be empty or aspirational. |
| `BUILT` | Code exists. Every path in `sourceFiles` must resolve on disk. |
| `WITHDRAWN` | Specified then dropped. Kept for inbound references. |

`BUILT` with a non-existent `sourceFiles` path is a failure, not a warning —
it is the shape of a claim that something was implemented when it was not.

## UPDATE MODE — the propagation contract

This is the half that gets skipped, and it is the reason this skill exists.

### Procedure

1. **Classify the change.** One of: screen, access token, table/column, lookup
   type, endpoint, contract shape (status codes / envelope / auth).
2. **Resolve affected units** from the registry — every unit whose `tables`,
   `endpoints`, `access` or `collectionRequests` names the changed fact. Do not
   resolve this from memory or from what you just edited; query the registry.
3. **Build the edit set** from the propagation matrix below. The matrix is not
   advisory: a cell with content is a file you must open.
4. **Make every edit.** Not "flag for a follow-up", not "note in the changelog".
   A propagation pass that leaves a known-stale sibling has failed even if the
   file it did edit is perfect.
5. **Update the registry**, then regenerate `traceability.md` beside it (`-Markdown`).
6. **Add a Version History row** to every document you touched. A reviewer's
   only cheap signal that a document moved is its version table.
7. **Run `scripts/check-coherence.ps1`.** Exit `1` means the pass is
   incomplete. Fix, do not annotate. Exit `2` is `NOT RUN`, never a pass.

### The propagation matrix

| Change | PRD (MD050) | Schema document | `api.md` | Postman collection |
|---|---|---|---|---|
| **New screen** | New `Page N` block (all five parts), Buttons, Permissions Catalogue, Traceability | §5 catalog, §6 matrix, §7 seed if it adds a lookup, §9 map | New endpoint entries | New folder + requests + saved examples |
| **Screen withdrawn** | Page marked `WITHDRAWN` + pointer | §5 note if tables now unused | Endpoints marked deprecated | Requests removed |
| **Field renamed** | Field Properties row, the wireframe, any Validation naming it | Column in §5 | Request/response schema | Request body + saved example |
| **Column added / retyped** | Field Properties row *if the field is surfaced*; otherwise no PRD change | §5 catalog, §6 if it is an FK, §11 coverage | Schema block | Example payload |
| **New lookup type** | `LOV` column + the Validation bounding it | §7 seed data | Enum on the param or schema | Example values |
| **Access token changed** | §1.3, Permissions Catalogue, the page's Remarks | — | Endpoint auth section | Folder-level auth note |
| **Endpoint path/verb changed** | `Process:` prose naming it | — | Path + method | Request URL + folder |
| **Endpoint removed** | `Process:` / `Validations:` naming it | — | Removed, noted as deprecated | Request removed |
| **Status code / envelope changed** | `Validations:` | — | Status table + problem+json cases | Saved example response |
| **Table renamed** | Traceability section | §4 diagrams, §5, §6, §9 | — | — |

Two cells deserve their empty state read carefully. A column change that is
never surfaced on a screen genuinely does not touch the PRD — writing a Field
Properties row for it would invent a field. And an access-token change never
touches the schema document, because access lives in the central tables the
schema document only references.

### What does NOT count as propagation

- Editing one document and adding "TODO: update the others".
- Regenerating a document wholesale and assuming the diff is right because the
  generator ran. A regenerated PRD that silently dropped a hand-written
  Validation is a loss, not a refresh. Diff before accepting.
- Updating the registry without editing the artifacts. The registry is an
  index, not the documentation; a correct index over stale documents is worse
  than an obviously missing one, because the checker then passes.

## The checker

`scripts/check-coherence.ps1` — the mechanism that makes the contract more than
an intention.

```powershell
./check-coherence.ps1             # docs/13-traceability/traceability.json, else docs/traceability.json
./check-coherence.ps1 -Registry path/to/traceability.json
./check-coherence.ps1 -Markdown   # also regenerate traceability.md beside the registry
```

The checker detects the format from the content: `schemaVersion` or `capabilities`/`requirements` selects schemaVersion 1; `units` selects legacy. A registry with both is `NOT RUN`.

schemaVersion 1 checks. Document checks run only for documents the registry declares:

| Code | Fires when |
|---|---|
| `ID-INVALID`, `ID-DUPLICATE` | An ID breaks the pattern or repeats |
| `LINK-UNKNOWN` | A `capabilityIds` or `requirementIds` entry does not resolve |
| `OPERATION-INVALID` | An `apiOperations` entry is neither `METHOD /path` nor an operationId |
| `SOURCE-MISSING` | A `sourceFiles` path is missing or escapes the repository, or `implemented` has none |
| `EVIDENCE-MISSING` | An evidence path is missing or escapes the repository |
| `PRD-MISSING` | A requirement ID is absent from `documents.prd` |
| `DESIGN-MISSING` | A capability `pageId` is absent from `documents.applicationDesign` |
| `SCHEMA-MISSING` | A data entity (outside `sharedEntityPrefixes`) is absent from `documents.databaseDesign` |
| `API-MISSING` | An operation is absent from `documents.apiDesign` or `documents.apiReference` |
| `COLLECTION-MISSING`, `ORPHAN-REQUEST` | Collection requests and `documents.apiCollection` disagree in either direction |
| `ORPHAN-TABLE` | With `extensions.backend-oracle-ords.objectPrefix`: a prefixed table nobody claims |

A declared document that does not exist, or a registry with no requirements and no capabilities, is exit `2`.
`scripts/check-coherence.test.mjs` holds the fixtures for both formats and the migration (Node.js 20+, PowerShell 5.1 or 7).

Seven legacy checks, per unit and in reverse:

| Code | Fires when |
|---|---|
| `PRD-MISSING` | The unit id does not appear in the PRD |
| `SCHEMA-MISSING` | A declared table does not appear in the schema document |
| `API-MISSING` | A declared endpoint does not appear in `api.md` |
| `COLLECTION-MISSING` | A declared request name does not appear in the collection |
| `SOURCE-MISSING` | A `BUILT` unit names a `sourceFiles` path that does not exist |
| `ORPHAN-TABLE` | The schema document defines a prefixed table no unit claims |
| `ORPHAN-REQUEST` | The collection holds a request no unit claims |

Exit codes: **0** clean · **1** drift found · **2** could not run (registry
absent or unparseable).

**Exit 2 is not exit 0.** A checker that cannot find its registry has told you
nothing, and reporting nothing as clean is the one failure mode that makes
every other check in this skill worthless. Same rule as
`sdlc-core:evidence-contract`.

### What the checker cannot do

It matches names, so it catches *absence*, not *disagreement*. A Field
Properties row saying `Varchar2(100)` against a column that is `VARCHAR2(240)`
passes every check here — both documents mention the field. Type-level
agreement needs a reader, and the propagation matrix is what tells that reader
where to look. Do not read a green checker as "the documents agree".

## Cross-references

- `docs-architect/docs-product-prd` owns the product PRD; requirement IDs come from it.
- `docs-architect/docs-application-design` (and legacy `docs-architect/docs-prd`)
  owns the MD.050 and writes its Traceability section from this registry.
- `schema-architect/schema-document` owns §9, the traceability map, likewise.
- `api-architect/api-collection` stamps each request's description with the
  unit or capability id so `ORPHAN-REQUEST` and `COLLECTION-MISSING` can resolve.
- The `sdlc-documentation` role runs this skill in every task that changes a fact.
- `sdlc-core/evidence-contract` owns the `NOT RUN` / exit-2 rule and the change-manifest fingerprint used in evidence items.
- `sdlc-core/arbitration` is where a genuine disagreement between two documents
  goes when it is a decision rather than a drift — this skill detects, it does
  not adjudicate.
