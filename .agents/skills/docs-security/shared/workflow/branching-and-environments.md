# Branches and environment promotion

Applies to every product repository. Branch names and environments are product facts; this file gives the default pattern.
Source: [plan section 6](../DEV-BRAIN-PLAN.md#6-verification-delivery-and-operations). Approvals follow [change authority](../rules/universal/change-authority.md).
Release routes: [web](release-web.md), [mobile](release-mobile.md), [backend](release-backend.md). Security rules: SEC-10, SEC-13, SEC-14.

## Branch model

Dev Brain does not impose one branch model. Each product records its model in `docs/12-deployment/runbook.md`.
Record the integration branch, environment triggers, production trigger, protection rules, merge authority, and hotfix route.

```text
work branch --PR--> integration branch --promote--> TEST --> UAT --promote--> PROD
     |                      |                         |        |                |
 untrusted PR checks   CI on push           trusted deploy runner + protected environment
```

[Certain] Observed Portal model, from `nalsoft-portal/.github/workflows/ci.yml` and `deploy-test.yml` (inspected 2026-11-12):

| Branch | Observed behavior |
|---|---|
| `dev` | Integration branch. CI runs on each push to `dev` and on every pull request. |
| `test` | A push deploys the TEST VM. Manual dispatch can redeploy an existing image tag. |
| `main` | Reserved for production. No production deployment workflow was observed. |

- GAP: Portal production workflow and UAT environment - owner: `release-owner` - acceptance: workflow and protected environment recorded in the runbook.
- GAP: TimeCapture, Flutter, Next.js, and CRM PWA branch models - owner: `technical-owner` - acceptance: branch table recorded in each product runbook.

**Configurable default:** require a reviewed pull request and required checks on integration and production branches.
Block direct pushes to the production branch. Record any exception with an owner and expiry.

## Environment promotion

DEV, TEST, UAT, and PROD are a default pattern. A product can merge TEST and UAT; record the reason and owner.

| Environment | Purpose | Data | Receives | Entry gate |
|---|---|---|---|---|
| DEV | Developer integration | Synthetic | Integration branch or local build | PR checks `PASS`. |
| TEST | Integrated checks against real services | Synthetic or masked | Identified artifact from the reviewed revision | Required checks `PASS`; review bound to that revision. |
| UAT | Business acceptance | Representative, masked | The same artifact as TEST | TEST evidence recorded; release candidate record exists. |
| PROD | Live service | Production | The same artifact accepted in UAT | `business-owner` UAT decision and `release-owner` approval recorded. |

Never promote an artifact that lacks the previous environment's required evidence (GLOBAL-08).
Keep environment configuration outside the artifact. Validate it at startup (REACT-12).

## Build once and promote

| Target | Promoted identity | Note |
|---|---|---|
| Web image | Image digest plus source commit | A tag is a movable pointer. Record and promote the digest. |
| Oracle/ORDS | Versioned SQL scripts and complete module files with checksums | Promote the same files through each schema. |
| Flutter | Signed upload and build number per flavor | A staging flavor build is not a production binary. Promote the same upload between store tracks. |

Record the identity in `docs/12-deployment/releases/<RELEASE-ID>.md`. Relevant rebuilds invalidate earlier evidence (GLOBAL-09).

## Trust boundaries in CI

| Concern | Untrusted PR checks | Trusted deployment runners |
|---|---|---|
| Trigger | `pull_request`; push to work or integration branches | Push to an environment branch; manual dispatch on a protected branch |
| Code | PR head, including forks and Dependabot | Reviewed revision only |
| Secrets | None. Keep checks offline and secret-free where required. | Environment secrets, passed explicitly to the step that needs them |
| Runner | GitHub-hosted | GitHub-hosted build; self-hosted runner only for trusted deploy jobs |
| Permissions | `contents: read` | Minimal scopes per job |
| Never | Check out PR code under `pull_request_target`; use a self-hosted runner | Run PR code; print or persist secrets |

Untrusted code never reaches deployment runners, signing material, or production credentials (SEC-14).
Gateway credentials stay in protected server configuration (ID-03).

## Protected environments

- Define one GitHub environment per deployment target. Add required reviewers and branch restrictions.
- Store deployment credentials, signing material, and database access as environment secrets (SEC-10).
- Verify protection rules in the actual repository settings. A workflow file does not prove them.
- [Likely] Environment protection on private repositories depends on the GitHub plan. Verify availability before you rely on it.

## Pinned actions and reusable workflows

- Pin every external action and reusable workflow to a full commit SHA. Keep the version as a comment (SEC-13).
- Keep product workflows in `.github/workflows/`. Call Dev Brain reusable workflows at a pinned Dev Brain revision.
- Fetch central scripts explicitly at that same pinned revision.
- Review Dependabot pin updates as dependency changes.

| Reusable workflow | Purpose |
|---|---|
| [reusable-web-verify.yml](../.github/workflows/reusable-web-verify.yml) | React checks |
| [reusable-flutter-verify.yml](../.github/workflows/reusable-flutter-verify.yml) | Flutter checks |
| [reusable-api-data-verify.yml](../.github/workflows/reusable-api-data-verify.yml) | Contract and configured database checks |
| [reusable-web-deploy.yml](../.github/workflows/reusable-web-deploy.yml) | Trusted web promotion and recovery |
| [reusable-mobile-release.yml](../.github/workflows/reusable-mobile-release.yml) | Signed Android/iOS build and distribution |
| [reusable-mobile-patch.yml](../.github/workflows/reusable-mobile-patch.yml) | Eligible Shorebird baseline and patch |

## Serialized deployments

- Use one concurrency group per environment and target. Set `cancel-in-progress: false`.
- [Certain] The Portal TEST workflow does this; a cancelled swap can leave the VM between versions.
- Serialize schema and module deployment per schema (ORDS-07). Serialize environment activation.
- Check the candidate before activation. Check the externally served route after activation.
