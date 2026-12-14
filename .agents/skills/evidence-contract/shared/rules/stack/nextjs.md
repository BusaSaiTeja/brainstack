# Next.js conditional profile

Applies to the conditional web-nextjs profile inside `react-sdlc`. Loads only for public, search-led, or server-rendered products.
Related: [React](react.md), [web](../platform/web.md), [backend](../platform/backend.md) for Node mode, [audit requirements](../../docs/flutter-nextjs-audit.md#nextjs-requirements-to-close), [plan overrides](../../DEV-BRAIN-PLAN.md#package-defaults).

React rules apply except where this file overrides routing, data loading, and hosting. Do not use the Vite scaffold unchanged.
Validate each mechanism against the documentation for the pinned Next.js version.

| Concern | Static export | Node server |
|---|---|---|
| Build output | `output: "export"` writes `out/` | The selected server artifact, for example standalone output |
| Run command | A static server or reverse proxy serves `out/` | The server artifact runs behind the reverse proxy |
| Request-time server code | None | Route handlers, server actions, request-time rendering |
| Forms and private APIs | A separate declared backend runtime | The server boundary or a separate declared service |

## Mode and scripts

| ID | Required Next.js behavior | Enforcer |
|---|---|---|
| NEXT-01 | Declare the deployment mode, static export or Node server, in `brain.json` and in the platform ADR. | Profile validation rejects a Next.js profile without a declared mode. |
| NEXT-02 | Make scripts match the mode. Never pair `output: "export"` with `next start`. | Script and configuration consistency check in CI. |
| NEXT-03 | Use no request-time server feature in static mode. [Likely] This excludes middleware, rewrites, redirects, headers configuration, ISR, server actions, and default image optimization. | Static `next build` passes; review against the pinned version's static export limits. |
| NEXT-04 | Declare any separate form or API runtime and test it in staging. Never assume the Next.js host runs another runtime's handlers. | Staging integration test of the actual handler on its actual host. |

## Boundaries and data

| ID | Required Next.js behavior | Enforcer |
|---|---|---|
| NEXT-05 | Keep App Router route files thin; they compose features. Render on the server by default; add client boundaries only at interactive leaves. | Review of `"use client"` placement; boundary lint. |
| NEXT-06 | Load data on the server first. Add Zustand or TanStack Query only for a demonstrated client responsibility. | Review: each client cache cites its responsibility as a [REACT-02](react.md) exception. |
| NEXT-07 | Keep server-only code and secrets out of client bundles. Use `NEXT_PUBLIC_` only for public values; guard server modules with `server-only`. | Inspection of the built client bundle; secret scan. |
| NEXT-08 | Enforce identity, input validation, record and action access, and safe output inside each route handler and server action. Client checks are insufficient. | Direct HTTP and action calls with denied and malformed input. |

## Per-user isolation and caching

| ID | Required Next.js behavior | Enforcer |
|---|---|---|
| NEXT-09 | Never keep per-user data in module scope, singletons, or shared caches between requests. | Concurrent two-user rendering test compares the outputs. |
| NEXT-10 | For each data access, record public or private class, cache key, freshness, revalidation trigger, and mutation consistency. | Cache-behavior test per data class on the pinned version. |
| NEXT-11 | Define shared cache storage and cross-instance invalidation for multi-instance Node mode. A process-local cache is not shared. | Two-instance test, or `NOT RUN` with the reason recorded. |
| NEXT-12 | Prevent hydration mismatches from time, locale, random values, or browser-only APIs during render. | Browser tests fail on hydration warnings. |

## Hosting proofs, SEO, and verification

| ID | Required Next.js behavior | Enforcer |
|---|---|---|
| NEXT-13 | In static mode, prove generated dynamic routes, asset paths, metadata exports, canonical URLs, host headers, redirects, and 404 pages on the real host. | Smoke test of every exported route class on the static host. |
| NEXT-14 | In Node mode, define the server artifact, reverse proxy, health check, environment and secret boundary, process lifecycle, promotion, and restore. | Deployment rehearsal record; external health probe ([BACK-10](../platform/backend.md)). |
| NEXT-15 | Own canonical URLs, redirects, metadata, sitemap, robots, structured data, images, and fonts. Preserve working SEO and reduced-motion mechanisms. | Sitemap and canonical crawl check; reduced-motion browser test. |
| NEXT-16 | Run typecheck, lint, unit, browser, and production build checks in CI for the declared mode. Report unavailable checks as `NOT RUN`. | CI job per declared mode; evidence record per [EVID-03](../universal/evidence.md). |

See [server and client components](https://nextjs.org/docs/app/getting-started/server-and-client-components), [data security](https://nextjs.org/docs/app/guides/data-security), and [self-hosting](https://nextjs.org/docs/app/guides/self-hosting).
