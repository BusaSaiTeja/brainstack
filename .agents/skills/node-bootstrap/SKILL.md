---
name: node-bootstrap
description: Scaffold or adopt a standalone Node.js ESM backend service (HTTP API, OIDC/BFF gateway, or Redis-backed broker) with fail-closed startup configuration, health/readiness probes, graceful shutdown, RFC 9457 problem+json errors, and deterministic node:test checks.
---

## Purpose

Establish a minimal, production-shaped Node.js backend service foundation with explicit boundaries before adding business endpoints or integrations.

## Triggers

Use for a new Node.js HTTP backend service or to adopt Dev Brain boundaries into an existing Node.js backend. Route ongoing endpoint, store, or upstream changes to `node-slice`.

## Inputs

- Runtime Node LTS target (for example Node 24), service mount path, listener topology (single public port or split browser + internal/machine port), state store choice, and approved identity contract.
- For adoption, the existing entry point, config loader, HTTP handlers, store adapter, deploy configs, and test scripts.

## Applicable profiles

The candidate `backend-node-service` profile records the runtime and package baseline. Read `rules/stack/node-service.md` and `rules/platform/backend.md` from the pinned resource root.

## Authority

Write the selected project files. Infrastructure, secret provisioning, reverse-proxy changes, and identity-provider configuration require separate authorization.

## Procedure

1. Pin one active Node LTS major in `.node-version` and `package.json` `engines.node`, using `"type": "module"` and a committed `package-lock.json` (`NODE-01`).
2. Reuse existing source layouts during adoption. For greenfield services, copy [the starter fixture](templates/project/) into the project root.
3. Isolate startup validation (`src/config.js`) from HTTP routing (`src/http.js`) and lifecycle wiring (`src/main.js`). Fail closed on missing or invalid settings (`NODE-02`).
4. Expose `/health/live` and `/health/ready`, structured JSON logs without secrets or sensitive query strings, `application/problem+json` error handling, and clean `SIGTERM`/`SIGINT` shutdown (`NODE-04`, `NODE-09`, `NODE-10`, `NODE-11`).
5. Add deterministic `node --test` coverage for config validation, HTTP error shapes, method checks, and readiness failure before writing domain slices (`NODE-12`).
6. Run `node --check src/main.js && node --test` (or `npm run check`) and establish `docs-scaffold` / `docs-context` if the repository lacks documentation structure.

## Outputs

Pinned `.node-version`, `package.json`, `.env.example`, modular `src/` entrypoint/config/http files, and deterministic `node:test` baseline checks.

## Checks

Confirm `node --check src/main.js` and `node --test` exit `0` against the baseline fixture. Report any unexercised external store, identity provider, or host check as `NOT RUN`.

## Failure handling

Record missing runtime, store, or identity decisions as `GAP` items with an owner role. Do not invent default secrets, issuer URLs, or proxy hostnames.

## Owner

Dev Brain maintainer. Product technical owner approves runtime and deployment choices.

## Provenance

Authored for Dev Brain from the Nalsoft IAM Node.js gateway service (`nalsoft-sso-service`) and `rules/stack/node-service.md`. Fixture tests cover local loopback behavior only.

<!-- dev-brain:export -->
## Exported shared resources

Repository paths named in this skill resolve inside this folder under `shared/`.

| Repository path | Exported copy |
|---|---|
| `DEV-BRAIN-PLAN.md` | `shared/DEV-BRAIN-PLAN.md` |
| `profiles/documents/catalog.json` | `shared/profiles/documents/catalog.json` |
| `profiles/documents/design-brainstorm-page.md` | `shared/profiles/documents/design-brainstorm-page.md` |
| `profiles/documents/nalsoft-structure.json` | `shared/profiles/documents/nalsoft-structure.json` |
| `profiles/documents/test-cases.md` | `shared/profiles/documents/test-cases.md` |
| `profiles/documents/test-plan.md` | `shared/profiles/documents/test-plan.md` |
| `profiles/documents/test-report.md` | `shared/profiles/documents/test-report.md` |
| `profiles/documents/timecapture-structure.json` | `shared/profiles/documents/timecapture-structure.json` |
| `profiles/documents/uat.md` | `shared/profiles/documents/uat.md` |
| `rules/global.md` | `shared/rules/global.md` |
| `rules/organizations/nalsoft.md` | `shared/rules/organizations/nalsoft.md` |
| `rules/platform/backend.md` | `shared/rules/platform/backend.md` |
| `rules/platform/mobile.md` | `shared/rules/platform/mobile.md` |
| `rules/platform/web.md` | `shared/rules/platform/web.md` |
| `rules/stack/flutter.md` | `shared/rules/stack/flutter.md` |
| `rules/stack/mcp-fastmcp.md` | `shared/rules/stack/mcp-fastmcp.md` |
| `rules/stack/nextjs.md` | `shared/rules/stack/nextjs.md` |
| `rules/stack/node-service.md` | `shared/rules/stack/node-service.md` |
| `rules/stack/oracle-ords.md` | `shared/rules/stack/oracle-ords.md` |
| `rules/stack/react-pwa.md` | `shared/rules/stack/react-pwa.md` |
| `rules/stack/react.md` | `shared/rules/stack/react.md` |
| `rules/standards/api.md` | `shared/rules/standards/api.md` |
| `rules/standards/compatibility.md` | `shared/rules/standards/compatibility.md` |
| `rules/standards/design.md` | `shared/rules/standards/design.md` |
| `rules/standards/identity.md` | `shared/rules/standards/identity.md` |
| `rules/standards/offline-sync.md` | `shared/rules/standards/offline-sync.md` |
| `rules/universal/change-authority.md` | `shared/rules/universal/change-authority.md` |
| `rules/universal/evidence.md` | `shared/rules/universal/evidence.md` |
| `rules/universal/security.md` | `shared/rules/universal/security.md` |
| `workflow/auto-routing.md` | `shared/workflow/auto-routing.md` |
| `workflow/branching-and-environments.md` | `shared/workflow/branching-and-environments.md` |
| `workflow/code-review.md` | `shared/workflow/code-review.md` |
| `workflow/design.md` | `shared/workflow/design.md` |
| `workflow/documentation.md` | `shared/workflow/documentation.md` |
| `workflow/release-backend.md` | `shared/workflow/release-backend.md` |
| `workflow/release-mcp.md` | `shared/workflow/release-mcp.md` |
| `workflow/release-mobile.md` | `shared/workflow/release-mobile.md` |
| `workflow/release-node-service.md` | `shared/workflow/release-node-service.md` |
| `workflow/release-web.md` | `shared/workflow/release-web.md` |
| `workflow/task-routing.md` | `shared/workflow/task-routing.md` |
