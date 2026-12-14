// Flutter gate for the host app and every owned or vendored package.
//
// Copy to <project>/tools/flutter_gate.dart (flutter-bootstrap does this).
//
// Usage:
//   dart run tools/flutter_gate.dart [--level diff|release] [--device <id>]
//       [--root <dir>] [--report <file.md>] [--pub-offline]
//
// Exit codes: 0 = GATE-PASS, 1 = GATE-FAIL, 64 = usage error.
//
// Result rules (rules/universal/evidence.md and plan section 6):
//   - PASS means the command ran and succeeded. FAIL means it ran and failed.
//   - NOT RUN means the command or its subject was unavailable.
//   - NOT APPLICABLE needs a reason and an owner role in tools/flutter_gate.json.
//   - A required check that is FAIL or NOT RUN fails the gate. No exceptions.
//
// Scope: Flutter checks only. sdlc-verify adds the secret-scan and
// dependency-audit rows; a task gate passes only when those rows pass too.
import 'dart:convert';
import 'dart:io';

/// Result vocabulary shared with every Dev Brain gate.
enum Outcome {
  /// Ran and succeeded.
  pass('PASS'),

  /// Ran and failed.
  fail('FAIL'),

  /// Could not run. Never counts as a pass.
  notRun('NOT RUN'),

  /// Declared out of scope with a reason and an owner role.
  notApplicable('NOT APPLICABLE')
  ;

  const Outcome(this.label);

  /// The report label.
  final String label;
}

/// Checks that every `--level diff` run requires.
const diffRequired = <String>{
  'gate-config',
  'toolchain',
  'dependency-pins',
  'pub-get',
  'format',
  'analyze',
  'boundaries',
  'suppressions',
  'tests',
};

/// Checks that every `--level release` run requires.
const releaseRequired = <String>{...diffRequired, 'integration'};

/// Checks that always apply to the host and cannot be declared out of scope.
const undeclarable = <String>{
  'gate-config',
  'toolchain',
  'dependency-pins',
  'integration',
};

/// Owner roles from the Dev Brain vocabulary.
const ownerRoles = <String>{
  'business-owner',
  'product-owner',
  'technical-owner',
  'security-owner',
  'release-owner',
  'operations-owner',
  'dev-brain-maintainer',
};

/// One row of the gate table.
final class CheckResult {
  /// Creates a row.
  const CheckResult({
    required this.scope,
    required this.check,
    required this.command,
    required this.outcome,
    required this.required,
    this.exitCode,
    this.note = '',
    this.output = '',
  });

  /// `.` for the host app, otherwise the package path.
  final String scope;

  /// Check name, for example `analyze`.
  final String check;

  /// The command as a reader would type it.
  final String command;

  /// The result.
  final Outcome outcome;

  /// Whether this check blocks the gate at the selected level.
  final bool required;

  /// Process exit code, when a process ran.
  final int? exitCode;

  /// Short reason or evidence.
  final String note;

  /// Tail of the process output, kept for FAIL rows.
  final String output;

  /// Returns a copy with a different outcome and note.
  CheckResult withOutcome(Outcome value, String why) => CheckResult(
    scope: scope,
    check: check,
    command: command,
    outcome: value,
    required: required,
    exitCode: exitCode,
    note: why,
    output: output,
  );
}

/// The gate decision.
final class Verdict {
  /// Creates a decision.
  const Verdict({
    required this.passed,
    required this.token,
    required this.blocking,
  });

  /// True only when every required row is PASS or justified NOT APPLICABLE.
  final bool passed;

  /// `GATE-PASS` or `GATE-FAIL: <scope> <check>`.
  final String token;

  /// Required rows that block the gate.
  final List<CheckResult> blocking;
}

