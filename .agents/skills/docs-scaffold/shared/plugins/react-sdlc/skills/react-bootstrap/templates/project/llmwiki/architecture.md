# Architecture Routing

The starter has public Home and no configured business backend or identity provider.

| Question | Source or document |
| --- | --- |
| Trust boundaries | [System design](../docs/03-architecture/02-system-design.md) |
| Boot and providers | [Boot guide](../docs/03-architecture/04-startup-and-boot.md), `src/main.tsx`, `src/app/providers.tsx` |
| Routes and guards | [Routing](../docs/03-architecture/05-routing-and-navigation.md), `src/app/router/router.tsx` |
| Feature ownership | [Feature anatomy](../docs/03-architecture/09-feature-anatomy.md), `eslint.config.js` |
| Transport | [Data flow](../docs/03-architecture/07-data-flow.md), `src/shared/api/` |
| State | [State management](../docs/03-architecture/08-state-management.md) |
| Access | [Security](../docs/05-security/README.md) |

GAP — add service owners and trust boundaries after contracts are approved.
Keep this file a routing map rather than a duplicate source listing.
