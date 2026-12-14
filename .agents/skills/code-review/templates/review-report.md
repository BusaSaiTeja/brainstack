# Code review: {{TASK_ID}}

| Review control | Value |
|---|---|
| Task / requirement IDs | {{TASK_ID}} / {{REQUIREMENT_IDS_OR_GAP}} |
| Scope type | {{WORKTREE_STAGED_BRANCH_PR_OR_AREA}} |
| Base / head | {{BASE_REVISION}} / {{HEAD_REVISION_OR_WORKTREE}} |
| Change manifest / fingerprint | .brain/evidence/{{TASK_ID}}/change-manifest.json / {{SHA256_FINGERPRINT}} |
| Review role / host | sdlc-review / {{HOST}} |
| Round | {{ROUND_NUMBER}} |
| Artifact state | {{NOT_STARTED_IN_PROGRESS_BLOCKED_OR_ACCEPTED}} |

## Scope and reviewed content identity

| Status | Path | Untracked | SHA-256 or `deleted` |
|---|---|---|---|
| {{STATUS}} | {{PATH}} | {{YES_OR_NO}} | {{SHA256}} |

Record excluded paths and the reason for each exclusion.

## Applicable layers and references

| Layer | Applied | Reason, rules, or contract references |
|---|---|---|
| 1. Data integrity | {{YES_OR_NO}} | {{REASON}} |
| 2. HTTP contract | {{YES_OR_NO}} | {{REASON}} |
| 3. Models and adapters | {{YES_OR_NO}} | {{REASON}} |
| 4. State and cache | {{YES_OR_NO}} | {{REASON}} |
| 5. User interaction | {{YES_OR_NO}} | {{REASON}} |
| 6. Access boundaries | {{YES_OR_NO}} | {{REASON}} |

Specialist methods used: {{METHODS_AND_DELEGATED_SKILLS}}.

## Findings with triggers, impact and evidence

| ID | Severity | Confidence | Location | Layer | Trigger | Consequence | Evidence | Correction |
|---|---|---|---|---|---|---|---|---|
| F-01 | {{SEVERITY}} | {{CONFIDENCE_TAG}} | {{FILE_LINE}} | {{LAYER}} | {{TRIGGER}} | {{CONSEQUENCE}} | {{EVIDENCE}} | {{CORRECTION}} |

Write `None` when no finding survived review.

## Disposition and authorized exceptions

| Finding | Disposition | Owner role | Approver role / expiry | Note |
|---|---|---|---|---|
| F-01 | {{DISPOSITION}} | {{OWNER_ROLE}} | {{APPROVER_AND_EXPIRY_OR_NA}} | {{NOTE}} |

## Check results and verification limits

| Check | Command or method | Result | Fingerprint | Limit |
|---|---|---|---|---|
| {{CHECK}} | {{COMMAND_OR_METHOD}} | NOT RUN | {{FINGERPRINT}} | {{LIMIT}} |

Mocks, frontend builds, and static scans do not prove deployed identity, database behavior, or device behavior.

## Fixes, re-review and release decision owner

| Round | Fingerprint | Changed files | Re-reviewed scope | Result |
|---|---|---|---|---|
| {{ROUND}} | {{FINGERPRINT}} | {{FILES}} | {{FILES_CALLERS_AND_EXPOSED_BEHAVIOR}} | NOT RUN |

Release decision owner: {{ROLE}}. Decision: Pending.
