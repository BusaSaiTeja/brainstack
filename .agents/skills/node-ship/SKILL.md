---
name: node-ship
description: Package, stage, and deploy a verified Node.js backend service with hardened systemd/nginx or non-root container config, protected secret files, loopback readiness checks, W -> lambda -> L -> Proof concurrency validation, and artifact rollback.
---

## Purpose

Deliver a reviewed Node.js backend service to TEST or PROD with protected credentials, proxy isolation, readiness checks before cutover, and a rehearsed rollback path.

## Triggers

Use after `node-sdlc/node-verify` reports `GATE-PASS` and `sdlc-core/code-review` reports `SHIP`, when preparing or updating `systemd`, `nginx`, container images, or release records for a Node.js backend service.

## Inputs

- Verified revision (`package.json`, `package-lock.json`, `src/`, `deploy/`), target `serviceHosting` mode (`systemd-nginx` or `container`), host URLs, port numbers, and secret-store locations.
- Existing runbook at `docs/12-deployment/runbook.md` and prior release records.

## Applicable profiles

Use `backend-node-service` and `workflow/release-node-service.md` from the pinned resource root.

## Authority

Prepare deployment templates and release records locally. Provisioning host secrets, reloading `systemd`/`nginx`, swapping containers, or promoting to PROD requires explicit human approval (`CHANGE-07`).

## Procedure

1. Confirm `node-sdlc/node-verify` `GATE-PASS` (`npm ci --omit=dev` + `npm run check`) and `sdlc-core/dependency-audit` clean on the release commit.
2. Provision runtime config and secrets outside git using `templates/` as references: protected environment file and separate `0640` `*_FILE` secret files owned by `root:<service-group>` (`SEC-10`, `NODE-02`).
3. Harden the runtime boundary: dedicated unprivileged user (`systemd` `NoNewPrivileges=true`, `ProtectSystem=strict`, `UMask=0077` or non-root container `USER node`), with internal/machine ports bound to `127.0.0.1` only (`NODE-03`, `NODE-11`).
4. Harden the reverse proxy in `W -> lambda -> L -> Proof` order (`NODE-08`, `BACK-18`): static `upstream` with `keepalive` (`W`), `limit_req_zone` (`429`) and explicit `404` blocking internal/machine paths (`lambda`), `worker_connections` + `ulimit -n` + `proxy_read_timeout < client timeout` and `server.keepAliveTimeout` > proxy idle (`L`), and `error_log ... crit` / custom `log_format` omitting query strings (`NODE-10`).
5. Start the candidate service and poll loopback `/health/ready` (`200`) before running `nginx -t && systemctl reload nginx` or swapping the live container. Record any service swap downtime window honestly (`workflow/release-node-service.md`).
6. Verify external routes, cookies, headers, secret/query redaction in logs, real-store connectivity, and `REDIS_KEY_PREFIX` coordination when session formats changed. Write `docs/12-deployment/releases/<RELEASE-ID>.md`.

## Outputs

Deployment templates (`systemd` unit, `nginx` http + location configs, `Dockerfile`, `.env.example`), smoke-check steps, rollback instructions, and `docs/12-deployment/releases/<RELEASE-ID>.md`.

## Checks

Confirm `nginx -t` exits `0`, `/health/ready` returns `200`, internal routes return `404` on the public proxy port, and logs omit query strings and tokens. Report unexecuted target-VM checks as `NOT RUN`.

## Failure handling

If the candidate fails `/health/ready`, stop without modifying the live service or proxy. If live cutover fails, restore the previous release commit/image ID and reload, then re-verify readiness.

## Owner

Release and operations owners approve host promotions and secrets.

## Provenance

Authored for Dev Brain from `nalsoft-sso-service/deploy/` (`nalsoft-sso-test.service`, `nalsoft-sso-test.http.nginx`, `nalsoft-sso-test.locations.nginx`) and `workflow/release-node-service.md`. Target VM checks remain product-specific evidence.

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
