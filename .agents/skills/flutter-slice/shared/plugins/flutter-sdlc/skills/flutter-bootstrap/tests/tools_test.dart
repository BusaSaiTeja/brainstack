// Dependency-free tests for tools/check_boundaries.dart and
// tools/check_suppressions.dart. Needs only the Dart SDK (no pub get).
//
// Run from anywhere: dart run <this file>
// Exit code: 0 when every case passes, 1 otherwise.
import 'dart:io';

import '../tools/check_suppressions.dart';

var _failures = 0;
var _cases = 0;

void _expect(String name, Object? actual, Object? expected) {
  _cases++;
  if ('$actual' == '$expected') {
    stdout.writeln('ok   $name');
  } else {
    _failures++;
    stdout.writeln(
      'FAIL $name\n     expected: $expected\n     actual:   $actual',
    );
  }
}

void _write(Directory root, String path, String text) {
  File('${root.path}/$path')
    ..parent.createSync(recursive: true)
    ..writeAsStringSync(text);
}

Future<int> _boundaries(Directory root) async {
  final script = File.fromUri(
    Platform.script.resolve('../tools/check_boundaries.dart'),
  ).path;
  final r = await Process.run(Platform.resolvedExecutable, [
    script,
    '--root',
    root.path,
  ]);
  return r.exitCode;
}

Future<void> main() async {
  final temp = Directory.systemTemp.createTempSync('flutter_tools_test_');
  try {
    // check_boundaries
    final empty = Directory('${temp.path}/empty')..createSync();
    _write(empty, 'pubspec.yaml', 'name: host_app\n');
    _expect(
      'boundaries: nothing to check is NOT RUN (2)',
      await _boundaries(empty),
      2,
    );

    final noPubspec = Directory('${temp.path}/none')..createSync();
    _expect(
      'boundaries: no pubspec is NOT RUN (2)',
      await _boundaries(noPubspec),
      2,
    );

    final clean = Directory('${temp.path}/clean')..createSync();
    _write(clean, 'pubspec.yaml', 'name: host_app\n');
    _write(
      clean,
      'lib/features/a/presentation/a_screen.dart',
      "import 'package:host_app/core/x.dart';\n",
    );
    _expect('boundaries: clean features PASS (0)', await _boundaries(clean), 0);

    final cross = Directory('${temp.path}/cross')..createSync();
    _write(cross, 'pubspec.yaml', 'name: host_app\n');
    _write(
      cross,
      'lib/features/a/data/a.dart',
      "import 'package:host_app/features/b/data/b.dart';\n",
    );
    _expect(
      'boundaries: cross-feature import FAIL (1)',
      await _boundaries(cross),
      1,
    );

    final storage = Directory('${temp.path}/storage')..createSync();
    _write(storage, 'pubspec.yaml', 'name: host_app\n');
    _write(
      storage,
      'lib/features/a/data/a.dart',
      "import 'package:shared_preferences/shared_preferences.dart';\n",
    );
    _expect(
      'boundaries: storage plugin in feature FAIL (1)',
      await _boundaries(storage),
      1,
    );

    final dio = Directory('${temp.path}/dio')..createSync();
    _write(dio, 'pubspec.yaml', 'name: host_app\n');
    _write(
      dio,
      'lib/features/a/presentation/a_screen.dart',
      "import 'package:dio/dio.dart';\n",
    );
    _expect(
      'boundaries: dio in presentation FAIL (1)',
      await _boundaries(dio),
      1,
    );

    final modular = Directory('${temp.path}/modular')..createSync();
    _write(modular, 'pubspec.yaml', 'name: host_app\n');
    _write(modular, 'packages/module/pubspec.yaml', 'name: module\n');
    _write(
      modular,
      'packages/module/lib/module.dart',
      "import 'package:module/src/a.dart';\n",
    );
    _expect(
      'boundaries: clean vendored package PASS (0)',
      await _boundaries(modular),
      0,
    );
    _write(
      modular,
      'packages/module/lib/bad.dart',
      "import 'package:host_app/main.dart';\n",
    );
    _expect(
      'boundaries: package imports host FAIL (1)',
      await _boundaries(modular),
      1,
    );
    File('${modular.path}/packages/module/lib/bad.dart').deleteSync();
    _write(
      modular,
      'packages/module/test/escape_test.dart',
      "import '../../../lib/main.dart';\n",
    );
    _expect(
      'boundaries: relative escape FAIL (1)',
      await _boundaries(modular),
      1,
    );

    // check_suppressions
    const options = '''
analyzer:
  errors:
    close_sinks: ignore
    invalid_annotation_target: ignore
    public_member_api_docs: ignore
  exclude:
    - "**/*.g.dart"
    - lib/legacy/**
linter:
  rules:
    - avoid_print
''';
    const ledger = '''
version: 2
suppressions:
  - id: SUP-001
    kind: rule-ignore
    target: invalid_annotation_target
    reason: "freezed"
    owner: technical-owner
    review_by: "2027-05-12"
  - id: SUP-002
    kind: rule-ignore
    target: public_member_api_docs
    reason: "legacy public API without docs" # trailing comment
    owner: technical-owner
    review_by: "2027-01-01"
  - id: SUP-003
    kind: path-exclude
    target: lib/legacy/**
    reason: "legacy module awaiting migration"
    owner: technical-owner
    review_by: "2027-01-01"
''';
    final today = DateTime(2026, 11, 12);
    _expect(
      'suppressions: matching ledger PASS',
      checkSuppressions(optionsText: options, ledgerText: ledger, today: today),
      <String>[],
    );
    _expect(
      'suppressions: expired review date FAIL',
      checkSuppressions(
        optionsText: options,
        ledgerText: ledger,
        today: DateTime(2027, 2, 2),
      ).length,
      2,
    );
    _expect(
      'suppressions: unledgered ignore FAIL',
      checkSuppressions(
        optionsText: '$options\n',
        ledgerText: ledger.replaceAll('public_member_api_docs', 'other_rule'),
        today: today,
      ).any(
        (p) => p.contains('"public_member_api_docs: ignore" has no ledger'),
      ),
      true,
    );
    _expect(
      'suppressions: personal-name owner FAIL',
      checkSuppressions(
        optionsText: options,
        ledgerText: ledger.replaceFirst('technical-owner', 'Jane Doe'),
        today: today,
      ).any((p) => p.contains('is not an owner role')),
      true,
    );
    _expect(
      'suppressions: empty ledger with project ignores FAIL',
      checkSuppressions(
        optionsText: options,
        ledgerText: '',
        today: today,
      ).length,
      3,
    );

    final shipped = File.fromUri(
      Platform.script.resolve('../.brownfield.yaml'),
    );
    final shippedOptions = File.fromUri(
      Platform.script.resolve('../analysis_options.yaml'),
    );
    _expect(
      'suppressions: shipped ledger matches shipped analysis_options',
      checkSuppressions(
        optionsText: shippedOptions.readAsStringSync(),
        ledgerText: shipped.readAsStringSync(),
        today: today,
      ),
      <String>[],
    );
  } finally {
    temp.deleteSync(recursive: true);
  }
  stdout.writeln('\n$_cases cases, $_failures failed');
  exit(_failures == 0 ? 0 : 1);
}
