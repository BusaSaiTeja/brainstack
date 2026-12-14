# Deployment and Recovery Runbook

Status: local build guidance. No hosting destination or release authority is configured.

## Known build path

After committing the initial lockfile, run `npm ci`, `npm run check`, and `npm run build`.
Vite produces static assets. Use `npm run preview` for local inspection.
Browser runtime configuration is public and must not contain credentials.

## Decisions before deployment

| Decision | Owner | Acceptance condition |
| --- | --- | --- |
| Hosting and base path | GAP — operations | Direct loads and asset URLs work at the chosen location |
| API routing and TLS | GAP — backend and operations | Origin, proxy, certificates, and failures are verified |
| Identity and secrets | GAP — security and operations | Approved session flow and server secrets are verified |
| Release | GAP — delivery and operations | Artifact identity, promotion, and rollback are repeatable |
| Observability | GAP — operations | Health, logs, alerting, and support ownership are defined |
| Recovery | GAP — operations and data owner | Restore or forward recovery is tested |

## Release evidence

Verify Home, direct loads, unknown routes, runtime settings, API behavior, and relevant access boundaries.
Record artifact version and environment without logging credentials.
If a release depends on migrations, verify compatibility and recovery before promotion.

`Dockerfile`, `docker/entrypoint.sh`, and `docker/nginx.conf.template` provide static hosting mechanisms.
The optional API upstream must be configured before API calls can succeed.
They do not establish a production environment.
Do not call a CI check a deployment unless release and smoke checks actually ran.
