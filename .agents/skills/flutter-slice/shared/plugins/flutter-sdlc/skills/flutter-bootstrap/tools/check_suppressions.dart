// Suppression ledger check: every lint suppression has an owner, a reason, and
// an unexpired review date, and the ledger matches analysis_options.yaml.
//
// Usage: dart run tools/check_suppressions.dart [--root <dir>] [--today YYYY-MM-DD]
//
// Exit codes: 0 = PASS, 1 = FAIL, 2 = NOT RUN (no analysis_options.yaml).
//
// Ledger: <root>/.brownfield.yaml (see flutter-bootstrap's copy for the format).
// Kinds:
//   rule-ignore   `analyzer: errors: <target>: ignore` in analysis_options.yaml
//   path-exclude  `analyzer: exclude: - <target>` in analysis_options.yaml
// The checker reads only this restricted YAML shape; it is not a YAML parser.
import 'dart:io';

/// Ignores that come from the vendored upstream ruleset, not from the project.
const upstreamIgnores = <String>{'close_sinks'};

/// Excludes for generated or tool-owned files. They need no ledger entry.
const baselineExcludes = <String>{
  'test/.test_coverage.dart',
  'lib/generated_plugin_registrant.dart',
  '**/*.freezed.dart',
  '**/*.g.dart',
  'lib/l10n/gen/**',
};

/// Owner roles from the Dev Brain vocabulary. Personal names are rejected.
const ownerRoles = <String>{
  'business-owner',
  'product-owner',
  'technical-owner',
  'security-owner',
  'release-owner',
  'operations-owner',
  'dev-brain-maintainer',
};

void main(List<String> args) {
  var root = '.';
  DateTime? today;
  for (var i = 0; i < args.length; i++) {
    if (args[i] == '--root' && i + 1 < args.length) {
      root = args[++i];
    } else if (args[i] == '--today' && i + 1 < args.length) {
      today = DateTime.tryParse(args[++i]);
    } else {
      stderr.writeln(
        'usage: dart run tools/check_suppressions.dart '
        '[--root <dir>] [--today YYYY-MM-DD]',
      );
      exit(64);
    }
  }
  final options = File('$root/analysis_options.yaml');
  if (!options.existsSync()) {
    stdout.writeln(
      'check_suppressions: NOT RUN - no analysis_options.yaml under $root.',
    );
    exit(2);
  }
  final ledger = File('$root/.brownfield.yaml');
  final problems = checkSuppressions(
    optionsText: options.readAsStringSync(),
    ledgerText: ledger.existsSync() ? ledger.readAsStringSync() : '',
    today: today ?? DateTime.now(),
  );
  if (problems.isEmpty) {
    stdout.writeln(
      'check_suppressions: PASS - ledger matches analysis_options.',
    );
    exit(0);
  }
  stderr.writeln('check_suppressions: FAIL - ${problems.length} problem(s):');
  problems.forEach(stderr.writeln);
  exit(1);
}

/// Returns every ledger problem. An empty list means PASS.
List<String> checkSuppressions({
  required String optionsText,
  required String ledgerText,
  required DateTime today,
}) {
  final options = parseAnalyzerOptions(optionsText);
  final entries = parseLedger(ledgerText);
  final problems = <String>[];
  final day = DateTime(today.year, today.month, today.day);

  for (final entry in entries) {
    final id = entry['id'] ?? '(missing id)';
    for (final field in const [
      'id',
      'kind',
      'target',
      'reason',
      'owner',
      'review_by',
    ]) {
      if ((entry[field] ?? '').isEmpty) {
        problems.add('$id: missing "$field"');
      }
    }
    final owner = entry['owner'] ?? '';
    if (owner.isNotEmpty && !ownerRoles.contains(owner)) {
      problems.add('$id: owner "$owner" is not an owner role');
    }
    final reviewBy = DateTime.tryParse(entry['review_by'] ?? '');
    if ((entry['review_by'] ?? '').isNotEmpty && reviewBy == null) {
      problems.add('$id: review_by is not a YYYY-MM-DD date');
    } else if (reviewBy != null && reviewBy.isBefore(day)) {
      problems.add('$id: review_by ${entry['review_by']} has expired');
    }
    final target = entry['target'] ?? '';
    switch (entry['kind']) {
      case 'rule-ignore':
        if (!options.ignoredRules.contains(target)) {
          problems.add(
            '$id: "$target: ignore" is missing under analyzer.errors',
          );
        }
      case 'path-exclude':
        if (!options.excludes.contains(target)) {
          problems.add('$id: "$target" is missing under analyzer.exclude');
        }
      case null || '':
        break;
      default:
        problems.add(
          '$id: kind "${entry['kind']}" is not rule-ignore or path-exclude',
        );
    }
  }

  final ledgerRules = {
    for (final e in entries)
      if (e['kind'] == 'rule-ignore') e['target'],
  };
  final ledgerExcludes = {
    for (final e in entries)
      if (e['kind'] == 'path-exclude') e['target'],
  };
  for (final rule in options.ignoredRules) {
    if (!upstreamIgnores.contains(rule) && !ledgerRules.contains(rule)) {
      problems.add('analysis_options: "$rule: ignore" has no ledger entry');
    }
  }
  for (final glob in options.excludes) {
    if (!baselineExcludes.contains(glob) && !ledgerExcludes.contains(glob)) {
      problems.add('analysis_options: exclude "$glob" has no ledger entry');
    }
  }
  return problems;
}

