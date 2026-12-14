# Deployment Routing

Local development and static builds are available.
Hosting, external services, identity, secrets, release authority, and recovery remain GAPs.

| Question | Source or document |
| --- | --- |
| Build and preview | `package.json`, `vite.config.ts`, [build guide](../docs/03-architecture/13-build-and-deploy.md) |
| Runtime settings | `public/config.js`, `src/shared/config/env.ts` |
| Containers | `Dockerfile`, [runbook](../docs/12-deployment/runbook.md) |
| Release and recovery | [Deployment](../docs/12-deployment/runbook.md) |
| Secrets | [Security decisions](../docs/05-security/README.md) |

Browser settings are public.
Configure secrets only at the selected server boundary.
A local build does not prove a production environment.
