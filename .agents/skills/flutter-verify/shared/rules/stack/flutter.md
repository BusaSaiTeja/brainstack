# Flutter implementation and lifecycle

Applies to Flutter applications using the BLoC framework, with Cubit or Bloc selected by feature behavior.
Pin Flutter/Dart, Android/iOS toolchains, generators, and package versions through the verified profile.

## Boundaries and files

```text
lib/app/                       bootstrap, composition, routes, theme, localization
lib/core/
  network/                     Dio, typed errors, auth/retry, cancellation
  storage/                     credential/preferences/database ports and migrations
  config/ and observability/   flavors, settings, redacted reporting
lib/features/<feature>/
  data/                        DTOs, adapters, local/remote sources, repository implementations
  domain/                      models, repository contracts, rules; use cases when needed
  presentation/
    bloc/ or cubit/            state, events when applicable, orchestration
    pages/ and widgets/        route UI and feature widgets
test/                          mirrors owned behavior and boundaries
integration_test/              real device/business and lifecycle journeys
packages/<owned-package>/      independently bounded modules only when justified
```

Use feature boundaries without creating empty layers or a use-case class for every method.
Widgets never call Dio or storage directly. Repositories own data access; state owners expose presentation state.
Domain models do not depend on Flutter widgets, HTTP envelopes, or platform APIs.

## Packages, state, and concurrency

| ID | Default or rule | Enforcer |
|---|---|---|
| FLUTTER-01 | Use `flutter_bloc`; Cubit for simple flows, Bloc for explicit events and event-processing policy. | State ownership review and `bloc_test`. |
| FLUTTER-02 | Keep focus, controllers, animation, and other transient interaction local. Scope and dispose Bloc/Cubit owners deliberately. | Widget/lifecycle checks. |
| FLUTTER-03 | Prefer constructor injection with `RepositoryProvider`/`BlocProvider`. Retain `get_it` where adopted; avoid hidden global dependencies. | Composition and disposal review. |
| FLUTTER-04 | Use Dio through one owned transport boundary; define cancellation, deadlines, typed errors, auth refresh, and safe retry. | Repository/transport failure tests. |
| FLUTTER-05 | Use GoRouter for navigation, authenticated redirects, deep links, and restoration; prevent redirect loops. | Cold-start and authenticated link tests. |
| FLUTTER-06 | Use immutable domain state, native sealed types, and `json_serializable` for useful DTO generation. Freezed is conditional. | Analyzer, serialization fixtures, clean generation. |
| FLUTTER-07 | Use Flutter Form/TextFormField with reusable domain validators. Server/database constraints remain authoritative. | Validation and denied-write cases. |
| FLUTTER-08 | Use `shared_preferences` for disposable settings, suitable secure storage for credentials, Drift for justified relational requirements. | Restart, key invalidation, and migration tests. |
| FLUTTER-09 | Preserve existing behavior, storage contracts, and owned package boundaries during BLoC changes. Framework and storage migrations need explicit scope. | Host plus package regression checks. |
| FLUTTER-10 | Keep tokens and sensitive business data out of persisted presentation state and debug observers. | Storage/log inspection. |

Choose asynchronous behavior deliberately: concurrent independent reads, latest-result search, ordered writes, or ignored duplicate submissions.
Use `bloc_concurrency` where appropriate: `concurrent`, `restartable`, `sequential`, and `droppable` express different policies.
Their scope is the relevant event handler; separate handlers can still race on shared aggregates.
Cubit methods also overlap unless explicitly coordinated. Test response ordering and late results after disposal or logout.
`restartable` does not undo server writes or automatically cancel an underlying network operation; connect cancellation where appropriate.
The backend still enforces versions, idempotency, invariants, and access.
See [Bloc concepts](https://bloclibrary.dev/bloc-concepts/) and [transformer semantics](https://pub.dev/packages/bloc_concurrency).

## Repository, cache, and device behavior

Define DTO/model adapters for wire naming, nulls, decimals, dates/timezones, collection shapes, and independent versions.
Separate remote results, disposable cached reads, durable drafts, and pending commands.
Record cache ownership, TTL, bounds, account scope, invalidation, storage errors, migration, and deletion policy.
When offline writes are required, use a durable transactional outbox with command IDs, state, retries, conflict handling, and reconciliation.
Survive duplicate delivery, process death, version upgrade, account switch, reconnect, and partial synchronization.
Never acknowledge a durable local save before the local transaction completes; distinguish queued work from server-confirmed success.

Define cold start, resume, suspend, process death, deep links, permissions, secure-storage failure, and unsupported-device behavior.
Use OS scheduling only for demonstrated requirements; background execution and push delivery are not guaranteed timers.
Treat `connectivity_plus` as a connectivity hint, not proof of API reachability.
Add Firebase Messaging, local notifications, camera/scanner, files, sharing, or platform channels only for selected capabilities.
Test denied/revoked permissions, push token changes, notification links, and cleanup on account change.
Use Flutter localization tooling/`intl`, semantic themes, adaptive layouts, screen-reader semantics, text scaling, and reduced motion.

## Performance and testing

Agree startup, frame-time, memory, battery/network, local query, API latency, and binary-size budgets for supported devices.
Profile on physical devices in profile/release mode; examine UI/raster frames, rebuilds, allocations, images, I/O, and retained subscriptions.
Use narrow selectors and widget boundaries when they reduce measured work. Avoid expensive synchronous work during rendering.
Use lazy lists and correctly sized images. Use isolates for measured CPU-heavy work with serializable boundaries.
Do not add caching, isolates, or `RepaintBoundary` without evidence and lifecycle ownership.
See [Flutter performance guidance](https://docs.flutter.dev/perf/best-practices).

Use analyzer/format, `flutter_test`, repository fakes, `bloc_test`, and device integration tests.
Check generators without committing stale output; run host and every affected owned/vendored package check.
Verify screen states, concurrency, auth expiry, account isolation, offline recovery, accessibility, and performance on supported targets.

## Release and maintenance

Define development/test/production flavors, application IDs, bundle IDs, API configuration, permissions, and release signing.
Never fall back to debug signing for a release. Keep signing material and store credentials in protected environments.
Use GitHub Actions for verification/build/distribution; iOS requires a compatible macOS/Xcode environment.
Test Android internal distribution and TestFlight. Retain release symbols, mapping files, provenance, and verified Crashlytics reporting.
Use Shorebird only for eligible patches against the exact baseline/flavor/toolchain; assess native/assets/framework changes for a new store release.
Verify patch staging, rollout observation, recovery, old-client compatibility, and local data migration before claiming support.
Keep dependency, SDK, OS/store, certificate, privacy, accessibility, and recovery reviews in recurring maintenance.
Apply the [identity rules](../standards/identity.md), [security rules](../universal/security.md), and [review protocol](../../workflow/code-review.md).
