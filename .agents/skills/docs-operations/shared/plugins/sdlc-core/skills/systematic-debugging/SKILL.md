---
name: systematic-debugging
description: "Use when a bug, failing test, incident symptom, or unexpected behavior needs investigation before any fix. Produces a reproduction, an evidenced root cause, a safe correction, regression proof, and recovery steps in the task or incident record. Never applies a fix before the cause has evidence, stacks speculative changes, or repairs production data without approval."
---

# systematic-debugging

## Purpose

Find the cause of a failure before changing behavior.
Prove the correction with a regression test that fails before and passes after.
Recover affected data, clients, and users when the failure escaped.

```text
Reproduce -> Isolate cause -> Safe correction -> Regression proof -> Recovery
    ^              |
    +-- new evidence or failed hypothesis
```

No fix is proposed before the cause has evidence.

## Triggers

- A user, tester, or monitor reports wrong behavior.
- A test fails, including an intermittent failure.
- `sdlc-core/maintain` opens an incident and containment is complete.
- A verification skill reports a failure that the change author cannot explain.
- An earlier fix did not resolve the symptom.

## Inputs

| Input | Source | Required |
|---|---|---|
| Symptom | Error text, stack trace, logs, screenshots, defect record | Yes |
| Environment identity | Revision, artifact, configuration, device or browser, backend version | Yes |
| Actor and data state | Role and sanitized data conditions | When behavior depends on them |
| Recent changes | `git log`, lockfiles, configuration, migrations, deployments | Yes |
| Contracts | MD.050, OpenAPI, MD.070, stack rules | When the expected behavior is disputed |
| Incident record | `docs/14-operations/incidents/<id>.md` | Incident mode |

## Applicable profiles

All selected profiles. Typical evidence sources:

| Profile | Evidence sources |
|---|---|
| `web-react`, `web-react-pwa`, `web-nextjs` | Browser console, network trace, worker state, Query cache state, server logs for Next.js. |
| `mobile-flutter-bloc` | `flutter logs`, DevTools, Bloc transitions, device lifecycle events, crash reports. |
| `backend-oracle-ords` | ORDS response and log, PL/SQL error stack, actual execution plans, lock waits, session state. |
| `universal` | Logs, tests, and recorded inputs. |

## Authority

| Action | Limit |
|---|---|
| Read | Source, history, logs, and records in scope; production logs only through authorized access. |
| Execute | Local tests, reproduction scripts, debuggers, profilers, read-only queries in non-production. |
| Temporary instrumentation | Allowed in the working tree only. Mark each line `DEBUG(<task>)`. Remove before review. |
| Corrections | Through the implementation skill in authorized scope, for example `react-sdlc/react-slice` or `flutter-sdlc/flutter-slice`. |
| Needs human approval | Production data repair, production configuration change, user-visible notices, emergency release. |
| Never | Commit, push, disable a failing test to pass, or delete evidence. |

## Procedure

Reproduce:

1. Record the symptom with exact error text, stack trace, environment identity, and actor role.
2. Reproduce in a controlled environment. Record minimal steps and failure frequency.
3. When the failure does not reproduce, collect more evidence. Do not guess a cause.
4. List recent changes: commits, dependencies, configuration, migrations, and deployed artifacts.

Isolate cause:

5. Trace the data flow backward from the symptom to its origin.
6. Use the six layers from `workflow/code-review.md` to locate the failing boundary.
7. Add boundary instrumentation when the failing layer is unclear. Mark it `DEBUG(<task>)`.
8. Compare with a working equivalent: earlier revision, similar code, or other environment.
9. List every difference between the working and failing cases.
10. State one hypothesis and the evidence that supports it.
11. Test the hypothesis with the smallest change. Change one variable at a time.
12. When the test disproves the hypothesis, revert that change and form a new one.
13. Stop after three failed fix attempts. Escalate an architecture question to `technical-owner`.
14. Record the confirmed cause with `file:line` and the mechanism.

Safe correction:

15. Write a regression test at the lowest level that reproduces the cause.
16. Run the test on the unfixed content. Confirm that it fails for the expected reason.
17. Correct the cause at its source, through the implementation skill. Make no unrelated change.
18. List the blast radius: callers, stored data, other clients, and supported versions.

Regression proof:

