---
name: react-slice
description: "Use when implementing one vertical feature slice end-to-end in a React + Vite + TypeScript project already scaffolded by react-bootstrap — typed DTO at the API boundary through a transformer/mapper through a TanStack Query hook through a presentation component. Use once per feature/endpoint pair, dispatched immediately after a plan names this skill."
---

# react-slice

**Verb: slice.**

## Verified 2026-07-31

Every template in this directory was dropped into a real Vite project
scaffolded from `react-bootstrap`'s templates and checked: `tsc --noEmit`
exit 0, `eslint` exit 0. That matters because these files import
`@/shared/api/base-api.service`, and **before 2026-07-31 nothing emitted that
file** — a project scaffolded by react-bootstrap and then sliced did not
compile. Re-run both commands after editing a template here.

## The seam this skill owns, in order

```
REST/JSON API contract (any backend technology — see templates/api-contract.md)
  -> *-dto.types.ts (wire shape, matches the API response exactly)
    -> *.transformers.ts (wire format <-> domain model — the ONLY place this translation happens)
      -> *.api.ts (extends BaseApiService; { signal } forwarded on every method)
        -> *.queries.ts (query-key factory + useQuery/useMutation, typed with ApiError)
          -> component (never touches a DTO, a wire-format field, or an AxiosError)
```

**The HTTP client is not a choice this skill makes any more.** `react-bootstrap`
settled it: one configured axios instance, reached only through
`BaseApiService`. A feature api service extends that base and inherits the
auth/retry interceptors and the error mapping. Do not construct an axios
instance, call `fetch`, or import `axios` inside a feature — if a `.tsx` or
`*.queries.ts` file imports from `axios`, something has gone around the seam.

Every template file in `templates/` is a complete worked example of one small, generic feature — tagging a `<parent-entity>` with a lookup-coded label, instantiated here as "Product Tags" — chosen because it's small enough to read end-to-end in one sitting but touches every layer above. This is a neutral illustrative domain, not a real feature: copy the *pattern*, don't copy "Product" or "tag" into an unrelated feature's naming.

## This skill's backend assumption: a REST/JSON contract, any implementation

`templates/api-contract.md` describes the endpoint contract this slice's frontend templates assume — plain HTTP verbs (GET list, POST create, DELETE remove), JSON request/response bodies, and errors as an `{ error: { code, message } }` body alongside a non-2xx status. How that contract gets implemented server-side (Node/Express, Django REST Framework, Rails, Spring, a serverless function, a legacy database-backed gateway, anything else) is genuinely out of scope for a *React* SDLC skill — this skill's concern starts at the typed DTO layer that consumes whatever the backend actually returns. If your project's real backend uses a different envelope shape (a `{ data: ... }` wrapper, a GraphQL layer, etc.), adjust the DTO/transformer layer to match it; the pattern (translate once, in one place) is what carries over, not the exact JSON shape below.

## Templates in this skill

| File | Layer |
|---|---|
| `templates/api-contract.md` | The REST/JSON contract this slice's frontend assumes — generic, backend-agnostic. |
| `templates/product-tag-dto.types.ts` | Wire-shape types, matching the contract's field names exactly, no translation. |
| `templates/product-tags.transformers.ts` | `ProductTagTransformers.toModel` / `toCreateRequest` — the translation boundary. |
| `templates/product-tags.api.ts` | HTTP calls for this feature, with an `AbortSignal` threaded through every method. |
| `templates/product-tags.queries.ts` | Query-key factory, `useProductTags`, `useAddProductTag`, `useRemoveProductTag` — each mutation owns its own `invalidateQueries` call. |
| `templates/ProductTagsPanel.tsx` | Terminal component — consumes hooks only. |

## Threading `{ signal }` — a common real-world gap, not a hypothetical

Many codebases wire TanStack Query without ever threading the `signal` TanStack Query already hands into every `queryFn`'s context argument (`queryFn: async ({ signal }) => ...`) through to the actual HTTP call. The capability is usually already there — most HTTP client wrappers accept an options object that includes an abort signal — the gap is that nothing passes it. Before assuming your project already does this, check an existing feature's `*.api.ts`/`*.queries.ts` pair for an actual `{ signal }` call site, not just a method signature that *could* accept one. This skill's templates are the pattern to copy forward: thread `{ signal }` from the query/mutation's context all the way to the HTTP call, so an abandoned query (component unmounted, dependent key changed) actually cancels its in-flight request instead of letting it complete and land in a stale cache write.

## Wire format <-> domain translation — where it happens and where it must not

