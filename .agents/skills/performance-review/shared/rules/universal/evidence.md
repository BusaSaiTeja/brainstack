# Evidence and completion

Applies to every check, review, and release claim in every stack. Loads for the verify, review, and release stages.
Expands [GLOBAL-08 and GLOBAL-09](../global.md). Related: [evidence-contract skill](../../plugins/sdlc-core/skills/evidence-contract/SKILL.md), [review findings](../../workflow/code-review.md#findings-and-release-decisions), [change authority](change-authority.md).

```text
Base revision -> Change manifest -> Content fingerprint -> Checks -> Review -> Release record
                       ^                                       |
                       +------ relevant edit invalidates ------+
```

Use exactly four check results: `PASS`, `FAIL`, `NOT RUN`, and `NOT APPLICABLE`.

## Check results

| ID | Required evidence behavior | Enforcer |
|---|---|---|
| EVID-01 | Record each check with its result, exact command or method, scope, exit code, environment, and content fingerprint. | Evidence record review: a record without command and exit code is invalid. |
| EVID-02 | Report `PASS` only when the check ran against the recorded content and met its stated pass condition. | Gate test: an empty suite, zero collected tests, or a skipped script reports `NOT RUN`. |
| EVID-03 | Report a required check that did not run as `NOT RUN`. Any required `NOT RUN` or `FAIL` blocks the overall verdict. | Gate fixture: a missing required script makes the aggregate result nonzero. |
| EVID-04 | Give each `NOT APPLICABLE` a scope reason, such as "no SQL changed". Treat an unexplained `NOT APPLICABLE` as `NOT RUN`. | Review rejects `NOT APPLICABLE` without a reason tied to the change manifest. |
| EVID-05 | Quote the failing lines and exit code for each `FAIL`. Do not summarize a failure without its output. | Report review against the [evidence-contract](../../plugins/sdlc-core/skills/evidence-contract/SKILL.md) evidence shapes. |
| EVID-06 | Never skip, weaken, or delete a check to get a pass. Treat a gate definition change as a reviewed behavior change. | Diff review of CI and gate configuration; the selected profile lists its required checks. |

## Change manifest and content identity

| ID | Required evidence behavior | Enforcer |
|---|---|---|
| EVID-07 | Build the change manifest from the base revision. Include modified, added, untracked, renamed, and deleted files. | Compare `git diff --name-status <base>` with `git status --porcelain`; fixture with an untracked file. |
| EVID-08 | Bind evidence to a content fingerprint: a hash over manifest paths and file contents, plus artifact digests. A branch name is not identity. | Release gate recomputes the fingerprint and compares it with the recorded value. |
| EVID-09 | Invalidate a check and its dependent reviews when a relevant file changes after the check ran. Re-run affected checks and re-review. | A fingerprint mismatch at the release gate marks the affected results `NOT RUN`. |
| EVID-10 | Record the environment identity: toolchain versions, brain and profile revision, target browser or device, and service endpoints without credentials. | Evidence record review; a record without environment identity is invalid. |

## Integration evidence

| ID | Required evidence behavior | Enforcer |
|---|---|---|
| EVID-11 | Treat mocks, fakes, and MSW handlers as development aids. They do not prove deployed endpoints, identity, database behavior, or signing. | Release gate requires a real-service check per affected integration, or records it as `NOT RUN`. |
| EVID-12 | Keep mocks aligned with real DTOs, errors, access scope, and state transitions. Compare them with a real service sample. | Contract test that validates mock fixtures against the canonical contract. |
| EVID-13 | Report live Oracle, iOS and store, VM recovery, and Shorebird patch checks as separate capabilities with separate results. | Release record lists each capability; an unavailable environment is `NOT RUN`, never `PASS`. |
| EVID-14 | State what each artifact proves. A screenshot proves appearance; a scanner lists findings; neither proves behavior or security. | Review checks claims against [DESIGN-10](../standards/design.md) and the [scanner limits](security.md). |

## Retention and completion records

| ID | Required evidence behavior | Enforcer |
|---|---|---|
| EVID-15 | Keep per-run evidence under the ignored `.brain/evidence/` folder. Publish release-relevant evidence as CI artifacts with a stated retention period. | Check the `.gitignore` entry and the CI artifact upload configuration. |
| EVID-16 | Keep credentials, tokens, and personal data out of evidence, logs, screenshots, and fixtures. | Secret scan over evidence and fixture paths; see [SEC-12](security.md). |
| EVID-17 | Record completion with requirement IDs, content fingerprint, check results, finding dispositions, remaining risks, and the decision owner role. | Walkthrough review: a missing "Not done" list or an open required `NOT RUN` blocks completion. |
| EVID-18 | Keep failure history. Link each fix to its re-test evidence instead of overwriting the failed result. | Run-report review per [testing documents](../../workflow/documentation.md#testing-documents-and-ownership). |

An implementer never reports completion from an old review, a stale fingerprint, or a skipped required check.
