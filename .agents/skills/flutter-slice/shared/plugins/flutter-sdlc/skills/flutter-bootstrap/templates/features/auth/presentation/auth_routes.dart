// lib/features/auth/presentation/auth_routes.dart
//
// TEMPLATE (new-bloc). The auth feature's routes, spread by
// lib/core/router/app_router.dart.

import 'package:my_app/core/router/routes.dart';
import 'package:my_app/features/auth/presentation/screens/login_screen.dart';
import 'package:go_router/go_router.dart';

/// Routes owned by the auth feature.
List<RouteBase> get authRoutes => <RouteBase>[
  GoRoute(
    path: AppRoutes.login,
    builder: (context, state) => const LoginScreen(),
  ),
];
