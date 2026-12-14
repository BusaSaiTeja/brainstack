# 7. Data Flow

[Previous](06-authentication-and-access.md) | [Index](README.md) | [Next](08-state-management.md)

A feature adapter sends a request through the shared HTTP client.
The response is parsed at the wire boundary and mapped to the feature's domain model.
Query owns cache and request state; the feature renders the relevant UI state.

```text
component -> feature hook -> feature adapter -> shared HTTP client -> API
component <- query state <- mapped response <- validated wire data <- API
```

Keep nullable values, dates, number conversions, collection shapes, and error mapping explicit.
Do not cast an unexpected payload into a trusted model.
When mocks are configured, match the agreed status codes, fields, scopes, and failures.
No business endpoint or mock domain is preselected by the starter.
