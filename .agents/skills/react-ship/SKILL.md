---
name: react-ship
description: "Use to build, tag, push, and deploy a verified React (Vite) or Next.js web image to a VM. Checks a candidate container on a loopback port before it replaces the live container, records the previous image ID and the service gap, and documents restore steps. The swap has a service gap; it never claims zero downtime. Runs through deploy-web.ps1 (Windows) or deploy-web.sh (Linux/CI). Use after react-verify reports GATE-PASS."
---

# react-ship

**Verb: release.** Workflow authority: `workflow/release-web.md`. Rules: `rules/stack/react.md`, `rules/standards/identity.md`.

## Release flow

```text
Workstation / CI
[typecheck + lint + test + build]  (react-verify GATE-PASS on the same commit)
        |
        v
[docker build -f $DOCKERFILE]  builder -> verifier (tests) -> runner
        |                      the runner copies from the verifier, so failed tests block the image
        v
[docker push <image>:<git-sha> and :latest]
        |
        v  SSH to target host
+------------------------------------------------------------------+
| 1. docker pull <image>:<git-sha>; resolve the image ID           |
| 2. Run the candidate on 127.0.0.1:CANDIDATE_PORT                 |
| 3. Poll /healthz on the candidate (10 attempts)                  |
|    |-- FAIL -> remove candidate; live container stays unchanged  |
|    `-- PASS -> record previous image ID to previous_image        |
|               remove live container   <-- service gap starts    |
|               start new container on HOST_PORT                  |
|               poll /healthz on HOST_PORT  <-- service gap ends  |
|               FAIL -> print the restore command, exit 1         |
+------------------------------------------------------------------+
```

**Downtime, stated honestly.** The script removes the live container before it starts the new one.
Every release therefore has a service gap. The remote log records its start and end timestamps.
Do not claim zero downtime. That claim needs a routing layer with two upstreams and a measured cut-over.
Record the gap in the release record (`docs/12-deployment/releases/<RELEASE-ID>.md`).

## Deployment profiles

Set `DEPLOY_PROFILE` and `DOCKERFILE` in `.deploy.env`.

| `DEPLOY_PROFILE` | Build output | Runtime | Container port | Dockerfile | Status |
|---|---|---|---|---|---|
| `vite-static` | `dist/` | `nginxinc/nginx-unprivileged:alpine3.22` | 8080 | Generated project `Dockerfile`, or `templates/Dockerfile.vite` | Retained; container NOT RUN in this repository |
| `nextjs-static` | `out/` (`output: 'export'`) | nginx, `templates/nginx.nextjs-static.conf` | 8080 | `templates/Dockerfile.nextjs-static` | Authored, not verified |
| `nextjs-node` | `.next/standalone` (`output: 'standalone'`) | `node:24-alpine`, user `nextjs` | 3000 | `templates/Dockerfile.nextjs` | Authored, not verified |

All profiles expose `/healthz`. The Next.js node-server template ships `src/app/healthz/route.ts`.
The Next.js profiles are authored for Dev Brain and have no fixture or container evidence yet.
Report their container, health, and route checks as `NOT RUN` until a real run records evidence.

## Invariants

1. **One Node version.** `.nvmrc` owns it (24). Every `FROM node:` line, CI `node-version`, and `engines` use the same major.
2. **Verification in the image chain.** Each Dockerfile's runner copies its artifact from the verifier stage, never directly from the builder.
3. **One runtime-config owner (Vite).** The project's `docker/entrypoint.sh` writes `window.__ENV__`, which `src/shared/config/env.ts` validates.
   The credential-proxy variant (`templates/entrypoint.sh` + `templates/nginx.conf.template`) writes the same shape. It replaces the project's two `docker/` files; it never adds a second global.
4. **No build secrets.** `dist/` and `out/` never contain backend credentials. Values go through `jq`, never string substitution into JavaScript.
5. **Gateway credentials stay server-side.** The credential-proxy nginx template injects them inside the container network (ID-03).
6. **Cache segregation.** Entry HTML and `config.js` are `no-store`/`no-cache`; hashed assets are immutable.
7. **Unprivileged execution.** `nginx` on 8080 or `nextjs` on 3000.
8. **Next.js static export has no server.** It cannot hold secrets, per-request data, or `next start`. `react-verify` rejects a mismatched script.
9. **Next.js node-server secrets** arrive as runtime environment variables, never as `NEXT_PUBLIC_*` values.

## Quick start

1. Copy `templates/.deploy.env.example` to `.deploy.env` in the project root. Keep it out of Git.
2. Set `DOCKER_USER`, `IMAGE_NAME`, `VM_USER`, `VM_HOST`, `VM_KEY_PATH`, `CONTAINER_NAME`, `HOST_PORT`, `CANDIDATE_PORT`, `APP_BASE_PATH`.
3. Set `DEPLOY_PROFILE` and `DOCKERFILE`. For Next.js, copy the matching Dockerfile (and static nginx file) to the project root.
4. Put the container environment file at `/etc/<CONTAINER_NAME>/env` on the VM, readable only by the deploy user.
5. Run `.\scripts\deploy-web.ps1` (Windows) or `./scripts/deploy-web.sh` (Linux, macOS, CI).

Flags: `-SkipLocalGates` / `SKIP_LOCAL_GATES=true` relies on recorded CI evidence for the same commit.
`-AllowDirtyDeploy` / `ALLOW_DIRTY_DEPLOY=true` permits uncommitted or untracked files. The build context includes them, so record why.

## Release checks

| Check | PASS condition | When unavailable |
|---|---|---|
| `react-verify` gate | `GATE-PASS` on the release commit | Block the release |
| Next.js `hydration`, `direct-routes` | Browser run against the built artifact in its hosting mode | `NOT RUN`; block the release until evidence exists |
| Candidate health | `/healthz` returns 200 on the loopback port | Script stops; live container unchanged |
| Live health after swap | `/healthz` returns 200 on `HOST_PORT` | Script prints the restore command and exits 1 |
| Externally served route | Route, version, headers, and gateway checked through the host proxy | `NOT RUN`; record it |

## Recovery

The script stores the previous **image ID** in `/etc/<CONTAINER_NAME>/previous_image`.
An image ID does not move like a tag. It restores only while that image remains on the host; do not prune it before the release is accepted.
`previous_image_ref` keeps the tag for reading only.

```bash
PREV_IMAGE=$(cat /etc/<CONTAINER_NAME>/previous_image)
docker rm -f <CONTAINER_NAME>
docker run -d --name <CONTAINER_NAME> \
  --restart unless-stopped \
  -p <HOST_PORT>:<CONTAINER_PORT> \
  --env-file /etc/<CONTAINER_NAME>/env \
  "$PREV_IMAGE"
curl --fail http://127.0.0.1:<HOST_PORT>/healthz
```

`<CONTAINER_PORT>` is 8080 for static profiles and 3000 for `nextjs-node`.

| Situation | Action |
|---|---|
| First deployment | `previous_image` is `none`. Recovery is manual; document it in the runbook. |
| Release depended on an incompatible API or data change | Do not restore the image alone. Use forward repair (`workflow/release-backend.md`). |
| Next.js static export | Restore the previous image; cached HTML revalidates on the next load (`no-cache`). |
| Next.js node-server | Restore the previous image; confirm health and that no per-user data cached by the new version leaks. |

Rehearse restoration in TEST before claiming recovery. Record the rehearsal as evidence.
Container builds and VM runs were `NOT RUN` while authoring this skill; no Docker engine evidence exists in this repository.

<!-- dev-brain:export -->
## Exported shared resources

Repository paths named in this skill resolve inside this folder under `shared/`.

| Repository path | Exported copy |
|---|---|
| `DEV-BRAIN-PLAN.md` | `shared/DEV-BRAIN-PLAN.md` |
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
