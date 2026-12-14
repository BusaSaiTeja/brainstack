import 'package:my_app/app/app.dart';
import 'package:my_app/bootstrap.dart';
import 'package:my_app/core/config/flavor_config.dart';

Future<void> main() async {
  await bootstrap(
    const FlavorConfig(
      flavor: Flavor.staging,
      appName: String.fromEnvironment('APP_NAME', defaultValue: 'My App'),
      apiBaseUrl: String.fromEnvironment(
        'API_BASE_URL',
        defaultValue: 'https://api.example.invalid',
      ),
    ),
    (dependencies) => App(dependencies: dependencies),
  );
}
