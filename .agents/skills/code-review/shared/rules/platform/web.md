# Web platform obligations

Applies to browser-delivered surfaces in the React SPA, React PWA, and Next.js profiles. Loads when a web profile is selected.
Related: [React](../stack/react.md), [React PWA](../stack/react-pwa.md), [Next.js](../stack/nextjs.md), [security](../universal/security.md), [cookie contract](../standards/identity.md#browser-cookie-contract), [design](../standards/design.md), [compatibility](../standards/compatibility.md).

Stack files own framework mechanisms. This file owns what every browser surface must prove on the deployed host.

## Supported targets

| ID | Required web behavior | Enforcer |
|---|---|---|
| WEB-01 | Record supported browsers, versions, devices, viewports, and input methods as testable targets in the platform decision. | Browser matrix in the test plan; one browser-test project per supported engine. |
| WEB-02 | Verify storage persistence and background behavior on the weakest supported engine, including WebKit when it is supported. | Recorded test on that engine; see the [WebKit storage policy](https://webkit.org/blog/14403/updates-to-storage-policy/). |
| WEB-03 | Treat `navigator.onLine` and connectivity events as hints. Handle each request failure directly. | Test with the API unreachable while the browser reports online. |

## Delivery and routing

| ID | Required web behavior | Enforcer |
|---|---|---|
| WEB-04 | Serve the production build through the selected static server or reverse proxy. A Vite SPA needs no Node production runtime. | Smoke test against the served artifact, never the development server. |
| WEB-05 | Make every client route work on direct load and on refresh under the deployed base path. | Direct-route smoke list run against the externally served URL. |
| WEB-06 | Declare the base path once. Derive asset URLs, router base, worker scope, manifest scope, and API URLs from it. | Build fixture with a non-root base path passes the direct-route list. |
| WEB-07 | Answer unknown API paths with a JSON error, never the HTML shell. Answer unknown page routes with a real 404 or a not-found view. | Request an unknown API path; assert the status and content type. |
| WEB-08 | Build once and promote the tested artifact digest. Supply environment settings at runtime through validated configuration ([REACT-12](../stack/react.md)). | Release record compares the tested digest with the deployed digest. |

## Caching headers

| ID | Required web behavior | Enforcer |
|---|---|---|
| WEB-09 | Cache content-hashed assets as long-lived and immutable. Revalidate the HTML shell, worker script, and manifest on every load. | Header check against the deployed host for each file class. |
| WEB-10 | Mark authenticated API responses and responses with `Set-Cookie` as `no-store`, unless a reviewed cache contract exists. | Header test on authenticated endpoints; see the [cookie contract](../standards/identity.md#browser-cookie-contract). |
| WEB-11 | Keep previous hashed chunks available for a defined window after release. Recover from a chunk-load failure with one controlled reload. | Test: load the previous shell, deploy, then open a lazy route. |

## Security and accessibility surface

| ID | Required web behavior | Enforcer |
|---|---|---|
| WEB-12 | Apply the [SEC-05](../universal/security.md) header set at the server or proxy that serves the app. Test real responses, not configuration files. | Header test on the deployed URL; review of CSP violation reports. |
| WEB-13 | Self-host third-party browser scripts or pin them with Subresource Integrity. Add each one only after privacy and security review. | CSP allowlist review; inspection of built HTML for unpinned external scripts. |
| WEB-14 | Meet [DESIGN-07](../standards/design.md) on the web: semantic HTML, keyboard order, visible focus, labels, 200% zoom, and reduced motion. | Browser tests with axe on critical journeys, plus a manual keyboard pass. |
| WEB-15 | Measure startup, interaction, transfer size, and Core Web Vitals against product budgets in the deployed mode. | Trace or Lighthouse record on a supported low-end target, compared with the budget. |
| WEB-16 | Harden browser and edge concurrency in `W -> lambda -> L -> Proof` order (emergency outage mitigation excepted): keep static reverse-proxy `upstream` `keepalive` active (`W`, no unpooled variable `proxy_pass`); enforce single-owner non-compounding retries, zero export blob auto-retries, no heavy global shell-mount fetches, no reconnect/focus herds, and edge `limit_req` `429 Retry-After` throttling (`lambda`); size `worker_connections` with compatible OS `ulimit -n` and keep proxy read timeouts shorter than client request timeouts (`L`); and disable all mock interceptors before staged peak load proof (`Proof`). | Config inspection (`nginx -T`, `ulimit -n`), fault-injection tests, and clean staging network trace confirm single-owner retries, active upstream reuse, `429` throttling, and zero active mocks. |
| WEB-17 | On web UI edits and modernizations outside an approved design-system primitive ([DESIGN-02](../standards/design.md)), prefer Baseline Widely Available HTML/CSS primitives (`<dialog>`, `popover`, container queries, `:user-invalid`, `inert`, CSS/View transitions gated by `prefers-reduced-motion`), gate Newly Available features with `@supports` or feature-detected fallbacks matching [WEB-01], budget main-thread INP (`scheduler.yield` or task chunking, `content-visibility: auto` with `contain-intrinsic-size`, explicit media dimensions), and keep CLI telemetry disabled (`DISABLE_TELEMETRY=1`, `--telemetry=false`, or `.mwgrc`) when running optional `legacy-scan` audits. | Browser compatibility/fallback review against the target matrix, INP/CWV measurement ([WEB-15]), and verified `ui-ux-review` checks (absent optional CLI reports `NOT RUN`). |

Credential placement follows [ID-03](../standards/identity.md). Redirect and URL handling follows [SEC-04](../universal/security.md).
Report an unavailable deployed-host check as `NOT RUN` ([EVID-03](../universal/evidence.md)).

Referenced from repo [GoogleChrome/modern-web-guidance](https://github.com/GoogleChrome/modern-web-guidance/blob/583b65a74d801452949eee62242c1e432b804b1e/skills/modern-web-guidance/SKILL.md) — Baseline fallback discipline, native web UI primitives, INP budgeting, and telemetry-disabled optional legacy-scan scope.
