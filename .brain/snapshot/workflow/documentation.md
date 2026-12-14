# Document skills, structures, and stage routing

**Decision date:** 12 November 2026. Structure contracts, dedicated writers, and host exports are authored. Product acceptance and live discovery need separate evidence.

## What already exists and what must change

[Certain] The SDLC source has structured MD.050, schema-design, onboarding, runtime-reference, and user-guide skills.
Its `docs-prd` currently means a page-level MD.050/PRD writer with an older section contract.
TimeCapture has separate product PRD and application-design documents; its canonical MD.050 differs from that older template.
Do not claim the old skill already satisfies the requested TimeCapture structure.

[Likely] Use one named skill per document family and one shared `sdlc-documentation` role.
The skill owns the procedure, structure, inputs, update rules, and checks. The role coordinates document impact and consistency.
Architecture chapters and repeated page/table/endpoint sections share their family's skill; they do not need separate agents.
Domain owners accept business and technical decisions; a documentation agent cannot invent those decisions or declare approval.

## Canonical contracts and provenance

- [Document catalog](../profiles/documents/catalog.json): document kinds, dedicated owners, stage, inputs, outputs, source structure, and writer readiness.
- [TimeCapture structure](../profiles/documents/timecapture-structure.json): exact heading levels/order, table headers, document-control fields, filenames, and source hashes.
- [Nalsoft Portal structure](../profiles/documents/nalsoft-structure.json): MD.060/API and MD.070/database design references, with source hashes.
- [Page brainstorm template](../profiles/documents/design-brainstorm-page.md): alternatives, interaction states, comparison, selection, and promotion into MD.050.
- [Testing plan](../profiles/documents/test-plan.md), [cases](../profiles/documents/test-cases.md), [run report](../profiles/documents/test-report.md), and [UAT](../profiles/documents/uat.md): coverage, expected behavior, actual results, and business acceptance.

The canonical TimeCapture sources are `docs/01-product/TC-PRD.md`, `docs/02-application-design/TC-MD050-Application-Design.md`, and `docs/03-architecture/`.
Use these sources rather than the PRD index, parity draft, old generic ten-document scaffold, or a single architecture summary.
Source profiles are snapshots of the working tree. Update their hashes and contracts through a reviewed profile revision.

## Dedicated writers by document

| Stage / document family | Dedicated skill | Existing capability / required development |
|---|---|---|
| PRD | `docs-product-prd` | Add a true product-requirements writer using the TimeCapture PRD structure. |
| Page design brainstorm | `design-brainstorm` | Add page alternatives and selection, shared across web/mobile with platform-specific execution. |
| Application design / MD.050 | `docs-application-design` | Reuse the existing MD.050 expertise, then adapt it to the exact TimeCapture structure. |
| Architecture guide | `docs-architecture` | Add the TimeCapture chapter-set writer; preserve current-versus-target evidence. |
| ADR / decision record | `arbitration` | Existing decision skill; add or verify its dedicated record template and acceptance checks. |
| Security design / threat model | `docs-security` | Add the structured writer; `security-review` validates controls and evidence. |
| API design / MD.060 | `api-document` | Add the document writer under `api-architect`; consume approved `api-contract`/OpenAPI decisions. |
| Database design / MD.070 | `schema-document` | Existing structured writer; adapt and verify it against the Portal profile. |
| Design system | `design-system` | Already planned; add token/component/page-pattern/accessibility/governance templates. |
| Delivery or implementation plan | `docs-delivery-plan` | Add the structured slice/dependency/owner/check/rollout writer. |
| Testing plan, cases, run report, and UAT | `docs-test-plan` | Templates are authored; implement the writer. Verification skills produce actual results; the business owner decides UAT. |
| Code-review report | `code-review` | Already planned; add the findings/disposition/content-identity template. |
| Deployment runbook / release record | `docs-deployment` | Add environment, preflight, promotion, compatibility, observation, and repair/restore structures. |
| Traceability | `doc-coherence` | Existing registry/propagation skill; retain the selected project's authoritative paths. |
| Operations / incident / retirement | `docs-operations` | Add dedicated artifact modes and templates; `maintain` owns operational execution. |
| End-user guide | `docs-guide` | Existing task-oriented guide skill; preserve screenshot manifests and honest evidence. |
| Deployed API/schema reference | `docs-reference` | Existing generation skill; keep runtime facts separate from approved design documents. |
| Onboarding and context | `docs-onboarding`, `docs-context` | Existing skills; update the selected architecture chapters/wiki instead of creating parallel authorities. |

Retain `docs-prd` as a compatibility name for its existing MD.050 behavior until a reviewed migration routes it to `docs-application-design`.
Do not silently redefine that name as the new standalone product PRD. New projects explicitly use `docs-product-prd`.
`docs-scaffold` routes to the selected catalog and creates navigation; it does not fabricate all documents or mark empty templates complete.

## Exact TimeCapture structures

### Product PRD

Preserve the document-control table and these ten main sections in this order:

```text
1. Product summary and problem
2. Outcomes and success measures
3. Users and access principles
4. Scope and priorities
5. Functional requirements and acceptance
6. Quality and control requirements
7. Data ownership and dependencies
8. Release approach and acceptance
9. Risks and decisions required
10. Supporting documents and change control
```

The captured contract also preserves subsection levels and table column order, including functional and quality requirement acceptance tables.
The PRD owns outcomes, scope, business requirements, and acceptance; it does not duplicate page layouts or decide physical schema fields.

### Application design / MD.050

Preserve document control, version history, and the following top-level structure:

