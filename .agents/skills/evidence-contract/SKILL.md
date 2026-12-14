---
name: evidence-contract
description: "Use whenever an sdlc role or skill is about to assert that something is true, ran, passed, or exists. Defines the three allowed evidence shapes, the four check results (PASS, FAIL, NOT RUN, NOT APPLICABLE), and the one change manifest and content fingerprint that verification, review, documentation, and the walkthrough bind to. Bans collecting uncertainty into an end-of-report footnote."
---

# evidence-contract

**Verb: attest.**

## What counts as evidence

Every factual claim in any sdlc role or skill output must be backed by exactly one of:

1. **A command's exit code and its output.** Not "typechecking passed" — `npx tsc --noEmit` exited `0` with no output.
2. **A `file:line` citation.** Not "the config reads the password from env" — `src/api/client/config.ts:13-14`.
3. **A fetched URL.** Not "the current version is 6.4.3" — the registry/docs page fetched, with the version string quoted from it.

Nothing else qualifies. "I believe," "typically," "should be," and "as expected" are not evidence — they're a signal to either go verify or mark the sentence as an assumption.

## The `ASSUMPTION:` prefix

Anything asserted without one of the three evidence shapes above must carry a literal `ASSUMPTION:` prefix **at the point where it's used**, not collected into a "caveats" section at the end of the report. Example:

> `ASSUMPTION: nginxinc/nginx-unprivileged:alpine3.22 executes /docker-entrypoint.d/*.sh — not confirmed against this image's actual entrypoint script.`

The rule is strict for a reason: unverified items collected in end-of-report footnotes were later treated as fact without a re-check. Inline placement makes an assumption visible exactly where a reader might otherwise trust it.

## Check results

Every check result uses exactly one of four values (`rules/global.md`, GLOBAL-08).

| Result | Meaning | Counts toward a pass? |
|---|---|---|
| `PASS` | The check ran against the current manifest and returned a real, clean report. | Yes |
| `FAIL` | The check ran and found a defect. | No |
| `NOT RUN` | The check did not run: tool missing, invocation failed, input stale, or not attempted. | No |
| `NOT APPLICABLE` | The check does not apply to this change. A one-line reason is mandatory. | Yes, with its reason |

- Mark each check `required` or `optional`. The selected profile, the stack verification skill, or the plan decides that.
- A required check that is `NOT RUN` is never a pass. The overall result is then incomplete, even when every other row passed.
- `NOT APPLICABLE` needs a reason a reviewer can check, for example "no dependency file in the change manifest".
- A tool that exits `0` without its expected report is `NOT RUN`, not `PASS`. Confirm the report shape before trusting a zero count.
- Never omit a row. A check you did not attempt is a `NOT RUN` row, not a missing row.

Some retained scripts print older tokens. Report them in the four-value vocabulary and quote the raw token in the note.

| Script token | Report as | Note to record |
|---|---|---|
| `SKIPPED` (no trigger path in the change) | `NOT APPLICABLE` | The trigger rule, for example "no manifest or lockfile changed". |
| `NOT COVERED` (documented scope gap) | `NOT RUN` | A `GAP:` line. It blocks only when the check is required. |
| `Verdict: INCOMPLETE` or exit `2` | `NOT RUN` | The reason the script printed. |
| `NOTHING TO AUDIT` | `NOT APPLICABLE` | "no supported manifest in this project". |

## The change manifest

One change manifest defines "what changed" for a task. Verification, review, documentation, and the walkthrough all use it.
A plain `git diff` omits untracked files and silently narrows the scope. Do not use it as the file list.

```text
Recorded base --> change-manifest.mjs --> .brain/evidence/<task-id>/change-manifest.json
                                                   |
            +------------------+-------------------+-------------------+
            |                  |                   |                   |
       verify role        review role      documentation role     walkthrough
     (--check, gates)   (reads every file)   (impact on docs)    (final --check)
```

| Field | Content |
|---|---|
| `base`, `baseCommit` | The recorded base revision and its commit. `empty` means the empty tree for a repository without commits. |
| `headCommit` | `HEAD` when the manifest was built. Informational; content identity comes from the fingerprint. |
| `files[]` | One entry per change: `path`, `status` (`added`, `modified`, `renamed`, `deleted`, `type-changed`, `unmerged`), `from` for renames, `untracked: true` for new untracked files, `sha256` of current bytes. |
| `fingerprint` | `sha256:<hex>`. The content identity that every result binds to. |
| `exclusionRules`, `excluded` | Evidence records left out of the fingerprint, and the paths actually excluded. |

**Build it** with the script in this skill's `scripts/` folder. It needs Node.js 20 or later and read-only Git access.

```bash
node <evidence-contract>/scripts/change-manifest.mjs --base <base-rev> --task <task-id> \
     --out .brain/evidence/<task-id>/change-manifest.json
node <evidence-contract>/scripts/change-manifest.mjs --check .brain/evidence/<task-id>/change-manifest.json
```

Exit codes: `0` written or current; `1` stale; `2` NOT RUN (no Git work tree, unknown base, Git failure).
An exit `2` is never "no changes". Report the manifest itself as `NOT RUN` and stop the gates.

**Scope.** The script covers the working tree against the base: committed, staged, unstaged, and untracked changes.
For a branch or pull request, check out its head, confirm `git status --porcelain` is empty, and use the merge base as `--base`.

**Fingerprint.** SHA-256 over the base commit plus one `<path><TAB><sha256|deleted|directory>` line per changed path, in byte order.
A rename counts as its old and new paths, so rename detection never changes the fingerprint.

**Evidence records** describe the change; they are not the change. The script always excludes them:

| Default exclusion | Reason |
|---|---|
| `.brain/evidence/` | Per-run check output and the manifest itself. |
| `docs/walkthroughs/<task-id>.md` | Written after the gates (with `--task`). |
| `docs/11-code-reviews/<task-id>.md` | Review record written from the review output (with `--task`). |
| The `--out` path | The manifest file. |

Pass `--exclude <path>` at build time for a product-mapped record path. A check never widens exclusions afterwards.

## Binding evidence to content

```text
build manifest -> run checks / review -> results carry the fingerprint -> --check before the walkthrough
                         ^                                                      |
                         +------------- STALE: re-run affected checks <---------+
```

- Every gate table, review report, documentation result, and walkthrough states the manifest fingerprint it used.
- A result that names a different fingerprint, or none, is `NOT RUN` for the current content.
- Any edit after the manifest was built makes `--check` exit `1`. Rebuild the manifest and re-run the affected checks and review.
- Do not bind evidence to a branch name or "the current diff". Both are mutable.
- Context tools (`.code-review-graph/`, `graphify-out/`, `llmwiki/`) are optional accelerators. Their absence is a recorded limit, not a failure.

## Applying this to gates

"The gate passed" always means: the command ran against the current manifest and its exit code was 0. A command that was never invoked is `NOT RUN` — stating otherwise, even implicitly by omission, violates this contract. See `output-contracts` for the literal templates that enforce this at the format level.

## Applying this to reviews

A security or convention finding needs `file:line` plus the concrete failure scenario (what input/state triggers it, what breaks). "This looks risky" without a scenario is not a finding — either find the scenario or don't report it.
A review covers every path in the manifest, including untracked files that `git diff` does not show. Read those files directly.

<!-- dev-brain:export -->
## Exported shared resources

Repository paths named in this skill resolve inside this folder under `shared/`.

| Repository path | Exported copy |
|---|---|
| `DEV-BRAIN-PLAN.md` | `shared/DEV-BRAIN-PLAN.md` |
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