/// Decides the gate. Required FAIL, NOT RUN, or unjustified NOT APPLICABLE
/// rows block it. A run with no required rows also fails.
Verdict evaluateGate(List<CheckResult> results) {
  final required = results.where((r) => r.required).toList();
  if (required.isEmpty) {
    return const Verdict(
      passed: false,
      token: 'GATE-FAIL: no required check ran',
      blocking: [],
    );
  }
  final blocking = required.where((r) {
    return switch (r.outcome) {
      Outcome.pass => false,
      Outcome.notApplicable => r.note.trim().isEmpty,
      Outcome.fail || Outcome.notRun => true,
    };
  }).toList();
  if (blocking.isEmpty) {
    return const Verdict(passed: true, token: 'GATE-PASS', blocking: []);
  }
  final first = blocking.first;
  final suffix = first.outcome == Outcome.fail
      ? ''
      : ' (${first.outcome.label})';
  return Verdict(
    passed: false,
    token: 'GATE-FAIL: ${first.scope} ${first.check}$suffix',
    blocking: blocking,
  );
}

/// A declared NOT APPLICABLE row from tools/flutter_gate.json.
final class Declaration {
  /// Creates a declaration.
  const Declaration(this.scope, this.check, this.reason, this.owner);

  /// Package scope (`.` for the host).
  final String scope;

  /// Check name.
  final String check;

  /// Why the check does not apply.
  final String reason;

  /// Owner role accountable for the declaration.
  final String owner;
}

/// Parsed tools/flutter_gate.json.
final class GateConfig {
  /// Creates a config.
  const GateConfig({
    this.packages = const [],
    this.declarations = const [],
    this.problems = const [],
  });

  /// Extra package paths to check besides pubspec path dependencies.
  final List<String> packages;

  /// Valid NOT APPLICABLE declarations.
  final List<Declaration> declarations;

  /// Validation problems. Any problem fails the `gate-config` row.
  final List<String> problems;

  /// Returns the declaration for [scope] and [check], if any.
  Declaration? declared(String scope, String check) {
    for (final d in declarations) {
      if (d.scope == scope && d.check == check) return d;
    }
    return null;
  }
}

/// Parses and validates the gate config text. Empty text is a valid config.
GateConfig parseGateConfig(String text) {
  if (text.trim().isEmpty) return const GateConfig();
  final Object? json;
  try {
    json = jsonDecode(text);
  } on FormatException catch (e) {
    return GateConfig(problems: ['tools/flutter_gate.json: ${e.message}']);
  }
  if (json is! Map<String, dynamic>) {
    return const GateConfig(
      problems: ['tools/flutter_gate.json: not an object'],
    );
  }
  final problems = <String>[];
  final packages = <String>[];
  for (final p in (json['packages'] as List<dynamic>?) ?? const []) {
    if (p is String && p.isNotEmpty) {
      packages.add(p);
    } else {
      problems.add('packages: "$p" is not a path');
    }
  }
  final declarations = <Declaration>[];
  final list = (json['notApplicable'] as List<dynamic>?) ?? const [];
  for (final item in list) {
    if (item is! Map<String, dynamic>) {
      problems.add('notApplicable: entry is not an object');
      continue;
    }
    final scope = '${item['scope'] ?? ''}';
    final check = '${item['check'] ?? ''}';
    final reason = '${item['reason'] ?? ''}'.trim();
    final owner = '${item['owner'] ?? ''}';
    final label = '$scope $check';
    if (scope.isEmpty || check.isEmpty) {
      problems.add('notApplicable: scope and check are required');
    } else if (undeclarable.contains(check)) {
      problems.add('notApplicable: $label cannot be declared out of scope');
    } else if (reason.isEmpty) {
      problems.add('notApplicable: $label has no reason');
    } else if (!ownerRoles.contains(owner)) {
      problems.add('notApplicable: $label owner "$owner" is not an owner role');
    } else {
      declarations.add(Declaration(scope, check, reason, owner));
    }
  }
  return GateConfig(
    packages: packages,
    declarations: declarations,
    problems: problems,
  );
}

/// One `key: value` or `- item` line with its parent key path.
final class YamlLine {
  /// Creates a line view.
  const YamlLine(this.keys, this.value);