```text
1. Introduction and scope
    1.1 Functional coverage
    1.2 Information hierarchy and navigation
    1.3 Access and record scope
    1.4 Shared interaction and data rules
2. End-to-end flows
Transactions
    Page 1: <approved page>
    ... one stable-ID block per approved page ...
Other information
    Data and integration boundaries
    Design boundaries and open decisions
    Verification and acceptance
    Decision register
Traceability
```

Preserve the captured table formats and relevant current/required/target/evidence distinctions within page blocks.
The reference contains 18 TimeCapture page instances. Another application's page inventory comes from its own agreed scope.
Do not force the older skill's ten-column field table into this profile or copy TimeCapture's business pages into another product.

### Architecture

Preserve the complete chapter layout, not a replacement `architecture.md`:

```text
docs/03-architecture/
|-- README.md
|-- 01-what-this-app-is.md
|-- 02-system-design.md
|-- 03-the-big-picture.md
|-- 04-startup-and-boot.md
|-- 05-routing-and-navigation.md
|-- 06-authentication-and-access.md
|-- 07-data-flow.md
|-- 08-state-management.md
|-- 09-feature-anatomy.md
|-- 10-data-model.md
|-- 11-design-system-and-ui.md
|-- 12-testing-and-quality.md
|-- 13-build-and-deploy.md
|-- 14-your-first-change.md
|-- 15-glossary.md
|-- 16-code-review-protocol.md
|-- context-tooling.md
|-- project-structure.md
`-- reference-adaptation.md
```

Use the captured subsection and table contracts, including system-design concurrency, transactions, deployment, capacity, performance, recovery, and acceptance sections.
For Flutter, fill the same chapter responsibilities with Flutter/BLoC/native lifecycle and release evidence. Mark browser-only parts appropriately.
Before implementation, label target decisions and unestablished evidence. After implementation, update actual-source claims through `docs-onboarding`.

### Structural fidelity and product parameters

Preserve heading levels, section order, metadata fields, table layouts, and architecture filenames.
Product names/codes, app IDs, business terms, people, dates, endpoint/table instances, and page instances are explicit parameters.
Required unknowns remain `GAP` with an owner and acceptance condition; genuinely irrelevant sections use a justified `NOT APPLICABLE`.
Use named profile extensions for additional required content. Do not silently delete sections or assert copied implementation/approval status.

## Testing documents and ownership

Testing coverage starts during requirements/design and evolves per slice; folder `10-testing` defines navigation, not a late start.

| Product artifact | Purpose / owner |
|---|---|
| `docs/10-testing/test-plan.md` | `docs-test-plan` writes scope, risks, test levels, environment/data, scenarios, controls, budgets, execution and release criteria. |
| `docs/10-testing/test-cases.md` | Stable cases with requirement/page/contract links, actor/preconditions, expected results, source tests/manual procedures, and owners. |
| `docs/10-testing/runs/<RUN-ID>.md` | Format actual verification results with content/artifact/environment identity, evidence, defects, re-tests, and limits. |
| `docs/10-testing/uat/<RELEASE-ID>.md` | Record real business observations, outstanding defects, and the authorized owner's explicit decision. |

The plan template has fourteen required sections. They cover functional, negative, boundary, security, concurrency, identity, offline/lifecycle, accessibility, performance, migration, compatibility, deployment, and recovery checks.
Select relevant unit, component/widget, contract, database, integration, browser/device/E2E, manual and business acceptance tests.
The existing React/Flutter verification and API/schema audit skills execute checks; a documentation writer cannot manufacture execution results.
Default run results to `NOT RUN` and UAT to `Pending`; preserve failure history and link fixes to re-test evidence.
Use the authoritative case/defect tracker when one exists. Reference source tests instead of copying every assertion into another document.
Keep credentials and personal data outside testing documents and evidence; define fixtures, isolation, reset, and cleanup ownership.
Required unrun checks cannot pass; relevant changes invalidate affected evidence. Record scoped exceptions through the release policy.

## Page-design brainstorms belong with application design

```text
docs/02-application-design/
|-- <APP>-MD050-Application-Design.md
`-- design-brainstorm/
    |-- README.md                    # Page index, status, selected directions
    |-- <PAGE-ID>.md                 # Alternatives and rationale for one page
    `-- assets/                      # Only when prototypes/captures are needed
        `-- <PAGE-ID>-<option>.<ext>  # Named, sanitized supporting artifact
```

Use this path for both web and Flutter projects. Do not store these records under `explanations/`.
Brainstorm during application design, before committing a new or changed page direction to MD.050.
Compare meaningful layout/interaction options with the same tasks, access rules, representative content, and supported device constraints.
Reuse approved patterns where suitable; do not invent alternatives merely to fill a quota.
Keep existing selected frontend sources; use one primary authoring source per exploration task.
Use ASCII sketches or supported captures/prototypes in the record; existing global Mermaid placement rules still apply.
Link the selected direction into MD.050, the design system, the delivery slice, and traceability; retain rejected alternatives as rationale.
These records hold exploration. The selected application/design-system contract remains authoritative for implementation.

## Every writer's acceptance contract

Each writer needs a `SKILL.md`, required-section contract, scaffold/template, input rules, update procedure, and meaningful validation fixture.
Exports include required structure profiles and resources at the project's locked brain revision.
Validate section order, metadata, table columns, page/requirement IDs, internal links, traceability, evidence labels, and unresolved owners.
Do not create a second document where an existing canonical path already owns the content.
Update affected sections in place; preserve authored decisions, history, stable IDs, and project-specific exceptions.
Use `doc-coherence` and relevant domain review before recording readiness; do not equate generated text with stakeholder acceptance.

The ten dedicated document and brainstorm procedures remain registered, preserving the original 40 names.
The current registry has **58 skills**, including `explain-concept` for automatic explanation format selection.
Their contracts are specified here; implementation, generated samples, negative fixtures, and host discovery remain required work.
