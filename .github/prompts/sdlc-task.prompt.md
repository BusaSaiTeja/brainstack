---
description: "Run the sdlc pipeline for one task (route -> plan -> approve -> implement -> document -> verify + review -> walkthrough), with evidence bound to one change-manifest fingerprint."
---

> Translated by dev-brain from a Claude Code command file (plugins/sdlc-core/commands/sdlc-task.md). Claude-specific tool lists, model settings, and argument substitution are not carried over; this is not behavior parity.


Run the Dev Brain SDLC pipeline for one task, end to end, stopping at the points where a human decision is required.

```text
route -> lock check -> plan (+ doc impact) -> human approval -> implement -> document
      -> change manifest -> verify || review -> fix rounds -> records -> walkthrough -> human
```

The five roles are responsibilities: `sdlc-plan`, `sdlc-developer`, `sdlc-documentation`, `sdlc-verify`, `sdlc-review`. Each role file states its limits and its output contract (`sdlc-core/output-contracts`).

## Execution mode

Decide this before step 1 and state it in your first reply.

| Mode | When | How roles run |
|---|---|---|
| One-agent (default) | No recorded authorization for separate agents | This session performs each role in order, under that role's limits. Review stays read-only even here. |
| Separate agents | The user authorized it for this task, the product `AGENTS.md` allows it, or the host policy enables it | Start each role as its own agent (Claude Code option: its subagent mechanism). Verify and review may run in parallel. |

Record the authorization source. Running this command does not by itself authorize separate agents.

## Steps

1. **Establish the task.** Take it from the command arguments (Claude Code: `$ARGUMENTS`): a task ID from the project's tracker, or a plain description. If there are none, ask what the task is; don't guess from recent context or the working tree.
2. **Route it.** Classify the task with the routing table in `workflow/task-routing.md` and load only the skills that row names. Routes that change the pipeline:
   - **Code review only:** skip steps 4-7. Build the manifest for the requested scope, run the review role, then the documentation role in `record` mode.
   - **Bug or incident:** the plan starts with reproduction and cause analysis through `sdlc-core/systematic-debugging`; incidents also use `sdlc-core/maintain`.
   - **Documentation only:** the plan names documents instead of source files; implementation is the documentation role in `update` mode.
   - **Release, deployment, or publication:** stop after the plan. The `*-ship`, `api-publish`, and `schema-promote` skills need explicit human approval for each external action.
3. **Check the workspace lock.** One task per workspace (worktree or checkout). Read the plan directory (`docs/09-delivery-plans/`, or legacy `docs/plans/`) and `docs/walkthroughs/`. Stop and name the task when a plan for this same workspace has `State: in progress` or `State: blocked` and its walkthrough is missing or has `Status: BLOCKED`. A finished pipeline run has a walkthrough with `READY FOR REVIEW`, `INCOMPLETE`, or `RED`. A plan without `State` or `Workspace` lines (older format) counts as `in progress` in this workspace.
4. **Plan.** Run the `sdlc-plan` role. It writes `<plan-directory>/<task-id>.md` with the route, files, checks, execution strategy, and the documentation impact from the `sdlc-documentation` role in `impact` mode. Present its output verbatim.
5. **Stop and wait for explicit human approval of the plan.** If it returned `NEEDS-DECISION`, resolve the named decision with the human and re-run the plan role before going further — never proceed past an open decision by picking a default. Record the approved base revision (`git rev-parse HEAD`, or `empty` for a repository without commits).
6. **Implement.** Run the `sdlc-developer` role with the approved plan path. `INLINE`: one run. `SUBAGENT-DRIVEN` with recorded authorization: one developer run per unit, then the plan's integration step; without authorization, run the units in order in this session. A `SCOPE-REQUEST` goes to the human; wait for the answer. An approved request extends the task's scope for that file and purpose.
7. **Document.** Run the `sdlc-documentation` role in `update` mode. Documentation changes are part of the change, so they happen before the manifest.
8. **Build the change manifest.** Run `sdlc-core/evidence-contract`'s `scripts/change-manifest.mjs --base <approved base> --task <task-id> --out .brain/evidence/<task-id>/change-manifest.json`. It lists added, modified, renamed, deleted, and untracked files and prints the fingerprint. Exit `2` is `NOT RUN`: stop and write an `INCOMPLETE` walkthrough.
9. **Gate.** Run the `sdlc-verify` and `sdlc-review` roles against that manifest path, in parallel when separate agents are authorized, otherwise verify then review. Both must name the same fingerprint.
10. **Handle routed failures.** Send each `ROUTE-TO-DEVELOPER` block to the developer role as a continuation of the same task. After the fix, re-run step 7 when documents are affected, rebuild the manifest (step 8), and re-run both gates. Allow at most 2 fix rounds, plus 1 extra round reserved for a security finding: at most 4 gate runs per task. Then stop and write the walkthrough with the remaining result. If a security fix breaks a gate, the walkthrough goes `RED` stating both facts — do not revert the fix to force a green result.
11. **Write evidence records.** Run the `sdlc-documentation` role in `record` mode for the review report and any arbitration records.
12. **Write the walkthrough.** Apply the `walkthrough` skill: run the manifest `--check`, then write `docs/walkthroughs/<task-id>.md` from the roles' verbatim output, with its `Status`, `Evidence identity`, `Not run`, manual-verification, and `Not done` sections.
13. **Update the tracker,** if this project has one — status transitions are a human-visible side effect, so say what you changed. If there's no tracker wired up, say that plainly rather than silently skipping the step.
14. **Present the walkthrough path, its `Status`, the fingerprint, and the uncommitted change.** **Stop here — do not commit, push, or otherwise mutate git state.** That is always a human action.

## Evidence binding

- Every gate result, review result, documentation check, and the walkthrough name the manifest fingerprint they used.
- A result bound to an older fingerprint is `NOT RUN` for the current content. Any edit after step 8 means rebuild and re-run.
- `READY FOR REVIEW` needs every required check `PASS` or justified `NOT APPLICABLE`, review `SHIP`, and one shared, current fingerprint. A required `NOT RUN` makes the walkthrough `INCOMPLETE`, never done.