  /// Key path from the document root, including this line's key.
  final List<String> keys;

  /// Inline value, or empty when the key opens a block.
  final String value;
}

/// Walks the restricted pubspec shape by indentation. Not a YAML parser.
List<YamlLine> walkYaml(String text) {
  final lines = <YamlLine>[];
  final stack = <(int, String)>[];
  for (final raw in text.split('\n')) {
    final noComment = raw.replaceFirst(RegExp(r'\s+#.*$'), '');
    if (noComment.trim().isEmpty || noComment.trimLeft().startsWith('#')) {
      continue;
    }
    final indent = noComment.length - noComment.trimLeft().length;
    final match = RegExp(
      r'^\s*([A-Za-z0-9_.\-]+):\s*(.*)$',
    ).firstMatch(noComment.trimRight());
    if (match == null) continue;
    while (stack.isNotEmpty && stack.last.$1 >= indent) {
      stack.removeLast();
    }
    stack.add((indent, match.group(1)!));
    lines.add(
      YamlLine([for (final s in stack) s.$2], _unquote(match.group(2)!.trim())),
    );
  }
  return lines;
}

const _dependencySections = {
  'dependencies',
  'dev_dependencies',
  'dependency_overrides',
};

/// Local path dependencies declared by a pubspec.
List<String> pathDependencies(String pubspecText) => [
  for (final l in walkYaml(pubspecText))
    if (l.keys.length == 3 &&
        _dependencySections.contains(l.keys[0]) &&
        l.keys[2] == 'path' &&
        l.value.isNotEmpty)
      l.value,
];

/// Git dependencies that are not pinned to a full commit SHA.
List<String> gitPinProblems(String pubspecText) {
  final lines = walkYaml(pubspecText);
  final problems = <String>[];
  for (final l in lines) {
    if (l.keys.length != 3 ||
        !_dependencySections.contains(l.keys[0]) ||
        l.keys[2] != 'git') {
      continue;
    }
    final name = l.keys[1];
    if (l.value.isNotEmpty) {
      problems.add('$name: git dependency has no ref; pin a 40-hex commit');
      continue;
    }
    final ref = lines
        .where(
          (c) =>
              c.keys.length == 4 &&
              c.keys[0] == l.keys[0] &&
              c.keys[1] == name &&
              c.keys[2] == 'git' &&
              c.keys[3] == 'ref',
        )
        .map((c) => c.value)
        .firstOrNull;
    if (ref == null || ref.isEmpty) {
      problems.add('$name: git dependency has no ref; pin a 40-hex commit');
    } else if (!RegExp(r'^[0-9a-f]{40}$').hasMatch(ref)) {
      problems.add('$name: git ref "$ref" is not a 40-hex commit SHA');
    }
  }
  return problems;
}

/// Compares `flutter --version --machine` output with the pin file.
(Outcome, String) toolchainOutcome(String pinText, String machineOutput) {
  final Map<String, dynamic> pin;
  final Map<String, dynamic> actual;
  try {
    pin = jsonDecode(pinText) as Map<String, dynamic>;
    final start = machineOutput.indexOf('{');
    if (start < 0) {
      return (Outcome.notRun, 'flutter --version --machine gave no JSON');
    }
    actual = jsonDecode(machineOutput.substring(start)) as Map<String, dynamic>;
  } on FormatException catch (e) {
    return (Outcome.fail, 'unreadable toolchain data: ${e.message}');
  }
  final wantFlutter = '${pin['flutter'] ?? ''}';
  final wantDart = '${pin['dart'] ?? ''}';
  final gotFlutter = '${actual['frameworkVersion'] ?? ''}';
  final gotDart = '${actual['dartSdkVersion'] ?? ''}'.split(' ').first;
  if (wantFlutter.isEmpty || wantDart.isEmpty) {
    return (Outcome.fail, 'pin file needs exact "flutter" and "dart" values');
  }
  if (gotFlutter != wantFlutter || gotDart != wantDart) {
    return (
      Outcome.fail,
      'Flutter $gotFlutter / Dart $gotDart does not match pin '
          '$wantFlutter / $wantDart',
    );
  }
  return (Outcome.pass, 'Flutter $gotFlutter / Dart $gotDart matches the pin');
}

