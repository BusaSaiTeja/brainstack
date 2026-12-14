# Code review protocol

Review observable behavior and impact against the current contract. Apply the affected layers; record justified exclusions.
Security, concurrency, and performance apply throughout; the final layer consolidates access evidence.

```text
1 Data -> 2 HTTP -> 3 Models/adapters -> 4 State/cache -> 5 UI -> 6 Access
                           -> Checks -> Findings -> Fix -> Re-review
```

## Skill, role, assistant, and optional plugins

[Likely] Use the owned `sdlc-core/code-review` skill as the review authority across all selected assistants.
The `sdlc-review` role owns review responsibility. Claude Code, Codex, Gemini, or Copilot supplies the supported execution environment.
A skill defines the process; a role defines responsibility; an assistant executes it. They are complementary choices.

```text
Project AGENTS.md + contracts -> code-review skill -> sdlc-review responsibility
                                      |
                       Applicable specialist methods
                                      |
                    Findings -> authorized fixes -> re-review
```

| Source | Selection | What to reuse and what to adapt |
|---|---|---|
| Owned six-layer protocol | **Required default.** | Nalsoft data/API/client/access paths, stack rules, concurrency, and current-content evidence. |
| Anthropic PR Review Toolkit | **Recommended specialist references.** | Code, behavioral test coverage, silent failures, types, and comment accuracy. Select relevant aspects; no automatic six-agent requirement. |
| Anthropic `code-review` plugin | **Optional Claude/GitHub PR pass.** | PR-focused issue validation and concise findings. Adapt diff-only scope, instruction discovery, skip rules, models, delegation, and publication. |
| Trail of Bits differential review | **Selected security specialist.** | Risk, callers, history, attack scenarios, and concrete impact; retain our severity and evidence contracts. |
| Superpowers review request/reception | **Review handoff and feedback references.** | Supply precise scope and expectations; verify suggestions before implementing. Adapt mandatory delegation and blanket process requirements. |
| Stack-specific references | **Required when affected.** | React composition/performance, Flutter state/device behavior, Oracle invariants/locks, and owned API/security audits. |

