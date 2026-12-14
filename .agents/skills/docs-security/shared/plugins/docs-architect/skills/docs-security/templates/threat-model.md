# {{PRODUCT_NAME}} — Threat model

| Document control | Value |
|---|---|
| Product / selected profiles | {{PRODUCT_AND_PROFILES}} |
| Scope / requirement IDs | {{SCOPE_AND_IDS}} |
| Version / source revision | {{VERSION_AND_SOURCE}} |
| Security owner / reviewers | {{OWNERS}} |
| Status | Draft; this document does not verify any control |
| Related contracts | {{PRD_MD050_ARCHITECTURE_API_SCHEMA_LINKS}} |

This model applies `rules/universal/security.md` (SEC rules) and `rules/standards/identity.md` (ID rules).
Record decisions and evidence here. Keep credentials, tokens, and personal data out of this document.

## 1. Scope and data classification

| Data class | Examples (sanitized) | Owner | Storage and transport | Retention / deletion |
|---|---|---|---|---|
| {{DATA_CLASS}} | {{SANITIZED_EXAMPLES}} | {{OWNER}} | {{STORAGE_AND_TRANSPORT}} | {{RETENTION}} |

State included journeys, components, environments, and exclusions with a reason.

## 2. Actors, assets and trust boundaries

| Actor or component | Trust level | Assets reached | Boundary crossed | Enforcement point |
|---|---|---|---|---|
| {{ACTOR}} | {{TRUST}} | {{ASSETS}} | {{BOUNDARY}} | {{ENFORCEMENT}} |

```text
[client] --TLS--> [gateway or proxy] --session--> [service / ORDS] --> [database]
   |                    |                              |
   trust boundary 1     trust boundary 2               trust boundary 3
```

Replace the flow with the selected topology. Label each boundary that changes identity or authority.

## 3. Threat and abuse scenarios

| Threat ID | Scenario and actor | Asset / boundary | Impact | Likelihood basis | Control IDs |
|---|---|---|---|---|---|
| {{TH_ID}} | {{SCENARIO}} | {{ASSET_OR_BOUNDARY}} | {{IMPACT}} | {{BASIS}} | {{CONTROL_IDS}} |

Cover denied access, record and tenant scope, replay, concurrency races, injection, file abuse, resource exhaustion, and insider misuse when applicable.

## 4. Identity, authorization, tokens and cookies

| Concern | Selected contract | Rule IDs | Evidence or GAP |
|---|---|---|---|
| Authentication and session | {{CONTRACT}} | ID-01, ID-05 | {{EVIDENCE_OR_GAP}} |
| Application, record, and action authority | {{CONTRACT}} | ID-02, SEC-02 | {{EVIDENCE_OR_GAP}} |
| Refresh, replay, and concurrent tabs | {{CONTRACT_OR_NOT_APPLICABLE}} | ID-07, ID-08, ID-09 | {{EVIDENCE_OR_GAP}} |
| Cookie, CSRF, and CORS | {{CONTRACT_OR_NOT_APPLICABLE}} | SEC-05 | {{EVIDENCE_OR_GAP}} |
| Logout, revocation, and identity change | {{CONTRACT}} | ID-10, ID-11, ID-13 | {{EVIDENCE_OR_GAP}} |

## 5. Input, file and integration controls

| Boundary | Validation and limits | Rule IDs | Failure behavior |
|---|---|---|---|
| {{BOUNDARY}} | {{VALIDATION_AND_LIMITS}} | {{RULE_IDS}} | {{FAILURE_BEHAVIOR}} |

## 6. Secrets and supply-chain controls

| Item | Protected store or pin | Rotation or review | Owner |
|---|---|---|---|
| {{SECRET_OR_DEPENDENCY}} | {{STORE_OR_PIN}} | {{ROTATION_OR_REVIEW}} | {{OWNER}} |

## 7. Privacy, retention and audit

| Data class or event | Minimization | Retention and deletion | Audit record | Owner |
|---|---|---|---|---|
| {{CLASS_OR_EVENT}} | {{MINIMIZATION}} | {{RETENTION}} | {{AUDIT}} | {{OWNER}} |

## 8. Control-to-test matrix

| Control ID | Threat IDs | Rule IDs | Verification (case ID or command) | Result |
|---|---|---|---|---|
| {{CT_ID}} | {{TH_IDS}} | {{RULE_IDS}} | {{CASE_OR_COMMAND}} | NOT RUN |

Replace `NOT RUN` only with evidence from an actual run. Link the run record in `docs/10-testing/runs/`.

## 9. Risks, exceptions, owners and acceptance

| Risk or exception | Severity | Owner | Expiry or review point | Acceptance condition | Status |
|---|---|---|---|---|---|
| {{RISK}} | {{SEVERITY}} | {{OWNER}} | {{EXPIRY}} | {{CONDITION}} | {{STATUS}} |

An exception needs an owner, an expiry, and a compensating control. Silence is not acceptance.
