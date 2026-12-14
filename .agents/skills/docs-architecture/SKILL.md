---
name: docs-architecture
description: "Use when a product needs its architecture guide created or changed after a platform, contract, security, or deployment decision. Produces the exact TimeCapture twenty-file chapter set under docs/03-architecture/ with captured subsection and table contracts, labelling current evidence apart from target design. Never creates a competing architecture document and never claims unestablished implementation evidence."
---

# docs-architecture

## Purpose

Write and maintain the complete architecture chapter set: README, chapters 01 to 16, and three supporting files.
Each chapter keeps its captured responsibility, headings, and tables for React, Flutter, API, and database content.
After implementation, `docs-architect/docs-onboarding` refreshes current-source claims in the same files.

## Triggers

| Trigger | Action |
|---|---|
| Platform ADR and profiles selected (lifecycle stage `platform` or `design`) | Create missing chapters from the skeleton. |
| API, schema, identity, state, deployment, or budget decision changes | Update the affected chapter sections in place. |
| Adoption of an existing project | Map existing architecture documents, then fill gaps in the chapter set. |
| `docs-architect/docs-onboarding` finds a target claim that is now implemented | Relabel the claim as current evidence with its source path. |

## Inputs

| Input | Source | When missing |
|---|---|---|
| PRD and MD.050 | `docs-architect/docs-product-prd`, `docs-architect/docs-application-design` | `GAP:` in chapters 01 and 05 |
| Platform ADR and selected profiles | `sdlc-core/stack-decide`, `sdlc-core/arbitration` | `GAP:` in 2.2 with technical-owner |
| API, schema, and threat decisions | `api-architect/api-contract`, `schema-architect/schema-model`, `docs-architect/docs-security` | `GAP:` in 2.4 to 2.7 |
| Implementation inventory or explicit greenfield status | project source | State "greenfield; no current evidence" in README and 2.1 |
| Performance and recovery targets | product-owner, operations-owner | `GAP:` rows in 2.11 and 2.12 |

## Applicable profiles

All product profiles. For Flutter, fill the same chapter responsibilities with Flutter, BLoC or Provider, native lifecycle, and store release evidence.
Mark browser-only sections, such as a static-host contract, `NOT APPLICABLE` with a reason. Keep the heading.
Structure profile: `nalsoft-timecapture-v1` in `profiles/documents/timecapture-structure.json`.

## Authority

- Read: product source, PRD, MD.050, ADRs, API/schema/security documents, `profiles/documents/timecapture-structure.json`.
- Write: files under the architecture directory only, plus traceability through `sdlc-core/doc-coherence`.
- Execute: `plugins/docs-architect/skills/docs-scaffold/scripts/check-structure.mjs` with plain `node`.
- Needs human approval: target architecture decisions, budgets, and any `accepted` state.

## Procedure

1. Resolve the directory from the `architecture` row in `docs/README.md`; else use `docs/03-architecture/`.
2. List existing files. If `ARCHITECTURE.md` or a single architecture summary exists, keep it as a redirect to the chapter set.
3. Create only the missing chapter files. The command keeps every existing file:

   ```text
   node plugins/docs-architect/skills/docs-scaffold/scripts/check-structure.mjs skeleton \
     --kind architecture --param PRODUCT_NAME="<name>" --out-dir docs/03-architecture
   ```