Inspected primary source: [Anthropic plugins at `e0ab6e5`](https://github.com/anthropics/claude-plugins-official/tree/e0ab6e51219eef74e417a0e1d89e5d53e5e763d4).
PR Review Toolkit's [review command](https://github.com/anthropics/claude-plugins-official/blob/e0ab6e51219eef74e417a0e1d89e5d53e5e763d4/plugins/pr-review-toolkit/commands/review-pr.md) identifies test, error, type, comment, code, and simplification aspects.
Its simplifier changes implementation; it is not part of a read-only review by default.

The separate [code-review command](https://github.com/anthropics/claude-plugins-official/blob/e0ab6e51219eef74e417a0e1d89e5d53e5e763d4/plugins/code-review/commands/code-review.md) assumes a GitHub PR and launches model-specific agents.
It also stops for an earlier Claude comment and limits some bug checks to the diff.
Our adapter must review the current requested content and relevant callers, even when a prior head already received comments.
Terminal output is the upstream default; its `--comment` path can publish. Posting requires the recorded authorization and supported host capability.

Adapt only accepted methods/resources into the organization procedure; do not install competing review authorities by default.
Keep internal `sdlc-core/code-review` distinct from the optional upstream command's alias in host exports.
The current work specifies this integration; it does not install or execute either plugin.

Referenced from repo [anthropics/claude-plugins-official](https://github.com/anthropics/claude-plugins-official/tree/e0ab6e51219eef74e417a0e1d89e5d53e5e763d4/plugins/pr-review-toolkit/agents) — focused review of behavior, tests, errors, types, and comments.
Referenced from repo [obra/superpowers](https://github.com/obra/superpowers/tree/22f0b463e7a5e579904dd6211a520321035526f7/skills/receiving-code-review) — verify review feedback against the current implementation before acting.

## Preparation

Identify the base revision, final diff, relevant untracked files, requirements, contracts, consumers, migrations, and deployment boundaries.
Inspect installed context tools and freshness; use targeted source when graphs/wiki are absent or stale.
Read the implementation and its callers, not only the diff. Trace the complete path for each changed business action.
Choose relevant schema/API/UI/security/performance skills; do not infer every narrow change needs every full-stack check.
Use an independent reviewer or fresh review context when available and authorized. No automatic delegation requirement applies.
Select the scope explicitly: worktree, staged changes, branch range, PR head/base, or repository audit.
Include relevant untracked files and dependent contracts; an unstaged-only default cannot establish a complete branch review.

## Select specialist checks by risk

| Trigger | Required focus |
|---|---|
| New or changed behavior | Requirements and behavioral test coverage, even when no test file changed. |
| Catch/fallback/retry or integration change | Silent failures, cancellation, degraded behavior, partial outcomes, and recovery. |
| Models, DTOs, validation, or state transitions | Type invariants, runtime boundaries, null/date/number mapping, and version semantics. |
| Comments, contracts, architecture, or runbooks | Accuracy against implementation and operational behavior; documentation coherence. |
| Identity, permissions, files, exports, SQL, secrets | Security review plus direct denial/abuse cases. |
| Async state, transactions, locks, refresh, offline writes | Response ordering, identity races, contention, idempotency, and crash/replay behavior. |
| Measured cost, latency, rendering, or query concerns | Representative profiling, budgets, and regression checks. |
| Requested simplification or refactor | Preserve observable behavior; execute as implementation, then verify and review the resulting change. |

Review reads implementation and writes findings. It does not silently edit code, commit, merge, deploy, or publish comments.
When fixes are already authorized, continue through the implementation route without requesting redundant permission.
Any simplifier edits invalidate affected review evidence and require relevant checks and re-review.

## Six layers

| Layer | Review obligations | Typical proof |
|---|---|---|
| 1. Data integrity | Ownership, invariants, aggregate boundaries, constraints, transaction owner, nested commits, versions, lock order, idempotency, audit, side effects. | Invalid writes, two-session races, rollback, migration and query-plan evidence. |
| 2. HTTP contract | Complete ORDS module inventory, method/path/binds, validation/limits, status/content type, errors, timeouts, retries, identity transport. | Contract parity and direct failure/denial calls. |
| 3. Models and adapters | Explicit DTO/model mapping, null/date/number rules, distinct versions, unknown input, generated artifacts, mock parity. | Mapper/serialization tests plus a real service sample. |
| 4. State and cache | State owner, query keys, invalidation, refresh concurrency, identity races, cache bounds, outbox durability, conflict/recovery. | Response-order, duplicate, logout/switch, restart and sync cases. |
| 5. User interaction | Loading/empty/error/denied/loaded, pending writes, retained drafts, conflicts, keyboard/focus, adaptive layout, measured performance. | Relevant component/device/browser checks and budget evidence. |
| 6. Access boundaries | Server identity/application/record/action checks, routes, exports/files, cookies, CORS/CSRF, logs, integration partial outcomes. | Direct cross-user/record/tenant denial and revocation cases. |

For Flutter, include state-owner disposal, event policy, resume/process death, permissions, deep links, and host/package boundaries.
For PWA, include worker updates, old cached clients, storage eviction, durable writes, and account isolation.
For ORDS, check the canonical module as a whole after redefinition, even when only one handler changed.
For integrations, prove behavior when external side effects succeed but the local request fails.

## Findings and release decisions

Each finding contains severity, location, trigger, consequence, supporting evidence, and a concrete correction.
Separate blocking defects, accepted risks, open questions, and optional improvements.
Avoid speculative findings, styling preferences presented as defects, or performance demands without a plausible workload.
Classify exploitability/data loss/integrity impact before assigning severity; severity alone does not explain a finding.
Record confidence separately from severity. A numerical confidence score is not a calibrated probability or release proof.
Keep unverified concerns as explicit questions/risks; do not hide missing required checks behind a confidence threshold.
Blocking findings require a fix or an explicit authorized exception under the project's release policy.
Documentation responsibility includes changed contracts, architecture, setup, operational recovery, and requirement-to-test links.

Run checks appropriate to the change; record exact scope, result, and limits.
Frontend success does not prove Oracle compilation, deployed identity, mobile signing, or production behavior.
Bind evidence to the reviewed content fingerprint and artifacts, not only a mutable branch name.
Relevant edits invalidate affected evidence. Re-review fixes, their callers, and newly exposed behavior.
The implementer must not report completion from an old review or a skipped required check.

## Completion record

Record requirement/task IDs, reviewed revision/content, layers covered, findings/dispositions, check results, remaining risks, and release decision owner.
Use existing product review paths; never create a competing review log for the same task.
After release, feed confirmed defects and incidents back into tests, review prompts, and relevant standards.

Source adaptation: Nalsoft Portal and TimeCapture `docs/03-architecture/16-code-review-protocol.md`.
This document generalizes the six-layer mechanism; product business decisions remain in their own contracts.
