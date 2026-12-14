---
name: code-review
description: "Use when a change, branch, pull request, or repository area needs review before acceptance or release. Produces scope-bound six-layer findings with severity, file:line, failure scenario, and disposition in docs/11-code-reviews/task.md. Never edits implementation, commits, merges, or publishes comments without human approval."
---

# code-review

## Purpose

Review the observable behavior of one change against its current contracts.
Apply the six-layer protocol in `workflow/code-review.md`. That file owns layer obligations and source selection.
Bind every finding and check result to one reviewed content fingerprint.
Route fixes through implementation, then re-review the new content.

```text
Change manifest -> Context -> Risk triggers -> Layers 1..6 -> Findings
      -> Disposition -> Authorized fixes -> Re-review -> Review report
```

## Triggers

- The `sdlc-review` role starts review after the developer reports the implementation complete.
- A human requests review of a worktree, staged change, branch range, pull request, or repository area.
- Review feedback arrives and needs verification against current behavior before any change.
- A fix changes content that an earlier review round covered.

Do not use this skill to make design decisions, run builds, or apply fixes.
Use `sdlc-core/ui-ux-web` or `sdlc-core/ui-ux-mobile` for design and the stack verification skills for builds.

## Inputs

| Input | Source | Required |
|---|---|---|
| Scope type | Worktree, staged, branch range, pull request head/base, or repository area | Yes |
| Change manifest and fingerprint | `.brain/evidence/<task-id>/change-manifest.json` from `sdlc-core/evidence-contract` | Yes |
| Base revision | Recorded base commit or merge base | Yes, except repository area |
| Task and requirement IDs | `docs/09-delivery-plans/<task>.md`, PRD, MD.050 | Yes; otherwise `GAP` |
| Affected contracts | MD.050, OpenAPI, MD.070, threat model, design system | When the layer applies |
| Verification results | `react-sdlc/react-verify`, `flutter-sdlc/flutter-verify`, `api-architect/api-audit`, `schema-architect/schema-audit` | When affected |
| Project rules | Product `AGENTS.md` and selected `rules/**` files | Yes |
| Context tools | `.code-review-graph/`, `graphify-out/graph.json`, `llmwiki/index.md` | Optional; check freshness |

## Applicable profiles

| Profile | Usual layers | Profile-specific review focus |
|---|---|---|
| `universal` | Per change | Requirements, contracts, evidence, access. |
| `web-react`, `web-react-pwa` | 2-6 | `rules/stack/react.md`; PWA worker updates, old cached clients, eviction, durable writes, account isolation. |
| `web-nextjs` | 1-6 | Server/client boundary, per-user cache isolation, selected static or Node deployment mode. |
| `mobile-flutter-bloc` | 2-6 | `rules/stack/flutter.md`; state-owner disposal, event policy, resume, process death, permissions, deep links. |
| `backend-oracle-ords` | 1, 2, 6 | `rules/stack/oracle-ords.md`; complete module after redefinition, transaction owner, locks, idempotency. |
| `backend-node-service` | 1, 2, 4, 6 | `rules/stack/node-service.md`; fail-closed config, listener isolation, atomic store state, bounded upstream timeouts, redacted logs. |

## Authority

| Action | Limit |
|---|---|
| Read | Any repository file, its contracts, and callers of changed code. |
| Execute | Read-only `git` commands, the evidence-contract manifest script, search, and context-graph queries. No builds, installs, or migrations. |
| Write | The review report, and the change manifest under `.brain/evidence/<task-id>/` when none exists. Never implementation, tests, or configuration. |
| Fixes | Route each fix to the implementation owner. Authorized fixes continue through implementation and verification. |
| Needs human approval | Publishing pull request comments, accepting a blocking exception, merging, deploying. |
| Never | Commit, push, merge, stash, reset, or run a simplifier as part of review. |

When the host role has no write tool, return the report content. The `sdlc-documentation` role writes the file.

## Procedure

1. Record the scope type, task ID, base revision, and head revision or worktree state.
2. Use the one change manifest from `sdlc-core/evidence-contract`. It includes untracked files.
3. Confirm that the stored manifest is current. A missing manifest is built with the same script.

