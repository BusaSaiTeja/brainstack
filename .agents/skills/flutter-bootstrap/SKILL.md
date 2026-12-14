---
name: flutter-bootstrap
description: "Create a Flutter foundation with BLoC/Cubit and constructor injection. Produces scoped source, verification tools, SDK pins, and document routing. For existing BLoC projects, merge only authorized foundation changes. Never rewrites product behavior or claims device and release checks passed."
---

# flutter-bootstrap

## Select the mode

| Mode | Behavior | Profile |
|---|---|---|
| `new-bloc` | New feature folders, Cubit by default, Bloc for explicit event policy, constructor injection | `mobile-flutter-bloc` |

Record organization, native identity, offline data, application IDs, and supported devices before adoption.
Existing BLoC projects retain their behavior, routes, storage, and package boundaries. A framework migration requires its own accepted decision.
Use `workflow/stack-decision.md` for platform selection; Flutter web has no verified profile here.

## Generate or adopt

Resolve `<skill-dir>` to this skill folder. The generator previews by default.

```sh
flutter create --org <approved-reverse-domain> --project-name my_app <project-root>
node <skill-dir>/scripts/scaffold.mjs --mode new-bloc --name my_app --out <project-root>
node <skill-dir>/scripts/scaffold.mjs --mode new-bloc --name my_app --out <project-root> --apply
```

The Flutter-created counter files conflict with the foundation. Generate into a separate empty staging directory first.
Review and merge the staged `lib/`, pubspec, tests, tools, localization, and build configuration into the product.
The generator never overwrites a differing file or runs `flutter create` itself.

For an existing BLoC project, generate into staging and merge only the authorized foundation changes.
Review the actual SDK and suppression ledger before merging. Preserve existing custom lint settings and reviewed exceptions.

## Dependencies and SDK

`templates/pubspec.new-bloc.yaml` owns new-app pins. Package records remain candidates until their combination is tested.
The baseline uses Flutter 3.41.6 and Dart 3.11.4, recorded in `tools/flutter_toolchain.json`.
Git dependencies need full commit refs. Commit the resolved `pubspec.lock` for applications.

| Concern | Selection |
|---|---|
| State | `flutter_bloc` 9.1.1; Cubit for simple features; Bloc when event policy requires it |
| Injection | Constructors plus `RepositoryProvider` and `BlocProvider`; keep existing get_it only during adoption |
| Transport | Dio 5.8.0+1; repositories map errors and own wire conversion |
| Routing | go_router 17.5.0; route access comes from the approved identity contract |
| Storage | SecureStore for credentials; SharedPreferences for disposable non-secret preferences |
| Crash reporting | Crashlytics; initialize only after approved per-flavor Firebase configuration exists |
| Analysis | Vendored very_good_analysis 10.3.0 plus the owned suppression ledger |
| Locale | SDK-compatible intl 0.20.2; generate `AppL10n` into `lib/l10n/gen/` |

Do not persist passwords or put pending business writes in preferences or query caches.
Durable writes require an explicit outbox, account isolation, receipt deduplication, conflict policy, and recovery tests.
The development mock is not a production authentication provider. Implement the approved native flow before release.

## Generated structure

```text
lib/app/ + lib/core/ + lib/features/ + lib/shared/
  -> constructors -> repositories -> services -> approved backend
  -> Cubit/Bloc -> UI state -> routed screens
tools/ -> boundaries + suppressions + SDK/dependency checks + host/package gate
integration_test/ -> device-required entrypoint check
```

Keep features separate. Presentation does not import Dio or storage plugins.
Owned and vendored packages cannot import the host application.
Shared widgets expose loading, empty, error, denied, and loaded behavior when applicable.

## Configure the product

1. Run `dev-brain init` with the selected mobile profile and recorded decisions.
2. Preserve project text outside the managed blocks in `AGENTS.md`.
3. Keep Claude, Codex, Gemini, and Copilot entry files as policy redirects.
4. Run the document layout command from `docs-architect/docs-scaffold`.
5. Route PRD, MD.050, architecture, tests, and runbooks through their dedicated writers.
6. Replace product names, application IDs, origins, and flavor configuration with approved values.
7. Add platform flavor definitions and reviewed Firebase configuration for each release environment.
8. Merge `templates/android-signing.gradle.kts` into the product's single Gradle variant.

Release tasks must fail without release signing. Remove Flutter's generated debug-signing fallback from release builds.
Keep signing material and credentials outside source control. Browser-readable and compiled configuration never holds secrets.

## Checks

```sh
flutter pub get
flutter gen-l10n
dart format lib test integration_test tools
flutter analyze --fatal-infos
flutter test
dart run tools/check_boundaries.dart
dart run tools/check_suppressions.dart
dart run tools/flutter_gate.dart --level diff
dart run tools/flutter_gate.dart --level release --device <device-id>
```

The gate covers the host and discovered owned/path packages.
A required missing tool, package test, or device check reports `NOT RUN` and blocks `GATE-PASS`.
Do not use an unchanged coverage baseline as proof that tests ran.
A real device, release signing, store distribution, and symbolicated crash remain separate release evidence.

## Failure and ownership

Stop on a destination conflict, incompatible dependency resolution, expired suppression, missing SDK pin, or required unrun check.
Preserve existing code and record missing product facts as owned `GAP:` items.
`dev-brain-maintainer` owns this skill; `technical-owner` accepts adoption; `release-owner` accepts mobile release evidence.

## Provenance

Retained public name from sdlc-automation; repaired for Dev Brain on 2026-11-12.
See `docs/flutter-nextjs-audit.md`, `rules/stack/flutter.md`, and `workflow/release-mobile.md`.
The vendored analysis rules keep their upstream MIT notice under `third-party/notices/`.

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
| `rules/universal/engineering.md` | `shared/rules/universal/engineering.md` |
| `rules/universal/evidence.md` | `shared/rules/universal/evidence.md` |
| `rules/universal/security.md` | `shared/rules/universal/security.md` |
| `third-party/notices/go-router-refresh-stream/LICENSE` | `shared/third-party/notices/go-router-refresh-stream/LICENSE` |
| `third-party/notices/very-good-analysis/LICENSE` | `shared/third-party/notices/very-good-analysis/LICENSE` |
| `third-party/upstream.json` | `shared/third-party/upstream.json` |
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
