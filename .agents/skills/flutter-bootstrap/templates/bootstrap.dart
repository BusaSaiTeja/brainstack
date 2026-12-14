import 'dart:async';

import 'package:firebase_core/firebase_core.dart';
import 'package:firebase_crashlytics/firebase_crashlytics.dart';
import 'package:my_app/core/config/flavor_config.dart';
import 'package:my_app/core/di/injector.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_bloc/flutter_bloc.dart';

/// Reports errors without logging authentication state, tokens, or bodies.
class AppBlocObserver extends BlocObserver {
  /// Observes errors without logging identity or payloads.
  const AppBlocObserver({required this.crashReporting});

  /// Whether the product configured Crashlytics for this flavor.
  final bool crashReporting;
  @override
  void onError(BlocBase<dynamic> bloc, Object error, StackTrace stackTrace) {
    if (crashReporting) {
      unawaited(FirebaseCrashlytics.instance.recordError(error, stackTrace));
    }
    super.onError(bloc, error, stackTrace);
  }
}

/// Configures the selected flavor and starts its owned application scope.
Future<void> bootstrap(
  FlavorConfig config,
  Widget Function(AppDependencies) builder,
) async {
  WidgetsFlutterBinding.ensureInitialized();
  if (config.enableCrashReporting) {
    // The product supplies Firebase platform configuration for this flavor.
    await Firebase.initializeApp();
    FlutterError.onError = FirebaseCrashlytics.instance.recordFlutterFatalError;
    PlatformDispatcher.instance.onError = (error, stack) {
      unawaited(
        FirebaseCrashlytics.instance.recordError(error, stack, fatal: true),
      );
      return true;
    };
  }
  Bloc.observer = AppBlocObserver(crashReporting: config.enableCrashReporting);
  final dependencies = await configureDependencies(config);
  runApp(builder(dependencies));
}
