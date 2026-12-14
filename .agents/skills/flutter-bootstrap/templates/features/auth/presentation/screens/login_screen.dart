// lib/features/auth/presentation/screens/login_screen.dart
//
// TEMPLATE (new-bloc). The password lives only in the text controller and in
// the sign-in request. It is never written to state, storage, or logs.
// Navigation after sign-in is the router guard's job, not this screen's.

import 'dart:async';

import 'package:my_app/features/auth/presentation/bloc/auth_cubit.dart';
import 'package:my_app/features/auth/presentation/bloc/auth_state.dart';
import 'package:my_app/l10n/l10n.dart';
import 'package:my_app/shared/widgets/app_button.dart';
import 'package:my_app/shared/widgets/app_error_banner.dart';
import 'package:my_app/shared/widgets/app_gap.dart';
import 'package:my_app/shared/widgets/app_scaffold.dart';
import 'package:my_app/shared/widgets/app_text_field.dart';
import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';

/// Minimum password length checked on the client. The server stays the
/// authority (FLUTTER-07).
const int kMinPasswordLength = 8;

/// Email and password sign-in.
class LoginScreen extends StatefulWidget {
  /// Creates the screen.
  const LoginScreen({super.key});

  /// Finds the screen in integration tests.
  static const Key screenKey = Key('login-screen');

  @override
  State<LoginScreen> createState() => _LoginScreenState();
}

class _LoginScreenState extends State<LoginScreen> {
  final _formKey = GlobalKey<FormState>();
  final _email = TextEditingController();
  final _password = TextEditingController();
  bool _obscure = true;

  @override
  void dispose() {
    _email.dispose();
    _password.dispose();
    super.dispose();
  }

  void _submit() {
    if (!(_formKey.currentState?.validate() ?? false)) return;
    unawaited(
      context.read<AuthCubit>().signIn(
        email: _email.text.trim(),
        password: _password.text,
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final l10n = context.l10n;
    final textTheme = Theme.of(context).textTheme;
    return AppScaffold(
      key: LoginScreen.screenKey,
      body: BlocBuilder<AuthCubit, AuthState>(
        builder: (context, state) {
          final loading = state is AuthLoading;
          return Form(
            key: _formKey,
            child: AutofillGroup(
              child: ListView(
                children: [
                  const AppGap(AppGapSize.xxl),
                  Text(l10n.loginHeadline, style: textTheme.headlineMedium),
                  const AppGap(AppGapSize.xs),
                  Text(l10n.loginSubtitle, style: textTheme.bodyLarge),
                  const AppGap(AppGapSize.xl),
                  AppErrorBanner(
                    message: state is AuthError ? l10n.loginFailed : null,
                  ),
                  const AppGap(AppGapSize.md),
                  AppTextField(
                    controller: _email,
                    label: l10n.loginEmailLabel,
                    autofillHints: const [AutofillHints.username],
                    keyboardType: TextInputType.emailAddress,
                    autocorrect: false,
                    enabled: !loading,
                    validator: (value) {
                      final text = value?.trim() ?? '';
                      if (text.isEmpty) return l10n.loginEmailRequired;
                      if (!text.contains('@')) return l10n.loginEmailInvalid;
                      return null;
                    },
                  ),
                  AppTextField(
                    controller: _password,
                    label: l10n.loginPasswordLabel,
                    autofillHints: const [AutofillHints.password],
                    obscureText: _obscure,
                    onToggleObscure: () => setState(() => _obscure = !_obscure),
                    revealTooltip: l10n.loginShowPassword,
                    hideTooltip: l10n.loginHidePassword,
                    autocorrect: false,
                    enabled: !loading,
                    textInputAction: TextInputAction.done,
                    onSubmitted: (_) => _submit(),
                    validator: (value) {
                      final text = value ?? '';
                      if (text.isEmpty) return l10n.loginPasswordRequired;
                      if (text.length < kMinPasswordLength) {
                        return l10n.loginPasswordTooShort(kMinPasswordLength);
                      }
                      return null;
                    },
                  ),
                  const AppGap(AppGapSize.md),
                  AppButton(
                    label: l10n.loginSubmit,
                    isLoading: loading,
                    onPressed: loading ? null : _submit,
                  ),
                ],
              ),
            ),
          );
        },
      ),
    );
  }
}
