---
name: react-bootstrap
description: "Generate or adopt a React SPA, shell-only PWA, or Next.js App Router foundation with explicit static-export or node-server hosting. Produces source, scripts, policy redirects, and build templates. Use for project initialization or an explicit foundation upgrade; never claims product acceptance or live host verification."
---

# react-bootstrap

**Verb: scaffold.** Generate a working foundation, then adapt it to the product.
Do not describe a starter specification, backend, or identity provider as implemented.

## Select the mode

- **Greenfield:** Run the bundled generator into a new or empty directory. It also accepts identical previously generated files.
- **Adopt:** Inventory the target first. Generate a separate staging directory and merge approved changes selectively.
- Existing custom scripts, routes, credentials, business features, and deployment choices belong to the target project.

The user's explicit technology and workflow choices take precedence over template defaults.
Select a Vite SPA, optional shell-only PWA, or Next.js App Router. Backend implementation and infrastructure provisioning remain separate work.

## Generate a reviewable result

Resolve `<skill-dir>` to this skill's directory, rather than assuming the current directory contains its templates.

```sh
node <skill-dir>/scripts/scaffold.mjs --name my-app --out <project-root> --dry-run
node <skill-dir>/scripts/scaffold.mjs --name my-app --out <project-root> --tree
```

Add `--with-storybook` to either command to select the optional component catalog profile.
Use the same flag when previewing its tree: `node <skill-dir>/scripts/scaffold.mjs --name my-app --tree --with-storybook`.
The default project omits Storybook dependencies and configuration.

Use `--with-pwa` for explicit worker activation and shell caching. Add approved icons before testing installability.
It caches no API data and implements no durable business outbox. Browser update and offline checks remain required.

Next.js requires a hosting decision and generates its own source and scripts:

```sh
node <skill-dir>/scripts/scaffold.mjs --name my-app --out <project-root> --framework nextjs --hosting-mode static-export
node <skill-dir>/scripts/scaffold.mjs --name my-app --out <project-root> --framework nextjs --hosting-mode node-server
```

Static export serves `out/`. Node hosting runs `.next/standalone/server.js` with copied public assets and static chunks.
Next.js integrations with PWA or Storybook require a separate verified combination; the generator rejects those flags.
Compile and test each selected mode. Browser hydration, direct routes, container behavior, and production identity need separate evidence.

The generator needs Node 24+. It does not install dependencies, initialize Git, deploy, or activate tools.
It preflights every destination and aborts before writing if any existing file differs.
It rejects symlink destinations and never offers an overwrite flag.
A second identical run is safe; a changed project requires staged adoption.

Inspect the exact future output without writing:

```sh
node <skill-dir>/scripts/scaffold.mjs --name my-app --tree
```

See [the target tree](templates/project-tree.md) for the generated layout.
The generated `docs/03-architecture/project-structure.md` and `.bootstrap/files.json` record the actual baseline.

## Generation contract

Use the script, not an improvised copy command. It applies these mappings:

| Source | Destination |
| --- | --- |
| `templates/project/**`, including dotfiles | Project root |
| `templates/app`, `shared`, `styles` | `src/app`, `src/shared`, `src/styles` |
| `templates/features/{home,auth,errors}` | Corresponding `src/features` slices |
| `templates/forms` | `examples/forms` as an optional worked example |
| Adjacent `*.test.ts(x)` templates | Their owning `__tests__/` directory, with relative imports adjusted |
| Dependency snapshot + script snippet | Valid `package.json`, with metadata stripped recursively |
| `templates/profiles/storybook/**` | Project root only when `--with-storybook` is selected; profile dependencies and scripts merge into `package.json` |

Legacy Products, router-migration, and credential-proxy examples are reference assets, not default output.
Do not copy every file in `templates/` indiscriminately.

## Architectural rules

- `app/` composes features and shared modules; features import only themselves and shared modules; shared imports neither app nor features.
- Enforce these boundaries with the configured TypeScript resolver. Verify forbidden imports fail after changing lint configuration.
- Put tests under `__tests__/` in their owning slice. Query owns server state; Zustand owns client preferences and session state.
- Routes, navigation strings, query keys, runtime configuration, and HTTP transport have one shared owner.
- Raw colors belong only in `src/styles/tokens.css`. Preserve its source, derived, and semantic theme blocks.
- Register custom text sizes and shadows in `src/shared/ui/cn.ts`. Retain component ownership comments.
- Data screens cover loading, empty, error, denied, and loaded states where applicable. Empty is not an error.
- UI gates require explicit authority and complement server authorization. View-only writes show disabled controls and a visible reason.
- Configure a real auth provider before adding protected capabilities. The initial Home route is public; sign-in remains explicitly unconfigured.
- Preserve the token port, memory-only access token, single-flight refresh, RFC 9457 parsing, and conservative retry policy.
- Configure identity, backend naming, concurrency, deletion, and persistence policies from the product contract. Do not import sample business rules.

`PermissionGate` now fails closed. Supply `permission` with a `grants` map, an explicit `accessType`, or server capabilities.
A permission label alone grants nothing. Combined sources restrict each other.

## Rules and documentation

The generator emits `AGENTS.md` with global and profile blocks plus project-owned text.
`CLAUDE.md`, `CODEX.md`, `GEMINI.md`, and Copilot instructions redirect without copied policy.
Run `dev-brain init` to pin the selected rules and skills. Use `dev-brain sync --to` for managed updates.
Edit only `AGENTS.md`; `npm run sync:rules` regenerates the three derived files from it.
`npm run check:rules` detects drift. The advisor protocol, task intake, and maintenance rules are reusable; overview, features, and file-map sections start as `GAP:` placeholders to fill from the approved PRD.

