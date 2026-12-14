# Security Decisions

Status: reusable mechanisms only.
No product threat model, identity provider, or production security review is complete.

| Boundary | Required decision and verification |
| --- | --- |
| Identity | Provider, sessions, refresh, expiry, logout, account changes |
| Authorization | Public and protected routes, record scope, server-enforced actions |
| Input and output | Wire validation, HTML, files, links, redirects |
| Browser storage | Classification, persistence, XSS exposure, cleanup |
| Requests | TLS, origin policy, CSRF where applicable, timeouts, retries |
| Secrets | Server ownership, rotation, redaction, local environment policy |
| Supply chain | Dependencies, lockfile, provenance, updates |
| Operations | Audit, retention, recovery, incidents, support access |

GAP — the security owner must identify assets, actors, threats, and release acceptance.
Hidden controls and client permission gates do not prove server authorization.
Never place credentials in browser configuration, `VITE_*`, committed environments, examples, or logs.
Use [test strategy](../10-testing/README.md) for denied, cross-record, stale-session, and failure evidence.
