# Identity, tokens, and cookies

Applies to authenticated clients and services. Required controls need named owners and direct failure tests.
Transport changes require a coordinated client, gateway, and backend migration.

## Select an identity profile

| Profile | Required contract |
|---|---|
| Nalsoft browser | Preserve the approved centralized authentication package and application binding. Separate gateway credentials from employee sessions. |
| Browser session/BFF | Keep the server credential outside browser JavaScript; define session cookies, CSRF protection, expiry, and logout. |
| Browser access token with refresh cookie | Keep access tokens in memory by default; rotate the protected refresh cookie through the selected service contract. |
| Flutter native | Use the approved native flow. OAuth/OIDC uses a compatible external user agent and authorization code with PKCE. |

Opaque sessions and JWTs are different contracts. Do not apply JWT assumptions to opaque Nalsoft tokens.
Do not embed a shared confidential client secret in a browser or distributed mobile binary.
For native OAuth flows, follow [RFC 8252](https://www.rfc-editor.org/info/rfc8252/) and verify the selected provider's implementation.

## Required rules

| ID | Rule | Enforcer |
|---|---|---|
| ID-01 | Define issuer/service, audience/application, token type, privileges, lifetimes, renewal, revocation, storage, and recovery. | Identity contract review. |
| ID-02 | Enforce identity, application access, record/tenant scope, and action authority at the server. Deny unverifiable authority. | Direct denied and cross-user HTTP tests. |
| ID-03 | Keep gateway credentials in protected server configuration. Never put credentials in `VITE_*`, runtime public config, source, URLs, or logs. | Secret scans and deployed asset inspection. |
| ID-04 | Use cryptographically random opaque credentials; store suitable verifiers/hashes server-side. Never log raw tokens. | Backend implementation review. |
| ID-05 | Enforce server expiry, idle/absolute session policy, refresh rotation, replay handling, and revocation where refresh tokens exist. | Expiry, replay, and revocation tests. |
| ID-06 | Validate JWT signature and permitted algorithms, issuer, audience, and time claims when JWT is the selected contract. | Invalid-claim/signature tests. |
| ID-07 | Serialize refresh per client and across browser tabs sharing a rotating cookie. Define unsupported-browser behavior. | Parallel expiry and two-tab tests. |
| ID-08 | Exclude authentication endpoints and gateway credential failures from session-refresh loops. Permit only the contracted replay after refresh. | Interceptor failure tests. |
| ID-09 | Treat an ambiguous refresh outcome as potentially consumed. Do not replay a rotating token without an explicit safe recovery protocol. | Lost-response and restart tests. |
| ID-10 | Block late login/refresh/query results from restoring a logged-out or replaced identity. Use cancellation and identity generations. | Logout/login/account-switch race tests. |
| ID-11 | Request server revocation on logout; clear local credentials and disposable user state even when the request fails. | Logout/network failure tests. |
| ID-12 | Distinguish offline local sign-out from confirmed server revocation. Apply the owned retention policy to unsent business work. | Session and outbox recovery tests. |
| ID-13 | Revalidate role, application, employment, and sensitive-action changes; bound authorization cache staleness. | Revocation and dependency outage tests. |

## Browser cookie contract

Record name, lifetime, `Secure`, `HttpOnly`, explicit `SameSite`, host/domain scope, path, and exact deletion attributes.
Choose the narrowest usable scope. Use `__Host-` only when its required root path and host scope fit the contract.
Use same-origin API access where practical. Credentialed CORS requires an exact trusted-origin allowlist and appropriate credential handling.
Test proxy cookie path/domain rewriting against the browser-visible URL. `Path` does not provide an authorization boundary.

Protect cookie-authenticated state changes, including login, refresh, and logout, against CSRF.
Select a token or verified custom-header/origin protocol with strict CORS and content-type enforcement.
Treat `SameSite` as an additional control; document any exception. Never mutate business state through GET.
An `X-Requested-With` header alone cannot compensate for permissive CORS or a server that accepts unprotected alternatives.

Keep access tokens in memory by default. Persistent JavaScript storage needs an explicit security decision.
`HttpOnly` reduces credential theft; injected JavaScript can still act through the authenticated browser.
Keep sensitive authentication responses out of caches. Never cache or expose `Set-Cookie` responses through service-worker policies.
Test real HTTP headers: `Set-Cookie` must remain a header, including responses emitted by ORDS packages.

These controls draw on [OWASP session guidance](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html),
[CSRF guidance](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html),
and [REST identity guidance](https://cheatsheetseries.owasp.org/cheatsheets/REST_Security_Cheat_Sheet.html).

## Native and operational requirements

Use platform credential storage suitable for the selected threat model. Define backup, reinstall, device loss, and key invalidation behavior.
Test token refresh when the app resumes, loses connectivity, or dies during renewal.
Redact logs, crash reports, analytics, screenshots, exported support bundles, and traces containing identity data.
Use neutral account-recovery responses, bounded attempts, rate controls, and administrative audit.
Use MFA or step-up verification where the threat model requires it; client persona flags never prove authority.

## Nalsoft evidence and adoption

[Certain] Inspected source contains these mechanisms; no live environment verification occurred during plan authoring.

| Reference source under `D:/madhan-projects/nalsoft/products/` | Mechanism to preserve or verify |
|---|---|
| `nalsoft-portal/src/shared/api/auth-interceptor.ts` | `X-SESSION-TOKEN`, one refresh flight, auth-endpoint exclusions, bounded replay. |
| `timecapture-react/src/shared/storage/token-store.ts` | Memory token store; explicit persistent-storage fallback. |
| `timecapture-react/src/shared/api/identity.api.ts` | Browser lock, refresh uncertainty marker, custom request header. |
| `timecapture-react/src/shared/api/__tests__/refresh-rotation.test.ts` | Rotation race, lost response, cookie-in-body, storage/lock failure cases. |
| `use-cases-library/db-scripts/xxint-auth-pkg.sql` | Token hashes, refresh families, cookie attributes, authorization/session transactions. |

Keep application IDs, cookie names, IDCS mappings, lifetimes, and header conventions in the Nalsoft/project profile.
Audit nested commits, cross-tab logout, identity generations, CSRF enforcement, and proxy behavior before declaring the profile verified.
