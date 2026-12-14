# {{PRODUCT_NAME}} — Release {{RELEASE_ID}}

| Release identity | Value |
|---|---|
| Artifact identities (image digest, build numbers, bundle) | {{ARTIFACT_IDENTITIES}} |
| Source revision / content fingerprint | {{SOURCE_AND_FINGERPRINT}} |
| Brain / profile version | {{BRAIN_AND_PROFILE_VERSION}} |
| Target environment | {{ENVIRONMENT}} |
| Supported client / API / data versions | {{SUPPORTED_VERSIONS}} |
| Release owner | {{RELEASE_OWNER_ROLE}} |
| Release decision | Pending |

Record actual observations only. A documentation writer formats evidence; it does not invent results or approvals.

## 1. Scope and accepted evidence

| Item | Reference | Result |
|---|---|---|
| Test run | {{RUN_RECORD_LINK}} | NOT RUN |
| UAT record | {{UAT_RECORD_LINK}} | Pending |
| Review report | {{REVIEW_LINK}} | NOT RUN |

## 2. Migration order and compatibility

| Change | Executed order | Compatibility evidence | Result |
|---|---|---|---|
| {{CHANGE}} | {{ORDER}} | {{EVIDENCE}} | NOT RUN |

## 3. Promotion steps and observations

| Step | Operator role and time | Observation | Result |
|---|---|---|---|
| {{STEP}} | {{ROLE_AND_TIME}} | {{OBSERVATION}} | NOT RUN |

## 4. Smoke checks and observation window

| Check | Observed result | Evidence | Result |
|---|---|---|---|
| {{CHECK}} | {{OBSERVED}} | {{EVIDENCE}} | NOT RUN |

## 5. Recovery readiness and outcome

State the prepared repair or restore path, whether it ran, and its observed outcome.

## 6. Decision and handoff

Record the actual decision, its scope, the deciding role, the date, open conditions, and the operations handoff.
Keep the decision `Pending` until the authorized release owner supplies it.