/// Renders the Markdown gate report.
String renderReport(String level, List<CheckResult> rows, Verdict verdict) {
  final b = StringBuffer()
    ..writeln('## Flutter gate results (level: $level)')
    ..writeln()
    ..writeln('| Scope | Check | Required | Command | Exit | Result | Note |')
    ..writeln('|---|---|---|---|---|---|---|');
  for (final r in rows) {
    b.writeln(
      '| ${r.scope} | ${r.check} | ${r.required ? 'yes' : 'no'} | '
      '`${r.command}` | ${r.exitCode ?? 'n/a'} | ${r.outcome.label} | '
      '${r.note.replaceAll('|', '/')} |',
    );
  }
  final failing = rows.where((r) => r.outcome == Outcome.fail);
  if (failing.isNotEmpty) {
    b
      ..writeln()
      ..writeln('## Failing output (tail)');
    for (final r in failing) {
      b
        ..writeln()
        ..writeln('### ${r.scope} ${r.check}')
        ..writeln('```text')
        ..writeln(r.output.trim().isEmpty ? r.note : r.output.trim())
        ..writeln('```');
    }
  }
  b
    ..writeln()
    ..writeln(
      'Scope: Flutter checks only. Add secret-scan and dependency-audit rows.',
    )
    ..writeln()
    ..writeln(verdict.token);
  return b.toString();
}

Future<void> main(List<String> args) async {
  var level = 'diff';
  var root = '.';
  String? device;
  String? reportPath;
  var pubOffline = false;
  for (var i = 0; i < args.length; i++) {
    final a = args[i];
    final hasValue = i + 1 < args.length;
    if (a == '--level' && hasValue) {
      level = args[++i];
    } else if (a == '--device' && hasValue) {
      device = args[++i];
    } else if (a == '--root' && hasValue) {
      root = args[++i];
    } else if (a == '--report' && hasValue) {
      reportPath = args[++i];
    } else if (a == '--pub-offline') {
      pubOffline = true;
    } else {
      _usage();
    }
  }
  if (level != 'diff' && level != 'release') _usage();
  final rows = await runGate(
    root: Directory(root).absolute.path,
    level: level,
    device: device,
    pubOffline: pubOffline,
  );
  final verdict = evaluateGate(rows);
  final report = renderReport(level, rows, verdict);
  stdout.write(report);
  if (reportPath != null) {
    File(reportPath)
      ..parent.createSync(recursive: true)
      ..writeAsStringSync(report);
  }
  exit(verdict.passed ? 0 : 1);
}

Never _usage() {
  stderr.writeln(
    'usage: dart run tools/flutter_gate.dart [--level diff|release] '
    '[--device <id>] [--root <dir>] [--report <file.md>] [--pub-offline]',
  );
  exit(64);
}

