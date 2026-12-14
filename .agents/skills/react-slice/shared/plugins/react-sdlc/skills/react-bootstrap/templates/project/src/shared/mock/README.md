# Optional HTTP Mocks

The scaffold supplies reusable mock wiring, but no business endpoints or automatic interception.
Add handlers after agreeing their HTTP contract.
Keep synthetic records in db/ and behavior in handlers/; match statuses, fields, scope, paging, and errors.
Enable mock interception deliberately in local development.
GAP — define domain selection and activation policy before using mocks for product flows.
Never let production silently substitute a fake identity or business response.
