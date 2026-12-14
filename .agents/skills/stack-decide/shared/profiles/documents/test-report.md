# {{PRODUCT_NAME}} — Test run {{RUN_ID}}

| Run identity | Value |
|---|---|
| Plan / case catalog version | {{PLAN_AND_CASE_VERSION}} |
| Source revision / content fingerprint | {{REVIEWED_CONTENT}} |
| Build / artifact / backend revisions | {{ARTIFACT_IDENTITIES}} |
| Environment / configuration / device | {{EXECUTION_CONTEXT}} |
| Executor / execution time | {{ACTUAL_EXECUTOR_AND_TIME}} |
| Overall result | NOT RUN |
| Release readiness | Pending required execution and decision |

Populate observations from actual execution. A documentation writer formats evidence; it must not invent commands, results, or acceptance.
Use a unique run ID. Preserve earlier evidence and mark affected results stale after relevant changes.

## 1. Scope and prerequisites

Record tested boundaries, selected cases, dependency availability, fixture/reset status, and limitations.
Distinguish mock, real-service, database, browser/device, and deployed-environment evidence.

## 2. Results and evidence

| Check / case IDs | Command or manual procedure | Result | Observed outcome / evidence | Defect / gap / owner |
|---|---|---|---|---|
| {{IDS}} | {{ACTUAL_PROCEDURE}} | NOT RUN | {{OBSERVATION_OR_MISSING_EVIDENCE}} | {{REFERENCE_AND_OWNER}} |

Replace `NOT RUN` only with evidence-supported `PASS`, `FAIL`, or justified `NOT APPLICABLE`.
Record blocked prerequisites as `NOT RUN` with the blocker. Expose flaky retries, quarantine, and diagnostic reruns.
Redact credentials and personal data from logs, screenshots, responses, and artifacts.

## 3. Failures, fixes, and re-tests

Link the authoritative defect, concrete trigger, impact, affected content, owner, correction, and re-test run.
Do not overwrite a failed historical result to imply the first run passed.

## 4. Coverage and residual risk

Record untested boundaries, missing environments, unsupported devices, unresolved defects, exceptions, and applicable budget outcomes.
Required unrun checks block readiness unless the recorded release policy authorizes a scoped exception.

## 5. Disposition and release links

Record the verification conclusion, decision owner, related UAT record, reviewed release/artifact, and evidence retention location.
Technical verification does not establish business approval or authorize deployment by itself.
