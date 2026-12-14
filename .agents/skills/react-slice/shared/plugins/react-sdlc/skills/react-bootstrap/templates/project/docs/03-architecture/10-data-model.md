# 10. Data Model

[Previous](09-feature-anatomy.md) | [Index](README.md) | [Next](11-design-system-and-ui.md)

No business data model or database engine is selected by the scaffold.
The [data design](../07-database-design/database-design.md) owns those decisions.

For each entity, identify its source of truth, identifier, relationships, lifecycle, and concurrency boundary.
Differentiate wire representation, frontend model, cached response, and persisted record.
Document timezone, precision, and null handling at each conversion boundary.

Do not assume soft deletes, numeric IDs, version column names, or server sorting rules.
Use database constraints and transaction design to protect persisted invariants when a backend is added.
Mocks and local storage are not evidence of a production data authority.
