---
name: docs-scaffold
description: "Use when a new product needs its documentation foundation, or an existing project adopts the Dev Brain document layout. Creates the stage folders docs/01-product through docs/15-user-guides and the docs/README.md routing table, maps existing authoritative documents instead of copying them, and owns the shared structure checker that every docs writer uses. Never overwrites an existing document, never fabricates document content, and never marks an empty template complete."
---

# docs-scaffold

**Verb: scaffold-docs.**

## What this skill is for

This skill creates navigation and foundations. Dedicated writers create the documents.
It routes each document kind to the owner skill named in `profiles/documents/catalog.json`.
It does not write a PRD, a design, or a runbook body, and it does not mark anything `accepted`.

## Product documentation layout (default for new products)

Create these stage folders under `docs/`. Each holds the authoritative documents of one family.

```text
docs/
|-- README.md                 routing table: artifact ID -> authoritative path -> owner skill -> state
|-- 01-product/               docs-architect/docs-product-prd
|-- 02-application-design/    docs-architect/docs-application-design; design-brainstorm/ (sdlc-core/design-brainstorm)
|-- 03-architecture/          docs-architect/docs-architecture (twenty-file chapter set)
|-- 04-decisions/             sdlc-core/arbitration
|-- 05-security/              docs-architect/docs-security
|-- 06-api-design/            api-architect/api-document; reference.md by docs-architect/docs-reference
|-- 07-database-design/       schema-architect/schema-document; reference.md by docs-architect/docs-reference
|-- 08-design-system/         sdlc-core/design-system
|-- 09-delivery-plans/        docs-architect/docs-delivery-plan
|-- 10-testing/               docs-architect/docs-test-plan (plan, cases, runs/, uat/)
|-- 11-code-reviews/          sdlc-core/code-review
|-- 12-deployment/            docs-architect/docs-deployment (runbook.md, releases/)
|-- 13-traceability/          sdlc-core/doc-coherence
|-- 14-operations/            docs-architect/docs-operations (service.md, incidents/, retirement.md)
`-- 15-user-guides/           docs-architect/docs-guide
```

## Execution procedure

1. Read the project's `docs/` tree, root instruction files, and any existing document index before writing.
2. Run the layout command. It creates only missing folders and a missing `docs/README.md`:

   ```text
   node plugins/docs-architect/skills/docs-scaffold/scripts/check-structure.mjs layout \
     --root <project> --param PRODUCT_NAME="<name>" --param APP_CODE=<code>
   ```

3. A new folder gets a `.gitkeep` file only. Do not create empty document files.
4. If `docs/README.md` already exists, keep it. Add or update its "Document routing" table in place.
5. For every existing authoritative document, put its real path in the routing row. Do not copy it to the default path.
   The command lists flat documents it found, such as `docs/PRD.md`, for this mapping.
6. Keep routing rows in this form: `| Stage folder | Artifact ID | Authoritative path | Owner skill | Artifact state |`.
   The structure checker reads the `Artifact ID` and `Authoritative path` columns as the project path mapping.
7. Set every new row to `not started`. Only the owner role changes a state to `accepted`.
8. Hand off to the dedicated writer for each document the task needs. Each writer generates its own skeleton.
9. Apply the `sdlc-core/doc-coherence` procedure when the routing changes a traceability path.

The routing template is `templates/product-docs/README.template.md` in this skill folder.

## Shared structure checker

`scripts/check-structure.mjs` validates a document against its contract. It runs with plain `node` (version 20 or later) and has no dependencies.

| Command | Purpose |
|---|---|
| `check --kind <id> --file <doc> --root <project>` | Headings in order and level, required tables and columns, document control, IDs, page blocks, links, anchors, placeholders, GAP format, path |
| `check --kind architecture --dir <dir> --root <project>` | All twenty chapter files plus each file's structure |
| `skeleton --kind <id> [--output <pattern>] --out <file>` | Writes a structural skeleton; refuses to overwrite |
| `layout --root <project>` | Creates missing stage folders and routing |
| `kinds` | Lists catalog kinds, contract mode, and owner skill |

Add `--ready` before a readiness claim. It turns placeholders, `TODO`/`TBD`, and malformed `GAP:` markers into failures.
Contracts come from `profiles/documents/catalog.json`, `profiles/documents/timecapture-structure.json`, the `profiles/documents/*.md` templates, and writer templates.
`scripts/structure-overlay.json` marks product-parameter titles, repeated page blocks, ID patterns, and writer template bindings.
Run the tests with `node --test plugins/docs-architect/skills/docs-scaffold/scripts/check-structure.test.mjs`.
If the skill is installed outside the Dev Brain tree, pass `--brain-root <dir>` so the checker finds `profiles/documents/`.

## Compatibility profiles

### Ordered React profile

For `react-sdlc/react-bootstrap`, use profile `ordered-react`. Its bundled
`react-sdlc/skills/react-bootstrap/templates/project/` assets define the numbered
`docs/01-product` through `docs/13-traceability` lifecycle. Run the bootstrap
generator for a new project, then hydrate those canonical chapters.
Map its generated document names, such as `docs/01-product/PRD.md`, in the routing table. Do not create a second PRD.
The nine flat document names below are compatibility indexes into that layout.
Do not replace them with duplicate specifications or overwrite the four root rule files.
Keep `AGENTS.md`, `CLAUDE.md`, `GEMINI.md`, and `CODEX.md` byte-identical;
edit `AGENTS.md`, then use the generated `npm run sync:rules` command.
Database, auth, naming, concurrency, and lifecycle policies remain `GAP:` until selected.
Do not impose an Oracle-specific column convention on this profile.
Use OpenAPI and generated types for approved API contracts, linked versioned migrations for owned databases,
optional Storybook stories for shared UI, and CI-generated traceability evidence. The numbered stages are navigation,
not sequential approvals. Do not claim schema deployment, endpoint parity, acceptance, or tracker state from file links.
Follow the [SDLC workflow](../../../react-sdlc/skills/react-bootstrap/templates/project/docs/SDLC-Workflow.md) for scenario-based sequencing.
Begin UX prototyping in application design alongside technical feasibility; use design-system patterns from the first prototype.

### Flat profile

The original flat profile remains available for existing projects that already use it. New products use the layout above.
For the flat profile, carry these ten documents in `docs/` (with `AGENTS.md` at repository root):

| Document | Primary Owner | Mandatory Invariants |
|---|---|---|
| `docs/PRD.md` | Business / Product | User stories, acceptance criteria, edge cases, non-goals, MVP scope, 10-column Field Properties table. |
| `docs/UX_FLOWS.md` | Product / UI | Step-by-step user journeys; explicitly declares Loading, Empty, Error, Gated, and Loaded states for every flow. |
| `docs/DESIGN_SYSTEM.md` | UI / UX | Design tokens (palette, typography, spacing, radius, shadows), WCAG 2.1 AA contrast rules, component specs. |
| `docs/ARCHITECTURE.md` | Architecture | System topology, data flow, component boundaries, ADR log, failure modes. |
| `docs/DATABASE.md` | Data / Backend | Selected persistence model, relationships, concurrency, lifecycle, and audit policy; leave undecided conventions as GAPs. |
| `docs/API.md` | Backend / API | Endpoint contracts, query/body schemas, RFC 9457 problem details, idempotency, HTTP status codes. |
| `docs/SECURITY.md` | Security | Auth provider, RBAC permission tokens, client credential isolation, CORS, PII logging prohibition, upload validation. |
| `docs/CODE_STYLE.md` | Engineering | Feature-first folder layout, boundary rules (zero sibling imports), naming conventions, linter rules. |
| `docs/TESTING.md` | QA / Engineering | Unit/Integration/E2E structure, coverage priorities, deterministic test commands (`typecheck`, `lint`, `test`, `build`). |
| `AGENTS.md` | AI Governance | Operational instructions: STE-100 syntax, 3-Tier context protocol, planning/verification gates. |

Flat profile procedure, when invoked for a project at `<project-root>` that already uses it:

1. Create `<project-root>/docs/` if not present and read the project archetype (`react`, `flutter`, `agent`, or `fullstack`).
2. Copy and hydrate each missing template from `templates/` into `<project-root>/docs/`. Keep existing files.
   - Replace project placeholders `[Project Name]`, `[Description]`, `[Target Stack]`.
   - Embed stack-specific conventions (e.g. Tailwind v4 for React, BLoC/ThemeData for Flutter, LangGraph StateGraph for Agent).
3. Write `<project-root>/AGENTS.md` linking to each document in `docs/` and activating the 3-Tier context rules, when it does not exist.
4. Initialize or confirm `llmwiki/` synthesized architecture memory (`docs-architect/docs-context`).

Report the created, kept, and mapped documents for any profile.

## The Rule of Honest Specifications

1. **No Invented Decisions**: Any unmade architectural or domain decision must be written as `GAP: <what> - owner: <role> - acceptance: <condition>` rather than filled with a fictitious default.
2. **Deterministic State Coverage**: A flow without an Error State or Empty State specification is rejected.
3. **No Unenforceable Guidelines**: Every rule in `CODE_STYLE.md` and `SECURITY.md` must link to an automated linter rule, build gate, or verifiable code pattern.
4. **No Competing Copies**: One authoritative path per document kind. The routing table records it.
