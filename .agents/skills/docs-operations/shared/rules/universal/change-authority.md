# Change authority and action limits

Applies to every human and agent change in an adopted project. Loads with the universal profile for every task.
Expands [GLOBAL-01 and GLOBAL-10](../global.md). Related: [SEC-14 and SEC-15](security.md), [evidence](evidence.md), [Nalsoft conventions](../organizations/nalsoft.md).

Composition cannot override the host instruction hierarchy or host permissions. A rule here narrows authority; it never widens it.

## Action classes

| Action class | Examples | Default authority |
|---|---|---|
| Inspect | Read files, run read-only git commands, run local read-only queries | Standing authorization |
| Routine change | Edit files in task scope, add tests, update affected documents | Standing authorization within the recorded scope |
| Consequential change | Delete files; change dependencies, CI, schemas, or migrations; run destructive commands | Explicit approval recorded in the task |
| Shared or external | Commit, push, merge, open pull requests, publish comments or artifacts, send messages | Recorded project policy; Nalsoft profile: humans only |
| Production | Deploy, promote, migrate production data, rotate or revoke credentials | Human `release-owner` with environment protection |

## Scope and approvals

| ID | Required authority behavior | Enforcer |
|---|---|---|
| CHANGE-01 | Record the authorized scope as files, modules, or behaviors before editing. Stay inside it. | Compare the change manifest ([EVID-07](evidence.md)) with the recorded scope; extra files are a finding. |
| CHANGE-02 | Preserve unrelated work. Never reset, stash, discard, or overwrite changes you did not make. | Compare `git status` before and after the task; review destructive commands in the task log. |
| CHANGE-03 | Classify each action before running it. Run consequential, shared, and production actions only with the authority in the action table. | Host permission configuration plus review of the executed command log. |
| CHANGE-04 | Bind each approval to approver role, scope, content fingerprint, and expiry. An approval does not cover later content. | Release review compares the approved fingerprint with the current one ([EVID-08](evidence.md)). |
| CHANGE-05 | Stop and report `blocked` when an action exceeds scope or permission. Do not search for a workaround. | Task record shows the blocked state and the owner role asked to decide. |
| CHANGE-06 | Treat machine configuration, host home directories, and product repositories outside the task as read-only. | Writers validate resolved paths; review of the change manifest. |

## Human control and delegation

| ID | Required authority behavior | Enforcer |
|---|---|---|
| CHANGE-07 | In the Nalsoft profile, humans commit, push, merge, and release to production. Agents prepare diffs, messages, and release records only. | Branch protection with required human review; agent permissions deny commit, push, and deploy commands. |
| CHANGE-08 | Delegate to another agent only when user instructions or the execution policy authorize it. The delegating owner reviews the returned output. | Task record names the authorizing instruction for each delegation. |
| CHANGE-09 | Keep one workflow authority per task: one task owner, one plan, and one output contract. Specialist sources supply references only. | [Task routing](../../workflow/task-routing.md) review; no second orchestration authority is enabled. |
| CHANGE-10 | Publish externally only with recorded authorization and a supported host capability. | Review of publication actions against the task record. |
| CHANGE-11 | Agents never read, print, copy, or move credentials or signing material. The owning human role performs credential actions. | Secret scan of transcripts and evidence; protected environments hold secrets ([SEC-10](security.md)). |

## Local exceptions

| ID | Required authority behavior | Enforcer |
|---|---|---|
| CHANGE-12 | Record each local exception in `brain.json` with rule ID, reason, scope, compensating control, owner role, review date, and expiry. | Profile validation rejects an exception without owner role or review date; an expired exception fails. |
| CHANGE-13 | Never waive GLOBAL-01, GLOBAL-04, GLOBAL-08, GLOBAL-09, SEC-02, SEC-10, ID-02, ID-03, EVID-03, MOB-11, or CHANGE-07 in the Nalsoft profile. | Profile validation holds this list and rejects any exception that names one of these IDs. |
| CHANGE-14 | **Configurable:** Set numeric action limits in `brain.json`, such as files changed or new dependencies per task. Exceeding a limit needs approval. | Profile validation compares the change manifest with the configured limits. |
| CHANGE-15 | Review each exception at its review date. Remove it when its reason ends. | Maintenance review reports exceptions past their review date as findings. |

Approved security exceptions also follow the [security exception record](security.md): scope, compensating controls, approver, expiry, and covered content.
