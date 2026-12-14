# {{PROJECT_NAME}}

Next.js App Router scaffold. Hosting mode: `{{HOSTING_MODE}}`.

```text
npm install
npm run check
npm run start
```

Use `npm ci` after committing the generated lockfile.
`static-export` serves `out/`; `node-server` runs `.next/standalone/server.js`.
The Node postbuild copies public assets and static chunks into the standalone artifact.
Both modes include `/`, `/about/`, and `/healthz` for route checks.
Static preview binds to loopback. Containers supply the public serving boundary.

Run `dev-brain init --profile web-nextjs` with recorded organization, identity, and hosting choices.
Use `docs-architect` skills for the PRD, application design, architecture chapters, testing, and deployment documents.
This starter supplies no production identity flow or business operations.

Record browser hydration, direct-route, container, access, and deployment checks before claiming release readiness.
See the official Next.js guides for [static export](https://nextjs.org/docs/app/guides/static-exports)
and [deployment](https://nextjs.org/docs/app/getting-started/deploying).