/// Ignored rules and excluded globs read from an analysis_options.yaml.
final class AnalyzerOptions {
  /// Creates the parsed view.
  const AnalyzerOptions(this.ignoredRules, this.excludes);

  /// Names set to `ignore` under `analyzer: errors:`.
  final Set<String> ignoredRules;

  /// Globs listed under `analyzer: exclude:`.
  final Set<String> excludes;
}

/// Reads the `analyzer:` block of an analysis_options.yaml.
AnalyzerOptions parseAnalyzerOptions(String text) {
  final ignored = <String>{};
  final excludes = <String>{};
  var inAnalyzer = false;
  String? section;
  int? sectionIndent;
  for (final raw in text.split('\n')) {
    final line = _stripComment(raw).trimRight();
    if (line.trim().isEmpty) continue;
    final indent = line.length - line.trimLeft().length;
    if (indent == 0) {
      inAnalyzer = line.trim() == 'analyzer:';
      section = null;
      continue;
    }
    if (!inAnalyzer) continue;
    final trimmed = line.trim();
    if (trimmed == 'errors:' || trimmed == 'exclude:') {
      section = trimmed.substring(0, trimmed.length - 1);
      sectionIndent = indent;
      continue;
    }
    if (sectionIndent != null && indent <= sectionIndent) section = null;
    if (section == 'errors') {
      final match = RegExp(r'^([\w]+):\s*ignore$').firstMatch(trimmed);
      if (match != null) ignored.add(match.group(1)!);
    } else if (section == 'exclude' && trimmed.startsWith('- ')) {
      excludes.add(_unquote(trimmed.substring(2).trim()));
    }
  }
  return AnalyzerOptions(ignored, excludes);
}

/// Reads ledger entries as flat string maps.
List<Map<String, String>> parseLedger(String text) {
  final entries = <Map<String, String>>[];
  Map<String, String>? current;
  for (final raw in text.split('\n')) {
    final line = _stripComment(raw).trimRight();
    final start = RegExp(r'^\s+-\s+(\w+):\s*(.*)$').firstMatch(line);
    if (start != null) {
      current = {start.group(1)!: _unquote(start.group(2)!.trim())};
      entries.add(current);
      continue;
    }
    final field = RegExp(r'^\s{4,}(\w+):\s*(.*)$').firstMatch(line);
    if (field != null && current != null) {
      current[field.group(1)!] = _unquote(field.group(2)!.trim());
    }
  }
  return entries;
}

String _stripComment(String line) {
  var quote = '';
  for (var i = 0; i < line.length; i++) {
    final c = line[i];
    if (quote.isEmpty && (c == '"' || c == "'")) {
      quote = c;
    } else if (c == quote) {
      quote = '';
    } else if (quote.isEmpty && c == '#' && (i == 0 || line[i - 1] == ' ')) {
      return line.substring(0, i);
    }
  }
  return line;
}

String _unquote(String value) {
  if (value.length >= 2 &&
      (value.startsWith('"') && value.endsWith('"') ||
          value.startsWith("'") && value.endsWith("'"))) {
    return value.substring(1, value.length - 1);
  }
  return value;
}
