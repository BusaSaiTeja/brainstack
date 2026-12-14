# {{PRODUCT_NAME}} — Test scenario catalog

| Document control | Value |
|---|---|
| Scope / plan version | {{SCOPE_AND_PLAN}} |
| Source revision / owner | {{REVISION_AND_OWNER}} |
| Canonical test tracker | {{EXISTING_TRACKER_OR_THIS_CATALOG}} |
| Status | Draft scenarios; execution results belong to an actual test run |

Use an existing authoritative test-management system when present. Generate a linked view instead of another independent case registry.
List critical manual, UAT, cross-boundary, denial, and recovery scenarios. Link executable tests for automated details.

## Scenario index

| Case ID | Requirement / page / contract | Scenario and risk | Level | Source test or procedure | Owner | Release requirement |
|---|---|---|---|---|---|---|
| {{CASE_ID}} | {{TRACE_LINKS}} | {{SCENARIO}} | {{LEVEL}} | {{REFERENCE}} | {{OWNER}} | {{REQUIRED_OR_JUSTIFIED_OPTIONAL}} |

## Case {{CASE_ID}}: {{SCENARIO_NAME}}

| Field | Contract |
|---|---|
| Requirement / page / operation | {{STABLE_IDS}} |
| Preconditions and actor | {{STATE_ROLE_SCOPE_AND_DEPENDENCIES}} |
| Fixture and reset | {{SANITIZED_DATA_AND_CLEANUP}} |
| Action or executable test | {{REPRODUCIBLE_STEPS_OR_SOURCE_LINK}} |
| Expected result and invariant | {{OBSERVABLE_OUTCOME}} |
| Negative or boundary variations | {{INVALID_DENIED_CONFLICT_FAILURE_CASES}} |
| Evidence required | {{LOG_SCREENSHOT_RESPONSE_STATE_OR_REPORT}} |
| Automation / execution owner | {{SOURCE_AND_OWNER}} |

Repeat this block for the relevant cases. Keep IDs stable and preserve links when reorganizing.
Do not record a passed result here merely because the expected behavior was documented.
