# Platform and stack decision

Applies before the first slice of a new product, and when a new requirement can change the platform.
Owner skill: `sdlc-core/stack-decide`. Lifecycle stage: `platform` in the [lifecycle](lifecycle.md#stages-owners-and-exit-conditions).
Source: [plan section 4, platform decision](../DEV-BRAIN-PLAN.md#platform-decision) and [package defaults](../DEV-BRAIN-PLAN.md#package-defaults).
The `technical-owner` accepts the decision. `sdlc-core/arbitration` writes the ADR at `docs/04-decisions/ADR-<id>.md`.

```text
Record inputs -> Draft candidate from decision table -> Spike on weakest targets -> Compare results
   -> Select profiles + package conditions -> ADR with requirement IDs -> technical-owner accepts
```

## Inputs to record

Record each input with a requirement ID. Express offline and timing needs as testable targets, not adjectives.

| Input | Record as | Owner role |
|---|---|---|
| Users and devices | Device classes, minimum models, managed or personal devices, shared-device use. | `product-owner` |
| Browser and OS versions | Minimum browser engines and OS versions, including iOS WebKit limits. | `product-owner` |
| Distribution | Public URL, intranet, Play Store, App Store, or managed distribution. | `business-owner` |
| Native features | Camera, files, notifications, biometrics, location, sharing: one requirement ID each. | `product-owner` |
| Offline journeys | Journeys that work offline, for how long, with which data and writes. | `product-owner` |
| Local data | Data classes, volume, sensitivity, retention, account scope (SEC-11). | `product-owner`, `security-owner` |
| Background timing | Work required while the app is not visible, and the latest acceptable delay. | `product-owner` |
| SEO | Public indexing need and server-rendering need. | `business-owner` |
| Accessibility | Target standard and assistive technologies (DESIGN-07). | `product-owner` |
| Budgets | Startup, interaction, bundle or binary, storage, network, battery; each on a named target. | `technical-owner` |
| Backend constraints | Existing API/ORDS, identity provider, hosting, network access, data ownership. | `technical-owner` |

Missing input: `GAP: <input> - owner: <role> - acceptance: <testable target recorded>`.

## Decision table

| Required product behavior | Initial choice | Candidate profile IDs |
|---|---|---|
| Browser workspace | React SPA. | `web-react` |
| Browser and ordinary phone workflows; browser requirements pass | Responsive React PWA when installation/offline behavior is needed. | `web-react-pwa` |
| Required mobile capability fails browser validation | Flutter mobile candidate; prove its required native behavior. | `mobile-flutter-bloc` |
| Native mobile workflow plus a distinct desktop console | Flutter plus React over a versioned shared API. | `mobile-flutter-bloc` + `web-react` |
| Public/search-led or server-rendered product | Conditional Next.js profile. | `web-nextjs` |
| Similar app-like UI across mobile/browser | Flutter web can be evaluated through a separate capability spike. | None |
| Product exposes named tools to MCP clients | Choose a transport and a server authorization boundary. | `backend-mcp-fastmcp` when Python FastMCP is selected |

Add `backend-oracle-ords` when the product owns Oracle/ORDS services. Use `universal` for stacks without a profile.
For MCP, record the target clients, transport, credential authority, and data adapter. Spike discovery and one scoped invocation through the intended client.
GAP: Flutter web profile - owner: `dev-brain-maintainer` - acceptance: profile, fixtures, and spike evidence exist.

- Cache size alone never selects Flutter. Measure the real storage need and browser quota on target devices first.
- Native apps do not guarantee push delivery, arbitrary background execution, or survival of every device failure.
- Browser persistence and background support vary. Check [WebKit storage policy](https://webkit.org/blog/14403/updates-to-storage-policy/) and [Apple background constraints](https://developer.apple.com/documentation/backgroundtasks/choosing-background-strategies-for-your-app.md).
- A selected profile stays `candidate` until its fixtures pass. Only `verified` combinations are supported.
- Existing products keep their current stack unless the ADR records a justified migration (FLUTTER-09).

## Capability spike procedure

1. List each hard requirement with its requirement ID and testable target.
2. Select the weakest supported targets: oldest OS, lowest device class, slowest network.
3. Build the smallest spike that exercises each requirement with realistic data volume.
4. Run every scenario below on each weakest target.
5. Record each result as `PASS`, `FAIL`, `NOT RUN`, or `NOT APPLICABLE` with a reason.
6. Run failed scenarios on the alternative platform before you select it.
7. Label or discard spike code. Spike code is not the foundation.

| Scenario | Action | PASS when |
|---|---|---|
| Disconnect | Remove the network during a write and during a read. | The write stays durable and shows a queued state, not success. |
| Terminate | Kill the process or tab with pending work. | Pending work survives and replays once. |
| Restart | Restart the device or browser. | Data and session follow the identity contract (ID-05, ID-11). |
| Upgrade | Install the next app or worker version over stored data. | Stored data migrates; no pending work is lost. |
| Account switch | Log out, then log in as another user. | Prior data and pending work follow the retention policy (ID-10, ID-12). |
| Reconnect | Restore the network after queued writes. | Each write applies once (DB-09); conflicts reach the user. |
| Recover | Force a storage failure, eviction, or quota error. | The app detects and reports the failure; recovery works. |

Also measure synchronization timing against the recorded target. Use [offline-sync rules](../rules/standards/offline-sync.md) for outbox design.
Use [web](../rules/platform/web.md) or [mobile](../rules/platform/mobile.md) platform rules for target-specific obligations.

## ADR template

The six H2 sections are the `decision` contract in [the document catalog](../profiles/documents/catalog.json).
`sdlc-core/stack-decide` drafts this ADR from its `templates/platform-adr.md`; `sdlc-core/arbitration` records it.

```markdown
# ADR-<id>: Platform for <product>

## Title and status
- Status: proposed | accepted | superseded by ADR-<id>
- Date: <YYYY-MM-DD>
- Requirement IDs: <REQ-ID>, <REQ-ID>

## Context and decision drivers
Link to recorded inputs. List each hard requirement with its testable target.

## Options considered
| Option | Profile IDs | Result per hard requirement | Cost and risk |
|---|---|---|---|

## Decision and rationale
Selected profile IDs and package conditions. Reasons tied to requirement IDs.

## Consequences and risks
What becomes harder. Migrations. GAP lines with owner roles.

## Owner, review condition and evidence links
- Accepting owner: technical-owner
- Review condition: <date or trigger that reopens this decision>

| Requirement ID | Scenario | Target device or browser | Result | Evidence link |
|---|---|---|---|---|
```

## Exit

- The ADR status is `accepted`, and each hard requirement has a `PASS` result on its weakest target.
- Record the selected profile IDs and choices in the product's `brain.json` through `dev-brain init` (preview first, then `--apply`).
- Remaining `NOT RUN` scenarios stay as GAP lines and block dependent slices.
