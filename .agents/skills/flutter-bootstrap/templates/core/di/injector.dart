// lib/core/di/injector.dart
//
// TEMPLATE (new-bloc). The composition root. [configureDependencies] builds
// every long-lived object once, in dependency order, and returns them in an
// immutable [AppDependencies]. `lib/app/app.dart` hands them to the widget
// tree with `RepositoryProvider` and `BlocProvider`. Nothing else constructs a
// Dio, a store, a repository, the AuthCubit, or the router.
//
// WHY CONSTRUCTOR INJECTION AND NOT get_it (FLUTTER-03)
// Dev Brain's new-bloc default is constructor injection with
// RepositoryProvider/BlocProvider. get_it stays only in apps that already
// adopted it. Dependencies arrive through constructors and
// `context.read<T>()`, so a test overrides one by wrapping the widget under
// test in a provider - no process-global container to reset.
//
// The old scaffold's real defect was `static late FlavorConfig current`, a
// mutable global. [FlavorConfig] is now a constructor argument stored in an
// immutable [AppDependencies]; there is no writable slot left to race on.
//
// LIFETIMES
//   - Everything here lives for the app's lifetime.
//   - AuthCubit is app-scoped because the router guard reads it. Provide it
//     with `BlocProvider.value` (no ownership); [AppDependencies.dispose]
//     closes it.
//   - FEATURE Cubits are created per screen with `BlocProvider(create: ...)`,
//     which owns and closes them. Never create a feature Cubit here.
//
// WHAT TO CHANGE WHEN YOU SLICE IN A FEATURE
// Build the feature's Service and Repository below, add the Repository to
// [AppDependencies] and to `repositoryProviders`, and spread the feature's
// routes in lib/core/router/app_router.dart. See flutter-slice step 5.

import 'package:dio/dio.dart';
import 'package:my_app/core/config/flavor_config.dart';
import 'package:my_app/core/network/auth_interceptor.dart';
import 'package:my_app/core/network/dio_client.dart';
import 'package:my_app/core/router/app_router.dart';
import 'package:my_app/core/router/go_router_refresh_stream.dart';
import 'package:my_app/core/storage/flutter_secure_store.dart';
import 'package:my_app/core/storage/key_value_store.dart';
import 'package:my_app/core/storage/secure_store.dart';
import 'package:my_app/core/storage/shared_preferences_key_value_store.dart';
import 'package:my_app/features/auth/data/repositories/auth_repository.dart';
import 'package:my_app/features/auth/data/services/auth_service.dart';
import 'package:my_app/features/auth/data/services/mock_auth_service.dart';
import 'package:my_app/features/auth/presentation/bloc/auth_cubit.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:go_router/go_router.dart';

/// Every app-lifetime dependency, built once by [configureDependencies].
final class AppDependencies {
  /// Creates the bundle. Tests build one with fakes.
  AppDependencies({
    required this.config,
    required this.keyValueStore,
    required this.secureStore,
    required this.dio,
    required this.authRepository,
    required this.authCubit,
    required this.router,
    Dio? replayDio,
    GoRouterRefreshStream? routerRefresh,
  }) : _replayDio = replayDio,
       _routerRefresh = routerRefresh;

  final Dio? _replayDio;
  final GoRouterRefreshStream? _routerRefresh;
  bool _disposed = false;

  /// Immutable flavor configuration.
  final FlavorConfig config;

  /// Non-secret settings.
  final KeyValueStore keyValueStore;

  /// Credentials. Only repositories read it.
  final SecureStore secureStore;

  /// The shared client every feature Service receives.
  final Dio dio;

  /// Session operations.
  final AuthRepository authRepository;

  /// App-scoped session state that the router guard reads.
  final AuthCubit authCubit;

  /// The single router.
  final GoRouter router;

  /// Providers for `MultiRepositoryProvider` in lib/app/app.dart. Add each
  /// feature Repository here, typed by its abstract interface.
  List<RepositoryProvider<Object>> get repositoryProviders => [
    RepositoryProvider<FlavorConfig>.value(value: config),
    RepositoryProvider<KeyValueStore>.value(value: keyValueStore),
    RepositoryProvider<Dio>.value(value: dio),
    RepositoryProvider<AuthRepository>.value(value: authRepository),
  ];

  /// Releases everything in reverse construction order.
  Future<void> dispose() async {
    if (_disposed) return;
    _disposed = true;
    router.dispose();
    _routerRefresh?.dispose();
    await authCubit.close();
    await authRepository.dispose();
    dio.close();
    _replayDio?.close();
  }
}

/// Builds every app-lifetime dependency, in dependency order.
///
/// Call once from `bootstrap()` and await it before `runApp`.
Future<AppDependencies> configureDependencies(FlavorConfig config) async {
  WidgetsFlutterBinding.ensureInitialized();

  // Stores first: later objects read them. The settings cache loads once.
  final KeyValueStore keyValueStore =
      await SharedPreferencesKeyValueStore.open();
  const SecureStore secureStore = FlutterSecureStore(FlutterSecureStorage());

  // The INTERCEPTOR-FREE client: identity endpoints and the 401 replay.
  // A refresh on the main client can deadlock AuthInterceptor
  // (auth_interceptor.dart NOTE 2).
  final replayDio = buildReplayDio(config);
  final authService = config.flavor == Flavor.dev
      ? MockAuthService(replayDio)
      : AuthService(replayDio);
  final AuthRepository authRepository = AuthRepositoryImpl(
    service: authService,
    secureStore: secureStore,
  );

  // ONE AuthInterceptor: its serialized error queue is the single-flight
  // refresh guarantee. A second instance would defeat it.
  final authInterceptor = AuthInterceptor(
    secureStore: secureStore,
    replayClient: replayDio,
    refreshToken: authRepository.refreshAccessToken,
    sessionGeneration: () => authRepository.generation,
  );
  final dio = buildDio(config: config, authInterceptor: authInterceptor);

  // Hydrate auth BEFORE runApp: go_router's redirect is synchronous and can
  // only read in-memory Cubit state.
  final authCubit = AuthCubit(authRepository);
  await authCubit.restoreSession();

  final routerRefresh = GoRouterRefreshStream(authCubit.stream);
  return AppDependencies(
    config: config,
    keyValueStore: keyValueStore,
    secureStore: secureStore,
    dio: dio,
    authRepository: authRepository,
    authCubit: authCubit,
    router: createRouter(authCubit, refreshListenable: routerRefresh),
    replayDio: replayDio,
    routerRefresh: routerRefresh,
  );
}