```bash
node <evidence-contract>/scripts/change-manifest.mjs --check .brain/evidence/<task-id>/change-manifest.json
node <evidence-contract>/scripts/change-manifest.mjs --base <base-rev> --task <task-id> \
     --out .brain/evidence/<task-id>/change-manifest.json
```

4. Exit `1` means stale content: rebuild the manifest. Exit `2` means `NOT RUN`: stop the review.
5. For branch or pull request scope, use the merge base. Confirm `git status --porcelain` is empty first.
6. For a repository area, build with `--base empty`. Record the reviewed area and the exclusions.
7. Check context-tool freshness. Use targeted queries; fall back to source when tools are absent or stale.
8. Read the requirements, contracts, and project rules for the task.
9. Read each changed file in full. Read the callers of each changed function.
10. Trace each changed business action from data to access boundary.
11. Select specialist focus from the risk-trigger table below. Do not load every method for every change.
12. Review each applicable layer. Record a reason for each excluded layer.
13. Collect verification results. Accept only results bound to the current fingerprint.
14. Write each finding in the finding format. Assign severity, confidence, and disposition.
15. Route blocking findings to implementation with the required outcome, not a patch.
16. After fixes, rebuild the manifest. Re-review changed files, their callers, and newly exposed behavior.
17. Write the report from the template. Name the release decision owner.

| Risk trigger | Required focus | Adapted method or delegate |
|---|---|---|
| New or changed behavior | Behavioral test coverage, even when no test changed | PR Review Toolkit `pr-test-analyzer` method |
| Catch, fallback, retry, or integration change | Silent failures, partial outcomes, recovery | PR Review Toolkit `silent-failure-hunter` method |
| Models, DTOs, validation, state transitions | Type invariants, null/date/number mapping, versions | PR Review Toolkit `type-design-analyzer` method |
| Comments, contracts, architecture, runbooks | Accuracy against implementation | PR Review Toolkit `comment-analyzer` method; `sdlc-core/doc-coherence` |
| Any change | Project-rule conformance and defects | PR Review Toolkit `code-reviewer` method |
| Identity, permissions, files, exports, SQL, secrets | Direct denial and abuse cases | `sdlc-core/security-review`, `sdlc-core/secret-scan` |
| Async state, transactions, locks, refresh, offline writes | Ordering, races, idempotency, replay | Layers 1 and 4; concurrency table in `DEV-BRAIN-PLAN.md` section 4 |
| Cost, latency, rendering, or query concerns | Measured budgets | `sdlc-core/performance-review` |
| Interface change | States, accessibility, interaction | `sdlc-core/ui-ux-review` |
| API or schema change | Contract parity, module inventory, invariants | `api-architect/api-audit`, `schema-architect/schema-audit` |

Check requirement fulfillment and standards conformance separately within each applicable layer.
A standards pass cannot establish that the requested behavior exists. Cite the requirement for missing, incorrect, or unrequested behavior.
For warranted tests, check observable outcomes and independent expected values under ENG-21.
Flag assertions that reproduce implementation logic or mocks that bypass the behavior being claimed.
Treat abstraction concerns as design judgments unless a contract or demonstrated failure makes them defects.

Finding format:

```text
F-<nn> | <SEVERITY> | <[Certain]/[Likely]/[Guessing]> | <file>:<line>
Layer: <1-6>        Rule or contract: <rule ID or document section>
Trigger: <input or state that causes the failure>
Consequence: <wrong result, breach, data loss, or crash>
Evidence: <file:line, command plus exit code, or fetched URL>
Correction: <what must become true>
Disposition: <value from the disposition table>
```

| Severity | Meaning | Release effect |
|---|---|---|
| `CRITICAL` | Exploitable access breach, credential exposure, data loss, or data corruption on a supported path. | Blocks release. |
| `HIGH` | Wrong business result, integrity or denial gap, or failed required check on a likely path. | Blocks release. |
| `MEDIUM` | Defect with limited scope, a workaround, or an unlikely trigger. | Fix or record an owned exception. |
| `LOW` | Minor defect without user-visible failure. | Optional. |

Classify exploitability, data loss, and integrity impact before severity. Record confidence separately.
A finding without a concrete trigger is an open question, not a defect.

