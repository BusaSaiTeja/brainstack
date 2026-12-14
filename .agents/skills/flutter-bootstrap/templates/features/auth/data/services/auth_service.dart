// lib/features/auth/data/services/auth_service.dart
//
// TEMPLATE (new-bloc). Identity endpoint calls over the INTERCEPTOR-FREE Dio.
//
// WHY THE INTERCEPTOR-FREE CLIENT
//   - Identity endpoints are excluded from the refresh loop (ID-08). A 401 on
//     sign-in or refresh must surface, not trigger another refresh.
//   - A refresh issued through AuthInterceptor's own Dio can deadlock its
//     serialized error queue (auth_interceptor.dart NOTE 2).
//   - The debug LogInterceptor is installed only on the main client, so the
//     password in the sign-in body is never logged.
//
// GAP: identity contract (issuer, token type, lifetimes, endpoint paths,
// rotation, revocation) - owner: security-owner - acceptance: approved
// identity profile in rules/standards/identity.md terms (ID-01). The paths
// below are placeholders until then.

import 'package:dio/dio.dart';

/// Placeholder endpoint paths. Replace from the approved identity contract.
abstract final class AuthEndpoints {
  /// Exchanges credentials for a session.
  static const String signIn = '/auth/sign-in';

  /// Exchanges a refresh token for a new session (rotation expected).
  static const String refresh = '/auth/refresh';

  /// Revokes the session family that [refresh] tokens belong to.
  static const String revoke = '/auth/revoke';
}

/// Tokens and identity returned by the identity endpoints.
final class AuthSession {
  /// Creates a session.
  const AuthSession({
    required this.accessToken,
    required this.refreshToken,
    required this.userId,
    required this.email,
  });

  /// Parses a response body. Throws [FormatException] on a missing field.
  factory AuthSession.fromJson(Map<String, dynamic> json) {
    String field(String key) {
      final value = json[key];
      if (value is String && value.isNotEmpty) return value;
      throw FormatException('auth response field "$key" is missing');
    }

    return AuthSession(
      accessToken: field('accessToken'),
      refreshToken: field('refreshToken'),
      userId: field('userId'),
      email: field('email'),
    );
  }

  /// Bearer token for API requests.
  final String accessToken;

  /// Token exchanged at [AuthEndpoints.refresh]; never sent elsewhere.
  final String refreshToken;

  /// Server identifier of the user.
  final String userId;

  /// Email of the user.
  final String email;
}

/// Calls the identity endpoints. Throws `DioException` or `FormatException`;
/// the repository maps them.
class AuthService {
  /// The client must be the interceptor-free instance (`buildReplayDio`).
  const AuthService(Dio dio) : _dio = dio;

  final Dio _dio;

  /// Signs in. The password is sent once and never stored or logged.
  Future<AuthSession> signIn({
    required String email,
    required String password,
  }) async {
    final response = await _dio.post<Map<String, dynamic>>(
      AuthEndpoints.signIn,
      data: <String, String>{'email': email, 'password': password},
    );
    return AuthSession.fromJson(_body(response));
  }

  /// Rotates the session. The old refresh token is consumed.
  Future<AuthSession> refresh(String refreshToken) async {
    final response = await _dio.post<Map<String, dynamic>>(
      AuthEndpoints.refresh,
      data: <String, String>{'refreshToken': refreshToken},
    );
    return AuthSession.fromJson(_body(response));
  }

  /// Asks the server to revoke the session family.
  Future<void> revoke(String refreshToken) async {
    await _dio.post<void>(
      AuthEndpoints.revoke,
      data: <String, String>{'refreshToken': refreshToken},
    );
  }

  Map<String, dynamic> _body(Response<Map<String, dynamic>> response) {
    final body = response.data;
    if (body == null) throw const FormatException('empty auth response');
    return body;
  }
}
