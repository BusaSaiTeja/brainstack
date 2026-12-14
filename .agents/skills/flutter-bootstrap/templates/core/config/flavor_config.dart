/// Independently configured application environments.
enum Flavor {
  /// Development environment.
  dev,

  /// Acceptance environment.
  staging,

  /// Production environment.
  prod,
}

/// Non-secret compile-time settings for one environment.
class FlavorConfig {
  /// Records explicit product settings.
  const FlavorConfig({
    required this.flavor,
    required this.appName,
    required this.apiBaseUrl,
    this.enableCrashReporting = false,
  });

  /// Selected environment.
  final Flavor flavor;

  /// Visible product title.
  final String appName;

  /// Approved backend origin.
  final String apiBaseUrl;

  /// Whether platform Firebase configuration was supplied.
  final bool enableCrashReporting;

  /// Whether production behavior applies.
  bool get isProduction => flavor == Flavor.prod;
}
