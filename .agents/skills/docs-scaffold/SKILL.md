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
| `plugins/react-sdlc/skills/react-bootstrap/SKILL.md` | `shared/plugins/react-sdlc/skills/react-bootstrap/SKILL.md` |
| `plugins/react-sdlc/skills/react-bootstrap/references/verification.md` | `shared/plugins/react-sdlc/skills/react-bootstrap/references/verification.md` |
| `plugins/react-sdlc/skills/react-bootstrap/scripts/agile-workflows.test.mjs` | `shared/plugins/react-sdlc/skills/react-bootstrap/scripts/agile-workflows.test.mjs` |
| `plugins/react-sdlc/skills/react-bootstrap/scripts/context.test.mjs` | `shared/plugins/react-sdlc/skills/react-bootstrap/scripts/context.test.mjs` |
| `plugins/react-sdlc/skills/react-bootstrap/scripts/nextjs.mjs` | `shared/plugins/react-sdlc/skills/react-bootstrap/scripts/nextjs.mjs` |
| `plugins/react-sdlc/skills/react-bootstrap/scripts/nextjs.test.mjs` | `shared/plugins/react-sdlc/skills/react-bootstrap/scripts/nextjs.test.mjs` |
| `plugins/react-sdlc/skills/react-bootstrap/scripts/scaffold.mjs` | `shared/plugins/react-sdlc/skills/react-bootstrap/scripts/scaffold.mjs` |
| `plugins/react-sdlc/skills/react-bootstrap/scripts/scaffold.test.mjs` | `shared/plugins/react-sdlc/skills/react-bootstrap/scripts/scaffold.test.mjs` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/Dockerfile` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/Dockerfile` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/app/App.tsx` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/app/App.tsx` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/app/AppLayout.tsx` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/app/AppLayout.tsx` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/app/providers.tsx` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/app/providers.tsx` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/app/query-client.test.ts` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/app/query-client.test.ts` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/app/query-client.ts` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/app/query-client.ts` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/app/router/RequireAccess.tsx` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/app/router/RequireAccess.tsx` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/app/router/RequireAuth.tsx` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/app/router/RequireAuth.tsx` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/app/router/RouteErrorBoundary.tsx` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/app/router/RouteErrorBoundary.tsx` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/app/router/__tests__/router.test.tsx` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/app/router/__tests__/router.test.tsx` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/app/router/router.tsx` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/app/router/router.tsx` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/docker-entrypoint.d/50-inject-api-auth.sh` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/docker-entrypoint.d/50-inject-api-auth.sh` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/docker-nginx.conf` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/docker-nginx.conf` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/eslint.config.js` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/eslint.config.js` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/features/auth/components/LoginPage.tsx` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/features/auth/components/LoginPage.tsx` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/features/errors/components/NotFoundPage.tsx` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/features/errors/components/NotFoundPage.tsx` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/features/home/components/HomePage.tsx` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/features/home/components/HomePage.tsx` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/features/products/components/ProductsPage.tsx` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/features/products/components/ProductsPage.tsx` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/forms/EntityForm.test.tsx` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/forms/EntityForm.test.tsx` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/forms/EntityForm.tsx` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/forms/EntityForm.tsx` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/forms/schema.ts` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/forms/schema.ts` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/forms/useEntityForm.ts` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/forms/useEntityForm.ts` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/index.html` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/index.html` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/main.tsx` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/main.tsx` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/nextjs-modes/node-server/Dockerfile` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/nextjs-modes/node-server/Dockerfile` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/nextjs-modes/static-export/Dockerfile` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/nextjs-modes/static-export/Dockerfile` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/nextjs-modes/static-export/nginx.nextjs-static.conf` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/nextjs-modes/static-export/nginx.nextjs-static.conf` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/nextjs/.gitignore` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/nextjs/.gitignore` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/nextjs/.nvmrc` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/nextjs/.nvmrc` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/nextjs/README.md` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/nextjs/README.md` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/nextjs/eslint.config.mjs` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/nextjs/eslint.config.mjs` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/nextjs/next-env.d.ts` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/nextjs/next-env.d.ts` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/nextjs/public/.gitkeep` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/nextjs/public/.gitkeep` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/nextjs/scripts/serve-static.mjs` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/nextjs/scripts/serve-static.mjs` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/nextjs/scripts/standalone.mjs` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/nextjs/scripts/standalone.mjs` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/nextjs/src/app/__tests__/counter.test.tsx` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/nextjs/src/app/__tests__/counter.test.tsx` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/nextjs/src/app/about/page.tsx` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/nextjs/src/app/about/page.tsx` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/nextjs/src/app/counter.tsx` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/nextjs/src/app/counter.tsx` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/nextjs/src/app/healthz/route.ts` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/nextjs/src/app/healthz/route.ts` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/nextjs/src/app/layout.tsx` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/nextjs/src/app/layout.tsx` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/nextjs/src/app/page.tsx` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/nextjs/src/app/page.tsx` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/nextjs/src/app/styles.css` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/nextjs/src/app/styles.css` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/nextjs/tsconfig.json` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/nextjs/tsconfig.json` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/nextjs/vitest.config.ts` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/nextjs/vitest.config.ts` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/package.deps.verified.json` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/package.deps.verified.json` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/package.scripts.snippet.json` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/package.scripts.snippet.json` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/profiles/storybook/.storybook/main.ts` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/profiles/storybook/.storybook/main.ts` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/profiles/storybook/.storybook/preview.ts` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/profiles/storybook/.storybook/preview.ts` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/profiles/storybook/src/shared/ui/Button.stories.tsx` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/profiles/storybook/src/shared/ui/Button.stories.tsx` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/project-tree.md` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/project-tree.md` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/project/.agents/skills/README.md` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/project/.agents/skills/README.md` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/project/.claude/README.md` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/project/.claude/README.md` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/project/.code-review-graph/.gitignore` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/project/.code-review-graph/.gitignore` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/project/.code-review-graph/README.md` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/project/.code-review-graph/README.md` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/project/.codex/README.md` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/project/.codex/README.md` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/project/.deploy.env.example` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/project/.deploy.env.example` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/project/.dockerignore` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/project/.dockerignore` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/project/.editorconfig` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/project/.editorconfig` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/project/.env.example` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/project/.env.example` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/project/.gemini/README.md` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/project/.gemini/README.md` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/project/.gitattributes` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/project/.gitattributes` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/project/.github/copilot-instructions.md` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/project/.github/copilot-instructions.md` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/project/.github/dependabot.yml` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/project/.github/dependabot.yml` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/project/.github/workflows/ci.yml` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/project/.github/workflows/ci.yml` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/project/.gitignore` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/project/.gitignore` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/project/.mcp.example.json` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/project/.mcp.example.json` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/project/.npmrc` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/project/.npmrc` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/project/.nvmrc` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/project/.nvmrc` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/project/.planning/README.md` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/project/.planning/README.md` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/project/.prettierignore` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/project/.prettierignore` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/project/.prettierrc.json` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/project/.prettierrc.json` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/project/.vscode/extensions.json` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/project/.vscode/extensions.json` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/project/AGENTS.md` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/project/AGENTS.md` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/project/CLAUDE.md` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/project/CLAUDE.md` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/project/CODEX.md` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/project/CODEX.md` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/project/GEMINI.md` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/project/GEMINI.md` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/project/README.md` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/project/README.md` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/project/database/README.md` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/project/database/README.md` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/project/database/migrations/README.md` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/project/database/migrations/README.md` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/project/database/migrations/migration-policy.json` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/project/database/migrations/migration-policy.json` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/project/database/seed/README.md` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/project/database/seed/README.md` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/project/docker/entrypoint.sh` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/project/docker/entrypoint.sh` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/project/docker/nginx.conf.template` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/project/docker/nginx.conf.template` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/project/docs/01-product/PRD.md` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/project/docs/01-product/PRD.md` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/project/docs/02-application-design/application-design.md` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/project/docs/02-application-design/application-design.md` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/project/docs/02-application-design/feature-specs/README.md` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/project/docs/02-application-design/feature-specs/README.md` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/project/docs/03-architecture/01-what-this-app-is.md` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/project/docs/03-architecture/01-what-this-app-is.md` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/project/docs/03-architecture/02-system-design.md` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/project/docs/03-architecture/02-system-design.md` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/project/docs/03-architecture/03-the-big-picture.md` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/project/docs/03-architecture/03-the-big-picture.md` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/project/docs/03-architecture/04-startup-and-boot.md` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/project/docs/03-architecture/04-startup-and-boot.md` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/project/docs/03-architecture/05-routing-and-navigation.md` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/project/docs/03-architecture/05-routing-and-navigation.md` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/project/docs/03-architecture/06-authentication-and-access.md` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/project/docs/03-architecture/06-authentication-and-access.md` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/project/docs/03-architecture/07-data-flow.md` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/project/docs/03-architecture/07-data-flow.md` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/project/docs/03-architecture/08-state-management.md` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/project/docs/03-architecture/08-state-management.md` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/project/docs/03-architecture/09-feature-anatomy.md` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/project/docs/03-architecture/09-feature-anatomy.md` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/project/docs/03-architecture/10-data-model.md` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/project/docs/03-architecture/10-data-model.md` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/project/docs/03-architecture/11-design-system-and-ui.md` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/project/docs/03-architecture/11-design-system-and-ui.md` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/project/docs/03-architecture/12-testing-and-quality.md` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/project/docs/03-architecture/12-testing-and-quality.md` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/project/docs/03-architecture/13-build-and-deploy.md` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/project/docs/03-architecture/13-build-and-deploy.md` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/project/docs/03-architecture/14-your-first-change.md` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/project/docs/03-architecture/14-your-first-change.md` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/project/docs/03-architecture/15-glossary.md` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/project/docs/03-architecture/15-glossary.md` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/project/docs/03-architecture/16-code-review-protocol.md` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/project/docs/03-architecture/16-code-review-protocol.md` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/project/docs/03-architecture/README.md` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/project/docs/03-architecture/README.md` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/project/docs/03-architecture/context-tooling.md` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/project/docs/03-architecture/context-tooling.md` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/project/docs/04-decisions/README.md` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/project/docs/04-decisions/README.md` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/project/docs/05-security/README.md` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/project/docs/05-security/README.md` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/project/docs/06-api-design/api-design.md` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/project/docs/06-api-design/api-design.md` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/project/docs/06-api-design/openapi/README.md` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/project/docs/06-api-design/openapi/README.md` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/project/docs/06-api-design/openapi/generated/.gitattributes` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/project/docs/06-api-design/openapi/generated/.gitattributes` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/project/docs/06-api-design/tooling/__tests__/contracts.node-test.mjs` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/project/docs/06-api-design/tooling/__tests__/contracts.node-test.mjs` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/project/docs/06-api-design/tooling/contracts.mjs` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/project/docs/06-api-design/tooling/contracts.mjs` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/project/docs/06-api-design/tooling/package-lock.json` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/project/docs/06-api-design/tooling/package-lock.json` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/project/docs/06-api-design/tooling/package.json` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/project/docs/06-api-design/tooling/package.json` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/project/docs/07-database-design/database-design.md` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/project/docs/07-database-design/database-design.md` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/project/docs/08-design-system/README.md` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/project/docs/08-design-system/README.md` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/project/docs/08-design-system/accessibility.md` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/project/docs/08-design-system/accessibility.md` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/project/docs/08-design-system/components.md` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/project/docs/08-design-system/components.md` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/project/docs/08-design-system/governance.md` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/project/docs/08-design-system/governance.md` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/project/docs/08-design-system/templates.md` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/project/docs/08-design-system/templates.md` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/project/docs/08-design-system/tokens.md` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/project/docs/08-design-system/tokens.md` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/project/docs/09-delivery-plans/README.md` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/project/docs/09-delivery-plans/README.md` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/project/docs/09-delivery-plans/implementation-plans/README.md` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/project/docs/09-delivery-plans/implementation-plans/README.md` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/project/docs/10-testing/README.md` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/project/docs/10-testing/README.md` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/project/docs/11-code-reviews/README.md` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/project/docs/11-code-reviews/README.md` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/project/docs/12-deployment/runbook.md` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/project/docs/12-deployment/runbook.md` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/project/docs/13-traceability/README.md` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/project/docs/13-traceability/README.md` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/project/docs/13-traceability/traceability.json` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/project/docs/13-traceability/traceability.json` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/project/docs/API.md` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/project/docs/API.md` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/project/docs/ARCHITECTURE.md` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/project/docs/ARCHITECTURE.md` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/project/docs/CODE_STYLE.md` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/project/docs/CODE_STYLE.md` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/project/docs/DATABASE.md` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/project/docs/DATABASE.md` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/project/docs/DESIGN_SYSTEM.md` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/project/docs/DESIGN_SYSTEM.md` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/project/docs/PRD.md` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/project/docs/PRD.md` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/project/docs/README.md` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/project/docs/README.md` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/project/docs/SDLC-Workflow.md` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/project/docs/SDLC-Workflow.md` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/project/docs/SECURITY.md` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/project/docs/SECURITY.md` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/project/docs/TESTING.md` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/project/docs/TESTING.md` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/project/docs/UX_FLOWS.md` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/project/docs/UX_FLOWS.md` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/project/explanations/README.md` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/project/explanations/README.md` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/project/graphify-out/.gitignore` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/project/graphify-out/.gitignore` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/project/graphify-out/README.md` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/project/graphify-out/README.md` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/project/llmwiki/architecture.md` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/project/llmwiki/architecture.md` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/project/llmwiki/conventions.md` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/project/llmwiki/conventions.md` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/project/llmwiki/deployment.md` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/project/llmwiki/deployment.md` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/project/llmwiki/index.md` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/project/llmwiki/index.md` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/project/media/README.md` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/project/media/README.md` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/project/postman/README.md` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/project/postman/README.md` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/project/public/favicon.svg` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/project/public/favicon.svg` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/project/scripts/__tests__/agile-workflows.node-test.mjs` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/project/scripts/__tests__/agile-workflows.node-test.mjs` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/project/scripts/agent-rules.mjs` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/project/scripts/agent-rules.mjs` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/project/scripts/check-structure.mjs` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/project/scripts/check-structure.mjs` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/project/scripts/check-tokens.mjs` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/project/scripts/check-tokens.mjs` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/project/scripts/context.mjs` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/project/scripts/context.mjs` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/project/scripts/migrations.mjs` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/project/scripts/migrations.mjs` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/project/scripts/traceability.mjs` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/project/scripts/traceability.mjs` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/project/src/assets/fonts/README.md` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/project/src/assets/fonts/README.md` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/project/src/shared/hooks/README.md` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/project/src/shared/hooks/README.md` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/project/src/shared/hooks/useReducedMotion.ts` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/project/src/shared/hooks/useReducedMotion.ts` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/project/src/shared/lib/README.md` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/project/src/shared/lib/README.md` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/project/src/shared/mock/README.md` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/project/src/shared/mock/README.md` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/project/src/shared/mock/browser.ts` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/project/src/shared/mock/browser.ts` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/project/src/shared/mock/db/README.md` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/project/src/shared/mock/db/README.md` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/project/src/shared/mock/handlers/README.md` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/project/src/shared/mock/handlers/README.md` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/project/src/shared/mock/handlers/index.ts` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/project/src/shared/mock/handlers/index.ts` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/project/src/shared/mock/server.ts` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/project/src/shared/mock/server.ts` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/project/src/vite-env.d.ts` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/project/src/vite-env.d.ts` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/public/config.js` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/public/config.js` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/public/config.local.example.js` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/public/config.local.example.js` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/pwa/PwaUpdate.test.tsx` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/pwa/PwaUpdate.test.tsx` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/pwa/PwaUpdate.tsx` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/pwa/PwaUpdate.tsx` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/pwa/pwa-env.d.ts` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/pwa/pwa-env.d.ts` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/router-migration-example.tsx` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/router-migration-example.tsx` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/shared/api/api-error.test.ts` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/shared/api/api-error.test.ts` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/shared/api/api-error.ts` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/shared/api/api-error.ts` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/shared/api/auth-interceptor.test.ts` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/shared/api/auth-interceptor.test.ts` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/shared/api/auth-interceptor.ts` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/shared/api/auth-interceptor.ts` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/shared/api/base-api.service.ts` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/shared/api/base-api.service.ts` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/shared/api/http-client.ts` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/shared/api/http-client.ts` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/shared/api/query-keys.ts` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/shared/api/query-keys.ts` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/shared/api/retry-interceptor.test.ts` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/shared/api/retry-interceptor.test.ts` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/shared/api/retry-interceptor.ts` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/shared/api/retry-interceptor.ts` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/shared/config/env.ts` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/shared/config/env.ts` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/shared/i18n/i18n.ts` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/shared/i18n/i18n.ts` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/shared/i18n/i18next.d.ts` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/shared/i18n/i18next.d.ts` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/shared/i18n/locales/en.json` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/shared/i18n/locales/en.json` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/shared/navigation/routes.ts` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/shared/navigation/routes.ts` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/shared/storage/key-value-store.ts` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/shared/storage/key-value-store.ts` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/shared/storage/local-storage-store.ts` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/shared/storage/local-storage-store.ts` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/shared/storage/memory-store.ts` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/shared/storage/memory-store.ts` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/shared/storage/storage-keys.ts` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/shared/storage/storage-keys.ts` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/shared/storage/token-store.ts` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/shared/storage/token-store.ts` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/shared/store/auth-store.test.ts` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/shared/store/auth-store.test.ts` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/shared/store/auth-store.ts` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/shared/store/auth-store.ts` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/shared/store/ui-store.ts` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/shared/store/ui-store.ts` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/shared/ui/Button.tsx` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/shared/ui/Button.tsx` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/shared/ui/EmptyState.tsx` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/shared/ui/EmptyState.tsx` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/shared/ui/ErrorState.tsx` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/shared/ui/ErrorState.tsx` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/shared/ui/ErrorView.tsx` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/shared/ui/ErrorView.tsx` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/shared/ui/PermissionGate.test.tsx` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/shared/ui/PermissionGate.test.tsx` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/shared/ui/PermissionGate.tsx` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/shared/ui/PermissionGate.tsx` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/shared/ui/Skeleton.tsx` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/shared/ui/Skeleton.tsx` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/shared/ui/Spinner.tsx` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/shared/ui/Spinner.tsx` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/shared/ui/access.test.ts` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/shared/ui/access.test.ts` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/shared/ui/access.ts` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/shared/ui/access.ts` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/shared/ui/cn.test.ts` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/shared/ui/cn.test.ts` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/shared/ui/cn.ts` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/shared/ui/cn.ts` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/styles/tokens.css` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/styles/tokens.css` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/tsconfig.app.json` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/tsconfig.app.json` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/tsconfig.json` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/tsconfig.json` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/tsconfig.node.json` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/tsconfig.node.json` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/vite.config.ts` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/vite.config.ts` |
| `plugins/react-sdlc/skills/react-bootstrap/templates/vitest.setup.ts` | `shared/plugins/react-sdlc/skills/react-bootstrap/templates/vitest.setup.ts` |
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