19. Run the regression test on the corrected content. Confirm that it passes.
20. Run the affected stack verification on the final content.
21. Remove every `DEBUG(<task>)` line. Confirm with a search.
22. Send the correction to `sdlc-core/code-review`.

Recovery:

23. Define repair for affected data, caches, clients, and devices. Request approval for production repair.
24. Record why the defect escaped: missing test, review gap, contract gap, or monitoring gap.
25. Send reusable lessons to tests, runbooks, or Dev Brain guidance through `dev-brain-maintainer`.

Intermittent and concurrency failures need deterministic reproduction.
Use controlled delays, two sessions, parallel requests, forced token expiry, or process death.
Use the concurrency table in `DEV-BRAIN-PLAN.md` section 4 to select the case.

Return to step 1 when any of these happen:

- A plan to fix now and investigate later.
- A change made to see whether it works.
- Several changes tested together.
- A cause stated without evidence.
- A fix that the author cannot explain.
- Each fix exposes a new failure elsewhere.

Root-cause record:

```text
Symptom: <error text and impact>
Reproduction: <steps> | frequency: <n of m> | environment: <identity>
Cause: <file:line> - <mechanism> - evidence: <command and exit code, or file:line>
Escape reason: <missing test | review gap | contract gap | monitoring gap>
Correction: <change summary> - implementation skill: <registry ID>
Regression proof: <test ID> - before: FAIL - after: PASS - fingerprint: <hash>
Blast radius and recovery: <scope, repair, approval, evidence>
Status: in progress | blocked | accepted
```

## Outputs

- The root-cause record in the existing task record: `docs/09-delivery-plans/<task>.md`, the task walkthrough, or the incident record.
- A regression test in the product test suite, written through the implementation skill.
- A recovery plan with approvals and evidence, when the failure escaped.
- Do not create a separate debugging log.

## Checks

| ID | Check | PASS condition |
|---|---|---|
| C1 | Reproduction | Steps and frequency are recorded, or `NOT REPRODUCED` with the evidence collected. |
| C2 | Evidenced cause | The cause cites `file:line` or command output, not inference alone. |
| C3 | Test fails first | The regression test result on unfixed content is `FAIL` for the expected reason. |
| C4 | Test passes after | The regression test result on corrected content is `PASS`. |
| C5 | Instrumentation removed | A search for `DEBUG(<task>)` returns no match. |
| C6 | Stack verification | The affected verification skill reports `PASS` on the final fingerprint. |
| C7 | Review | `sdlc-core/code-review` covers the correction. |
| C8 | Recovery | Escaped-failure repair is recorded, or `NOT APPLICABLE` with a reason. |

## Failure handling

| Condition | Action |
|---|---|
| Cannot reproduce | Record `NOT REPRODUCED`. Add targeted diagnostics; do not ship a speculative fix. |
| Three fix attempts failed | Stop. Escalate the architecture question to `technical-owner`. |
| Regression test cannot reproduce the cause | Record the gap and the manual reproduction. Request a test seam from `technical-owner`. |
| Correction needs a file outside the authorized scope | Request a scope change. Do not edit outside scope. |
| Expected behavior is disputed | Use `sdlc-core/arbitration` with both positions and their evidence. |
| Production evidence needs access | Request access from `operations-owner`. Record the blocker. |

## Owner

Skill owner: `dev-brain-maintainer`. Investigation and correction: the developer on the task.
Production repair approval: `operations-owner` or `release-owner`. Architecture escalation: `technical-owner`.

## Provenance

Referenced from repo [obra/superpowers](https://github.com/obra/superpowers/blob/22f0b463e7a5e579904dd6211a520321035526f7/skills/systematic-debugging/SKILL.md) — root-cause phases, failed-fix stop, and diagnostic red flags.

Authored for Dev Brain on 2026-11-12 from DEV-BRAIN-PLAN.md sections 5 and 7, and `workflow/task-routing.md`.
Adapts the four-phase root-cause method, the three-failed-fixes stop, and the red-flag list from Superpowers systematic debugging at
https://github.com/obra/superpowers/tree/22f0b463e7a5e579904dd6211a520321035526f7 (upstream path: skills/systematic-debugging/SKILL.md).
Dev Brain adds the six-layer boundary trace, the recovery phase, instrumentation markers, and evidence rules.
No upstream files were copied. Registry status: `authored`.
