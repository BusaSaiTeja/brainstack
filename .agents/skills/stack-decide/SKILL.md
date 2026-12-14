---
name: stack-decide
description: "Use when a new product, major capability, or platform change needs a platform and stack decision before design and foundation work. Produces capability spike evidence and a platform ADR at docs/04-decisions/ADR-id.md with requirement IDs and selected profiles. Never selects a platform from preference alone, invents requirements, or marks a candidate package combination as verified."
---

# stack-decide

## Purpose

Select a platform and Dev Brain profiles from demonstrated requirements, not preference.
Prove each risky hard requirement with a capability spike on the weakest supported target.
Record the result as a platform ADR with requirement IDs and selected profiles.
The stage procedure lives in `workflow/stack-decision.md`. This skill executes it.
The ADR record family belongs to `sdlc-core/arbitration`. This skill drafts the platform content for that record.

```text
PRD requirement IDs -> Platform drivers -> Initial candidate -> Capability spikes
      -> Lifecycle and data scenarios -> Profile selection -> Platform ADR -> Owner decision
```

## Triggers

- A new product reaches the `platform` lifecycle stage after PRD scope agreement.
- A required capability fails on the current platform, for example a native feature or offline journey.
- A product adds a distinct surface, for example a desktop console beside a mobile app.
- A public or search-led site needs a rendering mode decision.
- An accepted platform ADR meets its recorded review condition.

Do not use this skill for package upgrades inside an accepted profile. Use the stack ship and verify skills.

## Inputs

| Input | Source | Required |
|---|---|---|
| Requirement IDs, journeys, acceptance | `docs/01-product/<APP>-PRD.md` | Yes; otherwise `GAP` for `product-owner` |
| Nonfunctional targets and budgets | PRD quality requirements | Yes; otherwise `GAP` for `product-owner` |
| Supported devices, browsers, OS versions | Product or `technical-owner` | Yes |
| Existing estate | Current repositories, `brain.json`, accepted ADRs | When present |
| Backend and identity constraints | API/service owner, `rules/standards/identity.md` | Yes |
| Profile and package records | Dev Brain profile IDs and package record IDs | Yes |

## Applicable profiles

The skill selects among all six profiles: `universal`, `web-react`, `web-react-pwa`, `web-nextjs`,
`mobile-flutter-bloc`, and `backend-oracle-ords`.
Package record IDs: `react`, `react-pwa`, `nextjs`, `flutter`, `flutter-bloc`, `oracle-ords`.

## Authority

| Action | Limit |
|---|---|
| Read | Product requirements, existing source, accepted ADRs, Dev Brain profiles and rules. |
| Execute | Capability spikes in a disposable directory or a spike branch that a human created. |
| Write | The platform ADR and spike run reports under the product `docs/`. |
| Needs human approval | Spike locations inside a product repository, store or device accounts, paid services, ADR acceptance. |
| Never | Install global packages, change product main-line source, commit, or mark the ADR accepted. |

`technical-owner` approves spike locations and accepts the ADR. `release-owner` provides store and signing access.

## Procedure

1. Read the PRD. List every requirement ID that constrains the platform.
2. Fill one driver row for each platform driver in the driver table.
3. Mark each driver as a hard requirement or a preference. Cite the source.
4. Record each missing driver as `GAP` with owner role and acceptance condition.
5. Select the initial candidate from the candidate table. Record every candidate that remains plausible.
6. List the hard requirements that no existing evidence proves for the candidate.
7. Write one spike per unproven hard requirement with the spike format.
8. Run each spike on the weakest supported target with realistic data volume.
9. Run the scenario table in `workflow/stack-decision.md` for each candidate that stores or writes data.
10. Record each spike and scenario result as `PASS`, `FAIL`, `NOT RUN`, or `NOT APPLICABLE`.
11. When a hard requirement fails, move to the next candidate and repeat steps 6-10.
12. Label or discard spike code. Spike code never becomes the foundation.
13. Select profile IDs and package record IDs. Keep package status `candidate` unless verified evidence exists.
14. Find the next ADR number in `docs/04-decisions/` or the legacy decision directory.
15. Draft the ADR from `templates/platform-adr.md`. Hand it to `sdlc-core/arbitration` as the record owner.
16. Set ADR status `proposed`. Send it to `technical-owner` for the decision.
17. Hand the accepted ADR to `docs-architect/docs-architecture` and `sdlc-core/doc-coherence`.

| Platform driver | Record |
|---|---|
| Users and devices | Roles, device classes, weakest supported device. |
| Browser and OS versions | Minimum versions per platform. |
| Distribution | Browser URL, install prompt, store, enterprise distribution. |
| Native features | Camera, files, notifications, biometrics, background work. |
| Offline journeys | Which journeys work offline and what data they need. |
| Local data | Volume, sensitivity, durability, retention. |
| Background timing | Required sync timing and its tolerance. |
| SEO | Public indexing and server rendering needs. |
| Accessibility | Product accessibility target. |
| Budgets | Startup, interaction, network, storage, size targets. |
| Backend constraints | API owner, identity profile, contract versions. |

| Required product behavior | Initial candidate | Profile IDs |
|---|---|---|
| Browser workspace | React SPA | `web-react` |
| Browser and ordinary phone workflows; install or offline needed; browser checks pass | Responsive React PWA | `web-react-pwa` |
| Required mobile capability fails browser validation | Flutter mobile | `mobile-flutter-bloc` |
| Native mobile workflow plus a distinct desktop console | Flutter plus React over a versioned shared API | `mobile-flutter-bloc` plus `web-react` |
| Public, search-led, or server-rendered product | Conditional Next.js | `web-nextjs` with a declared static or Node mode |
| Similar app-like UI across mobile and browser | Flutter web, separate spike | No profile exists; record `GAP` for `dev-brain-maintainer` |
| Oracle backend | Oracle/ORDS | `backend-oracle-ords`, composable with a client profile |
| Any other stack | Shared rules only | `universal` plus a `GAP` for a new profile |

