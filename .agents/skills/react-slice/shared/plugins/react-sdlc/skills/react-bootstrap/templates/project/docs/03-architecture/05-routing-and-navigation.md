# 5. Routing and Navigation

[Previous](04-startup-and-boot.md) | [Index](README.md) | [Next](06-authentication-and-access.md)

Keep path constants in `src/shared/navigation/routes.ts` and route composition in `src/app/router/router.tsx`.
Load route leaves through the routing layer so features remain independent.
Home is public. Unknown locations must reach the not-found behavior.

GAP — define protected route eligibility only after identity and authorization contracts exist.
A client guard must not manufacture a user or permission to make a route render.
Use validated internal destinations for sign-in return navigation.

When retiring a route, implement a compatibility redirect without a duplicate capability or independent access gate.
Verify direct loads, navigation, unknown routes, redirects, and denied access for the changed route set.
