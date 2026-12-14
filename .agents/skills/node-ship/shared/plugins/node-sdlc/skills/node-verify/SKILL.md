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