Decision rules:

- Cache size alone never selects Flutter.
- A native app does not guarantee push delivery, arbitrary background execution, or survival of every device failure.
- A phone-sized React page remains a web implementation.
- Verify browser persistence against [WebKit storage policy](https://webkit.org/blog/14403/updates-to-storage-policy/).
- Verify iOS background work against [Apple background constraints](https://developer.apple.com/documentation/backgroundtasks/choosing-background-strategies-for-your-app.md).

Spike format:

```text
SPIKE-<nn> | Requirement IDs: <IDs>
Hypothesis: <candidate> can <capability> on <weakest target>
Procedure: <steps, data volume, network condition>
PASS condition: <observable result tied to the requirement target>
Result: PASS | FAIL | NOT RUN | NOT APPLICABLE
Evidence: <run report path, log, capture, or command plus exit code>
```

Lifecycle and data scenarios: disconnect, terminate, restart, upgrade, account switch, reconnect, recover.
Their actions and PASS conditions live in `workflow/stack-decision.md`. Also measure synchronization timing against its target.

## Outputs

- Draft `docs/04-decisions/ADR-<id>.md`, using the decision section contract in `profiles/documents/catalog.json` (artifact `decision`).
- Spike run reports at `docs/10-testing/runs/<RUN-ID>.md`, using `profiles/documents/test-report.md`.
- Selected profile IDs for the product `brain.json`, recorded when adoption tooling exists.
- `GAP` entries for missing drivers, each with owner role and acceptance condition.

## Checks

| ID | Check | PASS condition |
|---|---|---|
| C1 | Driver coverage | Every platform driver has a value with a source or a `GAP` with owner. |
| C2 | Hard requirement proof | Every hard requirement has a spike result or cited existing evidence. |
| C3 | Weakest target | Every spike names the weakest supported target it ran on. |
| C4 | Scenario coverage | Every lifecycle and data scenario has a result or justified `NOT APPLICABLE`. |
| C5 | Profile validity | Every selected profile ID is one of the seven Dev Brain profile IDs. |
| C6 | Package status honesty | No package record is called `verified` without linked evidence. |
| C7 | ADR structure | The ADR contains the six catalog decision sections in order. |
| C8 | Decision authority | ADR status stays `proposed` until `technical-owner` acceptance is recorded. |
| C9 | Exit condition | An `accepted` ADR has a `PASS` result for each hard requirement on its weakest target. |

## Failure handling

| Condition | Action |
|---|---|
| PRD has no requirement IDs | Stop. Request IDs from `product-owner` through `docs-architect/docs-product-prd`. |
| Weakest target unavailable | Record the spike as `NOT RUN`. The ADR cannot claim the requirement feasible. |
| Every candidate fails a hard requirement | Record the failures. Ask `product-owner` to change scope or the requirement. |
| Owners disagree on a driver | Use `sdlc-core/arbitration`. Keep the ADR `Proposed`. |
| Needed profile does not exist | Record `GAP` for `dev-brain-maintainer`. Do not stretch another profile. |
| Spike needs store, signing, or paid access | Stop and request access from `release-owner`. |

## Owner

Skill owner: `dev-brain-maintainer`. Decision owner: `technical-owner`.
Requirement and scope owner: `product-owner`. The ADR record family belongs to `sdlc-core/arbitration`.

## Provenance

Authored for Dev Brain on 2026-11-12 from DEV-BRAIN-PLAN.md section 4 (Platform decision, Package defaults) and section 5.
Executes `workflow/stack-decision.md`. Uses the decision structure from `profiles/documents/catalog.json` and the routing in `workflow/task-routing.md`.
No upstream method is adapted. No upstream files were copied. Registry status: `authored`.

<!-- dev-brain:export -->
## Exported shared resources

Repository paths named in this skill resolve inside this folder under `shared/`.

| Repository path | Exported copy |
|---|---|
| `DEV-BRAIN-PLAN.md` | `shared/DEV-BRAIN-PLAN.md` |
| `plugins/sdlc-core/skills/arbitration/SKILL.md` | `shared/plugins/sdlc-core/skills/arbitration/SKILL.md` |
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
| `workflow/checklists.md` | `shared/workflow/checklists.md` |
| `workflow/code-review.md` | `shared/workflow/code-review.md` |
| `workflow/design.md` | `shared/workflow/design.md` |
| `workflow/documentation.md` | `shared/workflow/documentation.md` |
| `workflow/lifecycle.md` | `shared/workflow/lifecycle.md` |
| `workflow/operations.md` | `shared/workflow/operations.md` |
| `workflow/release-backend.md` | `shared/workflow/release-backend.md` |
| `workflow/release-mcp.md` | `shared/workflow/release-mcp.md` |
| `workflow/release-mobile.md` | `shared/workflow/release-mobile.md` |
| `workflow/release-node-service.md` | `shared/workflow/release-node-service.md` |
| `workflow/release-web.md` | `shared/workflow/release-web.md` |
| `workflow/stack-decision.md` | `shared/workflow/stack-decision.md` |
| `workflow/task-routing.md` | `shared/workflow/task-routing.md` |