Documentation follows `docs/01-product` through `docs/13-traceability`, with architecture onboarding chapters and design-system chapters.
Use the [SDLC workflow](templates/project/docs/SDLC-Workflow.md) to choose the prototype sequence and implementation handoff for each slice.
Start UX exploration in application design alongside technical feasibility; reuse design-system patterns from the first prototype.
The nine root document names retained by `docs-architect:docs-scaffold` are compatibility indexes into canonical chapters.
When that skill is available, use its **ordered-react** profile to hydrate this layout instead of overwriting it with flat templates.
When unavailable, the bundled files provide the same starting structure.

Fill product decisions from user requirements. Leave unknown decisions as `GAP:` with the required owner and evidence.
Backend, migration, API collection, media, and explanation folders reserve ownership without fabricating implementations.
Do not copy source-project names, identity groups, credentials, tenant IDs, database fields, session caches, or absolute machine paths.

## Living lifecycle evidence

- **API:** Put approved `*.openapi.yaml` contracts in `docs/06-api-design/openapi/`. Install the isolated tooling with `npm ci --prefix docs/06-api-design/tooling`, then run `npm run api:generate` and `npm run api:check`. Run `npm run api:docs` after the application build to generate the HTML reference. With no contracts, these checks report skipped.
- **Database:** Select an engine and migration runner in `database/migrations/migration-policy.json`. Configure a repository-local isolated-database validator before adding migrations. `npm run migrations:check` inventories files, invokes the validator, and checks immutability against a supplied Git base. With no migrations, validation is skipped.
- **Design system:** With the Storybook profile, run `npm run storybook` for component stories and accessibility inspection. Run `npm run storybook:build` after the application build to write `dist/storybook`; the application build clears `dist`. Manual accessibility checks still apply.
- **Traceability:** Maintain `docs/13-traceability/traceability.json`, and add OpenAPI links where contracts exist. Run `npm run api:check`, `npm run migrations:check`, then `npm run traceability:check` and `npm run traceability:report`. References and CI results do not establish acceptance or deployment. Jira event keys require an explicit `TRACE_JIRA_PROJECT_KEYS` allowlist.

No contract, migration runner, database, component catalog profile, or tracker connection is invented for a project that has not selected one.

Hidden folders have specific purposes: `.agents`, `.claude`, `.codex`, `.gemini`, `.github`, `.vscode`, `.planning`, and context placeholders.
Do not enable hooks, install skills, or register MCP servers merely because a directory exists.
The empty `.mcp.example.json` is illustrative and inactive.

## Required context initialization

Every bootstrap must initialize and verify all three tiers after dependencies are installed.
Generation emits files; it does not establish context readiness.

1. Review the four `llmwiki/` files against the generated source and chosen product decisions.
2. Run `npm run context:setup` from the generated project root.
3. Run `npm run bootstrap:check` before reporting bootstrap completion.

The setup command builds Code Review Graph and Graphify using installed CLIs.
It validates populated artifacts, actual project coverage, wiki content/links, and records a local source fingerprint.
Explicit repository and output paths prevent tools from indexing an ancestor repository.
Graphify initializes AST and Markdown structure without LLM requests. Semantic inference is a separate configured workflow.

If a CLI is missing, install it through the project's selected Python environment using the linked setup guide.
If installation is unavailable or a build fails, report **CONTEXT NOT READY** and the exact tier.
Do not mark bootstrap complete merely because frontend checks pass.
Do not install hooks, register MCP servers, or alter workstation configuration as a side effect.

`npm run context:check` is read-only and detects source, document, or artifact drift.
Review `llmwiki/`, then run `npm run context:refresh` after structural changes.
The wiki checks verify files and links; the coding agent remains responsible for factual prose.

See the generated [context setup guide](templates/project/docs/03-architecture/context-tooling.md).
When `docs-architect:docs-context` is available, use its React profile with these generated commands.
The generated project's script is the authoritative React lifecycle runner.

## Dependencies and validation

`templates/package.deps.verified.json` is an exact, tested baseline rather than a claim about the latest versions.
Retain exact compatible versions for deterministic generation. Check registry availability and peer support before changing them.
The jsx-a11y/ESLint override is documented in that snapshot and must be retested if either package changes.
Read [verification evidence and remaining limits](references/verification.md) when changing dependencies or assessing the baseline.
For adoption, match installed major versions and translate lint rules to their supported syntax.
Do not force-install incompatible peers or replace a target lockfile silently.

After generation, run from `<project-root>`:

```sh
npm install
npm run context:setup
npm run bootstrap:check
npm run dev
```

Commit the resulting `package-lock.json` before CI; CI uses `npm ci` and `npm run check`.
`check` also validates API contracts, migration policy, traceability, and workflow tests alongside rules, links, tokens, lint, runtime tests, types, and bundling.
The Docker starter serves static assets and runtime public config. Its API route returns 503 until a backend is configured.
Do not claim a container smoke test passed unless Docker actually ran.

Validate the generator itself after template or script changes:

```sh
node --test <skill-dir>/scripts/scaffold.test.mjs <skill-dir>/scripts/context.test.mjs <skill-dir>/scripts/agile-workflows.test.mjs
```

Test a fresh generated project, real context setup/readiness, and the generator tests. Report executed commands and any checks not run.
Finish with the generated target tree, the output path, and unresolved product decisions.
