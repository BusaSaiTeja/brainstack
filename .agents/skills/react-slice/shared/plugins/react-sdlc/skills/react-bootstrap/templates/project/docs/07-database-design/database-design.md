# Database and Data Ownership

Status: no database engine, schema, or business entities are selected.
A frontend scaffold does not establish a persistence contract.

| Area | Required evidence |
| --- | --- |
| Ownership | System of record and the service permitted to change each entity |
| Model | Identifiers, relationships, nullability, constraints, and representative volumes |
| Lifecycle | Creation, modification, retirement, deletion, retention, and audit |
| Concurrency | Transactions, conflict policy, and retry behavior |
| Performance | Expected queries, measured plans, indexes, and paging |
| Delivery | Migration order, compatibility, recovery, and seed policy |

GAP — backend and data owners must select the engine and resolve these decisions.
Do not adopt an earlier project's soft-delete fields, reserved binds, or version column conventions.
Store executable migrations in [database/migrations/](../../database/migrations/README.md).
Versioned migration scripts and the selected runner own change order and execution history.
Use this document for data invariants and decisions, rather than copying executable SQL or maintaining a static schema diagram by hand.
Keep safe development seeds in [database/seed/](../../database/seed/README.md).
