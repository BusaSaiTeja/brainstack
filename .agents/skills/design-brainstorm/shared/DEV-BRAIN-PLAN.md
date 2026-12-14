# Dev Brain: final plan

**Finalized:** 12 November 2026 · **Status:** Repository tooling and skills implemented; product pilots, live host discovery, and delivery acceptance pending.

**Purpose:** One organization repository for development rules, stack choices, reusable skills, utilities, and delivery workflows.
It covers React, React PWA, Flutter, Oracle/ORDS, and a candidate Python FastMCP server workflow from requirements through maintenance.
**Execution handoff:** Claude authored the initial implementation. Codex completes the interrupted session and reviews the repository under the user's explicit completion request.
The [Flutter/Next.js audit](docs/flutter-nextjs-audit.md) records reference defects, missing capabilities, shared documentation, and SDLC retirement criteria.

[Likely] The design below fits the current estate. Package combinations become supported only after their acceptance checks pass.
[Certain] The existing SDLC source contains seven plugins and 40 skills; preserve their public names during adoption.

| Find | Section |
|---|---|
| Decisions and ownership | [1](#1-decisions-and-ownership) |
| Complete structure and file purposes | [2](#2-project-structure-and-file-purposes) |
| Every plugin file and purpose | [File catalog](#plugin-file-catalog) |
| Rules, profiles, installation, and versions | [3](#3-rules-profiles-and-reproducible-adoption) |
| Platform and package choices | [4](#4-platform-and-package-standards) |
| Requirements through maintenance | [5](#5-development-workflow) |
| Task-specific skill defaults and review choices | [Task routing](workflow/task-routing.md), [review](workflow/code-review.md) |
| Document writers, exact structures, and page brainstorms | [Documentation workflow](workflow/documentation.md) |
| CI, deployment, recovery, and maintenance | [6](#6-verification-delivery-and-operations) |
| Public repository reuse | [7](#7-public-repository-reuse) |
| Implementation order and completion checks | [8](#8-implementation-phases), [9](#9-completion-criteria-and-required-inputs) |

## 1. Decisions and ownership

```text
Shared rules + selected profiles + reusable plugins
    -> Pinned project configuration -> Task workflow
    -> Implement -> Verify -> Review -> Release -> Operate -> Improve
```

- Keep **one Dev Brain repository**, incorporating the existing `sdlc-automation` history and reviewed assets.
- Keep **installable plugin packages**. Generate frontend, backend, design, quality, and lifecycle catalog views from metadata.
- Put the same **global rules** in every adopted project's `AGENTS.md`; keep selected stack rules and project facts separate.
- Redirect Claude, Gemini, Codex compatibility files, and Copilot instructions to that project's `AGENTS.md`.
- Pin rules, skills, templates, and tooling to **one immutable brain revision per project**.
- Use BLoC (`flutter_bloc`) as the new-app state-management framework: Cubit for straightforward features, Bloc for explicit event-driven workflows.
- Flutter uses BLoC/Cubit. Retire the Provider learning profile, package record, and generator mode; existing product migrations remain separate work.
- Use GitHub Actions for both frontend stacks. Shorebird supplies eligible Flutter patches within the mobile delivery workflow.
- Keep one workflow authority. Reuse selected upstream capabilities through reviewed, versioned imports.

| Owner | What belongs there |
|---|---|
| Dev Brain | Shared rules, profiles, skills, generators, reusable checks, deployment utilities, and sanitized examples. |
| Product repository | Requirements, source, API contracts, migrations, decisions, local exceptions, and operational runbooks. |
| API/service owner | Canonical contract location, data ownership, compatibility policy, and contract release versions. |
| Protected environment | Credentials, signing material, database access, and deployment authorization. |
| Separate runtime package | Shared executable libraries that need independent dependency and release management. |

Team utilities belong under their owning capability. Personal prompts, accounts, credentials, and unrelated binaries stay outside the repository.
The initial Nalsoft profile retains human control of commits, pushes, and production releases.
Standing authorization governs routine implementation; consequential actions follow the recorded project policy and host permissions.

## 2. Project structure and file purposes

This is the **target structure**, not a claim that the files already exist.
Create optional files when their capability is implemented; avoid empty scaffolding.
The plugin index below names every skill entry; the [complete plugin tree](#complete-target-tree-with-file-purposes) names every retained resource file and purpose.
The root assistant entries, `rules/global.md`, React/Flutter/ORDS rules, identity/security rules, and review protocol are authored now.
Everything else in the tree remains a planned implementation unless it exists in the checkout.

```text
dev-brain/
|-- README.md                         # Entry point: setup, commands, and this plan
|-- DEV-BRAIN-PLAN.md                  # The single governing project plan
|-- AGENTS.md                         # Shared global block, selected rules, project-owned section
|-- CLAUDE.md                         # Import local AGENTS.md; no duplicated policy
|-- CODEX.md                          # Compatibility pointer; Codex reads AGENTS.md natively
|-- GEMINI.md                         # Import local AGENTS.md; verify IDE/CLI support
|-- VERSION                           # Canonical brain release version
|-- CHANGELOG.md                      # Changes, breaking behavior, migration notes
|-- LICENSE                           # Organization-approved repository license
|-- package.json                      # CLI entry and maintenance/check commands
|-- package-lock.json                 # Locked dependencies for brain tooling
|-- .gitignore                        # Exclude secrets, caches, evidence, build output
|-- .gitattributes                    # Consistent text and generated-file handling
|-- .gitleaks.toml                    # Secret scan policy and reviewed exceptions
|-- .claude-plugin/
|   `-- marketplace.json              # Registry pointing to the retained plugin packages
|
|-- rules/                            # Authored policy; stable IDs and enforcers
|   |-- global.md                     # Canonical common rules, including advisor/context protocol
|   |-- universal/
|   |   |-- engineering.md            # Requirements, boundaries, data integrity
|   |   |-- security.md               # Identity, authorization, privacy, TLS
|   |   |-- evidence.md               # Honest checks and completion evidence
|   |   `-- change-authority.md       # Scope, approvals, exceptions, action limits
|   |-- platform/
|   |   |-- web.md                    # Browser interaction and delivery obligations
|   |   |-- mobile.md                 # Device lifecycle, permissions, signing
|   |   `-- backend.md                # Service integrity and operational boundaries
|   |-- stack/
|   |   |-- react.md                  # Hooks, adapters, state, transport, cache, performance
|   |   |-- react-pwa.md              # Worker updates, storage, offline obligations
|   |   |-- nextjs.md                 # Conditional server/client rendering rules
|   |   |-- flutter.md                # BLoC, repositories, device lifecycle, performance
|   |   `-- oracle-ords.md            # Schema, proven domain logic, one deployment file per module
|   |-- standards/
|   |   |-- api.md                    # Errors, pagination, validation, concurrency
|   |   |-- identity.md               # Browser/native identity and session contracts
|   |   |-- offline-sync.md           # Caches, durable outbox, conflicts, recovery
|   |   |-- design.md                 # Tokens, accessibility, relevant UI states
|   |   `-- compatibility.md          # Client/API/data versions and recovery policy
|   `-- organizations/
|       `-- nalsoft.md                # Naming, identity mappings, MD document conventions
|
|-- workflow/                         # Order, owners, artifacts, and readiness checks
|   |-- design.md                     # Shared/web/mobile design routing and source selection
|   |-- documentation.md              # Dedicated writers, source structures, document readiness
|   |-- lifecycle.md                  # Requirements-to-maintenance workflow
|   |-- stack-decision.md             # Capability tests and platform decision record
|   |-- task-routing.md               # Selected skills/sources for every task, including review
|   |-- code-review.md                # Six-layer review, findings, scope, evidence, re-review
|   |-- branching-and-environments.md # Product-specific branches and environment promotion
|   |-- release-web.md                # Web artifact, VM promotion, recovery
|   |-- release-mobile.md             # Store releases and Shorebird patches
|   |-- release-backend.md            # Schema/package/API promotion and recovery
|   |-- operations.md                 # Monitoring, incidents, maintenance, retirement
|   `-- checklists.md                 # PRD-ready, slice-ready, release-ready, incident
|
|-- profiles/                         # Selection data; references policy instead of copying it
|   |-- profile.schema.json           # Validate profile choices and dependencies
|   |-- packages.schema.json          # Validate package decisions and evidence status
|   |-- universal.json                # Shared rules for any other development stack
|   |-- web-react.json                # React SPA selection
|   |-- web-react-pwa.json             # React SPA plus required PWA capabilities
|   |-- web-nextjs.json               # Conditional existing/server-rendered React profile
|   |-- mobile-flutter-bloc.json      # New Flutter app: BLoC framework with Cubit/Bloc selection
|   |-- backend-oracle-ords.json       # Backend-only or composable Oracle/ORDS selection
|   |-- documents/
|   |   |-- catalog.json               # Document kinds, stage, owner skill, inputs, outputs, readiness
|   |   |-- timecapture-structure.json # Exact PRD/MD.050/architecture headings, tables, paths, hashes
|   |   |-- nalsoft-structure.json     # Portal MD.060/MD.070 structures and source hashes
|   |   |-- design-brainstorm-page.md  # Per-page alternatives, state coverage, comparison, selection
|   |   |-- test-plan.md               # Required strategy, scenario, environment, and release sections
|   |   |-- test-cases.md              # Stable manual/automated scenario references and expected outcomes
|   |   |-- test-report.md             # Actual run identity, results, evidence, defects, and limits
|   |   `-- uat.md                     # Business scenario observations and explicit acceptance decision
|   `-- packages/
|       |-- react.json                # Web packages, conditions, tested toolchain
|       |-- react-pwa.json            # Worker/storage additions to React
|       |-- nextjs.json               # Server-rendering overrides
|       |-- flutter.json              # Common Flutter transport/data/test choices
|       |-- flutter-bloc.json         # BLoC framework, Cubit/Bloc rules, and testing selection
|       `-- oracle-ords.json          # Database/API tools and compatibility constraints
|
|-- plugins/
|   |-- registry.json                 # Skill paths, owners, tags, phases, status, dependencies
|   |-- source-manifest.json          # Every retained SDLC resource, origin, and content hash
|   |-- sdlc-core/                    # Process, evidence, review, shared design skills
|   |-- docs-architect/               # Requirements and documentation lifecycle
|   |-- react-sdlc/                   # React scaffold, feature, verification, delivery
|   |-- flutter-sdlc/                 # Flutter adoption/scaffold, feature, verify, delivery
|   |-- api-architect/                # API contracts, ORDS handlers, publishing
|   |-- schema-architect/             # Oracle model, schema, audit, migration
|   `-- agent-sdlc/                   # Preserve existing AI pack; activate only when needed
|
|-- tools/
|   |-- dev-brain/
|   |   |-- cli.mjs                   # Five user commands; argument dispatch
|   |   |-- resolve.mjs               # Resolve profiles, dependencies, conflicts, pins
|   |   |-- install.mjs               # Install selected revision into supported hosts
|   |   |-- doctor.mjs                # Diagnose stale paths, versions, discovery failures
|   |   |-- project.mjs               # Initialize/sync managed project files safely
|   |   |-- export.mjs                # Package required resources into self-contained exports
|   |   |-- catalog.mjs               # Generate skill, package, and file inventories
|   |   |-- harness/
|   |   |   |-- capabilities.json     # Verified formats/features for each supported host
|   |   |   |-- claude-code.mjs       # Host adapter
|   |   |   |-- codex.mjs             # Host adapter
|   |   |   |-- antigravity.mjs       # Host adapter; validate IDE/CLI differences
|   |   |   `-- copilot.mjs           # Repository instructions; CLI/IDE/cloud/review capability checks
|   |   |-- schemas/
|   |   |   |-- brain.schema.json     # Product configuration contract
|   |   |   |-- lock.schema.json      # Immutable selection and hash contract
|   |   |   `-- evidence.schema.json  # Check results and reviewed-content identity
|   |   `-- templates/
|   |       |-- AGENTS.md             # Managed block plus preserved project facts
|   |       `-- check-rules.mjs       # Vendored offline consistency check
|   |-- validate.mjs                  # Policy, profile, registry, paths, and links
|   |-- verify-templates.mjs          # Generate fixture projects and run their gates
|   `-- release.mjs                   # Synchronize versioned manifests and release checks
|
|-- tests/
|   |-- rules.test.mjs                # IDs, scope, enforcers, composition
|   |-- profiles.test.mjs             # Valid/invalid profile and package combinations
|   |-- install.test.mjs              # Fresh, stale, moved, interrupted installations
|   |-- project.test.mjs              # Repeatable sync, pins, drift, preserved edits
|   |-- cli.test.mjs                  # Lifecycle entry points, chosen hosts, and current-directory behavior
|   |-- harness.test.mjs              # Discovery, isolation, resource access
|   |-- gates.test.mjs                # Required failures, skipped checks, evidence invalidation
|   `-- fixtures/                    # Minimal projects for supported profiles and failures
|
|-- third-party/
|   |-- upstream.json                 # Accepted upstream revisions, paths, hashes, owners
|   `-- notices/                      # Applicable license/attribution files per accepted import
|
|-- docs/
|   |-- flutter-nextjs-audit.md        # Source audit, implementation requirements, review handoff
|   |-- adoption.md                   # Install, adopt, upgrade, conflict recovery
|   |-- cli-reference.md              # Full command options, generators, document utilities, and team upgrades
|   |-- operations.md                 # Brain ownership, release, support, maintenance
|   `-- catalog/
|       |-- skills.md                 # Generated views by phase, domain, and stack
|       |-- stacks.md                 # Generated package choices and compatibility status
|       `-- files.md                  # Generated full file inventory, purpose, and owner
|
`-- .github/
    |-- copilot-instructions.md       # Read ../AGENTS.md; no copied global rules
    |-- CODEOWNERS                    # Review ownership
    |-- dependabot.yml                # Dependency/action updates
    `-- workflows/
        |-- brain-ci.yml              # Validate and test the brain itself
        |-- reusable-web-verify.yml   # Reusable React checks
        |-- reusable-flutter-verify.yml # Reusable Flutter checks
        |-- reusable-api-data-verify.yml # Contract and configured database checks
        |-- reusable-web-deploy.yml   # Trusted web promotion/recovery
        |-- reusable-mobile-release.yml # Signed Android/iOS build and distribution
        `-- reusable-mobile-patch.yml # Eligible Shorebird baseline/patch workflow
```

### Plugin files and ownership

Keep the seven existing packages. Shared design belongs in `sdlc-core`; React and Flutter retain their own implementation skills.
Use registry tags to generate frontend/backend/design views. Avoid duplicate installations under a second folder taxonomy.
Each line below names a concrete file; the catalog below expands all scripts, templates, references, tests, and assets without omitted leaves.

```text
plugins/
|-- sdlc-core/
|   |-- .claude-plugin/plugin.json
|   |-- commands/sdlc-task.md
|   |-- agents/sdlc-plan.md
|   |-- agents/sdlc-developer.md
|   |-- agents/sdlc-verify.md
|   |-- agents/sdlc-review.md
|   |-- agents/sdlc-documentation.md          # Add documentation responsibility
|   |-- skills/arbitration/SKILL.md
|   |-- skills/dependency-audit/SKILL.md
|   |-- skills/doc-coherence/SKILL.md
|   |-- skills/evidence-contract/SKILL.md
|   |-- skills/output-contracts/SKILL.md
|   |-- skills/secret-scan/SKILL.md
|   |-- skills/ui-ux-web/SKILL.md
|   |-- skills/ui-ux-mobile/SKILL.md
|   |-- skills/ui-ux-review/SKILL.md
|   |-- skills/vendoring-freshness/SKILL.md
|   |-- skills/walkthrough/SKILL.md
|   |-- skills/stack-decide/SKILL.md          # Add platform decision procedure
|   |-- skills/maintain/SKILL.md              # Add operations/maintenance procedure
|   |-- skills/code-review/SKILL.md           # Add six-layer review procedure
|   |-- skills/security-review/SKILL.md       # Add threat/control review procedure
|   |-- skills/performance-review/SKILL.md    # Add measurement/budget procedure
|   |-- skills/systematic-debugging/SKILL.md  # Add reproduction/root-cause procedure
|   |-- skills/design-system/SKILL.md         # Add shared design contract and token governance
|   |-- skills/design-brainstorm/SKILL.md      # Add per-page web/mobile design alternatives
|   `-- skills/explain-concept/SKILL.md        # Select concise text, diagrams, or interactive explanations
|-- docs-architect/
|   |-- .claude-plugin/plugin.json
|   |-- skills/docs-prd/SKILL.md
|   |-- skills/docs-product-prd/SKILL.md       # Add standalone TimeCapture-format product PRD
|   |-- skills/docs-application-design/SKILL.md # Add TimeCapture-format MD.050 writer
|   |-- skills/docs-architecture/SKILL.md      # Add TimeCapture chapter-set writer
|   |-- skills/docs-security/SKILL.md          # Add threat/control document writer
|   |-- skills/docs-delivery-plan/SKILL.md     # Add implementation/slice plan writer
|   |-- skills/docs-test-plan/SKILL.md         # Add test strategy/scenario writer
|   |-- skills/docs-deployment/SKILL.md        # Add runbook/release record writer
|   |-- skills/docs-operations/SKILL.md        # Add service/incident/retirement writer
|   |-- skills/docs-scaffold/SKILL.md
|   |-- skills/docs-context/SKILL.md
|   |-- skills/docs-onboarding/SKILL.md
|   |-- skills/docs-reference/SKILL.md
|   `-- skills/docs-guide/SKILL.md
|-- react-sdlc/
|   |-- .claude-plugin/plugin.json
|   |-- skills/react-bootstrap/SKILL.md
|   |-- skills/react-slice/SKILL.md
|   |-- skills/react-verify/SKILL.md
|   `-- skills/react-ship/SKILL.md
|-- flutter-sdlc/
|   |-- .claude-plugin/plugin.json
|   |-- skills/flutter-bootstrap/SKILL.md
|   |-- skills/flutter-slice/SKILL.md
|   |-- skills/flutter-verify/SKILL.md
|   `-- skills/flutter-ship/SKILL.md
|-- api-architect/
|   |-- .claude-plugin/plugin.json
|   |-- skills/api-contract/SKILL.md
|   |-- skills/api-document/SKILL.md           # Add MD.060 writer from the approved contract
|   |-- skills/api-emit-handler/SKILL.md
|   |-- skills/api-collection/SKILL.md
|   |-- skills/api-audit/SKILL.md
|   `-- skills/api-publish/SKILL.md
|-- schema-architect/
|   |-- .claude-plugin/plugin.json
|   |-- skills/schema-model/SKILL.md
|   |-- skills/schema-emit/SKILL.md
|   |-- skills/schema-document/SKILL.md
|   |-- skills/schema-audit/SKILL.md
|   |-- skills/schema-promote/SKILL.md
|   `-- skills/plsql-conventions/SKILL.md
`-- agent-sdlc/
    |-- .claude-plugin/plugin.json
    |-- skills/agent-bootstrap/SKILL.md
    |-- skills/agent-slice/SKILL.md
    |-- skills/agent-verify/SKILL.md
    `-- skills/agent-ship/SKILL.md
```

Each plugin contains `.claude-plugin/plugin.json` for its package identity and `skills/<skill>/SKILL.md` for each procedure.
Each skill may retain `references/`, `templates/`, `scripts/`, and `tests/` for its guidance, outputs, private helpers, and behavior fixtures.
Preserve historical origin paths and hashes in `source-manifest.json`; record deliberate retirements and generate the file catalog from the active tree.
Shared helpers move to `tools/` only when multiple capabilities use them.
Exports include required shared standards and resources; cached plugins must work without an unrelated checkout.

| Plugin | Skill files and their purposes; each name means `skills/<name>/SKILL.md` |
|---|---|
| `sdlc-core` | Preserve its eleven existing skills. **Add:** `stack-decide`: platform selection; `maintain`: operations; `code-review`: six-layer review; `security-review`: threat/control evidence; `performance-review`: budgets; `systematic-debugging`: root cause; `design-system`: shared design contract; `design-brainstorm`: per-page alternatives and selection; `explain-concept`: automatic explanation format selection. |
| `docs-architect` | Preserve `docs-prd` as the legacy MD.050 writer, `docs-scaffold`, `docs-context`, `docs-onboarding`, `docs-reference`, and end-user `docs-guide`. **Add:** `docs-product-prd`, `docs-application-design`, `docs-architecture`, `docs-security`, `docs-delivery-plan`, `docs-test-plan`, `docs-deployment`, and `docs-operations`. Exact sections and ownership live in the documentation workflow/catalog. |
| `react-sdlc` | `react-bootstrap`: scaffold/adopt SPA or PWA; `react-slice`: feature implementation; `react-verify`: checks; `react-ship`: build/deploy. |
| `flutter-sdlc` | `flutter-bootstrap`: scaffold/adopt selected architecture; `flutter-slice`: feature implementation; `flutter-verify`: host/package/device checks; `flutter-ship`: stores, symbols, patches. |
| `api-architect` | `api-contract`: contract design; **add `api-document`: MD.060 design document**; `api-emit-handler`: ORDS transport; `api-collection`: generated collections; `api-audit`: contract/security checks; `api-publish`: configured promotion. |
| `schema-architect` | `schema-model`: entities/invariants; `schema-emit`: DDL; `schema-document`: design reference; `schema-audit`: database checks; `schema-promote`: migrations; `plsql-conventions`: package implementation. |
| `agent-sdlc` | `agent-bootstrap`: foundation; `agent-slice`: capability; `agent-verify`: checks; `agent-ship`: runtime delivery. Preserve existing behavior pending a separately verified agent profile. |
| `mcp-sdlc` | `mcp-bootstrap`: stdio or Streamable HTTP foundation; `mcp-slice`: typed and scoped tool; `mcp-verify`: protocol, authorization, persistence, and host evidence; `mcp-ship`: release and recovery. [Candidate profile](profiles/backend-mcp-fastmcp.json) |

`sdlc-core/commands/sdlc-task.md` routes tasks through the selected workflow.
Its four role files are `agents/sdlc-plan.md`, `sdlc-developer.md`, `sdlc-verify.md`, and `sdlc-review.md`.
They define planning, implementation, verification, and review responsibilities; delegation follows the authorized execution policy.
Add `agents/sdlc-documentation.md`: own document impact analysis, updates, traceability, coherence checks, and reader testing.
This is a responsibility even in one-agent execution; separate agent execution requires the applicable authorization.
Every skill declares triggers, inputs, applicable profiles, authority, outputs, checks, failure handling, owner, and provenance.
The registry has 62 skill entries, including 40 preserved public names and 22 additions.
FastMCP uses the MadVibe case study as a candidate foundation. Local protocol fixtures and image builds cover their own boundaries. OCI, Oracle transactions, and hosted connectors need target evidence.
Claude Code setup registers the pinned directory through its CLI after committing files. Doctor verifies the CLI's marketplace and plugin state before passing discovery.
External specialists remain selected resources. Document writers are authored; their required product acceptance remains separate from structure fixtures.
The [task router](workflow/task-routing.md) assigns those entries to planning, bugs, reviews, API/data, tests, performance, documentation, releases, and operations.

### Plugin file catalog

**Snapshot:** 12 November 2026. This inventory is part of the governing plan. It does not claim that plugins have been copied into this repository.

#### Scope and provenance

Source: `D:/madhan-utils/toolkit/ai-repos/sdlc-automation`, seven plugin roots.
Exclude Git internals, dependency folders, and Python/test caches. Include every other retained plugin file, including hidden configuration and assets.
Source entries are retained candidates requiring the plan's audit and repair checks before promotion.
The plan adds 17 skill entries, one documentation role, and two root registry files; `ADD` marks those future files.
Candidate external resources are not imported files. Acceptance must enumerate their exact dependency closure and notices before adding them here.
Purpose labels describe each file's intended role; they do not certify implementation correctness.

Source fingerprint: SHA-256 `1da598721cc21dc3f1b867dd883de31356c5847eed62697523e877096464801e` over sorted relative paths and file hashes.

| Plugin | Retained source files | Planned added files | Target files |
|---|---|---|---|
| `agent-sdlc` | 5 | 0 | 5 |
| `api-architect` | 20 | 1 | 21 |
| `docs-architect` | 22 | 8 | 30 |
| `flutter-sdlc` | 60 | 0 | 60 |
| `react-sdlc` | 208 | 0 | 208 |
| `schema-architect` | 22 | 0 | 22 |
| `sdlc-core` | 23 | 9 | 32 |
| Root registries | 0 | 2 | 2 |
| **Total** | **360** | **20** | **380** |

The inventory contains 40 preserved skill entries and 18 authored additions. Shared references remain under their owning capability.
Descriptions and public names are in the [plugin ownership index](#plugin-files-and-ownership).
[Document structure profiles](workflow/documentation.md) are shared resources outside `plugins/`; accepted skill exports must include their required subset.

#### Complete target tree with file purposes

```text
plugins/
|-- agent-sdlc/
|   |-- .claude-plugin/
|   |   `-- plugin.json  # Plugin identity, version, and discovery metadata
|   `-- skills/
|       |-- agent-bootstrap/
|       |   `-- SKILL.md  # Scaffold the explicitly selected agent application
|       |-- agent-ship/
|       |   `-- SKILL.md  # Deliver the selected agent runtime with recovery
|       |-- agent-slice/
|       |   `-- SKILL.md  # Implement scoped agent tools and task behavior
|       `-- agent-verify/
|           `-- SKILL.md  # Evaluate agent behavior, permissions, and failures
|-- api-architect/
|   |-- .claude-plugin/
|   |   `-- plugin.json  # Plugin identity, version, and discovery metadata
|   `-- skills/
|       |-- api-audit/
|       |   |-- scripts/
|       |   |   `-- audit-ords-drift.sql  # Compare ORDS definitions with the declared contract
|       |   |-- api-manifest.example.json  # Example endpoint inventory and collection input
|       |   `-- SKILL.md  # Check deployed metadata, contracts, and security behavior
|       |-- api-collection/
|       |   |-- scripts/
|       |   |   |-- audit-collection.ps1  # Check collection and manifest consistency
|       |   |   `-- emit-collection.ps1  # Generate the API collection from its manifest
|       |   |-- API-COLLECTION.md  # Procedure/reference template: API COLLECTION
|       |   |-- api-manifest.example.json  # Example endpoint inventory and collection input
|       |   `-- SKILL.md  # Generate and check runnable API collections
|       |-- api-contract/
|       |   |-- API-CONTRACT.md  # Procedure/reference template: API CONTRACT
|       |   `-- SKILL.md  # Define operation semantics and API wire contracts
|       |-- api-document/
|       |   `-- SKILL.md  # ADD: Write MD.060 from approved API design decisions
|       |-- api-emit-handler/
|       |   |-- templates/
|       |   |   |-- engine-procedure-template.sql  # Domain procedure template with explicit outputs
|       |   |   |-- get-by-id.sql  # Single-record read handler template
|       |   |   |-- get-collection-paginated.sql  # Bounded collection read handler template
|       |   |   |-- problem-json-helper.sql  # Shared problem response construction template
|       |   |   `-- write-operations.sql  # Write handler templates with concurrency checks
|       |   `-- SKILL.md  # Generate thin handlers for a complete module
|       `-- api-publish/
|           |-- templates/
|           |   |-- publish-module.sql  # Module publication template; adapt to one canonical block
|           |   `-- smoke-test.http  # Direct API smoke request template
|           `-- SKILL.md  # Promote owned API definitions and smoke checks
|-- docs-architect/
|   |-- .claude-plugin/
|   |   `-- plugin.json  # Plugin identity, version, and discovery metadata
|   `-- skills/
|       |-- docs-application-design/
|       |   `-- SKILL.md  # ADD: Write MD.050 using the exact TimeCapture structure
|       |-- docs-architecture/
|       |   `-- SKILL.md  # ADD: Write the complete TimeCapture architecture chapter set
|       |-- docs-context/
|       |   |-- scripts/
|       |   |   `-- ensure-context.ps1  # Verify or initialize selected context tooling
|       |   `-- SKILL.md  # Set up optional architecture context tools
|       |-- docs-delivery-plan/
|       |   `-- SKILL.md  # ADD: Write slice, dependency, owner, and rollout plans
|       |-- docs-deployment/
|       |   `-- SKILL.md  # ADD: Write deployment runbooks and release records
|       |-- docs-guide/
|       |   |-- templates/
|       |   |   `-- screenshot-manifest.json  # Screenshot targets, states, and evidence metadata
|       |   `-- SKILL.md  # Write user, administrator, and operational guidance
|       |-- docs-onboarding/
|       |   `-- SKILL.md  # Explain current architecture and developer onboarding
|       |-- docs-operations/
|       |   `-- SKILL.md  # ADD: Write service, incident, and retirement documents
|       |-- docs-prd/
|       |   |-- templates/
|       |   |   |-- document-skeleton.md  # Procedure/reference template: document skeleton
|       |   |   `-- page-template.md  # Procedure/reference template: page template
|       |   |-- MD050-STRUCTURE.md  # Procedure/reference template: MD050 STRUCTURE
|       |   `-- SKILL.md  # Legacy MD.050 writer; preserve compatibility during migration
|       |-- docs-product-prd/
|       |   `-- SKILL.md  # ADD: Write the standalone TimeCapture-format product PRD
|       |-- docs-reference/
|       |   `-- SKILL.md  # Generate or update owned API/schema references
|       |-- docs-scaffold/
|       |   |-- templates/
|       |   |   |-- AGENTS.template.md  # Project instruction skeleton; align common rules
|       |   |   |-- API.template.md  # Procedure/reference template: API template
|       |   |   |-- ARCHITECTURE.template.md  # Procedure/reference template: ARCHITECTURE template
|       |   |   |-- CODE_STYLE.template.md  # Procedure/reference template: CODE STYLE template
|       |   |   |-- DATABASE.template.md  # Procedure/reference template: DATABASE template
|       |   |   |-- DESIGN_SYSTEM.template.md  # Procedure/reference template: DESIGN SYSTEM template
|       |   |   |-- PRD.template.md  # Procedure/reference template: PRD template
|       |   |   |-- SECURITY.template.md  # Procedure/reference template: SECURITY template
|       |   |   |-- TESTING.template.md  # Procedure/reference template: TESTING template
|       |   |   `-- UX_FLOWS.template.md  # Procedure/reference template: UX FLOWS template
|       |   `-- SKILL.md  # Create owned document foundations and routing
|       |-- docs-security/
|       |   `-- SKILL.md  # ADD: Write security design and threat/control evidence
|       `-- docs-test-plan/
|           `-- SKILL.md  # ADD: Write risk-based test strategy and scenario plans
|-- flutter-sdlc/
|   |-- .claude-plugin/
|   |   `-- plugin.json  # Plugin identity, version, and discovery metadata
|   `-- skills/
|       |-- flutter-bootstrap/
|       |   |-- templates/
|       |   |   |-- app/
|       |   |   |   |-- app.dart  # Root Flutter application composition template
|       |   |   |   `-- router.dart  # Flutter/Dart implementation template: router
|       |   |   |-- core/
|       |   |   |   |-- config/
|       |   |   |   |   `-- flavor_config.dart  # Mobile environment/flavor configuration template
|       |   |   |   |-- di/
|       |   |   |   |   `-- injector.dart  # Flutter dependency wiring template
|       |   |   |   |-- error/
|       |   |   |   |   `-- app_error.dart  # Typed application failure contract template
|       |   |   |   |-- network/
|       |   |   |   |   |-- auth_interceptor.dart  # Authentication header and refresh coordination template
|       |   |   |   |   |-- dio_client.dart  # Configured Dio transport boundary template
|       |   |   |   |   |-- dio_error_mapper.dart  # Map Dio failures into application errors
|       |   |   |   |   `-- retry_interceptor.dart  # Bounded contract-safe transport retry template
|       |   |   |   |-- router/
|       |   |   |   |   |-- app_router.dart  # Flutter route composition and access integration template
|       |   |   |   |   |-- go_router_refresh_stream.dart  # Router refresh lifecycle adapter template
|       |   |   |   |   `-- routes.dart  # Centralized Flutter route names and paths template
|       |   |   |   |-- storage/
|       |   |   |   |   |-- flutter_secure_store.dart  # Platform credential storage adapter template
|       |   |   |   |   |-- in_memory_key_value_store.dart  # In-memory storage fake and transient adapter
|       |   |   |   |   |-- key_value_store.dart  # Storage port contract template
|       |   |   |   |   |-- secure_store.dart  # Credential storage port contract template
|       |   |   |   |   `-- storage_keys.dart  # Centralized storage key names template
|       |   |   |   `-- theme/
|       |   |   |       |-- app_colors.dart  # Flutter color token definitions
|       |   |   |       |-- app_theme.dart  # Flutter theme composition from semantic tokens
|       |   |   |       |-- app_tokens.dart  # Flutter semantic design token definitions
|       |   |   |       `-- app_typography.dart  # Flutter typography token definitions
|       |   |   |-- l10n/
|       |   |   |   |-- app_en.arb  # Localization message catalog template
|       |   |   |   `-- l10n.dart  # Typed localization access helper template
|       |   |   |-- shared/
|       |   |   |   `-- widgets/
|       |   |   |       |-- app_button.dart  # Flutter/Dart implementation template: app button
|       |   |   |       |-- app_empty_state.dart  # Flutter/Dart implementation template: app empty state
|       |   |   |       |-- app_error_banner.dart  # Flutter/Dart implementation template: app error banner
|       |   |   |       |-- app_error_view.dart  # Flutter/Dart implementation template: app error view
|       |   |   |       |-- app_gap.dart  # Flutter/Dart implementation template: app gap
|       |   |   |       |-- app_loader.dart  # Flutter/Dart implementation template: app loader
|       |   |   |       |-- app_scaffold.dart  # Flutter/Dart implementation template: app scaffold
|       |   |   |       |-- app_snack.dart  # Flutter/Dart implementation template: app snack
|       |   |   |       `-- app_text_field.dart  # Flutter/Dart implementation template: app text field
|       |   |   |-- bootstrap.dart  # Flutter startup and dependency composition template
|       |   |   |-- l10n.yaml  # Flutter localization generation settings
|       |   |   |-- main_dev.dart  # Flutter dev environment entrypoint
|       |   |   |-- main_prod.dart  # Flutter prod environment entrypoint
|       |   |   `-- main_staging.dart  # Flutter staging environment entrypoint
|       |   |-- tools/
|       |   |   `-- check_boundaries.dart  # Check Flutter import and layer boundaries
|       |   |-- .brownfield.yaml  # Existing-project adoption settings template
|       |   |-- analysis_options.yaml  # Flutter analyzer and lint configuration template
|       |   |-- build.yaml  # Flutter/Dart code generation configuration template
|       |   `-- SKILL.md  # Scaffold or adopt the selected Flutter profile
|       |-- flutter-ship/
|       |   |-- templates/
|       |   |   `-- key.properties.example  # Owned scaffold resource: key properties example
|       |   `-- SKILL.md  # Deliver signed mobile releases or eligible patches
|       |-- flutter-slice/
|       |   |-- templates/
|       |   |   |-- product_bloc.dart  # Flutter/Dart implementation template: product bloc
|       |   |   |-- product_cubit.dart  # Flutter/Dart implementation template: product cubit
|       |   |   |-- product_dto.dart  # Flutter/Dart implementation template: product dto
|       |   |   |-- product_event.dart  # Flutter/Dart implementation template: product event
|       |   |   |-- product_model.dart  # Flutter/Dart implementation template: product model
|       |   |   |-- product_repository.dart  # Flutter/Dart implementation template: product repository
|       |   |   |-- product_routes.dart  # Flutter/Dart implementation template: product routes
|       |   |   |-- product_screen.dart  # Flutter/Dart implementation template: product screen
|       |   |   |-- product_service.dart  # Flutter/Dart implementation template: product service
|       |   |   |-- product_state.dart  # Flutter/Dart implementation template: product state
|       |   |   `-- result.dart  # Flutter/Dart implementation template: result
|       |   `-- SKILL.md  # Implement an integrated Flutter feature slice
|       `-- flutter-verify/
|           |-- scripts/
|           |   `-- coverage_ratchet.dart  # Flutter/Dart implementation template: coverage ratchet
|           `-- SKILL.md  # Check Flutter host, packages, and device behavior
|-- react-sdlc/
|   |-- .claude-plugin/
|   |   `-- plugin.json  # Plugin identity, version, and discovery metadata
|   `-- skills/
|       |-- react-bootstrap/
|       |   |-- references/
|       |   |   `-- verification.md  # Procedure/reference template: verification
|       |   |-- scripts/
|       |   |   |-- agile-workflows.test.mjs  # Behavior/regression fixture: agile workflows
|       |   |   |-- context.test.mjs  # Behavior/regression fixture: context
|       |   |   |-- scaffold.mjs  # Generate or adopt a configured React project
|       |   |   `-- scaffold.test.mjs  # Behavior/regression fixture: scaffold
|       |   |-- templates/
|       |   |   |-- app/
|       |   |   |   |-- router/
|       |   |   |   |   |-- __tests__/
|       |   |   |   |   |   `-- router.test.tsx  # Behavior/regression fixture: router
|       |   |   |   |   |-- RequireAccess.tsx  # Protected-route capability gate template
|       |   |   |   |   |-- RequireAuth.tsx  # Protected-route authentication gate template
|       |   |   |   |   |-- RouteErrorBoundary.tsx  # Route error presentation and recovery template
|       |   |   |   |   `-- router.tsx  # React route composition and access integration template
|       |   |   |   |-- App.tsx  # Root React application composition template
|       |   |   |   |-- AppLayout.tsx  # Application shell and navigation layout template
|       |   |   |   |-- providers.tsx  # Compose scoped React providers and dependencies
|       |   |   |   `-- query-client.ts  # Query defaults, freshness, and retry ownership template
|       |   |   |-- docker-entrypoint.d/
|       |   |   |   `-- 50-inject-api-auth.sh  # Protected reverse-proxy credential injection template
|       |   |   |-- features/
|       |   |   |   |-- auth/
|       |   |   |   |   `-- components/
|       |   |   |   |       `-- LoginPage.tsx  # Web implementation/configuration template: LoginPage
|       |   |   |   |-- errors/
|       |   |   |   |   `-- components/
|       |   |   |   |       `-- NotFoundPage.tsx  # Web implementation/configuration template: NotFoundPage
|       |   |   |   |-- home/
|       |   |   |   |   `-- components/
|       |   |   |   |       `-- HomePage.tsx  # Web implementation/configuration template: HomePage
|       |   |   |   `-- products/
|       |   |   |       `-- components/
|       |   |   |           `-- ProductsPage.tsx  # Web implementation/configuration template: ProductsPage
|       |   |   |-- forms/
|       |   |   |   |-- EntityForm.test.tsx  # Behavior/regression fixture: EntityForm
|       |   |   |   |-- EntityForm.tsx  # Web implementation/configuration template: EntityForm
|       |   |   |   |-- schema.ts  # Web implementation/configuration template: schema
|       |   |   |   `-- useEntityForm.ts  # Web implementation/configuration template: useEntityForm
|       |   |   |-- profiles/
|       |   |   |   `-- storybook/
|       |   |   |       |-- .storybook/
|       |   |   |       |   |-- main.ts  # Web implementation/configuration template: main
|       |   |   |       |   `-- preview.ts  # Storybook theme/provider preview configuration
|       |   |   |       `-- src/
|       |   |   |           `-- shared/
|       |   |   |               `-- ui/
|       |   |   |                   `-- Button.stories.tsx  # Component state and interaction examples for Storybook
|       |   |   |-- project/
|       |   |   |   |-- .agents/
|       |   |   |   |   `-- skills/
|       |   |   |   |       `-- README.md  # Context-specific setup, ownership, and usage guidance
|       |   |   |   |-- .claude/
|       |   |   |   |   `-- README.md  # Context-specific setup, ownership, and usage guidance
|       |   |   |   |-- .code-review-graph/
|       |   |   |   |   |-- .gitignore  # Exclude local secrets, generated output, and caches
|       |   |   |   |   `-- README.md  # Context-specific setup, ownership, and usage guidance
|       |   |   |   |-- .codex/
|       |   |   |   |   `-- README.md  # Context-specific setup, ownership, and usage guidance
|       |   |   |   |-- .gemini/
|       |   |   |   |   `-- README.md  # Context-specific setup, ownership, and usage guidance
|       |   |   |   |-- .github/
|       |   |   |   |   |-- workflows/
|       |   |   |   |   |   `-- ci.yml  # Configuration/workflow template: ci
|       |   |   |   |   `-- dependabot.yml  # Configuration/workflow template: dependabot
|       |   |   |   |-- .planning/
|       |   |   |   |   `-- README.md  # Context-specific setup, ownership, and usage guidance
|       |   |   |   |-- .vscode/
|       |   |   |   |   `-- extensions.json  # Configuration/fixture data: extensions
|       |   |   |   |-- database/
|       |   |   |   |   |-- migrations/
|       |   |   |   |   |   |-- migration-policy.json  # Configuration/fixture data: migration policy
|       |   |   |   |   |   `-- README.md  # Context-specific setup, ownership, and usage guidance
|       |   |   |   |   |-- seed/
|       |   |   |   |   |   `-- README.md  # Context-specific setup, ownership, and usage guidance
|       |   |   |   |   `-- README.md  # Context-specific setup, ownership, and usage guidance
|       |   |   |   |-- docker/
|       |   |   |   |   |-- entrypoint.sh  # Executable helper template: entrypoint
|       |   |   |   |   `-- nginx.conf.template  # Container/deployment template: nginx conf template
|       |   |   |   |-- docs/
|       |   |   |   |   |-- 01-product/
|       |   |   |   |   |   `-- PRD.md  # Product documentation template: PRD
|       |   |   |   |   |-- 02-application-design/
|       |   |   |   |   |   |-- feature-specs/
|       |   |   |   |   |   |   `-- README.md  # Product documentation template: README
|       |   |   |   |   |   `-- application-design.md  # Product documentation template: application design
|       |   |   |   |   |-- 03-architecture/
|       |   |   |   |   |   |-- 01-what-this-app-is.md  # Product documentation template: 01 what this app is
|       |   |   |   |   |   |-- 02-system-design.md  # Product documentation template: 02 system design
|       |   |   |   |   |   |-- 03-the-big-picture.md  # Product documentation template: 03 the big picture
|       |   |   |   |   |   |-- 04-startup-and-boot.md  # Product documentation template: 04 startup and boot
|       |   |   |   |   |   |-- 05-routing-and-navigation.md  # Product documentation template: 05 routing and navigation
|       |   |   |   |   |   |-- 06-authentication-and-access.md  # Product documentation template: 06 authentication and access
|       |   |   |   |   |   |-- 07-data-flow.md  # Product documentation template: 07 data flow
|       |   |   |   |   |   |-- 08-state-management.md  # Product documentation template: 08 state management
|       |   |   |   |   |   |-- 09-feature-anatomy.md  # Product documentation template: 09 feature anatomy
|       |   |   |   |   |   |-- 10-data-model.md  # Product documentation template: 10 data model
|       |   |   |   |   |   |-- 11-design-system-and-ui.md  # Product documentation template: 11 design system and ui
|       |   |   |   |   |   |-- 12-testing-and-quality.md  # Product documentation template: 12 testing and quality
|       |   |   |   |   |   |-- 13-build-and-deploy.md  # Product documentation template: 13 build and deploy
|       |   |   |   |   |   |-- 14-your-first-change.md  # Product documentation template: 14 your first change
|       |   |   |   |   |   |-- 15-glossary.md  # Product documentation template: 15 glossary
|       |   |   |   |   |   |-- 16-code-review-protocol.md  # Product documentation template: 16 code review protocol
|       |   |   |   |   |   |-- context-tooling.md  # Product documentation template: context tooling
|       |   |   |   |   |   `-- README.md  # Product documentation template: README
|       |   |   |   |   |-- 04-decisions/
|       |   |   |   |   |   `-- README.md  # Product documentation template: README
|       |   |   |   |   |-- 05-security/
|       |   |   |   |   |   `-- README.md  # Product documentation template: README
|       |   |   |   |   |-- 06-api-design/
|       |   |   |   |   |   |-- openapi/
|       |   |   |   |   |   |   |-- generated/
|       |   |   |   |   |   |   |   `-- .gitattributes  # Text and generated artifact handling template
|       |   |   |   |   |   |   `-- README.md  # Product documentation template: README
|       |   |   |   |   |   |-- tooling/
|       |   |   |   |   |   |   |-- __tests__/
|       |   |   |   |   |   |   |   `-- contracts.node-test.mjs  # Behavior/regression fixture: contracts node test mjs
|       |   |   |   |   |   |   |-- contracts.mjs  # Product documentation template: contracts
|       |   |   |   |   |   |   |-- package-lock.json  # Product documentation template: package lock
|       |   |   |   |   |   |   `-- package.json  # Product documentation template: package
|       |   |   |   |   |   `-- api-design.md  # Product documentation template: api design
|       |   |   |   |   |-- 07-database-design/
|       |   |   |   |   |   `-- database-design.md  # Product documentation template: database design
|       |   |   |   |   |-- 08-design-system/
|       |   |   |   |   |   |-- accessibility.md  # Product documentation template: accessibility
|       |   |   |   |   |   |-- components.md  # Product documentation template: components
|       |   |   |   |   |   |-- governance.md  # Product documentation template: governance
|       |   |   |   |   |   |-- README.md  # Product documentation template: README
|       |   |   |   |   |   |-- templates.md  # Product documentation template: templates
|       |   |   |   |   |   `-- tokens.md  # Product documentation template: tokens
|       |   |   |   |   |-- 09-delivery-plans/
|       |   |   |   |   |   |-- implementation-plans/
|       |   |   |   |   |   |   `-- README.md  # Product documentation template: README
|       |   |   |   |   |   `-- README.md  # Product documentation template: README
|       |   |   |   |   |-- 10-testing/
|       |   |   |   |   |   `-- README.md  # Product documentation template: README
|       |   |   |   |   |-- 11-code-reviews/
|       |   |   |   |   |   `-- README.md  # Product documentation template: README
|       |   |   |   |   |-- 12-deployment/
|       |   |   |   |   |   `-- runbook.md  # Product documentation template: runbook
|       |   |   |   |   |-- 13-traceability/
|       |   |   |   |   |   |-- README.md  # Product documentation template: README
|       |   |   |   |   |   `-- traceability.json  # Product documentation template: traceability
|       |   |   |   |   |-- API.md  # Product documentation template: API
|       |   |   |   |   |-- ARCHITECTURE.md  # Product documentation template: ARCHITECTURE
|       |   |   |   |   |-- CODE_STYLE.md  # Product documentation template: CODE STYLE
|       |   |   |   |   |-- DATABASE.md  # Product documentation template: DATABASE
|       |   |   |   |   |-- DESIGN_SYSTEM.md  # Product documentation template: DESIGN SYSTEM
|       |   |   |   |   |-- PRD.md  # Product documentation template: PRD
|       |   |   |   |   |-- README.md  # Product documentation template: README
|       |   |   |   |   |-- SDLC-Workflow.md  # Product documentation template: SDLC Workflow
|       |   |   |   |   |-- SECURITY.md  # Product documentation template: SECURITY
|       |   |   |   |   |-- TESTING.md  # Product documentation template: TESTING
|       |   |   |   |   `-- UX_FLOWS.md  # Product documentation template: UX FLOWS
|       |   |   |   |-- explanations/
|       |   |   |   |   `-- README.md  # Context-specific setup, ownership, and usage guidance
|       |   |   |   |-- graphify-out/
|       |   |   |   |   |-- .gitignore  # Exclude local secrets, generated output, and caches
|       |   |   |   |   `-- README.md  # Context-specific setup, ownership, and usage guidance
|       |   |   |   |-- llmwiki/
|       |   |   |   |   |-- architecture.md  # Procedure/reference template: architecture
|       |   |   |   |   |-- conventions.md  # Procedure/reference template: conventions
|       |   |   |   |   |-- deployment.md  # Procedure/reference template: deployment
|       |   |   |   |   `-- index.md  # Procedure/reference template: index
|       |   |   |   |-- media/
|       |   |   |   |   `-- README.md  # Context-specific setup, ownership, and usage guidance
|       |   |   |   |-- postman/
|       |   |   |   |   `-- README.md  # Context-specific setup, ownership, and usage guidance
|       |   |   |   |-- public/
|       |   |   |   |   `-- favicon.svg  # Vector asset template: favicon
|       |   |   |   |-- scripts/
|       |   |   |   |   |-- __tests__/
|       |   |   |   |   |   `-- agile-workflows.node-test.mjs  # Behavior/regression fixture: agile workflows node test mjs
|       |   |   |   |   |-- agent-rules.mjs  # Executable helper template: agent rules
|       |   |   |   |   |-- check-structure.mjs  # Executable helper template: check structure
|       |   |   |   |   |-- check-tokens.mjs  # Executable helper template: check tokens
|       |   |   |   |   |-- context.mjs  # Executable helper template: context
|       |   |   |   |   |-- migrations.mjs  # Executable helper template: migrations
|       |   |   |   |   `-- traceability.mjs  # Executable helper template: traceability
|       |   |   |   |-- src/
|       |   |   |   |   |-- assets/
|       |   |   |   |   |   `-- fonts/
|       |   |   |   |   |       `-- README.md  # Context-specific setup, ownership, and usage guidance
|       |   |   |   |   |-- shared/
|       |   |   |   |   |   |-- hooks/
|       |   |   |   |   |   |   |-- README.md  # Context-specific setup, ownership, and usage guidance
|       |   |   |   |   |   |   `-- useReducedMotion.ts  # Web implementation/configuration template: useReducedMotion
|       |   |   |   |   |   |-- lib/
|       |   |   |   |   |   |   `-- README.md  # Context-specific setup, ownership, and usage guidance
|       |   |   |   |   |   `-- mock/
|       |   |   |   |   |       |-- db/
|       |   |   |   |   |       |   `-- README.md  # Context-specific setup, ownership, and usage guidance
|       |   |   |   |   |       |-- handlers/
|       |   |   |   |   |       |   |-- index.ts  # Web implementation/configuration template: index
|       |   |   |   |   |       |   `-- README.md  # Context-specific setup, ownership, and usage guidance
|       |   |   |   |   |       |-- browser.ts  # Web implementation/configuration template: browser
|       |   |   |   |   |       |-- README.md  # Context-specific setup, ownership, and usage guidance
|       |   |   |   |   |       `-- server.ts  # Web implementation/configuration template: server
|       |   |   |   |   `-- vite-env.d.ts  # Web implementation/configuration template: vite env d
|       |   |   |   |-- .deploy.env.example  # Sanitized configuration example; never store live secrets
|       |   |   |   |-- .dockerignore  # Exclude local secrets, generated output, and caches
|       |   |   |   |-- .editorconfig  # Consistent generated project editor settings
|       |   |   |   |-- .env.example  # Sanitized configuration example; never store live secrets
|       |   |   |   |-- .gitattributes  # Text and generated artifact handling template
|       |   |   |   |-- .gitignore  # Exclude local secrets, generated output, and caches
|       |   |   |   |-- .mcp.example.json  # Configuration/fixture data: mcp example
|       |   |   |   |-- .npmrc  # Owned scaffold resource: npmrc
|       |   |   |   |-- .nvmrc  # Owned scaffold resource: nvmrc
|       |   |   |   |-- .prettierignore  # Owned scaffold resource: prettierignore
|       |   |   |   |-- .prettierrc.json  # Configuration/fixture data: prettierrc
|       |   |   |   |-- AGENTS.md  # Generated project rules; align managed global/local sections
|       |   |   |   |-- CLAUDE.md  # Claude instruction template; retain AGENTS redirect
|       |   |   |   |-- CODEX.md  # Codex compatibility template; retain AGENTS redirect
|       |   |   |   |-- GEMINI.md  # Gemini instruction template; retain AGENTS redirect
|       |   |   |   `-- README.md  # Context-specific setup, ownership, and usage guidance
|       |   |   |-- public/
|       |   |   |   |-- config.js  # Web implementation/configuration template: config
|       |   |   |   `-- config.local.example.js  # Web implementation/configuration template: config local example
|       |   |   |-- shared/
|       |   |   |   |-- api/
|       |   |   |   |   |-- api-error.ts  # Shared typed transport error mapping template
|       |   |   |   |   |-- auth-interceptor.test.ts  # Behavior/regression fixture: auth interceptor
|       |   |   |   |   |-- auth-interceptor.ts  # Authentication header and refresh coordination template
|       |   |   |   |   |-- base-api.service.ts  # Web implementation/configuration template: base api service
|       |   |   |   |   |-- http-client.ts  # Configured Axios transport boundary template
|       |   |   |   |   |-- query-keys.ts  # Response-scoped query key conventions template
|       |   |   |   |   `-- retry-interceptor.ts  # Bounded contract-safe transport retry template
|       |   |   |   |-- config/
|       |   |   |   |   `-- env.ts  # Web implementation/configuration template: env
|       |   |   |   |-- i18n/
|       |   |   |   |   |-- locales/
|       |   |   |   |   |   `-- en.json  # Configuration/fixture data: en
|       |   |   |   |   |-- i18n.ts  # Web implementation/configuration template: i18n
|       |   |   |   |   `-- i18next.d.ts  # Web implementation/configuration template: i18next d
|       |   |   |   |-- navigation/
|       |   |   |   |   `-- routes.ts  # Web implementation/configuration template: routes
|       |   |   |   |-- storage/
|       |   |   |   |   |-- key-value-store.ts  # Web implementation/configuration template: key value store
|       |   |   |   |   |-- local-storage-store.ts  # Web implementation/configuration template: local storage store
|       |   |   |   |   |-- memory-store.ts  # Web implementation/configuration template: memory store
|       |   |   |   |   |-- storage-keys.ts  # Centralized browser storage key names template
|       |   |   |   |   `-- token-store.ts  # Web implementation/configuration template: token store
|       |   |   |   |-- store/
|       |   |   |   |   |-- auth-store.ts  # Client identity state and cleanup template
|       |   |   |   |   `-- ui-store.ts  # Web implementation/configuration template: ui store
|       |   |   |   `-- ui/
|       |   |   |       |-- Button.tsx  # Web implementation/configuration template: Button
|       |   |   |       |-- cn.test.ts  # Behavior/regression fixture: cn
|       |   |   |       |-- cn.ts  # Token-aware class composition and merge helper
|       |   |   |       |-- EmptyState.tsx  # Web implementation/configuration template: EmptyState
|       |   |   |       |-- ErrorState.tsx  # Web implementation/configuration template: ErrorState
|       |   |   |       |-- ErrorView.tsx  # Web implementation/configuration template: ErrorView
|       |   |   |       |-- PermissionGate.test.tsx  # Behavior/regression fixture: PermissionGate
|       |   |   |       |-- PermissionGate.tsx  # Web implementation/configuration template: PermissionGate
|       |   |   |       |-- Skeleton.tsx  # Web implementation/configuration template: Skeleton
|       |   |   |       `-- Spinner.tsx  # Web implementation/configuration template: Spinner
|       |   |   |-- styles/
|       |   |   |   `-- tokens.css  # Styles and semantic token template: tokens
|       |   |   |-- docker-nginx.conf  # Static routes and API reverse proxy template
|       |   |   |-- Dockerfile  # Web image build and static server template
|       |   |   |-- eslint.config.js  # Lint and feature-boundary enforcement template
|       |   |   |-- index.html  # Browser document and application mount template
|       |   |   |-- main.tsx  # Browser application bootstrap template
|       |   |   |-- package.deps.verified.json  # Source dependency baseline; reverify selected combinations
|       |   |   |-- package.scripts.snippet.json  # Product verification and development script template
|       |   |   |-- project-tree.md  # Procedure/reference template: project tree
|       |   |   |-- router-migration-example.tsx  # Web implementation/configuration template: router migration example
|       |   |   |-- tsconfig.app.json  # Configuration/fixture data: tsconfig app
|       |   |   |-- tsconfig.json  # Configuration/fixture data: tsconfig
|       |   |   |-- tsconfig.node.json  # Configuration/fixture data: tsconfig node
|       |   |   |-- vite.config.ts  # Vite development and build configuration template
|       |   |   `-- vitest.setup.ts  # Web implementation/configuration template: vitest setup
|       |   `-- SKILL.md  # Scaffold or adopt the selected React profile
|       |-- react-ship/
|       |   |-- scripts/
|       |   |   |-- deploy-web.ps1  # Executable helper template: deploy web
|       |   |   |-- deploy-web.sh  # Executable helper template: deploy web
|       |   |   `-- ship.sh  # Executable helper template: ship
|       |   |-- templates/
|       |   |   |-- .deploy.env.example  # Sanitized configuration example; never store live secrets
|       |   |   |-- config.js.template  # Owned scaffold resource: config js template
|       |   |   |-- Dockerfile.nextjs  # Container/deployment template: Dockerfile nextjs
|       |   |   |-- Dockerfile.vite  # Container/deployment template: Dockerfile vite
|       |   |   |-- entrypoint.sh  # Executable helper template: entrypoint
|       |   |   `-- nginx.conf.template  # Owned scaffold resource: nginx conf template
|       |   `-- SKILL.md  # Build and deliver the accepted web artifact
|       |-- react-slice/
|       |   |-- templates/
|       |   |   |-- api-contract.md  # Procedure/reference template: api contract
|       |   |   |-- product-tag-dto.types.ts  # Web implementation/configuration template: product tag dto types
|       |   |   |-- product-tags.api.ts  # Web implementation/configuration template: product tags api
|       |   |   |-- product-tags.queries.ts  # Web implementation/configuration template: product tags queries
|       |   |   |-- product-tags.transformers.ts  # Web implementation/configuration template: product tags transformers
|       |   |   `-- ProductTagsPanel.tsx  # Web implementation/configuration template: ProductTagsPanel
|       |   `-- SKILL.md  # Implement an integrated React feature slice
|       `-- react-verify/
|           |-- scripts/
|           |   `-- gate.ps1  # Run React checks; repair skipped-check false passes
|           `-- SKILL.md  # Run affected React verification and report evidence
|-- schema-architect/
|   |-- .claude-plugin/
|   |   `-- plugin.json  # Plugin identity, version, and discovery metadata
|   `-- skills/
|       |-- plsql-conventions/
|       |   |-- PLSQL-CONVENTIONS.md  # Procedure/reference template: PLSQL CONVENTIONS
|       |   `-- SKILL.md  # Implement owned PL/SQL transaction and package conventions
|       |-- schema-audit/
|       |   |-- scripts/
|       |   |   |-- audit-conventions.sql  # Check applicable database naming and audit conventions
|       |   |   |-- audit-invalid.sql  # Report invalid database objects
|       |   |   |-- audit-lookups.sql  # Check lookup metadata and consistency
|       |   |   `-- audit-sequences.sql  # Check sequence conventions and ownership
|       |   `-- SKILL.md  # Check schema conventions, validity, and invariants
|       |-- schema-document/
|       |   |-- templates/
|       |   |   |-- document-skeleton.md  # Procedure/reference template: document skeleton
|       |   |   `-- table-catalog-entry.md  # Procedure/reference template: table catalog entry
|       |   |-- SCHEMA-DOCUMENT.md  # Procedure/reference template: SCHEMA DOCUMENT
|       |   `-- SKILL.md  # Document schema decisions, keys, and lifecycle
|       |-- schema-emit/
|       |   |-- templates/
|       |   |   |-- business-table.sql  # Business entity DDL template
|       |   |   |-- junction-table.sql  # Relationship table DDL template
|       |   |   `-- lookup-seed.sql  # Owned lookup seed template
|       |   `-- SKILL.md  # Generate schema DDL from the approved model
|       |-- schema-model/
|       |   `-- SKILL.md  # Model entities, ownership, and data invariants
|       `-- schema-promote/
|           |-- templates/
|           |   |-- promote-source-to-target.sql  # Schema/data promotion procedure template
|           |   |-- rollback-backfill-before-image.sql  # Backfill recovery using a recorded before-image
|           |   |-- rollback-drop-snapshot.sql  # Snapshot-based recovery template requiring review
|           |   `-- schema-version-table.sql  # Applied migration/version tracking table template
|           `-- SKILL.md  # Promote versioned data/schema changes and recovery
|-- sdlc-core/
|   |-- .claude-plugin/
|   |   `-- plugin.json  # Plugin identity, version, and discovery metadata
|   |-- agents/
|   |   |-- sdlc-developer.md  # Implementation responsibility and authorized changes
|   |   |-- sdlc-documentation.md  # ADD: Document impact, updates, coherence, and reader checks
|   |   |-- sdlc-plan.md  # Planning scope, dependencies, and readiness
|   |   |-- sdlc-review.md  # Independent review responsibility and findings
|   |   `-- sdlc-verify.md  # Verification responsibility and honest results
|   |-- commands/
|   |   `-- sdlc-task.md  # Route a task through the selected lifecycle
|   `-- skills/
|       |-- arbitration/
|       |   `-- SKILL.md  # Resolve consequential choices and record decisions
|       |-- code-review/
|       |   `-- SKILL.md  # ADD: Run scoped six-layer review and re-review fixes
|       |-- dependency-audit/
|       |   |-- scripts/
|       |   |   `-- dependency-audit.ps1  # Run dependency audit with owned exceptions
|       |   |-- templates/
|       |   |   |-- audit-allowlist.json  # Owned dependency exception template
|       |   |   `-- scheduled-audit.yml  # Scheduled dependency review workflow template
|       |   `-- SKILL.md  # Review dependency findings and owned exceptions
|       |-- design-brainstorm/
|       |   `-- SKILL.md  # ADD: Explore page alternatives and promote selected directions
|       |-- design-system/
|       |   `-- SKILL.md  # ADD: Own shared design contracts and platform mappings
|       |-- doc-coherence/
|       |   |-- scripts/
|       |   |   `-- check-coherence.ps1  # Check traceability and document coherence
|       |   |-- templates/
|       |   |   `-- traceability.schema.json  # Validation schema: traceability
|       |   `-- SKILL.md  # Check source-to-document traceability and propagation
|       |-- evidence-contract/
|       |   `-- SKILL.md  # Define honest check results and evidence identity
|       |-- explain-concept/
|       |   `-- SKILL.md  # ADD: Select concise text, comparisons, diagrams, or interactive explanations
|       |-- maintain/
|       |   `-- SKILL.md  # ADD: Run owned maintenance, incident, and retirement work
|       |-- output-contracts/
|       |   `-- SKILL.md  # Define consistent delivery artifacts and result formats
|       |-- performance-review/
|       |   `-- SKILL.md  # ADD: Measure product budgets and investigate bottlenecks
|       |-- secret-scan/
|       |   |-- scripts/
|       |   |   `-- scan-secrets.ps1  # Run the scoped secret scan
|       |   `-- SKILL.md  # Scan scoped content for exposed secrets
|       |-- security-review/
|       |   `-- SKILL.md  # ADD: Review threats, controls, and direct denial evidence
|       |-- stack-decide/
|       |   `-- SKILL.md  # ADD: Prove platform capability and select profiles
|       |-- systematic-debugging/
|       |   `-- SKILL.md  # ADD: Reproduce failures, isolate causes, and verify fixes
|       |-- ui-ux-mobile/
|       |   `-- SKILL.md  # Design native mobile journeys and interaction
|       |-- ui-ux-review/
|       |   `-- SKILL.md  # Review interface states, usability, and accessibility
|       |-- ui-ux-web/
|       |   `-- SKILL.md  # Design web journeys and platform interaction
|       |-- vendoring-freshness/
|       |   `-- SKILL.md  # Review retained upstream changes and provenance
|       `-- walkthrough/
|           `-- SKILL.md  # Produce task acceptance and delivery evidence
|-- registry.json  # ADD: Skill ownership, tags, phases, scope, dependencies, and status
`-- source-manifest.json  # ADD: Retained source paths, origin, hashes, and mapping
```

#### Adoption checks

- Reconcile the inventory against the source manifest before moving files; preserve every public skill name.
- Repair false-pass gates and align generated assistant entries with local AGENTS.md redirects.
- Adapt ORDS templates to emit one complete module file and one outer deployment block.
- Verify Flutter BLoC fixtures, package combinations, and the native toolchain. The Provider learning fixture is outside active adoption scope.
- Validate relative resources after export; record accepted upstream paths, hashes, notices, and runtime dependencies.
- Regenerate this inventory from actual release content when catalog tooling exists; never treat this snapshot as executable verification.
- Preserve TimeCapture document structures and legacy MD.050 compatibility; verify every new document writer before advertising it.

## 3. Rules, profiles, and reproducible adoption

**Composition:** identical global block -> universal outcomes -> selected platform/stack -> Nalsoft conventions -> project choices and recorded exceptions.
The global block includes the requested advisor and context protocol. Project sections contain only local facts, choices, and exceptions.
Composition cannot override host instruction hierarchy or permissions; exceptions cannot silently weaken required controls.
Rules have stable IDs, applicability, required/configurable/advisory status, rationale, source, and an executable or review enforcer.
Always-loaded instructions stay compact; detailed standards load only when relevant. About 150 lines is a guide, not proof of correctness.

| Planned command | Purpose |
|---|---|
| `dev-brain setup` | Machine-install entry; defaults to all registered routes and preserves preview, conflict, and recovery behavior. |
| `dev-brain update` | Update the current project from the linked checkout; preserve the existing project selection and edits. |
| `dev-brain check` | Read-only shortcut for `sync --check` in the current project. |
| `dev-brain hosts` | List supported host IDs and their machine/project routes without installing anything. |
| `dev-brain install` | Preview/install a pinned revision into selected machine hosts; replace competing timestamp-based rule sync. |
| `dev-brain doctor` | Check prerequisites, paths, installed revision, discovery, resources, and profile isolation. |
| `dev-brain init` | Install automatic task routing and all supported project skills; optional profiles retain fixed-stack adoption. |
| `dev-brain sync` | Check drift or update to an explicit revision; preserve authored sections and stop on conflicts. |
| `dev-brain catalog` | Show applicable skills, package baselines, and generated catalog views. |

`init` and `sync` do not change machine configuration. Updates are one-way from the selected source.
All writers validate resolved paths, protect user edits, support repeated execution, and report interrupted-run recovery.
Use modular Node tooling; choose dependencies for correctness and maintenance value rather than an arbitrary line limit.

### Clone setup and lifecycle commands

The five-person team clones the repository, reviews its source, and selects a shared reviewed tag or commit.
Run `npm ci` and `npm link` from that checkout to enable the short `dev-brain` command from any folder.
Resolve the CLI entry through filesystem links so linked invocations execute the same entry point as direct Node calls.
`setup` defaults to all registered machine routes. `init` defaults to automatic task routing across all supported stacks and project hosts.
Automatic routing installs the complete skill catalog and scoped rule references; it does not infer or accept identity, offline-write, hosting, or organization contracts.
The assistant reads the request, repository evidence, and recorded decisions, then loads only applicable guidance. Missing consequential decisions remain unresolved.
Explicit `--profile` retains the existing strict profile and choice workflow. Existing pins retain their routing mode during init and sync.
Record routing mode in both configuration and lock. Checks detect changes to routing mode. Preserve foreign files and keep previews read-only.
Stage directory replacements outside skill discovery roots. On first project initialization, complete exact partial exports through exclusive file creation with per-file recovery metadata.
Publish each skill entry point after its resources. Recovery preserves preexisting files, independent additions, and later edits.
`update` uses the linked checkout unless `--to` selects another revision. Automatic routing is assistant instruction behavior, not guaranteed host enforcement.
All writes preview first and require `--apply`; the existing journal, conflict, pin, and recovery rules remain authoritative.
Fetch and review upstream changes before switching revisions. Preserve local edits; never reset or overwrite them to upgrade.
After changing revisions, run `npm ci`, refresh selected assistant hosts through `setup`, and update each product separately.
Keep the source commit, content hash, and dirty flag in locks and installation caches. Product pins change only through explicit upgrades.
Publish reviewed tags and release notes through the existing release flow. Test lifecycle commands with isolated homes and product directories.

| Product file | Contents |
|---|---|
| `brain.json` | Profile, backend, identity/hosting choices, selected plugins, local exceptions with owner/review point. No credentials. |
| `brain.lock.json` | Exact brain commit, selected component hashes, package baseline versions, and generator version. |
| `.brain/snapshot/` | Tracked minimal pinned content required for offline checks or project-local exports. |
| `.brain/evidence/` | Ignored per-run results; publish relevant evidence as CI artifacts. |
| `AGENTS.md` | Generated shared block plus project-owned facts and commands. |
| `CLAUDE.md`, `CODEX.md`, `GEMINI.md`, `.github/copilot-instructions.md` | Thin local `AGENTS.md` redirects; selected skills exported through validated adapters. |
| `package-lock.json` / `pubspec.lock` | Application dependency resolution, separate from the brain lock. |

Cache machine packages by immutable revision. If a host cannot select the required cache, use a project-local export or report unsupported isolation.
Verify discovery and resource access with deterministic checks and host fixtures; do not rely only on an agent claiming it loaded instructions.
Offline checks compare generated content with the locked snapshot; a matching editable hash alone does not prove source provenance.
Publish semantic releases, migration notes, a support window, and a recovery path to the previous bundle.

### One policy source across assistants

`rules/global.md` is the authored common source. Render it verbatim between `brain:global` markers in every adopted `AGENTS.md`.
Render selected rule links inside a separate `brain:profiles` block; preserve the project-owned section byte for byte.
Global blocks match across projects pinned to the same revision. Upgrades deliberately change that revision; timestamps never select authority.
`init` adopts existing local rules through a reviewed diff. `sync` stops on edited managed blocks; never overwrite them silently.

| Assistant | Project entry and behavior |
|---|---|
| Claude Code | `CLAUDE.md` imports `@AGENTS.md`. |
| Codex | Reads `AGENTS.md` natively. `CODEX.md` is a compatibility pointer, not a default discovery filename. |
| Gemini | `GEMINI.md` imports `@./AGENTS.md` in Gemini CLI and includes a read directive. Verify Antigravity/IDE behavior separately. |
| GitHub Copilot | `.github/copilot-instructions.md` directs reading `../AGENTS.md`; verify each selected CLI, IDE, cloud, or review surface. |

A Markdown reference does not prove automatic loading. Unsupported redirect resolution blocks the claimed host capability until resolved explicitly.
`doctor` checks filenames, relative targets, stale competing files, profile isolation, truncation, and actual instruction discovery on supported host versions.
Keep wrappers free of copied rule bodies. Conditional path rules must point to owned rules without introducing a second policy authority.
See [Codex discovery](https://learn.chatgpt.com/docs/agent-configuration/agents-md), [Claude imports](https://code.claude.com/docs/en/memory), [Gemini context](https://geminicli.com/docs/cli/gemini-md/), and [Copilot support](https://docs.github.com/en/copilot/reference/custom-instructions-support).

## 4. Platform and package standards

### Platform decision

Record supported users/devices, browser/OS versions, distribution, native features, offline journeys, local data, background timing, SEO, accessibility, budgets, and backend constraints.

| Required product behavior | Initial choice |
|---|---|
| Browser workspace | React SPA. |
| Browser and ordinary phone workflows; browser requirements pass | Responsive React PWA when installation/offline behavior is needed. |
| Required mobile capability fails browser validation | Flutter mobile candidate; prove its required native behavior. |
| Native mobile workflow plus a distinct desktop console | Flutter plus React over a versioned shared API. |
| Public/search-led or server-rendered product | Conditional Next.js profile. |
| Similar app-like UI across mobile/browser | Flutter web can be evaluated through a separate capability spike. |

Cache size alone never selects Flutter. Native apps do not guarantee push, arbitrary background execution, or survival of every device failure.
Test realistic data on the weakest supported targets: disconnect, terminate, restart, upgrade, switch accounts, reconnect, and recover.
Verify pending writes, duplicate prevention, conflicts, storage failures, and synchronization timing; record a platform ADR with requirement IDs.
Browser persistence and background support vary; verify actual targets against [WebKit storage policy](https://webkit.org/blog/14403/updates-to-storage-policy/) and [Apple background constraints](https://developer.apple.com/documentation/backgroundtasks/choosing-background-strategies-for-your-app.md).

### Package defaults

These are selected design defaults, not yet integration-verified package combinations. Install conditional capabilities only when required.

| Responsibility | React SPA/PWA | Flutter |
|---|---|---|
| Foundation | React, strict TypeScript, Vite, compatible supported Node LTS. | Flutter/Dart with a pinned compatible SDK and native toolchain. |
| Routing | React Router; select one routing mode. | GoRouter; verify deep links and restoration. |
| Local state | React `useState`/`useReducer`. | Appropriate local widget state. |
| Shared application state | Zustand for shared client-only state. | BLoC through `flutter_bloc`; Cubit for straightforward features, Bloc for event-driven workflows. |
| Server data | TanStack Query owns freshness, mutations, query keys, invalidation. | Repositories own remote/local data and refresh; selected state owners expose results. |
| HTTP client | Axios behind a shared API boundary; fetch-only exception when justified. | Dio behind a shared API boundary. |
| Forms/validation | React Hook Form + Zod + `@hookform/resolvers`. | Flutter Form/TextFormField + pure reusable domain validators. |
| Models/contracts | `openapi-typescript`; runtime validation at relevant untrusted boundaries. | `json_serializable` where useful; native immutable/sealed types, Freezed when generation benefits justify it. |
| UI and styles | Existing accessible primitives, Tailwind semantic tokens, `clsx`/`tailwind-merge` where used. | Existing theme tokens, semantic widgets, adaptive layouts, platform conventions. |
| Localization | `i18next`/`react-i18next` when needed; suitable `Intl` formatting. | Flutter localization tooling and `intl`; explicit business date/time contracts. |
| Offline storage | PWA: candidate Dexie/IndexedDB with an explicit durable outbox. | New relational requirements: candidate Drift. Preserve existing Hive until a tested migration is justified. |
| Worker/cache | PWA: `vite-plugin-pwa` + Workbox, explicit update/cache categories. | Define cache/outbox policies in repositories; add platform scheduling only when required. |
| Preferences/credentials | Identity-profile-specific storage; disposable preferences separate from credentials. | `shared_preferences` for noncritical settings; `flutter_secure_storage` for suitable sensitive credentials. |
| Native identity | Not applicable to browser transport. | `flutter_appauth` only for the selected compatible OAuth/OIDC flow; preserve current auth during adoption. |
| Dependency injection | Explicit composition and React context for scoped dependencies. | Constructor injection with `RepositoryProvider`/`BlocProvider`; retain `get_it` where adopted. |
| Optional capabilities | Add grid/chart/editor/file packages only after accessibility, size, license, and workload review. | Add notifications, camera/scanning, files, sharing, and scheduling plugins only for demonstrated requirements. |
| Testing | Vitest + Testing Library + MSW; Playwright for critical browser journeys and applicable axe checks. | `flutter_test`, integration tests, service/repository fakes; `bloc_test` for the Cubit/Bloc profile. |
| Quality | ESLint, strict types, boundary rules, meaningful component/browser checks. | Analyzer, formatting, profile-specific lints and boundary checks; owned adoption exceptions. |
| Monitoring | One chosen reporter; Sentry is a candidate with privacy/cost review. | Retain Crashlytics and verify release symbol upload and a real crash report. |

The former Provider application was a learning fixture. Its adoption support is retired; BLoC/Cubit is the active Flutter selection.
The BLoC framework supports both Cubit and Bloc; this remains one framework choice, not two competing state-management stacks.
Use Cubit for straightforward loading, forms, and preferences; use Bloc when explicit events, transition traceability, or event-processing policies matter.
Keep transient widget interaction local and API/storage access in repositories.
For asynchronous events, specify and test the intended processing policy; use `bloc_concurrency` transformers where appropriate.
See [Bloc/Cubit tradeoffs](https://bloclibrary.dev/bloc-concepts/#cubit-vs-bloc) and [event transformers](https://pub.dev/packages/bloc_concurrency).
[TanStack Query](https://tanstack.com/query/latest/docs/framework/react/overview) and HTTP clients own different responsibilities.
[Form resolvers](https://github.com/react-hook-form/resolvers) connect form/schema validation; decoding and generated types do not establish business authorization.
[Drift](https://drift.simonbinder.eu/) is a candidate for relational local data; [shared_preferences](https://pub.dev/packages/shared_preferences) is unsuitable for critical pending records.

**Next.js overrides:** App Router owns routing; framework server data mechanisms come first; add a client cache only when needed.
Isolate user-specific state across server requests. Test rendering, hydration, and cache isolation.
Use the selected server runtime or compatible static export; do not assume every server feature works in a static build.
Require explicit static/Node profile branches, scripts and fixtures within `react-sdlc`; use the audit's complete Next.js requirements.
Preserve the reference site's useful SEO and reduced-motion mechanisms while correcting mode/runtime assumptions and missing verification.
See [Next.js deployment options](https://nextjs.org/docs/app/getting-started/deploying).

Flutter adoption also resolves competing Gradle files and environment flavors/app IDs.
Release builds must fail without valid release signing; verify the host and vendored package boundaries.
Flutter uses the same document families and structural contracts as React, with native lifecycle, storage, signing, device, store and patch content.
Close the audited credential-storage, SDK pinning, CI, documentation, and device/integration gaps before declaring that profile supported.

| Oracle/ORDS responsibility | Selected approach |
|---|---|
| Agent database access | MCP Toolbox for Databases is primary for Claude Code, Codex, Antigravity, and other configured MCP clients. |
| HTTP transport | Thin ORDS handlers; correct status/content type and shared error contract. |
| ORDS deployment | One complete `database/ords/<module-name>.sql` per actual ORDS module, with all definitions in one outer anonymous block. |
| Domain/state integrity | PL/SQL packages, explicit transactions, invariants, authorization, concurrency, idempotency, and audit. |
| Validation | Bound parameters, domain validation, database constraints, and direct denial/failure tests. |
| Contracts | OpenAPI, Redocly CLI, generated client types/collections from the canonical contract. |
| Scripts/migrations | Versioned SQL through a product-selected executor with verified capabilities; SQLcl is a conditional fallback. Compile and migration checks require a configured test environment. |
| Database tests | Candidate utPLSQL plus actual HTTP contract tests. Inventory checks alone do not prove database behavior. |
| Additional services | Add a separate BFF/backend profile only when required; React does not require a Node backend or ORM. |

Use the configured Toolbox MCP tools for queries and schema inspection. Check each tool's permissions before execution.
A SELECT-only tool cannot apply DDL/DML, compile packages, or deploy ORDS modules. Write versioned SQL for the approved execution route.
Record Toolbox versions, toolsets, target schemas, and per-host discovery evidence; configuration alone does not establish verified support.

Object prefixes, audit columns, soft deletion, IDCS mappings, and MD.050/060/070 conventions remain scoped to applicable Nalsoft profiles.
Handler source strings retain their own runtime blocks. Keep DDL, migrations, shared security bootstrap, and seeds separate from module metadata.
Never replace a module with a partial endpoint set; validate the complete inventory after repeated deployment.
One outer block does not prove atomic deployment. Verify metadata transaction behavior against the installed ORDS version.

### Implementation standards

These authored standards define the detailed boundaries and review obligations; they are policy, not competing plans.

| Standard | Required coverage |
|---|---|
| [React](rules/stack/react.md) | Feature structure, hooks/effects, DTO/model adapters, query/client/form/URL state, transport, invalidation, PWA, UI, performance. |
| [Flutter](rules/stack/flutter.md) | Feature layers, Cubit/Bloc, injection, Dio, models, repositories, cache/outbox, device lifecycle, performance, stores/patches. |
| [Oracle/ORDS](rules/stack/oracle-ords.md) | Schema, proven operation patterns, one file/block per module, thin handlers, transactions, locks, idempotency, audit, promotion. |
| [Identity](rules/standards/identity.md) | Browser/native profiles, gateway/session separation, tokens, cookies, CSRF, refresh races, revocation, identity isolation. |
| [Security](rules/universal/security.md) | Threats, validation, XSS/injection, limits, files/SSRF, secrets, telemetry, dependencies, CI trust, exceptions, recovery. |
| [Code review](workflow/code-review.md) | Data -> HTTP -> models/adapters -> state/cache -> UI -> access; findings, current evidence, fixes, re-review. |
| [Design](rules/standards/design.md) and [design workflow](workflow/design.md) | One design contract; separate web/mobile implementation; selected specialist sources; accessibility and rendered verification. |

Each feature records state owner, data contract, authorization, failure behavior, cache policy, concurrency policy, tests, documentation, and operational impact.
Reuse inspected mechanisms with their reasons and tests. Similar naming or copied code does not establish suitability.

| Concurrent situation | Required policy and proof |
|---|---|
| Parallel expiry or tab reload | One refresh flight, cross-tab coordination where needed, bounded replay, safe handling of ambiguous rotation. |
| Logout, account switch, or stale response | Cancel/ignore old work; identity generations prevent prior responses restoring credentials or data. |
| Search or repeated user action | Define latest-result, sequential, duplicate-drop, or independent execution; cancellation does not undo backend writes. |
| Two editors or competing transitions | Aggregate/version predicates or scoped locks, deterministic lock order, conflict response, retained user input. |
| Repeated command or lost response | Atomic idempotency receipt, request fingerprint, stable result, explicit retention and reconciliation. |
| Offline replay or integration side effect | Durable outbox, deduplication, scoped replay, conflict policy, bounded retries, manual repair when needed. |
| Shared connection or deployment | No leaked request state in pooled sessions; serialize schema/module deployment and environment activation. |

### Cross-stack contracts

- HTTPS uses a valid trusted endpoint and certificate verification; no extra generic HTTPS package is required.
- Define browser/native identity separately. Enforce operation, record, and tenant access on the server.
- Specify timeouts, cancellation, errors, refresh concurrency, redacted logging, and bounded retries with one retry owner.
- Validate at input, transport, domain, and database boundaries as applicable; test malformed, denied, conflicting, and duplicate operations.
- Separate disposable caches, sensitive credentials, and durable pending work. Query-cache persistence is not a business outbox.
- On logout, clear credentials and disposable caches; apply explicit retention/disposal and identity-isolation policy to pending records.
- Define cookie flags/scope/deletion, CSRF and exact-origin CORS, session lifetimes, token hashes/rotation/revocation, and redacted diagnostics per identity profile.
- Connectivity indicators do not prove API reachability. Handle request failures and native lifecycle restrictions directly.
- Pinning certificates is conditional and requires rotation/recovery planning. Keep normal TLS verification enabled. [TLS guidance](https://cheatsheetseries.owasp.org/cheatsheets/Transport_Layer_Security_Cheat_Sheet.html).

Each package record stores purpose, scope, feature condition, candidate/exact version, toolchain compatibility, source, cost, license metadata, owner, and review date.
Use `candidate -> verified -> deprecated -> retired`; only verified combinations are advertised as supported.
Seed versions from product manifests, then test together. Portal and Time Capture currently have differing Node/Vite/Axios declarations; avoid automatic alignment.
Measure startup, interaction, network, memory, storage, bundle/binary, and build budgets against realistic product requirements.

### Design skill selection

[Likely] Use shared design standards with separate web and Flutter procedures. A phone-sized React page remains web implementation.
Keep one primary authoring source per task; load specialist review or research guidance only for the relevant stage.

| Capability | Default selection | Optional specialist |
|---|---|---|
| Shared design contract | Owned `design-system`: users, journeys, tokens, components, states, accessibility, platform mappings. | UI UX Pro Max for discovery and searchable React/Flutter guidance. |
| Page design alternatives | `design-brainstorm` records each affected page's options and selection under `docs/02-application-design/design-brainstorm/`. | Existing selected frontend sources; reuse approved patterns where suitable. |
| New web interface | `ui-ux-web` using Anthropic Frontend Design adapted to the existing brand and product purpose. | Impeccable as an explicitly selected alternative authoring source. |
| Existing web review/polish | `ui-ux-review` using applicable Impeccable critique/audit/polish guidance. | Emil Design Engineering for specific interaction/motion issues. |
| Flutter interface | `ui-ux-mobile` plus official Flutter responsive/layout/widget-test guidance. | UI UX Pro Max Flutter references; Impeccable native audit/adapt after a profile pilot. |
| Marketing/site art direction | Existing web route and design contract. | Taste as the selected authoring source for that public site; avoid applying its page conventions to enterprise workflows. |
| Verification | Keyboard/focus, screen-reader/device checks, all relevant states, themes, text scaling, reduced motion, screenshots, measured budgets. | Storybook/widget previews and visual regression when component coverage justifies them. |

Register Impeccable as `impeccable`; keep Anthropic's `frontend-design` identity distinct.
Impeccable documents native audit/adapt, including Flutter source review. Its detector/live/edit hook remains web-only; our native integration still needs verification.
Emil's `mobile-native` skill addresses mobile web/CSS, not Flutter implementation.
Full source comparison, selection limits, and task routing live in [the design workflow](workflow/design.md).

## 5. Development workflow

Work per demonstrable slice. UX exploration, architecture, security, tests, and operational planning overlap.
Use `not started`, `in progress`, `blocked`, and `accepted` for artifacts; use explicit check results for evidence.
Missing business decisions remain owner-assigned gaps. Never invent an approved schema or API from placeholder screens.

| Stage | Main work and artifacts | Owner / exit condition |
|---|---|---|
| Intake and requirements | Understand existing behavior; agree PRD, business rules, permission cases, requirement IDs, acceptance examples. | Business owner/consultant: selected scope agreed. |
| Platform and stack | Capability spike, platform ADR, selected profiles, package conditions. | Technical owner: hard requirements demonstrated feasible. |
| Design and contracts | UX/prototype, design patterns, architecture, threats, API, schema, test scenarios. | Relevant owners: slice contracts agree and blockers are resolved. |
| Foundation or adoption | Locked brain/profile, existing architecture inventory, runnable skeleton, scripts, CI. | Developer: applicable baseline checks run honestly. |
| Implement | Plan within authorized scope; implement API/data/client vertical slice; add meaningful tests. | Developer: a real business journey integrates early. |
| Verify and review | Run relevant checks; review data -> API -> models/mocks -> cache/sync -> UI -> complete access paths. | Reviewer/tester: blocking findings resolved against final content. |
| Accept and release | Real-service integration, UAT, release manifest, configuration, compatibility, recovery, notes. | Business/release owner: acceptance and operational readiness recorded. |
| Operate and maintain | Observe rollout, handle incidents, dependencies, recovery drills, documentation, retirement. | Operations/product owner: measurable service and recovery obligations met. |

### Required design and delivery coverage

Apply each row to every affected slice; record a reason and owner when it does not apply.
The [stack standards](#implementation-standards) hold implementation details; this table assigns lifecycle responsibility.

| Workstream | Required artifact/decision | Skills / exit evidence |
|---|---|---|
| Product and feasibility | PRD, actors, journeys, permissions, acceptance, nonfunctional targets, data classification, dependency owners. | `docs-product-prd`, `stack-decide`, `arbitration`; traceable scope and capability spike. |
| UX and interaction | Page brainstorms, MD.050 flows/fields/validation, page patterns, UI states, accessibility/localization, responsive/adaptive behavior. | `design-brainstorm`, `docs-application-design`, `ui-ux-web`/`ui-ux-mobile`, `ui-ux-review`; selected direction and interaction checks. |
| Schema and domain | ERD/schema, aggregates, ownership, constraints, indexes, versions/locks, audit, migrations, retention and backup. | `schema-model`, `schema-emit`, `plsql-conventions`, `schema-audit`; invalid/concurrent writes and recovery checks. |
| API and integration | Canonical OpenAPI, operation semantics, auth, validation, errors, pagination, limits, idempotency, external side effects. | `api-contract`, `api-emit-handler`, `api-audit`, `api-collection`; real HTTP and contract/inventory parity. |
| Frontend architecture | Feature boundaries, routing, DTOs/models/adapters, clients, state ownership, forms, hooks or Cubit/Bloc, composition. | `react-bootstrap`/`flutter-bootstrap`, corresponding `*-slice`; integrated vertical journey and boundary checks. |
| Cache and offline | Data classes, freshness, invalidation, bounds, account scope, drafts, outbox, migrations, conflicts and recovery. | Stack `*-slice`/`*-verify`; restart, duplicate, eviction, upgrade, reconnect and account-isolation evidence. |
| Security and concurrency | Threat/control matrix, session/cookie rules, denial cases, races, transaction owner, secrets and dependency risks. | `security-review`, `secret-scan`, `dependency-audit`, schema/API audits; applicable controls and race tests. |
| Performance and capacity | Measurable UI/API/SQL/storage/network/build budgets, workload, supported weak targets, observability. | `performance-review`, stack verification; representative profiling/load evidence and regression limits. |
| Verification and acceptance | Risk-based unit/component/widget/contract/DB/integration/E2E/device/a11y tests, real-service UAT, traceability. | `*-verify`, `evidence-contract`, `walkthrough`; required checks and acceptance against final content. |
| Review and documentation | Six-layer review, findings/disposition, current architecture/API/schema/runbooks/guides, requirement-to-test links. | `code-review`, `doc-coherence`, relevant `docs-*`; fixes re-reviewed and changed documentation checked. |
| Release and operation | Environment/config, artifact manifest, compatibility, rollout, restore/repair, store/patch route, monitoring and incident ownership. | `*-ship`, `api-publish`, `schema-promote`, `maintain`; real promotion/recovery evidence and operational handoff. |

Nonfunctional requirements include latency/throughput, concurrency, availability, data loss tolerance, capacity, battery/network, accessibility, privacy, and retention where applicable.
Each requirement names a target, workload/device, measurement method, owner, and release gate. Avoid arbitrary universal numbers.
Business logic such as approvals, calendars, limits, employee scopes, and tenancy stays product-owned and server-enforced.

Task routes cover new products, enhancements, bugs, UI fixes, refactors, API/schema work, reviews, releases, incidents, and maintenance.
Use the authored [task routing table](workflow/task-routing.md) for default skills and source methods; retain finalized frontend selections.
Bugs begin with reproduction and cause analysis; refactors state preserved behavior; API-only tasks use consumer examples instead of invented UI.
Block dependent work on unresolved decisions; continue independent authorized work.
Record inputs, selected skills, owners, content fingerprint, results, findings, and release reference. Relevant edits invalidate earlier evidence.

### Product documentation

These are starter paths for new products. Map existing authoritative documents without creating competing copies.
Use one dedicated skill per document family and one shared documentation role; architecture chapters use their family's writer.
PRD, MD.050, and architecture follow the captured TimeCapture structures. API/schema design follows the selected Portal profile.
The [documentation workflow](workflow/documentation.md) defines exact layouts, existing gaps, writer ownership, update rules, and validation.

| Path under product `docs/` | Purpose |
|---|---|
| `README.md` | Route readers to current authoritative artifacts. |
| `01-product/<APP>-PRD.md` | TimeCapture's ten-section product PRD, document control, subsections, and acceptance tables. |
| `02-application-design/<APP>-MD050-Application-Design.md` | TimeCapture MD.050: scope/access, flows, page blocks, other information, decisions, traceability. |
| `02-application-design/design-brainstorm/<PAGE-ID>.md` | Page alternatives, states, comparison, selection, and promotion into MD.050; outside `explanations/`. |
| `03-architecture/README.md` plus chapters/supporting files | Exact TimeCapture twenty-file layout; subsection/table contracts are captured in the document profile. |
| `04-decisions/ADR-<id>.md` | Consequential choices, alternatives, reasons. |
| `05-security/threat-model.md` | Trust, identity, sensitive data, controls. |
| `06-api-design/openapi.yaml` and `<APP>-MD060-API-Design.md` | Canonical service contract and owned design document; runtime reference remains separate. |
| `07-database-design/<APP>-MD070-Database-Design.md` | Entities, constraints, lifecycle, migrations in the selected Portal structure. |
| `08-design-system/tokens.md` | Tokens and links to accessible components/patterns. |
| `09-delivery-plans/<task>.md` | Slice scope, dependencies, tasks, readiness. |
| `10-testing/test-plan.md` and `test-cases.md` | Strategy, risks, traceable scenarios, environments/data, stack checks, security/concurrency/offline/performance/a11y coverage, release criteria. |
| `10-testing/runs/<RUN-ID>.md` and `uat/<RELEASE-ID>.md` | Actual execution evidence, failures/defect/re-test links, verification limits, and separate business acceptance. |
| `11-code-reviews/<task>.md` | Findings, disposition, reviewed content. |
| `12-deployment/runbook.md` | Release, configuration, monitoring, recovery. |
| `13-traceability/traceability.json` | Requirement -> contract/source -> tests -> release evidence. |
| `14-operations/` | `service.md`: SLOs, alerts, ownership; `incidents/<id>.md`: impact, recovery, corrective actions; create as needed. |
| `15-user-guides/<task>.md` | Task-oriented user instructions and owned screenshot evidence; create when required. |

Keep source code, actual API contracts, migrations, and product incidents with their owner.
Context graphs/wiki are optional accelerators: check availability/freshness, use targeted queries, and fall back to current documentation/source.
Refresh installed graphs after structural changes and update architecture notes when decisions change.
The documentation role checks impact at every stage; dedicated writers own design, tests, plans, deployment, and operations.
`docs-reference` owns generated runtime facts; `docs-guide` owns end-user instructions. Neither replaces a design/runbook writer.
Use `doc-coherence` before release; use fresh-reader checks for consequential onboarding/runbook changes when available and authorized.
Mark generated reference sections with their source/generator; preserve authored explanations and business decisions.
The authored [test-plan template](profiles/documents/test-plan.md) defines fourteen required sections; cases, run reports, and UAT have dedicated companion templates.
`docs-test-plan` owns their structure; stack/API/schema verification produces actual evidence, and the business owner supplies UAT decisions.
Draft testing coverage during requirements/design, refine it per slice, and link outcomes to the authoritative defect tracker and release evidence.

## 6. Verification, delivery, and operations

**Gate contract:** distinguish `PASS`, `FAIL`, `NOT RUN`, and `NOT APPLICABLE`.
Missing or skipped required checks cannot pass. Include relevant untracked files and bind evidence to the reviewed content/artifact.
Fix the existing React gate's skipped-check false pass before treating it as trusted verification.

| Area | Required evidence when affected |
|---|---|
| Core/tooling | Schema, rule, registry, link, profile, installer, host-discovery, and scaffold fixtures. |
| React | Types, lint/boundaries, meaningful tests, contract/migration/traceability checks, production build; browser/a11y checks as required. |
| Flutter | Analyzer/format, host and package tests, generators/boundaries, required device/lifecycle/native checks. |
| API/data | Real identity/denial, complete ORDS redeployment, SQL compile/migration/invariants, transaction failure, contention, idempotency, pooled-session isolation, recovery. |
| Security | Secrets/dependencies, cookies/CSRF/CORS, session races/revocation, file/object scope, privacy, applicable threat controls, time-bound exceptions. |
| Offline/performance | Restart/upgrade/eviction/conflict/account-isolation cases; representative browser/device/API/SQL/load budgets. |

Mocks assist development; they do not establish deployed integration readiness.
Use relevant OWASP ASVS/MASVS controls and manual interaction checks; automated scans alone do not prove complete security or accessibility.

| Target | Pipeline and recovery |
|---|---|
| React SPA/PWA on VM | PR checks -> reviewed revision -> identified image -> TEST/UAT -> promote accepted digest -> smoke/observe. Restore prior accepted image when appropriate. |
| Oracle/ORDS | Compatible schema expansion -> packages -> handlers -> checks -> dependent clients. Delay removals until supported clients migrate; define forward repair/restore per change. |
| Flutter stores | Reviewed revision -> signed Android/iOS builds -> Play internal track/TestFlight -> acceptance -> controlled rollout. iOS requires macOS/Xcode; retain symbols and signing provenance. |
| Shorebird | Select exact eligible baseline/flavor/toolchain -> test staging patch -> controlled promotion -> observe. Native, asset, or Flutter-version changes require a new release. |
| Conditional SSR | Use its selected server/static profile and verify direct routes, rendering, configuration, cache isolation, and external health. |

Retain the portal's outbound self-hosted VM deployment shape during adoption.
Serve a Vite production build through the selected static server/reverse proxy; React alone does not require a Node production runtime.
Separate untrusted PR checks from trusted deployment runners and credentials; use minimal permissions and explicit secret passing.
Pin external actions and reusable workflows. Keep workflows directly in `.github/workflows/`; fetch central scripts explicitly at the matching pinned revision.
Keep ordinary project verification offline/secret-free where required. Validate private sharing and environment protection against the actual GitHub configuration.

Build once and promote the tested artifact where supported. Staging Flutter configuration is not a production binary.
Check candidates before activation and the externally served route afterward; serialize deployments and rehearse restoration.
Do not promise zero downtime without measuring the routing mechanism.
See [GitHub workflow reuse](https://docs.github.com/en/actions/how-tos/reuse-automations/reuse-workflows) and [Shorebird CI integration](https://docs.shorebird.dev/code-push/ci/github/).

Every release records artifact identity, brain/profile version, supported client/API/data versions, migration order, configuration, owner, recovery, and observation.
Account for older cached web clients, supported mobile baselines, persisted local work, and delayed patch/device recovery.
Patches require actual-baseline tests and store-policy eligibility; mobile binary recovery can require a new release.

**Operations:** continuously monitor health/crashes; triage dependency/security findings weekly; review capacity, certificates, costs, backups, and support monthly.
Define incident ownership, service targets, recovery point/time, risk-based restore drills, and an emergency release route before production.
After incidents, correct product behavior, tests, runbooks, and reusable guidance where justified.
Retirement revokes access, removes unused infrastructure, and preserves required records.

## 7. Public repository reuse

The links preserve reviewed source revisions. The [upstream manifest](third-party/upstream.json) separates copied resources, adapted methods, and candidate imports.
The [reference review](docs/reference-adoption.md) records the ten requested repositories, useful methods, local targets, license findings, and excluded defaults.
Add one line per adapted source: `Referenced from repo [owner/name](immutable source URL) — <adapted method>.`
Owned guidance now includes selected engineering, security, design, diagram, simulator, and graph methods; upstream runtime acceptance remains separate.

### Recommended capabilities across all plugins

[Likely] Keep one organization procedure per task and adapt selected upstream references inside it.
Required means required when its task or risk applies; it does not mean invoke every skill for every edit.

| Plugin | Required capabilities in its existing skills | Good additions or references |
|---|---|---|
| `sdlc-core` | Platform decisions, design contract, root-cause debugging, risk-based verification, six-layer review, security, performance, evidence, maintenance. | Superpowers debugging/review/verification; selected Anthropic PR Review Toolkit methods; Trail of Bits security review; existing design selections. |
| `docs-architect` | PRD and decisions, document scaffold, architecture onboarding, API/schema references, user/runbook guides, coherence and reader checks. | Anthropic documentation refinement/reader testing; optional context graphs and screenshot capture when useful. Keep human decisions distinct from generated facts. |
| `react-sdlc` | Bootstrap/adopt, feature slices, explicit state/models/adapters/hooks, identity/cache/offline, accessibility, verification, VM delivery/recovery. | Applicable Vercel composition/performance; selected design references; component previews/visual regression and PWA only when needed. |
| `flutter-sdlc` | Bootstrap/adopt, BLoC/Cubit features, repositories/models/transport, cache/device lifecycle, accessibility, host/package/device checks, stores/eligible patches. | Official Flutter responsive/layout/widget/integration/localization guidance; Dart diagnostics/tests; UI UX Pro Max Flutter references; previews when useful. |
| `api-architect` | Operation contracts, validation, auth/scope, errors/paging/limits, idempotency, full-module ORDS emission, collections, denial/contract audit, promotion. | Reviewed generic API design principles and contract tooling. Own Nalsoft session/gateway/module adaptations; do not substitute framework scaffolds. |
| `schema-architect` | Model/ownership, constraints, schema reference, DDL/packages, transactions/locks/audit, migrations, query plans, invariant/concurrency tests, repair/restore. | Oracle-specific guidance and configured utPLSQL. Adapt generic SQL optimization selectively; PostgreSQL/ORM defaults cannot govern Oracle. |
| `agent-sdlc` | When an AI product is selected: typed tools, scoped authority, prompt/config versions, memory isolation, task evals, injection/denial tests, observability and recovery. | Relevant upstream agent/evaluation patterns after runtime selection; cost/latency limits and tool/model failure fixtures. Never enable agent delegation merely by installing this pack. |

The original seven additions cover stack decisions, maintenance, review, security, performance, debugging, and design systems.
Ten further entries provide dedicated document writers and page brainstorming, as listed in the documentation workflow.
Preserve the original 40 names; retain `docs-prd` compatibility instead of silently changing its meaning.
Agent runtime/framework selection remains conditional; the existing pack's metadata does not establish a verified deployment profile.
Select imports by stack fit, ownership, runnable resources, license, permission behavior, host portability, maintenance, and acceptance evidence.
Star counts, catalog size, and vendor descriptions do not establish application quality.

**Code review decision:** the owned `code-review` skill governs every supported assistant; `sdlc-review` is its execution responsibility.
Claude Code is a host. Anthropic's `pr-review-toolkit` supplies focused test/error/type/comment review methods.
Its separate `code-review` plugin is an optional Claude/GitHub PR pass, subject to adapter verification.
Keep review read-only for implementation; route authorized fixes and simplification through implementation, verification, and re-review.
Use security specialists for affected trust boundaries. No reviewer replaces required stack tests or a real database/device check.
The [review protocol](workflow/code-review.md) specifies source comparison, risk triggers, scope, findings, and publication limits.

| Pinned source | Extract into Dev Brain |
|---|---|
| [wshobson/agents](https://github.com/wshobson/agents/tree/9c61ab243def98f72da12abd41cfcf5bcd91af9d) | `tools/adapters/`, `validate_generated.py`, `doc_gardener.py`, discovery fixtures -> host adapters and validators. |
| [Agent OS](https://github.com/buildermethods/agent-os/tree/e892e61d322759165e7d9173e92c1010406c9f4d) | `discover-standards`, `inject-standards`, `index-standards` -> observed conventions, reasons, and targeted context. |
| [Spec Kit](https://github.com/github/spec-kit/tree/979b0a3c1277283371c9901ad0eed04b64a99997) | Constitution/analyze/checklist/converge templates -> readiness and coherence checks; pilot presets/bundles before duplicating distribution machinery. |
| [BMAD stable v6.12.4](https://github.com/bmad-code-org/BMAD-METHOD/tree/bab9082c3e884e0d72c759bcd1a6d90bcc01be84) | `src/bmm-skills/plan/bmad-prd`, `bmad-architecture`, `bmad-ux` -> selected planning and handoff references. |
| [Superpowers](https://github.com/obra/superpowers/tree/22f0b463e7a5e579904dd6211a520321035526f7) | Systematic debugging, verification-before-completion, planning/review -> existing process contracts. |
| [Vercel skills](https://github.com/vercel-labs/agent-skills/tree/1a2c79d4e6c4a2283dc2c614b6538cbe1ed5ca62) | React performance/composition -> applicable React references. Pin external guideline resources separately. |
| [Flutter plugins](https://github.com/flutter/agent-plugins/tree/e5a88d2be19cbf7ba1ef974375e5846492aca2ac) | Architecture, adaptive layouts, widget/integration tests -> Flutter implementation and verification references. |
| [Dart skills](https://github.com/dart-lang/skills/tree/fa691671fda391ea1d1f8c7ae61bddc03348ec85) | Unit tests, analyzer diagnostics, dependency conflicts -> Flutter quality and maintenance. |
| [Anthropic skills](https://github.com/anthropics/skills/tree/2c5958ecac7cee2b583967a2c4981d0f4a75c579) | `skills/frontend-design` -> selected web authoring; `skills/doc-coauthoring` -> documentation refinement and reader checks. Inspect skill-local licenses. |
| [UI UX Pro Max](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill/tree/6ae86f61f520d6ca229d2f40e070410638c908c5) | Selected search/data/stack references -> design discovery, including React/Flutter. Retain the runnable dependency closure; keep established tokens authoritative. |
| [Impeccable](https://github.com/pbakaus/impeccable/tree/b4bff1626c344067788c2679f048a20057c7cc5a) | Current `impeccable` entry and selected playbooks -> web review/polish; optional authoring. Verify native tools, downloads, offline use, and any Flutter adapter. |
| [Emil skills](https://github.com/emilkowalski/skills/tree/4061b67b8d976a186aca118594f54b638c5f718a) | `skills/emil-design-eng` -> interaction/motion details; `mobile-native` -> mobile web fixes. Adapt principles for Flutter instead of importing CSS examples. |
| [Taste](https://github.com/Leonxlnx/taste-skill/tree/f6b76575f949707b4e3c37cd86cb44b0b98643e8) | `skills/taste-skill` -> optional public-site art direction and browser finish checks; an alternative authoring source. |
| [Trail of Bits](https://github.com/trailofbits/skills/tree/e4dd0bb5b15535f7c5a0834187dffba6ac37e4ff) | `plugins/differential-review/skills/differential-review` -> security-focused diff/impact methods within `security-review`; adapt delegation, severity, and report rules. |
| [Anthropic official plugins](https://github.com/anthropics/claude-plugins-official/tree/e0ab6e51219eef74e417a0e1d89e5d53e5e763d4) | Selected `plugins/pr-review-toolkit/agents/` methods -> owned review; optional `plugins/code-review/commands/code-review.md` for Claude/GitHub; simplifier principles only for authorized implementation. |

Retain applicable notices: wshobson, Agent OS, Spec Kit, and Superpowers identify MIT; Flutter/Dart identify BSD-3-Clause.
BMAD's reviewed main license contains MIT terms and a trademark notice; inspect the accepted stable revision's notices too.
Vercel's React/composition headers declare MIT; the reviewed web-design entry lacks a declaration and fetches another repository's moving instructions.
Resolve that complete source/license chain before redistributing the web-design candidate.

Every accepted import records repository, revision, paths, hashes, notices, owner, local modifications, supported profiles, checks, and review date.
Adapt triggers, permissions, model mappings, repeated approval prompts, and framework assumptions to our contracts; avoid duplicate task authorities or automatic delegation.
Prefer official framework guidance where it fits; generic expertise does not verify Nalsoft integrations.
Do not import entire upstream marketplaces. Preserve the seven plugin identities; expose accepted specialists only through explicit selection and verified exports.
The [plugin file catalog](#plugin-file-catalog) enumerates retained source resources and planned owned additions.
Accepted upstream resource paths must be enumerated and hashed before import; candidates are not silently represented as installed files.

Default to the small organization CLI described above.
Before implementing equivalent distribution machinery, pilot Spec Kit on locked versions, offline use, authored edits, host support, action authority, and interrupted-update recovery.
Adopt a component only when the pilot demonstrates lower maintenance cost and preserves these contracts; keep one workflow authority.

## 8. Implementation phases

| Phase | Deliverables | Acceptance |
|---|---|---|
| 0. Baseline and repair | Recheck current source/consumers; inventory dirty work, plugin resources, installation, Flutter host/packages, auth and release facts. Fix false-pass and known permission defects. | Required skipped checks fail honestly; existing work is preserved; source/resource manifest is complete. |
| 1. Consolidate | Preserve SDLC Git history; reconcile this workspace in a staging checkout; move packages mechanically; update registries/references and notices. | Stable skill names resolve; relative resources/scaffolds work; no silent loss of authored files. |
| 2. Rules and adoption tools | Rule IDs/enforcers, profiles/schemas, lock/snapshot, five CLI commands, Claude/Codex/Gemini/Copilot adapters, catalog, offline checks. | Same-revision global blocks match; four assistants resolve local AGENTS; local edits survive; stale/unsupported hosts fail honestly. |
| 3. Workflow and stack fixtures | Lifecycle/design/document/task routes, documentation role, 18 added procedures, package records, scoped references, document/scaffold/failure fixtures. | Exact sections/tables/chapters validate; page brainstorms and concept explanations route correctly; inventories agree; ORDS redeploys safely; candidates cannot masquerade as verified support. |
| 4. Product pilots | Portal/TimeCapture React portability; Flutter BLoC fixtures; PWA; Next.js static/Node fixtures informed by the audited website. | Existing behavior is preserved; common docs adapt correctly; framework/hosting modes, real integrations, identity/offline cases and gates have current evidence. |
| 5. Delivery and operations | VM promotion/recovery, API/data promotion, Android/iOS distribution, staging patch, symbols, monitoring, runbooks. | Record web recovery, Android and iOS internal distribution, an eligible patch, and a symbolicated crash before claiming capability. |
| 6. Publish and maintain | Versioned bundle, adoption/upgrade guide, dependency automation, support window, incident feedback, recovery schedule. | A second product adopts/upgrades the pinned brain reproducibly; owners can support and recover it. |

The first useful release follows phases 0–4 with a declared verified capability set.
The full delivery objective also requires phases 5–6. Add future stacks only with their own profile, owner, fixtures, and operational evidence.
Do not commit unrelated local changes automatically or discard the source workspace during migration.
Retire the separate SDLC repository only after migration and consumer checks pass. Keep shared lifecycle responsibilities in Dev Brain; removal of `sdlc-core` requires an explicit equivalent replacement.

## 9. Completion criteria and required inputs

**Complete when:** a developer can choose the right route for every named task, discover applicable skills, implement with a resolved stack, and produce honest evidence.
Two developers must reproduce the same guidance and package baseline; products must retain their business ownership and local decisions.
Prove installation/isolation, drift detection, required-check failures, contract links, upgrades, web recovery, mobile distribution/patching, and operational handoff.

| Input to resolve during implementation | Owner / deadline |
|---|---|
| Repository owner/access/license, release policy, second maintainer, reviewed source baseline | Organization/technical owner, phase 0. |
| Supported devices/browsers, offline guarantees expressed as testable targets, accessibility and performance budgets | Product/technical owner, platform decision. |
| API/auth/contract ownership, canonical tracker, data scope, package/toolchain constraints | Service/product owners, before the affected slice. |
| Android/iOS/Apple/Shorebird accounts, signing, actual baseline versions/flavors, macOS runner | Release owner, before mobile delivery. |
| Production host, network/runner access, private workflow permissions, environment protections, recovery targets | Operations owner, before production readiness. |

Reference applications: `D:/madhan-projects/nalsoft/products/nalsoft-portal`, `timecapture-react`, `nalsoft-flutter`, `crm-react-pwa`, and conditional `nalsoft-nextjs`.
Their manifests and configuration inform this design; their full integration and deployment capabilities still require the stated checks.
Portal and TimeCapture graph caches reported stale during this update; current source and owned documents were used to verify referenced mechanisms.
TimeCapture's identity foundation exists; its proposed business API/schema remains an implementation input, not a proven reusable backend.
Repository implementation includes adoption tools, skill repairs, documentation writers, and isolated fixtures.
It does not install real machine rules, change product repositories, or establish live release capability.
