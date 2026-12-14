// lib/features/home/presentation/home_routes.dart
//
// TEMPLATE (new-bloc). Placeholder landing route. home may not import auth
// (boundary rule B1), so app_router.dart passes the email and the sign-out
// action in as plain Dart. Delete this feature when a real feature owns
// AppRoutes.home, together with the homePlaceholderHeadline ARB message.

import 'package:my_app/core/router/routes.dart';
import 'package:my_app/features/home/presentation/screens/home_screen.dart';
import 'package:flutter/widgets.dart';
import 'package:go_router/go_router.dart';

/// Routes owned by the home feature.
List<RouteBase> homeRoutes({
  required String Function() currentEmail,
  required VoidCallback onSignOut,
}) => <RouteBase>[
  GoRoute(
    path: AppRoutes.home,
    builder: (context, state) =>
        HomeScreen(email: currentEmail(), onSignOut: onSignOut),
  ),
];
