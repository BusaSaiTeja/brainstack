---
name: security-review
description: "Use when a change or surface touches identity, authorization, sessions, input handling, files, external calls, secrets, dependencies, or CI trust. Produces risk-triaged threat and control findings backed by direct denial and abuse evidence, mapped to SEC and ID rules. Never tests production or third-party systems, uses real user credentials, or suppresses an unknown finding as a pass."
---

# security-review

## Purpose

Prove that applicable security controls hold for one change or surface.
Use the threat model to select controls. Use direct denial and abuse cases as the main evidence.
Scanners supply findings; they do not prove that a control holds.
For focused reviews, apply only the relevant controls. A full audit additionally needs an explicit surface and coverage record.
Loading this skill does not start a separate audit workflow or create another report family.

```text
Change manifest -> Risk triage -> History and blast radius -> Rule mapping
      -> Attack scenarios -> Direct denial/abuse evidence -> Findings -> Control matrix
```

## Triggers

- `sdlc-core/code-review` selects the security trigger: identity, permissions, files, exports, SQL, or secrets.
- A change touches sessions, cookies, CSRF/CORS, tokens, crypto, uploads, URL fetching, CI workflows, or release credentials.
- A change removes or weakens validation, an access check, or a security test.
- A release candidate needs its security control results.
- `sdlc-core/maintain` weekly triage reports a security finding that needs analysis.

Do not use this skill for documentation-only or formatting-only changes. Record `NOT APPLICABLE` with that reason.

## Inputs

| Input | Source | Required |
|---|---|---|
| Change manifest and fingerprint | `.brain/evidence/<task-id>/change-manifest.json` from `sdlc-core/evidence-contract` | Yes |
| Threat model and data classification | `docs/05-security/threat-model.md` | Yes; otherwise `GAP` for `docs-architect/docs-security` |
| Identity profile | Product `brain.json` selection and `rules/standards/identity.md` | When identity is affected |
| Security rules | `rules/universal/security.md` (SEC-01 to SEC-16) | Yes |
| Stack rules | `rules/stack/react.md`, `rules/stack/flutter.md`, `rules/stack/oracle-ords.md` | When affected |
| Test environment and test accounts | Project test plan section 6 | For direct denial evidence |
| Secret and dependency results | `sdlc-core/secret-scan`, `sdlc-core/dependency-audit` | When files or manifests are in scope |

## Applicable profiles

All selected profiles. Profile focus:

| Profile | Main control areas |
|---|---|
| `web-react`, `web-react-pwa`, `web-nextjs` | Browser identity profile, cookies, CSRF/CORS, XSS, CSP, public bundle secrets, worker caches. |
| `mobile-flutter-bloc` | Native identity flow, credential storage, logs and crash reports, deep links, signing material. |
| `backend-oracle-ords` | Server identity derivation, record and tenant scope, bound SQL, pooled-session state, error leakage. |
| `universal` | SEC rules selected by the threat model. |

## Authority

| Action | Limit |
|---|---|
| Read | Repository source, history, contracts, threat model, scan output. |
| Execute | Read-only `git` (`log`, `blame`, `show`), search, secret and dependency scans, local tests. |
| Direct denial tests | Only against local or non-production test environments with test accounts. |
| Write | Security section of `docs/11-code-reviews/<task>.md` and result cells of the threat-model control matrix. |
| Needs human approval | Any test against a shared environment, exception acceptance, publication of a vulnerability. |
| Never | Test production or third-party systems, use real user credentials, store secrets in records, commit. |

Approval for shared-environment tests comes from `security-owner` and the environment owner. Record it before the test.

## Procedure

1. Confirm the `sdlc-core/evidence-contract` manifest is current. For an audit, list the surface files.
2. Read the threat model. Record assets, actors, trust boundaries, and data classes in scope.
3. Classify each manifest file as `HIGH`, `MEDIUM`, or `LOW` risk with the triage table.
4. Select review depth by size. Small scope: deep review with history. Large scope: critical paths only.
5. For each removed or weakened check, run `git blame -L <start>,<end> <base> -- <file>`.
6. Escalate a removal that came from a security fix, advisory, or incident commit.
7. For each `HIGH` change, list callers and entry points. Use the code graph when it is fresh.
8. Map each `HIGH` and `MEDIUM` area to SEC, ID, and stack rule IDs.
9. For each mapped rule, record the control location as `file:line`.
10. Write attack scenarios for `HIGH` areas with the scenario format.
11. Define one direct denial or abuse case per applicable control.
12. Run each case in an approved environment. Record the request, response, and result.
13. Run `sdlc-core/secret-scan` over the manifest.
14. Run `sdlc-core/dependency-audit` when manifests, lockfiles, images, or pinned actions changed.
15. Write findings in the `sdlc-core/code-review` finding format. Add rule ID and exploitability.
16. Record exceptions with scope, compensating control, approver role, expiry, and covered content.
17. Update the threat-model control matrix result cells. Report missing structure to `docs-architect/docs-security`.

