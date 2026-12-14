# 8. State Management

[Previous](07-data-flow.md) | [Index](README.md) | [Next](09-feature-anatomy.md)

Query owns server responses, freshness, invalidation, and asynchronous request state.
Zustand owns client concerns such as interface preferences and transient application state.
Keep URL-owned filters in the URL when users need sharing, browser history, or refresh persistence.

Include every response-changing input in the query key.
After writes, invalidate affected records, lists, totals, and dependent views.
Use optimistic updates only when rollback and partial outcomes are well defined.

GAP — define user-specific persistence and logout cleanup when authentication is selected.
Avoid storing a second copy of server records in a global client store.
Inspect shared retry policy before adding query retries that multiply requests.
