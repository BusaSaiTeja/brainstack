# Node.js backend service release

Applies to the `backend-node-service` profile. Execution skill: `node-sdlc/node-ship`.
Related: [Node.js service rules](../rules/stack/node-service.md), [backend obligations](../rules/platform/backend.md), [identity contract](../rules/standards/identity.md), [API contract](../rules/standards/api.md), [compatibility rules](../rules/standards/compatibility.md).

**Capability status:** `candidate`. Target VM and container deployments remain product-level acceptance work.

```text
node-verify (GATE-PASS) -> reviewed artifact -> stage/image + protected secret files
  -> loopback readiness check -> proxy config check -> concurrency audit (W -> lambda -> L -> Proof)
  -> live cutover -> smoke + log redaction check -> observe (or restore previous artifact)
```

## Release pipeline

| Step | Action | Skill or tool | PASS evidence |
|---|---|---|---|
| 1. Local gate | Syntax check (`node --check`), unit/contract tests (`node --test`), `secret-scan`, conditional `dependency-audit`. | `node-sdlc/node-verify` | `GATE-PASS` bound to the release manifest fingerprint. |
| 2. Real-store integration | Exercise atomic store transitions, TTLs, and outage fail-closed paths against a real store (for example Redis via `TEST_REDIS_URL_FILE`). | `node-sdlc/node-verify` | Real-store suite exit `0`; recorded separately from synthetic runs. |
| 3. Reviewed artifact | Merge reviewed revision; stage immutable code/container digest and exact lockfile (`npm ci --omit=dev`). | `sdlc-core/code-review` | Review record bound to the final content fingerprint. |
| 4. Secret & host permissions | Provision env/secret files outside repo (`root:<svc-group>`, mode `0640`, protected parent dir) and dedicated unprivileged user. | `node-sdlc/node-ship` | Host permission check confirms zero world-readable secrets (`SEC-10`). |
| 5. Candidate & readiness | Start candidate service (or loopback container port) and poll `/health/ready` before exposing edge traffic. | `node-sdlc/node-ship` | `200` on `/health/ready`; prior artifact stays untouched if candidate fails. |
| 6. Edge proxy & concurrency | Audit `W -> lambda -> L -> Proof` (`BACK-18`): static `upstream` `keepalive`, `limit_req` (`429`), `worker_connections` + `ulimit -n`, aligned timeouts (`client > proxy > service > upstream`), internal-route `404` on public port, and scrubbed logs. | `sdlc-core/performance-review`, `node-sdlc/node-ship` | `nginx -t` exit `0`, live `404` on internal paths, log inspection omits query/tokens, staged load `PASS`. |
| 7. Cutover & smoke | Reload proxy or swap container, record downtime window (if any), and verify external routes, cookies, headers, and sign-in/sign-out end to end. | `node-sdlc/node-ship`, `sdlc-core/maintain` | External HTTP checks `PASS`; observation recorded. |

## Hosting modes

| Mode | Runtime unit | Secret delivery | Rollback artifact |
|---|---|---|---|
| `systemd-nginx` | Hardened `systemd` unit (`User`, `NoNewPrivileges`, `ProtectSystem=strict`, `UMask=0077`) behind host `nginx` | Root-owned env + `*_FILE` secrets (`0640`, group `<svc>`) | Previous release archive/commit directory + prior `nginx` snippet backup |
| `container` | Non-root `node:<lts>-alpine` image (`USER node`, multi-stage verified build) behind host `nginx`/LB | Host-mounted read-only secret files or protected `--env-file` | Previous accepted image ID stored before swap |

## Concurrency and state migration

Apply `W -> lambda -> L -> Proof` before widening process, socket, or store ceilings (`NODE-08`, `BACK-18`):

1. **Cut latency (`W`):** Keep static `upstream` `keepalive` active between proxy and Node, combine multi-step Redis mutations into single atomic Lua/`EVAL` round trips, avoid synchronous file reads on hot paths, and reuse discovered metadata/JWKS caches.
2. **Cut fake load (`lambda`):** Rate-limit auth/exchange endpoints at both nginx (`limit_req_zone` -> `429`) and service slots (`admit`), disable stacked client retries on auth/POST paths (`ID-08`), and bound background sync/watcher intervals.
3. **Scale concurrency (`L`):** Align timeout budgets (`browser/caller > nginx proxy_read_timeout > Node request/handler deadline > Redis/upstream AbortSignal.timeout`), keep Node `server.keepAliveTimeout` slightly above nginx upstream keepalive timeout to avoid `502` races, and verify `worker_connections` <= OS `ulimit -n`.
4. **Prove (`Proof`):** Run without mocks, verify `$request_id` correlation across nginx access logs and Node JSON logs (confirming secrets and sensitive query strings stay redacted), and validate graceful `SIGTERM` drain plus staged burst load.

**Session/key format upgrades:** When changing stored session or token schemas, bump `REDIS_KEY_PREFIX` (or namespace) and switch all service instances together so active sessions fail closed and re-authenticate cleanly rather than misreading old payloads.

## Recovery

- **Candidate fails readiness:** Stop; remove/halt candidate without touching the live service or proxy config.
- **Live cutover fails:** Restore the previous release directory/symlink or previous image ID and reload `systemd`/container + `nginx`, then re-run `/health/ready` and external smoke checks.
- **Schema or coupled backend mismatch:** Coordinate forward repair with [backend release](release-backend.md) before restoring older service code.
- **Exposed credential or token:** Rotate and revoke immediately (`SEC-10`); restarting does not invalidate leaked secrets.

Write release records at `docs/12-deployment/releases/<RELEASE-ID>.md` using `docs-architect/docs-deployment`.
