---
name: node-verify
description: Verify a Node.js backend service diff before reporting IMPLEMENTED — runs change-manifest checks, node --check syntax verification, node --test / npm run check, optional diff-scoped lint, always-on secret scanning, and conditional dependency auditing in the four-state gate table.
---

## Purpose

Report honestly which verification checks ran against the exact manifest fingerprint of a Node.js backend service without letting skipped or synthetic checks pass as live production proof.

## Triggers

Use after `node-bootstrap`, `node-slice`, or any change to `src/`, `test/`, `package.json`, `deploy/`, or configuration in a Node.js backend service before code review and release.

## Inputs

Repository root, optional explicit `--diff-path` or `--base` ref, `package.json` scripts, and the change manifest from `plugins/sdlc-core/skills/evidence-contract/scripts/change-manifest.mjs`.

## Applicable profiles

Use `backend-node-service` or any repository adopting `rules/stack/node-service.md` (alongside `sdlc-core/secret-scan` and `sdlc-core/dependency-audit`).

## Authority

Read-only execution of local syntax checks, test suites, secret scans, and dependency audits. Never mutates source files, lockfiles, git state, or remote environments.

## Procedure

1. Run `scripts/gate.ps1` (Windows) or `scripts/gate.sh` (Linux/macOS/CI), which delegates to `scripts/gate.mjs` and binds results to the current change manifest (`change-manifest.mjs`).
2. `gate.mjs` verifies `node --check` over changed/entry `.js`/`.mjs`/`.cjs` files, executes `npm run check` or `npm test` (`node --test`), and runs `eslint` only when `eslint.config.*` is present (`NOT APPLICABLE` otherwise; `NOT RUN` if configured without installed modules).
3. Run `sdlc-core/secret-scan` (`scripts/scan-secrets.ps1`) across all changed and untracked files, including `.env*`, `deploy/`, and any `database/` `.sql` files.
4. Run `sdlc-core/dependency-audit` (`scripts/dependency-audit.ps1`) when the manifest touches `package.json`, `package-lock.json`, `.npmrc`, `Dockerfile*`, or CI workflows (`SKIPPED` when untouched, never `PASS`).
5. Record live-store (for example `TEST_REDIS_URL_FILE`), external identity/API, and staging proxy checks separately; synthetic unit doubles never turn `live-integration` into `PASS`.

## Outputs

The four-state Markdown gate table (`PASS`, `FAIL`, `NOT RUN`, `NOT APPLICABLE`) bound to the manifest fingerprint, failing lines verbatim on failure, and one terminal verdict: `GATE-PASS`, `GATE-FAIL: <check>`, or `GATE-INCOMPLETE: <check>`.

## Checks

A `PASS` requires exit code `0` and real command execution. Missing `node_modules` (when dependencies are declared), missing `package.json`, or unavailable test scripts emit `NOT RUN` (`GATE-INCOMPLETE`, exit `2`).

## Failure handling

If any required check reports `FAIL`, route verbatim failing lines back to implementation. If a required check reports `NOT RUN`, stop with `GATE-INCOMPLETE` and state the missing prerequisite.

## Owner

Technical owner for local gates; operations and environment owners for live-store and staging checks.

## Provenance

Authored for Dev Brain following `plugins/react-sdlc/skills/react-verify/SKILL.md` and `plugins/sdlc-core/skills/evidence-contract/SKILL.md`.

<!-- dev-brain:export -->
## Exported shared resources

Repository paths named in this skill resolve inside this folder under `shared/`.

| Repository path | Exported copy |
|---|---|
| `DEV-BRAIN-PLAN.md` | `shared/DEV-BRAIN-PLAN.md` |
| `plugins/node-sdlc/skills/node-verify/SKILL.md` | `shared/plugins/node-sdlc/skills/node-verify/SKILL.md` |
| `plugins/node-sdlc/skills/node-verify/scripts/gate.mjs` | `shared/plugins/node-sdlc/skills/node-verify/scripts/gate.mjs` |
| `plugins/node-sdlc/skills/node-verify/scripts/gate.ps1` | `shared/plugins/node-sdlc/skills/node-verify/scripts/gate.ps1` |
| `plugins/node-sdlc/skills/node-verify/scripts/gate.sh` | `shared/plugins/node-sdlc/skills/node-verify/scripts/gate.sh` |
| `plugins/node-sdlc/skills/node-verify/scripts/gate.test.mjs` | `shared/plugins/node-sdlc/skills/node-verify/scripts/gate.test.mjs` |
| `plugins/react-sdlc/skills/react-verify/SKILL.md` | `shared/plugins/react-sdlc/skills/react-verify/SKILL.md` |
| `plugins/react-sdlc/skills/react-verify/scripts/change-manifest.mjs` | `shared/plugins/react-sdlc/skills/react-verify/scripts/change-manifest.mjs` |
| `plugins/react-sdlc/skills/react-verify/scripts/gate.mjs` | `shared/plugins/react-sdlc/skills/react-verify/scripts/gate.mjs` |
| `plugins/react-sdlc/skills/react-verify/scripts/gate.ps1` | `shared/plugins/react-sdlc/skills/react-verify/scripts/gate.ps1` |
| `plugins/react-sdlc/skills/react-verify/scripts/gate.sh` | `shared/plugins/react-sdlc/skills/react-verify/scripts/gate.sh` |
| `plugins/react-sdlc/skills/react-verify/scripts/gate.test.mjs` | `shared/plugins/react-sdlc/skills/react-verify/scripts/gate.test.mjs` |
| `plugins/sdlc-core/skills/evidence-contract/SKILL.md` | `shared/plugins/sdlc-core/skills/evidence-contract/SKILL.md` |
| `plugins/sdlc-core/skills/evidence-contract/scripts/change-manifest.mjs` | `shared/plugins/sdlc-core/skills/evidence-contract/scripts/change-manifest.mjs` |
| `plugins/sdlc-core/skills/evidence-contract/scripts/change-manifest.test.mjs` | `shared/plugins/sdlc-core/skills/evidence-contract/scripts/change-manifest.test.mjs` |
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