| Disposition | Condition |
|---|---|
| `fix required` | Correction is pending. |
| `fixed` | Re-review on the new fingerprint confirms the correction. |
| `accepted risk` | Approver role, scope, compensating control, and expiry are recorded. |
| `rejected` | Evidence shows the finding does not apply. |
| `open question` | A contract owner must answer; record `GAP` and owner. |
| `optional improvement` | Not a defect; no release effect. |

## Outputs

- `docs/11-code-reviews/<task>.md` from `templates/review-report.md`. An existing product review path overrides this default.
- One report per task. Add a dated round for each re-review; keep earlier rounds.
- One routing block per blocking finding for the implementation owner.
- Under the `sdlc-review` role, the terminal token defined in `sdlc-core/output-contracts`.

## Checks

| ID | Check | PASS condition |
|---|---|---|
| C1 | Manifest completeness | Every path in `git status --porcelain -uall`, except excluded evidence records, appears in the manifest. |
| C2 | Fingerprint binding | `change-manifest.mjs --check` exits `0` at report time, and the report names that fingerprint. |
| C3 | Layer coverage | Each of the six layers has a review result or a written exclusion reason. |
| C4 | Finding completeness | Each finding has every field of the finding format. |
| C5 | Blocking disposition | No `CRITICAL` or `HIGH` finding remains without `fixed` or an approved `accepted risk`. |
| C6 | Check honesty | Each required check shows `PASS`, `FAIL`, `NOT RUN`, or justified `NOT APPLICABLE`. `NOT RUN` never counts as a pass. |
| C7 | Re-review | Each fix round has a re-review on its new fingerprint. |
| C8 | Read-only review | The manifest `--check` after review still exits `0`; the report is an excluded evidence record. |

Report each check as `PASS`, `FAIL`, `NOT RUN`, or `NOT APPLICABLE` with a reason.

## Failure handling

| Condition | Action |
|---|---|
| Base revision unknown | Stop and ask for it. Never default to an unstaged-only diff. |
| Manifest script exits `2` | Record the manifest as `NOT RUN`. The review cannot conclude `SHIP`. |
| A manifest file cannot be read | Record `NOT RUN` for that file. The review cannot conclude `SHIP`. |
| Context graph stale or absent | Read source directly and record the limit. |
| Verification result missing or bound to an older fingerprint | Record `NOT RUN`. Block readiness until verification reruns. |
| Plan and implementation disagree on a convention | Use `sdlc-core/arbitration`. Do not pick a winner. |
| Contract missing for an affected layer | Record `GAP` with the owner role. Keep the finding as an open question. |
| The review needs execution to conclude | Stop and request the stack verification skill. |
| A fix arrives during review | Rebuild the manifest. Restart from step 3 on the new content. |

## Owner

Skill owner: `dev-brain-maintainer`. Review responsibility: the `sdlc-review` role.
Release decision on blocking findings: `release-owner`. Security exceptions: `security-owner`.

## Provenance

