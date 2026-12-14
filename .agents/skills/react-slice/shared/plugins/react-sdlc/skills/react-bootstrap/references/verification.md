# Bootstrap verification

This is a validation record for the bundled generator and dependency baseline.
Update it when the baseline changes; do not append a progress diary.
The context, browser, audit, and architecture checks below predate the latest lifecycle workflow additions.

| Check | Result |
| --- | --- |
| Generator and context contracts | 23 Node tests passed: 9 generator cases and 14 context lifecycle cases |
| Real context setup | Code Review Graph built 198 nodes across 60 files; Graphify built 604 nodes; all three tiers reported READY |
| Context completion gate | `npm run bootstrap:check` passed, including read-only context freshness verification |
| Generated project | Fresh npm installation succeeded on Node 24.14.1 |
| Complete check | Rule parity, documentation links, test ownership, tokens, ESLint, TypeScript, and Vite build passed |
| Runtime behavior | 28 Vitest tests passed across permission decisions, routing, token merging, forms, and auth refresh |
| Architecture enforcement | Cross-feature imports/re-exports, feature-to-app imports, and shared-to-app imports were rejected; shared imports were allowed |
| Browser | Public Home and sign-in setup rendered; root and `/example/` base paths and optional local configuration worked |
| Production audit | `npm audit --omit=dev` reported zero vulnerabilities |
| Skill metadata | Skill creator validation passed |
| Container | NOT RUN: Docker engine was unavailable; Dockerfile and scripts were not certified by a live container |

## Lifecycle workflow evidence

The isolated traceability and migration contract suite passed eight Node tests on Windows and Node 24.
The same workflow suite passed on Node 22.22.0 in the portal.
Fixtures used temporary repositories and a fake validator; they did not connect to a database.
Fresh default and Storybook-profile projects passed the current project check, including 28 runtime tests each.
The default project used a fresh installation. The Storybook profile reused dependencies from a previously installed profile.
The Storybook 10.6.6 catalog build passed after the application build.
Both profiles reported skipped API and migration checks because they contained no contracts or migrations.
The generated profile's full dependency audit reported one low and 17 moderate findings; no high or critical findings were reported.
The Storybook and application builds emitted nonblocking large-chunk warnings.
Rerun the current project checks and profile build after further template changes.

## Remaining limits

The full dependency audit reports 14 moderate findings in development lint tooling.
They trace to the [minimatch advisory](https://github.com/advisories/GHSA-g3hv-75wg-m249).
No cross-major override is applied to conceal that result.
Reassess upstream fixes during dependency maintenance and rerun the boundary probes after any resolver or linter update.

Vite reports a nonblocking warning for the initial bundle above 500 kB before compression.
Product-specific splitting and bundle budgets remain an engineering decision.
The starter does not claim production identity, backend services, database schema, or hosted infrastructure exists.
