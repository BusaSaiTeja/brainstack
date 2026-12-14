# Mobile platform obligations

Applies to native mobile applications in the Flutter profiles. Loads when a mobile profile is selected.
Related: [Flutter](../stack/flutter.md), [native identity](../standards/identity.md#native-and-operational-requirements), [offline sync](../standards/offline-sync.md), [compatibility](../standards/compatibility.md), [Flutter audit](../../docs/flutter-nextjs-audit.md#flutter-requirements-to-close).

The Flutter rule file owns state, transport, and package mechanisms. This file owns device, store, and signing obligations.

## Device lifecycle

| ID | Required mobile behavior | Enforcer |
|---|---|---|
| MOB-01 | Define cold start, resume, suspend, process death, and upgrade behavior. Restore the route and drafts after process death. | Integration test that terminates the process mid-flow and restarts it. |
| MOB-02 | Treat background execution and push delivery as best effort. Never use them as guaranteed timers. | Review; test with OS background restrictions and push disabled. |
| MOB-03 | Revalidate the session and pending work on resume. Handle expiry and renewal failure during resume. | Resume-after-expiry and resume-offline tests. |

## Permissions and deep links

| ID | Required mobile behavior | Enforcer |
|---|---|---|
| MOB-04 | Request each permission at the point of use with a rationale. Handle denied, permanently denied, and revoked states. | Widget or integration test per permission state. |
| MOB-05 | Validate deep link and notification link parameters. Apply the authenticated redirect and support cold start. | Cold-start and authenticated link tests ([FLUTTER-05](../stack/flutter.md)). |
| MOB-06 | Publish and verify the Android App Links and iOS Universal Links association files for each linked domain. | Fetch the association files from the deployed host; device link test. |

## Storage classes

| ID | Required mobile behavior | Enforcer |
|---|---|---|
| MOB-07 | Assign each stored item one class: credential, sensitive business data, pending work, disposable cache, or preference. Each class has its own store and lifecycle. | Storage inventory review; class detail in [SYNC-01](../standards/offline-sync.md) and [FLUTTER-08](../stack/flutter.md). |
| MOB-08 | Never persist passwords. Keep tokens in platform secure storage. Define backup, reinstall, device loss, and key-invalidation behavior. | Storage inspection on a test device; key-invalidation and reinstall tests. |
| MOB-09 | Exclude credentials from OS backup and device transfer unless the threat model allows their restore. | Review of Android backup rules and iOS keychain accessibility settings. |

## Build identity and signing

| ID | Required mobile behavior | Enforcer |
|---|---|---|
| MOB-10 | Keep one verified build configuration per platform. Remove competing Gradle variants. | Build-file inventory check finds one active configuration. |
| MOB-11 | Make release builds fail without valid release signing. Never fall back to debug signing. | CI test: a release build without signing secrets exits nonzero. |
| MOB-12 | Define flavors with distinct application IDs, bundle IDs, display names, and API configuration. Never ship staging configuration in a production binary. | Inspect each built artifact's identifiers and configuration per flavor. |
| MOB-13 | Keep keystores, certificates, and store credentials in protected environments only ([SEC-10](../universal/security.md), [SEC-14](../universal/security.md)). | Secret scan; review of workflow environment protection. |
| MOB-14 | Pin the Flutter SDK, native toolchain, and every Git dependency to an exact accepted revision. | Check `pubspec.yaml` and lockfiles for branch references; CI uses the pinned SDK. |

## Release, patches, and symbols

| ID | Required mobile behavior | Enforcer |
|---|---|---|
| MOB-15 | Distribute through internal tracks, such as Play internal testing and TestFlight, before any production rollout. | Release record shows the internal track build and its acceptance. |
| MOB-16 | Patch only against the exact baseline, flavor, and toolchain. Native code, asset, or Flutter-version changes need a new store release. | Patch preflight compares the baseline and change classes; staging patch test. |
| MOB-17 | Confirm store-policy eligibility for each code-push patch before its release. | Release review records the policy check and its owner role. |
| MOB-18 | Upload and retain symbols and mapping files for each release. Prove a symbolicated crash report before claiming crash reporting. | Release record links the symbol upload and a test crash report. |
| MOB-19 | Record minimum supported OS versions and store baselines in the [compatibility matrix](../standards/compatibility.md). | Release review compares the build targets with the matrix. |

iOS builds need a compatible macOS and Xcode environment. Report unavailable device, store, or patch checks as `NOT RUN` ([EVID-13](../universal/evidence.md)).
