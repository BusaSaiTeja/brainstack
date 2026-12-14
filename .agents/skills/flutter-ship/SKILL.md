---
name: flutter-ship
description: "Prepare signed Flutter Android and iOS store releases and eligible Shorebird patches. Produces artifact, signing, symbol, distribution, recovery, and observation evidence. Never substitutes debug signing, omits required unrun checks, or promotes without recorded release authority."
---

# flutter-ship

## Scope and readiness

The repository supplies authored Android/iOS workflow templates. Real signing, stores, devices, and Shorebird delivery remain unverified here.
Use `workflow/release-mobile.md` as the release authority and `docs-architect/docs-deployment` for the runbook and release record.
Execution needs the recorded human release approval and protected environment.

| Input | Required evidence |
|---|---|
| Reviewed content | Current change manifest and a passing release gate |
| Baseline | Exact Git commit, Flutter/Dart, dependency lock, native toolchain, application ID, flavor, and build number |
| Signing | Protected upload/distribution material and approved certificate identity |
| Stores | Play internal track or TestFlight access and the product's upload command |
| Diagnostics | Crashlytics symbol upload, retained symbols, and a symbolicated test crash |
| Recovery | Supported store/patch recovery procedure, owner, and observation window |

## Android release

1. Confirm `flutter-verify` returned `GATE-PASS` for the exact release content.
2. Run secret scanning across the complete manifest, including untracked files and signing configuration.
3. Confirm release Gradle uses only the release signing configuration and fails when material is missing.
4. Select the approved flavor, entrypoint, non-secret configuration, version name, and monotonically increasing build number.
5. Build the app bundle with obfuscation and split debug symbols.

```sh
flutter build appbundle --release --flavor <flavor> --target lib/main_<flavor>.dart   --dart-define-from-file=config/<flavor>.json --build-name <version> --build-number <number>   --obfuscate --split-debug-info=build/symbols/android
```

6. Verify the bundle signature and compare its certificate fingerprint with the approved upload certificate.
7. Hash the signed artifact. Record its identity, SDK, flavor, signing identity, and symbols together.
8. Upload symbols to the approved Crashlytics project. Retain the matching obfuscation files.
9. Distribute to Play's internal track through the product's protected upload command.
10. Test the distributed artifact, including a symbolicated crash, before controlled promotion.

Never record a keystore password, signing file, access token, or store credential in evidence.
Do not claim signing keys cannot rotate; use the store's current key-management procedure.

## iOS release

macOS, Xcode, Apple membership, bundle IDs, provisioning, and distribution signing are prerequisites.
The authored reusable workflow includes an iOS job. It has no live account or signing evidence in this repository.

1. Match Xcode and native dependencies to the recorded release baseline.
2. Install the certificate and provisioning profile in a temporary protected keychain.
3. Supply the reviewed `ios/ExportOptions.plist` and the matching flavor/scheme.
4. Build and export the signed IPA.

```sh
flutter build ipa --release --flavor <flavor> --target lib/main_<flavor>.dart   --export-options-plist=ios/ExportOptions.plist --build-name <version> --build-number <number>   --obfuscate --split-debug-info=build/symbols/ios
```

5. Verify the signing identity, provisioning identity, bundle ID, entitlements, and artifact hash.
6. Upload dSYMs and Dart symbols. Confirm a symbolicated test crash from the distributed build.
7. Upload through the approved App Store Connect command or Transporter, then validate through TestFlight.
8. Remove temporary signing material and restore the runner's keychain state on every exit path.

## Shorebird patches

Only an eligible Shorebird release can receive a patch. A normal Flutter store build is not an eligible baseline.
Record the exact app ID, platform, release version, flavor, entrypoint, Shorebird CLI, Flutter version, and native toolchain.
Never select `latest` when identifying the release to repair.

```sh
shorebird patch <android|ios> --release-version <version+number> --flavor <flavor> --track staging
shorebird preview --app-id <app-id> --release-version <version+number> --track staging
```

Validate staged behavior on supported devices, including the download/restart lifecycle and persisted work.
Promote the same accepted patch only through the approved Shorebird console or the pinned CLI's supported promotion command.
Native code, incompatible assets, or Flutter-version changes require a new store release.
Never force an ineligible patch with native-diff or asset-diff bypass flags.
A rollback prevents future delivery; test how already patched and offline clients recover.

## Workflow and checks

Use `.github/workflows/reusable-mobile-release.yml` for signed builds, symbols, and internal distribution.
Use `.github/workflows/reusable-mobile-patch.yml` for staging patches against an exact baseline.
Pin called workflows to the reviewed Dev Brain commit. Product commands and signing setup remain product-owned.

| Check | PASS condition | Missing evidence |
|---|---|---|
| Release gate | Current manifest, host/packages, device integration, security checks | Blocks release |
| Signing | Actual artifact matches the approved certificate and application identity | `NOT RUN`; blocks release |
| Symbols | Upload succeeded and a distributed test crash is readable | `NOT RUN`; blocks acceptance |
| Internal distribution | Store accepted the identified signed artifact | `NOT RUN`; blocks promotion |
| Patch | Exact baseline, staging device tests, same patch identity promoted | `NOT RUN`; blocks promotion |
| Recovery | Recorded supported-client repair and observation results | `NOT RUN`; blocks acceptance |

## Owner and sources

`release-owner` accepts release and recovery evidence. `security-owner` accepts signing and privacy controls.
The skill retains its public name; Dev Brain repairs its Android/iOS/patch contract on 2026-11-12.
Primary references: [Flutter Android](https://docs.flutter.dev/deployment/android),
[Flutter iOS](https://docs.flutter.dev/deployment/ios), and [Shorebird tracks](https://docs.shorebird.dev/code-push/tracks/).
These references describe procedures; they do not prove this product completed them.

<!-- dev-brain:export -->
## Exported shared resources

Repository paths named in this skill resolve inside this folder under `shared/`.

| Repository path | Exported copy |
|---|---|
| `DEV-BRAIN-PLAN.md` | `shared/DEV-BRAIN-PLAN.md` |
| `plugins/flutter-sdlc/skills/flutter-verify/SKILL.md` | `shared/plugins/flutter-sdlc/skills/flutter-verify/SKILL.md` |
| `plugins/flutter-sdlc/skills/flutter-verify/scripts/coverage_ratchet.dart` | `shared/plugins/flutter-sdlc/skills/flutter-verify/scripts/coverage_ratchet.dart` |
| `plugins/flutter-sdlc/skills/flutter-verify/scripts/flutter_gate.dart` | `shared/plugins/flutter-sdlc/skills/flutter-verify/scripts/flutter_gate.dart` |
| `plugins/flutter-sdlc/skills/flutter-verify/tests/gate_test.dart` | `shared/plugins/flutter-sdlc/skills/flutter-verify/tests/gate_test.dart` |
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
| `workflow/code-review.md` | `shared/workflow/code-review.md` |
| `workflow/design.md` | `shared/workflow/design.md` |
| `workflow/documentation.md` | `shared/workflow/documentation.md` |
| `workflow/release-backend.md` | `shared/workflow/release-backend.md` |
| `workflow/release-mcp.md` | `shared/workflow/release-mcp.md` |
| `workflow/release-mobile.md` | `shared/workflow/release-mobile.md` |
| `workflow/release-node-service.md` | `shared/workflow/release-node-service.md` |
| `workflow/release-web.md` | `shared/workflow/release-web.md` |
| `workflow/task-routing.md` | `shared/workflow/task-routing.md` |