Translation happens in exactly one place per slice: the `*.transformers.ts` file. This isn't only about casing (`snake_case` vs `camelCase`) — it's the single seam where every mismatch between "what the wire sends" and "what the domain model needs" gets resolved: a nullable wire field defaulting to a sensible domain value, a string timestamp becoming a typed value, a numeric status code becoming a named union. A DTO field must never be read directly inside a component or a `*.queries.ts` hook — if you find yourself reading a raw wire-format field inside a `.tsx` file, the transformer is missing a mapping, not the component taking a shortcut.

## Errors: one type, all the way up

`BaseApiService` maps every failure before throwing, so a hook's error type is
`ApiError` and never an `AxiosError`. Type the hooks explicitly
(`UseQueryResult<Model[], ApiError>`), because that is what lets a component
switch exhaustively on `error.detail.kind` — `validation` carries a `fields`
map, `rateLimited` carries `retryAfterSeconds`, and so on.

Practical consequence: a component should not invent its own error copy.
`error.detail.message` is already user-facing and mapped, and `isRetryable`
answers whether offering "Try again" is honest — a retry button on a 403 is a
lie.

## Render all FIVE states. An empty list is not an error. Every write affordance goes through PermissionGate.

```
loading (Skeleton) | empty (EmptyState) | error (ErrorState) | gated (PermissionGate) | loaded
```

The most common defect in this layer is collapsing empty into error or skipping the gated state:
1. **Loading**: Skeleton placeholder reserving exact geometry.
2. **Empty**: `EmptyState` component explaining absence and offering the resolution action.
3. **Error**: `ErrorState` component with honest Retry affordance (never retry on 403).
4. **Gated**: `PermissionGate` component — Group absent renders nothing; `ACCESS_TYPE='V'` renders child disabled with the reason visible.

The bootstrap gate requires explicit authority: pass `permission` with a `grants`
map, an explicit `accessType`, or server-returned `capabilities`. A permission
label alone denies access. Combined sources restrict each other.
5. **Loaded**: Normal responsive data view.

Two details worth copying from `ProductTagsPanel.tsx`: use `isPending`, not
`isLoading`, for "there is no data yet" (v5 semantics), and give **mutation**
errors their own surface — the query-level error branch has already returned by
the time a mutation fails, so an unrendered `mutation.error` is silent.

## Presentation layer: this skill wires data and states, not visual design

`ProductTagsPanel.tsx` uses the shared primitives `react-bootstrap` ships
(`Button`, `ErrorState`, `EmptyState`, `Skeleton`, `PermissionGate`) rather than raw
`<button>`/`<div>`. Every write affordance (Create, Update, Delete) must be wrapped
in `<PermissionGate>`. That is an **architecture** decision — states, semantics,
focus handling and RBAC access enforcement get decided once — not a visual one.

Visual design (typography, color, spacing, layout) remains owned by
`sdlc-core:ui-ux-web`, reviewed by `sdlc-core:ui-ux-review`. react-slice's job
ends at "the wiring is correct, all five states render, and write affordances are gated";
hand the visual treatment to those skills rather than inventing styling conventions here.

## What this skill does NOT do

It does not write `docs/walkthroughs/<task-id>.md`. `sdlc-core:walkthrough` formats the final human-facing document from the slice's own output (files touched, the DTO shape, which query keys got added) — this skill's job ends at "the slice compiles and the component renders," not at producing that document. Don't duplicate walkthrough-writing logic here.

## Cross-references

- `react-sdlc:react-bootstrap` must have already run — this skill assumes
  `eslint.config.js`, `tsconfig.json`, the feature-folder shape
  (`src/features/<feature>/{api,components,types}`), **and `src/shared/api/`
  with `BaseApiService` + `ApiError`** already exist. If `BaseApiService` is
  missing, run react-bootstrap rather than hand-writing a substitute — a
  per-feature axios instance would bypass the auth refresh and retry
  interceptors entirely, and nothing would fail loudly to tell you.
- The boundary lint rule enforces that a feature imports only its own subtree,
  `shared/`, and `styles/`. Reaching into another feature is an ESLint error,
  not a convention — navigate via the path constants in
  `@/shared/navigation/routes`, never by importing another feature's symbol.
- `react-sdlc:react-verify` gates the result (`tsc --noEmit`, diff-scoped `eslint`) — this skill does not run those itself. Note the gate does not bundle; if this slice touched bundler config, a tsconfig path/alias, an asset import, or an env-var read, run the production build by hand before handing off.
- `sdlc-core:ui-ux-web` / `sdlc-core:ui-ux-review` own visual/typography/color/layout decisions for whatever component this slice produces — see "Presentation layer" above.
- `sdlc-core:secret-scan` runs over this slice's diff before it's reported `IMPLEMENTED` — a slice that touches backend/API-contract files is in that scanner's scope like any other file, not exempt because "it's a frontend task."

<!-- dev-brain:export -->
## Exported shared resources

Repository paths named in this skill resolve inside this folder under `shared/`.

| Repository path | Exported copy |
|---|---|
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
