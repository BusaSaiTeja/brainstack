# 2. System Design

[Previous](01-what-this-app-is.md) | [Index](README.md) | [Next](03-the-big-picture.md)

The browser loads static assets, runtime configuration, the React composition root, and route-owned features.
Features use shared transport and server-state mechanisms when a backend contract is configured.

```text
browser -> runtime configuration -> app providers -> router -> feature
                                                        |
                                           shared API and query cache
                                                        |
                                           configured external service
```

The external-service boundary is a GAP. No backend service, database, or identity provider is created by this scaffold.
Classify browser-visible configuration separately from server secrets.
Document trust boundaries, data ownership, side effects, failure isolation, and deployment topology before release.
