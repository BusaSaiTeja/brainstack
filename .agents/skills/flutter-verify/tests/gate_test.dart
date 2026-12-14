// Dependency-free tests for scripts/flutter_gate.dart and
// scripts/coverage_ratchet.dart. Needs only the Dart SDK (no pub get).
//
// Run from anywhere: dart run <this file>
// Exit code: 0 when every case passes, 1 otherwise.
import 'dart:io';

import '../scripts/flutter_gate.dart';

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

CheckResult _row(
  String check,
  Outcome outcome, {
  bool req = true,
  String note = 'n',
}) => CheckResult(
  scope: '.',
  check: check,
  command: check,
  outcome: outcome,
  required: req,
  note: note,
);

Future<void> main() async {
  // Verdict: the false-pass cases this gate must never allow.
  _expect(
    'all required PASS gives GATE-PASS',
    evaluateGate([
      _row('analyze', Outcome.pass),
      _row('tests', Outcome.pass),
    ]).token,
    'GATE-PASS',
  );
  _expect(
    'required NOT RUN fails the gate',
    evaluateGate([
      _row('analyze', Outcome.pass),
      _row('tests', Outcome.notRun),
    ]).token,
    'GATE-FAIL: . tests (NOT RUN)',
  );
  _expect(
    'required FAIL fails the gate',
    evaluateGate([
      _row('analyze', Outcome.fail),
      _row('tests', Outcome.pass),
    ]).passed,
    false,
  );
  _expect(
    'NOT APPLICABLE without a reason fails the gate',
    evaluateGate([
      _row('analyze', Outcome.pass),
      _row('tests', Outcome.notApplicable, note: ' '),
    ]).token,
    'GATE-FAIL: . tests (NOT APPLICABLE)',
  );
  _expect(
    'NOT APPLICABLE with a reason does not block',
    evaluateGate([
      _row('analyze', Outcome.pass),
      _row('tests', Outcome.notApplicable, note: 'assets-only package'),
    ]).passed,
    true,
  );
  _expect(
    'advisory NOT RUN and FAIL do not block',
    evaluateGate([
      _row('analyze', Outcome.pass),
      _row('integration', Outcome.notRun, req: false),
      _row('coverage-ratchet', Outcome.fail, req: false),
    ]).passed,
    true,
  );
  _expect(
    'no required rows fails the gate',
    evaluateGate([_row('integration', Outcome.notRun, req: false)]).token,
    'GATE-FAIL: no required check ran',
  );
  _expect(
    'release level requires integration',
    releaseRequired.contains('integration') &&
        !diffRequired.contains('integration'),
    true,
  );

  // Gate config validation.
  final config = parseGateConfig('''
{"packages": ["packages/a"],
 "notApplicable": [
   {"scope": "packages/a", "check": "tests", "reason": "assets only", "owner": "technical-owner"},
   {"scope": "packages/b", "check": "format", "reason": "", "owner": "technical-owner"},
   {"scope": "packages/c", "check": "format", "reason": "vendored", "owner": "Jane"},
   {"scope": ".", "check": "integration", "reason": "no device", "owner": "release-owner"}
 ]}''');
  _expect('valid declaration accepted', config.declarations.length, 1);
  _expect('invalid declarations reported', config.problems.length, 3);
  _expect(
    'integration cannot be declared out of scope',
    config.problems.any((p) => p.contains('integration cannot')),
    true,
  );
  _expect(
    'bad JSON is a config problem',
    parseGateConfig('{').problems.length,
    1,
  );
  _expect('absent config is valid', parseGateConfig('').problems.isEmpty, true);

  // Dependency pins.
  const pubspec = '''
name: host_app
dependencies:
  flutter:
    sdk: flutter
  customs:
    git:
      url: https://example.invalid/customs
      ref: master
  pinned:
    git:
      url: https://example.invalid/pinned
      ref: 0123456789abcdef0123456789abcdef01234567
  shortform:
    git: https://example.invalid/short
  subdir:
    git:
      url: https://example.invalid/mono
      path: packages/subdir
  timesheets_application:
    path: packages/timesheets_application
flutter_launcher_icons:
  image_path: assets/icon.png
''';
  final pins = gitPinProblems(pubspec);
  _expect(
    'branch ref is rejected',
    pins.any((p) => p.startsWith('customs:')),
    true,
  );
  _expect(
    '40-hex ref is accepted',
    pins.any((p) => p.startsWith('pinned:')),
    false,
  );
  _expect(
    'short git form is rejected',
    pins.any((p) => p.startsWith('shortform:')),
    true,
  );
  _expect(
    'git without ref is rejected',
    pins.any((p) => p.startsWith('subdir:')),
    true,
  );
  _expect(
    'path dependencies exclude git subdirectories',
    pathDependencies(pubspec),
    ['packages/timesheets_application'],
  );

  // Toolchain pin.
  const pin = '{"flutter": "3.41.6", "dart": "3.11.4"}';
  _expect(
    'matching toolchain passes',
    toolchainOutcome(
      pin,
      'banner\n{"frameworkVersion": "3.41.6", "dartSdkVersion": "3.11.4"}',
    ).$1,
    Outcome.pass,
  );
  _expect(
    'different toolchain fails',
    toolchainOutcome(
      pin,
      '{"frameworkVersion": "3.41.5", "dartSdkVersion": "3.11.3"}',
    ).$1,
    Outcome.fail,
  );
  _expect(
    'pin without exact versions fails',
    toolchainOutcome('{"flutter": ""}', '{"frameworkVersion": "3.41.6"}').$1,
    Outcome.fail,
  );

  // Report keeps NOT RUN visible.
  final report = renderReport('diff', [
    _row('integration', Outcome.notRun, req: false, note: 'no device'),
  ], evaluateGate([_row('analyze', Outcome.pass)]));
  _expect(
    'report shows NOT RUN rows',
    report.contains('| NOT RUN | no device |'),
    true,
  );

  // Coverage ratchet: NOT RUN paths exit 2, never 0.
  final script = File.fromUri(
    Platform.script.resolve('../scripts/coverage_ratchet.dart'),
  ).path;
  final temp = Directory.systemTemp.createTempSync('flutter_gate_test_');
  try {
    Future<int> ratchet(List<String> args) async => (await Process.run(
      Platform.resolvedExecutable,
      [script, ...args],
      workingDirectory: temp.path,
    )).exitCode;
    final lcov = File('${temp.path}/lcov.info');
    final baseline = '${temp.path}/baseline.json';
    _expect(
      'ratchet: missing lcov is NOT RUN',
      await ratchet([lcov.path, baseline]),
      2,
    );
    lcov.writeAsStringSync(
      'SF:lib/features/a/presentation/screens/a.dart\nLH:1\nLF:2\nend_of_record\n',
    );
    _expect(
      'ratchet: nothing in scope is NOT RUN',
      await ratchet([lcov.path, baseline]),
      2,
    );
    lcov.writeAsStringSync(
      'SF:lib/features/a/presentation/bloc/a.dart\nLH:4\nLF:6\nend_of_record\n',
    );
    _expect(
      'ratchet: first run records baseline as NOT RUN',
      await ratchet([lcov.path, baseline]),
      2,
    );
    _expect(
      'ratchet: same coverage passes',
      await ratchet([lcov.path, baseline]),
      0,
    );
    lcov.writeAsStringSync(
      'SF:lib/features/a/presentation/bloc/a.dart\nLH:3\nLF:6\nend_of_record\n',
    );
    _expect('ratchet: drop fails', await ratchet([lcov.path, baseline]), 1);
    lcov.writeAsStringSync(
      'SF:lib/custom_state/a.dart\nLH:3\nLF:6\nend_of_record\n',
    );
    _expect(
      'ratchet: custom scope reads custom state',
      await ratchet([
        lcov.path,
        '${temp.path}/b2.json',
        '--scope',
        '/custom_state/',
      ]),
      2,
    );
  } finally {
    temp.deleteSync(recursive: true);
  }

  stdout.writeln('\n$_cases cases, $_failures failed');
  exit(_failures == 0 ? 0 : 1);
}
