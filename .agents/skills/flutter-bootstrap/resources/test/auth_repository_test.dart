import 'dart:async';

import 'package:dio/dio.dart';
import 'package:my_app/core/storage/secure_store.dart';
import 'package:my_app/core/storage/storage_keys.dart';
import 'package:my_app/features/auth/data/repositories/auth_repository.dart';
import 'package:my_app/features/auth/data/services/auth_service.dart';
import 'package:flutter_test/flutter_test.dart';

class MemorySecureStore implements SecureStore {
  final values = <String, String>{};
  Completer<void>? writeBarrier;
  @override
  Future<String?> read(String key) async => values[key];
  @override
  Future<void> write(String key, String value) async {
    await writeBarrier?.future;
    values[key] = value;
  }

  @override
  Future<void> delete(String key) async {
    values.remove(key);
  }

  @override
  Future<void> clear() async => values.clear();
}

class ControlledAuthService extends AuthService {
  ControlledAuthService() : super(Dio());
  Completer<AuthSession>? pendingSignIn;
  Completer<AuthSession>? pendingRefresh;
  @override
  Future<AuthSession> signIn({
    required String email,
    required String password,
  }) async => pendingSignIn == null ? session(email) : pendingSignIn!.future;
  @override
  Future<AuthSession> refresh(String refreshToken) async =>
      pendingRefresh == null
      ? session('refreshed@example.invalid')
      : pendingRefresh!.future;
  @override
  Future<void> revoke(String refreshToken) async {}
}

AuthSession session(String email) => AuthSession(
  accessToken: 'test-access',
  refreshToken: 'test-refresh',
  userId: email,
  email: email,
);

void main() {
  late MemorySecureStore store;
  late ControlledAuthService service;
  late AuthRepositoryImpl repository;
  setUp(() {
    store = MemorySecureStore();
    service = ControlledAuthService();
    repository = AuthRepositoryImpl(service: service, secureStore: store);
  });
  tearDown(() async {
    await repository.dispose();
  });

  test(
    'sign-in never persists a password and sign-out clears credential keys',
    () async {
      await repository.signIn(
        email: 'a@example.invalid',
        password: 'private-input',
      );
      expect(store.values.values, isNot(contains('private-input')));
      expect(store.values[StorageKeys.accessToken], 'test-access');
      await repository.signOut();
      expect(store.values, isEmpty);
    },
  );
  test('a late sign-in cannot restore credentials after sign-out', () async {
    service.pendingSignIn = Completer<AuthSession>();
    final pending = repository.signIn(
      email: 'a@example.invalid',
      password: 'private-input',
    );
    await repository.signOut();
    service.pendingSignIn!.complete(session('a@example.invalid'));
    await pending;
    expect(store.values, isEmpty);
  });
  test('a late refresh cannot restore credentials after sign-out', () async {
    await repository.signIn(
      email: 'a@example.invalid',
      password: 'private-input',
    );
    service.pendingRefresh = Completer<AuthSession>();
    final pending = repository.refreshAccessToken();
    await Future<void>.delayed(Duration.zero);
    await repository.signOut();
    service.pendingRefresh!.complete(session('a@example.invalid'));
    expect(await pending, isNull);
    expect(store.values, isEmpty);
  });
  test('sign-out clears a session write already in progress', () async {
    store.writeBarrier = Completer<void>();
    final pending = repository.signIn(
      email: 'a@example.invalid',
      password: 'private-input',
    );
    await Future<void>.delayed(Duration.zero);
    final signOut = repository.signOut();
    store.writeBarrier!.complete();
    await pending;
    await signOut;
    expect(store.values, isEmpty);
  });
}
