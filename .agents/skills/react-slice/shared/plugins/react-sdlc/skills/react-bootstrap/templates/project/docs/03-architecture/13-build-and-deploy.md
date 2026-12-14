# 13. Build and Deployment

[Previous](12-testing-and-quality.md) | [Index](README.md) | [Next](14-your-first-change.md)

Vite creates static browser assets. TypeScript validation runs before the production bundle is accepted.
Application and Node tooling use separate TypeScript configurations under the root configuration.
Runtime browser configuration is public and must contain no credentials.

Use `npm run build` and `npm run preview` to inspect the generated artifact locally.
A container configuration supports static hosting; the deployment destination remains a GAP.
Verify direct route loads, base paths, API origin, cache headers, and failure behavior in the selected environment.

The [deployment runbook](../12-deployment/runbook.md) owns release, rollback, secrets, observability, and recovery decisions.
A CI check does not establish a deployment, and local preview does not establish a production environment.
