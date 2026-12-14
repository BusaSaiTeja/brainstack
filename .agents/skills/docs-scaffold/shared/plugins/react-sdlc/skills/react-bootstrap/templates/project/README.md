# {{PROJECT_NAME}}

A React, TypeScript, and Vite starter with feature boundaries, reusable UI primitives, shared transport, and an ordered documentation workflow.
The initial Home route is public. Authentication, backend contracts, and deployment destinations remain unconfigured.

## Start locally

Use the Node version declared by `package.json` and `.nvmrc`.
After generating the project, run these commands from its root:

```sh
npm install
npm run context:setup
npm run bootstrap:check
npm run dev
```

Commit the generated lockfile. Use `npm ci` for subsequent reproducible installs.
The development server prints its address. Runtime browser settings come from `public/config.js`.
Never put a secret in browser-visible settings.

## Commands

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start local development |
| `npm run build` | Typecheck and create the production bundle |
| `npm run preview` | Preview the production bundle locally |
| `npm run typecheck` | Validate application and tooling TypeScript projects |
| `npm run lint` | Check syntax, React rules, and import boundaries |
| `npm run test` | Run automated tests |
| `npm run test:coverage` | Run tests with coverage output |
| `npm run format` | Format maintained files |
| `npm run check:rules` | Verify CLAUDE.md, CODEX.md, and GEMINI.md match AGENTS.md |
| `npm run sync:rules` | Regenerate CLAUDE.md, CODEX.md, and GEMINI.md from AGENTS.md |
| `npm run check:tokens` | Check raw color ownership and stock palette utilities |
| `npm run check:structure` | Verify scaffold files and documentation links |
| `npm run api:generate` / `api:check` / `api:docs` | Generate types, validate contracts, and build an HTML reference |
| `npm run migrations:check` | Inventory changes and run the configured isolated-database validator |
| `npm run traceability:check` / `traceability:report` | Verify declared links and generate delivery evidence |
| `npm run check` | Run the complete project verification sequence |
| `npm run context:setup` | Build and verify all three context tiers |
| `npm run context:check` | Check context readiness without rebuilding |
| `npm run context:refresh` | Rebuild graphs after reviewing the wiki |
| `npm run bootstrap:check` | Require application checks and ready context |

## Read next

Start with [engineering rules](AGENTS.md), the [engineering map](llmwiki/index.md), and the [documentation workflow](docs/README.md).
The [architecture guide](docs/03-architecture/README.md) explains source ownership and the first change.
The [generated target tree](docs/03-architecture/project-structure.md) lists every baseline file.
The [product requirements](docs/01-product/PRD.md) record decisions needed before a business feature.

```text
app composition -> feature slices -> shared modules -> external API
                                         |
                                  semantic design tokens
```

Add features under `src/features/<name>/`. Keep tests in their owner's `__tests__/` directory.
Do not import a sibling feature; compose them in `src/app/` or extract an appropriate shared contract.

## Completion boundary

The scaffold supplies structure and reusable mechanisms. It does not certify a production identity provider, backend, data model, or operating environment.
Use GAP entries in product, security, API, and deployment documents to make those decisions reviewable.
Bootstrap setup remains incomplete until all three context tiers pass the [context readiness guide](docs/03-architecture/context-tooling.md).
Frontend checks remain available when context setup is incomplete.
Optional agent folders contain no copied plugins or workstation permissions.
