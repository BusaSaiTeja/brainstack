// lib/app/app.dart
//
// TEMPLATE (new-bloc). The root widget. It receives [AppDependencies] by
// constructor and does five things: provide repositories and the app-scoped
// AuthCubit, name the app, install the theme, install localization, and hand
// navigation to the router.
//
// WHY `theme:` AND `darkTheme:` ARE BOTH WIRED
// Without `theme:` every screen renders Flutter's stock baseline, which is
// why scaffolded apps look generic. `darkTheme:` from day one stops features
// from hard-coding `Colors.white`. There is no `themeMode:` line on purpose:
// `ThemeMode.system` is the default and passing it trips
// `avoid_redundant_argument_values`, which `--fatal-infos` turns into a FAIL.
//
// WHY THE l10n LISTS COME FROM THE GENERATED CLASS
// `AppL10n.localizationsDelegates` and `AppL10n.supportedLocales` are
// generated from lib/l10n/arb/, so adding a language is a zero-code change.

import 'dart:async';

import 'package:my_app/core/di/injector.dart';
import 'package:my_app/core/theme/app_theme.dart';
import 'package:my_app/features/auth/presentation/bloc/auth_cubit.dart';
import 'package:my_app/l10n/gen/app_localizations.dart';
import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';

/// The application root widget.
class App extends StatefulWidget {
  /// Creates the root from the composition root's output.
  const App({required this.dependencies, super.key});

  /// Built once by `configureDependencies`. A widget test passes fakes.
  final AppDependencies dependencies;

  @override
  State<App> createState() => _AppState();
}

class _AppState extends State<App> {
  @override
  void dispose() {
    unawaited(widget.dependencies.dispose());
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final dependencies = widget.dependencies;
    final config = dependencies.config;
    return MultiRepositoryProvider(
      providers: dependencies.repositoryProviders,
      // `.value`, NEVER `BlocProvider(create: ...)`: `create:` would own the
      // app-scoped AuthCubit and close it when this subtree is disposed,
      // while the router guard still reads it. AppDependencies.dispose
      // closes it instead. Feature Cubits are the mirror image:
      // `BlocProvider(create: ...)` at the screen, which owns and closes them.
      child: BlocProvider<AuthCubit>.value(
        value: dependencies.authCubit,
        child: MaterialApp.router(
          title: config.appName,
          theme: AppTheme.light(),
          darkTheme: AppTheme.dark(),
          // Hides the debug banner only in a prod-flavored debug build.
          debugShowCheckedModeBanner: !config.isProduction,
          localizationsDelegates: AppL10n.localizationsDelegates,
          supportedLocales: AppL10n.supportedLocales,
          routerConfig: dependencies.router,
        ),
      ),
    );
  }
}
