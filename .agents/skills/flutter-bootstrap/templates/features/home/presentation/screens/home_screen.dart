// lib/features/home/presentation/screens/home_screen.dart
//
// TEMPLATE (new-bloc). Throwaway landing screen; see home_routes.dart.

import 'package:my_app/l10n/l10n.dart';
import 'package:my_app/shared/widgets/app_button.dart';
import 'package:my_app/shared/widgets/app_gap.dart';
import 'package:my_app/shared/widgets/app_scaffold.dart';
import 'package:flutter/material.dart';

/// Signed-in placeholder screen.
class HomeScreen extends StatelessWidget {
  /// Creates the screen.
  const HomeScreen({required this.email, required this.onSignOut, super.key});

  /// Finds the screen in integration tests.
  static const Key screenKey = Key('home-screen');

  /// Email of the signed-in user.
  final String email;

  /// Ends the session. The router guard then shows the login route.
  final VoidCallback onSignOut;

  @override
  Widget build(BuildContext context) {
    final l10n = context.l10n;
    final textTheme = Theme.of(context).textTheme;
    return AppScaffold(
      key: screenKey,
      title: l10n.appTitle,
      body: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          const AppGap(AppGapSize.xl),
          Text(l10n.homePlaceholderHeadline, style: textTheme.headlineSmall),
          const AppGap(AppGapSize.sm),
          Text(l10n.loginWelcome(email), style: textTheme.bodyLarge),
          const AppGap(AppGapSize.xl),
          AppButton(
            label: l10n.actionSignOut,
            variant: AppButtonVariant.secondary,
            onPressed: onSignOut,
          ),
        ],
      ),
    );
  }
}
