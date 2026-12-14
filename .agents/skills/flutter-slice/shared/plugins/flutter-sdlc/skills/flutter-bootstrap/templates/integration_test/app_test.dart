import 'package:my_app/main_dev.dart' as app;
import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:integration_test/integration_test.dart';

void main() {
  IntegrationTestWidgetsFlutterBinding.ensureInitialized();
  testWidgets('the development entrypoint shows the login screen', (
    tester,
  ) async {
    await app.main();
    await tester.pumpAndSettle();
    expect(find.byKey(const Key('login-screen')), findsOneWidget);
  });
}
