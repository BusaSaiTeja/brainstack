// lib/features/auth/domain/auth_user.dart
//
// TEMPLATE (new-bloc). Plain domain model with zero imports.

/// The signed-in identity the UI may show. Never carries a credential.
final class AuthUser {
  /// Creates a user.
  const AuthUser({required this.id, required this.email});

  /// Server identifier of the user.
  final String id;

  /// Email shown in the UI.
  final String email;
}
