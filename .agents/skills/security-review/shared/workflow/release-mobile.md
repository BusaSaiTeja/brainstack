# Mobile release: Flutter store builds and Shorebird patches

Applies to the `mobile-flutter-bloc` profile. Execution skill: `flutter-sdlc/flutter-ship`.
Source: [plan section 6](../DEV-BRAIN-PLAN.md#6-verification-delivery-and-operations) and [Flutter release rules](../rules/stack/flutter.md#release-and-maintenance).
Related: [mobile platform rules](../rules/platform/mobile.md), [compatibility rules](../rules/standards/compatibility.md), [branches and environments](branching-and-environments.md).

**Capability status:** `candidate`. Android and iOS internal distribution, an eligible patch, and a symbolicated crash are [phase 5](../DEV-BRAIN-PLAN.md#8-implementation-phases) evidence. Status: `NOT RUN`.

```text
reviewed revision -> signed Android build ------------> Play internal track --+
                  -> signed iOS build (macOS/Xcode) --> TestFlight -----------+--> acceptance
                                                                                    |
                               observe <-- controlled rollout (staged / phased) <---+
```

## Store release steps

| Step | Action | Workflow or skill | PASS evidence |
|---|---|---|---|
| 1. Verify | Analyzer, format, host and package tests, required device and lifecycle checks. | [reusable-flutter-verify.yml](../.github/workflows/reusable-flutter-verify.yml), `flutter-sdlc/flutter-verify` | Every required check `PASS`. |
| 2. Version | Set the version name. Increase the build number above every prior upload. | `flutter-sdlc/flutter-ship` | Build number recorded and unique. |
| 3. Android build | Build the release flavor with release signing from the protected environment. | [reusable-mobile-release.yml](../.github/workflows/reusable-mobile-release.yml) | The build fails without release signing. Certificate fingerprint recorded. |
| 4. iOS build | Build and archive on macOS/Xcode with the distribution certificate and profile. | `reusable-mobile-release.yml` | Archive and signing identity recorded. |
| 5. Symbols | Keep Dart debug symbols, Android mapping files, and iOS dSYMs. Upload them to the crash reporter. | `flutter-sdlc/flutter-ship` | Upload succeeded; retained copy linked from the release record. |
| 6. Internal track | Upload to the Play internal track and TestFlight. | `reusable-mobile-release.yml` | Testers can install the build. |
| 7. Acceptance | Run device journeys and UAT on the internal builds. | `docs-architect/docs-test-plan` | `business-owner` decision recorded. |
| 8. Controlled rollout | Promote the same upload. Use staged (Play) or phased (App Store) release with halt criteria. | `release-owner` approval | Crash and error targets met at each step. |
| 9. Observe | Watch crash reports, store vitals, and support signals. | `sdlc-core/maintain` | One real crash report shows symbolicated frames. |

- Release builds fail without valid release signing. Never fall back to debug signing.
- Keep keystores, certificates, profiles, and store credentials in protected environments (SEC-10, SEC-14).
- iOS requires macOS and Xcode. Check that the current `flutter-sdlc/flutter-ship` procedure supports iOS before use.
- A staging flavor build is not a production binary. Promote the same signed upload between store tracks.

## Signing provenance

Record these values for every store upload in `docs/12-deployment/releases/<RELEASE-ID>.md`:

| Field | Content |
|---|---|
| Source | Reviewed commit and brain/profile version. |
| Toolchain | Flutter, Dart, Gradle, JDK, Xcode versions, and Shorebird version when used. |
| Identity | Flavor, application ID or bundle ID, version name, build number. |
| Signing | Certificate fingerprint or signing identity, and the protected environment that held it. |
| Runner | Runner type and image. |
| Symbols | Location of the retained symbol and mapping files. |

## Shorebird patches

```text
select exact baseline (release version + flavor + Flutter toolchain) -> eligibility check -> build patch
   -> staging patch on real devices with that baseline -> controlled promotion -> observe
```

1. Identify the release version, flavor, and toolchain that each target device runs.
2. Classify the change with the table below.
3. Build the patch against that exact baseline.
4. Install the baseline from the store track. Apply the staging patch on real devices.
5. Run the affected journeys, including upgrade with pending local work.
6. Promote the patch from the staging track to stable with `release-owner` approval. Observe crash and error rates.

| Change | Route |
|---|---|
| Dart-only fix within the existing baseline | Patch candidate, after eligibility and baseline tests. |
| Native code, plugins with native parts, permissions, platform configuration | New store release. |
| Assets | New store release (Dev Brain policy). |
| Flutter or Dart version | New store release. |
| Signing, application ID, or store metadata | New store release. |

Patch eligibility also requires store-policy compliance. Test against the actual baseline, not a fresh local build.
See [Shorebird CI integration](https://docs.shorebird.dev/code-push/ci/github/). Workflow: [reusable-mobile-patch.yml](../.github/workflows/reusable-mobile-patch.yml).

## Recovery and compatibility

- Binary recovery can need a new store release. Store review adds delay; plan for it in the incident route.
- Patch recovery: roll back or supersede the patch, then observe affected baselines.
- Old baselines stay in the field. Keep the backend compatible with each supported baseline.
- Migrate persisted local work across upgrades. Test upgrade with a non-empty outbox.
- List the supported baselines in each release record.

## Required inputs

From [plan section 9](../DEV-BRAIN-PLAN.md#9-completion-criteria-and-required-inputs):

- GAP: Play Console, Apple Developer, and Shorebird accounts - owner: `release-owner` - acceptance: accounts and access recorded.
- GAP: release signing material and protected storage - owner: `release-owner` - acceptance: signed internal build exists.
- GAP: actual baseline versions and flavors - owner: `release-owner` - acceptance: baseline list in the runbook.
- GAP: macOS runner for iOS builds - owner: `release-owner` - acceptance: TestFlight upload from CI recorded.