Authored for Dev Brain on 2026-11-12 from DEV-BRAIN-PLAN.md section 7, with sections 4 and 5, and `workflow/code-review.md`.
Referenced from repo [anthropics/claude-plugins-official](https://github.com/anthropics/claude-plugins-official/tree/e0ab6e51219eef74e417a0e1d89e5d53e5e763d4/plugins/pr-review-toolkit/agents) — behavioral tests, silent failures, types, comments, and code review.
Referenced from repo [mattpocock/skills](https://github.com/mattpocock/skills/tree/5863806dd4e15c63174bee4e7515a4256792ecfa/skills/engineering) — separate requirement and standards assessment, plus independent expectations in behavior tests.
Adapted aspects: `code-reviewer`, `pr-test-analyzer`, `silent-failure-hunter`, `type-design-analyzer`, `comment-analyzer`. The `code-simplifier` is excluded from review.
The six-layer mechanism generalizes the Nalsoft Portal and TimeCapture `docs/03-architecture/16-code-review-protocol.md`.
No upstream files were copied. Registry status: `authored`.

<!-- dev-brain:export -->
## Exported shared resources

Repository paths named in this skill resolve inside this folder under `shared/`.

| Repository path | Exported copy |
|---|---|
| `DEV-BRAIN-PLAN.md` | `shared/DEV-BRAIN-PLAN.md` |
| `plugins/sdlc-core/skills/evidence-contract/SKILL.md` | `shared/plugins/sdlc-core/skills/evidence-contract/SKILL.md` |
| `plugins/sdlc-core/skills/evidence-contract/scripts/change-manifest.mjs` | `shared/plugins/sdlc-core/skills/evidence-contract/scripts/change-manifest.mjs` |
| `plugins/sdlc-core/skills/evidence-contract/scripts/change-manifest.test.mjs` | `shared/plugins/sdlc-core/skills/evidence-contract/scripts/change-manifest.test.mjs` |
| `plugins/sdlc-core/skills/output-contracts/SKILL.md` | `shared/plugins/sdlc-core/skills/output-contracts/SKILL.md` |
| `profiles/documents/catalog.json` | `shared/profiles/documents/catalog.json` |
| `profiles/documents/design-brainstorm-page.md` | `shared/profiles/documents/design-brainstorm-page.md` |
| `profiles/documents/nalsoft-structure.json` | `shared/profiles/documents/nalsoft-structure.json` |
| `profiles/documents/test-cases.md` | `shared/profiles/documents/test-cases.md` |
| `profiles/documents/test-plan.md` | `shared/profiles/documents/test-plan.md` |
| `profiles/documents/test-report.md` | `shared/profiles/documents/test-report.md` |
| `profiles/documents/timecapture-structure.json` | `shared/profiles/documents/timecapture-structure.json` |
| `profiles/documents/uat.md` | `shared/profiles/documents/uat.md` |
| `rules/global.md` | `shared/rules/global.md` |
| `rules/organizations/nalsoft.md` | `shared/rules/organizations/nalsoft.md` |
| `rules/platform/backend.md` | `shared/rules/platform/backend.md` |
| `rules/platform/mobile.md` | `shared/rules/platform/mobile.md` |
| `rules/platform/web.md` | `shared/rules/platform/web.md` |
| `rules/stack/flutter.md` | `shared/rules/stack/flutter.md` |
| `rules/stack/mcp-fastmcp.md` | `shared/rules/stack/mcp-fastmcp.md` |
| `rules/stack/nextjs.md` | `shared/rules/stack/nextjs.md` |
| `rules/stack/node-service.md` | `shared/rules/stack/node-service.md` |
| `rules/stack/oracle-ords.md` | `shared/rules/stack/oracle-ords.md` |
| `rules/stack/react-pwa.md` | `shared/rules/stack/react-pwa.md` |
| `rules/stack/react.md` | `shared/rules/stack/react.md` |
| `rules/standards/api.md` | `shared/rules/standards/api.md` |
| `rules/standards/compatibility.md` | `shared/rules/standards/compatibility.md` |
| `rules/standards/design.md` | `shared/rules/standards/design.md` |
| `rules/standards/identity.md` | `shared/rules/standards/identity.md` |
| `rules/standards/offline-sync.md` | `shared/rules/standards/offline-sync.md` |
| `rules/universal/change-authority.md` | `shared/rules/universal/change-authority.md` |
| `rules/universal/evidence.md` | `shared/rules/universal/evidence.md` |
| `rules/universal/security.md` | `shared/rules/universal/security.md` |
| `workflow/auto-routing.md` | `shared/workflow/auto-routing.md` |
| `workflow/branching-and-environments.md` | `shared/workflow/branching-and-environments.md` |
| `workflow/code-review.md` | `shared/workflow/code-review.md` |
| `workflow/design.md` | `shared/workflow/design.md` |
| `workflow/documentation.md` | `shared/workflow/documentation.md` |
| `workflow/release-backend.md` | `shared/workflow/release-backend.md` |
| `workflow/release-mcp.md` | `shared/workflow/release-mcp.md` |
| `workflow/release-mobile.md` | `shared/workflow/release-mobile.md` |
| `workflow/release-node-service.md` | `shared/workflow/release-node-service.md` |
| `workflow/release-web.md` | `shared/workflow/release-web.md` |
| `workflow/task-routing.md` | `shared/workflow/task-routing.md` |