| Risk | Triggers |
|---|---|
| `HIGH` | Authentication, sessions, tokens, cookies, access checks, crypto, SQL text or dynamic identifiers, file upload or download, URL fetching, external calls, secrets, CI or release workflows, removed validation, removed security tests. |
| `MEDIUM` | Business rules, state transitions, new public endpoints, new stored data classes, logging and telemetry content. |
| `LOW` | Styles, copy, comments, and tests that add coverage without weakening checks. |

Size guide adapted from the upstream method: under 20 files deep, 20-200 focused with one-hop callers, above 200 critical paths only.
Treat these as review-effort heuristics, not acceptance thresholds.

Escalate immediately when any of these appear:

- Removed access-control code, validation, or encoding without a replacement.
- A removed line that came from a security fix commit.
- An unchecked external call result or a new outbound URL destination.
- A `HIGH` change with a large caller set.

Attack scenario format:

```text
S-<nn> | Attacker: <anonymous | other user | other tenant | insider | malicious client | compromised dependency>
Vector: <entry point and input>
Preconditions: <what the attacker needs>
Exploitability: <easy | moderate | hard> - reason
Impact: <data, integrity, availability, or authority consequence>
Control and rule: <file:line> - <SEC/ID/DB rule ID>
Direct evidence: <test case, request/response summary, result>
```

Direct denial and abuse case examples:

| Control area | Case |
|---|---|
| Record and tenant scope (SEC-02, ID-02) | Request another user's record by ID; expect denial without data. |
| Session and refresh (ID-05, ID-07, ID-10) | Replay a rotated token; refresh in two tabs; log out during refresh. |
| CSRF and CORS (SEC-05) | Send a state change from a foreign origin; expect rejection. |
| Input and injection (SEC-03, SEC-04) | Send oversized, malformed, script, and SQL metacharacter input. |
| Files (SEC-07, SEC-08) | Upload a wrong type; fetch an object outside scope; reuse an expired URL. |
| SSRF (SEC-09) | Request internal, metadata, and redirect destinations. |
| Resource limits (SEC-06) | Exceed search, export, and request-rate bounds. |

Mocked responses do not prove a deployed control. Record such cases as development evidence only.

### Candidate validation and audit coverage

Trace each candidate from lower-trust principal and input through control decisions to the affected principal or resource.
Record the intended control, crossed trust boundary, concrete result, and current source locations.
A missing best practice, same-principal effect, or guessed deployment setting does not establish a vulnerability.

Try to disprove the candidate through existing guards, caller restrictions, configuration, and unreachable preconditions.
Use an independent reviewer when available and authorized. Otherwise disclose the independence limit and preserve unresolved claims as open questions.
Deduplicate the same root cause with a stable identifier. Changed source or conditions require current validation.

| Candidate state | Required evidence | Existing review disposition |
|---|---|---|
| `confirmed` | Current source trace and direct evidence establish a real boundary violation and its demonstrated impact. | `fix required`, `fixed`, or authorized `accepted risk`; assign severity from demonstrated impact. |
| `needs_validation` | Current source supports the hypothesis, but an exact runtime, deployment, or environment fact remains unresolved. | `open question` with blocker, owner, and safe validation plan; no severity. |
| `rejected` | A current guard, impossible precondition, or missing security impact disproves the candidate. | `rejected` with the evidence and reason. |

Record candidates in a labelled table inside the existing review report, outside its severity-ranked findings.
Only confirmed vulnerabilities enter the findings list and its required severity format.
Keep unresolved and rejected candidate states in that table without assigning severity.
Retain rejected reasons to prevent repeating unchanged unsupported claims.
Do not convert an uninvestigated suspicion into `needs_validation`.

For a full or scoped audit, add a coverage table to that same report:

| Unit ID | Entry surface, trust boundary, attack class | Reviewed paths and checks | Coverage state | Blocker or exclusion reason |
|---|---|---|---|---|
| Source-derived stable ID | Concrete scope | Current evidence links | `covered`, `candidate`, `blocked`, `deferred`, or `out_of_scope` | Exact reason when unresolved or excluded |

`covered` requires recorded checks and no unresolved blocker for that unit. It does not certify the whole repository.
Partial and scoped audits state their exclusions. Prior blocked, deferred, or changed-source units remain current work.
Do not assume a missing deployment control is present or absent. Record the exact fact an owner must establish safely.

