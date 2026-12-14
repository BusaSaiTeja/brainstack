# Application Design — {{PROJECT_NAME}}

Status: scaffold guidance. Only the public starter Home capability is defined.

## Current route

| Capability | Path | Read condition | Write condition | Purpose |
| --- | --- | --- | --- | --- |
| Home | `/` | Public | No write action | Orient developers to the starter |

Authentication is unconfigured. Choose an identity provider and server policy before adding authenticated routes.

## Design each business capability

Describe the user goal, entry conditions, route or overlay ownership, data source, visible sections, and completion result.
Specify field types, nullability, validation, defaults, constraints, and concurrency behavior.
Define loading, empty, error, denied, and loaded states where data or access can vary.
For writes, define pending submission, failure recovery, retained drafts, conflict handling, and post-success navigation.

A capability can be a tab or sheet; it does not require a separate URL.
Keep its identifier stable after other artifacts begin referencing it.
Use [feature specifications](feature-specs/README.md) for decisions too detailed for this catalog.

## Access and navigation

GAP — product and security owners must define public routes, protected routes, record scope, and action capabilities.
Treat route eligibility and record authorization as separate decisions.
Redirect-only routes have no independent capability; validate their destinations.

## Boundary

Use [page templates](../08-design-system/templates.md) for visual structure.
Use [API design](../06-api-design/api-design.md) and [data design](../07-database-design/database-design.md) for transport and persistence rules.
Sample records, screen counts, and mocks do not create product requirements.
