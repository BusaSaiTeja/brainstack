// lib/features/auth/presentation/bloc/auth_state.dart
//
// TEMPLATE (new-bloc). Native sealed state (FLUTTER-06); no code generation.
// lib/core/router/app_router.dart switches over it exhaustively.

import 'package:my_app/core/error/app_error.dart';
import 'package:my_app/features/auth/domain/auth_user.dart';

/// Session state owned by the app-scoped AuthCubit.
sealed class AuthState {
  const AuthState();
}

/// No session: never signed in, signed out, or session ended.
final class AuthInitial extends AuthState {
  /// Creates the state.
  const AuthInitial();
}

/// A sign-in request is in flight.
final class AuthLoading extends AuthState {
  /// Creates the state.
  const AuthLoading();
}

/// A session exists for [user].
final class AuthAuthenticated extends AuthState {
  /// Creates the state.
  const AuthAuthenticated(this.user);

  /// The signed-in identity.
  final AuthUser user;
}

/// The last sign-in attempt failed with [error].
final class AuthError extends AuthState {
  /// Creates the state.
  const AuthError(this.error);

  /// Typed failure, so the UI can choose the message.
  final AppError error;
}
