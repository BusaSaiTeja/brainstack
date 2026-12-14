// lib/features/auth/data/repositories/auth_repository.dart
//
// TEMPLATE (new-bloc). The only owner of credentials (FLUTTER-08, FLUTTER-10).
//
// RULES THIS FILE ENFORCES (rules/standards/identity.md)
//   - Credentials live in SecureStore only. The password is never persisted,
//     in any store, and never logged (audit row 1).
//   - Sign-out clears local credentials FIRST, then requests server
//     revocation. A failed revocation still leaves the device signed out and
//     is reported as `SignOutOutcome.localOnly` (ID-11, ID-12).
//   - Identity generations: every sign-in, sign-out, and session end bumps
//     `_generation`. A sign-in or refresh result that returns after the
//     generation changed is discarded, so a late response cannot restore a
//     logged-out identity (ID-10).
//   - Any refresh failure ends the session. An ambiguous rotation is treated
//     as consumed and is never replayed (ID-09).
//
// Tests: test/features/auth/auth_repository_test.dart (shipped template).

import 'dart:async';

import 'package:dio/dio.dart';
import 'package:my_app/core/error/app_error.dart';
import 'package:my_app/core/network/dio_error_mapper.dart';
import 'package:my_app/core/result.dart';
import 'package:my_app/core/storage/secure_store.dart';
import 'package:my_app/core/storage/storage_keys.dart';
import 'package:my_app/features/auth/data/services/auth_service.dart';
import 'package:my_app/features/auth/domain/auth_user.dart';
import 'package:flutter/services.dart';

/// Whether sign-out reached the server.
enum SignOutOutcome {
  /// The server confirmed revocation.
  revoked,

  /// Local credentials were cleared; server revocation is unconfirmed.
  localOnly,
}

/// Session operations. Register against this type.
abstract interface class AuthRepository {
  /// Changes whenever the active identity is replaced or revoked.
  int get generation;

  /// Returns the stored identity, or null. Partial state is cleared.
  Future<AuthUser?> restoreSession();

  /// Signs in and stores tokens only. Never stores [password].
  Future<Result<AuthUser>> signIn({
    required String email,
    required String password,
  });

  /// Returns a fresh access token, or null when the session has ended.
  Future<String?> refreshAccessToken();

  /// Clears local credentials, then requests server revocation.
  Future<SignOutOutcome> signOut();

  /// Emits when the session ends without a user action (refresh failure).
  Stream<void> get sessionEnded;

  /// Closes [sessionEnded].
  Future<void> dispose();
}

/// [AuthRepository] over [AuthService] and [SecureStore].
final class AuthRepositoryImpl implements AuthRepository {
  /// [clearUserData] removes disposable user-scoped caches on sign-out.
  AuthRepositoryImpl({
    required AuthService service,
    required SecureStore secureStore,
    Future<void> Function()? clearUserData,
  }) : _service = service,
       _store = secureStore,
       _clearUserData = clearUserData;

  final AuthService _service;
  final SecureStore _store;
  final Future<void> Function()? _clearUserData;
  final StreamController<void> _ended = StreamController<void>.broadcast();
  int _generation = 0;
  Future<void> _storageQueue = Future<void>.value();
  @override
  int get generation => _generation;

  Future<T> _withStorage<T>(Future<T> Function() action) {
    final result = _storageQueue.then((_) => action());
    _storageQueue = result.then<void>(
      (_) {},
      onError: (Object _, StackTrace _) {},
    );
    return result;
  }

  @override
  Stream<void> get sessionEnded => _ended.stream;

  @override
  Future<AuthUser?> restoreSession() async {
    final token = await _store.read(StorageKeys.accessToken);
    final id = await _store.read(StorageKeys.userId);
    final email = await _store.read(StorageKeys.userEmail);
    if (token == null || id == null || email == null) {
      await _clearCredentials();
      return null;
    }
    return AuthUser(id: id, email: email);
  }

  @override
  Future<Result<AuthUser>> signIn({
    required String email,
    required String password,
  }) async {
    final generation = ++_generation;
    final AuthSession session;
    try {
      session = await _service.signIn(email: email, password: password);
    } on DioException catch (e) {
      return Failure(mapDioException(e));
    } on FormatException catch (e) {
      return Failure(SerializationError(message: e.message));
    }
    if (generation != _generation) return const Failure(CancelledError());
    try {
      await _withStorage(() async {
        if (generation == _generation) await _writeSession(session);
      });
    } on PlatformException {
      await _withStorage(() async {
        if (generation == _generation) await _clearCredentials();
      });
      return const Failure(
        UnknownError(message: 'Secure storage is unavailable.'),
      );
    }
    if (generation != _generation) {
      return const Failure(CancelledError());
    }
    return Success(AuthUser(id: session.userId, email: session.email));
  }

  @override
  Future<String?> refreshAccessToken() async {
    final generation = _generation;
    final refreshToken = await _store.read(StorageKeys.refreshToken);
    if (refreshToken == null) return null;
    final AuthSession session;
    try {
      session = await _service.refresh(refreshToken);
    } on DioException {
      if (generation == _generation) await _endSession();
      return null;
    } on FormatException {
      if (generation == _generation) await _endSession();
      return null;
    }
    if (generation != _generation) return null;
    await _withStorage(() async {
      if (generation == _generation) await _writeSession(session);
    });
    return generation == _generation ? session.accessToken : null;
  }

  @override
  Future<SignOutOutcome> signOut() async {
    _generation++;
    final refreshToken = await _store.read(StorageKeys.refreshToken);
    await _withStorage(_clearCredentials);
    await _clearUserData?.call();
    if (refreshToken == null) return SignOutOutcome.localOnly;
    try {
      await _service.revoke(refreshToken);
      return SignOutOutcome.revoked;
    } on DioException {
      return SignOutOutcome.localOnly;
    }
  }

  @override
  Future<void> dispose() => _ended.close();

  Future<void> _writeSession(AuthSession session) async {
    await _store.write(StorageKeys.accessToken, session.accessToken);
    await _store.write(StorageKeys.refreshToken, session.refreshToken);
    await _store.write(StorageKeys.userId, session.userId);
    await _store.write(StorageKeys.userEmail, session.email);
  }

  Future<void> _endSession() async {
    _generation++;
    await _withStorage(_clearCredentials);
    await _clearUserData?.call();
    if (!_ended.isClosed) _ended.add(null);
  }

  Future<void> _clearCredentials() async {
    for (final key in StorageKeys.credentialKeys) {
      await _store.delete(key);
    }
  }
}
