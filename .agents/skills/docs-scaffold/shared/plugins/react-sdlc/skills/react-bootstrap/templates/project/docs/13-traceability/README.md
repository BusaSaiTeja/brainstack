# Traceability

[traceability.json](traceability.json) starts with the real public Home capability and no business requirements.
It records links, not proof of product acceptance or deployment.

Add requirements after the product owner defines outcomes and acceptance.
Map capabilities to actual routes, source, relevant contracts, and verification evidence.
Keep identifiers stable once referenced; retire identifiers explicitly instead of silently reusing them.

Run `npm run api:check`, `npm run migrations:check`, then `npm run traceability:check`.
`npm run traceability:report` writes a machine-readable `.traceability/report.json` for local review and CI artifacts.
For exact OpenAPI selectors, add `openapi-links.json` entries with capability ID, contract path, method, path, and declared source operation.
The checker verifies the current inventory and contract digest; it does not infer server path prefixes.

Requirements may carry `capabilityIds`, `verificationEvidence` file paths, and `workItems` identifiers.
For example, use `"workItems": ["#123", "APP-456"]` only when those items actually exist and apply.
GitHub closing keywords are parsed from PR or push event text. Jira keys are parsed only for `TRACE_JIRA_PROJECT_KEYS`.
GitHub issues linked only through the pull-request sidebar are not read from the tracker.
No tracker is queried or updated. Missing links and unmapped tests remain visible gaps.
The CI test result applies to the entire suite; a related test-file path does not prove a particular acceptance criterion passed.

Keep absent contracts and evidence empty instead of inventing endpoints, tables, or results.
Update mappings when routes move or capabilities become tabs or sheets.
GAP — the product owner must define identifiers and acceptance ownership for the first business feature.
