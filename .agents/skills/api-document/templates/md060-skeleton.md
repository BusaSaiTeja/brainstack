# {{APP_NAME}} — API Design (MD.060)

| Item | Value |
| --- | --- |
| Application | {{APP_NAME}} (`{{APP_CODE}}`, application ID `{{APP_ID}}`) |
| Base path | `{{BASE_PATH}}`; versioning: {{VERSIONING_RULE}} |
| Status | {{ARTIFACT_STATE}}: not started, in progress, blocked, or accepted |
| Scope | HTTP transport, access rules, endpoint contracts, failure behavior, and source ownership |
| Canonical contract | `docs/06-api-design/openapi.yaml`, revision `{{CONTRACT_REVISION}}` |
| Writer | `api-architect/api-document`, {{DATE}}; deployed facts: `docs-architect/docs-reference` |

This document records approved API design decisions. It does not certify that any module is deployed.
MD.060 is this project's API document code.
Read `docs/02-application-design/{{APP_CODE}}-MD050-Application-Design.md` for user flows.
Read `docs/07-database-design/{{APP_CODE}}-MD070-Database-Design.md` for data invariants.

## OpenAPI contracts and coverage

`docs/06-api-design/openapi.yaml` is the canonical machine-readable contract. This document explains it; it does not replace it.
Coverage: {{COVERED_OPERATION_COUNT}} of {{TOTAL_OPERATION_COUNT}} operations in section 2 have an approved OpenAPI operation.
Validation and generated types verify syntax and contract consistency. They do not establish that a deployed service matches the contract.

Field lists below describe wire shapes, not executable JSON examples.
`?` means optional; `| null` means an explicit JSON null is valid.

# 1. Architectural Protocol & REST Conventions

## 1.1 Base URI & Transport Security

```text
{{CLIENT}} {{CLIENT_PATH}}
    -> {{PROXY_OR_GATEWAY}}
    -> ORDS /ords/<schema_alias>/{{BASE_PATH}}<resource>
    -> domain package -> Oracle
```

{{TRANSPORT_RULES: TLS boundary, gateway credential handling, headers that survive the proxy}}
Gateway credentials stay in server configuration. They never enter browser runtime configuration (ID-03).

## 1.2 Identity & Access Control Protocol

```text
{{CREDENTIAL_HEADER}}
    -> session or token validation + application access
    -> endpoint group / role rule
    -> record ownership or tenant scope
    -> write access + version / state validation, when required
```

Resolve the actor from the validated credential, never from a submitted actor field (A9).
Browser route gates do not replace server authorization (ID-02).
Identity profile: {{IDENTITY_PROFILE}} (`rules/standards/identity.md`).

## 1.3 Response & Error Structure

| Family | Success / failure contract |
| --- | --- |
| {{FAMILY}} | {{SUCCESS_AND_FAILURE_SHAPE}} |

Errors use `application/problem+json` (RFC 9457) unless a family above records a legacy envelope (L1).
A `500` returns a fixed public message and a correlation ID, never raw Oracle error text.

| HTTP status | Meaning |
| --- | --- |
| `200`, `201`, `204` | Read/action, create, or empty success as specified per endpoint. |
| `400` | Malformed body, identifier, query, cursor, or filter. |
| `401`, `403` | Invalid or expired credential, or insufficient access. |
| `404` | Missing resource; scoped reads can deliberately hide existence. |
| `409`, `412` | Stale version, duplicate key, or state conflict. |
| `413` | Body larger than the documented limit. |
| `422` | Valid JSON with invalid fields, a refused transition, or a reused idempotency key. |
| `500` | Unexpected server failure. |

## 1.4 Collection, Date & Version Rules

ORDS reserves `q`, `limit`, `page`, and `offset`. Custom handlers use `search`, `p_page`, and `p_limit` (A7).

| Collection family | Request paging | Response |
| --- | --- | --- |
| {{COLLECTION_FAMILY}} | {{PAGING_PARAMETERS_OR_UNPAGINATED}} | {{ENVELOPE_AND_MAXIMUM_PAGE_SIZE}} |

Calendar dates use `YYYY-MM-DD`. {{TIMESTAMP_RULES}}
Versioned writes send `{{VERSION_FIELD_OR_IF_MATCH}}`. Retryable commands send `Idempotency-Key` (A10, DB-09).

# 2. Endpoint Contracts

All paths below are relative to `{{BASE_PATH}}`.
Repeat one domain section per approved capability and one endpoint block per approved operation.

## 2.1 Domain 1: {{DOMAIN_NAME}}

Sources: `docs/06-api-design/openapi.yaml` tag `{{TAG}}`, `database/ords/{{MODULE_NAME}}.sql`, package `{{PACKAGE_NAME}}`.

### 2.1.1 `{{METHOD}} /{{PATH}}`

**Access.** {{WHO_MAY_CALL_AND_RECORD_SCOPE}}. Denied callers receive {{403_OR_404}}.

**Request.** {{QUERY_PATH_HEADER_PARAMETERS}}. Body:

```text
{{FIELD}}: {{TYPE}}
```

**Success.** `{{STATUS}}` with:

```text
{{FIELD}}: {{TYPE}}
```

**Failures.** {{STATUS_AND_CONDITION_LIST}}.

**Concurrency and retries.** {{VERSION_OR_LOCK_RULE}}. {{IDEMPOTENCY_RULE_OR_NOT_APPLICABLE}}.

**Transaction.** {{TRANSACTION_OWNER_SAVEPOINT_AND_EXTERNAL_EFFECTS}}.

GAP: {{UNRESOLVED_DECISION}} - owner: {{ROLE}} - acceptance: {{CONDITION}}

# 3. Package Ownership & Transaction Boundaries

Executable package signatures stay in `database/packages/`. Copied SQL here would become a second contract.
ORDS handlers bind request values, call one domain procedure, and emit its status, content type, and body.
Transaction owner: {{TRANSACTION_POLICY}} (DB-05). Domain helpers never commit.
External calls cannot join a database rollback. Record partial outcomes in the endpoint block.

| Section | Owner | Source |
| --- | --- | --- |
| 3.1 {{CAPABILITY}} | `{{PACKAGE_NAME}}` | `database/packages/{{PACKAGE_FILE}}` |

# 4. Contract Coverage & Traceability

Every endpoint block maps to one OpenAPI operation and one handler in `database/ords/{{MODULE_NAME}}.sql`.
Screen behavior lives in MD.050. The route and screen mapping lives in `docs/13-traceability/traceability.json`.
Do not copy a screen-to-table matrix into this document.

# 5. Verification Limits & Open Integration Items

| Item | Current evidence / required resolution |
| --- | --- |
| Deployed endpoint parity | NOT RUN. `api-architect/api-audit` compares the module, manifest, contract, and live inventory. |
| Denial and failure behavior | NOT RUN. `api-architect/api-audit` runs the denial cases over HTTP. |
| {{ITEM}} | {{EVIDENCE_OR_GAP}} |

Keep unresolved behavior visible until evidence closes it.
