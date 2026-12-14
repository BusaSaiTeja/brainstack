---
name: walkthrough
description: "Use at the end of the pipeline, after the verify and review roles both return, to write docs/walkthroughs/task-id.md — the terminal artifact a human reviews instead of the pipeline's raw transcripts. Binds every result to the change-manifest fingerprint and reports PASS, FAIL, NOT RUN, or NOT APPLICABLE per check. Mandatory Not-done and Not-run sections; silence about omitted scope or unrun checks is treated as a claim of completion."
---

# walkthrough

**Verb: document.** Run by the pipeline itself at the end of a task, not by a stack skill.

## Why this exists

Automated checks cover only what they test. The manual-verification section is the compensating control for behavior no check exercises: a human follows the steps and observes the result.
This is not paperwork. A walkthrough that hides an unrun check or an omitted requirement makes the task look done when it is not.

## Before writing

1. Run the manifest check from `evidence-contract`: `change-manifest.mjs --check .brain/evidence/<task-id>/change-manifest.json`.
2. Confirm the verify result and the review result name that same fingerprint.
3. If the check exits `1` (stale), or a result names another fingerprint, every affected result is `NOT RUN` for the current content. Re-run them, or write `Status: INCOMPLETE`.
4. If the check exits `2`, the manifest is `NOT RUN`. Write `Status: INCOMPLETE` and say why.
5. For changed simulators, inspect evidence for each reachable discrete state, transition, and boundary input before reporting visual verification.

For continuous inputs, record checked domain limits and boundary values. Sampled frames do not prove every intermediate value.
Check that geometry, values, units, captions, and status derive from the same current model state.
Record transition reversals, keyboard operation, reduced motion, and static fallback when affected.
Put missing checks in `Not run`; keep the required walkthrough section order below.

## Status values

Choose the first row that matches.

| Status | Condition |
|---|---|
| `BLOCKED` | The pipeline stopped before the gates: an open decision, a pending scope request, or a `BLOCKED` role. |
| `RED` | A required check is `FAIL`, or review returned `DO-NOT-SHIP`, after the permitted fix rounds. This includes a security fix that broke a gate. |
| `INCOMPLETE` | No failure remains, but a required check is `NOT RUN`, review is `REVIEW-INCOMPLETE`, or the evidence is stale. |
| `READY FOR REVIEW` | Every required check is `PASS` or justified `NOT APPLICABLE`, review returned `SHIP`, and all results name the current fingerprint. |

`READY FOR REVIEW` means ready for a human decision. It is not acceptance; the accepting owner records acceptance.
`INCOMPLETE` never reads as done. Its first line says which required check did not run.

## Required sections, in this order

```markdown
# Walkthrough: <task-id>

## Status
<READY FOR REVIEW | INCOMPLETE — <required check> NOT RUN | RED — <failed check or finding> | BLOCKED — <reason>>

## Evidence identity
| Item | Value |
|---|---|
| Base revision | <commit> |
| Manifest fingerprint | <sha256:...> (--check exit <code> at <time>) |
| Verify result fingerprint | <sha256:... — matches | differs> |
| Review result fingerprint | <sha256:... — matches | differs> |
| Excluded evidence records | <paths> |

## What changed and why
<2-5 sentences, plain language, no restating the diff line-by-line>

## Files touched
| File | Change | Blast radius |
|---|---|---|
| <path> | <added (untracked) | modified | renamed from <old> | deleted> | <callers/impact, or ASSUMPTION: if no context graph was available> |
(Every manifest entry appears here, including untracked additions and deletions.)

## Gate results
<the exact table the verify role returned, verbatim — not re-summarized>

## Review findings
| Severity | file:line | Finding | Disposition |
|---|---|---|---|
| <...> | <...> | <...> | <fixed | fix required | accepted risk | rejected | open question> |
(or "None" when review returned SHIP with no findings)

## Documentation
| Document | Path | Action | Check result |
|---|---|---|---|
| <family> | <path> | <updated | unchanged: reason | GAP> | <doc-coherence PASS|FAIL|NOT RUN|NOT APPLICABLE> |

## Not run
| Check | Required | Reason | Owner |
|---|---|---|---|
| <check> | <yes|no> | <why it did not run> | <role> |
(Mandatory. Write "None — every check ran or was justified NOT APPLICABLE" when empty.)

## Manual verification steps
1. <concrete, human-executable step — "open /CRM/#/leads, filter by stage=Qualified, confirm the new column sorts descending">
2. <...>
(This section is mandatory and must be non-empty. If you cannot think of a manual check, that itself is a signal the slice may be too thin to verify — say so rather than leaving this empty.)

## Open items
<decision records under the product decision directory, GAP lines with owner roles, or "none">

## Not done
<anything the original task asked for that isn't in this change. This section is mandatory even when the answer is "none" — silence here reads as completion, which is the one thing this section exists to prevent.>
```

## Wording rules

- Use only `PASS`, `FAIL`, `NOT RUN`, and `NOT APPLICABLE` for check results. Quote older script tokens (`SKIPPED`, `NOT COVERED`) in the note column only.
- Never write "done", "complete", "verified", or "all checks passed" when a required check is `NOT RUN`.
- A `NOT APPLICABLE` row carries its reason. "Not needed" is not a reason.
- A mock, a screenshot, or a type check is not evidence of deployed behavior. Say what each check proves.

## Where it goes

`docs/walkthroughs/<task-id>.md`, one file per task, never appended to or overwritten by a later task — if a task reopens, it gets a new file or a clearly marked new section with its own date.
The manifest excludes this file from the fingerprint, so writing it does not invalidate the evidence it reports.

## The RED case

If a security fix (post-review) breaks the gate, the walkthrough goes to `Status: RED` with both facts stated plainly: what the fix was, and what it broke. Do not revert the fix to force a green gate result — a document that hides a real regression to look complete is worse than one that honestly reports RED.

## Provenance

Referenced from repo [wheresryan22/anatomy](https://github.com/wheresryan22/anatomy/blob/1482e8469b0a9e0d8cc18ea2740a01423d29ae80/SKILL.md) — model-consistent readouts and verification of reachable states and transition reversals.
Method adapted in owned wording on 2026-11-13. No upstream files, physical analogy requirements, or executable tooling were copied.

<!-- dev-brain:export -->
## Exported shared resources

Repository paths named in this skill resolve inside this folder under `shared/`.

| Repository path | Exported copy |
|---|---|
| `DEV-BRAIN-PLAN.md` | `shared/DEV-BRAIN-PLAN.md` |
| `plugins/sdlc-core/skills/evidence-contract/SKILL.md` | `shared/plugins/sdlc-core/skills/evidence-contract/SKILL.md` |
| `plugins/sdlc-core/skills/evidence-contract/scripts/change-manifest.mjs` | `shared/plugins/sdlc-core/skills/evidence-contract/scripts/change-manifest.mjs` |
| `plugins/sdlc-core/skills/evidence-contract/scripts/change-manifest.test.mjs` | `shared/plugins/sdlc-core/skills/evidence-contract/scripts/change-manifest.test.mjs` |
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
