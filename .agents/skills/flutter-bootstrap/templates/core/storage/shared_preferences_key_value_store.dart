// lib/core/storage/shared_preferences_key_value_store.dart
//
// TEMPLATE (new-bloc) - copy to the same path and replace `my_app`.
//
// WHAT THIS IS
// The new-bloc `KeyValueStore` over shared_preferences 2.5.3 (package record
// profiles/packages/flutter.json). Non-secret settings only: never tokens,
// passwords, or pending business records (FLUTTER-08, FLUTTER-10).
//
// WHY SharedPreferencesWithCache
// Its `create` loads the allowed keys once, so reads stay synchronous and
// match the `KeyValueStore.read` contract. The allow list is the set of
// `settings.*` keys in storage_keys.dart; a key outside it throws on write,
// which keeps credentials out of this store by construction.
//
// API checked against the shared_preferences 2.5.5 source in the local pub
// cache on 2026-11-12 (create, get, set*, remove, clear, containsKey).
// [Likely] 2.5.3 exposes the same API; the compile check resolves the pin.

import 'package:my_app/core/storage/key_value_store.dart';
import 'package:my_app/core/storage/storage_keys.dart';
import 'package:shared_preferences/shared_preferences.dart';

/// [KeyValueStore] backed by [SharedPreferencesWithCache].
class SharedPreferencesKeyValueStore implements KeyValueStore {
  /// Wraps an already-created cache. Use [open] at the composition root.
  const SharedPreferencesKeyValueStore(this._prefs);

  /// Creates the cache for the settings keys and wraps it.
  static Future<SharedPreferencesKeyValueStore> open() async {
    final prefs = await SharedPreferencesWithCache.create(
      cacheOptions: const SharedPreferencesWithCacheOptions(
        allowList: StorageKeys.settingsKeys,
      ),
    );
    return SharedPreferencesKeyValueStore(prefs);
  }

  final SharedPreferencesWithCache _prefs;

  @override
  T? read<T extends Object>(String key) {
    final value = _prefs.get(key);
    return value is T ? value : null;
  }

  @override
  Future<void> write<T extends Object>(String key, T value) {
    return switch (value) {
      final String v => _prefs.setString(key, v),
      final bool v => _prefs.setBool(key, v),
      final int v => _prefs.setInt(key, v),
      final double v => _prefs.setDouble(key, v),
      final List<String> v => _prefs.setStringList(key, v),
      _ => throw ArgumentError.value(
        value,
        'value',
        'shared_preferences stores String, bool, int, double, or '
            'List<String>; encode other values to JSON first',
      ),
    };
  }

  @override
  Future<void> delete(String key) => _prefs.remove(key);

  @override
  Future<void> clear() => _prefs.clear();

  @override
  bool containsKey(String key) => _prefs.containsKey(key);
}
