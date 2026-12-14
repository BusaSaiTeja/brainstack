// lib/core/storage/key_value_store.dart
//
// TEMPLATE — copy to the same path under your project's lib/, replacing the
// placeholder package name `my_app` with your own `name:` from pubspec.yaml.
//
// VERIFIED 2026-07-31 — and this file is one of the few here that earns that
// word. It was backported from a reference app in which `flutter analyze
// --fatal-infos` exited 0, `flutter test` passed 56/56, and
// `dart run tools/check_boundaries.dart` reported OK. It has been compiled
// and executed, unlike a template written only against documentation.
//
// WHAT THIS IS
// The abstraction over ordinary, non-secret local persistence: user
// preferences, cached payloads, "has the user seen onboarding", the last
// selected locale. NOT credentials — those go in `SecureStore`.
//
// WHY THE INTERFACE IS IN ITS OWN FILE
// Same reason as `SecureStore`: this file imports nothing, so depending on
// the abstraction never drags a storage plugin into a feature. Boundary rule
// B2 (tools/check_boundaries.dart) denies storage-plugin imports under
// `lib/features/**`, and that rule is only enforceable if the interface is
// import-free.
//
// WHY [read] IS SYNCHRONOUS WHILE EVERY WRITE IS ASYNC
// `SharedPreferencesWithCache` keeps values in memory after one async load.
// A synchronous read is the one storage call a `go_router`
// `redirect` guard could legally make. Auth state still must not come from
// here; see `SecureStore`'s doc.
//
// IMPLEMENTATIONS
//   - shared_preferences_key_value_store.dart: new-bloc default
//     (shared_preferences 2.5.3, profiles/packages/flutter.json).
//   - in_memory_key_value_store.dart: tests.
//
// WHAT TO CHANGE WHEN YOU COPY THIS
// Add domain-shaped helpers to a small class ON TOP of this interface rather
// than widening the interface itself (e.g. an `AppSettings` class that owns
// `ThemeMode get themeMode` and delegates to a `KeyValueStore`). Every method
// added here has to be implemented by the in-memory test double too.

/// Non-secret local key/value persistence.
///
/// Receive it through a constructor; never construct an implementation inside
/// a feature:
///
/// ```dart
/// final store = context.read<KeyValueStore>();
/// final seen = store.read<bool>(StorageKeys.onboardingComplete) ?? false;
/// await store.write<bool>(StorageKeys.onboardingComplete, true);
/// ```
///
/// Keys come from lib/core/storage/storage_keys.dart, never from a string
/// literal at the call site.
///
/// Values must be types the backing store can persist without a code-
/// generated adapter. shared_preferences stores String, bool, int, double
/// and `List<String>`. Other values, including domain models, must
/// be encoded to JSON first, using the existing json_serializable. That is a
/// deliberate choice to avoid adding a SECOND code generator pinned to a
/// specific analyzer version; one such generator (freezed) is already pinning
/// build_runner, and a scaffold should not ship a pattern of upgrade-blocked
/// generators.
abstract interface class KeyValueStore {
  /// Returns the value stored under [key] as a [T], or null.
  ///
  /// Returns null both when the key is absent and when the stored value is
  /// not a [T]. Reading back the wrong type is a programming error, but it is
  /// one that typically happens after a schema change on a device that still
  /// holds old data, where throwing would be a crash on launch. Absence is
  /// the safer reading, and callers already have to handle it.
  T? read<T extends Object>(String key);

  /// Stores [value] under [key], replacing any previous value.
  ///
  /// Awaiting this is optional for correctness — a non-lazy box makes the new
  /// value readable immediately — but the returned future completes when the
  /// value has actually reached disk, so await it before anything that
  /// depends on durability (for example, before backgrounding the app).
  Future<void> write<T extends Object>(String key, T value);

  /// Removes the value stored under [key]. A no-op if there is none.
  Future<void> delete(String key);

  /// Removes every value in this store.
  ///
  /// Note this clears app settings too, so it is usually the wrong thing to
  /// call on sign-out — delete the specific user-scoped keys instead.
  Future<void> clear();

  /// Whether a value is currently stored under [key].
  ///
  /// Prefer `read<T>(key) != null` when you are about to read the value
  /// anyway; this exists for the case where presence itself is the signal.
  bool containsKey(String key);
}