4. The set is fixed. Do not add, rename, or merge chapter files:

   ```text
   docs/03-architecture/
   |-- README.md                        |-- 10-data-model.md
   |-- 01-what-this-app-is.md           |-- 11-design-system-and-ui.md
   |-- 02-system-design.md              |-- 12-testing-and-quality.md
   |-- 03-the-big-picture.md            |-- 13-build-and-deploy.md
   |-- 04-startup-and-boot.md           |-- 14-your-first-change.md
   |-- 05-routing-and-navigation.md     |-- 15-glossary.md
   |-- 06-authentication-and-access.md  |-- 16-code-review-protocol.md
   |-- 07-data-flow.md                  |-- context-tooling.md
   |-- 08-state-management.md           |-- project-structure.md
   |-- 09-feature-anatomy.md            `-- reference-adaptation.md
   ```

5. Fill `02-system-design.md` first. It owns stack rationale, topology, data authority, concurrency, transactions, idempotency, caching, identity placement, deployment, capacity, performance budgets, recovery, observability, and acceptance.
6. Use the 2.1 evidence-label table. Label each claim as current evidence (with a source path) or target design.
7. Link to owning documents instead of copying them: MD.050 for pages, MD.060/MD.070 for contracts, threat model for controls.
8. For an update, edit only the affected sections. Keep authored decisions, examples, and owner notes.
9. Keep ASCII flows in fenced `text` blocks. Do not add Mermaid outside `explanations/`.
10. Apply the `sdlc-core/doc-coherence` procedure when a chapter changes a requirement, page, or contract link.
11. Run the directory check. Fix every FAIL in place.

### Diagrams and interactive explanations

Choose the relationship before the rendering: deployment boundaries, request order, state transitions, dependencies, or entity relationships.
Use a table or ASCII flow when it answers the question clearly. Keep actual component, endpoint, table, and state names.
For HTML output, apply the available `artifact-creator` skill and the project's global visual rules.
Keep the architecture chapter authoritative; link any supporting artifact from its owning section.

| Situation | Required evidence |
|---|---|
| Redrawing an existing diagram | List source nodes, edges, boundaries, and direction. Record every merge, omission, and unresolved source claim. |
| Dense relationships | Split an overview from details; preserve links between the views. Never remove a relationship silently. |
| SVG output | Provide a title and description with unique linked IDs. Check text bounds, connector endpoints, crossings, and label clearance. |
| Interactive explanation | Define one state model. Derive geometry, captions, values, units, and status from the same current state. |
| Validation | Check all reachable discrete states, transition reversals, boundary inputs, keyboard operation, reduced motion, and static fallback. |

For continuous inputs, record domain limits and checked boundary values; sampled frames do not prove every intermediate value.
Keep production names and literal mechanisms. Physical illustrations are optional when the actual subject is physical.
Do not invent physical analogies, require isometric detail, or replace the approved typography and palette.
Record missing rendering or state checks as `NOT RUN`; an attractive capture proves only its captured state.
These are owned methods; no upstream kit, parser, browser runner, or geometry checker is bundled by this adaptation.

## Outputs

| Output | Path |
|---|---|
| Architecture chapter set (20 files) | `docs/03-architecture/` (or the mapped directory) |
| Traceability changes | Through `sdlc-core/doc-coherence` |
| Report | Files created, sections changed, current-versus-target relabels, open `GAP:` items, check results |

## Checks

| Check | Command or method | PASS condition |
|---|---|---|
| Chapter set and structure | `node plugins/docs-architect/skills/docs-scaffold/scripts/check-structure.mjs check --kind architecture --dir docs/03-architecture --root <project>` | Exit 0; no missing file; every file PASS |
| Competing documents | Same command | No `W_COMPETING_FILE` warning, or each warning has a recorded reason |
| Readiness | Same command with `--ready` | No placeholder, unfinished marker, or malformed `GAP:` |
| Evidence labels | Read 2.1 and README implementation status | Every current claim cites a source path |
| Diagram fidelity, when affected | Compare source relationships with the output and change ledger | No invented component or unrecorded omission; source uncertainty remains explicit |
| Visual state evidence, when affected | Inspect captures and state/transition checks | Claimed behavior matches the model; unchecked states show `NOT RUN` |

Unrun checks report `NOT RUN`.

## Failure handling

| Failure | Response |
|---|---|
| Decision not made | `GAP: <decision> - owner: <role> - acceptance: <condition>` in the owning section. |
| Existing project uses another directory | Add the mapping row in `docs/README.md`. Do not copy chapters into a second directory. |
| Source contradicts the target design | Record both, labelled. Raise a decision with the technical-owner. |
| Structure check FAIL | Restore headings and tables in place. Never delete authored content to pass. |

## Owner

Skill maintenance: `dev-brain-maintainer`. Document acceptance: `technical-owner`; `security-owner` for chapter 06; `operations-owner` for 2.10 to 2.13 and chapter 13.

## Provenance

Authored for Dev Brain on 2026-11-12 from DEV-BRAIN-PLAN.md section 5 and `workflow/documentation.md`.
Structure source: `profiles/documents/timecapture-structure.json` (twenty architecture files, hash-bound).
Referenced from repo [cathrynlavery/diagram-design](https://github.com/cathrynlavery/diagram-design/blob/f6db0decea96de66b901331a0f79a8d4b147ebae/skills/diagram-design/SKILL.md) — semantic diagram choice, import fidelity, and SVG geometry/accessibility checks.
Referenced from repo [wheresryan22/anatomy](https://github.com/wheresryan22/anatomy/blob/1482e8469b0a9e0d8cc18ea2740a01423d29ae80/SKILL.md) — one model for visual state/readouts and transition verification.
Methods adapted in owned wording on 2026-11-13. No upstream files or executable tooling were copied.

<!-- dev-brain:export -->
## Exported shared resources

Repository paths named in this skill resolve inside this folder under `shared/`.

| Repository path | Exported copy |
|---|---|
| `plugins/docs-architect/skills/docs-delivery-plan/SKILL.md` | `shared/plugins/docs-architect/skills/docs-delivery-plan/SKILL.md` |
| `plugins/docs-architect/skills/docs-delivery-plan/templates/delivery-plan.md` | `shared/plugins/docs-architect/skills/docs-delivery-plan/templates/delivery-plan.md` |
| `plugins/docs-architect/skills/docs-deployment/SKILL.md` | `shared/plugins/docs-architect/skills/docs-deployment/SKILL.md` |
| `plugins/docs-architect/skills/docs-deployment/templates/release-record.md` | `shared/plugins/docs-architect/skills/docs-deployment/templates/release-record.md` |
| `plugins/docs-architect/skills/docs-deployment/templates/runbook.md` | `shared/plugins/docs-architect/skills/docs-deployment/templates/runbook.md` |
| `plugins/docs-architect/skills/docs-operations/SKILL.md` | `shared/plugins/docs-architect/skills/docs-operations/SKILL.md` |
| `plugins/docs-architect/skills/docs-operations/templates/incident.md` | `shared/plugins/docs-architect/skills/docs-operations/templates/incident.md` |
| `plugins/docs-architect/skills/docs-operations/templates/retirement.md` | `shared/plugins/docs-architect/skills/docs-operations/templates/retirement.md` |
| `plugins/docs-architect/skills/docs-operations/templates/service.md` | `shared/plugins/docs-architect/skills/docs-operations/templates/service.md` |
| `plugins/docs-architect/skills/docs-scaffold/SKILL.md` | `shared/plugins/docs-architect/skills/docs-scaffold/SKILL.md` |
| `plugins/docs-architect/skills/docs-scaffold/scripts/check-structure.mjs` | `shared/plugins/docs-architect/skills/docs-scaffold/scripts/check-structure.mjs` |
| `plugins/docs-architect/skills/docs-scaffold/scripts/check-structure.test.mjs` | `shared/plugins/docs-architect/skills/docs-scaffold/scripts/check-structure.test.mjs` |
| `plugins/docs-architect/skills/docs-scaffold/scripts/structure-overlay.json` | `shared/plugins/docs-architect/skills/docs-scaffold/scripts/structure-overlay.json` |
| `plugins/docs-architect/skills/docs-scaffold/templates/AGENTS.template.md` | `shared/plugins/docs-architect/skills/docs-scaffold/templates/AGENTS.template.md` |
| `plugins/docs-architect/skills/docs-scaffold/templates/API.template.md` | `shared/plugins/docs-architect/skills/docs-scaffold/templates/API.template.md` |
| `plugins/docs-architect/skills/docs-scaffold/templates/ARCHITECTURE.template.md` | `shared/plugins/docs-architect/skills/docs-scaffold/templates/ARCHITECTURE.template.md` |
| `plugins/docs-architect/skills/docs-scaffold/templates/CODE_STYLE.template.md` | `shared/plugins/docs-architect/skills/docs-scaffold/templates/CODE_STYLE.template.md` |
| `plugins/docs-architect/skills/docs-scaffold/templates/DATABASE.template.md` | `shared/plugins/docs-architect/skills/docs-scaffold/templates/DATABASE.template.md` |
| `plugins/docs-architect/skills/docs-scaffold/templates/DESIGN_SYSTEM.template.md` | `shared/plugins/docs-architect/skills/docs-scaffold/templates/DESIGN_SYSTEM.template.md` |
| `plugins/docs-architect/skills/docs-scaffold/templates/PRD.template.md` | `shared/plugins/docs-architect/skills/docs-scaffold/templates/PRD.template.md` |
| `plugins/docs-architect/skills/docs-scaffold/templates/SECURITY.template.md` | `shared/plugins/docs-architect/skills/docs-scaffold/templates/SECURITY.template.md` |
| `plugins/docs-architect/skills/docs-scaffold/templates/TESTING.template.md` | `shared/plugins/docs-architect/skills/docs-scaffold/templates/TESTING.template.md` |
| `plugins/docs-architect/skills/docs-scaffold/templates/UX_FLOWS.template.md` | `shared/plugins/docs-architect/skills/docs-scaffold/templates/UX_FLOWS.template.md` |
| `plugins/docs-architect/skills/docs-scaffold/templates/product-docs/README.template.md` | `shared/plugins/docs-architect/skills/docs-scaffold/templates/product-docs/README.template.md` |
| `plugins/docs-architect/skills/docs-security/SKILL.md` | `shared/plugins/docs-architect/skills/docs-security/SKILL.md` |
| `plugins/docs-architect/skills/docs-security/templates/threat-model.md` | `shared/plugins/docs-architect/skills/docs-security/templates/threat-model.md` |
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
| `rules/standards/identity.md` | `shared/rules/standards/identity.md` |
| `rules/universal/security.md` | `shared/rules/universal/security.md` |
| `workflow/documentation.md` | `shared/workflow/documentation.md` |
