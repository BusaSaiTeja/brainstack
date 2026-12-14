// lib/features/auth/presentation/bloc/auth_cubit.dart
//
// TEMPLATE (new-bloc). App-scoped: built once in configureDependencies,
// provided with `BlocProvider.value`, closed by `AppDependencies.dispose`.
// Feature Cubits are the opposite: `BlocProvider(create: ...)` per screen.
//
// Cubit methods can overlap. signOut emits AuthInitial first and the
// repository discards any sign-in result that returns later, so a late
// response cannot re-authenticate a signed-out user (ID-10).

import 'dart:async';

import 'package:my_app/core/error/app_error.dart';
import 'package:my_app/core/result.dart';
import 'package:my_app/features/auth/data/repositories/auth_repository.dart';
import 'package:my_app/features/auth/presentation/bloc/auth_state.dart';
import 'package:flutter_bloc/flutter_bloc.dart';

/// Owns the session state that the router guard reads.
class AuthCubit extends Cubit<AuthState> {
  /// Listens for sessions that end without a user action.
  AuthCubit(this._repository) : super(const AuthInitial()) {
    _sessionEnded = _repository.sessionEnded.listen((_) {
      if (!isClosed) emit(const AuthInitial());
    });
  }

  final AuthRepository _repository;
  late final StreamSubscription<void> _sessionEnded;

  /// Hydrates state before `runApp`, so the synchronous guard is correct on
  /// the first frame.
  Future<void> restoreSession() async {
    final user = await _repository.restoreSession();
    if (isClosed) return;
    emit(user == null ? const AuthInitial() : AuthAuthenticated(user));
  }

  /// Signs in. The password goes to the repository and nowhere else.
  Future<void> signIn({required String email, required String password}) async {
    emit(const AuthLoading());
    final result = await _repository.signIn(email: email, password: password);
    if (isClosed) return;
    switch (result) {
      case Success(:final value):
        emit(AuthAuthenticated(value));
      case Failure(error: CancelledError()):
        // Superseded by a sign-out; state already says signed out.
        return;
      case Failure(:final error):
        emit(AuthError(error));
    }
  }

  /// Signs out locally at once, then lets the repository revoke.
  Future<SignOutOutcome> signOut() async {
    emit(const AuthInitial());
    return _repository.signOut();
  }

  @override
  Future<void> close() async {
    await _sessionEnded.cancel();
    return super.close();
  }
}
