// lib/features/auth/data/services/mock_auth_service.dart
//
// TEMPLATE (new-bloc). DEV FLAVOR ONLY. injector.dart selects it only when
// `config.flavor == Flavor.dev`; staging and prod always use AuthService.
// Delete this file when the dev backend exposes the identity endpoints.

import 'package:my_app/features/auth/data/services/auth_service.dart';

/// Accepts any non-empty credentials without network access.
class MockAuthService extends AuthService {
  /// Keeps the real constructor shape so wiring stays identical.
  const MockAuthService(super.dio);

  static const Duration _latency = Duration(milliseconds: 300);

  @override
  Future<AuthSession> signIn({
    required String email,
    required String password,
  }) async {
    await Future<void>.delayed(_latency);
    return _session(email);
  }

  @override
  Future<AuthSession> refresh(String refreshToken) async {
    await Future<void>.delayed(_latency);
    return _session('dev@example.invalid');
  }

  @override
  Future<void> revoke(String refreshToken) => Future<void>.delayed(_latency);

  AuthSession _session(String email) {
    final stamp = DateTime.now().microsecondsSinceEpoch;
    return AuthSession(
      accessToken: 'dev-access-$stamp',
      refreshToken: 'dev-refresh-$stamp',
      userId: 'dev-user',
      email: email,
    );
  }
}