## Outputs

- Security findings in `docs/11-code-reviews/<task>.md`, in the report owned by `sdlc-core/code-review`.
- Control results in the control-to-test matrix of `docs/05-security/threat-model.md`.
- Exception records with approver role and expiry, per SEC-15.
- Routing blocks for blocking findings, sent to the implementation owner.

## Checks

| ID | Check | PASS condition |
|---|---|---|
| C1 | Triage coverage | Every manifest file has a risk class. |
| C2 | History check | Every removed or weakened check has a recorded `git blame` result from the base revision. |
| C3 | Rule mapping | Every `HIGH` and `MEDIUM` area maps to rule IDs and a control location. |
| C4 | Direct evidence | Every applicable control has a direct case result; `NOT RUN` cases block readiness. |
| C5 | Secret scan | `sdlc-core/secret-scan` result is `PASS` on the current fingerprint. |
| C6 | Dependency audit | `sdlc-core/dependency-audit` result is `PASS`, or `NOT APPLICABLE` because no dependency input changed. |
| C7 | Exceptions | Every exception has scope, compensating control, approver role, expiry, and covered content. |
| C8 | No sensitive data | Records contain no credentials, tokens, or personal data. |
| C9 | Candidate validity | Each candidate has a source trace, attempted disproof, state, and evidence; unresolved claims have no severity. |
| C10 | Audit coverage | Full or scoped audits record surface coverage and explicit gaps in the existing report; focused reviews justify `NOT APPLICABLE`. |

## Failure handling

| Condition | Action |
|---|---|
| Threat model absent | Record `GAP` for `docs-architect/docs-security`, owner `security-owner`. Review against SEC rules directly. |
| No approved test environment | Record direct cases as `NOT RUN` with the blocker. Readiness stays blocked. |
| Scanner unavailable | Record `NOT RUN`. Never report a skipped scan as a pass. |
| Live secret found | Stop. Notify `security-owner` for rotation. Record the location without the value. |
| Exploit needs a shared environment | Stop and request approval. Do not improvise against shared systems. |
| Rule conflict between stack and security rules | Use `sdlc-core/arbitration`. The stricter control applies until resolved. |

## Owner

Skill owner: `dev-brain-maintainer`. Control and exception decisions: `security-owner`.
Identity contract decisions: `technical-owner` with `security-owner`.

## Provenance

Authored for Dev Brain on 2026-11-12 from DEV-BRAIN-PLAN.md sections 5, 6, and 7, `workflow/code-review.md`, and `workflow/task-routing.md`.
Referenced from repo [trailofbits/skills](https://github.com/trailofbits/skills/tree/e4dd0bb5b15535f7c5a0834187dffba6ac37e4ff/plugins/differential-review/skills/differential-review) — risk triage, history, caller impact, adversarial scenarios, and red flags.
Referenced from repo [cloudflare/security-audit-skill](https://github.com/cloudflare/security-audit-skill/tree/c1c8a8c1471069fb0e188eeaff69b8e8db6564a8/skills/security-audit) — source traces, candidate disproof, distinct verdicts, and explicit audit coverage gaps.
Severity, evidence, delegation, and report rules follow Dev Brain contracts instead of the upstream report file.
No upstream files were copied. Registry status: `authored`.

<!-- dev-brain:export -->
## Exported shared resources

Repository paths named in this skill resolve inside this folder under `shared/`.

| Repository path | Exported copy |
|---|---|
| `DEV-BRAIN-PLAN.md` | `shared/DEV-BRAIN-PLAN.md` |
| `plugins/sdlc-core/skills/dependency-audit/SKILL.md` | `shared/plugins/sdlc-core/skills/dependency-audit/SKILL.md` |
| `plugins/sdlc-core/skills/dependency-audit/scripts/dependency-audit.ps1` | `shared/plugins/sdlc-core/skills/dependency-audit/scripts/dependency-audit.ps1` |
| `plugins/sdlc-core/skills/dependency-audit/templates/audit-allowlist.json` | `shared/plugins/sdlc-core/skills/dependency-audit/templates/audit-allowlist.json` |
| `plugins/sdlc-core/skills/dependency-audit/templates/scheduled-audit.yml` | `shared/plugins/sdlc-core/skills/dependency-audit/templates/scheduled-audit.yml` |
| `plugins/sdlc-core/skills/secret-scan/SKILL.md` | `shared/plugins/sdlc-core/skills/secret-scan/SKILL.md` |
| `plugins/sdlc-core/skills/secret-scan/scripts/scan-secrets.ps1` | `shared/plugins/sdlc-core/skills/secret-scan/scripts/scan-secrets.ps1` |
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
