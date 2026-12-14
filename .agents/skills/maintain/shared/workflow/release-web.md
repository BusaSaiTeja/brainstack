# Web release: React SPA/PWA and Next.js on a VM

Applies to the `web-react`, `web-react-pwa`, and `web-nextjs` profiles. Execution skill: `react-sdlc/react-ship`.
Source: [plan section 6](../DEV-BRAIN-PLAN.md#6-verification-delivery-and-operations). Branch and trust rules: [branches and environments](branching-and-environments.md).
Rules: [web platform](../rules/platform/web.md), [React](../rules/stack/react.md), [React PWA](../rules/stack/react-pwa.md), [Next.js](../rules/stack/nextjs.md).

**Capability status:** `candidate`. Recorded VM promotion and recovery is a [phase 5](../DEV-BRAIN-PLAN.md#8-implementation-phases) deliverable. Status: `NOT RUN`.

```text
PR checks -> reviewed revision -> identified image -> TEST -> UAT -> promote accepted digest -> smoke -> observe
                                   (build once)                                                    |
                                                         restore prior accepted image <-- when appropriate
```

## Pipeline steps

| Step | Action | Workflow or skill | PASS evidence |
|---|---|---|---|
| 1. PR checks | Types, lint/boundaries, tests, contract/migration/traceability checks, production build. | [reusable-web-verify.yml](../.github/workflows/reusable-web-verify.yml), `react-sdlc/react-verify` | Every required check `PASS`; no skipped check counts as a pass. |
| 2. Reviewed revision | Merge after review of the final content. | `sdlc-core/code-review` | Review record bound to the merged revision (GLOBAL-09). |
| 3. Identified image | Build once from the reviewed revision. Push an immutable tag. Record the digest. | [reusable-web-deploy.yml](../.github/workflows/reusable-web-deploy.yml) | Digest, source commit, brain/profile version. |
| 4. TEST | Deploy by digest. Run candidate checks, then the route check. | `reusable-web-deploy.yml` | Candidate and route checks `PASS`. |
| 5. UAT | Deploy the same digest. Run business scenarios. | `docs-architect/docs-test-plan` ([UAT template](../profiles/documents/uat.md)) | `business-owner` decision recorded. |
| 6. Concurrency check | Audit `W -> lambda -> L -> Proof` (`WEB-16`): upstream `keepalive`, retry/shell/reconnect bounds, `limit_req`, `worker_connections` + `ulimit -n`, aligned timeouts, and zero active mocks before PROD. | `sdlc-core/performance-review` | Proxy config check (`nginx -T`, `ulimit -n`), clean trace, and burst test `PASS`. |
| 7. Promote | Deploy the accepted digest to PROD through the protected environment. | `reusable-web-deploy.yml` | `release-owner` approval recorded. |
| 8. Smoke and observe | Check the externally served route, version, headers, errors, and health. | `sdlc-core/maintain` | Observation result in the release record. |

## Retained Portal VM shape

[Certain] Source: `nalsoft-portal/.github/workflows/deploy-test.yml` and `scripts/vm-deploy.sh`, inspected 2026-11-12.

```text
GitHub-hosted build job        VM self-hosted runner (outbound only)              GitHub-hosted tag job
checks, build, push    ---->   pull image -> candidate on loopback port    ---->  move convenience tag
image by commit tag            -> health/static/gateway checks -> swap live       after the VM accepts
                               -> route check through host nginx
```

- The VM runner dials out to GitHub. No inbound deployment port is needed.
- Gateway credentials stay in a root-owned file on the VM (ID-03, SEC-10).
- The swap job fetches one script at the deployed commit. The VM needs no repository checkout.
- One concurrency group serializes deployments; it never cancels a running swap.

Keep this shape during adoption. Close these gaps before claiming the capability:

| Observed behavior | Required treatment |
|---|---|
| The script removes the live container before it starts the new one. | Record the downtime window. Do not promise zero downtime without measuring the routing mechanism. |
| Rollback restores the image reference read from the running container, which is a tag. | Record the accepted digest. Restore by digest. |
| A first deployment has no previous image. | Document manual first-deploy recovery in the runbook. |
| No production workflow exists. | Keep the GAP in [branches and environments](branching-and-environments.md#branch-model). |

## Static server and reverse proxy

- Serve the Vite production `dist/` through the selected static server and reverse proxy. React alone needs no Node production runtime.
- Route same-origin API calls through the reverse proxy. Inject gateway credentials on the server side only (ID-03).
- Serve the SPA entry for direct routes. Return real 404 responses for missing assets.
- Mark hashed assets immutable. Serve the entry page and runtime configuration without long-lived caching.
- Set transport and security headers, CSP, and cache policy (SEC-05). Run the server as an unprivileged user.
- Expose a health endpoint. Check readiness against the gateway, not only the static server.
- Harden proxy and client concurrency in `W -> lambda -> L -> Proof` order (`WEB-16`): enable static `upstream` `keepalive`, enforce single-owner non-compounding retries, remove heavy fetches from global app-shell mounts, disable reconnect/focus herds and export blob auto-retries, add edge `limit_req` (`429 Retry-After`) + gzip `application/problem+json`, align `worker_connections` with OS `ulimit -n` and `proxy_read_timeout < client timeout`, and clear all mock interceptors before staged load runs.

## Next.js mode branches

Select one mode in the profile. Validate scripts against it. See the [audit](../docs/flutter-nextjs-audit.md#nextjs-requirements-to-close).

| Mode | Artifact | Runtime | Required checks |
|---|---|---|---|
| Static export | `out/` | Static server, same as the Vite route | Generated dynamic routes, asset paths, metadata, canonical URLs, redirects, 404s. |
| Node server | Server build output | Node process behind the reverse proxy | Health, process lifecycle, environment/secret boundary, per-user cache isolation, direct routes. |

- [Certain] The audited reference pairs `output: "export"` with a `next start` script. Static mode must not use `next start`.
- A separate runtime, such as a PHP form handler, needs its own staging integration check.

## PWA additions

- Old cached clients keep running after a release. Keep the API compatible with every supported cached version.
- Test a worker update with active drafts and pending writes. Never discard unsent work.
- Follow [offline-sync rules](../rules/standards/offline-sync.md) and [compatibility rules](../rules/standards/compatibility.md).

## Recovery

| Situation | Action |
|---|---|
| Candidate fails checks | Stop. The live version stays unchanged. |
| Live version fails after the swap | Restore the previous accepted image by digest. Run the same checks. |
| Release depended on an incompatible API or data change | Do not restore the image alone. Use forward repair and the [backend route](release-backend.md). |
| PWA clients already cached the new version | [Likely] Restoring the image does not revert installed workers. Ship a forward fix with a new worker. |

Rehearse restoration in TEST before you claim recovery. Record the rehearsal as evidence.

## Release record

Write `docs/12-deployment/releases/<RELEASE-ID>.md` with `docs-architect/docs-deployment`.
Record artifact digest, source commit, brain/profile version, supported client/API/data versions, migration order, configuration, owner, recovery route, and observation result.
