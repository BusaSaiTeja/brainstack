// Advisory coverage ratchet for scoped state and data folders - never the
// whole repository. Reads `coverage/lcov.info` (from `flutter test
// --coverage`), sums hit/found lines for files whose path contains a scope
// segment, and compares the ratio with a committed baseline.
//
// Usage:
//   dart run tools/coverage_ratchet.dart [lcov_path] [baseline_path]
//       [--scope /bloc/,/services/]
// Defaults: coverage/lcov.info, tools/coverage_baseline.json, /bloc/,/services/.
// For a custom BLoC layout pass, for example, --scope /cubit/,/repositories/.
//
// Exit codes: 0 = PASS, 1 = FAIL (coverage dropped), 2 = NOT RUN.
// NOT RUN covers: no lcov file, no file in scope, and no baseline yet. The
// first run writes the baseline and still reports NOT RUN, because nothing was
// compared. Commit tools/coverage_baseline.json so CI has a baseline to read.

import 'dart:convert';
import 'dart:io';

void main(List<String> args) {
  var scopes = const ['/bloc/', '/services/'];
  final positional = <String>[];
  for (var i = 0; i < args.length; i++) {
    if (args[i] == '--scope' && i + 1 < args.length) {
      scopes = args[++i].split(',').where((s) => s.isNotEmpty).toList();
    } else {
      positional.add(args[i]);
    }
  }
  final lcovPath = positional.isNotEmpty ? positional[0] : 'coverage/lcov.info';
  final baselinePath = positional.length > 1
      ? positional[1]
      : 'tools/coverage_baseline.json';

  final lcovFile = File(lcovPath);
  if (!lcovFile.existsSync()) {
    stdout.writeln(
      'coverage_ratchet: NOT RUN - $lcovPath not found; run '
      '`flutter test --coverage` first.',
    );
    exit(2);
  }

  final totals = scopedTotals(lcovFile.readAsLinesSync(), scopes);
  if (totals.found == 0) {
    stdout.writeln(
      'coverage_ratchet: NOT RUN - no file matching ${scopes.join(', ')} '
      'in $lcovPath.',
    );
    exit(2);
  }
  final ratio = totals.hit / totals.found;

  final baselineFile = File(baselinePath);
  if (!baselineFile.existsSync()) {
    _writeBaseline(baselineFile, ratio, totals);
    stdout.writeln(
      'coverage_ratchet: NOT RUN - no baseline to compare; recorded '
      '${_pct(ratio)} (${totals.hit}/${totals.found} lines) in $baselinePath. '
      'Commit it.',
    );
    exit(2);
  }

  final previous =
      jsonDecode(baselineFile.readAsStringSync()) as Map<String, dynamic>;
  final previousRatio = (previous['ratio'] as num).toDouble();

  if (ratio + 1e-9 < previousRatio) {
    stderr.writeln(
      'coverage_ratchet: FAIL - scoped coverage dropped from '
      '${_pct(previousRatio)} to ${_pct(ratio)} '
      '(${totals.hit}/${totals.found} lines).',
    );
    exit(1);
  }

  if (ratio > previousRatio + 1e-9) _writeBaseline(baselineFile, ratio, totals);
  stdout.writeln(
    'coverage_ratchet: PASS - ${_pct(ratio)} '
    '(baseline ${_pct(previousRatio)}; ${totals.hit}/${totals.found} lines).',
  );
}

/// Hit and found line totals.
final class Totals {
  /// Creates totals.
  const Totals(this.hit, this.found);

  /// Lines hit.
  final int hit;

  /// Lines found.
  final int found;
}

/// Sums LH/LF for records whose SF path contains one of [scopes].
Totals scopedTotals(List<String> lines, List<String> scopes) {
  var inScope = false;
  var hit = 0;
  var found = 0;
  for (final line in lines) {
    if (line.startsWith('SF:')) {
      final path = line.substring(3).replaceAll(r'\', '/');
      inScope = scopes.any(path.contains);
    } else if (inScope && line.startsWith('LH:')) {
      hit += int.parse(line.substring(3));
    } else if (inScope && line.startsWith('LF:')) {
      found += int.parse(line.substring(3));
    } else if (line == 'end_of_record') {
      inScope = false;
    }
  }
  return Totals(hit, found);
}

void _writeBaseline(File file, double ratio, Totals totals) {
  file.parent.createSync(recursive: true);
  file.writeAsStringSync(
    const JsonEncoder.withIndent('  ').convert({
      'ratio': ratio,
      'linesHit': totals.hit,
      'linesFound': totals.found,
      'updatedUtc': DateTime.now().toUtc().toIso8601String(),
    }),
  );
}

String _pct(double ratio) => '${(ratio * 100).toStringAsFixed(1)}%';
