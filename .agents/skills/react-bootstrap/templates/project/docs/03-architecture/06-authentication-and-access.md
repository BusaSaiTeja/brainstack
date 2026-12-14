# 6. Authentication and Access

`src/app/router/RequireAuth.tsx` checks session status before protected content mounts.
`RequireAccess.tsx` applies resolved permissions or server capabilities before mounting a protected route.
It denies access when no authority is supplied. Select the identity provider before wiring guards into product routes.

[Previous](05-routing-and-navigation.md) | [Index](README.md) | [Next](07-data-flow.md)

The scaffold provides reusable auth-related mechanisms but does not configure an identity provider.
No production login, account provisioning, or entitlement service is implied.

GAP — the security owner must select identity flow, session transport, refresh contract, logout behavior, and authorization source.
Choose cookie and token storage policies from that decision, including CSRF and XSS tradeoffs.
Do not store browser secrets or use a demo user as an authenticated principal.

The server checks identity, record ownership, and action authorization independently.
Use PermissionGate only to reflect actual capabilities; it cannot establish server policy.
Clear user-scoped cache and client state when an identity ends or changes.
