---
name: output-contracts
description: "Use to look up the canonical output template and terminal token for any sdlc-core role (plan, developer, documentation, verify, review) — the single source of truth so the role bodies and the sdlc-task command stay in sync rather than each restating its own copy."
---

# output-contracts

**Verb: emit.**

Each `sdlc-core` role ends its output with exactly one uppercase token on its own final line. A response that does not end this way is malformed. Whoever runs the pipeline — the `sdlc-task` command in one session, or a dispatcher of separate agents — treats the final line as the routing signal, not the prose above it.

These templates are plain text. They work in every host. A host-specific findings tool is optional; see the review section.

Every result that depends on content names the change-manifest fingerprint it used (`evidence-contract`). Check results use `PASS`, `FAIL`, `NOT RUN`, or `NOT APPLICABLE` only.

## sdlc-plan

Terminal tokens: `PLAN-READY` or `NEEDS-DECISION: <slot>`.

```
# Plan: <task-id> — <short title>
State: <in progress | blocked>
Workspace: <worktree path or branch>
Route: <task-routing row>  · Base revision: <commit>

## Skill Decision Record
Task class: <...> · Size: <...> · Stack: <...> · Stage: <...>
Candidates surveyed:
  - <skill> — REJECTED: <reason> | SELECTED
Unmet need: <none | description>

## Context sources
- <code-review-graph | graphify | llmwiki> — <used: query + result | absent | stale | NOT RUN: reason>

## Execution strategy
<INLINE | SUBAGENT-DRIVEN> — <why>; delegation authority: <source | not authorized → units run in order in one session>

## Files to touch
- <path> — <reason>, blast radius: <...>

## Documentation impact
- <document family> — <path> — writer <plugin/skill> — <required | none: reason>

## Checks
- <check> — <required | optional> — <command or skill>

## Open decisions
- NEEDS-DECISION: <slot> — <why it can't default>

PLAN-READY
```

## sdlc-developer

Terminal tokens: `IMPLEMENTED`, `BLOCKED: <reason>`. A pending `SCOPE-REQUEST` block has no terminal token.

```
## Slice implemented
Skill used: <plugin/skill>
Execution: <INLINE | unit <n> of <m>>
Files touched:
  - <path> (<added|modified|renamed|deleted>, +N/-M) — <what changed>
Unlisted files touched (routine, inside the plan's boundaries):
  - <path> — <reason, or "none">

## Secret scan
<PASS | FAIL: file:line — pattern | NOT RUN: reason> (scan-secrets.ps1 exit <code>)

## Vendoring headers
<none touched | updated: file — pkg@ver>

## Not done
- <gap, or "none">

IMPLEMENTED
```

## sdlc-documentation

Terminal tokens by mode: `IMPACT-ASSESSED`; `DOCS-UPDATED`, `DOCS-INCOMPLETE: <item>`; `RECORDED`; any mode `BLOCKED: <reason>`.

```
## Documentation <impact | update | record>
Manifest fingerprint: <sha256:... | not built yet (impact mode)>
| Document | Path | Writer | Action | State |
|---|---|---|---|---|
| <family> | <path> | <plugin/skill> | <updated | unchanged: reason | GAP> | <not started | in progress | blocked | accepted> |

## Checks
| Check | Command or method | Required | Result | Note |
|---|---|---|---|---|
| doc-coherence | check-coherence.ps1 | <yes|no> | <PASS|FAIL|NOT RUN|NOT APPLICABLE> | <exit code, reason> |
| reader test | fresh-reader check | <yes|no> | <...> | <authorization or reason> |

## Gaps
- GAP: <what is missing> - owner: <role> - acceptance: <condition>   (or "none")

DOCS-UPDATED
```

## sdlc-verify

Terminal tokens: `GATE-PASS`, `GATE-FAIL: <check>`, `GATE-INCOMPLETE: <check>`.

```
## Gate results
Manifest fingerprint: <sha256:...> (--check exit <code>) · Base: <commit>
| Check | Command | Required | Exit code | Result | Note |
|---|---|---|---|---|---|
| ... | ... | yes | ... | PASS|FAIL|NOT RUN|NOT APPLICABLE | <reason or raw script token> |

## Failing lines (only if any FAIL)
<file>:<line> <message>

GATE-PASS
```

- Every check in the required set gets a row, even when an earlier one failed.
- `GATE-PASS` only when every required row is `PASS` or justified `NOT APPLICABLE`.
- `GATE-FAIL` when any required row is `FAIL`. It wins over `GATE-INCOMPLETE`.
- `GATE-INCOMPLETE` when no row failed but a required row is `NOT RUN`. It is never a pass.

The default required set: the stack verification skill's checks (web: typecheck and lint; Flutter: analyze, boundaries, tests), plus `secret-scan` for every stack. `dependency-audit` and `doc-coherence` are conditional on the manifest. The selected profile can add checks, such as a production build.

## sdlc-review

Terminal tokens: `SHIP`, `DO-NOT-SHIP: <finding-id>`, `REVIEW-INCOMPLETE: <reason>`.

```
## Review scope
Manifest fingerprint: <sha256:...> · Base: <commit> · Files reviewed: <n of n, including untracked>
Layers: <1-6 covered | excluded with reason>

## Findings
F-<nn> | <SEVERITY> | <[Certain]/[Likely]/[Guessing]> | <file>:<line>
Trigger: <input or state>   Consequence: <what breaks>
Evidence: <file:line or command>   Correction: <what must become true>
(or "No findings.")

## Routing
<one ROUTE-TO-DEVELOPER block per blocking finding, or "none">

SHIP
```

The `## Findings` block is the portable record and is always present. A host may also offer a structured findings tool (Claude Code example: `ReportFindings`). Use it as well when it exists; never instead of the text block.
`REVIEW-INCOMPLETE` applies when a manifest file cannot be read, the manifest is stale, or a required layer cannot be reviewed. It is never `SHIP`.

## sdlc-task (pipeline result)

The command ends by presenting the walkthrough path, its `Status`, and the final fingerprint. It ends on no token; it never commits.

## The one rule that applies to every role

**Never end on anything other than the literal token.** No trailing "let me know if you'd like me to..." No summary paragraph after the token. The token is the last line, full stop — that's what makes it machine-parseable by whatever runs these roles.
