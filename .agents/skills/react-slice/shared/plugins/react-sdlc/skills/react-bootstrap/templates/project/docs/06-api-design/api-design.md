# API Design

Status: no business API has been selected or implemented by the scaffold.
Shared HTTP and error mechanisms are infrastructure, not a contract for a particular service.

| Decision | Required definition |
| --- | --- |
| Ownership | Service owner, source of truth, environment, version policy, and contact |
| Operation | Method, path, authorization, inputs, success status, and response shape |
| Fields | Exact wire names, nullability, types, date/time rules, and numeric precision |
| Collections | Paging, total semantics, filters, sorting, and stable tie-breaking |
| Errors | Status codes, problem shape, validation, conflict handling, and recovery |
| Writes | Idempotency, concurrency token, partial outcomes, side effects, and audit |

GAP — the API owner must agree these decisions before a business adapter is built.
Use RFC 9457 problem details when supported by the service contract; document legacy envelopes explicitly.
Do not normalize distinct errors into an empty collection.

Keep approved OpenAPI descriptions in [openapi/](openapi/README.md); validate them and generate reference types from the same source.
This document owns cross-cutting decisions, exceptions, and behavior without an approved contract; avoid duplicating operation field lists.
Feature-owned adapters validate wire data and map it to frontend models once.
Mocks exercise agreed contracts and identify unsupported live operations honestly.
