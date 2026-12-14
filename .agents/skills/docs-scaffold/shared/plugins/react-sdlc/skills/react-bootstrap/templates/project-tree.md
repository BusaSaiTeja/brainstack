<!-- Feature-slice layout concept: https://github.com/alan2207/bulletproof-react (MIT). No upstream implementation copied. -->
# Generated React project

This is the default generator plan. Context setup is required after dependency installation.
Backend and identity remain unconfigured.

```text
my-app/
|-- .agents/
|   \-- skills/
|       \-- README.md
|-- .bootstrap/
|   \-- files.json
|-- .claude/
|   \-- README.md
|-- .code-review-graph/
|   |-- .gitignore
|   \-- README.md
|-- .codex/
|   \-- README.md
|-- .gemini/
|   \-- README.md
|-- .github/
|   |-- workflows/
|   |   \-- ci.yml
|   \-- dependabot.yml
|-- .planning/
|   \-- README.md
|-- .vscode/
|   \-- extensions.json
|-- database/
|   |-- migrations/
|   |   |-- migration-policy.json
|   |   \-- README.md
|   |-- seed/
|   |   \-- README.md
|   \-- README.md
|-- docker/
|   |-- entrypoint.sh
|   \-- nginx.conf.template
|-- docs/
|   |-- 01-product/
|   |   \-- PRD.md
|   |-- 02-application-design/
|   |   |-- feature-specs/
|   |   |   \-- README.md
|   |   \-- application-design.md
|   |-- 03-architecture/
|   |   |-- 01-what-this-app-is.md
|   |   |-- 02-system-design.md
|   |   |-- 03-the-big-picture.md
|   |   |-- 04-startup-and-boot.md
|   |   |-- 05-routing-and-navigation.md
|   |   |-- 06-authentication-and-access.md
|   |   |-- 07-data-flow.md
|   |   |-- 08-state-management.md
|   |   |-- 09-feature-anatomy.md
|   |   |-- 10-data-model.md
|   |   |-- 11-design-system-and-ui.md
|   |   |-- 12-testing-and-quality.md
|   |   |-- 13-build-and-deploy.md
|   |   |-- 14-your-first-change.md
|   |   |-- 15-glossary.md
|   |   |-- 16-code-review-protocol.md
|   |   |-- context-tooling.md
|   |   |-- project-structure.md
|   |   \-- README.md
|   |-- 04-decisions/
|   |   \-- README.md
|   |-- 05-security/
|   |   \-- README.md
|   |-- 06-api-design/
|   |   |-- openapi/
|   |   |   |-- generated/
|   |   |   |   \-- .gitattributes
|   |   |   \-- README.md
|   |   |-- tooling/
|   |   |   |-- __tests__/
|   |   |   |   \-- contracts.node-test.mjs
|   |   |   |-- contracts.mjs
|   |   |   |-- package-lock.json
|   |   |   \-- package.json
|   |   \-- api-design.md
|   |-- 07-database-design/
|   |   \-- database-design.md
|   |-- 08-design-system/
|   |   |-- accessibility.md
|   |   |-- components.md
|   |   |-- governance.md
|   |   |-- README.md
|   |   |-- templates.md
|   |   \-- tokens.md
|   |-- 09-delivery-plans/
|   |   |-- implementation-plans/
|   |   |   \-- README.md
|   |   \-- README.md
|   |-- 10-testing/
|   |   \-- README.md
|   |-- 11-code-reviews/
|   |   \-- README.md
|   |-- 12-deployment/
|   |   \-- runbook.md
|   |-- 13-traceability/
|   |   |-- README.md
|   |   \-- traceability.json
|   |-- API.md
|   |-- ARCHITECTURE.md
|   |-- CODE_STYLE.md
|   |-- DATABASE.md
|   |-- DESIGN_SYSTEM.md
|   |-- PRD.md
|   |-- README.md
|   |-- SDLC-Workflow.md
|   |-- SECURITY.md
|   |-- TESTING.md
|   \-- UX_FLOWS.md
|-- examples/
|   \-- forms/
|       |-- __tests__/
|       |   \-- EntityForm.test.tsx
|       |-- EntityForm.tsx
|       |-- schema.ts
|       \-- useEntityForm.ts
|-- explanations/
|   \-- README.md
|-- graphify-out/
|   |-- .gitignore
|   \-- README.md
|-- llmwiki/
|   |-- architecture.md
|   |-- conventions.md
|   |-- deployment.md
|   \-- index.md
|-- media/
|   \-- README.md
|-- postman/
|   \-- README.md
|-- public/
|   |-- config.js
|   |-- config.local.example.js
|   \-- favicon.svg
|-- scripts/
|   |-- __tests__/
|   |   \-- agile-workflows.node-test.mjs
|   |-- agent-rules.mjs
|   |-- check-structure.mjs
|   |-- check-tokens.mjs
|   |-- context.mjs
|   |-- migrations.mjs
|   \-- traceability.mjs
|-- src/
|   |-- app/
|   |   |-- router/
|   |   |   |-- __tests__/
|   |   |   |   \-- router.test.tsx
|   |   |   |-- RequireAccess.tsx
|   |   |   |-- RequireAuth.tsx
|   |   |   |-- RouteErrorBoundary.tsx
|   |   |   \-- router.tsx
|   |   |-- App.tsx
|   |   |-- AppLayout.tsx
|   |   |-- providers.tsx
|   |   \-- query-client.ts
|   |-- assets/
|   |   \-- fonts/
|   |       \-- README.md
|   |-- features/
|   |   |-- auth/
|   |   |   \-- components/
|   |   |       \-- LoginPage.tsx
|   |   |-- errors/
|   |   |   \-- components/
|   |   |       \-- NotFoundPage.tsx
|   |   \-- home/
|   |       \-- components/
|   |           \-- HomePage.tsx
|   |-- shared/
|   |   |-- api/
|   |   |   |-- __tests__/
|   |   |   |   \-- auth-interceptor.test.ts
|   |   |   |-- api-error.ts
|   |   |   |-- auth-interceptor.ts
|   |   |   |-- base-api.service.ts
|   |   |   |-- http-client.ts
|   |   |   |-- query-keys.ts
|   |   |   \-- retry-interceptor.ts
|   |   |-- config/
|   |   |   \-- env.ts
|   |   |-- hooks/
|   |   |   |-- README.md
|   |   |   \-- useReducedMotion.ts
|   |   |-- i18n/
|   |   |   |-- locales/
|   |   |   |   \-- en.json
|   |   |   |-- i18n.ts
|   |   |   \-- i18next.d.ts
|   |   |-- lib/
|   |   |   \-- README.md
|   |   |-- mock/
|   |   |   |-- db/
|   |   |   |   \-- README.md
|   |   |   |-- handlers/
|   |   |   |   |-- index.ts
|   |   |   |   \-- README.md
|   |   |   |-- browser.ts
|   |   |   |-- README.md
|   |   |   \-- server.ts
|   |   |-- navigation/
|   |   |   \-- routes.ts
|   |   |-- storage/
|   |   |   |-- key-value-store.ts
|   |   |   |-- local-storage-store.ts
|   |   |   |-- memory-store.ts
|   |   |   |-- storage-keys.ts
|   |   |   \-- token-store.ts
|   |   |-- store/
|   |   |   |-- auth-store.ts
|   |   |   \-- ui-store.ts
|   |   \-- ui/
|   |       |-- __tests__/
|   |       |   |-- cn.test.ts
|   |       |   \-- PermissionGate.test.tsx
|   |       |-- Button.tsx
|   |       |-- cn.ts
|   |       |-- EmptyState.tsx
|   |       |-- ErrorState.tsx
|   |       |-- ErrorView.tsx
|   |       |-- PermissionGate.tsx
|   |       |-- Skeleton.tsx
|   |       \-- Spinner.tsx
|   |-- styles/
|   |   \-- tokens.css
|   |-- main.tsx
|   \-- vite-env.d.ts
|-- .deploy.env.example
|-- .dockerignore
|-- .editorconfig
|-- .env.example
|-- .gitattributes
|-- .gitignore
|-- .mcp.example.json
|-- .npmrc
|-- .nvmrc
|-- .prettierignore
|-- .prettierrc.json
|-- AGENTS.md
|-- CLAUDE.md
|-- CODEX.md
|-- Dockerfile
|-- eslint.config.js
|-- GEMINI.md
|-- index.html
|-- package.json
|-- README.md
|-- tsconfig.app.json
|-- tsconfig.json
|-- tsconfig.node.json
|-- vite.config.ts
\-- vitest.setup.ts
```

The first `npm install` adds `package-lock.json`.
Run `npm run context:setup` to create graph artifacts and the ignored context readiness receipt.
Run `npm run bootstrap:check` before reporting bootstrap completion.
Dependency folders, build output, private settings, and graph caches are excluded.

## Optional Storybook profile

Add `--with-storybook` during generation to add these files:

- `.storybook/main.ts`
- `.storybook/preview.ts`
- `src/shared/ui/Button.stories.tsx`

The profile also adds pinned Storybook dependencies and `storybook` and `storybook:build` scripts to `package.json`.
The generated manifest records the selected profile. The default does not include these files or packages.
Run the application build before `npm run storybook:build`; the application build clears `dist/storybook`.

Generate an exact current tree with `node scripts/scaffold.mjs --name my-app --tree` from this skill directory.
Append `--with-storybook` to inspect the optional profile.