/// Runs every check and returns the rows. Side effects: processes only.
Future<List<CheckResult>> runGate({
  required String root,
  required String level,
  required String? device,
  required bool pubOffline,
}) async {
  final requiredSet = level == 'release' ? releaseRequired : diffRequired;
  final rows = <CheckResult>[];
  final configFile = File('$root/tools/flutter_gate.json');
  final config = parseGateConfig(
    configFile.existsSync() ? configFile.readAsStringSync() : '',
  );

  void add(CheckResult r) {
    final declaration = config.declared(r.scope, r.check);
    rows.add(
      declaration == null
          ? r
          : r.withOutcome(
              Outcome.notApplicable,
              '${declaration.reason} (owner: ${declaration.owner})',
            ),
    );
  }

  CheckResult row(
    String scope,
    String check,
    String command,
    Outcome outcome,
    String note, {
    int? exitCode,
    String output = '',
  }) => CheckResult(
    scope: scope,
    check: check,
    command: command,
    outcome: outcome,
    required: requiredSet.contains(check),
    exitCode: exitCode,
    note: note,
    output: output,
  );

  add(
    row(
      '.',
      'gate-config',
      'read tools/flutter_gate.json',
      config.problems.isEmpty ? Outcome.pass : Outcome.fail,
      config.problems.isEmpty
          ? (configFile.existsSync() ? 'valid' : 'absent; no declarations')
          : config.problems.join('; '),
    ),
  );

  final hostPubspec = File('$root/pubspec.yaml');
  if (!hostPubspec.existsSync()) {
    add(row('.', 'pub-get', 'flutter pub get', Outcome.notRun, 'no pubspec'));
    return rows;
  }
  final hostText = hostPubspec.readAsStringSync();

  // Toolchain pin (host only).
  final pinFile = File('$root/tools/flutter_toolchain.json');
  if (!pinFile.existsSync()) {
    add(
      row(
        '.',
        'toolchain',
        'flutter --version --machine',
        Outcome.fail,
        'tools/flutter_toolchain.json is missing',
      ),
    );
  } else {
    final run = await _exec('flutter', ['--version', '--machine'], root);
    if (run == null) {
      add(
        row(
          '.',
          'toolchain',
          'flutter --version --machine',
          Outcome.notRun,
          'flutter is not on PATH',
        ),
      );
    } else {
      final (outcome, note) = toolchainOutcome(
        pinFile.readAsStringSync(),
        run.stdout,
      );
      add(
        row(
          '.',
          'toolchain',
          'flutter --version --machine',
          outcome,
          note,
          exitCode: run.exitCode,
        ),
      );
    }
  }

  // Package discovery: pubspec path dependencies plus declared packages.
  final pinProblems = <String>[...gitPinProblems(hostText)];
  final scopes = <String>['.'];
  for (final p in {...pathDependencies(hostText), ...config.packages}) {
    final normalized = p.replaceAll(r'\', '/').replaceFirst(RegExp(r'/$'), '');
    final absolute = Directory('$root/$normalized').absolute.path;
    if (normalized.startsWith('/') ||
        normalized.contains(':') ||
        normalized.split('/').contains('..')) {
      pinProblems.add('$p: path dependency leaves the repository');
    } else if (!File('$absolute/pubspec.yaml').existsSync()) {
      pinProblems.add('$p: declared package has no pubspec.yaml');
    } else {
      scopes.add(normalized);
    }
  }
  if (!File('$root/pubspec.lock').existsSync()) {
    pinProblems.add('host pubspec.lock is missing; commit it for an app');
  }
  for (final scope in scopes.skip(1)) {
    pinProblems.addAll(
      gitPinProblems(
        File('$root/$scope/pubspec.yaml').readAsStringSync(),
      ).map((p) => '$scope/$p'),
    );
  }
  add(
    row(
      '.',
      'dependency-pins',
      'inspect pubspec git/path dependencies',
      pinProblems.isEmpty ? Outcome.pass : Outcome.fail,
      pinProblems.isEmpty
          ? 'git refs pinned; ${scopes.length - 1} local package(s)'
          : pinProblems.join('; '),
    ),
  );

  final dart = Platform.resolvedExecutable;
  final hostTools = '$root/tools';
  for (final scope in scopes) {
    final dir = scope == '.' ? root : '$root/$scope';
    final text = File('$dir/pubspec.yaml').readAsStringSync();
    final isFlutter = RegExp(r'sdk:\s*flutter').hasMatch(text);
    final tool = isFlutter ? 'flutter' : 'dart';
    final hasLock = File('$dir/pubspec.lock').existsSync();

    final getArgs = [
      'pub',
      'get',
      if (hasLock) '--enforce-lockfile',
      if (pubOffline) '--offline',
    ];
    final get = await _exec(tool, getArgs, dir);
    final pubOk = get != null && get.exitCode == 0;
    add(_processRow(row, scope, 'pub-get', '$tool ${getArgs.join(' ')}', get));

    // Format.
    final files = _dartSources(dir);
    if (files.isEmpty) {
      add(
        row(
          scope,
          'format',
          'dart format --set-exit-if-changed',
          Outcome.notRun,
          'no Dart sources',
        ),
      );
    } else {
      _Run? worst;
      for (var i = 0; i < files.length; i += 100) {
        final batch = files.sublist(
          i,
          i + 100 > files.length ? files.length : i + 100,
        );
        final r = await _exec(dart, [
          'format',
          '--output=none',
          '--set-exit-if-changed',
          ...batch,
        ], dir);
        if (r == null || r.exitCode != 0) {
          worst = r;
          break;
        }
        worst = r;
      }
      add(
        _processRow(
          row,
          scope,
          'format',
          'dart format --output=none --set-exit-if-changed '
              '<${files.length} files>',
          worst,
        ),
      );
    }

    // Analyze.
    final analyzeCommand = '$tool analyze --fatal-infos';
    if (!pubOk) {
      add(
        row(
          scope,
          'analyze',
          analyzeCommand,
          Outcome.notRun,
          'blocked: pub get did not pass',
        ),
      );
    } else {
      final r = await _exec(tool, ['analyze', '--fatal-infos'], dir);
      add(_processRow(row, scope, 'analyze', analyzeCommand, r));
    }

    // Suppression ledger.
    final ledgerTool = File('$hostTools/check_suppressions.dart');
    if (!ledgerTool.existsSync()) {
      add(
        row(
          scope,
          'suppressions',
          'dart run tools/check_suppressions.dart',
          Outcome.notRun,
          'tools/check_suppressions.dart is missing',
        ),
      );
    } else {
      final r = await _exec(dart, [ledgerTool.path, '--root', dir], root);
      add(
        _processRow(
          row,
          scope,
          'suppressions',
          'dart run tools/check_suppressions.dart --root $scope',
          r,
          notRunCode: 2,
        ),
      );
    }

    // Tests.
    final hasTests = _hasTests('$dir/test');
    final ratchet = File('$hostTools/coverage_ratchet.dart');
    final coverage = scope == '.' && ratchet.existsSync();
    final testArgs = ['test', if (coverage) '--coverage'];
    final testCommand = '$tool ${testArgs.join(' ')}';
    if (!hasTests) {
      add(
        row(
          scope,
          'tests',
          testCommand,
          Outcome.notRun,
          'no test/**_test.dart files',
        ),
      );
    } else if (!pubOk) {
      add(
        row(
          scope,
          'tests',
          testCommand,
          Outcome.notRun,
          'blocked: pub get did not pass',
        ),
      );
    } else {
      final r = await _exec(tool, testArgs, dir);
      add(_processRow(row, scope, 'tests', testCommand, r));
      if (coverage && r != null && r.exitCode == 0) {
        final c = await _exec(dart, [ratchet.path], root);
        add(
          _processRow(
            row,
            scope,
            'coverage-ratchet',
            'dart run tools/coverage_ratchet.dart',
            c,
            notRunCode: 2,
          ),
        );
      }
    }
  }

  // Boundaries (host layout plus package import direction).
  final boundaries = File('$hostTools/check_boundaries.dart');
  if (!boundaries.existsSync()) {
    add(
      row(
        '.',
        'boundaries',
        'dart run tools/check_boundaries.dart',
        Outcome.notRun,
        'tools/check_boundaries.dart is missing',
      ),
    );
  } else {
    final r = await _exec(dart, [boundaries.path, '--root', root], root);
    add(
      _processRow(
        row,
        '.',
        'boundaries',
        'dart run tools/check_boundaries.dart',
        r,
        notRunCode: 2,
      ),
    );
  }

  // Device integration journeys (host).
  const integrationCommand = 'flutter test integration_test -d <device>';
  if (!_hasTests('$root/integration_test')) {
    add(
      row(
        '.',
        'integration',
        integrationCommand,
        Outcome.fail,
        'no integration_test/**_test.dart files',
      ),
    );
  } else if (device == null || device.isEmpty) {
    add(
      row(
        '.',
        'integration',
        integrationCommand,
        Outcome.notRun,
        'no device: pass --device <id> with a running device or emulator',
      ),
    );
  } else {
    final r = await _exec('flutter', [
      'test',
      'integration_test',
      '-d',
      device,
    ], root);
    add(
      _processRow(
        row,
        '.',
        'integration',
        'flutter test integration_test -d $device',
        r,
      ),
    );
  }
  return rows;
}

CheckResult _processRow(
  CheckResult Function(
    String,
    String,
    String,
    Outcome,
    String, {
    int? exitCode,
    String output,
  })
  row,
  String scope,
  String check,
  String command,
  _Run? run, {
  int? notRunCode,
}) {
  if (run == null) {
    return row(scope, check, command, Outcome.notRun, 'command not found');
  }
  final tail = _tail('${run.stdout}\n${run.stderr}');
  if (run.exitCode == 0) {
    return row(
      scope,
      check,
      command,
      Outcome.pass,
      _lastLine(run.stdout),
      exitCode: 0,
    );
  }
  if (notRunCode != null && run.exitCode == notRunCode) {
    return row(
      scope,
      check,
      command,
      Outcome.notRun,
      _lastLine(run.stdout),
      exitCode: run.exitCode,
    );
  }
  return row(
    scope,
    check,
    command,
    Outcome.fail,
    'exit ${run.exitCode}',
    exitCode: run.exitCode,
    output: tail,
  );
}

final class _Run {
  const _Run(this.exitCode, this.stdout, this.stderr);
  final int exitCode;
  final String stdout;
  final String stderr;
}

Future<_Run?> _exec(String executable, List<String> args, String dir) async {
  try {
    final r = await Process.run(
      executable,
      args,
      workingDirectory: dir,
      runInShell: Platform.isWindows && executable == 'flutter',
    );
    // A shell reports an unknown command as exit 9009 (cmd) or 127 (sh).
    if (r.exitCode == 9009 || r.exitCode == 127) return null;
    return _Run(r.exitCode, '${r.stdout}', '${r.stderr}');
  } on ProcessException {
    return null;
  }
}

List<String> _dartSources(String dir) {
  final files = <String>[];
  for (final sub in const ['lib', 'test', 'integration_test', 'tools']) {
    final d = Directory('$dir/$sub');
    if (!d.existsSync()) continue;
    for (final f in d.listSync(recursive: true).whereType<File>()) {
      final p = f.path.replaceAll(r'\', '/');
      if (!p.endsWith('.dart') ||
          p.endsWith('.g.dart') ||
          p.endsWith('.freezed.dart') ||
          p.contains('/l10n/gen/') ||
          p.endsWith('generated_plugin_registrant.dart')) {
        continue;
      }
      files.add(f.path);
    }
  }
  return files;
}

bool _hasTests(String dir) {
  final d = Directory(dir);
  return d.existsSync() &&
      d
          .listSync(recursive: true)
          .whereType<File>()
          .any((f) => f.path.endsWith('_test.dart'));
}

String _tail(String text) {
  final lines = text.trim().split('\n');
  return lines.length <= 20
      ? lines.join('\n')
      : lines.sublist(lines.length - 20).join('\n');
}

String _lastLine(String text) {
  final lines = text.trim().split('\n').where((l) => l.trim().isNotEmpty);
  return lines.isEmpty ? '' : lines.last.trim().replaceAll('|', '/');
}

String _unquote(String value) {
  if (value.length >= 2 &&
      (value.startsWith('"') && value.endsWith('"') ||
          value.startsWith("'") && value.endsWith("'"))) {
    return value.substring(1, value.length - 1);
  }
  return value;
}
